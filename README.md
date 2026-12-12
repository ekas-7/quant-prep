# Quant prep, one day at a time

**Site:** https://ekas-7.github.io/quant-prep/

A day is added only after we have talked it through and agreed on it.

- Topic order starts with Phase 1 (probability) of [The Quant Prep](https://github.com/shreejitverma/The-Quant-Prep).
- `data.json` holds the topic list and the agreed days.
- `notes/day-NN/` holds iPad and typed notes. This repository is public.
- After editing `data.json`, run `python3 build.py` to redraw the X cards, then commit and push.

## Shape of a day in `data.json`

```json
{"day": 1, "date": "2026-01-01", "title": "Counting",
 "resources": [{"title": "Name", "url": "https://...", "type": "article", "paid": false}],
 "tasks": [{"title": "Read the note", "done": false}]}
```

Create `notes/day-NN/.gitkeep` with each new day so uploads have a folder.
