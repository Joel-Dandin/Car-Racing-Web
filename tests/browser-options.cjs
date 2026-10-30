'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), artifacts = path.join(__dirname, 'artifacts');
fs.mkdirSync(artifacts, { recursive: true });
const candidates = [process.env.BROWSER_PATH, chromium.executablePath(), 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/chromium'].filter(Boolean);
async function range(page, id, value) {
  await page.locator('#' + id).evaluate((element, number) => { element.value = String(number); element.dispatchEvent(new Event('input', { bubbles: true })); element.dispatchEvent(new Event('change', { bubbles: true })); }, value);
}
(async () => {
  const executablePath = candidates.find(f => fs.existsSync(f));
  if (!executablePath) throw new Error('Set BROWSER_PATH to an installed Chromium browser.');
  const browser = await chromium.launch({ executablePath, headless: true, args: ['--allow-file-access-from-files', '--enable-webgl', '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } }), page = await context.newPage(), errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  const url = pathToFileURL(path.join(root, 'index.html')).href;
  try {
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForFunction(() => window.Apex?.game?.running, { timeout: 45000 });
    await page.selectOption('#setup-quality', 'low');
    await page.click('[data-mode="practice"]'); await page.selectOption('#setup-opponents', '0');
    const names = { azure: 'Azure Coast', dunes: 'Dune International', alpine: 'Alpine Ring', metro: 'Metro Harbour' };
    for (const [id, name] of Object.entries(names)) for (const direction of ['forward', 'reverse']) {
      await page.selectOption('#setup-track', id); await page.selectOption('#setup-direction', direction);
      assert.equal(await page.locator('#track-name').textContent(), name);
      assert.deepEqual(await page.evaluate(() => [Apex.game.track.id, Apex.game.track.direction]), [id, direction]);
      await page.click('#start-button');
      await page.evaluate(() => { Apex.game.race.countdown = 6.09; });
      await page.waitForFunction(() => Apex.game.race.state === 'running');
      const snapshot = await page.evaluate(() => ({ id: Apex.game.race.track.id, direction: Apex.game.race.track.direction, world: Apex.game.graphics.world.name, cars: Apex.game.race.cars.length, map: Apex.game.ui.track.id }));
      assert.deepEqual(snapshot, { id, direction, world: 'circuit-' + id + '-' + direction, cars: 1, map: id });
      if (direction === 'forward') await page.screenshot({ path: path.join(artifacts, id + '-circuit.png') });
      await page.keyboard.press('Escape'); await page.click('#quit-button');
      assert.equal(await page.evaluate(() => Apex.game.race.state), 'menu');
    }
    await page.selectOption('#setup-track', 'dunes'); await page.selectOption('#setup-direction', 'forward');
    await page.click('[data-mode="race"]'); await page.selectOption('#setup-opponents', '3');
    await page.click('#options-button');
    await page.selectOption('#setup-gridPosition', 'front'); await page.selectOption('#setup-startType', 'rolling');
    await page.selectOption('#setup-timeOfDay', 'night'); await page.selectOption('#setup-damage', 'off'); await page.selectOption('#setup-wearRate', 'off');
    await page.uncheck('#setup-fuelUse'); await page.uncheck('#setup-penalties'); await page.uncheck('#setup-collisions');
    await page.click('#tab-car'); await page.selectOption('#setup-aero', 'speed'); await page.selectOption('#setup-livery', 'violet'); await range(page, 'setup-brakeBias', 60);
    await page.click('#tab-display'); await page.selectOption('#setup-camera', 'aerial'); await page.selectOption('#setup-units', 'mph'); await page.selectOption('#setup-hud', 'minimal');
    await page.check('#setup-racingLine'); await page.uncheck('#setup-minimap'); await page.uncheck('#setup-showFps'); await range(page, 'setup-fov', 6);
    await page.click('#tab-controls'); await range(page, 'setup-steeringResponse', 0.7); await range(page, 'setup-gamepadDeadzone', 0.2);
    await page.screenshot({ path: path.join(artifacts, 'options-controls.png') });
    await page.click('#save-options'); await page.click('#start-button');
    const setup = await page.evaluate(() => {
      const g = Apex.game, p = g.race.player;
      return { cars: g.race.cars.length, position: g.race.standings().indexOf(p), rolling: p.speed, aero: p.aero.drag, damage: p.damageScale, wear: p.wearScale, fuel: p.fuelEnabled, color: p.team.color, camera: g.graphics.cameraMode, response: g.input.steeringResponse, deadzone: g.input.gamepadDeadzone };
    });
    assert.equal(setup.cars, 4); assert.equal(setup.position, 0); assert.ok(setup.rolling > 16); assert.equal(setup.aero, 0.82);
    assert.equal(setup.damage, 0); assert.equal(setup.wear, 0); assert.equal(setup.fuel, false); assert.equal(setup.color, '#a287ff'); assert.equal(setup.camera, 2);
    assert.equal(setup.response, 0.7); assert.equal(setup.deadzone, 0.2);
    assert.equal(await page.locator('#hud-speed-unit').textContent(), 'MPH'); assert.equal(await page.locator('.minimap').isVisible(), false); assert.equal(await page.locator('#fps-counter').isVisible(), false);
    await page.evaluate(() => { Apex.game.race.countdown = 6.09; }); await page.waitForFunction(() => Apex.game.race.state === 'running');
    assert.equal(await page.evaluate(() => Apex.game.graphics.racingLine.visible), true);
    assert.ok(await page.evaluate(() => Apex.game.graphics.headlight.intensity > 0));
    await page.screenshot({ path: path.join(artifacts, 'night-racing.png') });
    await page.keyboard.press('Escape'); await page.click('#pause-options-button');
    assert.equal(await page.locator('#setup-damage').isDisabled(), true); assert.equal(await page.locator('#setup-aero').isDisabled(), true);
    const paused = await page.evaluate(() => Apex.game.race.elapsed);
    await page.selectOption('#setup-camera', 'cockpit'); await page.selectOption('#setup-hud', 'full'); await page.selectOption('#setup-units', 'kmh');
    await page.check('#setup-minimap'); await page.uncheck('#setup-racingLine'); await page.check('#setup-showFps');
    assert.equal(await page.evaluate(() => Apex.game.graphics.cameraMode), 1);
    assert.equal(await page.evaluate(() => Apex.game.race.elapsed), paused);
    await page.click('#save-options'); await page.locator('#pause-dialog').waitFor({ state: 'visible' }); await page.click('#quit-button');
    await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.Apex?.game?.running, { timeout: 45000 });
    assert.equal(await page.locator('#setup-track').inputValue(), 'dunes'); assert.equal(await page.locator('#setup-camera').inputValue(), 'cockpit');
    assert.equal(await page.locator('#setup-livery').inputValue(), 'violet'); assert.equal(await page.locator('#setup-steeringResponse').inputValue(), '0.7');
    await page.click('#options-button'); await page.click('#reset-options'); await page.click('#save-options');
    assert.equal(await page.locator('#setup-camera').inputValue(), 'chase');
    await page.click('#track-next'); assert.equal(await page.locator('#setup-track').inputValue(), 'alpine');
    await page.click('#track-previous'); assert.equal(await page.locator('#setup-track').inputValue(), 'dunes');
    await page.screenshot({ path: path.join(artifacts, 'expanded-garage.png') });
    const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    const phone = await mobile.newPage(); phone.on('pageerror', error => errors.push(error.message));
    await phone.goto(url, { waitUntil: 'load' }); await phone.waitForFunction(() => window.Apex?.game?.running, { timeout: 45000 });
    await phone.tap('#options-button'); await phone.tap('#tab-display'); await phone.selectOption('#setup-units', 'mph');
    await phone.screenshot({ path: path.join(artifacts, 'mobile-options.png') });
    await phone.tap('#save-options'); await phone.selectOption('#setup-track', 'metro'); await phone.selectOption('#setup-direction', 'reverse');
    await phone.tap('#start-button'); assert.equal(await phone.evaluate(() => Apex.game.race.track.id), 'metro');
    assert.ok(await phone.locator('#touch-controls').isVisible()); await mobile.close();
    assert.deepEqual(errors, [], 'no runtime or rendering errors');
    console.log('PASS: all 8 layouts, track switching, practice, configurable grid, rolling starts, car setup, livery, night, HUD/units, live pause options, persistence, reset, and mobile options.');
  } catch (error) {
    console.error('Browser errors:', errors); await page.screenshot({ path: path.join(artifacts, 'options-failure.png') }).catch(() => {}); throw error;
  } finally { await context.close(); await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
