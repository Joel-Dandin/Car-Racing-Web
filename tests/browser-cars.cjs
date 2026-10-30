'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), artifacts = path.join(__dirname, 'artifacts');
fs.mkdirSync(artifacts, { recursive: true });
const candidates = [process.env.BROWSER_PATH, chromium.executablePath(), 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/chromium'].filter(Boolean);
(async () => {
  const executablePath = candidates.find(file => fs.existsSync(file)); if (!executablePath) throw new Error('Set BROWSER_PATH to an installed Chromium browser.');
  const browser = await chromium.launch({ executablePath, headless: true, args: ['--allow-file-access-from-files', '--enable-webgl', '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } }), page = await context.newPage(), errors = [];
  page.on('pageerror', error => errors.push(error.message)); page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  const url = pathToFileURL(path.join(root, 'index.html')).href;
  try {
    await page.goto(url, { waitUntil: 'load' }); await page.waitForFunction(() => window.Apex?.game?.running, { timeout: 45000 });
    await page.selectOption('#setup-quality', 'low'); await page.selectOption('#setup-opponents', '1');
    const classes = { formula: ['Apex Formula', 8, true, true], gt: ['Falcon GT', 6, false, false], prototype: ['Vector Prototype', 7, true, false], touring: ['Pulse Touring', 6, false, false], classic: ['Heritage GP', 5, false, false] };
    for (const [id, [name, gears, boost, drs]] of Object.entries(classes)) {
      await page.selectOption('#setup-carType', id);
      assert.equal(await page.locator('#car-name').textContent(), name); assert.equal(await page.locator('#car-gears').textContent(), String(gears));
      await page.waitForFunction(() => document.getElementById('car-art').complete && document.getElementById('car-art').naturalWidth > 0);
      const showroom = await page.evaluate(() => ({ type: Apex.game.graphics.showroomCar.userData.carType, meshes: (() => { let count = 0; Apex.game.graphics.showroomCar.traverse(o => { if (o.isMesh) count++; }); return count; })() }));
      assert.equal(showroom.type, id); assert.ok(showroom.meshes > 40);
      await page.screenshot({ path: path.join(artifacts, 'garage-' + id + '.png') });
      await page.click('#start-button'); await page.evaluate(() => { Apex.game.race.countdown = 6.09; }); await page.waitForFunction(() => Apex.game.race.state === 'running');
      assert.deepEqual(await page.evaluate(() => Apex.game.race.cars.map(c => c.carType)), [id, id]);
      assert.deepEqual(await page.evaluate(() => Apex.game.graphics.models.map(m => m.userData.carType)), [id, id]);
      assert.equal(await page.evaluate(() => Apex.game.graphics.ghostType), id);
      await page.evaluate(() => {
        const g = Apex.game; if (g.race.state === 'paused') g.race.resume();
        g.race.player.placeOnTrack(g.track, 45, 0, 32); g.graphics.cameraReady = false;
        g.input.clear(); g.input.keys.add('KeyW'); g.input.keys.add('Space');
        for (let i = 0; i < 45; i++) g.race.step(1 / 120, g.input.sample(1 / 120));
        g.graphics.update(1 / 60, g.race, {}); g.ui.update(g.race, 0); g.input.clear();
      });
      assert.equal(await page.locator('#energy-row').evaluate(el => el.classList.contains('unavailable')), !boost);
      assert.equal(await page.locator('#drs-status').evaluate(el => el.classList.contains('unsupported')), !drs);
      const validation = await page.evaluate(() => { const p = Apex.game.race.player; return { finite: Number.isFinite(p.x + p.z + p.speed), count: p.spec.gears.length, spin: Apex.game.graphics.models[0].userData.wheelSpin[0].rotation.x }; });
      assert.ok(validation.finite); assert.equal(validation.count, gears); assert.notEqual(validation.spin, 0);
      await page.locator('#camera-button').click(); await page.waitForFunction(() => Apex.game.graphics.cameraMode === 1); await page.waitForTimeout(150);
      const view = await page.evaluate(() => { Apex.game.graphics.update(0, Apex.game.race, {}); return { height: Apex.game.graphics.cameraGoal.y, expected: Apex.game.race.player.definition.camera.height }; }); assert.equal(view.height, view.expected);
      await page.screenshot({ path: path.join(artifacts, 'cockpit-' + id + '.png') });
      await page.locator('#camera-button').click(); await page.screenshot({ path: path.join(artifacts, 'race-' + id + '.png') });
      await page.keyboard.press('Escape'); await page.click('#pause-options-button'); await page.click('#tab-car');
      assert.equal(await page.locator('#setup-livery').isDisabled(), true); await page.click('#save-options'); await page.click('#quit-button'); await page.locator('#setup-camera').selectOption('chase', { force: true });
      assert.equal(await page.locator('#setup-carType').isDisabled(), false, 'car selection re-enabled in garage');
    }
    await page.selectOption('#setup-carType', 'touring'); await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.Apex?.game?.running, { timeout: 45000 });
    assert.equal(await page.locator('#setup-carType').inputValue(), 'touring'); assert.equal(await page.evaluate(() => Apex.game.graphics.showroomType), 'touring');
    await page.click('#car-next'); assert.equal(await page.locator('#setup-carType').inputValue(), 'classic');
    await page.click('#car-next'); assert.equal(await page.locator('#setup-carType').inputValue(), 'formula');
    await page.click('#car-previous'); assert.equal(await page.locator('#setup-carType').inputValue(), 'classic');
    await page.click('[data-mode="timeattack"]'); await page.click('#start-button');
    await page.evaluate(() => {
      const g = Apex.game, p = g.race.player, pos = g.track.sample(50); p.startedLap = true; p.lapStart = 0; g.race.elapsed = 0.5;
      g.race.ghost = { time: 2, frames: [[0, pos.x, pos.z, pos.yaw], [2, pos.x + 2, pos.z + 2, pos.yaw]] };
    });
    await page.waitForFunction(() => Apex.game.graphics.ghostModel.visible); assert.equal(await page.evaluate(() => Apex.game.graphics.ghostModel.userData.carType), 'classic');
    await page.keyboard.press('Escape'); await page.click('#quit-button');
    const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    const phone = await mobile.newPage(); phone.on('pageerror', error => errors.push(error.message));
    await phone.goto(url, { waitUntil: 'load' }); await phone.waitForFunction(() => window.Apex?.game?.running, { timeout: 45000 });
    await phone.selectOption('#setup-carType', 'gt'); await phone.selectOption('#setup-quality', 'low'); await phone.screenshot({ path: path.join(artifacts, 'mobile-car-picker.png') });
    await phone.tap('#start-button'); await phone.evaluate(() => { Apex.game.race.countdown = 6.09; }); await phone.waitForFunction(() => Apex.game.race.state === 'running');
    assert.equal(await phone.locator('[data-drive=boost]').isDisabled(), true); assert.equal(await phone.locator('[data-drive=drs]').isDisabled(), true);
    await phone.tap('#pause-button'); await phone.tap('#quit-button'); await phone.selectOption('#setup-carType', 'prototype'); await phone.tap('#start-button');
    await phone.evaluate(() => { Apex.game.race.countdown = 6.09; }); await phone.waitForFunction(() => Apex.game.race.state === 'running');
    assert.equal(await phone.locator('[data-drive=boost]').isDisabled(), false); assert.equal(await phone.locator('[data-drive=drs]').isDisabled(), true);
    await mobile.close(); assert.deepEqual(errors, [], 'no car model, audio, or runtime errors');
    console.log('PASS: 5 car classes, garage models/specs, animated race models, same-class AI, gears, class cameras, capability HUD, saved selection, class ghost, picker arrows, and touch capability controls.');
  } catch (error) { console.error('Browser errors:', errors); await page.screenshot({ path: path.join(artifacts, 'cars-failure.png') }).catch(() => {}); throw error; }
  finally { await context.close(); await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
