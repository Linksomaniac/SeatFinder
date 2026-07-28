#!/usr/bin/env bash
# Loops the poller forever, ~90s between runs. Deliberately no `set -e`: a
# failed poll run (e.g. AMC scrape hiccup) should log and retry next loop,
# not kill the container and trigger a Fly Machine restart.
set -uo pipefail

echo "SeatFinder poller starting. Polling every ~90s, measured from when the previous run finishes."

while true; do
  echo "--- $(date -u +%FT%TZ) poll start ---"
  npm start
  echo "--- $(date -u +%FT%TZ) poll finished (exit $?), sleeping 90s ---"
  sleep 90
done
