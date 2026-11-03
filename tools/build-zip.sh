#!/usr/bin/env bash
# Build the zip that Appearance -> Themes -> Add New -> Upload Theme expects:
# one top-level `invergis/` directory, no repository scaffolding inside it.
set -euo pipefail
cd "$(dirname "$0")/.."

version=$(sed -n 's/^Version:[[:space:]]*\(.*\)$/\1/p' style.css | head -1 | tr -d '[:space:]')
[ -n "$version" ] || { echo "could not read Version from style.css" >&2; exit 1; }

out="$PWD/invergis-${version}.zip"
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT

git archive HEAD --prefix=invergis/ | tar -x -C "$stage"

# Repository scaffolding is not part of the theme.
rm -rf "$stage/invergis/tools" "$stage/invergis/.github" \
       "$stage/invergis/CHANGELOG.md" "$stage/invergis/.gitignore" \
       "$stage/invergis/.gitattributes"

rm -f "$out"
( cd "$stage" && zip -qr "$out" invergis )
echo "$out"
unzip -l "$out" | tail -2
