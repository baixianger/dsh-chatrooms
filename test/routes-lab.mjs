// Only invoked inside the disposable Docker verification profile. Both listeners
// are on the same container's private IP. No host mapping, discovery or scan.
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
await access('/.dockerenv');
assert.equal(process.cwd(), '/lab/home/profiles/web');
// The transport ships inside Chat now; test the installed copy, not a separate package.
const {DshWeaveTransport} = await import('/lab/home/profiles/web/node_modules/dsh-chat/lib/weave/index.js');
const create = () => new DshWeaveTransport(undefined, {persistIdentity:false,persistPeers:false,relayMode:'disabled'});
const a = create(), b = create();
try {
  const enable = {lan:true,tailscale:false,bonjour:false};
  const [left,right] = await Promise.all([a.configureRoutes(enable), b.configureRoutes(enable)]);
  assert.ok(left.local[0] && right.local[0], 'Docker LAN required');
  const aid = (await a.teamIdentity()).id, bid = (await b.teamIdentity()).id;
  await a.trustDirect({hostId:bid,...right.local[0]});
  await b.trustDirect({hostId:aid,...left.local[0]});
  const calls = [];
  b.subscribe(frame => { calls.push(frame.id); return {claimed:true,result:frame.peerId}; });
  const send = id => a.sendTo({hostId:bid,from:'test',to:'echo',text:'fixture',id});
  assert.equal((await send('first')).result,aid);
  assert.equal(a.endpoint,undefined, 'direct-only operation must not require Iroh networking');
  assert.equal(a.hosts()[0].routes.find(r=>r.active).kind,'lan');
  await a.trust((await b.pairCode()).code); await b.trust((await a.pairCode()).code);
  assert.equal(a.hosts().length,1);
  assert.equal(a.hosts()[0].routes.length,2);
  await b.configureRoutes({...enable,lan:false});
  await send('first'); // The same id on another transport must be deduplicated.
  assert.equal(a.hosts()[0].routes.find(r=>r.active).kind,'iroh');
  await send('second');
  assert.deepEqual(calls,['first','second']);
  console.log('PASS: LAN mutual TLS → Iroh fallback; one identity and cross-route deduplication');
} finally { await Promise.all([a.close(),b.close()]); }
