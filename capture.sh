#!/usr/bin/env bash
set -uo pipefail

cd "$(dirname "$0")"

: "${CAPTURE_URL:?CAPTURE_URL is required}"
: "${CAPTURE_DIR:?CAPTURE_DIR is required}"

run_timed() {
  echo "[$(date -u +%H:%M:%S)] $*"
  /usr/bin/time -p "$@"
}

run_timed mkdir -p "$CAPTURE_DIR"

RUNTIME_CAPTURE="${RUNTIME_DIR:-/home/runner/work/_temp/omgithub-runtime}/scripts/default-capture.mjs"
if [[ ! -f "$RUNTIME_CAPTURE" ]]; then
  echo "Capture infrastructure script not found: $RUNTIME_CAPTURE" >&2
  exit 75
fi

export CAPTURE_URL CAPTURE_DIR
set +e
run_timed node "$RUNTIME_CAPTURE"
status=$?
set -e

if [[ $status -ne 0 ]]; then
  echo "Capture failed with exit $status" >&2
  exit "$status"
fi

for image in final-desktop.png final-mobile.png; do
  if [[ ! -s "$CAPTURE_DIR/$image" ]]; then
    echo "Missing rendered capture: $CAPTURE_DIR/$image" >&2
    exit 1
  fi
done

echo "Captured desktop and mobile screenshots in $CAPTURE_DIR"
exit 0
