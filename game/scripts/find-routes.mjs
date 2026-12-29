// Finds a winning run for every level with the real rules and writes the keys to tests/routes.json.
// Run it after a change to a map or to the movement: npm run find-routes [level numbers]. All 20 take 10 minutes or more, so name the changed levels. Each result is saved as soon as it is found.
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const file = new URL('../tests/routes.json', import.meta.url);
const [mode, ...rest] = process.argv.slice(2);
const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const load = (path) => server.ssrLoadModule(path);
const { LEVELS } = await load('/src/sim/levels.ts');

if (mode === '--one') {
  const { applySize, DEFAULT_SIZE } = await load('/src/sim/size.ts');
  const { plan } = await load('/tests/helpers/plan.ts');
  const { write } = await load('/tests/helpers/explore.ts');
  applySize(DEFAULT_SIZE);
  process.stdout.write(write(plan(LEVELS[rest[0] - 1], (text) => console.error(text))));
} else {
  let routes = [];
  try { routes = JSON.parse(readFileSync(file, 'utf8')); } catch { /* the first run */ }
  const asked = process.argv.slice(2).map(Number);
  const todo = LEVELS.map((_, i) => i + 1).filter((n) => !asked.length || asked.includes(n));
  const find = (n) => new Promise((done) => {
    const child = spawn(process.execPath, [fileURLToPath(import.meta.url), '--one', n], { stdio: ['ignore', 'pipe', 'inherit'] });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.on('close', (code) => {
      if (code) process.exitCode = 1;
      else {
        routes[n - 1] = out;
        writeFileSync(file, JSON.stringify(routes, null, 1) + '\n');
      }
      done();
    });
  });
  // Half of the processor cores, so the computer stays usable.
  const worker = async () => { while (todo.length) await find(todo.shift()); };
  await Promise.all(Array.from({ length: Math.max(1, availableParallelism() >> 1) }, worker));
}
await server.close();
