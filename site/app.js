(function(){
"use strict";
var reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var D=new Date(),Y=D.getFullYear(),M=D.getMonth();
function syLabel(s){return s+"-"+String(s+1).slice(2);}
var syStart=(M>=6?Y:Y-1);
var cycle=[2024,2027,2029,2031,2033,2035,2037,2039,2041,2043,2045];
var reassessNext=cycle.filter(function(c){return c>=Y;})[0]||Y;
var reassessCur=cycle.filter(function(c){return c<=Y;}).pop()||Y;
var taxStart=(M>=6?Y:Y-1);
var DYN={year:String(Y),sy:syLabel(syStart),syNext:syLabel(syStart+1),taxYear:syLabel(taxStart),reassessNext:String(reassessNext),reassessCur:String(reassessCur)};
function fillDyn(){document.querySelectorAll("[data-dyn]").forEach(function(el){var k=el.getAttribute("data-dyn");if(DYN[k]!=null)el.textContent=DYN[k];});}
fillDyn();
function injectNav(){
  var links=[["/data","数据快照","Data"],["/laws","法规追踪","Laws"]];
  var desk=document.querySelector(".nav-links");
  var mob=document.getElementById("mobilePanel");
  var art=document.querySelector(".nav .back");
  links.forEach(function(L){
    if(desk&&!desk.querySelector('[data-inj="'+L[0]+'"]')){
      var a=document.createElement("a");a.href=L[0];a.setAttribute("data-inj",L[0]);a.textContent=L[1];
      var cta=desk.querySelector(".nav-cta");desk.insertBefore(a,cta||null);
    }
    if(mob&&!mob.querySelector('[data-inj="'+L[0]+'"]')){
      var m=document.createElement("a");m.href=L[0];m.setAttribute("data-inj",L[0]);m.textContent=L[1]+" "+L[2];
      mob.insertBefore(m,mob.lastElementChild);
    }
    if(art&&art.parentElement&&!art.parentElement.querySelector('[data-inj="'+L[0]+'"]')){
      var n=document.createElement("a");n.href=L[0];n.setAttribute("data-inj",L[0]);n.className="back";n.style.marginLeft="0";n.textContent=L[1];
      art.parentElement.insertBefore(n,art.nextSibling);
    }
  });
}
injectNav();
function addArticleMenu(){
  var nav=document.querySelector("header .nav");
  if(!nav||!nav.querySelector(".back")||nav.querySelector("button,details"))return;
  var links=nav.querySelectorAll("a.back");
  if(links.length<2)return;
  var menu=document.createElement("details"), list=document.createElement("div");
  var toggle=document.createElement("summary");
  menu.className="article-menu";
  toggle.textContent="菜单";
  menu.appendChild(toggle);
  links.forEach(function(link){
    var item=document.createElement("a");
    item.href=link.href;
    item.textContent=link.textContent.replace("←","").trim();
    list.appendChild(item);
  });
  menu.appendChild(list);
  nav.classList.add("article-nav");
  nav.appendChild(menu);
  document.addEventListener("click",function(e){
    if(menu.open&&(!menu.contains(e.target)||list.contains(e.target)))menu.open=false;
  });
  document.addEventListener("keydown",function(e){
    if(menu.open&&e.key==="Escape"){menu.open=false;toggle.focus();}
  });
  nav.addEventListener("focusout",function(e){
    if(e.relatedTarget&&!nav.contains(e.relatedTarget))menu.open=false;
  });
}
addArticleMenu();
var TRUST={license:"297862",brokerage:"Cary Raleigh Realty",profile:"https://caryraleighrealty.com/agent/alvin-guo",zillow:"https://www.zillow.com/profile/alvin%20ncre",logo:"/broker-logo.png"};
function trustHTML(){
  return '<div class="trustline" style="margin-top:12px;padding-top:12px;border-top:1px solid rgba(14,58,45,.14);display:flex;gap:16px;flex-wrap:wrap;align-items:center;font-size:.84rem">'
  +'<span style="font-weight:700">NC 执照 '+TRUST.license+'</span>'
  +'<a href="'+TRUST.profile+'" target="_blank" rel="noopener" style="font-weight:700;display:inline-flex;align-items:center"><img src="'+TRUST.logo+'" alt="'+TRUST.brokerage+'" style="height:24px;width:auto;margin-right:6px" onerror="this.style.display=\'none\'">'+TRUST.brokerage+' 官方档案</a>'
  +'<a href="'+TRUST.zillow+'" target="_blank" rel="noopener" style="font-weight:700">Zillow 客户评价</a>'
  +'</div>';
}
document.querySelectorAll(".author,.contact-card,.c-card,.ccard2").forEach(function(box){
  if(box.querySelector(".trustline"))return;
  // Where both cards appear, keep one set of verification links with the contact details.
  if(box.classList.contains("author") && document.querySelector(".contact-card,.c-card,.ccard2"))return;
  box.insertAdjacentHTML("beforeend",trustHTML());
});
document.querySelectorAll(".c-row").forEach(function(row){var k=row.querySelector(".k");if(k&&k.textContent.trim()==="执业资格")row.remove();});
document.querySelectorAll('a[href*="ncrec.gov"]').forEach(function(a){
  a.setAttribute("target","_blank");a.setAttribute("rel","noopener");
  if(!a.getAttribute("title"))a.setAttribute("title","在北卡房地产委员会官网核验执照");
});
if(location.pathname.indexOf("school-assignment")>-1){
  var eb=document.querySelector(".entrybar");
  if(eb&&!document.getElementById("officialLookup")){eb.insertAdjacentHTML("afterend",
  '<div class="callout info rv" id="officialLookup" style="margin-top:18px"><b>按地址查学校</b>'
  +'<p style="margin:6px 0 10px">输入完整地址，选孩子入学那一年。找到对应的小学、初中或高中，再看校历和名额限制（enrollment cap），留意有没有分流（split）。</p>'
  +'<a class="btn amber" href="https://osageo.wcpss.net/assignment-lookup/" target="_blank" rel="noopener">打开 WCPSS 官方地址查询 →</a>'
  +'<p class="src" style="margin-top:10px">查到分配结果后，有疑问直接问 WCPSS。</p></div>');}
}
var entry=document.getElementById("entryYear");
if(entry){
  for(var i=0;i<4;i++){var o=document.createElement("option");o.value=String(syStart+i);o.textContent=syLabel(syStart+i);if(i===1)o.selected=true;entry.appendChild(o);}
  function applyEntry(){var s=parseInt(entry.value,10);
    document.querySelectorAll("[data-entry-label]").forEach(function(el){el.textContent=syLabel(s);});
    var w=document.getElementById("entryWarn");if(w)w.style.display=(s>=2027?"":"none");
    var c=document.getElementById("entryCalm");if(c)c.style.display=(s>=2027?"none":"");}
  entry.addEventListener("change",applyEntry);applyEntry();
}
var rvs=document.querySelectorAll(".rv");
function revealAll(){rvs.forEach(function(el){el.classList.add("in");});}
try{
  if("IntersectionObserver" in window&&!reduced){
    var io=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){en.target.classList.add("in");io.unobserve(en.target);}});},{threshold:.12});
    rvs.forEach(function(el){io.observe(el);});
    setTimeout(revealAll,2500);
  }else revealAll();
}catch(e){revealAll();}
var toast=document.getElementById("toast"),tT=null;
function showToast(m){if(!toast)return;toast.textContent=m;toast.classList.add("show");clearTimeout(tT);tT=setTimeout(function(){toast.classList.remove("show");},2200);}
function fallbackCopy(t){var ta=document.createElement("textarea");ta.value=t;ta.style.position="fixed";ta.style.opacity="0";document.body.appendChild(ta);ta.select();try{document.execCommand("copy");showToast("已复制："+t);}catch(e){showToast("复制失败，请手动选择");}document.body.removeChild(ta);}
document.addEventListener("click",function(e){var b=e.target.closest("[data-copy]");if(!b)return;var t=b.getAttribute("data-copy");if(!t)return;
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(function(){showToast("已复制："+t);},function(){fallbackCopy(t);});}else fallbackCopy(t);});
document.querySelectorAll(".faq-q").forEach(function(btn){btn.addEventListener("click",function(){var item=btn.parentElement,open=item.classList.toggle("open");btn.setAttribute("aria-expanded",open?"true":"false");});});
var mb=document.getElementById("menuBtn"),mp=document.getElementById("mobilePanel");
if(mb&&mp){function closeMenu(){mp.classList.remove("open");mb.setAttribute("aria-expanded","false");}
  mb.addEventListener("click",function(){var open=mp.classList.toggle("open");mb.setAttribute("aria-expanded",open?"true":"false");});
  mp.addEventListener("click",function(e){if(e.target.tagName==="A")closeMenu();});
  document.addEventListener("keydown",function(e){if(e.key==="Escape")closeMenu();});
  window.addEventListener("resize",function(){if(window.innerWidth>900)closeMenu();});}
var spies=[].slice.call(document.querySelectorAll("[data-spy]"));
var secs=spies.map(function(a){var h=a.getAttribute("href")||"";return h.charAt(0)==="#"?document.getElementById(h.slice(1)):null;});
function spy(){
  var navh=parseInt(getComputedStyle(document.documentElement).getPropertyValue("--nav-h"),10)||64;
  var y=window.scrollY+navh+60,cur=-1;
  secs.forEach(function(s,i){if(s&&s.getBoundingClientRect().top+window.scrollY<=y)cur=i;});
  spies.forEach(function(a,i){a.classList.toggle("active",i===cur);});
}
var art2=document.getElementById("heroArt"),toTop=document.getElementById("toTop"),prog=document.getElementById("prog"),ticking=false;
function onScroll(){if(ticking)return;ticking=true;requestAnimationFrame(function(){var y=window.scrollY;if(art2&&!reduced&&y<900)art2.style.transform="translate3d(0,"+(y*0.06)+"px,0)";if(toTop)toTop.classList.toggle("show",y>600);if(prog){var h=document.documentElement,max=h.scrollHeight-h.clientHeight;prog.style.width=(max>0?(y/max)*100:0)+"%";}spy();ticking=false;});}
window.addEventListener("scroll",onScroll,{passive:true});onScroll();
if(toTop)toTop.addEventListener("click",function(){window.scrollTo({top:0,behavior:reduced?"auto":"smooth"});});
var S=(typeof SITE!=="undefined")?SITE:{};
var lic=S.license||TRUST.license, bro=S.brokerage||TRUST.brokerage;
function setRow(key,val,id){var row=document.querySelector('[data-need="'+key+'"]');if(!row)return;if(val){row.style.display="";var el=document.getElementById(id);if(el)el.textContent=val;}else row.style.display="none";}
setRow("license",lic,"cLicense");
setRow("brokerage",bro,"cBrokerage");
var brEl=document.getElementById("cBrokerage");if(brEl)brEl.innerHTML='<a href="'+TRUST.profile+'" target="_blank" rel="noopener">'+bro+'</a>';
// license already shown
var ab=document.getElementById("aBrokerage");if(ab && !ab.parentNode.textContent.includes(bro))ab.innerHTML=' 经纪公司：<a href="'+TRUST.profile+'" target="_blank" rel="noopener">'+bro+'</a>。';
})();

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

