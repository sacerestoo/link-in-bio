# Account settings

Account settings let the signed-in owner update the account's full name while
viewing the account email and password settings.

## Sub-features

- settings-account: open the protected Account settings page.
- settings-name: change the account full name and confirm it persists.
- settings-read-only: confirm the account email and password controls are not
  editable.

## How to get to it (user POV)

Open https://staging.foundly.cc/settings while signed in with the staging test
account.

## Driving it with Ego Browser

Preconditions:

- The current session is staging-test@example.com.
- The staging test account's original full name has been recorded.

- **Open settings.** Navigate to https://staging.foundly.cc/settings. Confirm
  the Account section and the Full name, Email, and Password fields.
- **Update the name.** Record the original #full-name value. Fill it with a
  temporary name of at most 30 characters, then click Update. Confirm the status
  “Full name has been updated successfully.”
- **Confirm persistence.** Reload. Confirm #full-name still contains the
  temporary name.
- **Restore the name.** Fill the original name, click Update, confirm the
  success status, reload, and confirm the original value persists.
- **Check read-only fields.** Confirm #email is disabled and the password
  control cannot be edited.
- **Capture proof.** Save snapshots and screenshots for the update action,
  persisted value, and restored value without saving account details.

## Gotchas

- Do not click Delete account.
- A session belonging to another account is not a valid test precondition.
  Preserve it and stop before editing its name.
- Do not report the save as successful until the value survives reload and the
  original value is restored.
