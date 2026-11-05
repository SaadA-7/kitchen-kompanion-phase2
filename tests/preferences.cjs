const { chromium } = require(process.argv[2] || 'playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');

(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Users/ivanj/AppData/Local/Google/Chrome/Application/chrome.exe', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 640, height: 960 }, offline: true });
    page.setDefaultTimeout(2500);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const shots = path.resolve(__dirname, '../output/preferences/screenshots');
    fs.mkdirSync(shots, { recursive: true });
    await page.goto(pathToFileURL(path.resolve(__dirname, '../index.html')).href);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const tab = name => page.locator('#nav-bar').getByRole('button', { name: new RegExp(name) }).click();
    await tab('Preferences');
    assert.equal(await page.locator('#preferences-current-days').innerText(), '3 days');
    await page.locator('#preferences-edit').click();
    assert.equal(await page.locator('#expiration-warning-days').inputValue(), '3');
    await page.locator('#expiration-warning-days').fill('5');
    await page.screenshot({ path: path.join(shots, '01-edit-warning.png') });
    await page.locator('#preferences-save').click();
    assert.match(await page.locator('#preferences-status').innerText(), /saved/i);
    assert.equal(await page.locator('#preferences-current-days').innerText(), '5 days');
    await page.screenshot({ path: path.join(shots, '02-saved-warning.png') });
    await page.locator('#preferences-back').click();
    assert.match(await page.locator('#expiring-soon-label').innerText(), /5 days/);

    // Add a real five-day item so changing 3 to 5 has a visible result.
    await page.getByRole('button', { name: '+ Add food', exact: true }).click();
    await page.locator('#food-name-input').fill('Broccoli');
    await page.locator('#food-expiry-input').fill('5');
    await page.getByRole('button', { name: 'Add to Kitchen', exact: true }).click();
    await page.locator('#expiring-soon-toggle').check();
    assert.equal(await page.locator('.food-card').count(), 4);
    const broccoli = page.locator('.food-card').filter({ hasText: 'Broccoli' });
    assert.equal(await broccoli.locator('.expiry-text.warning').count(), 1);
    await page.screenshot({ path: path.join(shots, '03-kitchen-five-days.png') });
    await page.reload();
    await tab('Preferences');
    assert.equal(await page.locator('#preferences-current-days').innerText(), '5 days');
    await page.locator('#preferences-edit').click();
    await page.locator('#expiration-warning-days').fill('2');
    await page.locator('#preferences-cancel').click();
    assert.equal(await page.locator('#preferences-current-days').innerText(), '5 days');
    await page.locator('#preferences-edit').click();
    await page.locator('#expiration-warning-days').fill('9');
    await tab('Kitchen');
    await tab('Preferences');
    await page.locator('#preferences-edit').click();
    assert.equal(await page.locator('#expiration-warning-days').inputValue(), '5');
    console.log('PASS: save, confirmation, Kitchen threshold/warnings, reload, Cancel, and unsaved navigation');

    for (const invalid of ['0', '31', '2.5', '']) {
      await page.locator('#expiration-warning-days').fill(invalid);
      await page.locator('#preferences-save').click();
      assert.equal(await page.locator('#preferences-form').evaluate(el => el.checkValidity()), false);
      assert.equal(await page.evaluate(() => getExpirationWarningDays()), 5);
    }
    await page.locator('#expiration-warning-days').fill('1');
    await page.locator('#preferences-save').click();
    await tab('Kitchen');
    await page.locator('#expiring-soon-toggle').check();
    assert.equal(await page.locator('.food-card').count(), 1);
    await tab('Preferences');
    await page.locator('#preferences-edit').click();
    await page.locator('#expiration-warning-days').fill('30');
    await page.locator('#preferences-save').click();
    assert.equal(await page.locator('#preferences-current-days').innerText(), '30 days');
    console.log('PASS: invalid values rejected and valid range boundaries accepted');

    await page.locator('#preferences-edit').click();
    await page.locator('#expiration-warning-days').fill('5');
    await page.evaluate(() => {
      window.originalSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function(key, value) { if (key === 'kk_preferences') throw new DOMException('Full', 'QuotaExceededError'); return window.originalSetItem.call(this, key, value); };
    });
    await page.locator('#preferences-save').click();
    assert.match(await page.locator('#preferences-status').innerText(), /could not save/i);
    assert.equal(await page.evaluate(() => getExpirationWarningDays()), 30);
    await page.evaluate(() => Storage.prototype.setItem = window.originalSetItem);
    await page.locator('#preferences-cancel').click();
    await page.evaluate(() => localStorage.setItem('kk_preferences', '{broken'));
    await page.reload();
    await tab('Preferences');
    assert.equal(await page.locator('#preferences-current-days').innerText(), '3 days');
    assert.match(await page.locator('#preferences-status').innerText(), /could not be read/i);
    await page.locator('#preferences-edit').click();
    await page.locator('#expiration-warning-days').fill('5');
    await page.locator('#preferences-save').click();
    assert.equal(await page.locator('#preferences-current-days').innerText(), '5 days');
    assert.deepEqual(errors, []);
    console.log('PASS: storage errors preserve the saved setting, corrupt data falls back safely, and no page errors');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
