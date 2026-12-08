# STATUS

- 2026-12-08: Repo scaffolded locally. Data vendored from zengin-code/source-data (updated_at 20261207): banks.json (1,146 banks), branches/*.json (1,388 files), generated branches-index.json (28,942 branches for banks in banks.json, ~2.0MB) and meta.json.
- 2026-12-08: Site implemented (index.html / style.css / app.js, vanilla JS, no build, no CDN). Forward/reverse search, normalization (width, kana/hira, small-kana folding), branch list per bank, copy buttons.
- 2026-12-08: Added GitHub Actions auto-update workflow (.github/workflows/update-data.yml): weekly cron Mon 03:17 UTC + workflow_dispatch; runs scripts/update-data.py (shared with manual updates); commits/pushes only when data/ changed.
