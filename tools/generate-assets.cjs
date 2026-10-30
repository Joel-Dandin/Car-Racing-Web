'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..', 'assets');
fs.mkdirSync(root, { recursive: true });
const files = {
  'favicon.svg': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="13" fill="#10151d"/><path d="M12 48 32 14h15l5 34H39l-1-8H24l-5 8zm18-18h7l-1-9z" fill="#daff3e"/></svg>',
  'apex-logo.svg': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 105"><path d="M10 83 48 18h27l10 65H62l-2-16H35l-9 16zm35-34h13l-3-17z" fill="#daff3e"/><text x="104" y="66" fill="#f1f5f7" font-family="Arial Black,Arial,sans-serif" font-size="62" font-style="italic" font-weight="900" letter-spacing="4">APEX</text><text x="110" y="91" fill="#94a7b7" font-family="Arial,sans-serif" font-size="15" font-weight="700" letter-spacing="13">FORMULA</text></svg>',
  'track-map.svg': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 360"><rect width="400" height="360" fill="#10151d"/><path d="M62 154V80Q62 20 113 25L168 35 204 99 244 89Q304 51 338 82L354 130 306 158 224 177Q199 185 224 213L244 253Q259 302 211 323L172 317 148 263 126 282 84 307Q50 302 58 255Z" fill="none" stroke="#daff3e" stroke-width="5" stroke-linejoin="round"/><path d="M53 154h18" stroke="#fff" stroke-width="3"/><text x="200" y="350" font-family="Arial,sans-serif" font-size="12" letter-spacing="3" fill="#7d9aae" text-anchor="middle">AZURE COAST</text></svg>'
};
for (const [name, content] of Object.entries(files)) fs.writeFileSync(path.join(root, name), content + '\n');
console.log('Created 3 original SVG assets in assets/. Car models, track meshes, surface textures and sound are generated in the browser.');
