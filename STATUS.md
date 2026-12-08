# STATUS

- 2026-12-08: Repo scaffolded locally. Data vendored from zengin-code/source-data (updated_at 20261207): banks.json (1,146 banks), branches/*.json (1,388 files), generated branches-index.json (28,942 branches for banks in banks.json, ~2.0MB) and meta.json.
- 2026-12-08: Site implemented (index.html / style.css / app.js, vanilla JS, no build, no CDN). Forward/reverse search, normalization (width, kana/hira, small-kana folding), branch list per bank, copy buttons.
- 2026-12-08: Added GitHub Actions auto-update workflow (.github/workflows/update-data.yml): weekly cron Mon 03:17 UTC + workflow_dispatch; runs scripts/update-data.py (shared with manual updates); commits/pushes only when data/ changed.
- 2026-12-08: Published: public repo toyfer/zengin-search created, pushed, GitHub Pages enabled (main branch root) → https://toyfer.github.io/zengin-search/ live (HTTP 200).
- 2026-12-08: Fixed a stray committed `.source-data` symlink (local build artifact) that broke both the Pages artifact upload and the first workflow run; removed it, fixed .gitignore, hardened update-data.py against symlinks.
- 2026-12-08: workflow_dispatch run 47990283154 completed SUCCESS and made no commit (data already current) — auto-update proven end-to-end, including the no-change → no-empty-commit path.
