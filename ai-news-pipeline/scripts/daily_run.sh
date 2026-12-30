#!/usr/bin/env bash
set -euo pipefail

# Daily runner for ai-news-pipeline (creates coupled output/<YYYY-MM-DD>/<slug>/ folders).
# Example cron entry (runs daily at 07:30 local time):
#   30 7 * * * /home/neerajpandey/panda/pandascodingschool-app/ai-news-pipeline/scripts/daily_run.sh >> /home/neerajpandey/panda/pandascodingschool-app/ai-news-pipeline/output/cron.log 2>&1

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

PYTHON="$ROOT_DIR/.venv/bin/python"
if [[ ! -x "$PYTHON" ]]; then
  echo "error: virtualenv python not found at $PYTHON" >&2
  exit 1
fi

TODAY="$(date +%F)"
echo "=== ai-news-pipeline daily run: $TODAY ==="
"$PYTHON" -m ainews run --date "$TODAY"
"$PYTHON" -m ainews validate "$ROOT_DIR/output/$TODAY" || true
echo "=== finished: $ROOT_DIR/output/$TODAY ==="
