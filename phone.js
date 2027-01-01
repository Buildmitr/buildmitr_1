/* ================= Calls & phone use =================
   1. Call buttons everywhere in BuildMitr (tel: links): when the person comes back after the call, a small card asks how it went.
      A call to a lead goes on the lead's timeline (Call · Connected / No answer …); every call is counted for the person's day.
   2. The "BuildMitr Phone" Android app (company phones, installed from the APK) shows BuildMitr inside and gives this page
      window.bmPhone: the phone's call log and the time spent in each app (Android "Usage access"). Only working hours on working
      days are sent, a number that is not a lead, client, vendor or team member is kept as "Other number ••1234", and the person
      agrees first on a notice screen. Nothing is read on iPhone (Apple does not allow it) or in a browser.
   Saved in the existing worklog records (Staff work time): calls as app "Phone call" (n = calls, act = talk seconds),
   phone apps with pc "phone". The company switch is orgMain().phoneTrack (needs work time recording on). */
(function(){
'use strict';
const BP=window.bmPhone||null;
const PH={pend:null,busy:false,t:0,dir:null,dirAt:0,ver:1};
const phOn=()=>!!(orgMain().phoneTrack)&&wtOn();
const phHash=s=>{let h=5381;for(const c of String(s))h=((h<<5)+h+c.charCodeAt(0))>>>0;return h.toString(36);};
const last10=s=>{let d=String(s||'').replace(/[^\d]/g,'');if(d.length>10)d=d.slice(-10);return d.length>=6?d:'';};
const phTok=()=>String(window.__bmTok||'');   /* the app's secret for this page (BuildMitr Phone) */
const mask=s=>{const d=String(s||'').replace(/[^\d]/g,'');return d.length>=6?'••'+d.slice(-4):'Hidden number';};
const hms=s=>{s=Math.round(s||0);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return h?`${h}h ${String(m).padStart(2,'0')}m`:m?`${m}m ${String(x).padStart(2,'0')}s`:`${x}s`;};
const n0=v=>+v||0;
/* every phone number the company knows: leads, team, vendors, clients / projects */
function phDir(){if(PH.dir&&Date.now()-PH.dirAt<30e3)return PH.dir;const m=new Map();
  const put=(num,o)=>{const k=last10(num);if(k&&!m.has(k))m.set(k,o);};
  (D.team||[]).forEach(t=>{put(t.phone,{kind:'Team',name:t.name||'Team member'});put(t.phone2,{kind:'Team',name:t.name||'Team member'});});
  (D.leads||[]).forEach(l=>{put(l.phone,{kind:'Lead',name:l.name||'Lead',lead:l.id});put(l.phone2,{kind:'Lead',name:l.name||'Lead',lead:l.id});});
  (D.vendors||[]).forEach(v=>{put(v.phone,{kind:'Vendor',name:v.name||'Vendor'});put(v.phone2,{kind:'Vendor',name:v.name||'Vendor'});});
  (D.projects||[]).forEach(p=>{['phone','clientPhone','cphone','phone2'].forEach(f=>put(p[f],{kind:'Client',name:p.client||p.name||'Client',pid:p.id}));});
  Object.keys(D).forEach(col=>{if(['team','leads','vendors','projects','worklog','nprefs'].includes(col)||!Array.isArray(D[col]))return;if(!/client|contact|customer|supplier/i.test(col))return;
    D[col].forEach(x=>{if(x&&typeof x==='object')put(x.phone||x.mobile,{kind:/supplier/i.test(col)?'Vendor':'Client',name:x.name||'Contact'});});});
  PH.dir=m;PH.dirAt=Date.now();return m;}
const phWho=num=>{const k=last10(num);return (k&&phDir().get(k))||null;};
const phLabel=(num,w)=>w?`${w.name} (${w.kind})`:`Other number ${mask(num)}`;
/* known contacts get their own record; every other number of the day goes into one "Other numbers" record (no number kept, not even a hash) */
const phKey=(num,w)=>w?'c'+phHash(last10(num)):'cother';

/* ---------- 1. tap-to-call ---------- */
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href^="tel:"]');if(!a||!ME||!ME.id)return;
  let num='';try{num=decodeURIComponent(a.getAttribute('href').slice(4)).trim();}catch(_){num=a.getAttribute('href').slice(4).trim();}if(!last10(num))return;
  const box=a.closest('[data-id]'),leadEl=document.getElementById('crmLog');let w=phWho(num);
  const leadId=(w&&w.lead)||(!w&&leadEl&&leadEl.dataset.id)||'';if(leadId&&!w){const l=(D.leads||[]).find(x=>x.id===leadId);if(l)w={kind:'Lead',name:l.name||'Lead',lead:l.id};}
  PH.pend={num,at:Date.now(),lead:leadId||'',w,box:box?box.dataset.id:''};try{sessionStorage.setItem('bm-call-pend',JSON.stringify(PH.pend));}catch(_){}},true);
function phBack(){if(document.visibilityState!=='visible')return;let p=PH.pend;if(!p){try{p=JSON.parse(sessionStorage.getItem('bm-call-pend')||'null');}catch(_){}}
  if(!p)return;if(Date.now()-p.at>3*3600e3){phDone();return;}   // too old: forget it
  if(Date.now()-p.at<3000)return;PH.pend=p;const c=document.getElementById('phCard');if(c&&c.dataset.at===String(p.at))return;phCard();}   // already showing: keep what was typed
document.addEventListener('visibilitychange',()=>setTimeout(phBack,400));
window.addEventListener('focus',()=>setTimeout(phBack,400));
function phCard(){const p=PH.pend;if(!p)return;let c=document.getElementById('phCard');if(!c){c=document.createElement('div');c.id='phCard';c.setAttribute('role','dialog');c.setAttribute('aria-label','How did the call go?');document.body.appendChild(c);}c.dataset.at=String(p.at);
  const outs=typeof CRM_OUT!=='undefined'?CRM_OUT:['Connected','No answer','Busy','Call back later','Switched off','Wrong number'];
  c.innerHTML=`<div class="al-card"><div class="al-h">${ico('phone')} <b>How did the call go?</b></div><div class="code">${esc(phLabel(p.num,p.w))} · ${esc(new Date(p.at).toLocaleTimeString(LOC(),{hour:'numeric',minute:'2-digit'}))}</div>
    <div class="fchips" role="group" aria-label="Call result" style="margin-top:8px">${outs.map((o,i)=>`<button type="button" class="fchip ${i===0?'on':''}" data-phout="${esc(o)}" aria-pressed="${i===0}">${esc(o)}</button>`).join('')}</div>
    <textarea id="phNote" rows="2" maxlength="500" placeholder="${p.lead?'What was said or agreed (goes on the lead’s timeline)…':'Note (optional)…'}" style="width:100%;margin-top:8px"></textarea>
    <div class="al-b"><button type="button" class="btn sm pri" data-phsave>${ico('check')}<span>Save</span></button><button type="button" class="btn sm ghost" data-phskip>Skip</button></div></div>`;}
function phDone(){PH.pend=null;try{sessionStorage.removeItem('bm-call-pend');}catch(_){}const c=document.getElementById('phCard');if(c)c.remove();}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-phout],[data-phsave],[data-phskip]');if(!b)return;
  if(b.dataset.phout!==undefined){document.querySelectorAll('[data-phout]').forEach(x=>{const on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on);});return;}
  if(b.dataset.phskip!==undefined){const p=PH.pend;phDone();if(p&&!BP)phCount(p,'');return;}
  const p=PH.pend;if(!p||PH.saving)return;PH.saving=true;b.disabled=true;
  try{const out=(document.querySelector('[data-phout].on')||{}).dataset?.phout||'Connected',txt=((document.getElementById('phNote')||{}).value||'').trim().slice(0,500);
    if(p.lead&&typeof crmPutAct==='function'){const l=(D.leads||[]).find(x=>x.id===p.lead);if(l){const a={id:'tc'+p.at.toString(36),ty:'call',at:p.at,by:ME.id,out,src:'tap'};if(txt)a.txt=txt;
      await crmPutAct(l.id,a,!l.contacted&&out==='Connected'?{contacted:p.at}:null,'Call saved on '+(l.name||'the lead')+'’s timeline');}}
    if(!BP)await phCount(p,out);else if(!p.lead)toast('Call noted');
    phDone();}finally{PH.saving=false;}});
/* the person's calls for the day (calls made with the call buttons; on a BuildMitr Phone the phone's own call log counts instead) */
async function phCount(p,out){if(!phOn()||S.demo||!db)return;const d=isoDate(new Date(p.at)),w=p.w||phWho(p.num),win=phWin(d);if(!win||p.at<win[0]||p.at>=win[1])return;   // company switch on, working hours only
  const id=`${ME.id}_${d}_${phKey(p.num,w)}`,old=(D.worklog||[]).find(x=>x.id===id)||{};
  const rec={user:ME.id,name:ME.name||'',date:d,app:'Phone call',file:w?phLabel(p.num,w):'Other numbers',kind:w?w.kind:'Other',act:n0(old.act),idle:0,n:n0(old.n)+1,nout:n0(old.nout)+1,nin:n0(old.nin),nmiss:n0(old.nmiss),
    ok:n0(old.ok)+(out==='Connected'?1:0),first:Math.min(n0(old.first)||p.at,p.at),last:Math.max(n0(old.last),p.at),pc:'call button',at:Date.now(),...(w&&w.lead?{lead:w.lead}:{})};
  if(await write(()=>db.doc('worklog/'+id).set(rec),null)){const i=(D.worklog||[]).findIndex(x=>x.id===id);if(i>=0)D.worklog[i]={...rec,id};else (D.worklog=D.worklog||[]).push({...rec,id});}}

/* ---------- 2. BuildMitr Phone app (Android) ---------- */
const phCons=()=>{const c=myNPrefs().phCons;return c&&c.at?c:null;};
const phJ=(f,...a)=>{try{return JSON.parse(BP[f](...a)||'null');}catch(_){return null;}};
const phStat=()=>BP?(phJ('status')||{}):{};
/* working hours of one day as [from, to] in ms, or null on a day off */
function phWin(d){try{if(!workDays(d,d).length)return null;}catch(_){}const c=hrCfg(),[sh,sm]=String(c.start||'09:30').split(':').map(Number),[eh,em]=String(c.end||'18:30').split(':').map(Number);
  const a=new Date(d+'T00:00');a.setHours(sh||0,sm||0,0,0);const b=new Date(d+'T00:00');b.setHours(eh||0,em||0,0,0);return b>a?[a.getTime(),b.getTime()]:null;}
async function phSync(why){if(!BP||PH.busy||!ME||!ME.id||!S.ready||S.demo||!db||!phOn()||!phCons()||!phTok())return;const st=phStat();if(!st.calls&&!st.usage)return;
  if(!st.agreed){try{BP.agree(phTok(),'1');}catch(_){}}
  PH.busy=true;try{const d0=today(),days=[];for(let k=6;k>=0;k--){const d=addDays(d0,-k);if(phCons().day&&d<phCons().day)continue;let w=phWin(d);if(w&&d===phCons().day)w=[Math.max(w[0],n0(phCons().at)),w[1]];if(w&&w[1]>w[0])days.push([d,w]);}   // from the moment the person agreed
    if(!days.length)return;const wj=JSON.stringify(days.map(x=>x[1])),from=days[0][1][0],recs={},acts=[],me=ME.id,dev=String((phJ('status')||{}).model||'Android phone').slice(0,40);
    if(st.calls){const L=phJ('calls',phTok(),String(from),wj)||[];
      L.forEach(c=>{const at=n0(c.at);const day=days.find(([,w])=>at>=w[0]&&at<w[1]);if(!day)return;const d=day[0],k=last10(c.n),w=phWho(c.n),ty=n0(c.t);
        const inc=ty===1,out=ty===2,miss=ty===3||ty===5||ty===6||(inc&&!n0(c.d));const id=`${me}_${d}_${phKey(c.n,w)}`;
        const r=recs[id]||(recs[id]={user:me,name:ME.name||'',date:d,app:'Phone call',file:w?phLabel(c.n,w):'Other numbers',kind:w?w.kind:'Other',act:0,idle:0,n:0,nin:0,nout:0,nmiss:0,ok:0,first:at,last:at,pc:'phone',dev,...(w&&w.lead?{lead:w.lead}:{})});
        r.n++;r.act+=n0(c.d);if(out)r.nout++;else if(miss)r.nmiss++;else r.nin++;if(n0(c.d)>0)r.ok++;r.first=Math.min(r.first,at);r.last=Math.max(r.last,at);
        if(w&&w.lead)acts.push({lead:w.lead,a:{id:'pc'+at.toString(36),ty:'call',at,by:me,out:n0(c.d)>0?'Connected':'No answer',txt:`${out?'Outgoing phone call':miss?'Missed call':'Incoming phone call'}${n0(c.d)?' · '+hms(c.d):''}`,src:'phone'}});});}
    if(st.usage){const to=Math.min(Date.now(),days[days.length-1][1][1]);const U=phJ('usage',phTok(),String(from),String(to),wj)||[];
      U.forEach(u=>{const s=n0(u.s),e=n0(u.e);if(!(e>s))return;days.forEach(([d,w])=>{const a=Math.max(s,w[0]),b=Math.min(e,w[1]);if(b<=a)return;
        const id=`${me}_${d}_p${phHash(u.p)}`;const r=recs[id]||(recs[id]={user:me,name:ME.name||'',date:d,app:String(u.l||u.p).slice(0,60),file:'',pkg:String(u.p).slice(0,120),act:0,idle:0,first:a,last:b,pc:'phone',dev});
        r.act+=Math.round((b-a)/1000);r.first=Math.min(r.first,a);r.last=Math.max(r.last,b);});});}
    const list=Object.entries(recs).filter(([id,r])=>{const o=(D.worklog||[]).find(x=>x.id===id);return !o||o.act!==r.act||o.n!==r.n||o.file!==r.file;}).map(([id,r])=>['worklog',id,{...r,at:Date.now()}]);
    if(list.length){await dbBatch(list);list.forEach(([,id,r])=>{const i=(D.worklog||[]).findIndex(x=>x.id===id);if(i>=0)D.worklog[i]={...r,id};else (D.worklog=D.worklog||[]).push({...r,id});});}
    let nw=0;acts.sort((a,b)=>b.a.at-a.a.at);for(const x of acts){if(nw>=200)break;   /* newest first, up to 200 a send */ const l=(D.leads||[]).find(y=>y.id===x.lead);if(!l||l['act_'+x.a.id]||(Array.isArray(l.acts)&&l.acts.some(y=>y&&y.id===x.a.id)))continue;
      if(typeof crmActs==='function'&&crmActs(l).some(y=>y&&y.src==='tap'&&y.by===me&&Math.abs(n0(y.at)-x.a.at)<5*60e3))continue;   // already saved from the call result card
      nw++;
      const up={['act_'+x.a.id]:x.a,...(!l.contacted&&x.a.out==='Connected'?{contacted:x.a.at}:{})};   // quietly, no toast per call
      try{await db.doc('leads/'+l.id).update(up);Object.assign(l,up);try{CRM_M.m.delete(l);}catch(_){}}catch(_){}}   // quietly: no toast, never switches the app to view-only
    try{localStorage.setItem('bm-ph-sync:'+me,String(Date.now()));}catch(_){}
    if(why==='now')toast(list.length?`Phone data sent — ${list.length} item${list.length===1?'':'s'} updated`:'Phone data is up to date');
    if(S.view==='worktime'&&typeof refresh==='function')refresh();
  }catch(e){if(why==='now')toast('Could not send phone data — '+(e&&e.message||'try again'));}finally{PH.busy=false;}}
if(BP){setInterval(()=>{try{phSync('auto');}catch(_){}},10*60e3);setTimeout(()=>{try{phSync('auto');}catch(_){}},9000);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')setTimeout(()=>{try{phStatusRefresh();phSync('auto');}catch(_){}},1500);});}
function phStatusRefresh(){if(S.view==='worktime'&&typeof render==='function'&&!document.querySelector('#layer .drawer'))render();}
/* the notice the person agrees to before anything is read */
function phConsent(){const c=orgName();document.getElementById('layer').innerHTML=`<div class="drawer"><div class="pane"><div class="pane-h"><h2>${ico('smartphone')} Phone use at ${esc(c)}</h2><button type="button" class="btn ghost" data-close aria-label="Close">${ico('x')}</button></div>
  <div class="pane-b"><p><b>${esc(c)}</b> records how this company phone is used during <b>working hours</b> (${esc(hrCfg().start||'09:30')}–${esc(hrCfg().end||'18:30')} on working days):</p>
   <ul><li><b>Calls:</b> number of calls, talk time, missed calls. Calls with leads, clients, vendors and the team show their name; any other number is kept only as “Other number ••1234”.</li>
   <li><b>Phone use:</b> how long each app was on screen (for example WhatsApp 40 min, BuildMitr 1 h).</li></ul>
   <p>Not recorded: what is said, messages, photos, contacts, locations, anything outside working hours or on holidays.</p>
   <p class="code">You can see your own record in BuildMitr → Staff work time. You can stop any time by removing the two permissions in Android settings; ask your admin if you have questions.</p>
  </div><div class="pane-f"><button type="button" class="btn pri" data-phagree>${ico('check')}<span>I agree — continue</span></button><button type="button" class="btn ghost" data-close>Not now</button></div></div></div>`;}
function phSetupCard(){if(!BP)return '';const st=phStat(),c=phCons(),on=phOn();const last=+(localStorage.getItem('bm-ph-sync:'+ME.id)||0);
  if(!on)return `<div class="note">${ico('smartphone')}<span>This is the BuildMitr Phone app. Phone calls and phone use are not switched on for ${esc(orgName())} — your admin can switch them on in Staff work time.</span></div>`;
  return `<div class="box"><div class="box-h">${ico('smartphone')}<h2>This phone</h2><span class="pill ${c&&st.calls&&st.usage?'p-green':'p-amber'}">${c&&st.calls&&st.usage?'Recording':'Needs setup'}</span></div><div class="inst-b">
   ${!c?`<p>Read and agree to the notice first.</p><button type="button" class="btn pri" data-phcons>${ico('file-text')}<span>Read the notice</span></button>`:`
   <div class="srow" style="padding:0;border:0;gap:8px;flex-wrap:wrap"><span class="pill ${st.calls?'p-green':'p-grey'}">Calls ${st.calls?'✓':'— not allowed'}</span>${st.calls?'':`<button type="button" class="btn sm" data-phask="calls">${ico('phone')}<span>Allow call log</span></button><button type="button" class="btn sm ghost" data-phask="settings" title="If Allow does nothing: App info → Permissions → Call logs → Allow (on Android 13+ first ⋮ → Allow restricted settings)">App settings</button>`}
   <span class="pill ${st.usage?'p-green':'p-grey'}">App use ${st.usage?'✓':'— not allowed'}</span>${st.usage?'':`<button type="button" class="btn sm" data-phask="usage">${ico('smartphone')}<span>Allow usage access</span></button>`}
   <button type="button" class="btn sm ghost" data-phnow>${ico('refresh-cw')}<span>Send now</span></button></div>
   <p class="code" style="margin-top:8px">${last?'Last sent '+esc(new Date(last).toLocaleString(LOC(),{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})):'Not sent yet'} · sent by itself every 10 minutes while BuildMitr Phone is open. Open it at least once a week (the phone keeps about 7 days).${st.usage?'':' For usage access: find “BuildMitr Phone” in the list and switch it on, then come back.'}</p>`}</div></div>`;}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-phcons],[data-phagree],[data-phask],[data-phnow],#phToggle,#phShare');if(!b)return;
  if(b.dataset.phcons!==undefined){phConsent();return;}
  if(b.dataset.phagree!==undefined){try{if(BP&&phTok())BP.agree(phTok(),'1');}catch(_){}const ok=await alSave({phCons:{at:Date.now(),day:today(),ver:PH.ver,dev:String((phStat().model)||'')}},'Thank you — now allow the two permissions');if(ok){closeLayer();render();}return;}
  if(b.dataset.phask){try{BP[{calls:'askCalls',usage:'askUsage',settings:'openSettings'}[b.dataset.phask]]();}catch(_){}return;}
  if(b.dataset.phnow!==undefined){phSync('now');return;}
  if(b.id==='phToggle'){const on=!orgMain().phoneTrack;if(on&&!wtOn()){toast('Switch on work time recording first');return;}
    if(await write(()=>db.doc('org/main').update({phoneTrack:on}),on?'Phone calls & phone use switched on':'Phone calls & phone use switched off')){const m=(D.org||[]).find(o=>o.id==='main');if(m)m.phoneTrack=on;render();}return;}
  if(b.id==='phShare'){shareSheet('BuildMitr Phone',`Hello team,\n\n${orgName()} records calls and phone use on company Android phones during working hours (call counts and talk time, time in each app — never what is said or written).\n\n1. On the company phone, download and install: ${PH_APK}\n   (allow "Install unknown apps" for Chrome when asked)\n2. Open BuildMitr Phone and sign in with your email and code (Google sign-in does not work inside this app).\n3. Read the notice, tap I agree, and allow Call log and Usage access.\n4. Open BuildMitr Phone at least once a day.\n\nYou can see your own record in BuildMitr → Staff work time.\n\n— ${ME.name||orgName()}`);return;}});
const PH_APK='https://github.com/Buildmitr/buildmitr_1/releases/download/phone-latest/BuildMitr-Phone.apk';
function phAdminBox(){if(!(isAdmin()||S.demo))return '';const on=!!orgMain().phoneTrack,ready=wtOn();
  return `<div class="box"><div class="box-h">${ico('smartphone')}<h2>Phone calls & phone use</h2><span class="pill ${on?'p-green':'p-grey'}">${on?'On':'Off'}</span></div><div class="inst-b">
   <p>On <b>company Android phones</b> with the <b>BuildMitr Phone</b> app: number of calls, talk time and missed calls (leads, clients, vendors and team by name — any other number only as ••1234), and the time in each app, during <b>working hours</b> only. Calls with leads also go on the lead’s timeline. Each person agrees to a notice first.</p>
   <p class="code">iPhones cannot share this (Apple does not allow it). On every phone, calls made with BuildMitr’s Call buttons are counted and ask for the result. Tell your staff and get their consent before switching it on (India's DPDP Act).</p>
   <div class="srow" style="padding:0;border:0"><button type="button" class="btn ${on?'warn':'pri'}" id="phToggle" ${ready||on?'':'disabled title="Switch on work time recording above first"'}>${ico(on?'x':'check')}<span>${on?'Switch off':'Switch on for '+esc(orgName())}</span></button>
    <a class="btn" href="${PH_APK}" target="_blank" rel="noopener">${ico('download')}<span>BuildMitr Phone (Android APK)</span></a>
    <button type="button" class="btn ghost" id="phShare">${ico('share-2')}<span>Send install steps to staff</span></button></div></div></div>`;}
/* ---------- the report (Staff work time page) ---------- */
const PH_PERS=/call of duty|youtube|instagram|facebook|snapchat|netflix|hotstar|prime video|jiocinema|moj|josh|sharechat|mx player|spotify|game|pubg|bgmi|free fire|candy|ludo|dream11|my11circle|telegram|twitter|^x$|reels/i;
const PH_WORK=/buildmitr|phone|dialer|\bcalls?\b|contacts|gmail|outlook|mail|maps|camera|gallery|photos|drive|docs|sheets|slides|office|excel|word|pdf|acrobat|autocad|revit|sketchup|teams|meet|zoom|calendar|whatsapp business|files|scanner|calculator|chrome|messages|truecaller/i;
const phGroup=a=>PH_PERS.test(a)?'personal':/^whatsapp$/i.test(a)?'whatsapp':PH_WORK.test(a)?'work':'other';
const PH_GL={work:'Work apps',whatsapp:'WhatsApp',personal:'Social / video / games',other:'Other apps'},PH_GC={work:'#16a34a',whatsapp:'#22c55e',personal:'#e11d48',other:'#94a3b8'};
const isPhoneRec=r=>r&&(r.pc==='phone'||r.app==='Phone call');
function phRecs(){const [a,b]=wtRange();const all=(D.worklog||[]).filter(r=>isPhoneRec(r)&&r.date>=a&&r.date<=b);return isAdmin()||S.demo?all:all.filter(r=>r.user===ME.id);}
function phSum(rs){const o={n:0,talk:0,nin:0,nout:0,nmiss:0,known:0,lead:0,use:0,apps:{},g:{work:0,whatsapp:0,personal:0,other:0},days:new Set(),btn:0};
  rs.forEach(r=>{if(r.app==='Phone call'){o.n+=n0(r.n);o.talk+=n0(r.act);o.nin+=n0(r.nin);o.nout+=n0(r.nout);o.nmiss+=n0(r.nmiss);if(r.kind&&r.kind!=='Other')o.known+=n0(r.n);if(r.kind==='Lead')o.lead+=n0(r.n);if(r.pc==='call button')o.btn+=n0(r.n);}
    else{o.use+=n0(r.act);o.apps[r.app]=(o.apps[r.app]||0)+n0(r.act);o.g[phGroup(r.app)]+=n0(r.act);}o.days.add(r.date);});return o;}
const phBar=o=>{const segs=Object.keys(PH_GL).map(k=>[k,o.g[k]]).filter(x=>x[1]>0);return segs.length?`<div class="wt-bar" role="img" aria-label="${segs.map(([k,v])=>`${PH_GL[k]} ${hm(v)}`).join(', ')}">${segs.map(([k,v])=>`<i style="flex:${v};background:${PH_GC[k]}" title="${esc(PH_GL[k])}: ${hm(v)}"></i>`).join('')}</div>`:'<span class="code">—</span>';};
const phLeg=()=>`<div class="wt-leg">${Object.keys(PH_GL).map(k=>`<span><i style="background:${PH_GC[k]}"></i>${esc(PH_GL[k])}</span>`).join('')}</div>`;
function phTable(){const rs=phRecs();if(!rs.length)return '';const by={};rs.forEach(r=>(by[r.user]=by[r.user]||[]).push(r));
  const ppl=Object.keys(by).map(u=>({u,name:wtWho(u),o:phSum(by[u])})).sort((x,y)=>y.o.n-x.o.n||y.o.use-x.o.use);
  return `<div class="box"><div class="box-h">${ico('smartphone')}<h2>Phone calls & phone use</h2><span class="code">working hours</span></div>${phLeg()}
   <div class="tbl-wrap"><table class="wt-t"><thead><tr><th>Staff</th><th class="num">Calls</th><th class="num">Talk time</th><th class="num">Out / In / Missed</th><th class="num">With leads</th><th class="num">Known contacts</th><th class="num">Phone screen time</th><th style="min-width:180px">Where the phone time went</th><th>Top apps</th></tr></thead>
   <tbody>${ppl.map(({u,name,o})=>{const top=Object.entries(o.apps).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,v])=>`${esc(k)} ${hm(v)}`).join(', ');
     return `<tr class="wt-row" data-wtp="${esc(u)}" tabindex="0"><td><b>${esc(name)}</b></td><td class="num">${o.n}</td><td class="num">${hms(o.talk)}</td><td class="num">${o.nout} / ${o.nin} / <span style="color:${o.nmiss?'var(--red-ink)':'inherit'}">${o.nmiss}</span></td><td class="num">${o.lead}</td><td class="num">${o.n?Math.round(o.known/o.n*100)+'%':'—'}</td><td class="num">${o.use?hm(o.use):'—'}</td><td>${phBar(o)}</td><td class="code">${top||'—'}</td></tr>`;}).join('')}</tbody></table></div>
   <div class="srow"><span class="code">Calls and app time from the BuildMitr Phone app on company Android phones, plus calls made with BuildMitr’s Call buttons on other phones (no talk time for those). Tap a name for each day.</span></div></div>`;}
function phPerson(u){const rs=phRecs().filter(r=>r.user===u);if(!rs.length)return '';const o=phSum(rs);
  const calls=rs.filter(r=>r.app==='Phone call').sort((a,b)=>b.date.localeCompare(a.date)||n0(b.n)-n0(a.n));
  const apps=Object.entries(o.apps).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);
  return `<div class="box"><div class="box-h">${ico('phone')}<h2>Calls</h2><span class="code">${o.n} calls · talk ${hms(o.talk)} · missed ${o.nmiss}</span></div>${calls.length?`<div class="tbl-wrap"><table class="wt-t"><thead><tr><th>Day</th><th>With</th><th class="num">Calls</th><th class="num">Out / In / Missed</th><th class="num">Talk time</th><th>First – last</th></tr></thead><tbody>
    ${calls.slice(0,120).map(r=>`<tr><td>${esc(fd(r.date))}</td><td>${r.lead&&(D.leads||[]).some(l=>l.id===r.lead)?`<b>${esc(r.file)}</b>`:esc(r.file)}</td><td class="num">${n0(r.n)}</td><td class="num">${n0(r.nout)} / ${n0(r.nin)} / ${n0(r.nmiss)}</td><td class="num">${r.pc==='call button'?'<span class="code">call button</span>':hms(r.act)}</td><td class="code">${r.first?new Date(r.first).toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'}):''} – ${r.last?new Date(r.last).toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'}):''}</td></tr>`).join('')}</tbody></table></div>`:'<div class="srow"><span class="code">No calls in these dates.</span></div>'}</div>
   ${apps.length?`<div class="box"><div class="box-h">${ico('smartphone')}<h2>Phone apps</h2><span class="code">screen time ${hm(o.use)} in working hours</span></div>${phLeg()}<div class="wt-apps">${apps.slice(0,25).map(([k,v])=>`<div><span>${esc(k)}</span><div class="prog"><i style="width:${o.use?Math.max(2,Math.round(v/o.use*100)):0}%;background:${PH_GC[phGroup(k)]}"></i></div><b>${hm(v)}</b></div>`).join('')}</div></div>`:''}`;}
/* the PC charts leave phone records out; the page gets the phone parts */
{const _r=wtRecs;wtRecs=function(){return _r().filter(r=>!isPhoneRec(r));};}
{const _v=vWorkTime;vWorkTime=function(){const h=_v(),adm=isAdmin()||S.demo,me=BP?phSetupCard():'';if((WT.tab||'time')!=='time')return h;   // not on the Log-in log tab
  if(WT.person)return h+phPerson(WT.person);
  const extra=adm?phAdminBox()+phTable():phPerson(ME.id);
  const i=h.indexOf('<div class="box"><div class="srow">');   // after the setup boxes, before the date buttons
  const csv=!wtRecs().length&&phRecs().length?`<div class="srow" style="border:0"><button type="button" class="btn sm" id="wtCsv">${ico('file-down')}<span>Phone data — Excel / CSV</span></button></div>`:'';
  return i>0?h.slice(0,i)+me+(adm?phAdminBox():'')+h.slice(i)+csv+(adm?phTable():phPerson(ME.id)):h+me+extra+csv;};}
{const _c=wtCsv;wtCsv=function(){const rs=phRecs();if(wtRecs().length)_c();if(!rs.length)return;const q=v=>{let x=String(v??'');if(/^[=+\-@\t\r]/.test(x))x="'"+x;return `"${x.replace(/"/g,'""')}"`;};   // no spreadsheet formulas from app names
  const L=[['Date','Staff','Type','With / app','Calls','Out','In','Missed','Talk / screen time (min)','First','Last','Device'].map(q).join(',')].concat(rs.slice().sort((a,b)=>(a.date+wtWho(a.user)).localeCompare(b.date+wtWho(b.user))).map(r=>[r.date,wtWho(r.user),r.app==='Phone call'?'Call':'Phone app',r.app==='Phone call'?r.file:r.app,n0(r.n)||'',n0(r.nout)||'',n0(r.nin)||'',n0(r.nmiss)||'',Math.round(n0(r.act)/60),r.first?new Date(r.first).toLocaleTimeString('en-IN'):'',r.last?new Date(r.last).toLocaleTimeString('en-IN'):'',r.dev||r.pc||''].map(q).join(',')));
  const [a,b]=wtRange();setTimeout(()=>saveFile(`Phone calls and use ${a}${a!==b?' to '+b:''}.csv`,new Blob(['\ufeff'+L.join('\r\n')],{type:'text/csv'})),wtRecs().length?900:0);};}
/* the BuildMitr Phone app opens straight on the setup the first time */
if(BP)setTimeout(()=>{try{if(S.ready&&!S.demo&&phOn()&&!phCons()&&canView('worktime')&&['dashboard','myday','home'].includes(S.view)&&!document.querySelector('#layer .drawer')){S.view='worktime';render();}}catch(_){}},6000);
/* files made by the page (reports, CSV) go to Downloads/BuildMitr through the app */
if(BP&&typeof saveFile==='function'){const _sf=saveFile;saveFile=async function(name,blob){if(!phTok()||!BP.save)return _sf(name,blob);try{const b64=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]||'');r.onerror=no;r.readAsDataURL(blob);});
  const where=BP.save(phTok(),String(name||'File'),blob.type||'application/octet-stream',b64);if(!where)throw 0;}catch(_){return _sf(name,blob);}};}
window.phApi={phSync,phDir,phWho,last10,mask,phWin,phSum};
})();
