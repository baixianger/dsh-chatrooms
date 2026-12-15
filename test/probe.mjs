import assert from 'node:assert/strict';

import { createRequire } from 'node:module';
import {randomUUID} from 'node:crypto';

export const inject = ['dshBridge', 'dshWeave', 'dshChat', 'dshWebhooks', 'sessionController','agents','sessions','workspaceRegistry','sessionPersistence','agentPresets','roomsTeamState','llm'];
export async function apply(ctx) {
  assert.equal(typeof ctx.dshBridge.deliverExternal, 'function');
  assert.equal(typeof ctx.dshWeave.sendTo, 'function');
  assert.deepEqual(await ctx.dshChat.listRooms(), []);
  for (const agentPreset of ['team-agent']) {
    assert.equal((await ctx.agentPresets.resolve(agentPreset)).id,agentPreset);
    const {sessionId} = await ctx.sessionController.create({agentPreset,cwd:'/lab/home'});
    const agent = ctx.agents.get(sessionId);
    assert.equal(agent.session.header.agentPreset,agentPreset);
    await ctx.sessions.flush(agent.session);
    const headers = await ctx.sessionPersistence.list();
    const stored=headers.map(row=>row.header??row).find(header=>header.id===sessionId);
    assert.equal(stored?.agentPreset,agentPreset,'ACL must be able to identify private managers from native persisted headers');
    await ctx.workspaceRegistry.archiveSession(sessionId);
    assert.ok(ctx.workspaceRegistry.archivedSessionIds.includes(sessionId));
  }
  console.log('PASS: manager presets create and archive real native Sessions without model execution');
  const {id:roomId} = await ctx.dshChat.createRoom({name:'Native handoff'});
  const workspaceId = (await ctx.workspaceRegistry.create('/lab/home','Isolated project')).id;
  const team = ctx.roomsTeamState;
  const initial = await team.save({roomId,expectedRevision:0,changes:{name:'Echo',summary:'handoff-verified',decisions:'local-only-decision'}});
  const planned = await team.updateTask({roomId,expectedRevision:initial.revision,action:{type:'add',fields:{title:'team-only-task',dueAt:12345}}});
  const first = await team.createRuntime({roomId,expectedRevision:planned.revision,workspaceId});
  const portraits=change=>team.chat.portraits({roomId},change,team);
  await portraits({target:'manager',avatar:5});
  await ctx.workspaceRegistry.archiveSession(first.runtime);
  const paused = await team.view({roomId});
  assert.equal(paused.runtime,null);
  const second = await team.createRuntime({roomId,expectedRevision:paused.revision,workspaceId});
  assert.notEqual(first.runtime,second.runtime);
  assert.equal(first.managerId,second.managerId);
  assert.equal((await portraits()).avatars.manager,5);
  assert.equal((await portraits()).manager.runtime,second.runtime);
  await team.injectSnapshot({roomId,expectedRevision:second.revision});
  const handle = await ctx.sessionPersistence.open(second.runtime, 'read');
  const {events} = await handle.read().finally(() => handle.close());
  assert.ok(events.some(e => e.type === 'agent/inbox/spliced' && JSON.stringify(e.data).includes('handoff-verified')));
  assert.ok(events.some(e => e.type === 'agent/inbox/spliced' && JSON.stringify(e.data).includes('team-only-task')));
  assert.ok(!events.some(e=>e.type==='assistant/message'));
  console.log('PASS: native archive, replacement and durable project context injection');
  assert.deepEqual(await team.progress({roomId}),{status:'idle',turns:0,at:0});
  // Only in the disposable Docker profile. Drive the real agent loop against a
  // deterministic, offline provider and check exactly what crosses its boundary.
  assert.equal(process.env.DSH_HOME,'/lab/home');
  const runtime=createRequire(`${process.env.DSH_INSTALL_DIR}/package.json`);
  const {LlmAdapter}=await import(runtime.resolve('@deepseek-ai/dsh-llm'));
  const calls=[];
  class Offline extends LlmAdapter {
    async *stream(options){
      const request=JSON.stringify(options.messages);
      calls.push({handoff:request.includes('handoff-verified'),decision:request.includes('local-only-decision'),
        excluded:request.includes('not-selected-summary'),task:request.includes('team-only-task')});
      const text='Offline fixture receipt';
      yield {type:'block-start',index:0,blockType:'text'};
      yield {type:'text-delta',index:0,text};
      yield {type:'block-end',index:0,block:{type:'text',text}};
      yield {type:'finish',reason:{kind:'stop'}};
    }
  }
  ctx.llm.registerAdapter(['rooms-fixture'],new Offline());
  for(const sid of [second.runtime]){
    const agent=ctx.agents.get(sid);
    agent.model.select({provider:'rooms-fixture',model:'offline'});
    agent.followup({id:randomUUID(),role:'user',source:{kind:'plugin:rooms-fixture'},content:[{type:'text',text:'Acknowledge this handoff only.'}]});
    await agent.whenIdle();
    await ctx.sessions.flush(agent.session);
    const events=agent.session.snapshotEvents();
    assert.ok(events.some(e=>e.type==='assistant/message'&&JSON.stringify(e.data).includes('Offline fixture receipt')));
    assert.equal(events.findLast(e=>e.type==='turn/end')?.data.reason.kind,'completed');
  }
  assert.deepEqual(calls,[{handoff:true,decision:true,excluded:false,task:true}]);
  const activity=await team.progress({roomId});
  assert.equal(activity.status,'turn-ended');assert.equal(activity.turns,1);assert.ok(activity.at>0);
  console.log('PASS: offline provider received the scoped snapshot; native turn completed and projection advanced');
  assert.equal(ctx.dshWebhooks.targets.has('session'), true);
  assert.equal(ctx.dshWebhooks.targets.has('room-member'), true);
  assert.ok((await ctx.dshWebhooks.targets.list()).every(group => group.kind !== 'weave'));
  console.log('PASS: host projection, no auto-run and the SuperAgent hooks are gone');
  console.log('PASS: Chat registers Team members as a webhook target without dsh-weave installed');
  const withRole=await team.save({roomId,expectedRevision:second.revision,changes:{roles:[{name:'Review',duties:'private-duty'}]}});
  const roleId=withRole.roles[0].id;
  const invite={roomId,roleId,workspaceId,expectedRevision:withRole.revision,confirmInvite:true};
  await assert.rejects(team.createMember({...invite,confirmInvite:false}));
  await assert.rejects(team.createMember({...invite,hostId:'remote'}));
  const joined=await team.createMember(invite);
  const sid=joined.bindings[0].sessionId;
  const ref=id=>`session:${encodeURIComponent(id)}`;
  await portraits({target:ref(sid),avatar:47});
  assert.equal(ctx.agents.get(sid).session.header.agentPreset,'standard');
  const group=(await ctx.dshChat.listRooms()).find(r=>r.id===roomId);
  assert.ok(group.members.some(m=>m.sessionId===sid&&m.alias==='Review'));
  assert.doesNotMatch(JSON.stringify(group),/private-duty/);
  await assert.rejects(team.createMember({...invite,expectedRevision:joined.revision}),/Unassigned/);
  await ctx.workspaceRegistry.archiveSession(sid);
  const unbound=await team.view({roomId});
  assert.equal(unbound.bindings.length,1);
  assert.equal(unbound.bindings[0].sessionId,null);
  assert.equal(unbound.bindings[0].workspaceId,workspaceId);
  assert.ok(!(await ctx.dshChat.listRooms()).find(r=>r.id===roomId).members.some(m=>m.sessionId===sid));
  assert.equal(unbound.roles[0].id,roleId);
  const replacement=await team.rehostMember({roomId,roleId,expectedRevision:unbound.revision});
  assert.notEqual(replacement.bindings[0].sessionId,sid);
  assert.equal(replacement.bindings[0].roleId,roleId);
  console.log('PASS: explicit native member invitation and on-demand replacement');
  const workerId=replacement.bindings[0].sessionId;
  const display=await portraits();
  assert.deepEqual(display.avatars,{manager:5,[ref(workerId)]:47});
  assert.equal(display.superRuntime,undefined);
  assert.doesNotMatch(JSON.stringify(display),/private-duty|local-only-decision|team-only-task/);
  assert.equal((await team.view({roomId})).revision,replacement.revision);
  assert.equal(calls.length,1);
  console.log('PASS: manager and member portraits follow native replacements without model calls or project writes');
  const worker=ctx.agents.get(workerId);
  worker.model.select({provider:'rooms-fixture',model:'offline'});
  const dispatch={roomId,expectedRevision:replacement.revision,taskId:replacement.tasks[0].id,recipient:ref(workerId),confirmExecution:true};
  await assert.rejects(team.dispatchTask({...dispatch,confirmExecution:false}),/confirmation/);
  await assert.rejects(team.dispatchTask({...dispatch,recipient:ref(sid)}),/member/);
  assert.equal(calls.length,1);
  const sent=await team.dispatchTask(dispatch);
  assert.equal(sent.tasks[0].dispatch.acknowledged,true);
  assert.equal(sent.tasks[0].status,'dispatched');
  await worker.whenIdle();
  await assert.rejects(team.dispatchTask({...dispatch,expectedRevision:sent.revision}),/Undispatched/);
  assert.equal(calls.length,2);
  assert.deepEqual(calls[1],{handoff:false,decision:false,excluded:false,task:true});
  assert.equal(worker.session.snapshotEvents().findLast(e=>e.type==='turn/end')?.data.reason.kind,'completed');
  assert.equal((await team.view({roomId})).tasks[0].status,'dispatched');
  // The real v4 log must accept the producer-owned source and keep its coordinates.
  const handle2=await ctx.sessionPersistence.open(workerId,'read');
  const workerLog=await handle2.read().finally(()=>handle2.close());
  const relayed=workerLog.events.filter(e=>e.type==='user/message'&&e.data?.source?.kind==='plugin:dsh-bridge');
  assert.equal(relayed.length,1);
  assert.equal(relayed[0].data.source.form,'relay');
  assert.equal(relayed[0].data.source.to,workerId);
  assert.equal(relayed[0].data.source.transport,'chat');
  assert.ok(relayed[0].data.source.messageId);
  assert.ok(!JSON.stringify(workerLog.events).includes('format v4 message requires a producer-owned source kind'));
  console.log('PASS: confirmed task reached the replacement exactly once through native Bridge; response did not auto-accept it');
  console.log('CONNECT_SERVICES_READY');
}
