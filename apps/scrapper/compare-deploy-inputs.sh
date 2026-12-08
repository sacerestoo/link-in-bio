#!/bin/sh
# 0 = equivalent; 1 = changed or not provably equivalent.
set -eu
[ "$#" -eq 2 ] || exit 1
root=$(git rev-parse --show-toplevel) || exit 1
for sha in "$@"; do
  case "$sha" in
    ''|*[!0-9a-f]*) exit 1 ;;
  esac
  [ "${#sha}" -eq 40 ] || exit 1
  git -C "$root" cat-file -e "$sha^{commit}" 2>/dev/null || exit 1
done
git -C "$root" diff --quiet "$1" "$2" -- apps/scrapper packages/contracts || exit 1
