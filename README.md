# Realta Lab

Practice copy of the Realta Rhapsody hotel system. All data is fictional. It has no link to a live hotel.

- `src/engine`: hotel rules (front office, outlets, night audit, accounting, stock). The whole hotel is one JSON value.
- `src/ui`: screens. `app.tsx` maps program codes to screens. Programs without their own screen use a practice form from the guide.
- `worker`: passcode gate, one saved state in D1, static files.
- `tools`: official guide to data. Order: `toc.py`, `crawl.py`, `parse.py`, `images.py`, OCR (GitHub Actions), `pack.py`, `derive.py`, `guide.py`, `notes.py <folder> <site url>`.

Local: `npm run dev`. Publish: `npm run build && npx wrangler deploy`. The passcode is in `PASSCODE.txt` (not in git).
`public/guide` is not in git. Build it again with the tools before you publish from a new computer.
