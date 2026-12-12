const REPO = "https://github.com/ekas-7/quant-prep";
const SITE = "https://ekas-7.github.io/quant-prep/";
const KEY = "quant-prep-ticks";

let ticks = {};
try { ticks = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* start fresh */ }

const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};
const link = (text, href, className = "") => el("a", { textContent: text, href, className, target: "_blank", rel: "noopener" });
const isDone = (id, fallback) => ticks[id] ?? fallback;
const intent = (text, url) => "https://x.com/intent/post?" + new URLSearchParams({ text, url });
const folder = (n) => `notes/day-${String(n).padStart(2, "0")}`;

function tickRow(id, title, fallback, extra) {
  const box = el("input", { type: "checkbox", checked: isDone(id, fallback) });
  box.onchange = () => {
    ticks[id] = box.checked;
    localStorage.setItem(KEY, JSON.stringify(ticks));
    render();
  };
  const label = el("label", {}, box, el("span", { textContent: title }));
  if (extra) label.append(extra);
  return el("li", {}, label);
}

// Files uploaded to a day's notes folder, listed live from GitHub.
const noteCache = {};
async function listNotes(n, target) {
  try {
    noteCache[n] ??= fetch(`https://api.github.com/repos/ekas-7/quant-prep/contents/${folder(n)}`).then((r) => (r.ok ? r.json() : []));
    const files = (await noteCache[n]).filter((f) => !f.name.startsWith("."));
    target.replaceChildren(...files.map((f) => el("li", {}, link(f.name, f.html_url))));
    if (!files.length) target.append(el("li", { className: "muted", textContent: "No notes uploaded yet." }));
  } catch {
    target.replaceChildren(el("li", {}, link("Open the notes folder", `${REPO}/tree/main/${folder(n)}`)));
  }
}

let data;
function render() {
  const done = data.topics.filter((t) => isDone(t.id, t.done)).length;

  const days = [...data.days].reverse().map((d) => {
    const notes = el("ul", {}, el("li", { className: "muted", textContent: "Loading notes" }));
    listNotes(d.day, notes);
    return el("article", { className: "card", id: `day-${d.day}` },
      el("p", { className: "eyebrow", textContent: `Day ${d.day} · ${d.date}` }),
      el("h3", { textContent: d.title }),
      el("p", { className: "eyebrow", textContent: "Resources" }),
      el("ul", {}, ...d.resources.map((r) => el("li", {}, link(r.title, r.url), ` · ${r.type}${r.paid ? ", paid" : ""}`))),
      el("p", { className: "eyebrow", textContent: "To do" }),
      el("ul", { className: "check" }, ...d.tasks.map((t, i) => tickRow(`d${d.day}-${i}`, t.title, t.done))),
      el("p", { className: "eyebrow", textContent: "My notes" }),
      notes,
      el("div", { className: "actions" },
        link("Post on X", intent(`Day ${d.day} of quant prep: ${d.title}.`, `${SITE}d/${d.day}/`), "btn"),
        link("Upload notes", `${REPO}/upload/main/${folder(d.day)}`, "btn ghost")));
  });
  if (!days.length) {
    days.push(el("div", { className: "card quiet" },
      el("h3", { textContent: "Day 1 is not set yet" }),
      el("p", { className: "muted", textContent: "A day appears here once we have talked it through and agreed on it." })));
  }
  document.getElementById("days").replaceChildren(...days);

  document.getElementById("phase").textContent = `${data.phase} · ${done} of ${data.topics.length} done`;
  document.getElementById("topics").replaceChildren(...data.topics.map((t) => tickRow(t.id, t.title, t.done, link("Read", t.url))));
  document.getElementById("post").href = intent(`Quant prep: ${done} of ${data.topics.length} probability topics done.`, SITE);
}

fetch("data.json", { cache: "no-cache" }).then((r) => r.json()).then((json) => { data = json; render(); });
