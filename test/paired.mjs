// Development-tree integration: two real, ephemeral, relay-free Iroh endpoints.
// Only the Harness session surfaces and Agent handoff are synthetic.
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { DshChatService } from '../../dsh-chat/lib/room-store.js';
import { TeamState } from '../../dsh-chat/lib/team-state.js';
import { createRequire } from 'node:module';
const chatRequire = createRequire(new URL('../../dsh-chat/package.json',import.meta.url));
const load = name => import(chatRequire.resolve(`@deepseek-ai/${name}`));
import { DshWeaveTransport } from '../../dsh-weave/lib/index.js';

test('paired Rooms: explicit grants, native messages, targeted group context and revocation', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'rooms-pair-'));
  const deliveries = [];
  const ids = ['one', 'two'];
  function peer(name) {
    const ctx = {
      workspaceRegistry: { archivedSessionIds: [], list: () => [{ id: 'w1', title: 'Workspace one', sessionIds: ['one'] }, { id: 'w2', title: 'Workspace two', sessionIds: ['two'] }] },
      sessions: { list: () => ids.map(id => ({ id, header: { id } })) },
      sessionPersistence: { list: async () => ids.map(id=>({id,agentPreset:'standard'})) },
      agents: { list: () => ids.map(id => ({ id, status: 'idle' })) },
      sessionTitle: { get: s => ({ title: s.id }) },
      sessionQuery: { readSurface: async id => ({ session: { id }, inheritedEventCount: 0, events: [{ seq: 1, type: 'user/message', surfaceOp: 'append', data: { role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: 'fixture' }] } }] }) },
      dshBridge: { status: async () => ({ state: 'idle' }), deliverExternal: (_from, id, text) => { deliveries.push({ name, id, text }); } }
    };
    const weave = ctx.dshWeave = new DshWeaveTransport(ctx, { relayMode: 'disabled', persistIdentity: false, persistPeers: false });
    const chat = new DshChatService(ctx, { path: join(dir, `${name}.json`) });
    chat.attachWeave();
    t.after(async () => { await chat.close(); await weave.close(); });
    return { weave, chat };
  }
  const a = peer('a'), b = peer('b');
  const bId = await a.weave.trust(await b.weave.ticket());
  const aId = await b.weave.trust(await a.weave.ticket());
  const target = { hostId: bId, sessionId: 'one' };
  const grant = (sessionId, access) => b.chat.setWorkspaceGrant({ hostId: aId, workspaceId: sessionId === 'one' ? 'w1' : 'w2', access });
  assert.deepEqual((await a.chat.remoteSessions())[0].workspaces, []);
  await grant('one', 'read');
  assert.deepEqual((await a.chat.remoteSessions())[0].workspaces[0].sessions.map(s => s.id), ['one']);
  assert.deepEqual(await a.chat.remoteHistory(target), { canSend: false, messages: [{ role: 'user', text: 'fixture' }] });
  await assert.rejects(a.chat.remoteSend({ ...target, text: 'blocked' }));
  for (const id of ids) await grant(id, 'send');
  await a.chat.remoteSend({ ...target, text: 'direct' });
  const room = await a.chat.createRoom({ name: 'Team', members: ids.map(sessionId => ({ kind: 'remote', hostId: bId, sessionId })) });
  const raw = () => a.weave.sendTo({hostId:bId, from:'source', to:'one', text:'raw'});
  await b.chat.setLocalPolicy({direct:'read', invites:true});
  assert.equal((await a.chat.remoteHistory(target)).canSend, false);
  assert.equal((await a.chat.remoteSessions())[0].workspaces[0].sessions[0].access, 'read');
  await assert.rejects(raw());
  await assert.rejects(a.chat.remoteSend({...target, text:'not allowed'}));
  await b.chat.setLocalPolicy({direct:'none', invites:false});
  assert.deepEqual((await a.chat.remoteSessions())[0].workspaces, []);
  await assert.rejects(a.chat.remoteHistory(target));
  await assert.rejects(raw());
  await assert.rejects(a.chat.createRoom({ name:'Blocked', members:[{ kind:'remote', ...target }] }));
  assert.ok(!(await b.chat.listRooms()).some(r=>r.name==='Blocked'));
  const send = (text, mentions) => a.chat.send({ roomId: room.id, author: 'human', text, mentions });
  await send('quiet @all', []);
  assert.deepEqual(deliveries, [{ name: 'b', id: 'one', text: 'direct' }]);
  const result = await send('group', ids.map(id => `remote:${bId}:${id}`));
  assert.deepEqual(result.deliveries.map(d => d.status), ['delivered', 'delivered']);
  assert.deepEqual(deliveries.slice(1).map(d => d.id), ids);
  for (const delivery of deliveries.slice(1)) assert.match(delivery.text, /quiet @all/);
  await b.chat.setLocalPolicy({direct:'send', invites:true});
  assert.equal((await a.chat.remoteHistory(target)).canSend, true);
  await raw();
  assert.equal(deliveries.at(-1).text,'raw');
  const {Context} = await load('cordis');
  const ctx = new Context();
  await ctx.plugin((await load('dsh-storage')).default);
  await ctx.plugin(await load('dsh-storage-json'),{root:join(dir,'domain')});
  await ctx.plugin(await load('dsh-storage-domain'),{backend:'json'});
  const store = new TeamState(ctx,a.chat);
  t.after(async()=>{await store.close();await ctx.fiber.dispose();});
  const roomId = room.id;
  const project = await store.save({roomId,expectedRevision:0,changes:{summary:'owner-only-secret'}});
  const add = expectedRevision => store.updateTask({roomId,expectedRevision,action:{type:'add',fields:{title:'Check release',details:'Review build'}}});
  const planned = await add(project.revision);
  const dispatch = item=>store.dispatchTask({roomId,expectedRevision:item.revision,taskId:item.tasks.at(-1).id,recipient:`remote:${bId}:two`,confirmExecution:true});
  const before = deliveries.length;
  const oversized = await store.updateTask({roomId,expectedRevision:planned.revision,action:{type:'edit',id:planned.tasks[0].id,fields:{details:'x'.repeat(3990)}}});
  await assert.rejects(dispatch(oversized),/4000/);
  assert.equal((await store.view({roomId})).revision,oversized.revision);
  const shortened = await store.updateTask({roomId,expectedRevision:oversized.revision,action:{type:'edit',id:planned.tasks[0].id,fields:{details:'Review build'}}});
  const sent = await dispatch(shortened);
  assert.equal(sent.tasks[0].dispatch.acknowledged,true);
  assert.equal(sent.tasks[0].status,'dispatched');
  assert.equal(deliveries.length,before+1);
  assert.equal(deliveries.at(-1).id,'two');
  assert.match(deliveries.at(-1).text,/Review build/);
  assert.doesNotMatch(deliveries.at(-1).text,/owner-only-secret|quiet @all/);
  await assert.rejects(dispatch(sent),/Undispatched/);
  await grant('two','read');
  const refused = await dispatch(await add(sent.revision));
  assert.equal(refused.tasks.at(-1).dispatch.acknowledged,false);
  assert.equal(deliveries.length,before+1);
  await b.weave.untrust(aId);
  await b.weave.trust(await a.weave.ticket());
  assert.deepEqual(await b.chat.workspaceGrants(), []);
  await assert.rejects(a.chat.remoteHistory(target));
});
