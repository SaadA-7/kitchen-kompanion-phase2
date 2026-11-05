// Expiration-warning preferences for the existing Kitchen filter.
const PREFERENCES_KEY = "kk_preferences";
let expirationWarningDays = 3;
let preferencesReadError = false;

try {
  const raw = localStorage.getItem(PREFERENCES_KEY);
  if (raw !== null) {
    const saved = JSON.parse(raw);
    const days = saved?.expirationWarningDays;
    if (!Number.isInteger(days) || days < 1 || days > 30) throw new Error("Invalid warning period");
    expirationWarningDays = days;
  }
} catch {
  preferencesReadError = true;
}

function getExpirationWarningDays() {
  return expirationWarningDays;
}

function openPreferences(message = "") {
  document.getElementById("preferences-summary").hidden = false;
  document.getElementById("preferences-form").hidden = true;
  document.getElementById("preferences-current-days").textContent = `${expirationWarningDays} ${expirationWarningDays === 1 ? "day" : "days"}`;
  document.getElementById("expiration-warning-days").value = expirationWarningDays;
  document.getElementById("preferences-status").textContent = message || (preferencesReadError
    ? "Saved preferences could not be read. Showing the default of 3 days. Save a new value to replace them."
    : "");
}

document.addEventListener("DOMContentLoaded", () => {
  openPreferences();
  const input = document.getElementById("expiration-warning-days");
  document.getElementById("preferences-edit").addEventListener("click", () => {
    input.value = expirationWarningDays;
    document.getElementById("preferences-summary").hidden = true;
    document.getElementById("preferences-form").hidden = false;
    document.getElementById("preferences-status").textContent = "";
    input.focus();
  });
  document.getElementById("preferences-cancel").addEventListener("click", () => {
    openPreferences("Changes discarded. Your saved warning period is unchanged.");
    document.getElementById("preferences-edit").focus();
  });
  document.getElementById("preferences-form").addEventListener("submit", event => {
    event.preventDefault();
    if (!event.target.reportValidity()) return;
    const days = Number(input.value);
    try {
      localStorage.setItem(PREFERENCES_KEY, JSON.stringify({ expirationWarningDays: days }));
    } catch {
      document.getElementById("preferences-status").textContent = "Could not save preferences. Free browser storage and try again. Your saved warning period is unchanged.";
      return;
    }
    expirationWarningDays = days;
    preferencesReadError = false;
    renderKitchenInventory();
    openPreferences(`Preferences saved. Kitchen now highlights food expiring within ${days} ${days === 1 ? "day" : "days"}.`);
    document.getElementById("preferences-edit").focus();
  });
});
