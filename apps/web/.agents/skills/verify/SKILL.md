---
name: verify
description:
  Verify Foundly's deployed staging web UI with Ego Browser, including
  authenticated profile and Bento flows.
---

# Foundly staging verification

This playbook targets the deployed staging app at https://staging.foundly.cc. Do
not switch to another deployment or edit the staging test account through direct
API writes.

## Launch

The staging Workers are already deployed services; there is no app process to
start for this playbook. Before browser work, run ego-browser skill and follow
its installed guide. Use one Ego Browser TaskSpace and one page for this
verification run.

Check that the deployed app is ready:

    curl -sS -D - https://staging.foundly.cc/ -o /tmp/foundly-staging-home.html
    curl -fsS https://staging.foundly.cc/v1/health

The home route should return HTTP 200 and the health endpoint should return an
ok response. Then open the staging sign-in page in Ego Browser:

    https://staging.foundly.cc/sign-in?redirectTo=%2Fstaging-test

## Doctor

Run the health checks above when the app, a route, or a browser session behaves
unexpectedly. In Ego Browser, request /v1/auth/get-session from the current page
and confirm the user is staging-test@example.com before any profile or settings
mutation.

If the sign-in route redirects to another profile, the session is not the test
account. Do not sign out, edit, or delete that account. If the Staging test
login button is absent, stop authenticated verification and report that the
staging deployment does not contain the test-login change yet.

The staging test account uses handle staging-test. Read its original page
response from /v1/pages/staging-test before changing anything; record name, bio,
image state, image crop, and Bento item IDs and values.

## Drive

Use Ego Browser snapshots for accessible names and exact page state. Do not use
Playwright or a test-only endpoint to create or mutate product data.

User routes:

- Home: https://staging.foundly.cc/
- Sign in: https://staging.foundly.cc/sign-in?redirectTo=%2Fstaging-test
- Test profile: https://staging.foundly.cc/staging-test
- Account settings: https://staging.foundly.cc/settings

Use the Staging test login button once, wait for /staging-test, and confirm the
session email before proceeding. For profile image files and Bento media, use
the real file-picker flow: wait for the file chooser, click the relevant
accessible button, and set a file in that chooser.

The profile and Bento maps define the user steps, controls, and item-specific
persistence checks.

## Evidence

Create a unique directory under
/tmp/foundly-staging-verification-<date>-<purpose>. Keep the action sequence, a
full-page Ego Browser snapshot, and a screenshot for each feature proof. Record
read-only response status and the resulting values from GET
/v1/pages/staging-test.

For mutations, save the original state first, prove the changed value after
reload, restore the original through the UI, and verify the restored response
after reload. Use the test account only. Never save its password, session
tokens, or another user's profile data in evidence.

If the staging test page has a pre-existing image or Bento item, preserve it.
Replacing or removing a profile image can delete the previous R2 object. If a
value cannot be restored, stop and report the remaining state.

## Cleanup

Restore the test profile name, bio, image, crop, and Bento items to the values
recorded before the run. Confirm the final GET /v1/pages/staging-test response
matches that baseline.

Finish the Ego Browser TaskSpace with keep empty after evidence has been saved.
Do not sign out, clear browser storage, or close a page owned by the user. The
staging services are not started by this playbook and must not be stopped.

Keep evidence under /tmp so it remains available after browser cleanup.

## Helpers

No project-specific browser helper is required.
