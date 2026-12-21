#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "$0")"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
python3 - "$tmp/index.html" <<'PY'
import pathlib,sys
html=pathlib.Path('index.html').read_text(encoding='utf-8')
js=pathlib.Path('tests/smoke.js').read_text(encoding='utf-8')
pathlib.Path(sys.argv[1]).write_text(html.replace('</body>','<script>\n'+js+'\n</script></body>'),encoding='utf-8')
PY
args=(--headless --disable-gpu --disable-dev-shm-usage --no-first-run --disable-background-networking --user-data-dir="$tmp/profile" --virtual-time-budget=5000 --dump-dom "file://$tmp/index.html")
if [ "$(id -u)" -eq 0 ]; then args=(--no-sandbox "${args[@]}"); fi
"${CHROMIUM:-chromium}" "${args[@]}" >"$tmp/output" 2>"$tmp/log"
if ! grep -q 'data-smoke="PASS"' "$tmp/output"; then
  grep 'data-smoke=' "$tmp/output" || tail -25 "$tmp/log"
  exit 1
fi
printf '%s\n' 'PASS: offline demo, file input, quoted CSV, duplicate and transfer rules, invalid date, ambiguity, download.'
