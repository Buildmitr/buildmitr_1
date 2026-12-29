/* BuildMitr — lead CRM extras.
   Ideas taken from open-source CRMs: Frappe CRM (owner + assignment rules, first-reply SLA, Hot/Warm/Cold, call logs,
   saved views), Mautic (lead score points), EspoCRM / ERPNext (win % per stage, expected close date, weighted forecast),
   Krayin (activity timeline). Everything is kept on the lead record itself (acts, owner, score inputs) and in the
   company layout (ui.leadRules), so the server needs no new collections. */
const CRM={view:'',busy:false,base:[]};
try{CRM.view=localStorage.getItem('bm-lview')||'';}catch(_){}
const CRM_START=['Immediately','Within 1 month','1–3 months','3–6 months','6–12 months','Just exploring'];
const CRM_FACING=['East','West','North','South','North-East','North-West','South-East','South-West'];
const CRM_OUT=['Connected','No answer','Busy','Call back later','Switched off','Wrong number'];
const CRM_TY=[['call','phone','Call'],['wa','message-circle','WhatsApp'],['meet','users','Meeting'],['visit','map-pin','Site visit'],['email','send','Email'],['note','notebook-pen','Note'],['task','list-checks','Task']];
const CRM_TALK=new Set(['wa','meet','visit','email']);   // a call counts as a reply only when it connected
/* leads that came in before the reply limit existed are never counted as overdue */
const CRM_SLA0=new Date('2026-12-29T00:00:00+05:30').getTime();
const CRM_RULES0={assign:'off',who:[],since:0,slaOn:true,slaSince:0,sla:60,from:'09:30',to:'19:00',days:[1,2,3,4,5,6],hot:60,warm:35,prob:{}};
const crmRules=()=>{const r=Object.assign({},CRM_RULES0,(typeof UIC==='function'&&UIC().leadRules)||{});
  const num=(v,d)=>v!==''&&v!==null&&v!==undefined&&isFinite(+v)?+v:d;
  r.who=Array.isArray(r.who)?r.who:[];r.days=Array.isArray(r.days)&&r.days.length?r.days.map(Number):[0,1,2,3,4,5,6];r.sla=Math.max(5,Math.min(2880,num(r.sla,60)));
  r.hot=Math.max(1,Math.min(100,num(r.hot,60)));r.warm=Math.max(0,Math.min(r.hot-1,num(r.warm,35)));r.prob=r.prob&&typeof r.prob==='object'?r.prob:{};
  if(!/^\d{2}:\d{2}$/.test(r.from)||!/^\d{2}:\d{2}$/.test(r.to)||r.to<=r.from){r.from=CRM_RULES0.from;r.to=CRM_RULES0.to;}
  r.slaSince=typeof S==='object'&&(S.demo||S.web&&!S.cloud)?0:(+r.slaSince||CRM_SLA0);return r;};
const crmDone=l=>['Won','Lost'].includes(l&&l.stage);
const crmPh=p=>{const d=String(p||'').replace(/\D/g,'');return d.length>10?d.slice(-10):d;};
const crmT=ms=>{if(!ms)return '—';const d=new Date(ms);return `${fd(isoDate(d))}, ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;};
const crmDur=min=>{min=Math.round(Math.abs(min));return min<60?min+' min':min<1440?Math.floor(min/60)+' h'+(min%60?' '+(min%60)+' min':''):Math.round(min/1440)+' day'+(Math.round(min/1440)===1?'':'s');};
/* activities: each one is its own field (act_<id>) so two people logging at once never overwrite each other; older leads may also have an acts list */
const crmActs=l=>{if(!l)return [];const out=Array.isArray(l.acts)?l.acts.filter(a=>a&&a.at&&!l['act_'+a.id]):[];for(const k in l)if(k.slice(0,4)==='act_'&&l[k]&&l[k].at)out.push(l[k]);return out;};
/* per-lead memo, dropped every 15 s, when the rules change or when a lead object changes (records are replaced on every sync) */
const CRM_M={t:0,k:'',m:new WeakMap(),v:null,vm:null};
function crmMemo(l){const now=Date.now(),rk=JSON.stringify((typeof UIC==='function'&&UIC().leadRules)||{})+'|'+((typeof UIC==='function'&&UIC().leadStages)||'');
  if(now-CRM_M.t>15000||rk!==CRM_M.k){CRM_M.t=now;CRM_M.k=rk;CRM_M.m=new WeakMap();}let o=CRM_M.m.get(l);if(!o){o={};CRM_M.m.set(l,o);}return o;}
function crmVisits(id){if(CRM_M.v!==D.visits){CRM_M.v=D.visits;CRM_M.vm=new Map();(D.visits||[]).forEach(v=>{if(!v||!v.lead)return;const a=CRM_M.vm.get(v.lead)||[];a.push(v);CRM_M.vm.set(v.lead,a);});}return CRM_M.vm.get(id)||[];}

/* ---------- score (0–100) and Hot / Warm / Cold ---------- */
function crmScore(l){if(!l)return {s:0,why:[]};const mo=crmMemo(l);if(!mo.sc)mo.sc=crmScore0(l);return mo.sc;}
function crmScore0(l){const why=[],add=(p,t)=>{if(p)why.push([p,t]);};
  const b=+l.budget||0;add(b>=1e7?25:b>=5e6?20:b>=2e6?14:b>=5e5?8:b>0?4:0,'Budget');
  const st={'Immediately':20,'Within 1 month':18,'1–3 months':14,'3–6 months':8,'6–12 months':4,'Just exploring':0}[l.start];add(st===undefined?5:st,l.start?'Wants to start: '+l.start:'Start time not asked yet');
  const L=leadOpen(),i=L.indexOf(l.stage||L[0]);add(l.stage==='Won'?25:i>0?Math.round(i/Math.max(1,L.length-1)*25):0,'Stage reached');
  add({'Referral':10,'Architect':10,'Walk-in':8,'Expo / event':6,'Instagram':4,'Website':4,'Google':4,'YouTube':4,'WhatsApp':4,'Facebook ads':3,'Phone call':4}[l.source]||0,'Source: '+(l.source||'—'));
  const A=crmActs(l),now=Date.now(),recent=A.filter(a=>now-a.at<14*864e5&&a.ty!=='note'&&a.ty!=='task'&&!(a.ty==='call'&&a.out&&a.out!=='Connected')).length;add(Math.min(10,recent*3),'Talked in the last 2 weeks');
  add(l.qn?5:0,'Filled the questionnaire');
  add([l.place,l.size,l.need,l.phone].every(Boolean)?5:0,'Site, size and need known');
  add(crmVisits(l.id).some(v=>v.status==='Done')?5:0,'Site visit done');
  const last=Math.max(+l.at||0,+l.contacted||0,...A.map(a=>+a.at||0));if(last&&now-last>30*864e5&&!crmDone(l))add(-10,'No contact for 30+ days');
  if(l.follow&&!crmDone(l)&&l.follow<addDays(today(),-7))add(-5,'Follow-up a week overdue');
  let s=Math.max(0,Math.min(100,why.reduce((x,w)=>x+w[0],0)));if(l.dnc==='Yes'){s=0;why.push([0,'Do not contact']);}
  return {s,why};}
function crmTemp(l){if(!l||l.dnc==='Yes')return 'Cold';if(['Hot','Warm','Cold'].includes(l.temp))return l.temp;const r=crmRules(),s=crmScore(l).s;return s>=r.hot?'Hot':s>=r.warm?'Warm':'Cold';}
const CRM_TC={Hot:'p-red',Warm:'p-amber',Cold:'p-blue'};
function crmBadge(l){if(!l||crmDone(l))return '';const t=crmTemp(l),s=crmScore(l).s;
  return `<span class="pill ${CRM_TC[t]||'p-grey'}" title="Lead score ${s} of 100${['Hot','Warm','Cold'].includes(l.temp)?' — set by hand':''}">${t==='Hot'?'🔥 ':''}${t} ${s}</span>${l.owner?` <span class="code" title="Lead owner">${esc(nm(l.owner))}</span>`:''}`;}
function crmScoreCell(l){if(!l)return '';if(l.stage==='Won')return '<span class="pill p-green">Won</span>';if(l.stage==='Lost')return '<span class="code">—</span>';
  const t=crmTemp(l);return `<span class="pill ${CRM_TC[t]||'p-grey'}">${t==='Hot'?'🔥 ':''}${t} ${crmScore(l).s}</span>`;}

/* ---------- win chance and weighted value ---------- */
function crmProbDef(st){const r=crmRules();if(st==='Won')return 100;if(st==='Lost')return 0;const v=r.prob[st];if(v!==undefined&&v!==''&&isFinite(+v))return Math.max(0,Math.min(100,+v));
  const L=leadOpen(),i=Math.max(0,L.indexOf(st));return Math.round(10+i/Math.max(1,L.length-1)*70);}
function crmProb(l){if(!l)return 0;if(crmDone(l))return l.stage==='Won'?100:0;if(l.prob!==undefined&&l.prob!==null&&l.prob!==''&&isFinite(+l.prob))return Math.max(0,Math.min(100,+l.prob));return crmProbDef(lstOf(l));}
const crmWeighted=l=>(+l.budget||0)*crmProb(l)/100;

/* ---------- first reply within working hours ---------- */
function crmWorkAdd(t,min){const r=crmRules();const [fh,fm]=r.from.split(':').map(Number),[th,tmn]=r.to.split(':').map(Number);let d=new Date(t);
  for(let g=0;g<400&&min>0;g++){const s=new Date(d);s.setHours(fh,fm,0,0);const e=new Date(d);e.setHours(th,tmn,0,0);
    if(!r.days.includes(d.getDay())||d>=e){d=new Date(d);d.setDate(d.getDate()+1);d.setHours(fh,fm,0,0);continue;}
    if(d<s)d=s;const av=(e-d)/6e4;if(min<=av)return d.getTime()+min*6e4;min-=av;d=new Date(e);d.setDate(d.getDate()+1);d.setHours(fh,fm,0,0);}
  return d.getTime();}
function crmReplied(l){if(!l)return 0;if(l.contacted)return +l.contacted;const a=crmActs(l).filter(a=>CRM_TALK.has(a.ty)||a.ty==='call'&&a.out==='Connected').sort((x,y)=>x.at-y.at)[0];return a?a.at:0;}
/* k: ok | late | due | over | na */
function crmSla(l){if(!l)return {k:'na'};const mo=crmMemo(l);if(!mo.sla)mo.sla=crmSla0(l);if(mo.sla.k==='due'||mo.sla.k==='over'){const left=(mo.sla.due-Date.now())/6e4;return {...mo.sla,k:left<0?'over':'due',left};}return mo.sla;}
function crmSla0(l){const r=crmRules();if(!r.slaOn||!l.at||+l.at<r.slaSince)return {k:'na'};const due=crmWorkAdd(+l.at,r.sla),rep=crmReplied(l);
  if(rep)return {k:rep<=due?'ok':'late',due,rep,min:(rep-l.at)/6e4};
  if(crmDone(l)||l.dnc==='Yes'||lstOf(l)!==LST()[0])return {k:'na',due};   // moved on before a reply was logged: no time to show
  const left=(due-Date.now())/6e4;return {k:left<0?'over':'due',due,left};}
function crmReplyCell(l){const x=crmSla(l);
  if(x.k==='ok')return `<span class="code" title="Replied ${crmT(x.rep)}">✓ ${crmDur(x.min)}</span>`;
  if(x.k==='late')return `<span class="code" style="color:var(--amber-ink,#9a6700)" title="Replied ${crmT(x.rep)}, after the time limit">Late · ${crmDur(x.min)}</span>`;
  if(x.k==='due')return `<span class="pill p-amber" title="Reply by ${crmT(x.due)}">Reply in ${crmDur(x.left)}</span>`;
  if(x.k==='over')return `<span class="pill p-red" title="Should have been replied by ${crmT(x.due)}">Overdue ${crmDur(-x.left)}</span>`;
  return '<span class="code">—</span>';}

/* ---------- owner and assignment rules ---------- */
function crmPick(extra){const r=crmRules();if(r.assign==='off')return '';const ids=r.who.filter(id=>(D.members||[]).some(m=>m.id===id));if(!ids.length)return '';
  const L=(D.leads||[]).concat(extra||[]);
  if(r.assign==='least'){const open=id=>L.filter(l=>l.owner===id&&!crmDone(l)).length;return ids.slice().sort((a,b)=>open(a)-open(b)||ids.indexOf(a)-ids.indexOf(b))[0];}
  const last=id=>Math.max(0,...L.filter(l=>l.owner===id).map(l=>+l.asgAt||+l.at||0));return ids.slice().sort((a,b)=>last(a)-last(b)||ids.indexOf(a)-ids.indexOf(b))[0];}
function crmOnNewLead(body){if(!body)return body;if(!body.owner){const p=crmPick();if(p){body.owner=p;body.asgAt=Date.now();}}if(!body.temp)delete body.temp;return body;}
/* leads that came in another way (questionnaire, phone, import) get an owner from whoever has the app open and may edit leads */
async function crmAutoAssign(){const r=crmRules();if(CRM.busy||r.assign==='off'||!r.since||!S.ready||S.demo||typeof CANW0==='undefined'||!CANW0)return;
  if(typeof canEditView==='function'&&!canEditView('leads'))return;
  /* one device does it: an admin, or the first person on the list; anyone else who can edit leads steps in after 10 minutes */
  const first=isAdmin()||ME.id===r.who.filter(id=>(D.members||[]).some(m=>m.id===id)).sort()[0],wait=first?90e3:600e3,now=Date.now();
  const L=(D.leads||[]).filter(l=>!l.owner&&!crmDone(l)&&l.dnc!=='Yes'&&(+l.at||0)>=r.since&&now-(+l.at||0)>=wait).sort((a,b)=>(a.at||0)-(b.at||0)).slice(0,20);if(!L.length)return;
  CRM.busy=true;const given=[];
  try{for(const l0 of L){const l=(D.leads||[]).find(x=>x.id===l0.id);if(!l||l.owner)continue;const p=crmPick(given);if(!p)break;const at=Date.now();
      const ok=await write(()=>db.doc('leads/'+l.id).update({owner:p,asgAt:at}),null);if(!ok)break;given.push({owner:p,asgAt:at,at,stage:'New'});
      audit('assigned','leads',l.id,`${l.name} given to ${nm(p)} (assignment rule)`);}}
  finally{CRM.busy=false;}}
setInterval(()=>{try{crmAutoAssign();}catch(_){}},60000);
setTimeout(()=>{try{crmAutoAssign();}catch(_){}},8000);

/* ---------- alerts ---------- */
function crmAlerts(add){if(!canView('leads'))return;const boss=isAdmin()||['Project manager','Marketing'].includes(curRole());const t=today();
  (D.leads||[]).forEach(l=>{if(crmDone(l)||l.dnc==='Yes')return;const mine=l.owner===ME.id,x=crmSla(l);
    if(x.k==='over'&&(mine||boss&&!l.owner||boss&&isAdmin()))add('high',`Reply overdue: ${l.name}${l.owner&&!mine?' ('+nm(l.owner)+')':''} — was due ${crmT(x.due)}`,'leads','',t,'','crmsla|'+l.id);
    else if(x.k==='due'&&mine)add('med',`New lead for you: ${l.name} — reply by ${crmT(x.due)}`,'leads','',t,'','crmnew|'+l.id);
    crmActs(l).filter(a=>a.ty==='task'&&!a.done&&a.due&&a.due<=t&&(a.who||l.owner||a.by)===ME.id).forEach(a=>add(a.due<t?'high':'med',`Lead task: ${a.txt||'Task'} — ${l.name}`,'leads','',a.due,'','crmtask|'+l.id+'|'+a.id));});}

/* ---------- saved views on the Leads list ---------- */
const CRM_VIEWS=[['','All'],['mine','My leads'],['hot','Hot'],['norep','Not replied'],['over','Follow-up overdue'],['visits','Site visits this week'],['open','Open'],['nown','No owner']];
function crmWeek(){const d=new Date(today()+'T00:00:00'),dw=(d.getDay()+6)%7,a=new Date(d);a.setDate(d.getDate()-dw);const b=new Date(a);b.setDate(a.getDate()+6);return [isoDate(a),isoDate(b)];}
function crmIn(v,l){const t=today();
  switch(v){case 'mine':return l.owner===ME.id;case 'hot':return !crmDone(l)&&crmTemp(l)==='Hot';case 'norep':{const k=crmSla(l).k;return k==='due'||k==='over'||(!crmRules().slaOn&&!crmDone(l)&&!crmReplied(l)&&lstOf(l)===LST()[0]);}
    case 'over':return !crmDone(l)&&l.follow&&l.follow<t;case 'visits':{const [a,b]=crmWeek();return (D.visits||[]).some(x=>x.lead===l.id&&x.date>=a&&x.date<=b);}
    case 'open':return !crmDone(l);case 'nown':return !l.owner&&!crmDone(l);default:return true;}}
function crmViewRows(rows){CRM.base=rows;const v=CRM_VIEWS.some(x=>x[0]===CRM.view)?CRM.view:'';let out=v?rows.filter(l=>crmIn(v,l)):rows;
  if(v==='hot')out=out.map(l=>[crmScore(l).s,l]).sort((a,b)=>b[0]-a[0]).map(x=>x[1]);else if(v==='over')out=out.slice().sort((a,b)=>(a.follow||'').localeCompare(b.follow||''));
  else if(v==='norep')out=out.slice().sort((a,b)=>(crmSla(a).due||0)-(crmSla(b).due||0));return out;}
function crmChips(){const B=CRM.base||[];return `<div class="fchips crm-views" style="flex-basis:100%" role="group" aria-label="Saved views">${CRM_VIEWS.map(([k,l])=>{const c=k?B.filter(x=>crmIn(k,x)).length:B.length;
  return `<button type="button" class="fchip ${CRM.view===k?'on':''}" data-lview="${k}" aria-pressed="${CRM.view===k}">${esc(l)} <span class="code">${c}</span></button>`;}).join('')}</div>`;}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-lview]');if(!b)return;CRM.view=b.dataset.lview||'';try{localStorage.setItem('bm-lview',CRM.view);}catch(_){}render();});

/* ---------- duplicate phone warning in the lead form ---------- */
function crmDupOf(ph,selfId){const p=crmPh(ph);if(p.length<10)return null;return (D.leads||[]).find(l=>l.id!==selfId&&(crmPh(l.phone)===p||crmPh(l.phone2)===p))||null;}
function crmDupCheck(){if(typeof DRAFT!=='object'||!DRAFT||DRAFT.k!=='leads')return;const f=document.getElementById('entryForm');if(!f)return;
  ['phone','phone2'].forEach(k=>{const i=document.getElementById('f-'+k);if(!i)return;const host=i.closest('label')||i.parentNode;let w=host.querySelector('.crm-dup');
    const d=crmDupOf(i.value,DRAFT.id);if(!d){if(w)w.remove();return;}
    if(!w){w=document.createElement('div');w.className='note warn crm-dup';w.setAttribute('role','status');host.appendChild(w);}
    w.innerHTML=`${ico('alert-triangle')}<span>This number is already a lead: <b>${esc(d.name)}</b> · ${esc(d.stage||'New')}${d.owner?' · '+esc(nm(d.owner)):''}${d.at?' · added '+esc(fd(isoDate(new Date(d.at)))):''}. You can still save this as a new lead. <button type="button" class="btn sm" data-crmdup="${esc(d.id)}">Open that lead</button></span>`;});}
document.addEventListener('input',e=>{const t=e.target;if(t&&(t.id==='f-phone'||t.id==='f-phone2'))crmDupCheck();});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-crmdup]');if(!b)return;e.preventDefault();const id=b.dataset.crmdup;
  const f=document.getElementById('entryForm');if(f&&[...f.querySelectorAll('input:not([type=hidden]),textarea')].some(i=>i.type==='checkbox'?false:String(i.value||'').trim()&&i.id!=='f-phone'&&i.id!=='f-phone2'&&i.type!=='date')&&!confirm('Close this form without saving and open the other lead?'))return;closeLayer();setTimeout(()=>crmOpen(id),50);});
setInterval(()=>{if(document.getElementById('entryForm')&&typeof DRAFT==='object'&&DRAFT&&DRAFT.k==='leads'&&!CRM.dupDone){CRM.dupDone=1;crmDupCheck();}if(!document.getElementById('entryForm'))CRM.dupDone=0;},700);

/* ---------- activity timeline ---------- */
function crmCanLog(){return typeof CANW!=='undefined'&&CANW&&(typeof canEditView!=='function'||canEditView('leads'));}
function crmTimeline(l){const ev=[];
  crmActs(l).forEach(a=>ev.push({at:a.at,a}));
  ev.push({at:+l.at||0,sys:`Lead added${l.source?' from '+l.source:''}${l.by?' by '+nm(l.by):''}`,ico:'user-plus'});
  if(l.asgAt&&l.owner)ev.push({at:+l.asgAt,sys:`Given to ${nm(l.owner)}`,ico:'user'});
  if(l.contacted)ev.push({at:+l.contacted,sys:'First reply',ico:'corner-up-left'});
  if(l.wonAt)ev.push({at:+l.wonAt,sys:'Won',ico:'award'});
  crmVisits(l.id).forEach(v=>ev.push({at:crmVisitAt(v),sys:`Site visit ${String(v.status||'Scheduled').toLowerCase()}${v.place?' — '+v.place:''}${v.who?' · '+nm(v.who):''}`,ico:'map-pinned',fut:(v.date||'')>today()}));
  (D.audit||[]).filter(a=>a.col==='leads'&&a.ref===l.id&&a.action!=='assigned'&&a.action!=='logged').forEach(a=>ev.push({at:+a.at||0,sys:a.summary||a.action,ico:'history',by:a.by}));
  return ev.filter(x=>x.at).sort((a,b)=>b.at-a.at);}
function crmVisitAt(v){const m=String(v.time||'').trim().toLowerCase().match(/^(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?/);let h=10,mi=0;
  if(m){h=+m[1];mi=+(m[2]||0);if(m[3]==='pm'&&h<12)h+=12;if(m[3]==='am'&&h===12)h=0;if(h>23||mi>59){h=10;mi=0;}}
  const t=new Date((v.date||'')+'T'+String(h).padStart(2,'0')+':'+String(mi).padStart(2,'0')).getTime();return isFinite(t)?t:(+v.at||0);}
function crmActHtml(l,x){if(x.sys)return `<li class="crm-ev sys${x.fut?' fut':''}"><span class="crm-i">${ico(x.ico||'history')}</span><div><div>${esc(x.sys)}</div><div class="code">${crmT(x.at)}${x.by?' · '+esc(nm(x.by)):''}</div></div></li>`;
  const a=x.a,ty=CRM_TY.find(t=>t[0]===a.ty)||CRM_TY[5];
  return `<li class="crm-ev"><span class="crm-i">${ico(ty[1])}</span><div style="flex:1;min-width:0"><div><b>${esc(ty[2])}</b>${a.out?` <span class="pill ${a.out==='Connected'?'p-green':'p-grey'}">${esc(a.out)}</span>`:''}${a.ty==='task'?(a.done?' <span class="pill p-green">Done</span>':a.due?` <span class="pill ${a.due<today()?'p-red':'p-amber'}">Due ${esc(fd(a.due))}</span>`:''):''}</div>
    ${a.txt?`<div class="crm-txt">${esc(a.txt)}</div>`:''}<div class="code">${crmT(a.at)} · ${esc(nm(a.by))}${a.who&&a.who!==a.by?' → '+esc(nm(a.who)):''}</div></div>
    ${a.ty==='task'&&crmCanLog()?`<button type="button" class="btn sm ${a.done?'ghost':''}" data-crmtask="${esc(l.id)}|${esc(a.id)}">${a.done?'Reopen':ico('check')+'Done'}</button>`:''}</li>`;}
function crmOpen(id){const l=(D.leads||[]).find(x=>x.id===id);if(!l)return;CRM.open=id;
  const host=document.getElementById('layer');if(!host)return;
  host.innerHTML=`<div class="drawer"><div class="pane crm-pane"><div class="pane-h"><h2>${esc(l.name)}</h2><button type="button" class="btn ghost" data-close aria-label="Close">${ico('x')}</button></div><div class="pane-b" id="crmB">${crmBody(l)}</div></div></div>`;
  crmTy(CRM.ty||'call');}
function crmBody(l){const sc=crmScore(l),x=crmSla(l),p=crmProb(l),can=crmCanLog();
  const facts=[['Phone',l.phone?`<a href="tel:${esc(l.phone)}">${esc(l.phone)}</a>`:'—'],l.phone2?['2nd number',esc(l.phone2)]:null,l.email?['Email',`<a href="mailto:${esc(l.email)}">${esc(l.email)}</a>`]:null,
    ['Stage',esc(l.stage||'New')],['Owner',l.owner?esc(nm(l.owner)):'<span class="code">Not given yet</span>'],['Next follow-up',l.follow?esc(fd(l.follow)):'—'],
    ['Budget',l.budget?inr(l.budget):'—'],['Win chance',`${p}%${l.prob===undefined||l.prob===''||l.prob===null?' <span class="code">(by stage)</span>':''}`],['Weighted value',l.budget?inr(crmWeighted(l)):'—'],
    l.close?['Expected booking',esc(fd(l.close))]:null,l.start?['Wants to start',esc(l.start)]:null,l.facing||l.floors?['Plot',esc([l.facing?l.facing+' facing':'',l.floors].filter(Boolean).join(' · '))]:null,
    l.utm?['Came from link',`<code>${esc(l.utm)}</code>`]:null,l.dnc==='Yes'?['Do not contact','<b style="color:var(--red-ink)">Yes</b>']:null].filter(Boolean);
  const T=crmTimeline(l);
  return `<div class="crm-top">${crmScoreCell(l)} ${x.k!=='na'?crmReplyCell(l):''}${l.phone&&l.dnc!=='Yes'?` <a class="btn sm" href="tel:${esc(l.phone)}">${ico('phone')}Call</a><a class="btn sm" href="https://wa.me/${esc(waNum(l.phone))}" target="_blank" rel="noopener noreferrer">${ico('message-circle')}WhatsApp</a>`:''}${can?` <button type="button" class="btn sm ghost" data-edit="leads:${esc(l.id)}">${ico('pencil')}Edit</button>`:''}</div>
   <dl class="crm-facts">${facts.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${v}</dd>`).join('')}</dl>
   <details class="crm-why"><summary>Why this lead is ${crmTemp(l)} (score ${sc.s})</summary><ul>${sc.why.map(([v,t])=>`<li><span>${esc(t)}</span><b>${v>0?'+':''}${v}</b></li>`).join('')||'<li>No points yet</li>'}</ul>
    <div class="code">Hot from ${crmRules().hot}, Warm from ${crmRules().warm}. Change these in Customize app → Lead stages & rules. Set Hot / Warm / Cold by hand in Edit to override.</div></details>
   ${can&&l.dnc!=='Yes'?`<form id="crmLog" class="crm-log" data-id="${esc(l.id)}"><div class="fchips" role="group" aria-label="What happened">${CRM_TY.map(([k,i,t])=>`<button type="button" class="fchip" data-crmty="${k}">${ico(i)}${esc(t)}</button>`).join('')}</div>
     <div class="crm-row" id="crmOutW"><label class="code">Call result<select name="out">${CRM_OUT.map(o=>`<option>${esc(o)}</option>`).join('')}</select></label></div>
     <textarea name="txt" rows="2" maxlength="500" placeholder="What was said or agreed…" aria-label="Notes"></textarea>
     <div class="crm-row"><label class="code" id="crmDueW">Task due<input type="date" name="due" value="${esc(addDays(today(),1))}"></label>
      <label class="code" id="crmWhoW">For<select name="who">${(D.members||[]).map(m=>`<option value="${esc(m.id)}" ${m.id===(l.owner||ME.id)?'selected':''}>${esc(nm(m.id))}</option>`).join('')}</select></label>
      <label class="code">Next follow-up<input type="date" name="follow" value="${esc(l.follow||'')}"></label></div>
     <button type="submit" class="btn pri">${ico('plus')}Add to timeline</button></form>`:l.dnc==='Yes'?`<div class="note warn">${ico('alert-triangle')}<span>Marked “Do not contact”.</span></div>`:''}
   <h3 class="crm-h">Timeline</h3><ul class="crm-tl">${T.map(e=>crmActHtml(l,e)).join('')||'<li class="code">Nothing yet.</li>'}</ul>`;}
function crmTy(k){CRM.ty=k;document.querySelectorAll('[data-crmty]').forEach(b=>{const on=b.dataset.crmty===k;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});
  const sh=(id,v)=>{const e=document.getElementById(id);if(e)e.style.display=v?'':'none';};sh('crmOutW',k==='call');sh('crmDueW',k==='task');sh('crmWhoW',k==='task');}
function crmRefresh(){if(!CRM.open)return;const b=document.getElementById('crmB'),l=(D.leads||[]).find(x=>x.id===CRM.open);if(!b||!l)return;
  const f=document.getElementById('crmLog'),keep=f?{txt:f.txt.value,out:f.out.value,due:f.due.value,follow:f.follow.value,who:f.who.value}:null;b.innerHTML=crmBody(l);crmTy(CRM.ty||'call');
  const g=document.getElementById('crmLog');if(g&&keep){g.txt.value=keep.txt;g.out.value=keep.out;g.due.value=keep.due;g.follow.value=keep.follow;g.who.value=keep.who;}}
/* write one activity as its own field; when the lead's timeline gets big (the server keeps each record under ~50,000 characters) the oldest entries are dropped */
async function crmPutAct(id,a,extra,msg){const l=(D.leads||[]).find(x=>x.id===id);if(!l)return false;const up={['act_'+a.id]:a,...(extra||{})};
  const all=crmActs(l).filter(x=>x.id!==a.id).sort((x,y)=>x.at-y.at);let size=JSON.stringify(a).length+all.reduce((s,x)=>s+JSON.stringify(x).length,0);
  for(const x of all){if(size<30000)break;size-=JSON.stringify(x).length;up['act_'+x.id]=null;}
  if(Array.isArray(l.acts)&&l.acts.length)up.acts=l.acts.filter(x=>x&&x.id!==a.id&&up['act_'+x.id]!==null&&!l['act_'+x.id]);   // older list: keep what is not moved or dropped
  const ok=await write(()=>db.doc('leads/'+id).update(up),msg||'Saved');if(ok){Object.assign(l,up);CRM_M.m.delete(l);crmRefresh();}return ok;}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-crmty],[data-crmtask],[data-lact]');if(!b)return;const d=b.dataset;
  if(d.lact){e.preventDefault();crmOpen(d.lact);return;}
  if(d.crmty){crmTy(d.crmty);return;}
  if(d.crmtask){if(!crmCanLog()||b.disabled)return;b.disabled=true;const [id,aid]=d.crmtask.split('|');
    const l=(D.leads||[]).find(x=>x.id===id),a=l&&crmActs(l).find(x=>x.id===aid);if(a)await crmPutAct(id,{...a,done:!a.done,doneAt:a.done?null:Date.now()},null,a.done?'Task reopened':'Task done');b.disabled=false;}});
document.addEventListener('submit',async e=>{const f=e.target;if(!f||f.id!=='crmLog')return;e.preventDefault();if(!crmCanLog())return;const sb=f.querySelector('[type=submit]');if(sb.disabled)return;
  const id=f.dataset.id,l=(D.leads||[]).find(x=>x.id===id);if(!l)return;const ty=CRM.ty||'call',txt=f.txt.value.trim().slice(0,500);
  if((ty==='note'||ty==='task')&&!txt){toast(ty==='task'?'Write what needs to be done.':'Write the note first.');f.txt.focus();return;}
  const a={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),ty,at:Date.now(),by:ME.id};if(txt)a.txt=txt;
  if(ty==='call')a.out=CRM_OUT.includes(f.out.value)?f.out.value:'Connected';
  if(ty==='task'){a.due=f.due.value||today();a.who=f.who.value||l.owner||ME.id;a.done=false;}
  const extra={},fu=f.follow.value;
  if(!l.contacted&&(CRM_TALK.has(ty)||ty==='call'&&a.out==='Connected'))extra.contacted=a.at;
  if(fu&&fu!==l.follow)extra.follow=fu;else if(ty==='task'&&(!l.follow||a.due<l.follow)&&!crmDone(l))extra.follow=a.due;
  sb.disabled=true;const ok=await crmPutAct(id,a,extra,`${(CRM_TY.find(t=>t[0]===ty)||[])[2]||'Activity'} added for ${l.name}`);sb.disabled=false;
  if(ok){audit('logged','leads',id,`${l.name}: ${(CRM_TY.find(t=>t[0]===ty)||[])[2]}${a.out?' ('+a.out+')':''}${txt?' — '+txt.slice(0,80):''}`);const g=document.getElementById('crmLog');if(g)g.txt.value='';}});

/* ---------- settings: Customize app → Lead stages & rules ---------- */
function crmRulesHtml(){if(!CUS)return '';const r=Object.assign({},CRM_RULES0,CUS.leadRules||{});const who=Array.isArray(r.who)?r.who:[];const days=Array.isArray(r.days)?r.days.map(Number):CRM_RULES0.days;
  const L=CUS.leadStages&&CUS.leadStages.length?CUS.leadStages:LEAD_OPEN0;const pr=r.prob||{};
  return `<div class="box"><div class="box-h">${ico('users')}<h2>Who gets new leads</h2></div><div style="padding:0 16px 16px;display:grid;gap:10px">
    <label class="code">Assignment<select data-crmr="assign"><option value="off" ${r.assign==='off'?'selected':''}>Off — owner picked by hand</option><option value="turn" ${r.assign==='turn'?'selected':''}>In turn (round robin)</option><option value="least" ${r.assign==='least'?'selected':''}>To whoever has the fewest open leads</option></select></label>
    <div class="code">Share leads between</div><div class="crm-who">${(D.members||[]).filter(m=>!/client|sub-?contractor|vendor/i.test(String(m.role||''))).map(m=>`<label class="cus-sw"><input type="checkbox" data-crmwho="${esc(m.id)}" ${who.includes(m.id)?'checked':''}> ${esc(nm(m.id))}</label>`).join('')||'<span class="code">Add team members first.</span>'}</div>
    <div class="note">${ico('info')}<span>A lead added by hand gets its owner when it is saved. Leads from the questionnaire, phone calls and imports get one within a minute while someone who can edit leads has the app open. Leads that were there before you turned this on keep no owner — give them one in Edit.</span></div></div></div>
   <div class="box"><div class="box-h">${ico('calendar-clock')}<h2>First reply time limit</h2></div><div style="padding:0 16px 16px;display:grid;gap:10px">
    <label class="cus-sw"><input type="checkbox" data-crmr="slaOn" ${r.slaOn!==false?'checked':''}> Track how fast new leads get a first reply</label>
    <div class="crm-row"><label class="code">Reply within (minutes)<input type="number" min="5" max="2880" step="5" data-crmr="sla" value="${esc(r.sla)}"></label>
     <label class="code">Working hours from<input type="time" data-crmr="from" value="${esc(r.from)}"></label><label class="code">to<input type="time" data-crmr="to" value="${esc(r.to)}"></label></div>
    <div class="crm-who">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((d,i)=>`<label class="cus-sw"><input type="checkbox" data-crmday="${i}" ${days.includes(i)?'checked':''}> ${d}</label>`).join('')}</div>
    <div class="note">${ico('info')}<span>Only working hours count: a lead that comes in at 10 pm is due the next working morning. A first reply is a WhatsApp, meeting, site visit, email or connected call logged in the lead's timeline (or the lead moving past the first stage).</span></div></div></div>
   <div class="box"><div class="box-h">${ico('flame')}<h2>Lead score and win chance</h2></div><div style="padding:0 16px 16px;display:grid;gap:10px">
    <div class="crm-row"><label class="code">Hot from score<input type="number" min="1" max="100" data-crmr="hot" value="${esc(r.hot)}"></label><label class="code">Warm from score<input type="number" min="0" max="99" data-crmr="warm" value="${esc(r.warm)}"></label></div>
    <div class="code">Win chance for each stage (%), used for the forecast. Leave blank for the default.</div>
    <div class="crm-row">${L.map(st=>`<label class="code">${esc(st)}<input type="number" min="0" max="100" data-crmprob="${esc(st)}" value="${esc(pr[st]===undefined?'':pr[st])}" placeholder="${crmProbDefCus(st,L)}"></label>`).join('')}</div>
    <div class="note">${ico('info')}<span>Score out of 100: budget (up to 25), how soon they want to start (20), stage reached (25), source (10), talks in the last two weeks (10), questionnaire (5), details complete (5), site visit done (5); minus 10 after 30 days with no contact and minus 5 when the follow-up is a week late.</span></div></div></div>`;}
function crmProbDefCus(st,L){const i=Math.max(0,L.indexOf(st));return Math.round(10+i/Math.max(1,L.length-1)*70);}
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset||S.view!=='customize'||!CUS)return;const ds=t.dataset;
  if(ds.crmr===undefined&&ds.crmwho===undefined&&ds.crmday===undefined&&ds.crmprob===undefined)return;
  const r=CUS.leadRules=Object.assign({},CRM_RULES0,CUS.leadRules||{});
  if(ds.crmr){const k=ds.crmr;let v=t.type==='checkbox'?t.checked:t.value;if(['sla','hot','warm'].includes(k))v=Math.max(0,Math.min(k==='sla'?2880:100,Math.round(+v||0)));
    if(k==='assign'&&v!=='off'&&(r.assign==='off'||!r.since))r.since=Date.now();r[k]=v;}
  if(ds.crmwho){const s=new Set(r.who||[]);t.checked?s.add(ds.crmwho):s.delete(ds.crmwho);r.who=[...s];}
  if(ds.crmday!==undefined){const s=new Set((r.days||[]).map(Number));t.checked?s.add(+ds.crmday):s.delete(+ds.crmday);r.days=[...s].sort();}
  if(ds.crmprob){r.prob=Object.assign({},r.prob||{});if(t.value==='')delete r.prob[ds.crmprob];else r.prob[ds.crmprob]=Math.max(0,Math.min(100,Math.round(+t.value||0)));}
  if(ds.crmr==='slaOn'&&t.checked&&!r.slaSince)r.slaSince=Date.now();
  if(t.tagName==='SELECT'||t.type==='checkbox')render();else if(typeof cusDirty==='function')cusDirty();else render();});

/* ---------- dashboard sections ---------- */
function crmBars(rows,max){return rows.map(([k,v,sub])=>`<div><div class="code" style="display:flex;justify-content:space-between;gap:8px"><span>${esc(k)}</span><span>${sub}</span></div><div class="prog" style="height:10px"><i style="width:${max?Math.min(100,v/max*100):0}%"></i></div></div>`).join('');}
function crmDash(L){const t=today(),open=L.filter(l=>!crmDone(l)),money=typeof canMoney!=='function'||canMoney()||curRole()==='Marketing';
  const pipe=open.reduce((s,l)=>s+(+l.budget||0),0),wt=open.reduce((s,l)=>s+crmWeighted(l),0),hot=open.filter(l=>crmTemp(l)==='Hot').length;
  const sl=L.map(crmSla).filter(x=>x.k==='ok'||x.k==='late'),inT=sl.filter(x=>x.k==='ok').length,over=L.filter(l=>crmSla(l).k==='over').length;
  const src={};L.forEach(l=>{const k=l.source||'Unknown',o=src[k]=src[k]||{n:0,w:0,wv:0,pv:0,v:0,ok:0,sl:0,lost:0};o.n++;if(l.stage==='Won'){o.w++;o.wv+=+l.budget||0;}if(l.stage==='Lost')o.lost++;if(!crmDone(l))o.pv+=+l.budget||0;
    if((D.visits||[]).some(v=>v.lead===l.id&&v.status==='Done'))o.v++;const x=crmSla(l);if(x.k==='ok'||x.k==='late'){o.sl++;if(x.k==='ok')o.ok++;}});
  const mo=[];{const d=new Date(t.slice(0,7)+'-01T00:00:00');for(let i=5;i>=0;i--){const x=new Date(d);x.setMonth(d.getMonth()-i);mo.push(isoDate(x).slice(0,7));}}
  const ym=ms=>ms?isoDate(new Date(+ms)).slice(0,7):'';const trend=mo.map(m=>({m,n:L.filter(l=>ym(l.at)===m).length,w:L.filter(l=>l.stage==='Won'&&ym(l.wonAt||l.at)===m).length}));const tMax=Math.max(1,...trend.map(x=>x.n));
  const fc={};open.forEach(l=>{const k=l.close?l.close.slice(0,7):'~';const o=fc[k]=fc[k]||{n:0,v:0,w:0};o.n++;o.v+=+l.budget||0;o.w+=crmWeighted(l);});
  const stg=leadOpen().map(st=>{const xs=open.filter(l=>lstOf(l)===st);return {st,n:xs.length,v:xs.reduce((s,l)=>s+(+l.budget||0),0),w:xs.reduce((s,l)=>s+crmWeighted(l),0),p:crmProbDef(st)};});
  const own={};L.forEach(l=>{const k=l.owner||'';const o=own[k]=own[k]||{open:0,hot:0,norep:0,over:0,won:0,rt:[]};if(!crmDone(l)){o.open++;if(crmTemp(l)==='Hot')o.hot++;const x=crmSla(l);if(x.k==='over'||x.k==='due')o.norep++;if(l.follow&&l.follow<t)o.over++;}
    if(l.stage==='Won')o.won++;const x=crmSla(l);if(x.min!==undefined)o.rt.push(x.min);});
  const lost={};L.filter(l=>l.stage==='Lost').forEach(l=>{const k=l.lostReason||'Not given';const o=lost[k]=lost[k]||{n:0,v:0};o.n++;o.v+=+l.budget||0;});const nLost=Object.values(lost).reduce((s,o)=>s+o.n,0);
  const M=v=>money?inrShort(v):'—',pct=(a,b)=>b?Math.round(a/b*100)+'%':'—';
  const fk=Object.keys(fc).sort((a,b)=>a==='~'?1:b==='~'?-1:a.localeCompare(b));const mName=k=>k==='~'?'No date set':new Date(k+'-01T00:00:00').toLocaleString('en-IN',{month:'short',year:'numeric'});
  return `<div class="box tiles crm-tiles">${money?`<div class="tile"><b>${inrShort(pipe)}</b><span>Open pipeline (budgets)</span></div><div class="tile"><b>${inrShort(wt)}</b><span>Weighted forecast</span></div>`:''}
    <div class="tile"><b>${hot}</b><span>Hot leads open</span></div><div class="tile"><b>${sl.length?pct(inT,sl.length):'—'}</b><span>Replied within ${crmDur(crmRules().sla)}</span></div><div class="tile"><b style="${over?'color:var(--red-ink)':''}">${over}</b><span>Waiting past the reply limit</span></div></div>
  <div class="box"><div class="box-h"><h2>Sources in detail</h2><span class="code">Which channels bring bookings, not just enquiries</span></div><div class="tbl-wrap"><table><thead><tr><th>Source</th><th class="num">Leads</th><th class="num">Replied in time</th><th class="num">Site visits</th><th class="num">Won</th><th class="num">Lead → booking</th><th class="num">Lost</th>${money?'<th class="num">Won value</th><th class="num">Open pipeline</th>':''}</tr></thead>
    <tbody>${Object.entries(src).sort((a,b)=>b[1].w-a[1].w||b[1].n-a[1].n).map(([k,o])=>`<tr><td><b>${esc(k)}</b></td><td class="num">${o.n}</td><td class="num">${o.sl?pct(o.ok,o.sl):'—'}</td><td class="num">${o.v}</td><td class="num">${o.w}</td><td class="num">${pct(o.w,o.n)}</td><td class="num">${o.lost}</td>${money?`<td class="num">${o.wv?inrShort(o.wv):'—'}</td><td class="num">${o.pv?inrShort(o.pv):'—'}</td>`:''}</tr>`).join('')||`<tr><td colspan="${money?9:7}" class="code">No leads yet.</td></tr>`}</tbody></table></div></div>
  <div class="grid2">
   <div class="box"><div class="box-h"><h2>Last 6 months</h2><span class="code">New leads · won</span></div><div class="crm-trend" role="img" aria-label="New leads and bookings per month for the last six months">${trend.map(x=>`<div class="crm-mo"><div class="crm-bars"><i style="height:${x.n/tMax*100}%" title="${x.n} new leads"></i><i class="w" style="height:${x.w/tMax*100}%" title="${x.w} won"></i></div><b>${x.n}<span class="code"> · ${x.w}</span></b><span class="code">${esc(new Date(x.m+'-01T00:00:00').toLocaleString('en-IN',{month:'short'}))}</span></div>`).join('')}</div>
    <div class="code" style="padding:0 16px 12px"><span class="crm-key"></span> new leads <span class="crm-key w"></span> won</div></div>
   <div class="box"><div class="box-h"><h2>Forecast by stage</h2><span class="code">Budget × win chance</span></div><div class="tbl-wrap"><table><thead><tr><th>Stage</th><th class="num">Win %</th><th class="num">Leads</th>${money?'<th class="num">Budgets</th><th class="num">Weighted</th>':''}</tr></thead><tbody>${stg.map(s=>`<tr><td>${esc(s.st)}</td><td class="num">${s.p}%</td><td class="num">${s.n}</td>${money?`<td class="num">${s.v?inrShort(s.v):'—'}</td><td class="num"><b>${s.w?inrShort(s.w):'—'}</b></td>`:''}</tr>`).join('')}</tbody></table></div></div>
   <div class="box"><div class="box-h"><h2>Expected bookings by month</h2><span class="code">From each lead's expected booking date</span></div><div class="tbl-wrap"><table><thead><tr><th>Month</th><th class="num">Leads</th>${money?'<th class="num">Budgets</th><th class="num">Weighted</th>':''}</tr></thead><tbody>${fk.map(k=>`<tr><td>${esc(mName(k))}</td><td class="num">${fc[k].n}</td>${money?`<td class="num">${M(fc[k].v)}</td><td class="num"><b>${M(fc[k].w)}</b></td>`:''}</tr>`).join('')||'<tr><td colspan="4" class="code">No open leads.</td></tr>'}</tbody></table></div></div>
   <div class="box"><div class="box-h"><h2>Why we lose leads</h2><span class="code">${nLost} lost</span></div><div style="padding:12px 16px;display:grid;gap:8px">${crmBars(Object.entries(lost).sort((a,b)=>b[1].n-a[1].n).map(([k,o])=>[k,o.n,`${o.n} · ${pct(o.n,nLost)}${money&&o.v?' · '+inrShort(o.v):''}`]),Math.max(1,...Object.values(lost).map(o=>o.n)))||'<div class="code">No lost leads.</div>'}</div></div>
  </div>
  <div class="box"><div class="box-h"><h2>By lead owner</h2></div><div class="tbl-wrap"><table><thead><tr><th>Owner</th><th class="num">Open</th><th class="num">Hot</th><th class="num">Not replied</th><th class="num">Follow-ups late</th><th class="num">Won</th><th class="num">Avg first reply</th></tr></thead>
    <tbody>${Object.entries(own).sort((a,b)=>(a[0]==='')-(b[0]==='')||b[1].open-a[1].open).map(([k,o])=>`<tr><td><b>${k?esc(nm(k)):'<span class="code">No owner</span>'}</b></td><td class="num">${o.open}</td><td class="num">${o.hot}</td><td class="num" style="${o.norep?'color:var(--red-ink)':''}">${o.norep}</td><td class="num">${o.over}</td><td class="num">${o.won}</td><td class="num">${o.rt.length?crmDur(o.rt.reduce((s,v)=>s+v,0)/o.rt.length):'—'}</td></tr>`).join('')}</tbody></table></div></div>`;}

/* ---------- enquiry link source codes (Instagram / ads / website): ig-…, fb-…, gg-…, yt-…, wa-…, web-…, ref-… ---------- */
function crmSrcOf(s){s=String(s||'').toLowerCase();if(s==='call')return 'Phone call';if(/^ig/.test(s))return 'Instagram';if(/^fb/.test(s))return 'Facebook ads';if(/^(gg|google)/.test(s))return 'Google';if(/^yt/.test(s))return 'YouTube';
  if(/^wa/.test(s))return 'WhatsApp';if(/^web/.test(s))return 'Website';if(/^ref/.test(s))return 'Referral';if(/^(ex|expo)/.test(s))return 'Expo / event';return 'Other';}
const crmSlug=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,'').slice(0,14);
function crmCampOf(s){const m=String(s||'').toLowerCase().match(/^[a-z]+-(.+)$/);if(!m)return '';const code=m[1].replace(/[^a-z0-9]/g,'');if(!code||['bio','dm','story'].includes(code))return '';
  const hit=x=>{const g=crmSlug(x);return g&&(g===code||code.length>=g.length&&code.startsWith(g)||g.length>code.length&&code.length>=8&&g.startsWith(code));};
  const c=(D.campaigns||[]).find(c=>hit(c.code)||hit(c.name));return c?c.id:'';}

/* link maker for an ad or campaign, shown in the Enquiry link panel */
const CRM_CH=[['ig','Instagram'],['fb','Facebook ads'],['gg','Google'],['yt','YouTube'],['wa','WhatsApp'],['web','Website'],['ref','Referral'],['ex','Expo / event']];
function crmLinkCode(ch,camp){const c=(D.campaigns||[]).find(x=>x.id===camp);const code=c?(crmSlug(c.code)||crmSlug(c.name)):'';return (ch+(code?'-'+code:'')).slice(0,20);}
function crmLinkHtml(t){if(!t||typeof qnUrl!=='function')return '';CRM.lt=t;const code=crmLinkCode('ig','');
  return `<div class="qn-sec" id="crmLk"><b>Link for an ad or campaign</b>
   <div class="crm-row"><label class="code">Channel<select data-crmlk="ch">${CRM_CH.map(([k,l])=>`<option value="${k}">${esc(l)}</option>`).join('')}</select></label>
    <label class="code">Campaign<select data-crmlk="camp"><option value="">— none —</option>${(D.campaigns||[]).map(c=>`<option value="${esc(c.id)}">${esc(c.name||'Campaign')}</option>`).join('')}</select></label></div>
   <div class="qn-row"><input readonly id="crmLkOut" value="${esc(qnUrl(t,code))}" aria-label="Campaign link"><button type="button" class="btn sm" id="crmLkCopy" data-qncopy="${esc(qnUrl(t,code))}">${ico('copy')}<span>Copy</span></button></div>
   <span class="code">Each lead from this link gets the channel as its Source and the campaign filled in, so the dashboard shows cost per lead and bookings for that campaign. Links with <code>utm_source</code> and <code>utm_campaign</code> added by Facebook, Google or other ad tools work too.</span></div>`;}
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset||!t.dataset.crmlk)return;const box=document.getElementById('crmLk');if(!box||!CRM.lt)return;
  const ch=box.querySelector('[data-crmlk="ch"]').value,camp=box.querySelector('[data-crmlk="camp"]').value,u=qnUrl(CRM.lt,crmLinkCode(ch,camp));
  const o=document.getElementById('crmLkOut'),c=document.getElementById('crmLkCopy');if(o)o.value=u;if(c)c.dataset.qncopy=u;});

/* Score and First reply columns on the Leads list (only when this file loaded) */
try{if(typeof MOD==='object'&&MOD.leads)MOD.leads.extra=[{l:'Score',f:r=>crmScoreCell(r)},{l:'First reply',f:r=>crmReplyCell(r)}];}catch(_){}
