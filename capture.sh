#!/usr/bin/env bash
set -uo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RUNTIME_DIR="${RUNTIME_DIR:-/home/runner/work/_temp/omgithub-runtime}"

if [[ -z "${CAPTURE_URL:-}" || -z "${CAPTURE_DIR:-}" ]]; then
  echo "Set CAPTURE_URL and CAPTURE_DIR." >&2
  exit 1
fi

mkdir -p "$CAPTURE_DIR" || exit 1
export CAPTURE_URL CAPTURE_DIR

cd "$PROJECT_DIR"
/usr/bin/time -p node "$RUNTIME_DIR/scripts/default-capture.mjs"
status=$?

case "$status" in
  75) echo "Temporary capture/navigation failure (exit 75)." >&2; exit 75 ;;
  0) exit 0 ;;
  *) echo "Capture script or rendering defect (exit $status)." >&2; exit 1 ;;
esac
