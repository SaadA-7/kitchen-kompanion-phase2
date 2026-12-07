function localDateString(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function dateOffsetString(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return localDateString(date);
}

function daysToExpiration(date) {
  const [year, month, day] = date.split("-").map(Number);
  const now = new Date();
  return Math.round((Date.UTC(year, month - 1, day) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
}

const INITIAL_INVENTORY = [
  { id: "1", name: "Fresh spinach", location: "Fridge", quantity: 2, unit: "cups", expirationDate: dateOffsetString(1), daysUntilExpiration: 1 },
  { id: "2", name: "Greek yogurt", location: "Fridge", quantity: 3, unit: "cups", expirationDate: dateOffsetString(2), daysUntilExpiration: 2 },
  { id: "3", name: "Bananas", location: "Pantry", quantity: 6, unit: "count", expirationDate: dateOffsetString(3), daysUntilExpiration: 3 },
  { id: "4", name: "Large eggs", location: "Fridge", quantity: 6, unit: "eggs", expirationDate: dateOffsetString(7), daysUntilExpiration: 7 },
  { id: "5", name: "Cheddar cheese", location: "Fridge", quantity: 8, unit: "oz", expirationDate: dateOffsetString(12), daysUntilExpiration: 12 },
  { id: "6", name: "Chicken breast", location: "Freezer", quantity: 2, unit: "lbs", expirationDate: dateOffsetString(60), daysUntilExpiration: 60 },
  { id: "7", name: "Frozen berries", location: "Freezer", quantity: 1, unit: "bag", expirationDate: dateOffsetString(90), daysUntilExpiration: 90 },
  { id: "8", name: "Gluten-free pasta", location: "Pantry", quantity: 1, unit: "boxes", expirationDate: dateOffsetString(90), daysUntilExpiration: 90 },
  { id: "9", name: "Jasmine rice", location: "Pantry", quantity: 1, unit: "bag", expirationDate: dateOffsetString(180), daysUntilExpiration: 180 },
  { id: "10", name: "Black beans", location: "Pantry", quantity: 4, unit: "cans", expirationDate: dateOffsetString(365), daysUntilExpiration: 365 },
  { id: "11", name: "Sparkling water", location: "Pantry", quantity: 12, unit: "cans", expirationDate: null, daysUntilExpiration: null }
];

function getInventoryData() {
  const saved = localStorage.getItem("kk_inventory");
  if (!saved) {
    localStorage.setItem("kk_inventory", JSON.stringify(INITIAL_INVENTORY));
    return [...INITIAL_INVENTORY];
  }
  return JSON.parse(saved).map((item) =>
    item.expirationDate
      ? { ...item, daysUntilExpiration: daysToExpiration(item.expirationDate) }
      : item
  );
}

function saveInventoryData(items) {
  localStorage.setItem("kk_inventory", JSON.stringify(items));
}

function resetInventoryData() {
  localStorage.setItem("kk_inventory", JSON.stringify(INITIAL_INVENTORY));
}