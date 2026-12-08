# Foundly staging feature map

Use the deployed staging app at https://staging.foundly.cc for every feature in
this map. Read [SKILL.md](../SKILL.md) first; it defines the staging-only
launch, session check, evidence, and cleanup rules.

## Preconditions

- The staging app and its health endpoint respond successfully.
- The Staging test login button is deployed and the test account can sign in.
- Before editing, record the current test profile through GET
  /v1/pages/staging-test.
- If a run is already signed in as another account, preserve that session and
  stop before mutation.

## Features

- [Home](home.md): landing page and navigation.
- [Authentication](authentication.md): email OTP, social sign-in, and
  staging-only one-click test login.
- [Profile](profile.md): profile name and bio, profile image upload,
  replacement, crop, and removal.
- [Profile Bento items](bento-items.md): all supported link, text, media, map,
  and section behavior on the profile editor.
- [Account settings](account-settings.md): account name update and persistence.
