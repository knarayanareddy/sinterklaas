// Four-player HTTP + SSE regression against a started single-instance server.
import assert from 'node:assert/strict';
const base = process.env.BASE || 'http://localhost:3000';
const wait = ms => new Promise(r => setTimeout(r, ms));
const post = async (url, body) => { const r = await fetch(base + url, {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}); return {status:r.status, body:await r.json()}; };
const created = await post('/api/race/rooms', {});
const {code, hostToken} = created.body;
const act = (token, type, extra={}) => post(`/api/race/rooms/${code}/act`, {token,type,...extra});
const abort = new AbortController();
const events = [];
let beats;
try {
  const stream = await fetch(`${base}/api/race/rooms/${code}/events?role=host&token=${hostToken}`, {signal:abort.signal});
  assert.equal(stream.status, 200);
  const reader = stream.body.getReader(), decoder = new TextDecoder();
  void (async () => { let buf=''; try { for (;;) { const {value,done}=await reader.read(); if(done) break; buf+=decoder.decode(value,{stream:true}); let i; while((i=buf.indexOf('\n\n'))>=0) { const chunk=buf.slice(0,i);buf=buf.slice(i+2);const name=chunk.match(/^event: (.+)$/m)?.[1], data=chunk.match(/^data: (.+)$/m)?.[1]; if(name&&data) events.push({name,data:JSON.parse(data)}); } } } catch {} })();
  async function find(name, predicate, timeout=12000) { const end=Date.now()+timeout; while(Date.now()<end) {const e=events.find(e=>e.name===name&&predicate(e.data));if(e)return e.data;await wait(50);} throw Error(`Timed out waiting for ${name}`); }
  assert.equal((await act(hostToken,'settings',{playerLimit:4})).body.ok,true);
  const players=[];
  for(let i=0;i<4;i++) {const j=await post(`/api/race/rooms/${code}/join`, {name:`Player ${i+1}`,cls:'haring'}); assert.equal(j.body.slot,i);players.push(j.body);}
  assert.equal((await post(`/api/race/rooms/${code}/join`, {name:'Fifth',cls:'haring'})).status,409);
  beats=setInterval(()=>{void act(hostToken,'ping');for(const p of players) void act(p.token,'ping');},1000);
  for(const p of players) await act(p.token,'ready',{v:true});
  await find('phase', d=>d.phase==='playing', 50000);
  for(let i=0;i<4;i++) {await act(players[i].token,'input',{s:{r:true}}); await find('input',d=>d.slot===i && d.s.r);}
  await act(hostToken,'events',{list:Array.from({length:8},(_,i)=>({t:'earn',slot:0,src:'coin',idx:i}))});
  const bought=await act(players[0].token,'buy',{kind:'slip',req:'four-test-123',targetSlot:3}); assert.equal(bought.body.ok,true);
  await find('fx',d=>d.from===0 && d.to===3 && d.kind==='slip');
  for(let slot=0;slot<4;slot++) await act(hostToken,'events',{list:[0.2,0.4,0.6,0.8,0.98].map(frac=>({t:'prog',slot,frac})).concat([{t:'finish',slot}])});
  const results=await find('snapshot',d=>d.phase==='results');
  assert.deepEqual(results.results.players.map(p=>p.finishBonus),[60,35,20,10]);
  for(const p of players) await act(p.token,'ready',{v:true});
  await find('phase',d=>d.phase==='practice' && d.matchNo===2);
  console.log('FOUR-PLAYER HTTP/SSE PASSED: four seats, four inputs, selected target, results and rematch');
} finally { clearInterval(beats); abort.abort(); }
