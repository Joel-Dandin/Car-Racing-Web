'use strict';
const fs = require('node:fs');
const path = require('node:path');
const file = path.resolve(__dirname, '../tests/browser-cars.cjs');
let s = fs.readFileSync(file, 'utf8');
s = s.replace("await page.selectOption('#setup-camera', 'chase');", "await page.locator('#setup-camera').selectOption('chase', { force: true });");
fs.writeFileSync(file, s);
console.log('Updated the garage camera reset in car tests.');
