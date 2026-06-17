#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

manifest="claude-anti-rust/.claude-plugin/plugin.json"
version=$(grep -oE '"version"[[:space:]]*:[[:space:]]*"[^"]+"' "$manifest" | head -1 | sed -E 's/.*"([^"]+)"$/\1/')
if [ -z "$version" ]; then
  echo "Could not read version from $manifest" >&2
  exit 1
fi

archive="claude-anti-rust-v${version}.zip"
rm -f "$archive"
zip -r "$archive" claude-anti-rust \
  -x '*/.git/*' \
  -x '*/node_modules/*' \
  -x '*/tmp/*'
echo "Created $archive"
