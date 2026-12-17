#!/usr/bin/env bash
# Starts the version that ran before the current one; nothing is rebuilt.
set -euo pipefail
cd "$(dirname "$0")/.."

[[ -f .deploy/history && $(wc -l <.deploy/history) -ge 2 ]] || { echo "No earlier version to return to" >&2; exit 1; }

export VERSION="$(tail -n 2 .deploy/history | head -n 1)"
docker image inspect "methodonous:$VERSION" >/dev/null
docker compose up --detach --no-build
# Drop the abandoned version, so a second rollback goes one step further back.
sed -i.bak '$d' .deploy/history && rm .deploy/history.bak
echo "Returned to $VERSION"
