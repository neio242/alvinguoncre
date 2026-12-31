/* mail chooser: mailto alone does nothing when no default mail app is set */
(function(){
"use strict";
var TO="alvin.ncre@gmail.com";
function enc(s){return encodeURIComponent(s)}
function close(box){box.remove();document.removeEventListener("keydown",onKey)}
function onKey(e){if(e.key==="Escape"){var b=document.getElementById("alvinMailBox");if(b)close(b)}}
function open(anchor){
 if(document.getElementById("alvinMailBox"))return;
 var booking=anchor.hasAttribute("data-appointment");
 var SU=booking?(new URL(anchor.href).searchParams.get("subject")||"约时间"):"咨询北卡买房";
 var BODY=booking?"Alvin 你好，我想约个时间聊聊。\n我方便的时间和时区是：\n想咨询的问题是：":"Alvin 你好，我想咨询：\n\n";
 var box=document.createElement("div");box.id="alvinMailBox";
 box.setAttribute("role","dialog");box.setAttribute("aria-label","选择发邮件方式");
 box.style.cssText="position:fixed;inset:0;z-index:9999;background:rgba(10,25,20,.55);display:flex;align-items:center;justify-content:center;padding:20px";
 var card=document.createElement("div");
 card.style.cssText="background:#FBF7EC;color:#14342A;border:1px solid #C9A86A;border-radius:10px;max-width:380px;width:100%;padding:22px 22px 16px;font:16px/1.6 sans-serif;box-shadow:0 18px 50px rgba(0,0,0,.35)";
 var opts=[
  ["用我的邮件应用写信","mailto:"+TO+"?subject="+enc(SU)+"&body="+enc(BODY),false],
  ["用 Gmail 网页写信","https://mail.google.com/mail/?view=cm&fs=1&to="+TO+"&su="+enc(SU)+"&body="+enc(BODY),true],
  ["用 Outlook 网页写信","https://outlook.live.com/mail/0/deeplink/compose?to="+TO+"&subject="+enc(SU)+"&body="+enc(BODY),true],
  ["用 Yahoo 网页写信","https://compose.mail.yahoo.com/?to="+TO+"&subject="+enc(SU)+"&body="+enc(BODY),true]
 ];
 var html='<div style="font-weight:700;font-size:18px;margin-bottom:4px">发邮件给 Alvin</div><div style="font-size:14px;color:#5A6B60;margin-bottom:14px">'+TO+'，选你平时用的邮箱：</div>';
 opts.forEach(function(o){html+='<a href="'+o[1]+'"'+(o[2]?' target="_blank" rel="noopener"':'')+' style="display:block;padding:11px 14px;margin:8px 0;border:1px solid #B9C4B4;border-radius:7px;color:#14342A;text-decoration:none;font-weight:600;background:#fff">'+o[0]+'</a>'});
 html+='<button type="button" id="alvinMailCopy" style="display:block;width:100%;padding:11px 14px;margin:8px 0;border:1px solid #B9C4B4;border-radius:7px;color:#14342A;font-weight:600;background:#fff;cursor:pointer;font-size:16px;text-align:left">复制邮箱地址</button>';
 html+='<button type="button" id="alvinMailClose" style="display:block;width:100%;padding:8px;margin-top:6px;border:0;background:none;color:#5A6B60;cursor:pointer;font-size:15px">取消</button>';
 card.innerHTML=html;box.appendChild(card);document.body.appendChild(box);
 document.addEventListener("keydown",onKey);
 box.addEventListener("click",function(e){if(e.target===box)close(box)});
 card.querySelector("#alvinMailClose").addEventListener("click",function(){close(box)});
 card.querySelector("#alvinMailCopy").addEventListener("click",function(){
   var b=this;
   function done(){b.textContent="已复制 "+TO}
   if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(TO).then(done,function(){fallback()});
   else fallback();
   function fallback(){var t=document.createElement("textarea");t.value=TO;document.body.appendChild(t);t.select();try{document.execCommand("copy")}catch(e){}t.remove();done()}
 });
 card.querySelectorAll("a").forEach(function(a){a.addEventListener("click",function(){setTimeout(function(){close(box)},300)})});
}
document.addEventListener("click",function(e){
 var a=e.target.closest&&e.target.closest('a[href^="mailto:"]');
 if(!a)return;
 if(a.closest("#alvinMailBox"))return;
 e.preventDefault();open(a);
});
})();
(function(){
"use strict";
const panel=document.querySelector(".alvin-bridge");
const inquiry=document.body.dataset.alvinInquiry;
if(!panel&&!inquiry&&!document.body.hasAttribute("data-alvin-home"))return;
const tool=panel?.dataset.alvinTool||"home";
const names={menu:"点菜式选镇",zip:"邮编行情图",cost:"每月养房账",rent:"先租还是买",landing:"落地90天",cash:"落地现金自测",radar:"六镇五维对比",life:"六问安家剧本",roi:"投资回报率",four:"以买代租四年对照"};
const urls={menu:"/menu",zip:"/zip-market-map",cost:"/moving-cost-600k",rent:"/rent-first-or-buy",landing:"/landing-90",cash:"/tools/relocation-check",radar:"/town-radar",life:"/life",roi:"/tools/roi",four:"/tools/rent-vs-buy"};
const ZIPS={"Cary":["27513","27511","27519","27518"],"Apex":["27502","27523"],"Morrisville":["27560"],"Raleigh":["27617"],"Durham":["27713","27703"],"Chapel Hill":["27514","27516"]};
Object.assign(names,{gap:"估价缺口",overlap:"两套房重叠开支",tax:"地税重估",deadline:"尽调截止时间"});
Object.assign(urls,{gap:"/appraisal-gap",overlap:"/buy-before-sell",tax:"/tax-reassessment",deadline:"/remote-buy"});
const BOOK='<svg viewBox="0 0 24 24" aria-hidden="true" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5h12v17l-6-4-6 4z"/></svg>',key="alvin-tool-collection-v1";
const $=id=>document.getElementById(id),txt=id=>$(id)?.innerText?.trim()||"",val=id=>$(id)?.value||"",norm=s=>String(s||"").trim(),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),money=n=>Number(n).toLocaleString("en-US",{style:"currency",currency:"USD",minimumFractionDigits:0,maximumFractionDigits:0});
let store=null, mode="本机浏览器", entries=[], draft={contact:"",note:""}, sending=false;
if(!inquiry)try{localStorage.setItem(key+"-check","1");localStorage.removeItem(key+"-check");store=localStorage}catch{try{sessionStorage.setItem(key+"-check","1");sessionStorage.removeItem(key+"-check");store=sessionStorage;mode="本次浏览"}catch{mode="本页暂存"}}
const tray=document.createElement("button");tray.type="button";tray.className="alvin-tray";tray.id="alvinTray";tray.setAttribute("aria-label","查看我的收藏");if(!inquiry)document.body.appendChild(tray);
const dlg=document.createElement("dialog");dlg.className="alvin-dialog";dlg.id="alvinDialog";dlg.setAttribute("aria-label","我的收藏");document.body.appendChild(dlg);
let savedMenu;
function addSavedMenu(){
  const list=document.querySelector(".article-menu>div,#mobilePanel");
  if(!panel||!list||savedMenu)return;
  savedMenu=document.createElement("button");
  savedMenu.type="button";savedMenu.className="alvin-saved-menu";
  savedMenu.onclick=()=>{
    const menu=savedMenu.closest("details");
    if(menu)menu.open=false;
    else if($("menuBtn")?.getAttribute("aria-expanded")==="true")$("menuBtn").click();
    showTray();
  };
  list.appendChild(savedMenu);
  renderCount();
}
if(document.readyState==="loading"||document.readyState==="interactive")document.addEventListener("DOMContentLoaded",addSavedMenu,{once:true});
else addSavedMenu();
function renderCount(){
  if(savedMenu){
    savedMenu.hidden=!entries.length;
    savedMenu.textContent="我的收藏 · "+entries.length;
  }
  tray.hidden=tool==="home"&&!entries.length;tray.setAttribute("aria-label","查看我的收藏，"+entries.length+" 项");tray.innerHTML=BOOK+'<span>我的收藏 · '+entries.length+'</span>'}
function readLatest(){if(store)try{const a=JSON.parse(store.getItem(key)||"[]");if(Array.isArray(a))entries=a.filter(e=>e&&typeof e.key==="string"&&typeof e.text==="string").slice(0,40)}catch{}renderCount()}
function persist(){if(store)try{store.setItem(key,JSON.stringify(entries))}catch{store=null;mode="本页暂存"}renderCount()}
readLatest();
function open(title,body){dlg.setAttribute("aria-label",title);dlg.innerHTML='<div class="alvin-dhead"><h2>'+esc(title)+'</h2><button type="button" data-ac="close">关闭</button></div><div class="alvin-dbody">'+body+'</div>';dlg.scrollTop=0;if(!dlg.open){if(typeof dlg.showModal==="function")dlg.showModal();else dlg.setAttribute("open","")}}
const ready=()=>{const b=$("leadSend");return !b||!b.disabled};
function packLines(){return norm(val("leadPack")).split(/\n+/).filter(s=>s&&!/^来源页：/.test(s))}
function validPack(){let a=packLines();return ready()&&a.length&&!/还没生成|还没填齐|数字还没填|先出结果|待确认，暂未测算|请先补齐|先答完/.test(a.join(" "))}
const book=panel?.querySelector(".alvin-book"),status=panel?.querySelector(".alvin-book-status");
const compact=window.matchMedia("(max-width: 1024px)");
function placeTray(){
  if(inquiry)return;
  if(!compact.matches){document.body.insertBefore(tray,dlg);return}
  const slot=book||document.querySelector("#tools .section-head");
  if(slot)slot.after(tray);
}
placeTray();
if(compact.addEventListener)compact.addEventListener("change",placeTray);
else if(compact.addListener)compact.addListener(placeTray);

const townForZip=z=>Object.keys(ZIPS).find(k=>ZIPS[k].includes(z))||"";
const option=id=>norm($(id)?.selectedOptions?.[0]?.textContent);
const inputMoney=id=>money(+val(id));
let touched=false;
const allLines=()=>packLines().join("。").replace(/。+/g,"。").replace(/。；/g,"。");
function snapshot(){
  const t=tool, x={key:t,title:names[t],url:urls[t],scope:"",savedAt:new Date().toISOString().slice(0,10)};
  let text="",ask="",scope="",brief="";
  switch(t){
    case "menu": {
      const m=window.AlvinMenuSnapshot?.();
      if(!m)return null;
      return {...x,...m,ask:"这个预算在关注的镇能买到什么"};
    }
    case "zip":{
      const z=val("zipSelect");
      if(!z||!txt("inv"))return null;
      return {...x,key:"zip-"+z,title:option("zipSelect"),town:townForZip(z),
        text:"库存 "+txt("inv")+"，平均挂牌 "+txt("dom")+"，成交价与最终挂牌价之比 "+txt("ratio")+"。"+txt("prices").replace(/\s*\n+/g," · "),
        brief:txt("statsNote")+" 库存 "+txt("inv")+"，平均挂牌 "+txt("dom")+"，成交与挂牌比 "+txt("ratio"),
        ask:"核对关注邮编的近期成交和在售情况",scope:"Doorify MLS 住宅汇总 · "+txt("statsNote")+"。邮编不等于市界或税区。"};
    }
    case "cost":
      if($("copySum")?.disabled||!txt("totalN")||txt("totalN")==="—")return null;
      x.title=(option("taxArea")||"Cary · Wake")+" 月账";
      text="房价 "+(val("homePrice")?inputMoney("homePrice"):"$600,000")+"，应税估值假设 "+(val("taxValue")?inputMoney("taxValue"):"$600,000")+"。月持有 "+txt("totalN")+"，地税 "+(txt("lgTax")||"$452.30")+"，保险 "+txt("lgIns")+"，HOA "+txt("lgHoa")+"，维护 "+txt("lgMnt")+"。不含房贷本息与水电。";
      scope="税区按地址复核，未含学区等附加税费。保险与维护是估算。";
      ask="核实这套房的税区、保险和 HOA";break;
    case "radar":{
      const preset=document.querySelector(".presetrow .on");
      const a=[...document.querySelectorAll("#rank .r")].slice(0,3).map(e=>norm(e.querySelector(".nm")?.textContent)+" "+norm(e.querySelector(".sc")?.textContent));
      if(!a.length||!preset)return null;
      x.key="radar-"+preset.dataset.p;x.title="六镇五维 · "+norm(preset.textContent);
      text="前三参考 "+a.join("、")+"。"+txt("rankNote");
      brief="前三参考 "+a.join("、")+"。"+txt("rankNote").split("。")[0];
      scope="按所选权重比较，单套房情况需核实。";ask="对照这几项偏好，看看哪些条件需要取舍";break;
    }
    case "life":{
      const choices=window.AlvinLifePreferences?.();if(!choices?.length)return null;
      return {...x,title:"生活偏好记录",text:choices.join("；"),scope:"仅保留客户选择的通勤、房屋维护及日常便利偏好，不作为区域推荐；具体位置和需求待核实。"};
    }
    case "landing":{
      const p=window.AlvinLandingSnapshot?.();if(!p)return null;
      const lines=p.split(/\n/).filter(s=>s&&!s.startsWith("来源页"));
      text=lines.join("。");brief=lines.slice(0,2).join("。").replace("轨道：","").replaceAll(" [","[");
      scope="时间按所填日期倒排，合同和官方时限另核实。";ask="按搬家时间核对最近的待办";break;
    }
    case "cash":{
      if(!validPack()||!txt("oTotal")||txt("oTotal")==="—")return null;
      const concerns={appr:"估价低时要另备多少现金",tax:"地税重估对月账的影响",wire:"首付资金和汇款材料",hoa:"HOA 出租限制",sign:"人在海外怎么签字",ddf:"尽调期限和退出成本"};
      ask=concerns[val("q10")]||"核对落地资金和付款时间";
      const facts=[val("q1")!=="unsure"?option("q1"):"",val("q2")!=="0"?option("q2")+"落地":"",option("q3"),option("q7"),cashDown()===100?"全款":option("q5"),val("q8")==="yes"?"旧房未售":val("q8")==="no"?"没有待售旧房":"",val("q9")==="yes"?"担心验房维修":"",val("q10")!=="unsure"?"最担心"+option("q10"):""].filter(Boolean).join(" · ");
      const lines=packLines().filter(s=>!s.startsWith("关键选择"));
      if(val("q10")!=="unsure")x.focus=true;
      text=facts+"。\n"+lines.join("\n");
      brief=facts+"。"+lines.map(s=>s.replace(/，其中房款外开支.*/,"").replace(/（不含搬家与另付杂费）/,"").replace(/。$/,"")).join("。");
      scope="签约款已计入正常成交合计。租房、买房、额外压力情景分别核对。";
      break;
    }
    case "rent":
      if(!validPack())return null;
      text=allLines().replace("六个选择：。","");
      brief=text.includes("纯投资")?text:text.replace("六个选择：","").replace("关键输入：","").replace("结论：","");scope="房价和租金为试算假设，未计首付机会成本。";
      ask=text.includes("纯投资")?"核实租金、费用和出租限制":"按实际居住年数复核租买差额";break;
    case "roi":
      if(!validPack())return null;
      text=allLines();scope="税前试算，实际租金、开支和转售价待核。";
      brief=text.replace(/。年税率 .*?。房价不涨时/,"。房价不涨时");
      ask=txt("exitGap")?"核实出售时是否还要补钱还贷":"核实租金、HOA 和每月现金流";break;
    case "four":
      if(!validPack())return null;
      text=allLines();scope="在校租买同年限，毕业后继续持有另算。";
      brief=text.replace(/，年税率 .*?，买入费/,"，买入费").replace(/扣空置后共收租 .*?，比毕业就卖/,"比毕业就卖").replace(/在校 (\d+) 年，租与买各算 \d+ 年。租金 .*?，毕业就卖净成本 .*?，/,"在校 $1 年，毕业卖房，");
      ask=+val("extraYears")?"比较毕业就卖和沿用原贷款出租":"核对在校期间租房和买房的开销";break;
    case "gap":
      if($("copyCalc").disabled)return null;
      text="成交价 "+inputMoney("price")+"，假设估价 "+inputMoney("appr")+"，首付 "+val("down")+"%，另需 "+txt("oGap")+"。";
      scope="贷款成数不变的情景，按贷款方书面结果核实。";ask="估价低时要另备多少现金";break;
    case "overlap":
      if($("copyCalc").disabled)return null;
      text="旧房每月 "+inputMoney("old")+"，新房 "+inputMoney("new")+"，重叠 "+val("mon")+" 个月合计 "+txt("oTot")+"，其中旧房多支出 "+txt("oExtra")+"。";
      if(+val("rent"))text+="若每月抵消 "+inputMoney("rent")+"，净压力 "+money(Math.max(0,(+val("old")+ +val("new")- +val("rent"))*+val("mon")))+"。";
      scope="旧房支出已计入重叠期合计。";ask="旧房未售期间要留多少现金";break;
    case "tax":
      if($("copyCalc").disabled)return null;
      text="估值 "+inputMoney("ov")+" → "+inputMoney("nv")+"，税率固定 "+val("rt")+"%，税额变化 "+txt("oDiff")+"。";
      scope="未计税率变化及附加税费。";ask="地税重估对月账的影响";break;
    case "deadline":
      text=window.AlvinDeadlineSnapshot?.();if(!text)return null;
      scope="只换算时区，实际截止时间及送达要求按合同核实。";ask="核对尽调截止日和两地时间";break;
    default:return null;
  }
  if(["rent","roi","four","gap","overlap","tax","deadline","cost"].includes(t)&&!touched)x.title+="（示例）";
  return {...x,text,scope,ask,brief:brief||text};
}
function current(){try{const x=snapshot();return x&&norm(x.text)?x:null}catch{return null}}
const groupOf=e=>e.group||e.key;
const same=(a,b)=>a&&b&&a.title===b.title&&a.text===b.text&&a.scope===b.scope;
const variants=x=>x?entries.filter(e=>groupOf(e)===x.key):[];
const closeDialog=()=>{if(typeof dlg.close==="function")dlg.close();else dlg.removeAttribute("open")};
function paint(){
  if(!book)return;
  const x=current(), list=variants(x), saved=list.some(e=>same(e,x));
  const changed=x&&list.length&&!saved;
  book.disabled=!x||saved;
  const label=saved?"已收藏":changed?"更新或另存":"收藏此结论";
  if(book.dataset.label!==label){book.dataset.label=label;book.innerHTML=BOOK+label}
  status.textContent=changed?"这次结果有变化，收藏里仍是原方案。":saved?mode+"保存":!x&&entries.some(e=>groupOf(e)===tool)?"输入未完成，收藏里仍是原方案。":"";
}
function finishSave(x,replace){
  readLatest();
  if(!same(x,current())){closeDialog();paint();return}
  if(variants(x).some(e=>same(e,x))){closeDialog();paint();return}
  const i=replace?entries.findIndex(e=>e.key===replace.key&&same(e,replace)):-1;
  if(replace&&i<0){showTray("收藏已变，请重新选择。");return}
  if(i<0&&entries.length>=40){showTray("已满 40 条，请先移除一项。");return}
  const item={...x,group:x.key,key:i>=0?replace.key:entries.some(e=>e.key===x.key)?x.key+"-"+Date.now():x.key};
  if(i>=0)entries[i]=item;else entries.push(item);
  excluded.delete(item.key);
  persist();closeDialog();paint();
}
function save(){
  readLatest();const x=current();if(!x){paint();return}
  const list=variants(x);
  if(!list.length||list.some(e=>same(e,x)))return finishSave(x);
  open("要保留两份吗？",'<p><b>这次</b>　'+esc(x.brief||x.text)+'</p><button class="alvin-primary" type="button" id="alvinFork">另存一份，保留原方案</button>'+
    list.map((e,i)=>'<div class="alvin-entry"><div><b>'+esc(e.title)+'</b><p>'+esc(e.brief||e.text)+'</p></div><button type="button" data-replace="'+i+'">更新这份</button></div>').join(""));
  $("alvinFork").onclick=()=>finishSave(x);
  dlg.querySelectorAll("[data-replace]").forEach(b=>b.onclick=()=>finishSave(x,list[+b.dataset.replace]));
}
if(book)book.onclick=save;
let excluded=new Set(),previewVersion="",trayVersion="",priority="";
const selected=()=>entries.filter(e=>!excluded.has(e.key));
const version=()=>JSON.stringify(entries);
const interests=()=>[...new Set(selected().sort((a,b)=>Number(!!b.focus)-Number(!!a.focus)).map(e=>e.ask).filter(Boolean))];
function summaryText(){
  const list=selected(), questions=interests();
  const focus=questions.includes(priority)?priority:questions[0]||"核对所选记录和下一步安排";
  const out=["想先核实的事\n"+focus+"。"];
  const budgets=new Set(list.filter(e=>e.budget&&!e.example).map(e=>e.budget));
  if(budgets.size>1)out.push("各镇试算的预算不同，请分开看。");
  list.sort((a,b)=>Number(b.ask===focus)-Number(a.ask===focus));
  const versions=new Map();
  for(const e of list)versions.set(e.title,(versions.get(e.title)||0)+1);
  const ordinal=new Map();
  for(const e of list){
    const legacy=e.budget&&!e.text.includes("预算 $")?"试算 "+money(e.budget)+"。":"";
    ordinal.set(e.title,(ordinal.get(e.title)||0)+1);
    const label=versions.get(e.title)>1?" · 方案 "+ordinal.get(e.title):"";
    out.push("【"+e.title+label+"】"+legacy+(e.brief||e.text));
  }
  out.push("仅供核对，非报价或预测。各方案请分开看。");
  return out.join("\n\n");
}
function remember(){
  if($("alvinMail"))draft={contact:val("alvinContact"),note:val("alvinMailNote")};
}
function showTray(notice=""){
  readLatest();trayVersion=version();
  const x=current(),changed=touched&&(x?variants(x).length&&!variants(x).some(e=>same(e,x)):entries.some(e=>groupOf(e)===tool));
  const content=entries.length?
    (changed&&x?'<p class="alvin-alert">本页刚改过，下面仍是已存方案。要发新结果，请先更新或另存。</p><button class="alvin-small" type="button" data-ac="save">更新或另存本页结果</button>':changed?'<p class="alvin-alert">本页有未完成的输入。下方只列出之前保存的方案。</p>':'')+
    '<p>勾选这次想聊的内容。取消勾选不会删掉收藏。</p>'+
    entries.map((e,i)=>'<div class="alvin-entry"><div><label><input type="checkbox" data-include="'+i+'" '+(excluded.has(e.key)?'':'checked')+'> '+esc(e.title)+'</label><p>'+esc(e.text)+'</p><small>'+esc(e.scope)+'</small></div><button type="button" data-ac="remove" data-key="'+esc(e.key)+'">移除</button></div>').join("")+
    '<button class="alvin-primary" id="alvinContinue" type="button" data-ac="form"></button><button class="alvin-small" type="button" data-ac="clear">清空收藏</button>':
    '<p>看到有用的结果就可以收藏。无需登录，只存一项也能发。</p>';
  open("我的收藏 · "+entries.length,(notice?'<p role="status" class="alvin-alert">'+esc(notice)+'</p>':'')+content+'<p class="alvin-note">'+esc(mode)+'保存，默认不上传。清除浏览器数据可能丢失。</p>');
  function count(){
    const b=$("alvinContinue");if(!b)return;
    b.textContent=changed?"只预览已保存的 "+selected().length+" 项":"预览要发给 Alvin 的 "+selected().length+" 项";
    b.disabled=!selected().length;
  }
  count();
  dlg.querySelectorAll("[data-include]").forEach(b=>b.onchange=()=>{
    const k=entries[+b.dataset.include]?.key;
    if(b.checked)excluded.delete(k);else excluded.add(k);
    count();
  });
}
const mailbox="alvin.ncre@gmail.com",collectionSubject="三角区房产咨询 · 工具收藏";
const cleanLines=s=>s.replace(/\r\n?/g,"\n").trim();
const withNote=(summary,note)=>[cleanLines(summary),note.trim()&&"补充说明\n"+cleanLines(note)].filter(Boolean).join("\n\n");
function mailLink(subject,body=""){
  // Fixed recipient and subject. Only these local drafts use mailto, never a web URL.
  const encode=s=>encodeURIComponent(typeof s.toWellFormed==="function"?s.toWellFormed():s.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g,c=>c.length===2?c:"�"));
  return "mailto:"+mailbox+"?subject="+encode(subject)+(body?"&body="+encode(body.replace(/\r\n?|\n/g,"\r\n")):"");
}
// Keep large drafts out of URI handlers that might silently cut off the end.
const draftLimit=1900;
function compose(subject,body,back,status){
  const href=mailLink(subject,body);
  if(href.length>draftLimit){copyDialog(body,back,subject);return}
  status.textContent="请在邮件里核对后点「发送」。若没打开，可在上方直接提交。";
  try{window.location.assign(href)}catch{copyDialog(body,back,subject)}
}
function checkPreview(){
  readLatest();
  if(version()===previewVersion&&selected().length&&$("alvinPayload")?.textContent===summaryText().replace(/\r\n?/g,"\n"))return true;
  remember();
  if(!entries.length){draft={contact:"",note:""};excluded.clear();priority=""}
  showTray("收藏已变，请重新核对后再发。");
  return false;
}
function collectionBody(){return withNote($("alvinPayload").textContent,val("alvinMailNote"))}
function showForm(){
  readLatest();
  if(version()!==trayVersion||!selected().length){showTray("收藏已变，请重新核对。");return}
  previewVersion=version();
  const questions=interests();
  if(!questions.includes(priority))priority=questions[0]||"";
  const choose=questions.length>1?'<label for="alvinFocus">想让我先看哪件事？</label><select id="alvinFocus">'+questions.map((q,i)=>'<option value="'+i+'" '+(q===priority?'selected':'')+'>'+esc(q)+'</option>').join("")+'</select>':"";
  const localNote=norm(val("leadNote")||val("leadMessage"));
  const importNote=localNote&&selected().some(x=>x.url===urls[tool])?'<button class="alvin-small" type="button" id="alvinImport">带上本页的补充说明</button>':"";
  open("发给 Alvin · "+selected().length+" 项",choose+
    '<div class="alvin-summary" id="alvinPayload" tabindex="0" aria-label="本次要发的内容">'+esc(summaryText())+'</div>'+
    '<button type="button" class="alvin-small" id="alvinExpand" aria-controls="alvinPayload" aria-expanded="false" hidden>展开全部小结</button>'+
    '<form id="alvinMail" method="post">'+
    '<label for="alvinContact">怎么联系你？</label><input type="text" required maxlength="254" id="alvinContact" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="邮箱、微信号或电话，留一个就行">'+
    '<label for="alvinMailNote">补充说明（选填）</label><textarea id="alvinMailNote" maxlength="1000" rows="2" placeholder="可以贴房源链接，或说说你的顾虑。"></textarea>'+importNote+
    '<p class="alvin-note alvin-consent">咨询保存 30 天。邮件通知可能经 Formspree 转交。<a href="/terms#inquiry" target="_blank" rel="noopener">隐私说明</a></p>'+
    '<button type="submit" class="alvin-primary" id="alvinMailSend">发给 Alvin</button>'+
    '<p id="alvinMailStatus" role="status" class="alvin-note"></p></form>'+
    '<div class="alvin-actions"><button class="alvin-small" type="button" data-ac="tray">返回修改</button><button class="alvin-small" type="button" data-ac="copy-summary">复制发微信</button>'+
    '<button type="button" class="alvin-small" id="alvinDirect" data-ac="direct">自己发邮件</button></div>'+
    '<p class="alvin-note alvin-address" id="alvinDirectStatus" role="status"></p>');
  const preview=$("alvinPayload"),expand=$("alvinExpand");
  function measurePreview(){
    if(!dlg.contains(preview))return;
    expand.hidden=!preview.classList.contains("is-full")&&preview.scrollHeight<=preview.clientHeight+1;
  }
  expand.onclick=()=>{
    const full=preview.classList.toggle("is-full");
    expand.setAttribute("aria-expanded",String(full));
    expand.textContent=full?"收起小结":"展开全部小结";
    preview.scrollTop=0;
    preview.scrollIntoView({block:"start"});
  };
  requestAnimationFrame(measurePreview);
  $("alvinMailNote").value=draft.note;
  $("alvinContact").value=draft.contact;
  const updateDraft=()=>{
    const long=mailLink(collectionSubject,collectionBody()).length>draftLimit;
    $("alvinDirect").textContent=long?"复制后发邮件":"自己发邮件";
    $("alvinDirectStatus").textContent="";
  };
  $("alvinContact").oninput=()=>{
    $("alvinContact").removeAttribute("aria-invalid");
    $("alvinMailStatus").textContent="";
    updateDraft();
  };
  $("alvinMailNote").oninput=()=>{$("alvinMailStatus").textContent="";updateDraft()};
  if($("alvinFocus"))$("alvinFocus").onchange=()=>{priority=questions[+val("alvinFocus")];$("alvinPayload").textContent=summaryText();preview.scrollTop=0;measurePreview();updateDraft()};
  if($("alvinImport"))$("alvinImport").onclick=()=>{
    const el=$("alvinMailNote"),s=[el.value,localNote].filter(Boolean).join("\n");
    if(s.length>1000){$("alvinDirectStatus").textContent="合计超过 1000 字，请先精简。";return}
    el.value=s;$("alvinImport").hidden=true;updateDraft();
  };
  updateDraft();
}
function changedElsewhere(){
  remember();readLatest();paint();
  if(!entries.length){draft={contact:"",note:""};priority="";excluded.clear()}
  if(dlg.open&&!sending&&($("alvinMail")||$("alvinContinue")||$("alvinFork")||dlg.querySelector('[data-ac="form"]'))&&trayVersion!==version())showTray("收藏刚刚变了，请重新核对内容。");
}
if(!inquiry)window.addEventListener("storage",e=>{if(e.key===key||e.key===null)changedElsewhere()});
if(!inquiry)window.addEventListener("pageshow",changedElsewhere);
// The site stores first and takes responsibility for the notification. Only a
// confirmed storage outage falls back to sending the full form from this tab.
const isEmail=s=>/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(s);
const validContact=s=>s.length>=2&&s.length<=254&&(!s.includes("@")||isEmail(s))&&
  (!/^[+\s().0-9-]+$/.test(s)||s.replace(/\D/g,"").length>=7);
const checkContact="请留一个能联系到你的邮箱、微信号或电话。";
const uncertain="暂时没拿到咨询编号。内容还在，可稍后重试或微信联系 neio24。";
async function timedRequest(url,options,ms){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),ms);
  try{
    const r=await fetch(url,{...options,credentials:"omit",cache:"no-store",redirect:"error",
      referrerPolicy:"strict-origin-when-cross-origin",signal:controller.signal});
    if(r.redirected)throw Error();
    const body=await r.json().catch(()=>null);
    return {status:r.status,body};
  }finally{clearTimeout(timer)}
}
function backupNotice(data,receipt){
  const copy=new FormData();
  for(const [k,v] of data)if(v||k==="_gotcha")copy.set(k,v);
  copy.set("咨询编号",receipt);
  if(data.get("subject")===collectionSubject){
    const summary=data.get("message")||"",note=data.get("补充说明");
    const parts=summary.split("\n\n"),items=parts.filter(s=>s.startsWith("【"));
    const names=items.length<=3?items.map(s=>s.slice(1,s.indexOf("】"))).join("、"):"";
    const details=[parts[0],names&&"收藏："+names,
      "完整收藏（"+items.length+" 项）已保存在网站。请在 Cloudflare 的 ALVIN_INBOX 按咨询编号查看，保留 30 天。"].filter(Boolean).join("\n");
    copy.set("subject","网站咨询 · 工具收藏");
    copy.set("message",[note,details].filter(Boolean).join("\n\n"));
    copy.delete("补充说明");
  }
  return copy;
}
async function backupForm(data,notice=false){
  if(data.get("订阅每月更新")==="是"){
    data.set("月度更新意向","是");
    data.delete("订阅每月更新");
  }
  try{
    const {status,body}=await timedRequest("https://formspree.io/f/xaejpjaw",{
      method:"POST",body:data,headers:{Accept:"application/json"},keepalive:notice
    },notice?6000:12000);
    return status>=200&&status<300&&body?.ok===true&&!body.error&&!body.errors?.length&&body.spam!==true;
  }catch{return false}
}
async function postInquiry(data){
  if(norm(data.get("_gotcha")))throw Error("请检查自动填入的内容，或微信联系 neio24。");
  const body=JSON.stringify(Object.fromEntries(data));
  if(new Blob([body]).size>65536)throw Error("内容较长，请减少勾选的方案或精简备注再试。");
  const result=await timedRequest("/api/inquiries",{
    method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json","X-Inquiry-Notify":"server-v2"},
    body,keepalive:true
  },12000).catch(()=>null);
  const receipt=result?.body?.receipt;
  if(result?.status===201&&result.body?.saved===true&&typeof receipt==="string"&&/^\d{8}-[A-F0-9]{16}$/.test(receipt)){
    let extra="";
    if(result.body.relay===true){
      // A refused or filtered email never invalidates a saved inquiry.
      let accepted=false;
      try{accepted=await backupForm(backupNotice(data,receipt),true)}catch{}
      if(!accepted)extra=" 邮件提醒暂未确认。";
    }
    return {ok:true,status:201,receipt,confirmation:"网站已保存你的咨询。编号 "+receipt+"。"+extra};
  }
  if(result?.status===429)throw Error("提交次数较多，请等一分钟再试。内容还在。");
  if(result?.status===400||result?.status===413)throw Error("请检查联系方式和内容长度。原文还在，可修改后重试。");
  // A timeout could mean the server already saved and notified. Never silently
  // send a second copy on an ambiguous result, a validation error or rate limit.
  if(result?.status===503&&result.body?.saved===false&&await backupForm(data)){
    throw Error("备用表单已提交，没拿到网站编号，邮件送达还不能确认。内容已保留，急事请微信联系 neio24。");
  }
  throw Error(uncertain);
}
const activeForms=new WeakMap();
function submitForm(form){
  if(activeForms.has(form))return activeForms.get(form);
  const data=new FormData(form);
  if(data.has("_subject")){data.set("subject",data.get("_subject"));data.delete("_subject")}
  const reply=norm(data.get("email")||data.get("_replyto")||data.get("联系方式"));
  data.delete("_replyto");
  if(!validContact(reply)){
    ($("leadContact")||$("leadEmail"))?.focus();
    return Promise.reject(Error(checkContact));
  }
  if(data.has("联系方式"))data.set("联系方式",reply);
  if(isEmail(reply))data.set("email",reply);
  else if(!data.get("email"))data.delete("email");
  // Keep the fields on screen and unchanged until this exact submission settles.
  const editable=[...form.querySelectorAll("input:not(:disabled),textarea:not(:disabled),select:not(:disabled)")];
  editable.forEach(x=>x.disabled=true);
  form.setAttribute("aria-busy","true");
  const promise=postInquiry(data).then(result=>{
    if($("leadReceipt"))$("leadReceipt").textContent=result.confirmation;
    return result;
  }).finally(()=>{
    editable.forEach(x=>x.disabled=false);
    form.removeAttribute("aria-busy");
    activeForms.delete(form);
  });
  activeForms.set(form,promise);
  return promise;
}
async function send(e){
  e.preventDefault();if(sending||!checkPreview())return;
  const field=$("alvinContact"),btn=$("alvinMailSend"),message=$("alvinMailStatus");
  const contact=field.value.trim();
  if(!validContact(contact)){
    field.setAttribute("aria-invalid","true");
    message.textContent=checkContact;field.focus();return;
  }
  const text=collectionBody(),data=new FormData();
  data.set("subject",collectionSubject);
  if(isEmail(contact))data.set("email",contact);
  else data.set("联系方式",contact);
  data.set("message",$("alvinPayload").textContent);
  if(val("alvinMailNote").trim())data.set("补充说明",val("alvinMailNote").trim());
  remember();sending=true;
  const controls=[...dlg.querySelectorAll("input,textarea,select,button")].filter(x=>!x.disabled);
  controls.forEach(x=>x.disabled=true);
  btn.textContent="提交中…";message.textContent="";
  try{
    const result=await postInquiry(data);
    draft={contact:"",note:""};priority="";
    open("网站已保存",'<p class="alvin-confirmation">'+esc(result.confirmation)+'</p><p>收藏仍在本机。急事可微信联系 neio24，或短信 919-904-3912。</p><button type="button" class="alvin-small" id="alvinReceiptCopy">复制刚提交的全文</button><button type="button" class="alvin-primary" data-ac="close">关闭</button>');
    $("alvinReceiptCopy").onclick=()=>copyDialog(text,false);
  }catch(err){
    message.textContent=err.message||uncertain;
    btn.textContent="重新提交";
  }finally{
    sending=false;
    controls.forEach(x=>x.disabled=false);
    if($("alvinMail"))changedElsewhere();
  }
}

function copyDialog(text,back,subject=""){
  const heading=subject?"复制后粘贴到邮件":back?"复制咨询全文":"复制这份结论";
  open(heading,(subject||back?'<p class="alvin-address">邮箱 <a href="mailto:'+mailbox+'">'+mailbox+'</a>　微信 neio24</p>':'')+
    (subject?'<p>可复制下方全文粘贴到邮件，或返回小结在网页提交。</p>':'')+
    '<textarea readonly id="alvinCopyText" aria-label="要复制的全文" class="alvin-copyarea"></textarea>'+
    '<p id="alvinCopyState" role="status">正在复制…</p>'+
    (subject?'<button type="button" id="alvinPasteMail" class="alvin-primary">打开邮箱，粘贴后发送</button>':'')+
    '<button type="button" id="alvinCopyNow" class="'+(subject?'alvin-small':'alvin-primary')+'">复制全文</button>'+
    (back?'<button class="alvin-small" type="button" data-ac="form">返回小结</button>':""));
  $("alvinCopyText").value=text;
  const attempt=async()=>{
    const area=$("alvinCopyText"),state=$("alvinCopyState");if(!area||!state)return;
    try{
      if(!navigator.clipboard?.writeText)throw Error();
      await navigator.clipboard.writeText(text);
      state.textContent=subject?"全文已复制。打开邮箱后请粘贴。":"已复制到剪贴板。";
    }catch{
      area.focus();area.select();
      try{area.setSelectionRange(0,area.value.length)}catch{}
      state.textContent="自动复制未获允许，请长按文本全选复制。";
    }
  };
  if(subject)$("alvinPasteMail").onclick=()=>{
    if(back){
      readLatest();
      if(previewVersion!==version()){changedElsewhere();return}
    }
    $("alvinCopyState").textContent="请在邮件正文里粘贴全文。若邮箱没打开，也可以发微信 neio24。";
    try{window.location.assign(mailLink(subject))}catch{}
  };
  $("alvinCopyNow").onclick=attempt;attempt();
}
window.AlvinToolConnect={submitForm,copy:text=>copyDialog(String(text||""),false)};
tray.onclick=()=>showTray();
dlg.addEventListener("click",e=>{
  const b=e.target.closest("button[data-ac]");if(!b||sending)return;
  switch(b.dataset.ac){
    case"close":remember();closeDialog();break;
    case"save":save();break;
    case"clear":
    case"remove":{
      readLatest();if(trayVersion!==version()){showTray("收藏已变。请重新核对。");break}
      entries=b.dataset.ac==="clear"?[]:entries.filter(x=>x.key!==b.dataset.key);
      if(!entries.length){draft={contact:"",note:""};priority="";excluded.clear()}
      persist();paint();showTray();break;
    }
    case"form":showForm();break;
    case"tray":remember();showTray();break;
    case"direct":
    case"copy-summary":
      if(!checkPreview())break;
      remember();
      if(b.dataset.ac==="direct")compose(collectionSubject,collectionBody(),true,$("alvinDirectStatus"));
      else copyDialog(collectionBody(),true);
      break;
  }
});
dlg.addEventListener("submit",e=>{if(e.target.id==="alvinMail")send(e)});
// Keep the active field inside the dialog as a software keyboard opens.
function revealField(){
  if(!dlg.open)return;
  const e=document.activeElement;
  if(!e||!dlg.contains(e)||!e.matches("input,textarea,select"))return;
  const d=dlg.getBoundingClientRect(),r=e.getBoundingClientRect(),v=window.visualViewport;
  const top=Math.max(d.top,v?.offsetTop||0)+12;
  const bottom=Math.min(d.bottom,v?v.offsetTop+v.height:window.innerHeight)-12;
  if(bottom>top&&(r.top<top||r.bottom>bottom))dlg.scrollTop+=(r.top+r.bottom-top-bottom)/2;
}
dlg.addEventListener("focusin",()=>requestAnimationFrame(revealField));
window.addEventListener("resize",()=>{if(dlg.open)requestAnimationFrame(revealField)});
window.visualViewport?.addEventListener("resize",()=>{if(dlg.open)requestAnimationFrame(revealField)});
dlg.addEventListener("cancel",e=>{if(sending)e.preventDefault();else remember()});

// A single-tool inquiry deliberately never reads the collection or its draft.
function singleBody(){
  const contact=norm(val("leadContact")||val("leadEmail")),name=norm(val("leadName"));
  const summary=tool==="zip"?norm(val("leadSnapshot")):norm(val("leadPack"));
  if(!summary||($("leadSend")&&!validPack()))return "";
  return [name&&"称呼 "+name,contact&&"联系方式 "+contact,
    withNote(summary,val("leadNote")||val("leadMessage")),
    $("leadSub")?.checked?"月度更新意向："+($("leadSub").dataset.topic||"本页主题")+"（仅登记意向）。":""].filter(Boolean).join("\n\n");
}
function addDirectButton(){
  const form=$("leadForm")||$("leadDemo");
  const web=form?.querySelector('button[type="submit"]');
  if(!web||(!$("leadPack")&&!$("leadSnapshot")))return;
  const own=document.createElement("button"),hint=document.createElement("span");
  own.id="alvinSingleMail";own.type="button";own.className="alvin-small alvin-single";
  own.textContent="用自己的邮箱发本页";
  hint.id="alvinSingleStatus";hint.setAttribute("role","status");hint.className="alvin-single-hint";
  web.after(own,hint);
  function toggle(){own.disabled=web.disabled}
  new MutationObserver(toggle).observe(web,{attributes:true,attributeFilter:["disabled"]});toggle();
  own.onclick=()=>{
    const body=singleBody();
    if(!body||web.disabled){hint.textContent="先在上面生成完整结果。";return}
    compose("三角区房产咨询 · "+(inquiry||names[tool]),body,false,hint);
    if(dlg.open)return;
    const copy=document.createElement("button");
    copy.type="button";copy.className="alvin-small alvin-single";copy.textContent="复制本页咨询全文";
    copy.onclick=()=>{const currentText=singleBody();if(currentText)copyDialog(currentText,false)};
    hint.appendChild(copy);
  };
}
addDirectButton();
if(inquiry)return;

/* Read public, same-origin data tables at runtime: no copied monthly values and no customer data in URL. */
const context=panel?.querySelector(".alvin-context");let zipDoc=null,costDoc=null,loading=null;
async function doc(path){let r=await fetch(path,{credentials:"same-origin"});if(!r.ok)throw Error();return new DOMParser().parseFromString(await r.text(),"text/html")}
function getTown(){if(tool==="menu")return current()?.town;if(tool==="zip")return Object.keys(ZIPS).find(k=>ZIPS[k].includes(val("zipSelect")));return ""}
function updateContext(){if(tool!=="zip"&&tool!=="menu")return;let town=getTown();if(!town){
   const other=tool==="zip"&&val("zipSelect")==="27540";
   context.hidden=!other;
   context.textContent=other?"27540 的邮编行情见上方。Holly Springs 不在下方六镇税费对照范围内。":"";
   return;
 }
 if(!loading)loading=Promise.allSettled([tool==="zip"?Promise.resolve(document):doc("/zip-market-map"),doc("/moving-cost-600k")]).then(results=>{zipDoc=results[0].status==="fulfilled"?results[0].value:null;costDoc=results[1].status==="fulfilled"?results[1].value:null;updateContext()});
 let parts=[];if(zipDoc){let list=ZIPS[town]||[];let rows=[...zipDoc.querySelectorAll("#tbl tbody tr")].filter(r=>list.includes(norm(r.cells[0]?.querySelector("b")?.textContent))).map(r=>Number.parseFloat(r.cells[2]?.textContent)).filter(Number.isFinite);let period=norm(zipDoc.querySelector("#statsNote")?.textContent)||"当期";if(rows.length>1)parts.push("<p><b>相关邮编：</b>"+rows.length+" 个已覆盖邮编的库存约 "+Math.min(...rows).toFixed(2)+"–"+Math.max(...rows).toFixed(2)+" 个月（"+esc(period)+"，Doorify MLS 住宅汇总）。</p>");else if(rows.length===1&&tool==="menu")parts.push("<p><b>邮编行情：</b>已覆盖邮编库存 "+rows[0].toFixed(2)+" 个月（"+esc(period)+"，Doorify MLS 住宅汇总）。</p>")}
 if(costDoc&&/60 万|60万|600,000/.test(costDoc.querySelector("h1")?.textContent||"")){let row=[...costDoc.querySelectorAll("#townTable tr")].find(r=>norm(r.cells[0]?.textContent).startsWith(town+" ·"));if(row&&row.cells[2]){let area=norm(row.cells[0].textContent);parts.push("<p><b>地税参考例：</b>"+esc(area)+"，60万美元应税估值，基础月地税 "+esc(norm(row.cells[2].textContent))+"。"+(town==="Chapel Hill"?"学区税另核实。":"")+"</p>")}}
 context.hidden=!parts.length;context.innerHTML=parts.length?"<strong>关联数据 · 多看一层</strong>"+parts.join("")+"<small>邮编不等于市界或税区。地税按门牌和应税估值复核，不是单套房报价或预测。</small>":""
}
// Offer a single confirmed, same-tab handoff. Do not put client values in a link or in analytics.
const transferKey=key+"-once";
const pickTown=()=>current()?.town||townForZip(val("zipSelect"))||"";
const noExtraRate="示例税区按门牌复核，购房预算不等于应税估值。";
const targetOf=href=>Object.keys(urls).find(k=>urls[k]===href);
const term=k=>Number(k==="q4"?val(k).replace(/^exact-/,""):val(k));

const cashDown=()=>val("q5")==="cash"?100:term("downPct");
function propose(to){
  const town=pickTown(), src=current();
  if(!src||to===tool)return;
  const p=term("price"),d=term("down"),r=term("rate");
  const fromCash=tool==="cash",fromCost=tool==="cost",fromFour=tool==="four",fromRent=tool==="rent";
  const inv=!!document.querySelector('[data-k="who"][data-v="invest"].on');
  const buyInputs={price:p,down:d,rate:r,grow:term(fromRent?"appr":"grow"),cbuy:term("cbuy"),csell:term("csell")};
  const terms="房价 "+money(p)+(d===100?"，全款":"，首付 "+d+"%，30 年利率 "+r+"%")+"，房价假设年涨 "+buyInputs.grow+"%，买入费 "+buyInputs.cbuy+"%，卖出费 "+buyInputs.csell+"%。";
  if(to==="landing"){
    if(fromCash&&val("q3")==="rent")return {fields:{track:"rent"},desc:"按先租落地排时间，搬家日由你填。"};
    if((fromCash||fromRent)&&!inv)return {choices:[["plan","还在规划，没签约"],["rent","按先租安排"]],key:"track",desc:"只带入搬家阶段，不推算签约和过户日期。"};
  }
  if(to==="cash"){
    if(tool==="landing"&&val("track")==="rent")return {fields:{q3:"rent"},desc:"按先租后买算入住开支，租金和押金留给你填。"};
    if(fromCost||fromRent||fromFour||tool==="roi"){
      const price=fromCost?term("homePrice"):p;
      const fields={q4:price};
      if(!fromCost)Object.assign(fields,{q5:d===100?"cash":"loan",downPct:d});
      if(fromFour)fields.q3="student";
      if(inv||tool==="roi")fields.q7="invest";
      return {fields,desc:"购房试算价 "+money(price)+(fromCost?"":"，首付 "+d+"%")+(fromFour?"，以买代租":"")+(fields.q7?"，投资出租":"")+"。其余情况请按实际选择。"};
    }
  }
  if(to==="cost"){
    if(fromFour&&$("carryBasis")&&!$("carryBasis").hidden)return;
    const fields={};
    let desc="";
    if(town){fields.taxArea=town;desc+=town+" 对照税区。"}
    if(tool==="zip"&&!town)return;
    const price=tool==="menu"&&!src.example?src.budget:fromCash?term("q4"):p;
    if(price>0){
      fields.homePrice=fields.taxValue=price;
      desc+="用 "+money(price)+" 同时举例算房价和估值，两项可分开改。";
    }
    if(!town&&!price)return;
    if(fromFour||tool==="roi"){
      const mnt=fromFour?term("maint")/100:term("maint")/100*term("rent")*12/p;
      Object.assign(fields,{ins:+(term("ins")/12).toFixed(6),hoa:term("hoa"),mnt:+mnt.toFixed(9)});
      const tax=term(fromFour?"taxRate":"taxrate");
      fields.testRate=tax;
      desc+="年税率 "+tax+"%，年保险 "+inputMoney("ins")+"，每月 HOA "+inputMoney("hoa")+"，年维护折算 "+money(mnt*p)+"。不计空置和管理费。";
    }else if(!town)desc+="先用 Cary · Wake 举例，税区可换。";
    return {fields,desc:desc+noExtraRate};
  }
  if(to==="rent"){
    if(fromCost&&term("homePrice")>=50000){
      const carry=Number(txt("totalN").replace(/[$,]/g,""));
      return {fields:{price:term("homePrice"),carry},desc:"房价 "+inputMoney("homePrice")+"，月持有 "+txt("totalN")+"，不含房贷本息。其他数字重新核对。"};
    }
    if(fromFour){
      const carry=(!$("carryBasis").hidden)?Number(txt("carryValue").replace("$","")):+(p*(term("taxRate")+term("maint"))/1200+term("hoa")+term("ins")/12).toFixed(2);
      return {fields:{price:p,down:d,rate:r,appr:buyInputs.grow,cbuy:buyInputs.cbuy,csell:buyInputs.csell,years:term("schoolYears"),rent:term("rent"),resc:term("rentGrow"),carry},desc:terms+"在校 "+val("schoolYears")+" 年，月租 "+inputMoney("rent")+"，年涨 "+val("rentGrow")+"%，月持有 $"+carry+"。不计毕业后出租。"};
    }
  }
  if(fromCash&&["gap","four","rent","roi"].includes(to)){
    const fields={price:term("q4"),down:cashDown()};
    const desc="沿用预算里的试算价 "+money(fields.price)+"、首付 "+fields.down+"%。";
    return {fields,desc:desc+(to==="gap"?"请另填估价，不能把预算当成银行估价。":"其余数字仍是示例。")};
  }
  if(fromRent&&to==="four"&&!inv&&term("years")<=10&&term("resc")<=10){
    return {fields:{...buyInputs,schoolYears:term("years"),rent:term("rent"),rentGrow:term("resc"),carryOverride:term("carry")},desc:terms+"在校 "+val("years")+" 年，月租 "+inputMoney("rent")+"，年涨 "+val("resc")+"%，月持有 $"+val("carry")+"。暂用这笔月账代替税险、HOA 和维护分项。"};
  }
  if(to==="roi"&&(fromFour||fromRent)){
    if(fromRent)return {fields:buyInputs,desc:terms+"租金和开销请单独核实，下一页月租先显示示例。"};
    if($("carryBasis")&&!$("carryBasis").hidden)return {fields:{...buyInputs,rent:term("subRent")},desc:"新买入对照。"+terms+"出租月租 "+inputMoney("subRent")+"。税险与维护原来是合计，请在投资页重新拆分核对。"};
    const rent=term("subRent"),vac=term("vac")/12*100, maint=rent>0?p*term("maint")/(rent*12):Infinity;
    const fields={...buyInputs,rent,taxrate:term("taxRate"),hoa:term("hoa"),ins:term("ins"),vac:+vac.toFixed(2),mgmt:0};
    if(maint<=30)fields.maint=+maint.toFixed(2);
    if(term("extraYears"))fields.hold=term("extraYears");
    return {fields,desc:"另算现在买来出租。毕业后沿用原贷款的结果留在本页。"+terms+
      "出租月租 "+money(rent)+"，每年空置 "+val("vac")+" 个月，年税率 "+val("taxRate")+"%，年险 "+inputMoney("ins")+"，HOA 每月 "+inputMoney("hoa")+"。管理费先按 0。"+
      (maint<=30?"维护折算约占租金的 "+maint.toFixed(2)+"%。":"维护比例需另填。")+
      (fields.hold?"持有 "+fields.hold+" 年。":"持有期另选。")};
  }
  if(to==="menu"&&town)return {fields:{town},desc:"看 "+town+" 的市场和预算，先保留示例预算。"};
  if(to==="zip"&&town)return {choices:ZIPS[town].map(z=>[z,town+" · "+z]),key:"zipSelect",desc:"选择想查的邮编。邮编和市界并不完全重合。"};
  if((tool==="radar"&&(to==="menu"||to==="zip"))||(tool==="roi"&&to==="zip")){
    const towns=tool==="radar"?[...document.querySelectorAll("#rank .r .nm")].map(i=>norm(i.textContent)).filter(k=>ZIPS[k]):Object.keys(ZIPS);
    const options=to==="zip"?towns.flatMap(k=>ZIPS[k].map(z=>[z,k+" · "+z])):towns.map(k=>[k,k]);
    if(tool==="roi")options.push(["27540","Holly Springs · 27540"]);
    if(options.length)return {choices:options,key:to==="zip"?"zipSelect":"town",desc:"选一个想细看的地方。只带地点，不把地区行情当成这套房的价格。"};
  }
}
const anchors={roi:"inputs",four:"deck",landing:"deck",menu:"deck",cost:"monthlyCalc",gap:"calc",cash:"quiz",rent:"chartcard",tax:"calc",overlap:"calc",deadline:"clock"};
function forward(e){
  const a=e.target.closest("a[href]");
  if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button>0||a.target==="_blank")return;
  if(!a.closest(".alvin-bridge,#next,#checklist,.lb,.hit,.lead,.actions,.hits,.alvin-note-inline,.related,.qa,.faq-a"))return;
  const url=new URL(a.href,location.href),to=targetOf(url.pathname);
  if(!to||url.origin!==location.origin)return;
  const offer=propose(to);
  if(!offer)return;
  try{sessionStorage.setItem(transferKey+"-test","1");sessionStorage.removeItem(transferKey+"-test")}catch{return}
  e.preventDefault();
  const choices=offer.choices?'<label for="alvinWhich">这次看哪一项</label><select id="alvinWhich">'+offer.choices.map(([v,l])=>'<option value="'+esc(v)+'">'+esc(l)+'</option>').join("")+'</select>':"";
  open("去"+names[to]+"，沿用吗？",'<p>'+esc(offer.desc)+'</p>'+choices+'<button type="button" class="alvin-primary" id="alvinAccept">确认带入</button><button type="button" class="alvin-small" id="alvinSkip">不带入，直接打开</button>');
  $("alvinSkip").onclick=()=>{try{sessionStorage.removeItem(transferKey)}catch{}closeDialog();location.assign(url.href)};
  $("alvinAccept").onclick=()=>{
    const fields=offer.fields||{[offer.key]:val("alvinWhich")};
    try{sessionStorage.setItem(transferKey,JSON.stringify({to,from:tool,fields,at:Date.now()}))}
    catch{open("没能带入",'<p>浏览器不支持本次暂存。可以直接打开再填。</p><a href="'+esc(url.href)+'">直接打开</a>');return}
    if(anchors[to])url.hash=anchors[to];
    closeDialog();location.assign(url.href);
  };
}
function receive(){
  let packet;
  try{const raw=sessionStorage.getItem(transferKey);if(!raw)return;sessionStorage.removeItem(transferKey);packet=JSON.parse(raw)}catch{return}
  if(!packet||packet.to!==tool||!names[packet.from]||!packet.fields||Date.now()-packet.at>90000)return;
  const from=packet.from,fields=packet.fields;
  const allowed={rent:"price down rate rent resc carry appr cbuy csell years",cash:"q3 q4 q5 q7 downPct",cost:"taxArea taxValue homePrice ins hoa mnt testRate",gap:"price down",landing:"track",four:"price down rate rent rentGrow grow cbuy csell schoolYears carryOverride",roi:"price down rate rent grow taxrate ins hoa cbuy csell maint vac mgmt hold",zip:"zipSelect",menu:"town"};
  const permitted=(allowed[tool]||"").split(" ");
  if(!Object.keys(fields).every(k=>permitted.includes(k)))return;
  const insert=(el,v,title)=>{
    const o=document.createElement("option");o.value=String(v);o.textContent=title;el.appendChild(o);
  };
  let warn="";
  for(const [k,v] of Object.entries(fields)){
    if(k==="town"){if(ZIPS[v])window.AlvinPickTown?.(v);continue}
    if(typeof v!=="number"&&!["track","q3","q5","q7","taxArea","zipSelect"].includes(k))continue;
    if(typeof v==="number"&&!Number.isFinite(v))continue;
    if(tool==="cost"&&k==="testRate"){window.AlvinCostRate?.(v);continue}
    if(tool==="four"&&k==="carryOverride"){window.AlvinUseCarry?.(v);continue}
    const el=$(k);if(!el)continue;
    if(tool==="cash"&&k==="q4"){
      insert(el,"exact-"+v,"带入的试算价 "+money(v));
      el.value="exact-"+v;
    }else{
      if(tool==="cost"&&["ins","mnt"].includes(k)&&![...el.options].some(o=>o.value===String(v))){
        insert(el,v,k==="ins"?"带入月险 $"+(+v.toFixed(2)):"带入年维护 "+(v*100).toFixed(3)+"%");
      }
      el.value=String(v);
      if(String(el.value)!==String(v)&&(!el.value||Number(el.value)!==Number(v))){
        warn="部分数值超出本页范围，请重新核对。";continue;
      }
    }
    for(const type of ["input","change"])el.dispatchEvent(new Event(type,{bubbles:true}));
  }
  if(tool==="gap"){$("appr").placeholder="请填估价";$("appr").value="";$("appr").dispatchEvent(new Event("input",{bubbles:true}))}
  if(tool==="roi"&&from==="four"&&fields.maint===undefined&&fields.ins!==undefined){$("maint").value="";$("maint").dispatchEvent(new Event("input",{bubbles:true}))}
  touched=true;
  const first={rent:"price",roi:"price",four:"price",cash:"q1",landing:"track",menu:"budget",zip:"zipSelect",gap:"price",cost:"taxArea"}[tool];
  const target=$(first)?.closest(".cin,.ig,.ctrls,.frow,.fields,.inputs,.calc,.grid,.formrow,.toolbar,.grid2,.stats")||$(first)?.parentElement;
  if(target){
    const notice=document.createElement("div");notice.className="alvin-carried";notice.setAttribute("role","status");
    notice.textContent="已从「"+names[from]+"」带入确认的项目。"+(warn||"其他数值请按实际核对。");
    if(from==="four"&&tool==="roi")notice.textContent+=" 本页按现在购入算，毕业后续租仍在原页算。";
    target.before(notice);
    document.addEventListener("click",e=>{if(e.target.closest("#reset,#resetCalc,#resetBtn,[data-pre]"))notice.remove()});
  }
}
document.addEventListener("click",forward);
receive();

function sync(){
  if(!book)return;
  paint();updateContext();
  if(tool==="life"&&$("leadSend")&&$("leadSend").textContent==="发给我 →")$("leadSend").textContent="只发本页给 Alvin →";
  const a=tool==="rent"&&panel.querySelector(".alvin-row a");
  if(a){
    const pure=!!document.querySelector('[data-k="who"][data-v="invest"].on');
    a.href=pure?urls.roi:urls.landing;a.textContent=pure?"核对投资现金流":"按搬家时间安排计划";
  }
}
function schedule(e){
  if(e.composedPath?.().some(n=>n===dlg||n===tray||n===book)||dlg.contains(e.target)||tray.contains(e.target)||book?.contains(e.target)||e.target.closest("form"))return;
  if(e.type!=="click"||e.target.closest("[data-p],[data-add],[data-k],[data-v],.tcard,.zip,#choose15,#choose30,[data-loan],[data-hpi]"))touched=true;
  if(e.target.closest("#reset,#resetBtn,#resetCalc,[data-pre]"))touched=false;
  requestAnimationFrame(sync);
}
["input","change","click"].forEach(t=>document.addEventListener(t,schedule));
if(tool==="menu"&&$("detail"))new MutationObserver(sync).observe($("detail"),{childList:true,subtree:true});
if(tool==="zip"&&$("inv"))new MutationObserver(sync).observe($("inv"),{childList:true,subtree:true,characterData:true});
sync();

})();

