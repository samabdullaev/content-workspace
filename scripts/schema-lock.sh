#!/usr/bin/env bash
# Serialises schema changes when several agents work at once:
#   scripts/schema-lock.sh npm run db:apply
# Takes an atomic mkdir lock, runs the command, then releases the lock.
set -euo pipefail
LOCK=/tmp/postbrain-schema.lock
for _ in $(seq 1 180); do
  if mkdir "$LOCK" 2>/dev/null; then
    trap 'rmdir "$LOCK"' EXIT
    "$@"
    exit $?
  fi
  sleep 2
done
echo "schema lock busy for 6 minutes; try again" >&2
exit 1
