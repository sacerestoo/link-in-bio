# Bento items

The profile owner can add, edit, arrange, and delete Bento items; each item type
has different content, controls, layouts, and visitor behavior.

## Sub-features

- bento-shared: add, arrange, choose allowed size presets, delete, and persist
  items.
- bento-link: add an HTTPS link, inspect provider metadata and title, edit the
  title, add/replace/remove its image, and confirm its visitor link target.
- bento-text: edit text, horizontal and vertical alignment, background color,
  and optional external link.
- bento-media: upload image or video, edit caption and optional link, and crop
  images.
- bento-map: display a location, edit caption and map position, zoom, use the
  current-location control, and open the location in Google Maps.
- bento-section: edit a section title and confirm its full-banner layout when a
  section already exists.

## How to get to it (user POV)

Open https://staging.foundly.cc/staging-test and sign in with the staging test
account. Use the Add link, Add text item, Add map, and Add media controls in the
editor toolbar.

## Driving it with Ego Browser

Preconditions:

- The current session is staging-test@example.com.
- GET /v1/pages/staging-test has been saved as the baseline, including every
  Bento item ID and value.
- A valid video fixture under 5 MB is available for the video-specific media
  check. Accepted video types are MP4, WebM, and QuickTime.

- **Create image fixtures.** Use the home.png and profile-before.png screenshots
  created by the Profile recipe. Confirm both are distinct PNG files under 5 MB
  before uploading.
- **Add a link.** Choose Add link, enter https://youtube.com/, and submit.
  Confirm one link item appears with its fetched title/provider data. Edit Link
  title, verify the title after reload, and inspect that the visitor link
  targets the saved HTTPS URL in a new tab without navigating away.
- **Check link image controls.** Use the real file chooser from Add link image,
  then Replace link image, and Remove link image. Confirm the preview changes
  and the saved link metadata returns to its original image state.
- **Check link layouts.** Exercise Small square, Half banner, Landscape,
  Portrait, and Large square. Confirm the selected control has aria-pressed and
  the layout remains after reload.
- **Add and style text.** Choose Add text item, fill Text content, and confirm
  it persists after reload. Open Open text style options and exercise Align text
  left, center, and right; Align text to the top, center, and bottom; a palette
  background; and a custom valid hex color. Add an optional text link, confirm
  Open text link points to it, then clear the link and restore the original
  style.
- **Check text layouts.** Exercise Small square, Half banner, Landscape,
  Portrait, and Large square; confirm each selection and persisted layout after
  reload.
- **Add image media.** Choose Add media, set a PNG through its file chooser, and
  confirm an image item renders. Enter Media caption, add an optional media
  link, and confirm both persist after reload. Choose Crop media, apply a crop,
  and verify it remains after reload.
- **Add video media.** Choose Add media and set the valid video fixture through
  its file chooser. Confirm the video renders and plays, then verify its caption
  and optional link if present.
- **Check media layouts.** Exercise Small square, Landscape, Portrait, and Large
  square; confirm each selection and persisted layout after reload. Do not test
  a Fit control; no user-facing fit control is present.
- **Add and control a map.** Choose Add map. Confirm the default map renders,
  enter Map caption, open map controls, exercise Zoom in and Zoom out, then
  close controls. Move the map to a different location and verify the saved map
  location and Google Maps link after reload.
- **Check map layouts.** Exercise Small square, Landscape, Portrait, and Large
  square; confirm each selection and persisted layout after reload.
- **Check current location.** Choose Use current location only when the browser
  already grants location permission. If a permission prompt appears, stop and
  ask the user; do not bypass the prompt.
- **Check sections.** If a section already exists in the baseline, edit Section
  title, reload to confirm it, then restore the original title. If no section
  exists, record it as verified-unreachable: the staging test profile has no
  section fixture and the editor toolbar currently has no Add section control.
- **Delete test items.** Delete every item created by this run through its
  Delete item button. Reload and confirm GET /v1/pages/staging-test matches the
  baseline item IDs, layouts, data, and styles.
- **Capture proof.** Save snapshots and screenshots for each item type, the
  visible actions, and persisted results. Keep external links unopened and do
  not save credentials.

## Gotchas

- Link and text items allow Small square, Half banner, Landscape, Portrait, and
  Large square. Media and map allow Small square, Landscape, Portrait, and Large
  square. Section allows Full banner only.
- Media accepts GIF, JPEG, PNG, MP4, WebM, and QuickTime files up to 5 MB. Crop
  is an image control; do not expect it for video.
- If no valid video fixture is available, report the video-specific check as
  verified-unreachable instead of treating the image upload as video coverage.
- The current editor has no user-facing Fit control for media, even though media
  data has a fit field.
- The section item type supports a title but is not currently addable through
  the editor toolbar. Never create one through a direct API write.
- Map rendering requires the staging Mapbox setting and network access. If only
  the fallback or Retry state appears, report map interactions as blocked.
- Use current location may request browser permission. Never bypass a
  browser-owned prompt.
- Restore the entire baseline before cleanup; an empty baseline must return to
  no Bento items.
