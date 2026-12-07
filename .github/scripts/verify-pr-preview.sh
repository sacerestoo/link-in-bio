#!/usr/bin/env bash
set -euo pipefail
: "${ACCESS_ID:?Missing Access service token ID}"
: "${ACCESS_SECRET:?Missing Access service token secret}"
[[ "$PREVIEW_URL" =~ ^https://pr-[1-9][0-9]*\.preview\.foundly\.cc$ ]]
jar="$(mktemp)"
trap 'rm -f "$jar"' EXIT
curl_opts=(--silent --show-error --fail --max-time 25
  --header "CF-Access-Client-Id: $ACCESS_ID"
  --header "CF-Access-Client-Secret: $ACCESS_SECRET")
curl "${curl_opts[@]}" --retry 4 --retry-all-errors "$PREVIEW_URL/v1/health" | jq -e '.ok == true'
curl "${curl_opts[@]}" --header "Origin: $PREVIEW_URL" --request POST \
  --cookie-jar "$jar" "$PREVIEW_URL/v1/auth/preview-sign-in" --output /dev/null
curl "${curl_opts[@]}" --cookie "$jar" "$PREVIEW_URL/v1/auth/session" |
  jq -e '.user.email == "preview-test@example.invalid"'
curl "${curl_opts[@]}" --cookie "$jar" "$PREVIEW_URL/preview-test" --output /dev/null
printf '[PR Preview](%s) passed health, session and server-rendered page checks.\n' "$PREVIEW_URL" >> "$GITHUB_STEP_SUMMARY"
