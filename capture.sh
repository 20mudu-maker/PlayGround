#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

: "${CAPTURE_URL:?Set CAPTURE_URL to the preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to the screenshot output directory}"
: "${RUNTIME_DIR:?Set RUNTIME_DIR to the omgithub runtime directory}"

mkdir -p "$CAPTURE_DIR"

start=$SECONDS
set +e
/usr/bin/time -p node "$RUNTIME_DIR/scripts/default-capture.mjs"
status=$?
set -e

echo "[capture] completed in $((SECONDS - start))s with exit $status"

if [[ $status -eq 75 || $status -eq 1 ]]; then
  exit "$status"
fi

if [[ ! -f "$CAPTURE_DIR/final-desktop.png" || ! -f "$CAPTURE_DIR/final-mobile.png" ]]; then
  echo "Capture rendering defect: expected desktop and mobile screenshots were not created." >&2
  exit 1
fi

exit 0
