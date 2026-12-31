import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../worker/inquiries.mjs';

const host = 'https://alvinguonc.com', url = host + '/api/inquiries';
const fields = {subject:'工具收藏', email:'sample@example.invalid', message:'选镇与试算\n打算下个月来🏡'};
function setup() {
  const writes = [];
  const env = {
    INQUIRY_RATE: {limit: async () => ({success: true})},
    ALVIN_INBOX: {put: async (...args) => { writes.push(args); }},
    ASSETS: {fetch: async () => new Response('static')}
  };
  const post = (data = fields, endpoint = url, opts = {}) =>
    app.fetch(new Request(endpoint, {method:'POST',headers:{Origin:host,'Content-Type':'application/json'},body:JSON.stringify(data),...opts}),env);
  return {writes, env, post};
}
test('Acknowledges only a completed write, private non-identifying receipt and 30 day expiry',async()=>{
  const {post,writes,env} = setup();
  let resolve;
  const delay = new Promise(ok => {resolve = ok});
  const put = env.ALVIN_INBOX.put;
  env.ALVIN_INBOX.put = async (...args) => {await delay;await put(...args)};
  let done = false;
  const r = post().then(a=>{done=true;return a});
  await new Promise(resolve=>setImmediate(resolve));assert.equal(done,false);resolve();
  const response=await r;assert.equal(response.status,201);
  const body=await response.json();
  assert.match(body.receipt,/^\d{8}-[0-9A-F]{16}$/);
  assert.deepEqual(Object.keys(body),['saved','receipt']);
  assert.equal(body.receipt,writes[0][0]);
  assert.equal(response.headers.get('Cache-Control'),'no-store');
  assert.ok(writes[0][1].includes(fields.message) && writes[0][1].includes(fields.email));
  assert.equal(writes[0][2].expirationTtl,2592000);
  const other = await (await post()).json(); assert.notEqual(body.receipt,other.receipt);
});
test('No public inbox or lookup, no cross-origin submission, no arbitrary columns',async()=>{
  const {post,writes,env} = setup();
  for (const endpoint of [url,url+'/',url+'?key=test',url+'/20261229-0011223344556677']) {
    assert.ok([404,405].includes((await app.fetch(new Request(endpoint),env)).status));
  }
  for(const data of [null,[],{}, {...fields,subject:'a\nb'}, {...fields,email:''}, {...fields,_gotcha:'hi'}, {...fields,key:'external'}, {...fields,message:'x'.repeat(21000)}, {...fields,extra:'secret'}, {...fields,message:' '}]){
    assert.equal((await post(data)).status,400);
  }
  for (const opts of [{headers:{Origin:'https://example.invalid','Content-Type':'application/json'}},{headers:{Origin:host,'Content-Type':'text/plain'}},{body:'{'},{body:'a'.repeat(70000)}])assert.equal((await post(fields,url,opts)).ok,false);
  assert.equal(writes.length,0);
  assert.equal(await (await app.fetch(new Request(host+'/tools/roi'),env)).text(),'static');
});
test('Failure, throttling and storage unavailability never give a receipt',async()=>{
  const {post,env} = setup();
  env.ALVIN_INBOX.put = async ()=>{throw new Error('internal')};
  const failed=await post();assert.equal(failed.status,503);assert.deepEqual(await failed.json(),{saved:false});
  env.INQUIRY_RATE.limit = async ()=>({success:false});assert.equal((await post()).status,429);
});

test('Accept a checked legacy inspection form, reject ambiguous update choices',async()=>{
  const {post,writes}=setup();
  const inspection={...fields,subject:'二手房房检 · 先聊聊'};
  assert.equal((await post({...inspection,每月行情更新:'是'})).status,201);
  assert.match(writes[0][1],/月度更新意向　是/);
  for(const invalid of [{每月行情更新:'否'},{订阅每月更新:'ok'},{每月行情更新:'是',订阅每月更新:'是'}]){
    assert.equal((await post({...inspection,...invalid})).status,400);
  }
  assert.equal(writes.length,1);
});
