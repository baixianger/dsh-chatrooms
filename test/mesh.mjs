// Development-tree integration: ephemeral Iroh endpoints, no relay, no real Agents.
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { DshChatService } from '../../dsh-chat/lib/room-store.js';
import { DshWeaveTransport } from '../../dsh-weave/lib/index.js';

test('distributed Team survives a creator partition without replaying mentions or leaking history', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'rooms-mesh-'));
  const offline = new Set();
  const deliveries = [];
  // Deliberately reuse a session ID: routing must distinguish B and C by host.
  const sessionId = 'worker';
  async function peer(name) {
    const ctx = {
      workspaceRegistry: { archivedSessionIds: [], list: () => [{ id: 'w', title: 'Workspace', sessionIds: [sessionId] }] },
      sessions: { list: () => [{ id: sessionId, header: { id: sessionId } }] },
      sessionPersistence: { list: async () => [{id:sessionId,agentPreset:'standard'}] },
      agents: { list: () => [{ id: sessionId, status: 'idle' }] },
      sessionTitle: { get: () => ({ title: 'Worker' }) },
      dshBridge: {
        status: async () => ({ state: 'idle' }),
        deliverExternal: (_from, id, text) => { deliveries.push({ name, id, text }); }
      }
    };
    const weave = ctx.dshWeave = new DshWeaveTransport(ctx, {
      relayMode: 'disabled', persistIdentity: false, persistPeers: false
    });
    const chat = new DshChatService(ctx, { path: join(dir, `${name}.json`) });
    t.after(async () => { try { await chat.close(); } finally { await weave.close(); } });
    chat.attachWeave();
    const ticket = await weave.ticket();
    const hostId = weave.identify(ticket);
    const sendTo = weave.sendTo.bind(weave);
    weave.sendTo = async frame => {
      if (offline.has(hostId) || offline.has(frame.hostId)) throw new Error('test partition: device offline');
      return sendTo(frame);
    };
    return { name, weave, chat, ticket, hostId };
  }

  const peers = [await peer('A'), await peer('B'), await peer('C')];
  const [a, b, c] = peers;
  for (const local of peers) for (const remote of peers) {
    if (local === remote) continue;
    assert.equal(await local.weave.trust(remote.ticket), remote.hostId);
    await local.chat.setWorkspaceGrant({ hostId: remote.hostId, workspaceId: 'w', access: 'send' });
  }

  const { id: roomId } = await a.chat.createRoom({ name: 'Team', distributed: true });
  const member = p => ({ kind: 'remote', hostId: p.hostId, sessionId, alias: `Agent ${p.name}` });
  const mention = p => `remote:${p.hostId}:${sessionId}`;
  const send = (p, text, mentions = []) => p.chat.send({ roomId, author: `dsh-chat-room-${roomId}`, text, mentions });
  const room = async p => (await p.chat.listRooms()).find(r => r.id === roomId);
  async function sync(...participants) {
    // Include extra passes after convergence to exercise replay suppression.
    for (let round = 0; round < 3; round++) {
      for (const p of participants) await p.chat.syncTeam(roomId);
    }
  }
  async function expectHistory(p, ...expected) {
    const actual = await p.chat.messages(roomId);
    // Concurrent offline writes need not arrive in wall-clock order.
    assert.deepEqual(actual.map(m => m.text).sort(), expected.sort(), `${p.name}: visible history`);
    assert.equal(new Set(actual.map(m => m.id)).size, actual.length, `${p.name}: duplicate message`);
  }

  await a.chat.addMember(roomId, member(b));
  const before = 'private before C joined';
  await send(a, before);
  await sync(a, b);
  await expectHistory(b, before);
  // No shareHistory flag: neither A nor B may backfill the earlier message to C.
  await a.chat.addMember(roomId, member(c));
  await sync(...peers);
  for (const p of peers) assert.equal((await room(p))?.distributed, true, p.name);
  await expectHistory(c);

  offline.add(a.hostId);
  const fromA = 'A offline note', fromB = 'B to C', fromC = 'C to B';
  await send(a, fromA);
  await send(b, fromB, [mention(c)]);
  await sync(b, c);
  await expectHistory(c, fromB);
  await send(c, fromC, [mention(b)]);
  await sync(b, c);
  await expectHistory(a, before, fromA);
  await expectHistory(b, before, fromB, fromC);
  await expectHistory(c, fromB, fromC);
  assert.equal((await room(a)).sync.pending, 2);
  for (const p of [b, c]) assert.equal((await room(p)).sync.pending, 1, p.name);
  assert.deepEqual(deliveries.map(d => [d.name, d.id]), [['C', sessionId], ['B', sessionId]]);
  assert.match(deliveries[0].text, /B to C/);
  assert.ok(!deliveries[0].text.includes(before), 'mention context must also respect join visibility');
  assert.match(deliveries[1].text, /C to B/);

  offline.delete(a.hostId);
  await sync(...peers);
  for (const p of [a, b]) await expectHistory(p, before, fromA, fromB, fromC);
  await expectHistory(c, fromA, fromB, fromC);
  for (const p of peers) assert.equal((await room(p)).sync.pending, 0, p.name);
  assert.equal(deliveries.length, 2, 'reconnection must not wake either Agent a second time');

  await a.chat.removeMember(roomId, member(c));
  await sync(a, b);
  const after = 'B after C was removed';
  await send(b, after);
  await sync(a, b);
  await expectHistory(a, before, fromA, fromB, fromC, after);
  // Pairing and session grants remain valid. Membership alone must fence both
  // pushed updates and an explicit pull from a stale local copy on C.
  assert.ok(c.weave.peers().includes(b.hostId));
  if (await room(c)) {
    try { await c.chat.syncTeam(roomId); }
    catch (error) { assert.match(error.message, /denied|removed|revoked|not a member|not found|does not exist|forbidden/i); }
  }
  if (await room(c)) {
    const visible = await c.chat.messages(roomId);
    assert.ok(!visible.some(m => m.text === after || m.text === before));
  }
  assert.equal(deliveries.length, 2);

  // A separate team makes sharing a deliberate choice for this invitation
  // only. Reusing the same devices must not widen access to the first team.
  const shared = await a.chat.createRoom({ name: 'Team with history', distributed: true });
  const oldText = 'explicitly shared earlier message';
  const newText = 'new message after the invitation';
  const post = text => a.chat.send({ roomId: shared.id, author: `dsh-chat-room-${shared.id}`, text, mentions: [] });
  await post(oldText);
  await a.chat.addMember(shared.id, { ...member(c), shareHistory: true });
  await post(newText);
  for (let round = 0; round < 3; round++) {
    await a.chat.syncTeam(shared.id);
    await c.chat.syncTeam(shared.id);
  }
  assert.deepEqual((await c.chat.messages(shared.id)).map(m => m.text).sort(), [oldText, newText].sort());
  assert.equal(deliveries.length, 2, 'sharing historical text is not a new Agent request');
});
