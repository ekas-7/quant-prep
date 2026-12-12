#!/usr/bin/env python3
"""Draw the X preview cards and write one share page per agreed day. Needs Google Chrome."""
import html, json, pathlib, subprocess, tempfile

ROOT = pathlib.Path(__file__).resolve().parent
SITE = "https://ekas-7.github.io/quant-prep/"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

CARD = """<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="{root}/style.css">
<style>
body{{padding:0;width:1200px;height:630px;overflow:hidden;position:relative;background:linear-gradient(180deg,#e9efff,#fff 55%)}}
.sky{{position:absolute;inset:0 0 auto 0;height:230px;background:url({root}/assets/sky-hero.webp) center 30%/cover;opacity:.55;-webkit-mask-image:linear-gradient(#000,transparent)}}
.text{{position:absolute;left:72px;top:150px;width:730px}}
.eyebrow{{font-size:22px}} h1{{font-size:{size}px;margin:20px 0 24px}} p.sub{{font-size:28px;color:var(--muted)}}
.g{{background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent}}
.face{{position:absolute;right:72px;top:165px;width:300px;height:300px;border-radius:50%;background:#f1e6ff;overflow:hidden;display:flex;align-items:flex-end;justify-content:center}}
.face img{{height:92%}}
</style><body><div class="sky"></div><div class="text"><div class="eyebrow">{eyebrow}</div><h1>{head}</h1><p class="sub">{sub}</p></div>
<div class="face"><img src="{root}/assets/character.png" alt=""></div></body>"""

PAGE = """<!doctype html><meta charset="utf-8"><title>{title}</title>
<meta property="og:title" content="{title}"><meta property="og:description" content="{desc}">
<meta property="og:image" content="{site}d/{n}/og.png"><meta property="og:url" content="{site}d/{n}/">
<meta name="twitter:card" content="summary_large_image">
<meta http-equiv="refresh" content="0; url=../../#day-{n}"><a href="../../#day-{n}">{title}</a>
"""

def draw(out, eyebrow, head, sub, size=76):
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        page = pathlib.Path(tmp, "card.html")
        page.write_text(CARD.format(root=ROOT.as_uri(), eyebrow=eyebrow, head=head, sub=sub, size=size))
        subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
                        f"--user-data-dir={tmp}/profile", "--allow-file-access-from-files",
                        "--window-size=1200,630", "--virtual-time-budget=3000",
                        f"--screenshot={out}", page.as_uri()], check=True, capture_output=True, timeout=60)

draw(ROOT / "og.png", "Quant prep", 'Learned <span class="g">one day</span> at a time.', "We agree on the topic, study it and keep notes.", 68)
for d in json.loads((ROOT / "data.json").read_text())["days"]:
    n, title = d["day"], html.escape(d["title"])
    draw(ROOT / "d" / str(n) / "og.png", f"Quant prep · day {n}", title, d["date"], 64)
    (ROOT / "d" / str(n) / "index.html").write_text(PAGE.format(title=f"Day {n}: {title}", desc="Quant prep, one day at a time.", site=SITE, n=n))
