# Profile

An owner can edit the public page name and bio, upload or replace the profile
image, crop it, and remove it.

The profile editor's item-specific behavior is covered in
[Bento items](bento-items.md).

## Sub-features

- profile-public: display the test profile to a visitor.
- profile-name-bio: save and restore the page name and bio.
- profile-image-upload: upload a valid GIF, JPEG, or PNG image no larger than 5
  MB.
- profile-image-change: replace the current image with a different image.
- profile-image-crop: apply a crop and cancel an unapplied crop.
- profile-image-remove: remove the image and return to the no-image state.

## How to get to it (user POV)

Open https://staging.foundly.cc/staging-test. Sign in with the staging test
account to edit the profile.

## Driving it with Ego Browser

Preconditions:

- The current session is staging-test@example.com.
- GET /v1/pages/staging-test has been saved as the baseline.

- **Check the public profile.** Open https://staging.foundly.cc/staging-test.
  Confirm the saved name and bio; confirm image and Bento items match the
  baseline, including when either is absent.
- **Create upload fixtures.** If home.png is not already in the evidence
  directory, capture the full staging home page to that file. Before any
  mutation, capture the test profile to profile-before.png. Confirm both
  screenshots are distinct PNG files under 5 MB; use them as the two upload
  files.
- **Edit name and bio.** Record the original values. Fill textarea[name="name"]
  and textarea[name="bio"] with temporary values. Blur each field, wait for the
  autosave, reload, and confirm both values through the page and GET
  /v1/pages/staging-test.
- **Upload an image.** Start waiting for the file chooser, click Change profile
  image, and set the first PNG. Confirm the new image renders and the returned
  imageKey differs from the baseline.
- **Replace the image.** Start a second file-chooser wait, click Change profile
  image again, and set the other PNG. Confirm a different imageKey and image
  rendering after reload.
- **Apply and cancel crop.** Choose Crop image, change the crop, and choose
  Cancel image crop. Confirm the stored crop is unchanged. Open the crop editor
  again, change the crop, choose Apply image crop, and confirm the crop survives
  reload.
- **Remove the image.** Choose Remove profile image. Reload and confirm imageKey
  and imageCrop are null and the no-image state is visible.
- **Restore profile text.** Restore the original name and bio through the
  textareas. Wait for autosave, reload, and confirm GET /v1/pages/staging-test
  matches the original values.
- **Capture proof.** Save the action sequence, snapshots, screenshots, and
  before/after page responses without credentials or session data.

## Gotchas

- The page autosave is debounced by 1,500 ms. Wait for persisted page data
  instead of treating the edited field as proof.
- Upload uses the hidden input #page-profile-image. Use the Change profile image
  button and the real file chooser.
- Replacing or removing an image can delete its previous R2 object. The test
  profile is currently seeded without an image; if the baseline has one, do not
  replace or remove it.
- Do not finish until the image, crop, name, and bio match their baseline
  values.
