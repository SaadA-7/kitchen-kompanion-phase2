// A transfer is recorded before it updates Kitchen or removes items from Shopping.
(() => {
  const el = id => document.getElementById(id);
  const reviewKey = 'kk_purchase_reviews';
  const journalKey = 'kk_purchase_transfer';
  const tab = el('tab-shopping');
  const panel = document.createElement('section');
  panel.id = 'shopping-review';
  panel.hidden = true;
  panel.setAttribute('aria-labelledby', 'purchase-title');
  panel.innerHTML = `
    <header class="shopping-header"><h1 id="purchase-title" tabindex="-1">Put groceries away</h1></header>
    <p id="purchase-intro" class="purchase-copy"></p>
    <form id="purchase-form" novalidate>
      <ul id="purchase-items" aria-label="Purchased items"></ul>
      <p id="purchase-status" class="purchase-copy" role="status"></p>
      <div id="purchase-actions" class="purchase-actions">
        <button type="button" id="purchase-back" class="shopping-button">Back to Shopping</button>
        <button type="submit" id="purchase-next" class="shopping-button shopping-primary">Add to Kitchen</button>
      </div>
    </form>`;
  tab.append(panel);
  const form = el('purchase-form');
  const list = el('purchase-items');
  const title = el('purchase-title');
  const intro = el('purchase-intro');
  const status = el('purchase-status');
  const back = el('purchase-back');
  const next = el('purchase-next');
  const unitOptions = el('shopping-unit').innerHTML;
  const locationOptions = el('food-location-input').innerHTML;

  let rows = [];
  let mode = 'review';
  let busy = false;
  let completedCount = 0;
  const signature = item => JSON.stringify([item.name, item.quantity, item.unit, item.note || '']);
  const purchased = () => shoppingList.getItems().filter(item => item.purchased);

  function loadDrafts() {
    try {
      const drafts = JSON.parse(localStorage.getItem(reviewKey) || 'null');
      return drafts && typeof drafts === 'object' && !Array.isArray(drafts) ? drafts : {};
    } catch { return {}; }
  }

  function showPanel() {
    tab.classList.add('is-reviewing');
    panel.hidden = false;
    title.focus();
  }

  function readRow({ item, name, quantity, unit, location, expiration }) {
    return { signature: signature(item), name: name.value.trim(), quantity: quantity.valueAsNumber,
      unit: unit.value, location: location.value, expirationDate: expiration.value };
  }

  function updateTransferButton() {
    const missingLocation = rows.some(row => !row.location.value);
    next.disabled = !rows.length || missingLocation;
    status.textContent = missingLocation ? 'Choose a storage location for each item.'
      : rows.length ? '' : 'Check off an item in Shopping to add it to Kitchen.';
  }

  function renderRow(item, draft, index) {
    const row = document.createElement('li');
    row.innerHTML = `
      <div class="purchase-item-heading"><strong></strong><span></span></div>
      <div class="purchase-fields">
        <label>Store in<select name="location" required></select></label>
        <label><span>Expiration date <span class="purchase-optional">(optional)</span></span><input type="date" name="expiration"></label>
      </div>
      <details class="purchase-item-details">
        <summary>Edit item details</summary>
        <div class="purchase-fields">
          <label class="purchase-item-name">Item name<input name="name" maxlength="80" required></label>
          <label>Quantity<input type="number" name="quantity" min="0.01" max="9999" step="0.01" inputmode="decimal" required></label>
          <label>Unit<select name="unit" required></select></label>
        </div>
      </details>`;
    const itemName = row.querySelector('strong');
    const itemAmount = row.querySelector('.purchase-item-heading span');
    itemName.id = `purchase-item-name-${index}`;
    const [location, expiration, name, quantity, unit] = ['location', 'expiration', 'name', 'quantity', 'unit']
      .map(field => row.querySelector(`[name="${field}"]`));
    location.innerHTML = '<option value="">Choose location</option>' + locationOptions;
    unit.innerHTML = unitOptions;
    name.value = draft?.name ?? item.name;
    quantity.value = draft?.quantity ?? item.quantity;
    const savedUnit = draft?.unit ?? item.unit;
    if (savedUnit && ![...unit.options].some(option => option.value === savedUnit)) unit.add(new Option(savedUnit, savedUnit));
    unit.value = savedUnit;
    location.value = draft?.location || '';
    expiration.value = draft?.expirationDate || '';
    for (const field of [location, expiration, name, quantity, unit]) field.setAttribute('aria-describedby', itemName.id);

    const fields = { item, name, quantity, unit, location, expiration };
    function updateHeading() {
      itemName.textContent = name.value.trim() || item.name;
      itemAmount.textContent = `${quantity.value} ${unit.value}`;
    }
    updateHeading();
    name.addEventListener('input', () => name.setCustomValidity(name.value.trim() ? '' : 'Enter an item name.'));
    row.addEventListener('change', () => {
      updateHeading();
      updateTransferButton();
      if (!name.value.trim() || !quantity.validity.valid || !unit.validity.valid || !expiration.validity.valid) return;
      try { localStorage.setItem(reviewKey, JSON.stringify({ ...loadDrafts(), [item.id]: readRow(fields) })); }
      catch { status.textContent = 'Your choices could not be saved for later.'; }
    });
    list.append(row);
    return fields;
  }

  function showReview() {
    mode = 'review';
    title.textContent = 'Put groceries away';
    intro.textContent = '';
    back.hidden = false;
    list.hidden = false;
    list.replaceChildren();
    const drafts = loadDrafts();
    rows = purchased().map((item, index) => {
      const draft = drafts[item.id];
      return renderRow(item, draft?.signature === signature(item) ? draft : null, index);
    });
    next.textContent = `Add to Kitchen (${rows.length})`;
    updateTransferButton();
    showPanel();
  }

  function showComplete(count) {
    completedCount = count;
    mode = 'complete';
    list.hidden = true;
    back.hidden = false;
    title.textContent = 'Groceries put away';
    intro.textContent = `${count} item${count === 1 ? '' : 's'} added to Kitchen.`;
    const remaining = shoppingList.getItems().length;
    status.textContent = remaining ? `${remaining} item${remaining === 1 ? '' : 's'} remain on your shopping list.` : 'Your shopping list is now empty.';
    next.textContent = 'View Kitchen';
    next.disabled = false;
    showPanel();
  }

  function showRetry() {
    mode = 'retry';
    list.hidden = true;
    back.hidden = true;
    title.textContent = 'Finish putting groceries away';
    intro.textContent = '';
    status.textContent = 'The transfer was interrupted. Retry to finish adding your purchases.';
    next.textContent = 'Retry transfer';
    next.disabled = false;
    showPanel();
  }

  function finishJournal(transaction) {
    // Stable batch IDs keep a retry from adding food twice.
    const inventory = getInventoryData();
    const ids = new Set(inventory.map(item => item.id));
    saveInventoryData([...inventory, ...transaction.batches.filter(item => !ids.has(item.id))]);
    const current = JSON.parse(localStorage.getItem('kk_shopping') || '[]');
    localStorage.setItem('kk_shopping', JSON.stringify(current.filter(item => !transaction.sourceIds.includes(item.id))));
    const drafts = loadDrafts();
    for (const id of transaction.sourceIds) delete drafts[id];
    localStorage.setItem(reviewKey, JSON.stringify(drafts));
    localStorage.removeItem(journalKey);
    shoppingList.refresh();
    renderKitchenInventory();
    return transaction.batches.length;
  }

  async function transferPurchases(recoveryOnly = false) {
    if (busy) return;
    busy = true;
    next.disabled = true;
    back.disabled = true;
    list.inert = true;
    let transaction;

    function commitTransfer() {
      transaction = JSON.parse(localStorage.getItem(journalKey) || 'null');
      if (!transaction && (recoveryOnly || mode === 'retry')) {
        shoppingList.refresh();
        if (!recoveryOnly) showReview();
        return;
      }
      if (!transaction) {
        const checked = JSON.parse(localStorage.getItem('kk_shopping') || '[]').filter(item => item.purchased);
        const checkedSignatures = new Map(checked.map(item => [item.id, signature(item)]));
        const listChanged = checked.length !== rows.length || rows.some(({ item }) => checkedSignatures.get(item.id) !== signature(item));
        if (listChanged) {
          shoppingList.refresh();
          showReview();
          status.textContent = 'Your checked items changed. Check the updated list before adding them.';
          return;
        }
        const batchId = crypto.randomUUID();
        const batches = rows.map(fields => {
          const { item } = fields;
          const { name, quantity, unit, location, expirationDate } = readRow(fields);
          return { id: `purchase-${batchId}-${item.id}`, name, quantity, unit, location, owner: 'You',
            expirationDate: expirationDate || null,
            daysUntilExpiration: expirationDate ? daysToExpiration(expirationDate) : null, note: item.note || '' };
        });
        const newTransfer = { sourceIds: rows.map(({ item }) => item.id), batches };
        localStorage.setItem(journalKey, JSON.stringify(newTransfer));
        transaction = newTransfer;
      }
      showComplete(finishJournal(transaction));
    }

    try {
      if (navigator.locks) await navigator.locks.request(journalKey, commitTransfer);
      else commitTransfer();
    } catch {
      if (transaction || recoveryOnly || mode === 'retry') showRetry();
      else {
        updateTransferButton();
        status.textContent = 'Could not add purchases to Kitchen. Try again.';
      }
    } finally {
      list.inert = false;
      back.disabled = false;
      busy = false;
    }
  }

  function viewKitchen() {
    shoppingList.show();
    activeLocation = 'All'; searchQuery = ''; expiringOnly = false;
    el('kitchen-search').value = '';
    el('expiring-soon-toggle').checked = false;
    document.querySelectorAll('.filter-btn').forEach(button => button.classList.toggle('active', button.dataset.location === 'All'));
    renderKitchenInventory();
    el('inventory-status').textContent = `${completedCount} purchased item${completedCount === 1 ? '' : 's'} added to your kitchen.`;
    const kitchenButton = document.querySelector('.nav-button');
    switchTab('tab-kitchen', kitchenButton);
    kitchenButton.focus();
  }

  form.addEventListener('invalid', event => {
    const details = event.target.closest('details');
    if (details) details.open = true;
  }, true);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (mode === 'complete') { viewKitchen(); return; }
    if (mode === 'review') {
      for (const { name } of rows) name.setCustomValidity(name.value.trim() ? '' : 'Enter an item name.');
      if (!rows.length || !form.reportValidity()) return;
    }
    transferPurchases();
  });
  back.addEventListener('click', () => shoppingList.show(undefined, purchased().length ? 'shopping-finish' : 'shopping-add'));
  el('shopping-finish').addEventListener('click', () => {
    if (localStorage.getItem(journalKey)) { mode = 'retry'; transferPurchases(); }
    else {
      const saved = localStorage.getItem('kk_shopping');
      if (saved === null && !shoppingList.persist()) return;
      if (saved !== null && saved !== JSON.stringify(shoppingList.getItems())) shoppingList.refresh();
      if (purchased().length) showReview();
    }
  });
  // Recovery only continues a previously authorized transfer.
  if (localStorage.getItem(journalKey)) transferPurchases(true);
})();
