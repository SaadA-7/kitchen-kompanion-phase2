# Vertical prototyping in the Preferences tab

## Report text

We start in the Preferences tab, where the user can see the current expiration-warning period. By default, Kitchen's Expiring Soon filter includes food expiring within three days. A user who wants more time to plan meals can select Edit warning period, change the value from three to five days, and save their preferences. The confirmation explains that Kitchen now highlights food expiring within five days.

When the user returns to Kitchen and turns on Expiring Soon, the filter uses the saved value. Its label also changes to five days, and the expiration badges use the same threshold. For example, a food item expiring in five days now appears in the filtered inventory. This connects the preference to a visible result in the app, reducing the gulf of evaluation because users can check what their change accomplished.

The edit form begins with the saved value, supporting recognition over recall. Cancel discards an unfinished change, while Save commits it and returns to the settings summary. The input accepts whole numbers from one to thirty, which prevents unsupported warning periods. Reopening Preferences or reloading the page preserves the saved choice. Together, these interactions demonstrate a complete moderate vertical task: view a setting, enter a change, save it, and verify its effect. The setting controls in-app inventory warnings; it does not send device notifications.

One area for future evaluation is whether users understand that this setting applies to Kitchen. The helper text and confirmation name Kitchen explicitly, but a user study would be needed to confirm that the scope is clear. The Recipes filter retains its existing behavior and is not controlled by this preference.

## Demonstration steps

1. Start in a fresh test browser profile so the default is three days.
2. Add a Kitchen item named Broccoli with five days until expiration using the existing Add Food form. The original demo inventory has no item expiring in four or five days, so this makes the difference visible.
3. Open Preferences and select Edit warning period.
4. Enter 5 and select Save preferences. Observe the confirmation and updated summary.
5. Select Back to Kitchen and turn on Expiring Soon. Broccoli is included, the label shows five days, and its expiration badge is highlighted.
6. Return to Preferences, enter another value, and Cancel. The saved five-day setting remains.
7. Reload and reopen Preferences to confirm persistence.

## Screenshots

![Editing the warning period](../output/preferences/screenshots/01-edit-warning.png)

![Saved preference and confirmation](../output/preferences/screenshots/02-saved-warning.png)

![Kitchen applies the five-day threshold](../output/preferences/screenshots/03-kitchen-five-days.png)

## Development verification

Offline Chrome checks passed for save/confirmation, actual Kitchen filter results and warning badges, reload persistence, Cancel, discarding drafts on navigation, invalid inputs, valid range boundaries, failed storage writes, and malformed stored preferences. No JavaScript page errors were reported. This is development verification, not a user study.
