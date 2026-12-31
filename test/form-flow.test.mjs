import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import vm from 'node:vm';
import app from '../worker/inquiries.mjs';

const site = new URL('../site/',import.meta.url);
const script = readFileSync(new URL('tool-connect.js',site),'utf8');
const files = readdirSync(site,{recursive:true}).filter(f=>f.endsWith('.html'));
const pages = files.map(f=>[f,readFileSync(new URL(f,site),'utf8')]);
const forms = pages.filter(([,html])=>html.includes('action="https://formspree.io/f/'));
const outgoing = 'test+contact@example.invalid';
const note = '下月搬家，想看 Cary。\nhttps://example.invalid/property/3 🏡';
const home = 'https://alvinguonc.com';
const saved = '20261229-ABCDEF0011223344';

// A small DOM adapter runs the production JS with local doubles for the browser
// and providers. It never contacts a live service or uses customer data.
function client(mode='saved'){
  const elements={}, calls=[], writes=[], mail=[], tasks=[], storage=new Map();
  function element(){
    return {value:'', textContent:'', dataset:{},disabled:false,hidden:false,
      addEventListener(){},setAttribute(){},removeAttribute(){},querySelectorAll(){return[]},
      querySelector(){return null},appendChild(){},insertBefore(){},hasAttribute(){return true},
      contains(){return false},showModal(){this.open=true},focus(){}};
  }
  const doc={body:element(),createElement:element,querySelector:()=>null,
    getElementById:id=>elements[id],addEventListener(){},readyState:'loading'};
  const storageApi={setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k),removeItem:k=>storage.delete(k)};
  const env={
    INQUIRY_RATE:{limit:async()=>({success:mode!=='throttled'})},
    ALVIN_INBOX:{put:async(...args)=>{if(mode.startsWith('outage'))throw Error('storage');writes.push(args)}},
    OWNER_EMAIL:{send:async msg=>{mail.push(msg);return {messageId:'simulated'}}}
  };
  if(mode.startsWith('notice-'))delete env.OWNER_EMAIL;
  const forwarded=[];
  async function request(url,opts){
    calls.push(url);
    if(url.startsWith('https://formspree.io/')){
      assert.ok(mode.startsWith('outage')||mode.startsWith('notice-'));
      forwarded.push(Object.fromEntries(opts.body));
      if(mode==='notice-dropped')throw Error();
      if(mode==='notice-spam')return Response.json({ok:true,spam:true});
      if(mode==='outage-offline')throw Error();
      return Response.json({ok:true,spam:mode==='outage-spam'});
    }
    assert.equal(url,'/api/inquiries');
    if(mode==='offline')throw Error();
    if(mode==='timeout')return new Promise((_,bad)=>opts.signal.addEventListener('abort',()=>bad(Error())));
    if(mode==='bad-id')return Response.json({saved:true,receipt:'bogus'},{status:201});
    if(mode==='html')return new Response('<html>placeholder</html>');
    if(mode==='unconfirmed')return Response.json({saved:false,receipt:saved},{status:201});
    if(mode==='wrong-status')return Response.json({saved:true,receipt:saved});
    const req=new Request(home+url,{...opts,headers:{...opts.headers,Origin:home}});
    return app.fetch(req,env,{waitUntil:task=>tasks.push(task)});
  }
  const context={document:doc,localStorage:storageApi,sessionStorage:storageApi,
    matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){},
    AbortController,Blob,fetch:request,setTimeout:fn=>setTimeout(fn,100),clearTimeout,
    FormData:class extends FormData {
      constructor(form){super();for(const [k,v] of form?.fields||[])this.set(k,v)}
    }
  };
  context.window=context;
  // Expose closures only inside this isolated VM. No test interface on the site.
  vm.runInNewContext(script.replace(/\}\)\(\);\s*$/, `
    window.sandbox={postInquiry,send,dlg,readLatest,summaryText,
      prepare(){readLatest();previewVersion=trayVersion=version();},
      omitted(key){excluded.add(key)},draft:()=>draft};
    })();`),context);
  const {sandbox:s, AlvinToolConnect:api}=context;
  function formFor(html,contact,monthly=false) {
    const source=html.match(/<form id="lead(?:Form|Demo)"[\s\S]*?<\/form>/)[0];
    const fields=[...source.matchAll(/<(?:textarea|input) [^>]*name="([^"]+)"[^>]*>/g)].filter(([tag])=>!tag.includes('type="checkbox"')||monthly).map(([tag,key])=>{
      const id=tag.match(/id="([^"]+)"/)?.[1];
      const value={leadEmail:contact,leadContact:contact,leadReply:contact.includes('@')?contact:'',
        leadPack:'示例 · 试算结果',leadNote:note,leadMessage:note,leadSnapshot:'27519 Cary',leadName:'样例'}[id];
      return [key,value??tag.match(/value="([^"]+)"/)?.[1]??''];
    });
    const form=element(), editable=element();
    form.fields=fields;form.querySelectorAll=()=>[editable];form.editable=editable;
    elements.leadReceipt=element();
    return form;
  }
  function fillCollection(contact) {
    const items=Array.from({length:14},(_,i)=>({key:'demo'+i,title:'测算 '+i,text:'示例预算 '+i+'，想对比不同的方案，先算出每月地税和保险。',ask:'了解每月开销'}));
    storage.set('alvin-tool-collection-v1',JSON.stringify(items));
    s.prepare();
    for (const k of ['alvinMail','alvinPayload','alvinContact','alvinMailNote','alvinMailSend','alvinMailStatus','alvinReceiptCopy'])elements[k]=element();
    elements.alvinPayload.textContent=s.summaryText();elements.alvinContact.value=contact;elements.alvinMailNote.value=note;
    s.dlg.querySelectorAll=()=>[elements.alvinContact,elements.alvinMailNote,elements.alvinMailSend];
    s.dlg.open=true;
  }
  return {calls,storage,writes,tasks,mail,elements,s,api,formFor,fillCollection,forwarded,
    send:()=>s.send({preventDefault(){}})};
}
test('Every page with a consultation or collection links to the same current client script',()=>{
  const versions=pages.map(([,html])=>html.match(/src="\/tool-connect.js\?v=([^"]+)"/)?.[1]).filter(Boolean);
  assert.equal(new Set(versions).size,1);
  assert.ok(versions.length>=18);
  assert.equal(forms.length,12);
});
test('Monthly interest is separate from the inquiry on every opt-in page',async()=>{
  const optional=forms.filter(([,html])=>html.includes('id="leadSub"'));
  assert.equal(optional.length,7);
  for(const [file,html] of optional){
    const box=html.match(/<input id="leadSub"[^>]+>/)[0];
    assert.doesNotMatch(box,/\s(?:checked|required)\b/i,file);
    assert.match(box,/type="checkbox" name="订阅每月更新" value="是"/,file);
    assert.match(html,/<label [^>]*for="leadSub"[^>]*>[^\n]*我想每月了解[^\n]*选填，不会自动订阅/,file);
    for(const monthly of [false,true]){
      const c=client();
      await c.api.submitForm(c.formFor(html,outgoing,monthly));
      await Promise.all(c.tasks);
      assert.equal(c.mail[0].text.includes('月度更新意向　是'),monthly,file);
      assert.equal(c.writes[0][1].includes('月度更新意向　是'),monthly,file);
      for(const mode of ['outage','notice-ok']){
        const relay=client(mode);
        const result=relay.api.submitForm(relay.formFor(html,outgoing,monthly));
        if(mode==='outage')await assert.rejects(result,/备用表单已提交/);
        else await result;
        assert.equal(relay.forwarded[0]['月度更新意向'],monthly?'是':undefined,file);
        assert.equal(relay.forwarded[0]['订阅每月更新'],undefined,file);
      }
    }
  }
});
for (const [file,html] of forms){
  test(file+' | form to Worker, deduplication, fallback and editable retry',async()=>{
    for (const contact of (file.startsWith('zip-')?[outgoing]:[outgoing,'wx_example','919-555-0100'])){
      const c=client();
      const form=c.formFor(html,contact);
      const p=c.api.submitForm(form);
      assert.equal(c.api.submitForm(form),p);
      assert.equal(form.editable.disabled,true);
      const result=await p;await Promise.all(c.tasks);
      assert.equal(result.receipt,c.writes[0][0]);
      assert.ok(c.elements.leadReceipt.textContent.includes(result.receipt));
      assert.equal(form.editable.disabled,false);
      assert.deepEqual(c.calls,['/api/inquiries']);
      assert.equal(c.mail.length,1);
      assert.equal(c.mail[0].replyTo,contact===outgoing?contact:undefined);
      assert.ok(c.mail[0].text.includes(contact)&&c.mail[0].text.includes(note));
      assert.ok(!c.mail[0].text.includes('想先核实的事'));
      assert.doesNotMatch(c.mail[0].text,/订阅每月更新|月度更新意向|每月行情更新/);
    }
    const retry=client('outage'),form=retry.formFor(html,outgoing);
    await assert.rejects(retry.api.submitForm(form),/备用表单已提交/);
    assert.equal(form.editable.disabled,false);
    assert.equal(retry.calls.length,2);assert.equal(retry.elements.leadReceipt.textContent,'');
  });
}
for (const mode of ['saved','throttled','offline','timeout','html','bad-id','unconfirmed','wrong-status','outage','outage-spam','outage-offline']){
  test('14-item collection | '+mode,async()=>{
    const c=client(mode);c.fillCollection('wx_demo');
    const {elements:e}=c;
    const preview=e.alvinPayload.textContent;
    await Promise.all([c.send(),c.send()]);await Promise.all(c.tasks);
    assert.equal(c.calls.length,mode.startsWith('outage')?2:1);
    assert.ok(!JSON.stringify([...c.storage.values()]).includes(note.slice(0,5)));
    assert.ok(!JSON.stringify([...c.storage.values()]).includes('wx_demo'));
    if(mode==='saved'){
      assert.equal(c.mail.length,1);
      assert.ok(c.mail[0].text.includes(preview)&&c.mail[0].text.includes(note));
      assert.ok(c.s.dlg.innerHTML.includes(c.writes[0][0]));
    }else{
      assert.equal(c.writes.length,0);
      assert.equal(c.mail.length,0);
      assert.ok(e.alvinMailStatus.textContent);
      assert.equal(e.alvinMailStatus.textContent.includes('备用表单已提交'),mode==='outage');
      assert.equal(e.alvinMailSend.disabled,false);
      assert.equal(e.alvinMailNote.value,note);
      assert.equal(e.alvinContact.value,'wx_demo');
      assert.equal(e.alvinPayload.textContent,preview);
    }
  });
}
test('No hidden transmission of unselected items, bad contacts or a changed preview',async()=>{
  const c=client();c.fillCollection(outgoing);
  c.s.omitted('demo11');
  c.elements.alvinPayload.textContent=c.s.summaryText();
  await c.send();await Promise.all(c.tasks);
  assert.ok(!c.mail[0].text.includes('测算 11】'));
  assert.equal(c.mail[0].replyTo,outgoing);
  for (const contact of ['malformed@','1234','a','a@b@c.invalid']){
    const bad=client();bad.fillCollection(contact);await bad.send();
    assert.equal(bad.calls.length,0);
  }
  const changed=client();changed.fillCollection(outgoing);changed.elements.alvinPayload.textContent='different';await changed.send();
  assert.equal(changed.calls.length,0);
});
for(const mode of ['notice-ok','notice-spam','notice-dropped']){
  test('Backup notice from the web form | '+mode,async()=>{
    const c=client(mode);
    c.fillCollection(outgoing);
    const full=c.elements.alvinPayload.textContent;
    assert.ok(full.length>450);
    await c.send();await Promise.all(c.tasks);
    assert.equal(c.mail.length,0);
    assert.deepEqual(c.calls,['/api/inquiries','https://formspree.io/f/xaejpjaw']);
    const [receipt,record]=c.writes[0];
    assert.ok(record.includes(full)&&record.includes(note));
    const msg=c.forwarded[0];
    assert.equal(msg.email,outgoing);
    assert.equal(msg['咨询编号'],receipt);
    assert.ok(msg.message.includes('14 项')&&msg.message.includes(note)&&!msg.message.includes('测算 13】'));
    assert.ok(c.s.dlg.innerHTML.includes(receipt));
    assert.equal(c.s.dlg.innerHTML.includes('邮件提醒暂未确认'),mode!=='notice-ok');
  });
}
test('The two-item email fallback preserves both titles without exposing unselected items or detailed financial data',async()=>{
  const c=client('notice-ok');c.fillCollection(outgoing);
  for(let i=2;i<14;i++)c.s.omitted('demo'+i);
  c.elements.alvinPayload.textContent=c.s.summaryText();
  assert.ok(c.elements.alvinPayload.textContent.length<450);
  await c.send();await Promise.all(c.tasks);
  assert.equal(c.forwarded.length,1);
  const msg=c.forwarded[0];
  assert.equal(msg.email,outgoing);
  assert.ok(msg.message.includes('测算 0、测算 1')&&!msg.message.includes('测算 2'));
  assert.ok(!msg.message.includes('示例预算')&&msg.message.includes(note));
  assert.ok(c.writes[0][1].includes('示例预算 1，'));
  assert.equal(msg['咨询编号'],c.writes[0][0]);
});
