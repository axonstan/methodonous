#!/usr/bin/env bash
# Builds a new version and only then replaces the running one.
set -euo pipefail
cd "$(dirname "$0")/.."

export VERSION="$(date -u +%Y%m%d-%H%M%S)-$(git rev-parse --short HEAD 2>/dev/null || echo local)"

# A failed build stops here: the running site is not touched.
docker compose build
docker compose up --detach --no-build

mkdir -p .deploy
echo "$VERSION" >>.deploy/history
echo "Deployed $VERSION"
