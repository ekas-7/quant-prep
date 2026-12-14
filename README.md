# Quant prep, one day at a time

**Site:** https://ekas-7.github.io/quant-prep/

A day is added only after we have talked it through and agreed on it.

- Topic order starts with Phase 1 (probability) of [The Quant Prep](https://github.com/shreejitverma/The-Quant-Prep).
- Goal: quant roles, researcher first, with machine learning as one strength. Background, coursework and gaps are in [PROFILE.md](PROFILE.md).
- `data.json` holds the topic list and the agreed days.
- Send finished notes to Claude. They go in `notes/day-NN/` and are listed in that day's `"notes"` array, e.g. `"notes": ["day-01/counting.pdf"]`. The site shows PDFs, images and HTML pages (with scripts off) in the page. This repository is public.
- A day can also have `"claudeNotes": "day-01/claude.html"`, a short typed summary shown in a second tab beside mine.
- After editing `data.json`, run `python3 build.py` to redraw the X cards, then commit and push.

## Shape of a day in `data.json`

```json
{"day": 1, "date": "2026-01-01", "title": "Counting",
 "resources": [{"title": "Name", "url": "https://...", "type": "article", "paid": false}],
 "tasks": [{"title": "Read the note", "done": false}]}
```

Create `notes/day-NN/` when the first notes for a day arrive.
