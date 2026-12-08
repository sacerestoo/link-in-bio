# Authentication

Authentication lets a visitor sign in with an email one-time code or a social
provider; staging also has a one-click account for test verification.

## Sub-features

- auth-email-otp: request and complete an email one-time-code sign-in.
- auth-social: start Google, Twitter, or LINE sign-in.
- auth-test-login: sign into the staging test account with one click.
- auth-redirect: return to the requested page after sign-in.

## How to get to it (user POV)

Open https://staging.foundly.cc/sign-in?redirectTo=%2Fstaging-test. The
registration entry is linked from the sign-in panel.

## Driving it with Ego Browser

Preconditions:

- The staging deployment includes the Staging test login button.
- The session is signed out or belongs to the staging test account.

- **Open sign-in.** Navigate to
  https://staging.foundly.cc/sign-in?redirectTo=%2Fstaging-test. Confirm the
  email field, Send code, Google, Twitter, and LINE controls.
- **Check the one-click control.** Confirm the accessible button name Staging
  test login. If it is absent, stop here and report the staging deployment
  prerequisite; do not switch or sign out another account.
- **Sign in once.** Click Staging test login. Wait for
  https://staging.foundly.cc/staging-test and request /v1/auth/get-session from
  the page. Confirm the user email is staging-test@example.com.
- **Check redirect preservation.** Repeat with a different safe staging path
  only if the prior test session is still the test account; confirm the same
  requested path is opened.

## Gotchas

- The test button is staging-only. Password-based registration is disabled;
  normal registration uses the existing email-code flow.
- A current authenticated session may redirect away from sign-in. Do not sign
  out a non-test user to reach the form.
- As observed on 2026-12-08, the deployed staging sign-in response contained the
  email-code controls but no Staging test login button. Authenticated
  verification must stop until the updated staging deployment is available.
- Never capture the test password or session token.
