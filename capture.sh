#!/usr/bin/env bash
set -euo pipefail

/usr/bin/time -p bash -n start.sh
: "${CAPTURE_URL:?Set CAPTURE_URL}" "${CAPTURE_DIR:?Set CAPTURE_DIR}"
/usr/bin/time -p mkdir -p "$CAPTURE_DIR"

cd "$(dirname "$0")"
/usr/bin/time -p node /home/runner/work/_temp/omgithub-runtime/scripts/default-capture.mjs
