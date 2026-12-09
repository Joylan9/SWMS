// Renders the SWMS leaf logo to every icon size the three PWAs need.
// Output is committed, so this only has to run when the logo or colours change.
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const APPS = {
  'customer-portal': { from: '#4FA652', to: '#2A6B2E', leaf: '#FFFFFF', accent: '#CDEBB8' },
  'admin-dashboard': { from: '#2B3140', to: '#12151C', leaf: '#7BD389', accent: '#3E8E41' },
  'collector-app': { from: '#1F8A5B', to: '#0C4A34', leaf: '#FFFFFF', accent: '#F6C453' },
};

// Leaf + vein drawn inside a 512 box, centred on (256,256).
const leaf = (c) => `
  <g transform="translate(256 256) scale(SCALE) translate(-256 -256)">
    <path d="M256 84C372 118 424 236 380 338C352 402 296 432 256 440C216 432 160 402 132 338C88 236 140 118 256 84Z" fill="${c.leaf}"/>
    <path d="M256 430V196M256 330L318 268M256 282L200 232M256 372L204 318" stroke="${c.from}" stroke-width="16" stroke-linecap="round" fill="none"/>
    <circle cx="256" cy="176" r="14" fill="${c.accent}"/>
  </g>`;

function svg(c, { rounded, scale }) {
  const rx = rounded ? 112 : 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${c.from}"/><stop offset="1" stop-color="${c.to}"/></linearGradient></defs>
  <rect width="512" height="512" rx="${rx}" fill="url(#g)"/>
  ${leaf(c).replace('SCALE', String(scale))}
</svg>`;
}

for (const [app, c] of Object.entries(APPS)) {
  const dir = path.join(root, app, 'public', 'icons');
  fs.mkdirSync(dir, { recursive: true });
  const any = Buffer.from(svg(c, { rounded: true, scale: 1 }));
  const full = Buffer.from(svg(c, { rounded: false, scale: 1 }));
  const maskable = Buffer.from(svg(c, { rounded: false, scale: 0.72 })); // inside the 80% safe zone

  fs.writeFileSync(path.join(dir, 'icon.svg'), any);
  await sharp(any).resize(192, 192).png().toFile(path.join(dir, 'pwa-192.png'));
  await sharp(any).resize(512, 512).png().toFile(path.join(dir, 'pwa-512.png'));
  await sharp(maskable).resize(512, 512).png().toFile(path.join(dir, 'maskable-512.png'));
  await sharp(full).resize(180, 180).png().toFile(path.join(dir, 'apple-touch-icon.png'));
  await sharp(any).resize(32, 32).png().toFile(path.join(dir, 'favicon-32.png'));
  console.log('icons ->', app);
}
