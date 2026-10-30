'use strict';
const fs = require('node:fs');
const path = require('node:path');
for (const name of ['config', 'math', 'tracks', 'circuit']) require('../js/' + name + '.js');
const A = globalThis.Apex, root = path.join(__dirname, '..', 'assets');
fs.mkdirSync(path.join(root, 'tracks'), { recursive: true });
const files = {
  'favicon.svg': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="13" fill="#10151d"/><path d="M12 48 32 14h15l5 34H39l-1-8H24l-5 8zm18-18h7l-1-9z" fill="#daff3e"/></svg>',
  'apex-logo.svg': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 105"><path d="M10 83 48 18h27l10 65H62l-2-16H35l-9 16zm35-34h13l-3-17z" fill="#daff3e"/><text x="104" y="66" fill="#f1f5f7" font-family="Arial Black,Arial,sans-serif" font-size="62" font-style="italic" font-weight="900" letter-spacing="4">APEX</text><text x="110" y="91" fill="#94a7b7" font-family="Arial,sans-serif" font-size="15" font-weight="700" letter-spacing="13">FORMULA</text></svg>'
};
for (const [id, definition] of Object.entries(A.TRACKS)) {
  const track = new A.Circuit(id), b = track.bounds;
  const scale = Math.min(328 / (b.maxX - b.minX), 260 / (b.maxZ - b.minZ));
  const point = p => [200 + (p.x - (b.maxX + b.minX) / 2) * scale, 172 - (p.z - (b.maxZ + b.minZ) / 2) * scale];
  const polyline = samples => samples.map((p, i) => { const [x, y] = point(p); return (i === 0 ? 'M' : 'L') + x.toFixed(2) + ' ' + y.toFixed(2); }).join(' ');
  const line = polyline(track.samples.filter((_, i) => i % 4 === 0)) + ' Z';
  const drs = track.drsZones.map(([from, to]) => { const samples = []; for (let s = from; s <= to; s += 4) samples.push(track.sample(s)); return '<path d="' + polyline(samples) + '" stroke="#daff3e" stroke-width="4" fill="none"/>'; }).join('');
  const [x, y] = point(track.sample(0));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 360" role="img" aria-label="${definition.name} circuit map"><defs><radialGradient id="g"><stop stop-color="${definition.accent}" stop-opacity=".13"/><stop offset="1" stop-color="#10151d"/></radialGradient><pattern id="grid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0V25" fill="none" stroke="#334a5b" stroke-width=".5"/></pattern></defs><rect width="400" height="360" rx="12" fill="#10151d"/><rect width="400" height="360" rx="12" fill="url(#g)"/><rect x="15" y="35" width="370" height="280" fill="url(#grid)" opacity=".5"/><text x="22" y="26" font-family="Arial,sans-serif" font-size="10" fill="#8fa9ba" letter-spacing="2">${definition.location} / ${definition.short}</text><path d="${line}" fill="none" stroke="${definition.accent}" stroke-opacity=".13" stroke-width="13" stroke-linejoin="round"/><path d="${line}" fill="none" stroke="${definition.accent}" stroke-width="3.5" stroke-linejoin="round"/>${drs}<rect x="${(x - 3.5).toFixed(2)}" y="${(y - 3.5).toFixed(2)}" width="7" height="7" fill="#f1f5f7"/><text x="${(x + 10).toFixed(2)}" y="${(y + 4).toFixed(2)}" font-family="Arial,sans-serif" font-size="8" fill="#a9bac5">START</text><text x="200" y="330" font-family="Arial,sans-serif" font-size="15" font-weight="bold" fill="#edf4f7" text-anchor="middle">${definition.name.toUpperCase()}</text><text x="200" y="349" font-family="Arial,sans-serif" font-size="9" letter-spacing="1" fill="#809bae" text-anchor="middle">${(track.length / 1000).toFixed(2)} KM / ${track.cornerCount} CONTROL BENDS / ${track.drsZones.length} DRS</text></svg>`;
  files['tracks/' + id + '.svg'] = svg;
  if (id === 'azure') files['track-map.svg'] = svg;
}
for (const [name, content] of Object.entries(files)) fs.writeFileSync(path.join(root, name), content + '\n');
console.log('Created branding and four sampled circuit-map assets in assets/. All 3D models, textures, and sound are generated locally in the browser.');
