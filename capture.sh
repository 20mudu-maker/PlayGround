#!/usr/bin/env bash
set -euo pipefail

timed() {
  echo "[timed] $*"
  /usr/bin/time -p "$@"
}

: "${CAPTURE_URL:?Set CAPTURE_URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR}"

RUNTIME_DIR="${RUNTIME_DIR:-/home/runner/work/_temp/omgithub-runtime}"
CAPTURE_SCRIPT="$RUNTIME_DIR/scripts/default-capture.mjs"

export CAPTURE_URL CAPTURE_DIR

if [[ ! -f "$CAPTURE_SCRIPT" ]]; then
  echo "Capture script not found: $CAPTURE_SCRIPT" >&2
  exit 1
fi

timed mkdir -p "$CAPTURE_DIR"
set +e
timed node "$CAPTURE_SCRIPT"
status=$?
set -e

if [[ $status -ne 0 ]]; then
  echo "Capture failed with exit code $status" >&2
  exit "$status"
fi

for image in final-desktop.png final-mobile.png; do
  if [[ ! -s "$CAPTURE_DIR/$image" ]]; then
    echo "Missing or empty capture: $CAPTURE_DIR/$image" >&2
    exit 1
  fi
done

exit 0
