// Only run in the disposable container created by docker.sh.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

assert.equal(process.cwd(), '/lab/home/profiles/web');
const anchor = join(process.env.DSH_INSTALL_DIR, 'package.json');
const { loadProfileDirectory } = await import(createRequire(anchor).resolve('@deepseek-ai/dsh-app-boot'));
const manifest = JSON.parse(readFileSync('package.json', 'utf8'));
assert.deepEqual(Object.keys(manifest.dependencies), ['dsh-chatrooms']);
const profile = loadProfileDirectory('dsh', process.cwd(), anchor);
assert.deepEqual(profile.skippedBundles, []);
assert.deepEqual(profile.layers.map(layer => layer.packageName), [
  '@deepseek-ai/dsh-base', '@deepseek-ai/dsh-web-app', 'dsh-chatrooms',
]);
const child = spawn('dsh', ['--patch', '/lab/dsh-chatrooms/test/probe.yml', '--profile', 'web', '--no-open', '--port', '0'], { stdio: ['ignore', 'pipe', 'pipe'] });
const closed = once(child, 'close');
const timeout = setTimeout(() => child.kill('SIGKILL'), 45000);
let ready = false;
let services = false;
let errors = false;
for (const stream of [child.stdout, child.stderr]) {
  let output = '';
  stream.on('data', chunk => {
    output += chunk;
    for (const line of String(chunk).split('\n')) {
      if (line.startsWith('PASS:')) console.log(line);
      if (/error|cannot find|failed|skipping|disabling|probe/i.test(line) && !/token|cookie|secret|password/i.test(line)) console.error(line.slice(0, 300));
    }
    if (/skipping profile bundle|disabling profile plugin|Error:|cannot find|duplicate registration/i.test(output)) errors = true;
    ready ||= /dsh web: https?:\/\//.test(output);
    services ||= output.includes('CONNECT_SERVICES_READY');
    if (ready && services) child.kill('SIGTERM');
  });
}
await closed;
clearTimeout(timeout);
assert.ok(ready && !errors, 'isolated dsh web boot failed or reported errors');
assert.ok(services, 'Bridge, Weave and Chat did not all activate');
console.log('PASS: one profile dependency, Bridge + Weave + Chat services active, Web started');
