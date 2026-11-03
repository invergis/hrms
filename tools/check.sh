#!/usr/bin/env bash
# Every check the theme has, in the order that fails fastest.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "== php -l =="
find . -path ./tools -prune -o -name '*.php' -print0 | xargs -0 -n1 php -l > /dev/null
echo "   every file parses"

echo "== duplicate declarations =="
php tools/check-duplicate-declarations.php

echo "== boot =="
php tools/boot-check.php

echo
echo "all checks passed"
