'use strict';
const fs = require('node:fs');
const path = require('node:path');
require('../js/config.js'); require('../js/cars.js');
const A = globalThis.Apex, root = path.resolve(__dirname, '../assets/cars');
fs.mkdirSync(root, { recursive: true });
const silhouettes = {
  formula: '<path d="M51 100h45l12-13 76-4 27 10h40l7 8-30 9H110l-24-6H51Z" fill="#daff3e"/><path d="M89 98 119 74h47l24 19h-45l-23 8Z" fill="#daff3e"/><path d="M116 79h37v10h-41Z" fill="#192934"/><path d="M54 78h16v33H54zm1 0h62v6H55zm132 21h73v5h-73" fill="#a0b1bf"/><path d="M115 72q4-10 15-7l9 7" stroke="#c1d1dd" stroke-width="4" fill="none"/><circle cx="92" cy="105" r="22" fill="#111e27" stroke="#536577" stroke-width="3"/><circle cx="216" cy="105" r="21" fill="#111e27" stroke="#536577" stroke-width="3"/>',
  gt: '<path d="M43 99 56 84l31-6 38-30h58l42 30 32 4 13 16-6 17H49Z" fill="#ffae61"/><path d="m91 77 39-24h48l29 24Z" fill="#223f50"/><path d="M64 57h28v5H60v-5zm-3 5v23h6V62" fill="#9db2c1"/><path d="M197 80h48v7h-48" fill="#172a34"/><path d="M69 111h174" stroke="#273b47" stroke-width="5"/><circle cx="91" cy="105" r="21" fill="#111e27" stroke="#536577" stroke-width="3"/><circle cx="220" cy="105" r="21" fill="#111e27" stroke="#536577" stroke-width="3"/>',
  prototype: '<path d="M39 99 51 82 88 75l27-6 22-27h35l28 31 44 9 24 13-4 17H48Z" fill="#73d7ff"/><path d="m116 75 22-27h30l23 27Z" fill="#224354"/><path d="M47 66h51v5H45V66m9 4v14h7V70" fill="#99b5c5"/><path d="M64 85q22-19 44 0l3 18H60Zm132 0q26-19 48 1l2 16h-55Z" fill="#99e3fa"/><path d="M77 113h166" stroke="#1c3544" stroke-width="5"/><circle cx="91" cy="105" r="20" fill="#111e27" stroke="#536577" stroke-width="3"/><circle cx="220" cy="105" r="20" fill="#111e27" stroke="#536577" stroke-width="3"/>',
  touring: '<path d="m46 95 10-43h111l41 32 39 5 18 13-9 15H50Z" fill="#c29cff"/><path d="M65 57h96l27 25H62Z" fill="#273f55"/><path d="M120 57v25" stroke="#bdaceb" stroke-width="5"/><path d="M45 49h45v6H44Z" fill="#7c8f9e"/><path d="M58 112h185" stroke="#314250" stroke-width="5"/><path d="M230 92h22v7h-22" fill="#d5efff"/><circle cx="88" cy="107" r="20" fill="#111e27" stroke="#536577" stroke-width="3"/><circle cx="213" cy="107" r="20" fill="#111e27" stroke="#536577" stroke-width="3"/>',
  classic: '<path d="M48 105 75 89l36-7 23-18h32l21 18 69 14 12 8-24 10H72Z" fill="#f0d794"/><path d="M116 77h48v13h-48" fill="#23333b"/><path d="M88 70q1-12 15-10l10 14" stroke="#b5c5d2" stroke-width="4" fill="none"/><path d="M55 78h55v6H55Z" fill="#a6b1a8"/><path d="M182 108h74" stroke="#a3b5c1" stroke-width="5"/><circle cx="94" cy="107" r="22" fill="#111e27" stroke="#536577" stroke-width="3"/><circle cx="218" cy="107" r="20" fill="#111e27" stroke="#536577" stroke-width="3"/>'
};
for (const [id, definition] of Object.entries(A.CARS)) {
  const wheels = [[id === 'touring' ? 88 : id === 'formula' ? 92 : id === 'classic' ? 94 : 91, 105], [id === 'touring' ? 213 : id === 'formula' ? 216 : id === 'classic' ? 218 : 220, 105]];
  const hubs = wheels.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="#627784"/><circle cx="${x}" cy="${y}" r="4" fill="#b4c5cc"/>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 170" role="img" aria-label="${definition.name}"><defs><radialGradient id="g"><stop stop-color="${definition.accent}" stop-opacity=".17"/><stop offset="1" stop-color="#101923" stop-opacity="0"/></radialGradient></defs><rect width="300" height="170" rx="14" fill="url(#g)"/><ellipse cx="155" cy="134" rx="113" ry="9" fill="#08121b" opacity=".55"/>${silhouettes[id]}${hubs}<text x="150" y="156" font-family="Arial,sans-serif" font-size="9" font-weight="bold" letter-spacing="2" fill="#90a9b8" text-anchor="middle">${definition.short} / ${definition.drive}</text></svg>`;
  fs.writeFileSync(path.join(root, id + '.svg'), svg + '\n');
}
console.log('Created 5 original car silhouette assets in assets/cars/.');
