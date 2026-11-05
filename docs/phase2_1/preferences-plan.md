# Expiration warning preferences

Approved task: view the current expiration-warning threshold in Preferences, edit it from 3 to 5 days, save with confirmation, use the new value in Kitchen, and persist it after reload. Cancel discards changes. This is one moderate vertical task.

Use a dedicated preferences.js module with a 3-day default, a 1-to-30 whole-day input, and a separate local storage key. Kitchen uses the saved threshold in the existing filter label, filter predicate, and warning badges. Preserve all other filter and sort choices. Do not change Shopping or Recipes.

Verify offline in Chrome: initial value, actual Kitchen results at the threshold boundary, warning appearance, save/reload, Cancel, navigation with an unsaved draft, invalid inputs, malformed stored data, and failed storage writes. Update the Preferences write-up to describe implemented behavior and capture the task screens.
