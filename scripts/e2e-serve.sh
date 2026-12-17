#!/usr/bin/env bash
# Builds the site from the test content, with all languages and without Hebrew,
# and serves both behind Caddy.
set -euo pipefail
cd "$(dirname "$0")/.."

export CONTENT_DIR=e2e/fixtures/content
SITE_LANGUAGES=ru,en npm run build
rm -rf out-without-he
mv out out-without-he
SITE_LANGUAGES=ru,en,he npm run build
exec docker compose -f e2e/compose.yaml up --force-recreate --remove-orphans
