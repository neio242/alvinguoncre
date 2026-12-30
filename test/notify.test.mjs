import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import app from '../worker/inquiries.mjs';
import {formatRecord, notifyOwner} from '../worker/notify.mjs';

const site='https://alvinguonc.com';
const combined = {
  subject:'三角区房产咨询 · 工具收藏', email:'reader+one@example.invalid',
  message:['想先核实的事\n这个预算能买到什么？',
    ...Array.from({length:14},(_,i)=>'【模拟方案 '+(i+1)+'】月持有成本、库存、贷款和房价假设，示例仅供核对。'),
    '尾行不可丢失 🏡'].join('\n\n'),
  '补充说明':'我想先看 Cary。\nhttps://example.invalid/listing/1'
};
function setup(fields=combined) {
  const stored=[], sent=[], tasks=[];
  const env={
    INQUIRY_RATE:{limit:async()=>({success:true})},
    ALVIN_INBOX:{put:async(...args)=>stored.push(args)},
    OWNER_EMAIL:{send:async m=>{sent.push(m);return {messageId:'simulated'}}}
  };
  const send=(notify=true,ctx={waitUntil:p=>tasks.push(p)})=>app.fetch(new Request(site+'/api/inquiries',{
    method:'POST',headers:{Origin:site,'Content-Type':'application/json',
      ...(notify?{'X-Inquiry-Notify':'server-v1'}:{})},body:JSON.stringify(fields)
  }),env,ctx);
  return {env,stored,sent,tasks,send};
}
test('A delayed mail provider cannot delay the receipt, and an accepted message is sent once',async t=>{
  const {env,send,stored,sent,tasks}=setup();
  const relay=t.mock.method(globalThis,'fetch',async()=>Response.json({ok:true}));
  let resolve;
  const wait=new Promise(ok=>{resolve=ok});
  env.OWNER_EMAIL.send=async m=>{assert.equal(stored.length,1);sent.push(m);await wait;return {messageId:'simulated'}};
  const response=await send(), json=await response.json();
  assert.equal(response.status,201);
  assert.equal(json.receipt,stored[0][0]);
  assert.deepEqual(Object.keys(json),['saved','receipt']);
  assert.equal(tasks.length,1);
  assert.equal(sent.length,1);
  assert.ok(sent[0].subject.includes(json.receipt));
  assert.ok(sent[0].text.includes(stored[0][1]));
  assert.ok(sent[0].text.includes(combined.message));
  assert.ok(sent[0].text.includes(combined['补充说明']));
  const binding=JSON.parse(readFileSync(new URL('../wrangler.jsonc',import.meta.url))).send_email?.[0];
  if(binding)assert.equal(binding.destination_address,sent[0].to);
  assert.equal(sent[0].to,'alvin.ncre@gmail.com');
  assert.equal(sent[0].replyTo,combined.email);
  resolve();assert.deepEqual(await Promise.all(tasks),['cloudflare-accepted']);
  assert.equal(relay.mock.callCount(),0);
});
test('Storage failures, old tabs, throttling, honeypot, conflicting contacts and arbitrary recipients cannot trigger mail',async t=>{
  const relay=t.mock.method(globalThis,'fetch',async()=>Response.json({ok:true}));
  for (const data of [{...combined,to:'other@example.invalid'},{...combined,replyTo:'other@example.invalid'},
      {...combined,_gotcha:'spam'},{...combined,联系方式:'someone else'},{...combined,email:'a@example.invalid\nb@example.invalid'}]){
    const {send,stored,tasks}=setup(data);
    assert.equal((await send()).status,400);assert.equal(stored.length,0);assert.equal(tasks.length,0);
  }
  const {env,send,stored,tasks}=setup();
  assert.equal((await send(false)).status,201);
  assert.equal(stored.length,1);
  env.ALVIN_INBOX.put=async()=>{throw Error('quota')};
  assert.equal((await send()).status,503);
  env.INQUIRY_RATE.limit=async()=>({success:false});
  assert.equal((await send()).status,429);
  assert.equal(tasks.length,0);
  assert.equal(relay.mock.callCount(),0);
});
test('Direct failure produces one short notification for a long collection while keeping all 14 items privately',async t=>{
  const {env,send,stored,tasks}=setup();
  env.OWNER_EMAIL.send=async()=>{throw Error('private failure '+combined.email)};
  const logs=t.mock.method(console,'warn',()=>{});
  const relay=t.mock.method(globalThis,'fetch',async()=>Response.json({ok:true}));
  const {receipt}=await (await send()).json();
  assert.deepEqual(await Promise.all(tasks),['relay-accepted']);
  assert.equal(relay.mock.callCount(),1);
  const [url,options]=relay.mock.calls[0].arguments;
  assert.equal(url,'https://formspree.io/f/xaejpjaw');
  assert.equal(options.headers.Referer,site+'/');
  assert.equal(options.redirect,'error');
  const body=JSON.parse(options.body);
  assert.equal(body.email,combined.email);
  assert.equal(body['咨询编号'],receipt);
  assert.ok(body.message.includes('14 项')&&body.message.includes('这个预算能买到什么'));
  assert.ok(body.message.includes(combined['补充说明']));
  assert.ok(body.message.length<combined.message.length);
  assert.ok(stored[0][1].includes(combined.message));
  assert.ok(!JSON.stringify(logs.mock.calls.map(c=>c.arguments)).includes(combined.email));
});
test('Provider rejection, spam, network failure or missing acceptance never invalidate the private receipt',async t=>{
  t.mock.method(console,'warn',()=>{});
  const relay=t.mock.method(globalThis,'fetch',async()=>Response.json({ok:true,spam:true}));
  for (const response of [
    async()=>Response.json({ok:true,spam:true}),async()=>Response.json({errors:['failure']}),
    async()=>new Response('quota',{status:429}), async()=>new Response('unparseable'),async()=>{throw Error('network')}
  ]) {
    relay.mock.mockImplementation(response);
    const {env,send,stored,tasks}=setup();
    env.OWNER_EMAIL.send=async()=>({});
    const r=await send();
    assert.equal(r.status,201);assert.equal((await r.json()).receipt,stored[0][0]);
    assert.deepEqual(await Promise.all(tasks),['stored-only']);
  }
});
test('WeChat and phone contacts are kept as text. Only the fixed owner can receive direct notices',async t=>{
  t.mock.method(globalThis,'fetch',async()=>Response.json({ok:true}));
  for (const contact of ['wx_test','919-555-0101','A <a@example.invalid>, b@example.invalid']){
    const fields={subject:'Untrusted subject',联系方式:contact,称呼:'样例',精炼摘要:'首付和税费',订阅每月更新:'是'};
    const {send,sent,tasks}=setup(fields);
    await send();await Promise.all(tasks);
    assert.equal(sent.length,1);
    assert.equal(sent[0].to,'alvin.ncre@gmail.com');
    assert.ok(!sent[0].replyTo&&!sent[0].html&&!sent[0].cc&&!sent[0].bcc);
    assert.ok(!sent[0].subject.includes(fields.subject));
    assert.ok(sent[0].text.includes(contact)&&sent[0].text.includes('订阅每月更新　是'));
  }
});
test('Single page and ZIP fallback messages preserve their details, optional notes and subscription choices',async()=>{
  for(const fields of [
    {subject:'选镇小结 · 留资',精炼摘要:'对比六镇',联系方式:'wx_test',补充说明:'自住',订阅每月更新:'是'},
    {subject:'邮编行情图 · 行情小结请求',邮编:'27519',行情快照:'27519 Cary',email:combined.email,message:'请提供行情'},
    {subject:'商业店铺 NNN · 租金咨询',精炼摘要:'租金问题',联系方式:'wx_test',店面情况:'预算未定'},
    {subject:'Cary 买房 · 算真月成本',精炼摘要:'房贷',联系方式:'wx_test',房子情况:'本地换房'},
  ]){
    let notice;
    const result=await notifyOwner({},fields,'sample-id',formatRecord(fields,'now'),site,async(url,opts)=>{
      notice=JSON.parse(opts.body);return Response.json({ok:true});
    });
    assert.equal(result,'relay-accepted');
    for(const [k,v] of Object.entries(fields)){
      if(k!=='subject')assert.ok(Object.values(notice).join('\n').includes(v));
    }
  }
});
test('Scheduling problems never turn a saved consultation into a second client submission',async t=>{
  const relay=t.mock.method(globalThis,'fetch',async()=>Response.json({ok:true}));
  const {send,sent,stored}=setup();
  const response=await send(true,{waitUntil(){throw Error('unavailable')}});
  assert.equal(response.status,201);
  assert.equal((await response.json()).receipt,stored[0][0]);
  assert.equal(sent.length,1);
  assert.equal(relay.mock.callCount(),0);
});
test('A stalled direct send and relay timeout exit within the background budget without losing the record',async t=>{
  t.mock.method(console,'warn',()=>{});
  const timeouts=[];
  const original=setTimeout;
  t.mock.method(globalThis,'setTimeout',(callback,ms,...args)=>{
    if(ms===12000||ms===10000){timeouts.push(ms);return original(callback,5,...args)}
    return original(callback,ms,...args);
  });
  const relay=t.mock.method(globalThis,'fetch',async(url,{signal})=>new Promise((_,reject)=>{
    signal.addEventListener('abort',()=>reject(new Error('timeout')));
  }));
  const {env,send,stored,tasks}=setup();
  env.OWNER_EMAIL.send=()=>new Promise(()=>{});
  const response=await send();
  assert.equal(response.status,201);
  assert.equal(stored.length,1);
  assert.deepEqual(await Promise.all(tasks),['stored-only']);
  assert.equal(relay.mock.callCount(),1);
  assert.deepEqual(timeouts,[12000,10000]);
});
test('A late direct rejection stays on the server after the client gets a receipt',async t=>{
  t.mock.method(console,'warn',()=>{});
  const relay=t.mock.method(globalThis,'fetch',async()=>Response.json({ok:true}));
  const {env,tasks,stored}=setup();
  let fail;
  env.OWNER_EMAIL.send=()=>new Promise((_,reject)=>{fail=reject});
  const req=new Request(site+'/api/inquiries',{
    method:'POST',headers:{Origin:site,'Content-Type':'application/json','X-Inquiry-Notify':'server-v2'},
    body:JSON.stringify(combined)
  });
  const response=await app.fetch(req,env,{waitUntil:p=>tasks.push(p)});
  assert.deepEqual(await response.json(),{saved:true,receipt:stored[0][0]});
  assert.equal(relay.mock.callCount(),0);
  fail(new Error('late failure'));
  assert.deepEqual(await Promise.all(tasks),['relay-accepted']);
  assert.equal(relay.mock.callCount(),1);
});
test('Short collections keep the question, note, receipt and titles in the alert, with the numbers only in the full record',async()=>{
  const fields={...combined,message:'想先核实的事\n首付需要多少？\n\n【持有成本】40 万\n\n【邮编行情】月租 $2200'};
  const full=formatRecord(fields,'now');
  let alert;
  await notifyOwner({},fields,'simulated',full,site,async(url,opts)=>{
    alert=JSON.parse(opts.body);return Response.json({ok:true});
  });
  assert.equal(alert['咨询编号'],'simulated');
  assert.equal(alert.email,fields.email);
  assert.ok(alert.message.includes('首付需要多少')&&alert.message.includes('持有成本、邮编行情'));
  assert.ok(alert.message.includes(fields['补充说明']));
  assert.ok(full.includes(fields.message)&&!alert.message.includes('$2200'));
});
