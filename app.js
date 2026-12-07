let activeLocation = "All";
const selectedLocations = new Set();
const ALL_LOCATIONS = ["Fridge", "Pantry", "Freezer"];
let expiringOnly = false;
let searchQuery = "";
let sortBy = "expiry";
let editingFoodId = null;
let foodDialogReturnId = "open-add-modal-btn";

function switchTab(tabId, btnElement) {
  const tabs = document.querySelectorAll(".tab-content");
  tabs.forEach((tab) => tab.classList.remove("active"));

  const buttons = document.querySelectorAll(".nav-button");
  buttons.forEach((btn) => btn.classList.remove("active"));

  document.getElementById(tabId).classList.add("active");
  btnElement.classList.add("active");
  if (tabId === "tab-preferences") openPreferences();
}

function formatExpirationText(days) {
  if (!Number.isFinite(days)) return "No date";
  if (days < 0) return "Expired";
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days < 30) return `In ${days} days`;
  const months = Math.round(days / 30);
  return `In ${months} ${months === 1 ? "mo" : "mos"}`;
}

function formatUnit(quantity, unit) {
  const singularMap = {
    cups: "cup",
    lbs: "lb",
    boxes: "box",
    cans: "can",
    eggs: "egg",
    bags: "bag"
  };
  const pluralMap = {
    bag: "bags",
    box: "boxes",
    cup: "cups",
    can: "cans",
    egg: "eggs",
    lb: "lbs",
    loaf: "loaves",
    pack: "packs",
    bottle: "bottles"
  };
  if (quantity === 1 && singularMap[unit]) return singularMap[unit];
  if (quantity !== 1 && pluralMap[unit]) return pluralMap[unit];
  return unit;
}

function syncLocationFilterButtons() {
  const isAll = selectedLocations.size === 0;
  document.querySelectorAll(".filter-btn").forEach((btn) => {
    const loc = btn.dataset.location;
    const isActive = loc === "All" ? isAll : selectedLocations.has(loc);
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-pressed", String(isActive));
  });
}

function renderKitchenInventory() {
  const grid = document.getElementById("inventory-grid");
  const title = document.getElementById("inventory-count-title");
  if (!grid) return;

  // Keep multi-select filters in sync if another tab (e.g. purchase-review.js) resets activeLocation to "All".
  if (activeLocation === "All" && selectedLocations.size > 0) {
    selectedLocations.clear();
    syncLocationFilterButtons();
  }

  const warningDays = getExpirationWarningDays();
  document.getElementById("expiring-soon-label").textContent =
    `Expiring (\u2264 ${warningDays} ${warningDays === 1 ? "day" : "days"})`;

  let items = getInventoryData().filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesLoc = selectedLocations.size === 0 || selectedLocations.has(item.location);
    const matchesExp = !expiringOnly || (Number.isFinite(item.daysUntilExpiration) && item.daysUntilExpiration <= warningDays);
    return matchesSearch && matchesLoc && matchesExp;
  });

  items.sort((a, b) => {
    if (sortBy === "expiry") {
      const aDays = Number.isFinite(a.daysUntilExpiration) ? a.daysUntilExpiration : Infinity;
      const bDays = Number.isFinite(b.daysUntilExpiration) ? b.daysUntilExpiration : Infinity;
      return aDays - bDays;
    }
    if (sortBy === "name") return a.name.localeCompare(b.name);
    if (sortBy === "location") return a.location.localeCompare(b.location);
    return 0;
  });

  title.textContent = `${items.length} ${items.length === 1 ? "item" : "items"}`;
  grid.innerHTML = "";

  if (items.length === 0) {
    const empty = document.createElement("div");
    empty.className = "inventory-empty";
    empty.textContent = "No items match your current filters.";
    grid.appendChild(empty);
    return;
  }

  items.forEach((item) => {
    const row = document.createElement("div");
    row.className = "food-card";

    const isWarning = Number.isFinite(item.daysUntilExpiration) && item.daysUntilExpiration <= warningDays;

    row.innerHTML = `
      <p class="food-name"></p>
      <span class="location-badge"></span>
      <span class="expiry-text ${isWarning ? "warning" : ""}">${formatExpirationText(item.daysUntilExpiration)}</span>
      <div class="quantity-controls">
        <button type="button" class="qty-btn minus">&minus;</button>
        <span class="qty-label">
          <span class="qty-number"></span>
          <span class="qty-unit"></span>
        </span>
        <button type="button" class="qty-btn plus">+</button>
      </div>
      <button type="button" class="edit-food-btn">Edit</button>
    `;

    // Food names and other stored values are text, never HTML markup.
    const nameEl = row.querySelector(".food-name");
    nameEl.textContent = item.name;
    nameEl.title = item.name;
    row.querySelector(".location-badge").textContent = item.location;
    row.querySelector(".qty-number").textContent = item.quantity;
    row.querySelector(".qty-unit").textContent = formatUnit(item.quantity, item.unit);

    const minusBtn = row.querySelector(".minus");
    minusBtn.setAttribute("aria-label", `Decrease ${item.name} quantity`);
    minusBtn.addEventListener("click", () => updateQuantity(item.id, -1));

    const plusBtn = row.querySelector(".plus");
    plusBtn.setAttribute("aria-label", `Increase ${item.name} quantity`);
    plusBtn.addEventListener("click", () => updateQuantity(item.id, 1));

    const editButton = row.querySelector(".edit-food-btn");
    editButton.id = `edit-food-${item.id}`;
    editButton.setAttribute("aria-label", `Edit ${item.name}`);
    editButton.addEventListener("click", () => openFoodModal(item.id));

    grid.appendChild(row);
  });
}

function updateQuantity(id, delta) {
  const items = getInventoryData();
  const idx = items.findIndex((i) => i.id === id);
  if (idx === -1) return;

  const itemName = items[idx].name;
  items[idx].quantity = Math.round((items[idx].quantity + delta) * 100) / 100;
  if (items[idx].quantity <= 0) {
    items.splice(idx, 1);
    document.getElementById("inventory-status").textContent = `${itemName} removed from your kitchen.`;
  } else {
    document.getElementById("inventory-status").textContent = "";
  }
  saveInventoryData(items);
  renderKitchenInventory();
}

function openFoodModal(itemId = null) {
  const form = document.getElementById("add-food-form");
  const item = itemId === null ? null : getInventoryData().find((food) => food.id === itemId);
  if (itemId !== null && !item) return;

  form.reset();
  document.getElementById("food-name-input").setCustomValidity("");
  const expiryInput = document.getElementById("food-expiry-input");
  editingFoodId = itemId;
  foodDialogReturnId = item ? `edit-food-${item.id}` : "open-add-modal-btn";
  document.getElementById("food-modal-title").textContent = item ? "Edit Food in Kitchen" : "Add Food to Kitchen";
  document.getElementById("save-food-btn").textContent = item ? "Save changes" : "Add to Kitchen";

  if (item) {
    document.getElementById("food-name-input").value = item.name;
    document.getElementById("food-qty-input").value = item.quantity;
    const unitInput = document.getElementById("food-unit-input");
    if (![...unitInput.options].some((option) => option.value === item.unit)) {
      unitInput.add(new Option(item.unit, item.unit));
    }
    unitInput.value = item.unit;
    document.getElementById("food-location-input").value = item.location;
    expiryInput.value = item.expirationDate
      || (Number.isFinite(item.daysUntilExpiration) ? dateOffsetString(item.daysUntilExpiration) : "");
  } else {
    expiryInput.value = "";
  }

  document.getElementById("add-food-modal").classList.add("open");
  document.querySelector(".content-area").inert = true;
  document.getElementById("nav-bar").inert = true;
  document.getElementById("food-name-input").focus();
}

function closeFoodModal() {
  document.getElementById("add-food-modal").classList.remove("open");
  document.querySelector(".content-area").inert = false;
  document.getElementById("nav-bar").inert = false;
  editingFoodId = null;
  const returnButton = document.getElementById(foodDialogReturnId) || document.getElementById("open-add-modal-btn");
  returnButton.focus();
}

document.addEventListener("DOMContentLoaded", () => {
  syncLocationFilterButtons();
  renderKitchenInventory();

  document.getElementById("kitchen-search").addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderKitchenInventory();
  });

  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const loc = btn.dataset.location;
      if (loc === "All") {
        selectedLocations.clear();
      } else {
        if (selectedLocations.has(loc)) {
          selectedLocations.delete(loc);
        } else {
          selectedLocations.add(loc);
        }
        if (selectedLocations.size === ALL_LOCATIONS.length) {
          selectedLocations.clear();
        }
      }
      activeLocation = selectedLocations.size === 0 ? "All" : [...selectedLocations].join(",");
      syncLocationFilterButtons();
      renderKitchenInventory();
    });
  });

  document.getElementById("expiring-soon-toggle").addEventListener("change", (e) => {
    expiringOnly = e.target.checked;
    renderKitchenInventory();
  });

  document.getElementById("sort-select").addEventListener("change", (e) => {
    sortBy = e.target.value;
    renderKitchenInventory();
  });

  const modal = document.getElementById("add-food-modal");
  document.getElementById("open-add-modal-btn").addEventListener("click", () => openFoodModal());
  document.getElementById("close-add-modal-btn").addEventListener("click", closeFoodModal);
  document.getElementById("cancel-add-modal-btn").addEventListener("click", closeFoodModal);
  document.getElementById("food-name-input").addEventListener("input", (e) => e.target.setCustomValidity(""));

  modal.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      closeFoodModal();
    } else if (e.key === "Tab") {
      const controls = modal.querySelectorAll("button, input, select");
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  document.getElementById("add-food-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const nameInput = document.getElementById("food-name-input");
    nameInput.setCustomValidity(nameInput.value.trim() ? "" : "Enter a food name.");
    if (!e.target.reportValidity()) return;

    const items = getInventoryData();
    const expiryInput = document.getElementById("food-expiry-input");
    const expirationDate = expiryInput.value || null;
    const food = {
      name: nameInput.value.trim(),
      quantity: Number(document.getElementById("food-qty-input").value),
      unit: document.getElementById("food-unit-input").value,
      location: document.getElementById("food-location-input").value,
      expirationDate,
      daysUntilExpiration: expirationDate ? daysToExpiration(expirationDate) : null
    };

    const isEditing = editingFoodId !== null;
    if (isEditing) {
      const index = items.findIndex((item) => item.id === editingFoodId);
      if (index === -1) {
        document.getElementById("inventory-status").textContent = "That item is no longer in your kitchen.";
        closeFoodModal();
        renderKitchenInventory();
        return;
      }
      items[index] = { ...items[index], ...food };
      delete items[index].owner;
    } else {
      items.push({ id: "item-" + Date.now(), ...food });
    }

    saveInventoryData(items);
    e.target.reset();
    renderKitchenInventory();
    closeFoodModal();
    document.getElementById("inventory-status").textContent = `${food.name} ${isEditing ? "updated" : "added to your kitchen"}.`;
  });
});