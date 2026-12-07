#!/usr/bin/env bash
set -euo pipefail
[[ "$RELEASE_PR_NUMBER" =~ ^[1-9][0-9]*$ ]]
expected="https://pr-$RELEASE_PR_NUMBER.preview.foundly.cc"
test "$PREVIEW_URL" = "$expected"
repo="repos/$GITHUB_REPOSITORY"
pr="$(gh api "$repo/pulls/$RELEASE_PR_NUMBER")"
if ! jq -e --arg sha "$CANDIDATE_SHA" --arg repo "$GITHUB_REPOSITORY" '
    .state == "open" and .head.sha == $sha and .head.repo.full_name == $repo and .base.ref == "main"
  ' <<< "$pr" >/dev/null; then
  exit 0
fi
marker='<!-- foundly-web-preview -->'
body="$(printf '%s\n[웹 Preview 열기](%s)' "$marker" "$PREVIEW_URL")"
existing="$(gh api --paginate "$repo/issues/$RELEASE_PR_NUMBER/comments?per_page=100" --jq '.[] | select(.user.login == "github-actions[bot]" and (.body | startswith("<!-- foundly-web-preview -->"))) | .id')"
if [[ -n "$existing" ]]; then
  gh api -X PATCH "$repo/issues/comments/${existing%%$'\n'*}" -f body="$body" --silent
else
  gh api -X POST "$repo/issues/$RELEASE_PR_NUMBER/comments" -f body="$body" --silent
fi
