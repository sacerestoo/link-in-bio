#!/bin/sh
# Vercel: 0 skips the build; 1 proceeds. Missing history always builds.
root=$(git rev-parse --show-toplevel) || exit 1
previous=${VERCEL_GIT_PREVIOUS_SHA:-}
candidate=${VERCEL_GIT_COMMIT_SHA:-}
# Allow an explicit redeployment of the same commit (for env changes).
[ "$previous" != "$candidate" ] || exit 1
sh "$root/apps/scrapper/compare-deploy-inputs.sh" "$previous" "$candidate"
