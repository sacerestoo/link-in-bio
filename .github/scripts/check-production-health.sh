#!/usr/bin/env bash
set -euo pipefail
curl --fail --silent --show-error --retry 3 --retry-all-errors \
  --max-time 15 https://foundly.cc/v1/health | jq -e '.ok == true'
