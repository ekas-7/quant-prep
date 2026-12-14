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

// Notes are files under notes/, listed in each day's "notes" array. PDFs are drawn page by page
// because Safari on iPad shows only the first page of an embedded PDF.
const PDFJS = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/";
const viewers = {};

async function drawPdf(url, target) {
  const pdfjs = await import(PDFJS + "pdf.min.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = PDFJS + "pdf.worker.min.mjs";
  const pdf = await pdfjs.getDocument(url).promise;
  target.replaceChildren();
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n);
    const viewport = page.getViewport({ scale: 1400 / page.getViewport({ scale: 1 }).width });
    const canvas = el("canvas", { width: viewport.width, height: viewport.height, className: "page" });
    target.append(canvas);
    await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
  }
}

// HTML notes are shown in a frame with scripts off. The frame follows the site theme, grows to fit
// its page and opens links in a new tab.
function htmlNote(url, title) {
  const frame = el("iframe", { src: url, title, className: "page" });
  frame.setAttribute("sandbox", "allow-same-origin allow-popups allow-popups-to-escape-sandbox");
  frame.onload = () => {
    const doc = frame.contentDocument;
    doc.head.append(Object.assign(doc.createElement("base"), { target: "_blank" }));
    const follow = () => { doc.documentElement.dataset.theme = document.documentElement.dataset.theme; };
    follow();
    new MutationObserver(follow).observe(document.documentElement, { attributeFilter: ["data-theme"] });
    new ResizeObserver(() => { frame.style.height = doc.body.offsetHeight + 2 + "px"; }).observe(doc.body);
  };
  return frame;
}

function noteViewer(path) {
  if (viewers[path]) return viewers[path];
  const name = path.split("/").pop();
  const url = "notes/" + path.split("/").map(encodeURIComponent).join("/");
  const body = el("div", {});
  const box = el("details", { className: "note" }, el("summary", { textContent: name }), link("Open file", url), body);
  let drawn = false;
  box.ontoggle = () => {
    if (!box.open || drawn) return;
    drawn = true;
    if (/\.html?$/i.test(name)) return body.append(htmlNote(url, name));
    if (!/\.pdf$/i.test(name)) return body.append(el("img", { src: url, alt: name, className: "page" }));
    body.textContent = "Loading pages";
    drawPdf(url, body).catch(() => {
      drawn = false;
      body.textContent = "Could not show the pages here. Use Open file.";
    });
  };
  return (viewers[path] = box);
}

// Kept between redraws so ticking a box does not close an opened answer.
const answers = {};
const answer = (id, text) => (answers[id] ??= el("details", {}, el("summary", { textContent: "Show answer" }), el("p", { textContent: text })));

// Each question set folds away; it stays open while you tick things elsewhere on the page.
const lists = {};
const questionList = (day, title, items, key, links = []) => (lists[`${day}-${key}`] ??= el("details", { className: "note" },
  el("summary", { textContent: `${title} (${items.length})` }),
  el("ul", {}, ...links.map((l) => el("li", {}, link(l.title, l.url)))),
  el("ol", {}, ...items.map((x, i) => el("li", { className: "q" }, x.q, answer(`d${day}-${key}-${i}`, x.a))))));

// Each day can hold two sets of notes, switched with tabs. The choice survives redraws.
const tabs = {};
function noteTabs(d, mine) {
  if (tabs[d.day]) return tabs[d.day];
  const own = el("div", {}, ...mine);
  const theirs = el("div", { className: "typed", hidden: true });
  const buttons = ["My notes", "Claude’s notes"].map((name) => el("button", { type: "button", textContent: name }));
  let loaded = false;
  const show = (i) => {
    buttons.forEach((b, n) => b.setAttribute("aria-pressed", n === i));
    own.hidden = i !== 0;
    theirs.hidden = i !== 1;
    if (i !== 1 || loaded) return;
    loaded = true;
    theirs.textContent = "Loading notes";
    fetch("notes/" + d.claudeNotes, { cache: "no-cache" })
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then((html) => { theirs.innerHTML = html; })
      .catch(() => { loaded = false; theirs.textContent = "Could not load the notes. Try the tab again."; });
  };
  buttons.forEach((b, i) => { b.onclick = () => show(i); });
  show(0);
  return (tabs[d.day] = el("div", {}, el("div", { className: "tabs" }, ...buttons), own, theirs));
}

let data;
function render() {
  const done = data.topics.filter((t) => isDone(t.id, t.done)).length;

  const days = [...data.days].reverse().map((d) => {
    const notes = d.notes?.length
      ? d.notes.map(noteViewer)
      : [el("p", { className: "muted", textContent: "No notes yet." })];
    return el("article", { className: "card", id: `day-${d.day}` },
      el("p", { className: "eyebrow", textContent: `Day ${d.day} · ${d.date}` }),
      el("h3", { textContent: d.title }),
      el("p", { className: "eyebrow", textContent: "Resources" }),
      el("ul", {}, ...d.resources.map((r) => el("li", {}, link(r.title, r.url), ` · ${r.type}${r.paid ? ", paid" : ""}`))),
      el("p", { className: "eyebrow", textContent: "To do" }),
      el("ul", { className: "check" }, ...d.tasks.map((t, i) => tickRow(`d${d.day}-${i}`, t.title, t.done))),
      ...(d.questions ? [questionList(d.day, "Practice questions", d.questions, "q")] : []),
      ...(d.sheets || []).map((s, i) => questionList(d.day, s.title, s.questions, `s${i}`, s.links)),
      ...(d.credit ? [el("p", { className: "muted credit" }, link(d.credit.text, d.credit.url))] : []),
      ...(d.claudeNotes ? [noteTabs(d, notes)] : [el("p", { className: "eyebrow", textContent: "My notes" }), ...notes]),
      el("div", { className: "actions" },
        link("Post on X", intent(`Day ${d.day} of quant prep: ${d.title}.`, `${SITE}d/${d.day}/`), "btn")));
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

const themeButton = document.getElementById("theme");
const nameThemeButton = () => {
  themeButton.textContent = document.documentElement.dataset.theme === "dark" ? "Light mode" : "Dark mode";
};
themeButton.onclick = () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  localStorage.setItem("quant-prep-theme", next);
  nameThemeButton();
};
nameThemeButton();
