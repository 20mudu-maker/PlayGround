#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
CAPTURE_URL="${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
CAPTURE_DIR="${CAPTURE_DIR:?Set CAPTURE_DIR to the evidence directory}"

cd "$PROJECT_DIR"
/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
/usr/bin/time -p test -f "${RUNTIME_DIR:?}/scripts/default-capture.mjs"

# The runtime capture helper opens the exact URL, waits for page rendering,
# captures desktop/mobile PNGs, closes its browser, and maps transient navigation
# or browser infrastructure failures to exit status 75.
export CAPTURE_URL CAPTURE_DIR CAPTURE_READY_SELECTOR='#roomLobby'
/usr/bin/time -p node "$RUNTIME_DIR/scripts/default-capture.mjs"
