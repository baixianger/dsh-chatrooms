import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import manifest from '../package.json' with { type: 'json' };

const root = fileURLToPath(new URL('../', import.meta.url));
const requireDSH = createRequire(join(process.env.DSH_INSTALL_DIR, 'package.json'));
const { composeEntries, loadOverlayPatches } = await import(requireDSH.resolve('@deepseek-ai/dsh-app-boot'));
const { EntryGroup } = await import(requireDSH.resolve('@deepseek-ai/cordis-plugin-loader'));
const suite = loadOverlayPatches('dsh', join(root, manifest.dsh.bundle.patch));
const names = ['dsh-bridge', 'dsh-chat', 'dsh-webhooks'];
const split = names.map(name => loadOverlayPatches('dsh', join(root, '..', name, 'cordis.patch.yml')));

const ids = ['dsh-bridge', 'dsh-chat', 'preset-team-agent', 'preset-super-agent', 'dsh-webhooks'];
test('one bundle inserts the three standalone services and two isolated manager presets', () => {
  assert.deepEqual(Object.keys(manifest.dependencies).sort(), [...names].sort());
  assert.deepEqual(composeEntries([suite]), composeEntries(split));
  const rows = composeEntries([suite]);
  assert.deepEqual(rows.map(row => row.id), ids);
  assert.deepEqual(rows.slice(2, 4).map(row => row.config.id), ['team-agent','super-agent']);
  assert.deepEqual(rows[2].config.plugins.map(p => p.name), ['@deepseek-ai/dsh-persona', '@deepseek-ai/dsh-agent-instructions', '@deepseek-ai/dsh-time-context', '@deepseek-ai/dsh-tool-bash', '@deepseek-ai/dsh-tool-pwsh', '@deepseek-ai/dsh-tool-fs', '@deepseek-ai/dsh-tool-fs-search']);
  assert.deepEqual(rows[3].config.plugins.map(p => p.name), ['@deepseek-ai/dsh-persona', '@deepseek-ai/dsh-agent-instructions', '@deepseek-ai/dsh-time-context', '@deepseek-ai/dsh-tool-fs']);
});

// Test the real Loader decision, not just the raw patches: inserts append,
// whereas the root EntryGroup selects one entry per stable ID before create.
for (let mask = 0; mask < 8; mask++) {
  const selected = split.filter((_, i) => mask & (1 << i));
  test(`standalone subset ${mask}: any suite position mounts each module once`, async () => {
    for (let i = 0; i <= selected.length; i++) {
      const layers = selected.toSpliced(i, 0, suite);
      layers.push([{ id: 'dsh-chat', disabled: true }]);
      const calls = [];
      const group = new EntryGroup({ fiber: {} }, {});
      group.create = async row => { calls.push(row); return row.id; };
      await group.update(composeEntries(layers));
      assert.deepEqual(calls.map(row => row.id).sort(), [...ids].sort());
      assert.equal(calls.find(row => row.name === 'dsh-chat').disabled, true);
    }
  });
}
