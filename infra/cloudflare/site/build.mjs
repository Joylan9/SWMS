// Builds the three web apps and lays them out on ONE host:
//   /            customer portal
//   /admin/      admin dashboard
//   /collector/  collector app
// /api/* is handled by functions/api/[[path]].js. Output goes to ./dist.
import { execSync } from 'node:child_process';
import { cpSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const frontend = join(here, '..', '..', '..', 'frontend');
const dist = join(here, 'dist');

const apps = [
  { dir: 'customer-portal', base: '/', out: '' },
  { dir: 'admin-dashboard', base: '/admin/', out: 'admin' },
  { dir: 'collector-app', base: '/collector/', out: 'collector' },
];

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

for (const app of apps) {
  const cwd = join(frontend, app.dir);
  if (!existsSync(join(cwd, 'node_modules'))) execSync('npm ci', { cwd, stdio: 'inherit' });
  execSync('npm run build', { cwd, stdio: 'inherit', env: { ...process.env, VITE_BASE: app.base } });
  cpSync(join(cwd, 'dist'), join(dist, app.out), { recursive: true });
}
console.log('Site ready in', dist);
