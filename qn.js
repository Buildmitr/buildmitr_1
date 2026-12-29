/* ================= BuildMitr — client questionnaire (company side) =================
   On for every organisation that uses Leads. On the Leads page:
   · "Enquiry link" — one open link for Instagram bio, DMs, Stories and the website; each person who fills it shows under Questionnaires
   · "Questionnaires" — every form filled or in progress, answers with site location, plot size and photos, "Add as lead"
   · a button on each lead — that lead's own link to send on WhatsApp; their answers come back to the same lead
   The client's page is q.html; the questions are in qbank.js; the answers and photos stay on the company's Google Drive. */
(function(){
const I={'clipboard-list':'<rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
  'instagram':'<rect width="20" height="20" x="2" y="2" rx="5"/><path d="M16 11.4A4 4 0 1 1 12.6 8 4 4 0 0 1 16 11.4z"/><path d="M17.5 6.5h.01"/>',
  'copy':'<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  'printer':'<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 9V3h12v6"/><rect width="12" height="8" x="6" y="14" rx="1"/>',
  'lock-open':'<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>',
  'mail':'<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>'};
Object.keys(I).forEach(k=>{if(!ICONS[k])ICONS[k]=I[k];});
const st=document.createElement('style');st.textContent=`
.qn-dot{display:inline-block;width:7px;height:7px;border-radius:50%;margin-left:4px;vertical-align:middle}
.qn-new{background:#d92d20}.qn-draft{background:#f79009}.qn-done{background:#12b76a}
.qn-sec{border:1px solid var(--line);border-radius:12px;padding:10px 12px;display:grid;gap:8px}
.qn-sec>b{font-size:15px}
.qn-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.qn-row input[readonly]{flex:1;min-width:180px;font-size:13px}
.qn-lab{font-size:13px;color:var(--muted);min-width:140px}
.qn-item{border:1px solid var(--line);border-radius:12px;padding:10px 12px;display:grid;gap:6px;background:var(--panel)}
.qn-item .qn-h{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.qn-item .qn-h b{flex:1;min-width:0}
.qn-ans dl{margin:0}.qn-ans dt{font-size:12.5px;color:var(--muted);margin-top:8px}.qn-ans dd{margin:2px 0 0;overflow-wrap:anywhere}
.qn-ans h3{font-size:15px;margin:14px 0 2px;padding-top:10px;border-top:1px solid var(--line)}
.qn-ans h3:first-child{border-top:0;margin-top:0;padding-top:0}
.qn-pics{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px}
.qn-pics button{border:1px solid var(--line);border-radius:8px;padding:0;background:var(--panel);width:84px;height:84px;overflow:hidden;cursor:pointer;display:grid;place-items:center;font-size:11px;color:var(--muted)}
.qn-pics img{width:100%;height:100%;object-fit:cover}
.qn-cfg label.qn-ck{display:flex;gap:8px;align-items:flex-start;font-size:14px;padding:3px 0}
.qn-cfg details{border:1px solid var(--line);border-radius:10px;padding:8px 12px}.qn-cfg summary{cursor:pointer;font-weight:600}
.qn-txt{white-space:pre-wrap;font-size:13.5px;background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:8px 10px}
.qn-big{position:fixed;inset:0;background:rgba(0,0,0,.85);z-index:9999;display:grid;place-items:center;padding:16px}.qn-big img{max-width:100%;max-height:100%;border-radius:6px}`;
document.head.appendChild(st);

const QN={list:null,at:0,busy:false,pub:'',cfg:null,box:'all',pics:{},err:''};
window.QN=QN;
/* the few helpers crm.js (Send to lead, campaign links) needs — set once qnUrl, forLead, qnOn and qnLoad exist (below) */
setTimeout(()=>{try{window.qnApi={url:qnUrl,forLead,on:qnOn,load:qnLoad};}catch(_){}},0);
const SVCN={arch:'Architecture',str:'Structural design',con:'Construction',int:'Interiors'};
const SRC={'ig-bio':'Instagram bio','ig-dm':'Instagram DM / Reels','ig-story':'Instagram Story',web:'Website',wa:'WhatsApp',link:'Sent link',call:'Phone call (AI assistant)'};
function qnOn(){try{return !!(S.cloud&&!S.demo&&CLOUD.url&&CLOUD.org&&canView('leads'));}catch(_){return false;}}   // every organisation that works with leads
const qnUrl=(t,s)=>location.origin+location.pathname.replace(/[^/]*$/,'')+'q.html#t='+t+(s?'&s='+s:'');
const layer=()=>document.getElementById('layer');
const when=ms=>ms?fd(isoDate(new Date(ms))):'—';
const stTxt=f=>f.status==='stopped'?'Link stopped':f.locked?'Closed for changes':f.status==='done'?'Submitted':f.status==='draft'?'Filling in':f.status==='open'?'Opened':f.status==='new'?'Not opened yet':f.status;
const stPill=f=>`<span class="pill ${f.status==='done'?'p-green':f.status==='draft'||f.status==='open'?'p-amber':'p-grey'}">${esc(stTxt(f))}</span>`;
const svcTxt=a=>esc((a||[]).map(k=>SVCN[k]||k).join(', '));
async function copy(t){try{await navigator.clipboard.writeText(t);toast('Copied');}catch(_){prompt('Copy this',t);}}
function openUrl(u){const mob=/Android|iPhone|iPad/i.test(navigator.userAgent);if(mob||/^mailto:/.test(u))location.href=u;else{const w=window.open(u,'_blank');if(w)try{w.opener=null;}catch(_){}}}

/* ---------- loading ---------- */
async function qnLoad(force){if(!qnOn()||QN.busy)return;if(!force&&QN.at&&Date.now()-QN.at<60000)return;QN.busy=true;
  try{const j=await gasApi('qnList',{});QN.list=j.list||[];QN.at=Date.now();QN.err='';
    if(S.view==='leads'&&!document.querySelector('#layer .drawer'))refresh();
    if(document.getElementById('qnBox'))qnBoxDraw();qnAuto();}
  catch(e){QN.err=e.message||'Could not load questionnaires';QN.at=Date.now();}finally{QN.busy=false;}}
async function qnCfgLoad(){if(QN.cfg)return QN.cfg;try{const j=await gasApi('qnCfgGet',{});QN.cfg=j.cfg||{};}catch(_){QN.cfg={};}return QN.cfg;}
const forLead=id=>(QN.list||[]).find(f=>f.lead===id&&f.status!=='stopped');
const fresh=()=>(QN.list||[]).filter(f=>f.kind==='sub'&&!f.lead&&f.status==='done'&&!(D.leads||[]).some(l=>l.qn===f.t));

/* ---------- hooks on the Leads page ---------- */
window.qnHeadBtn=function(){if(!qnOn())return '';qnLoad(false);const n=fresh().length;
  return `<button type="button" class="btn" data-qnpub>${ico('instagram')}<span>Enquiry link</span></button><button type="button" class="btn" data-qnbox>${ico('clipboard-list')}<span>Questionnaires${n?` <span class="pill p-red">${n} new</span>`:''}</span></button>`;};
window.qnIntro=function(){if(!qnOn())return '';const n=fresh().length;
  return n?`<div class="note">${ico('clipboard-list')}<span><b>${n} new enquir${n>1?'ies':'y'} from your questionnaire link.</b> Check the answers and add ${n>1?'them':'it'} as ${n>1?'leads':'a lead'}.</span><button type="button" class="btn sm pri" data-qnbox="new">Open</button></div>`:'';};
window.qnRowBtn=function(r){if(!qnOn()||!r||!r.id)return '';const f=forLead(r.id);
  return `<button type="button" class="btn sm ghost" data-qnlead="${esc(r.id)}" aria-label="Client questionnaire" title="Client questionnaire${f?' — '+stTxt(f):''}">${ico('clipboard-list')}${f?`<span class="qn-dot ${f.status==='done'?'qn-done':f.status==='draft'||f.status==='open'?'qn-draft':'qn-new'}"></span>`:''}</button>`;};

/* ---------- the open link (Instagram + website) ---------- */
async function qnPubOpen(){
  layer().innerHTML=`<div class="drawer"><div class="pane"><div class="pane-h"><h2>Enquiry link</h2><button type="button" class="btn ghost" data-close aria-label="Close">${ico('x')}</button></div><div class="pane-b" id="qnPubB"><p class="code">Getting your link…</p></div></div></div>`;
  try{if(!QN.pub){const j=await gasApi('qnPub',{orgName:orgName()});QN.pub=j.t;}}catch(e){const b=document.getElementById('qnPubB');if(b)b.innerHTML=`<div class="note">${ico('info')}<span>${esc(e.message||'Could not make the link.')}</span></div>`;return;}
  const b=document.getElementById('qnPubB');if(!b)return;const org=orgName();
  const ch=[['ig-bio','Instagram bio'],['ig-dm','Instagram DMs & Reels'],['ig-story','Instagram Stories'],['web','Website button'],['wa','WhatsApp / others']];
  const bio=`🏡 Planning your home? Tell us about your project 👇`,dm=`Hi! Thank you for reaching out to ${org} 🙏\nPlease fill this short form about your project — it takes about 5 minutes. You can add your site location, plot size and photos of designs you like:\n${qnUrl(QN.pub,'ig-dm')}\nWe will call you within 24 hours.`;
  b.innerHTML=`<div style="display:grid;gap:12px">
   <div class="note">${ico('info')}<span>Anyone with this link can fill your questionnaire — no app, no sign-in. Each person who fills it appears under <b>Questionnaires</b>, where you add them as a lead. Each link below works the same; the ending tells you where the person came from.</span></div>
   <div class="qn-sec"><b>Links</b>${ch.map(([s,l])=>`<div class="qn-row"><span class="qn-lab">${esc(l)}</span><input readonly value="${esc(qnUrl(QN.pub,s))}" aria-label="${esc(l)} link"><button type="button" class="btn sm" data-qncopy="${esc(qnUrl(QN.pub,s))}">${ico('copy')}<span>Copy</span></button></div>`).join('')}</div>${typeof crmLinkHtml==='function'?crmLinkHtml(QN.pub):''}
   <div class="qn-sec"><b>Ready text for Instagram</b>
    <span class="code">Bio line (put the "Instagram bio" link in your profile's link):</span><div class="qn-txt">${esc(bio)}</div><div><button type="button" class="btn sm" data-qncopy="${esc(bio)}">${ico('copy')}<span>Copy bio line</span></button></div>
    <span class="code">Auto-reply for DMs and Reel comments (e.g. when someone comments "HOUSE"):</span><div class="qn-txt">${esc(dm)}</div><div><button type="button" class="btn sm" data-qncopy="${esc(dm)}">${ico('copy')}<span>Copy reply</span></button></div></div>
   <div class="qn-row"><button type="button" class="btn" data-qnprev>${ico('eye')}<span>Preview the form</span></button>${isAdmin()?`<button type="button" class="btn" data-qncfg>${ico('settings')}<span>Edit questions</span></button>`:''}${isAdmin()?`<button type="button" class="btn ghost warn" data-qnpubstop style="margin-left:auto">${ico('x')}<span>Stop this link</span></button>`:''}</div></div>`;}

/* preview: the client's form inside the app, with a Close button (never leaves the app) */
function qnPreview(){const d=document.createElement('div');d.className='qn-big';d.id='qnPv';d.setAttribute('role','dialog');d.setAttribute('aria-label','Preview of the client form');
  d.innerHTML=`<div style="display:flex;flex-direction:column;gap:8px;width:min(440px,100%);height:100%"><div style="display:flex;align-items:center;gap:8px;color:#fff"><b style="flex:1">Preview — what your clients see</b><button type="button" class="btn" data-qnpvx>${ico('x')}<span>Close preview</span></button></div><iframe title="Client form preview" src="${esc(qnUrl(QN.pub)+'&pv=1')}" style="flex:1;width:100%;border:0;border-radius:12px;background:#fff"></iframe></div>`;
  d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-qnpvx]'))d.remove();});document.body.appendChild(d);}
window.addEventListener('message',e=>{if(e.origin===location.origin&&e.data&&e.data.bmq==='closePreview'){const p=document.getElementById('qnPv');if(p)p.remove();}});

/* ---------- one lead's own link ---------- */
async function qnLeadOpen(id){const l=(D.leads||[]).find(x=>x.id===id);if(!l)return;
  const f=forLead(id),org=orgName();
  let body;
  if(!QN.list){body=`<p class="code">Loading…</p>`;qnLoad(true).then(()=>{if(document.getElementById('qnLeadB'))qnLeadOpen(id);});}
  else if(!f)body=`<p>Send <b>${esc(l.name||'this client')}</b> a short questionnaire about the project — family, site location, plot size, budget, rooms, interiors and reference photos. Their answers come back here.</p>
    <button type="button" class="btn pri" data-qnmake="${esc(id)}">${ico('link')}<span>Make the questionnaire link</span></button>`;
  else{const u=qnUrl(f.t),msg=`Hello ${firstName(l.name)||''}, thank you for contacting ${org}. Please fill this short form about your project — it takes about 5 minutes, and you can add your site location, plot size and photos of designs you like:\n${u}`;
    body=`<div class="qn-row">${stPill(f)}<span class="code">${f.status==='done'?'Submitted '+when(f.updated):'Made '+when(f.created)}${f.nf?' · '+f.nf+' file'+(f.nf>1?'s':''):''}</span></div>
    <div class="qn-row"><input readonly value="${esc(u)}" aria-label="Questionnaire link"></div>
    <div class="qn-row">${l.phone?`<button type="button" class="btn pri" data-qnwa="${esc(waNum(l.phone))}" data-qnmsg="${esc(msg)}">${ico('message-circle')}<span>Send on WhatsApp</span></button>`:''}<button type="button" class="btn" data-qncopy="${esc(msg)}">${ico('copy')}<span>Copy message</span></button><button type="button" class="btn" data-qnmail="${esc(msg)}">${ico('mail')}<span>Email</span></button></div>
    <div class="qn-row">${['draft','done','open'].includes(f.status)||f.nf?`<button type="button" class="btn" data-qnans="${esc(f.t)}">${ico('eye')}<span>View answers</span></button>`:''}<button type="button" class="btn ghost" data-qnlock="${esc(f.t)}|${f.locked?0:1}">${ico(f.locked?'lock-open':'lock')}<span>${f.locked?'Allow changes again':'Close for changes'}</span></button><button type="button" class="btn ghost warn" data-qnstop="${esc(f.t)}" style="margin-left:auto">${ico('x')}<span>Stop link</span></button></div>`;}
  const old=(QN.list||[]).filter(x=>x.lead===id&&x.status==='stopped');
  if(old.length)body+=`<div class="qn-sec"><b>Earlier questionnaires</b>${old.map(x=>`<div class="qn-row"><span class="code" style="flex:1">Stopped · ${when(x.updated)}${x.nf?' · '+x.nf+' files':''}</span><button type="button" class="btn sm" data-qnans="${esc(x.t)}">${ico('eye')}<span>Answers</span></button></div>`).join('')}</div>`;
  layer().innerHTML=`<div class="drawer"><div class="pane" style="height:auto;max-height:100%;margin-top:auto"><div class="pane-h"><h2 style="flex:1;min-width:0">Questionnaire — ${esc(l.name||'')}</h2><button type="button" class="btn ghost" data-close aria-label="Close">${ico('x')}</button></div>
   <div class="pane-b" id="qnLeadB" style="display:grid;gap:12px">${body}</div></div></div>`;}

/* ---------- all forms ---------- */
function qnBoxOpen(tab){QN.box=tab||QN.box||'all';
  layer().innerHTML=`<div class="drawer"><div class="pane"><div class="pane-h"><h2>Questionnaires</h2><button type="button" class="btn ghost" data-qnreload aria-label="Refresh">${ico('refresh-cw')}</button><button type="button" class="btn ghost" data-close aria-label="Close">${ico('x')}</button></div><div class="pane-b" id="qnBox"></div></div></div>`;
  qnBoxDraw();qnLoad(true);}
function qnBoxDraw(){const b=document.getElementById('qnBox');if(!b)return;
  if(!QN.list){b.innerHTML=QN.err?`<div class="note">${ico('info')}<span>${esc(QN.err)}</span></div>`:'<p class="code">Loading…</p>';return;}
  const tabs=[['all','All'],['new','New — not a lead yet'],['done','Submitted'],['draft','Filling in'],['stopped','Stopped links']];
  const L=QN.list.filter(f=>QN.box==='stopped'?f.status==='stopped':f.status!=='stopped').filter(f=>QN.box==='new'?(f.kind==='sub'&&!f.lead):QN.box==='done'?f.status==='done':QN.box==='draft'?['draft','open','new'].includes(f.status):true);
  b.innerHTML=`<div class="qn-row" style="margin-bottom:10px">${tabs.map(([k,l])=>`<button type="button" class="fchip ${QN.box===k?'on':''}" data-qntab="${k}">${l}</button>`).join('')}</div>
   ${L.length?`<div style="display:grid;gap:8px">${L.map(f=>{const ld=f.lead&&(D.leads||[]).find(x=>x.id===f.lead);
     return `<div class="qn-item"><div class="qn-h"><b>${esc(f.name||'—')}</b>${stPill(f)}</div>
      <span class="code">${f.phone?esc(f.phone)+' · ':''}${svcTxt(f.svc)||'Services not picked yet'} · ${esc(SRC[f.src]||f.src||'Link')} · ${when(f.updated||f.created)}${f.nf?' · '+f.nf+' file'+(f.nf>1?'s':''):''}</span>
      <div class="qn-row"><button type="button" class="btn sm" data-qnans="${esc(f.t)}">${ico('eye')}<span>Answers</span></button>${ld?`<span class="code">Lead: <b>${esc(ld.name)}</b></span>`:CANW?`<button type="button" class="btn sm pri" data-qnadd="${esc(f.t)}">${ico('user-plus')}<span>Add as lead</span></button>`:''}${f.phone?`<a class="btn sm ghost" href="https://wa.me/${esc(waNum(f.phone))}" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">${ico('message-circle')}</a>`:''}</div></div>`;}).join('')}</div>`
    :`<div class="note">${ico('info')}<span>${QN.box==='all'?'No questionnaires yet. Share your <b>Enquiry link</b> on Instagram and your website, or send a lead their own link from the questionnaire button on their row.':'Nothing here.'}</span></div>`}`;}

/* ---------- answers ---------- */
function ansVal(q,d,files,t){const v=(d.a||{})[q.id];
  if(q.t==='svc')return svcTxt(d.svc);
  if(q.t==='ptype')return esc(qnPtName(v)||'');
  if(q.t==='files'){const fs=(files||{})[q.id]||[];if(!fs.length)return '';
    return `<div class="qn-pics">${fs.map(f=>`<button type="button" data-qnpic="${esc(t)}|${esc(f.id)}" title="${esc(f.name)}" aria-label="Open ${esc(f.name)}">${/^image\//.test(f.type)?(QN.pics[f.id]?`<img alt="" src="${QN.pics[f.id]}">`:`<span data-qnthumb="${esc(t)}|${esc(f.id)}">Photo</span>`):'PDF'}</button>`).join('')}</div>`;}
  if(q.t==='dims'){const x=v||{};const p=['front','back','left','right'].filter(k=>x[k]!==''&&x[k]!=null).map(k=>`${k[0].toUpperCase()+k.slice(1)} ${esc(x[k])} ft`);if(!p.length)return '';
    const n=s=>{s=parseFloat(s);return s>0?s:0;},a=n(x.front)||n(x.back),b=n(x.back)||n(x.front),c=n(x.left)||n(x.right),e=n(x.right)||n(x.left);
    return p.join(' · ')+(a&&c?` — about <b>${Math.round((a+b)/2*(c+e)/2).toLocaleString('en-IN')} sq ft</b>`:'');}
  if(q.t==='location'){const x=v||{};const out=[];
    if(x.lat!=null&&x.lng!=null)out.push(`<a href="https://www.google.com/maps?q=${encodeURIComponent(x.lat+','+x.lng)}" target="_blank" rel="noopener noreferrer">${ico('map-pin')} Pin on Google Maps</a>${x.acc?` <span class="code">(±${Math.round(x.acc)} m)</span>`:''} · <a href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(x.lat+','+x.lng)}" target="_blank" rel="noopener noreferrer">Directions</a>`);
    if(x.link&&/^https:\/\//i.test(x.link))out.push(`<a href="${esc(x.link)}" target="_blank" rel="noopener noreferrer">${ico('link')} Map link the client shared</a>`);else if(x.link)out.push(esc(x.link));
    return out.join('<br>');}
  if(Array.isArray(v))return esc(v.join(', '));
  if(v==null||v==='')return '';
  if(q.t==='month'&&/^\d{4}-\d{2}$/.test(v))return esc(new Date(v+'-01').toLocaleDateString('en-IN',{month:'long',year:'numeric'}));
  if(q.t==='date'&&/^\d{4}-\d{2}-\d{2}$/.test(v))return esc(fd(v));
  return esc(String(v)).replace(/\n/g,'<br>');}
function ansHtml(j,t){const cfg=QN.cfg||{},d=j.d||{},plan=qnPlan(d.svc||[],cfg,(d.a||{}).ptype),seen={};
  let h=plan.map(s=>{const rows=s.qs.map(q=>{seen[q.id]=1;const v=ansVal(q,d,j.files,t);return v?`<dt>${esc(q.l)}</dt><dd>${v}</dd>`:'';}).join('');return rows?`<h3>${esc(s.title)}</h3><dl>${rows}</dl>`:'';}).join('');
  const extra=Object.keys(d.a||{}).filter(k=>!seen[k]&&(d.a[k]!==''&&d.a[k]!=null));   // answers to questions no longer shown
  const lab=k=>{const c=(cfg.add||[]).find(x=>x.id===k);if(c)return c.l;for(const s of QN_BANK.sections){const q=s.qs.find(x=>x.id===k);if(q)return q.l;}return k;};
  if(extra.length)h+=`<h3>Other answers</h3><dl>${extra.map(k=>`<dt>${esc(lab(k))}</dt><dd>${esc(Array.isArray(d.a[k])?d.a[k].join(', '):typeof d.a[k]==='object'?JSON.stringify(d.a[k]):d.a[k])}</dd>`).join('')}</dl>`;
  return h||'<p class="code">No answers yet.</p>';}
async function qnAnsOpen(t){const f=(QN.list||[]).find(x=>x.t===t)||{t};
  layer().innerHTML=`<div class="drawer"><div class="pane"><div class="pane-h"><h2 style="flex:1;min-width:0">${esc(f.name||'Answers')}</h2><button type="button" class="btn ghost" data-close aria-label="Close">${ico('x')}</button></div><div class="pane-b" id="qnAnsB"><p class="code">Loading the answers…</p></div><div class="pane-f" id="qnAnsF" style="flex-wrap:wrap;justify-content:flex-end;gap:8px"></div></div></div>`;
  let j;try{await qnCfgLoad();j=await gasApi('qnRead',{t});}catch(e){const b=document.getElementById('qnAnsB');if(b)b.innerHTML=`<div class="note">${ico('info')}<span>${esc(e.message||'Could not load')}</span></div>`;return;}
  QN.cur={t,j};const b=document.getElementById('qnAnsB'),ft=document.getElementById('qnAnsF');if(!b)return;
  const ld=j.lead&&(D.leads||[]).find(x=>x.id===j.lead);
  b.innerHTML=`<div class="qn-row" style="margin-bottom:8px">${stPill(Object.assign({},f,{status:j.status,locked:j.locked}))}<span class="code">${j.phone?esc(j.phone)+' · ':''}${esc(SRC[j.src]||j.src||'')}${j.updated?' · updated '+when(j.updated):''}${ld?' · lead: <b>'+esc(ld.name)+'</b>':''}</span></div><div class="qn-ans">${ansHtml(j,t)}</div>`;
  ft.innerHTML=`<button type="button" class="btn" data-qnprint>${ico('printer')}<span>Print / PDF</span></button>${j.phone?`<a class="btn" href="https://wa.me/${esc(waNum(j.phone))}" target="_blank" rel="noopener noreferrer">${ico('message-circle')}<span>WhatsApp</span></a>`:''}<button type="button" class="btn ghost" data-qnlock="${esc(t)}|${j.locked?0:1}">${ico(j.locked?'lock-open':'lock')}<span>${j.locked?'Allow changes':'Close for changes'}</span></button>${CANW?(ld?`<button type="button" class="btn pri" data-qnfill="${esc(t)}">${ico('pencil')}<span>Fill lead details</span></button>`:j.kind==='sub'||!j.lead?`<button type="button" class="btn pri" data-qnadd="${esc(t)}">${ico('user-plus')}<span>Add as lead</span></button>`:''):''}`;
  qnThumbs();}
async function qnThumbs(){for(const el of Array.from(document.querySelectorAll('[data-qnthumb]'))){const [t,id]=el.dataset.qnthumb.split('|');if(QN.pics[id])continue;
  try{const j=await gasApi('qnThumb',{t,id});if(j.none||!j.b64){el.textContent='Photo';continue;}const bl=await (await fetch('data:image/png;base64,'+j.b64)).blob();QN.pics[id]=URL.createObjectURL(bl);
    const btn=document.querySelector(`[data-qnpic="${CSS.escape(t+'|'+id)}"]`);if(btn)btn.innerHTML=`<img alt="" src="${QN.pics[id]}">`;}catch(_){el.textContent='Photo';}}}
const OKV=/^(image\/(jpeg|png|webp|gif)|application\/pdf)$/;   // only these are shown (never SVG or web pages)
async function qnPic(t,id){const f=Object.values((QN.cur&&QN.cur.j.files)||{}).flat().find(x=>x.id===id)||{};
  try{if(QN.big)return;QN.big=1;toast('Opening…');const j=await gasApi('qnFile',{t,id});try{const tt=document.getElementById('toast');if(tt)tt.classList.remove('show');}catch(_){}const type=String(j.type||'').toLowerCase();
    if(!OKV.test(type)){toast('This file type cannot be shown here.');return;}
    const bl=new Blob([await (await fetch('data:application/octet-stream;base64,'+j.b64)).arrayBuffer()],{type}),u=URL.createObjectURL(bl);
    const d=document.createElement('div');d.className='qn-big';d.setAttribute('role','dialog');d.setAttribute('aria-label',f.name||'File');
    d.innerHTML=`<button type="button" class="btn" style="position:absolute;top:12px;right:12px" aria-label="Close">${ico('x')}<span>Close</span></button>`+(/^image\//.test(type)?`<img alt="${esc(f.name||'')}" src="${u}">`:`<iframe title="${esc(f.name||'PDF')}" src="${u}" style="width:min(1000px,100%);height:85vh;border:0;border-radius:6px;background:#fff"></iframe>`);
    d.onclick=e=>{if(e.target===d||e.target.closest('button')){d.remove();URL.revokeObjectURL(u);}};document.body.appendChild(d);}
  catch(e){toast(e.message||'Could not open the file');}finally{QN.big=0;}}
function qnPrint(){if(!QN.cur)return;const {j,t}=QN.cur;const org=orgName();
  const html=`<!doctype html><html><head><meta charset="utf-8"><title>${esc(j.name||'Questionnaire')}</title><style>body{font:13px/1.5 system-ui,sans-serif;color:#111;margin:24px}h1{font-size:20px;margin:0}h3{font-size:14px;margin:16px 0 4px;border-bottom:1px solid #ccc;padding-bottom:2px}dt{color:#555;font-size:11.5px;margin-top:6px}dd{margin:0}.qn-pics{display:flex;flex-wrap:wrap;gap:6px}.qn-pics button{border:1px solid #ccc;background:#fff;width:90px;height:90px;padding:0;overflow:hidden}.qn-pics img{width:100%;height:100%;object-fit:cover}svg{display:none}a{color:#111}</style></head><body>
   <h1>${esc(j.name||'Client')} — project questionnaire</h1><div>${esc(org)} · ${j.phone?esc(j.phone)+' · ':''}${when(j.updated)}</div>${ansHtml(j,t)}</body></html>`;
  const fr=document.createElement('iframe');fr.style.cssText='position:fixed;width:0;height:0;border:0;right:0;bottom:0';document.body.appendChild(fr);
  fr.srcdoc=html;fr.onload=()=>{try{fr.contentWindow.focus();fr.contentWindow.print();}catch(_){toast('Could not print');}setTimeout(()=>fr.remove(),60000);};}

/* ---------- making a lead from the answers ---------- */
function leadBits(j){const a=(j.d&&j.d.a)||{},svc=(j.d&&j.d.svc)||[],x=a.dims||{};
  const need=svc.includes('con')?'House construction':svc.length===1&&svc[0]==='int'?'Interiors':svc.length===1&&svc[0]==='str'?'Structural design':svc.length?'Design only':'';
  const dims=['front','left'].every(k=>x[k])?`${x.front} × ${x.left} ft`:'';
  const size=[qnPtName(a.ptype),dims||a.land||a.indsize||a.iarea||'',a.floors||a.sfloors||'',a.bhk?a.bhk+' bedrooms':a.ibhk||'',a.units||'',a.plots||''].filter(Boolean).join(', ');
  const place=String(a.addr||a.city||'').split('\n')[0].slice(0,150);
  const src=typeof crmSrcOf==='function'?crmSrcOf(j.src):/^ig-/.test(j.src||'')?'Instagram':j.src==='web'?'Website':j.src==='call'?'Phone call':'Other';
  const camp=typeof crmCampOf==='function'?crmCampOf(j.src):'',utm=String(j.src||'').replace(/[^a-z0-9_-]/gi,'').slice(0,20);
  const notes=[`${j.src==='call'?'Phone call answered by the AI assistant':'Questionnaire'}: ${a.ptype?qnPtName(a.ptype)+' — ':''}${(svc||[]).map(k=>SVCN[k]||k).join(', ')||'—'}`,a.budget?'Budget: '+a.budget:'',a.ibudget?'Interior budget: '+a.ibudget:'',a.start?'Start: '+a.start:'',a.loc&&a.loc.lat!=null?`Site pin: https://www.google.com/maps?q=${a.loc.lat},${a.loc.lng}`:a.loc&&a.loc.link?'Site map: '+a.loc.link:'',a.note||''].filter(Boolean).join('\n');
  return {name:String(a.name||j.name||'').slice(0,120),phone:String(a.phone||j.phone||''),need,size,place,src,notes,camp,utm};}
async function qnAdd(t){if(QN.adding)return;QN.adding=1;
  try{const j=(QN.cur&&QN.cur.t===t)?QN.cur.j:await gasApi('qnRead',{t});const b=leadBits(j);if(!b.name||!b.phone){toast('This form has no name or phone yet.');return;}
    const mine=(D.leads||[]).find(l=>l.qn===t),same=mine||(D.leads||[]).find(l=>l.phone&&waNum(l.phone)===waNum(b.phone));
    let id;
    if(mine)id=mine.id;   // added before, but the link to it did not reach the server
    else if(same&&confirm(`${same.name} (${same.phone}) is already a lead.\n\nOK — add these answers to ${same.name}\nCancel — add as a separate new lead`))id=same.id;
    else{const ok=await write(async()=>{const nl={name:b.name,phone:b.phone,place:b.place,need:b.need,size:b.size,source:b.src,...(b.camp?{campaign:b.camp}:{}),...(b.utm&&b.utm!=='call'?{utm:b.utm}:{}),stage:'New',follow:today(),notes:b.notes,qn:t,by:ME.id,at:Date.now()};if(typeof crmOnNewLead==='function')crmOnNewLead(nl);const ref=await db.collection('leads').add(nl);id=ref.id;},`${b.name} added as a lead`);
      if(!ok)return;}
    await gasApi('qnAttach',{t,lead:id});const f=(QN.list||[]).find(x=>x.t===t);if(f)f.lead=id;if(QN.cur&&QN.cur.t===t)QN.cur.j.lead=id;
    if(same&&id===same.id)toast(`Linked to ${same.name}`);
    if(document.getElementById('qnAnsB'))qnAnsOpen(t);else qnBoxDraw();qnLoad(true);}
  catch(e){toast(e.message||'Could not add the lead');}finally{QN.adding=0;}}
/* ---------- phone calls answered by the AI assistant: each finished call becomes a lead by itself ----------
   The lead's id comes from the call's own form (qc-<form>), so two phones open at the same time write the same lead, never two.
   A caller who is already a lead gets the call added to that lead's notes; nothing in the lead is replaced. */
const callMark=t=>'[call '+t.slice(0,8)+']';
async function qnAuto(){if(QN.auto||!qnOn()||!S.ready||!CANW0||!canEditView('leads'))return;
  QN.skip=QN.skip||{};const L=(QN.list||[]).filter(f=>f.src==='call'&&f.kind==='sub'&&f.status==='done'&&!f.lead&&!QN.skip[f.t]).slice(0,10);if(!L.length)return;QN.auto=1;let done=0;
  const fetchNow=async()=>{await db.refreshNow();await db.reloadAll();await new Promise(r=>setTimeout(r,60));};   // the server's own copy: S.ready may still mean the saved copy on this device
  const wn=p=>waNum(String(p||'').replace(/\D/g,'').replace(/^0+/,''));   // 09000000001 is the same number as 9000000001
  const okNo=j=>/^91[6-9]\d{9}$/.test(wn(leadBits(j).phone));
  const save=async(a,args,row)=>{await gasApi(a,args);db.applyRows([['leads',args.id,row]]);};   // straight to the server, never left waiting on the device
  const later=f=>{delete QN.skip[f.t];};
  try{for(const f of L){QN.skip[f.t]=1;   // a call that cannot be added (no usable number) stays under Questionnaires
      let j;try{j=await gasApi('qnRead',{t:f.t});if(!j.lead&&!okNo(j))continue;if(!j.lead)await fetchNow();}catch(e){if(e.code!=='net')continue;later(f);break;}   // no connection: next round
      if(j.lead){f.lead=j.lead;continue;}
      if(!Array.isArray(D.leads)){later(f);break;}
      const b=leadBits(j),wa=wn(b.phone);if(!/^91[6-9]\d{9}$/.test(wa))continue;
      const id='qc-'+f.t,mk=callMark(f.t),mine=D.leads.find(l=>l.id===id||l.qn===f.t||String(l.notes||'').includes(mk)),
        same=mine||D.leads.find(l=>l.phone&&wn(l.phone)===wa&&!['Won','Lost'].includes(l.stage)),notes=b.notes+'\n'+mk;let ok=true,lid=id;
      if(mine)lid=mine.id;
      else if(same){lid=same.id;const up={notes:[same.notes,'('+when(j.updated||f.updated||Date.now())+') '+notes].filter(Boolean).join('\n\n')};if(!same.follow||same.follow<today())up.follow=today();
        const {id:_,...cur}=same;try{await save('merge',{col:'leads',id:lid,patch:up},{...cur,...up});toast(`${same.name} called again — added to the lead`);}catch(e){if(e.code!=='net')continue;later(f);break;}}
      else{const o={name:b.name||'Caller '+b.phone,phone:b.phone,place:b.place,need:b.need,size:b.size,source:b.src,stage:'New',follow:today(),notes,qn:f.t,by:ME.id,at:f.created||Date.now()};if(typeof crmOnNewLead==='function')crmOnNewLead(o);try{await save('put',{col:'leads',id,data:o},o);toast(`New phone lead: ${b.name||b.phone}`);}catch(e){if(e.code!=='net')continue;later(f);break;}}
      done++;
      try{await gasApi('qnAttach',{t:f.t,lead:lid});f.lead=lid;}catch(e){if(e.code!=='net')continue;later(f);break;}}
  }finally{QN.auto=0;if(done&&S.view==='leads'&&!document.querySelector('#layer .drawer'))refresh();}}
setInterval(()=>{if(!document.hidden&&qnOn()&&S.ready)qnLoad(false);},300000);setTimeout(()=>{if(qnOn()&&S.ready)qnLoad(false);},20000);
async function qnFill(t){const j=QN.cur&&QN.cur.t===t?QN.cur.j:null;if(!j||!j.lead)return;const l=(D.leads||[]).find(x=>x.id===j.lead);if(!l)return;const b=leadBits(j),up={};
  if(!l.place&&b.place)up.place=b.place;if(!l.size&&b.size)up.size=b.size;if(!l.need&&b.need)up.need=b.need;
  if(!(j.src==='call'?/Phone call answered by the AI assistant:/:/Questionnaire:/).test(String(l.notes||'')))up.notes=[l.notes,b.notes].filter(Boolean).join('\n\n');
  if(!Object.keys(up).length){toast('The lead already has these details.');return;}
  await write(()=>db.doc('leads/'+l.id).update(up),`${l.name}: details filled from the questionnaire`);}

/* ---------- the company's own questions ---------- */
async function qnCfgOpen(){if(!isAdmin()){toast('Only the admin can change the questions.');return;}
  layer().innerHTML=`<div class="drawer"><form class="pane qn-cfg" id="qnCfgForm"><div class="pane-h"><h2>Questionnaire questions</h2><button type="button" class="btn ghost" data-close aria-label="Close">${ico('x')}</button></div><div class="pane-b" id="qnCfgB"><p class="code">Loading…</p></div>
   <div class="pane-f"><button type="button" class="btn" data-close>Cancel</button><button class="btn pri">${ico('check')}<span>Save</span></button></div></form></div>`;
  QN.cfg=null;const cfg=await qnCfgLoad();QN.ed=JSON.parse(JSON.stringify({hide:cfg.hide||[],add:cfg.add||[],title:cfg.title||'',intro:cfg.intro||'',seq:cfg.seq||0}));qnCfgDraw();}
function qnCfgDraw(){const b=document.getElementById('qnCfgB');if(!b)return;const E=QN.ed,h=new Set(E.hide);
  const secs=QN_BANK.sections;
  b.innerHTML=`<div style="display:grid;gap:12px">
   <label>Heading on the first page<input data-qnce="title" maxlength="120" value="${esc(E.title)}" placeholder="Tell us about your project"></label>
   <label>Welcome line<textarea data-qnce="intro" maxlength="600" rows="2" placeholder="Thank you for your interest in ${esc(orgName())}. This takes about 5 minutes…">${esc(E.intro)}</textarea></label>
   <div class="qn-sec"><b>Services clients can pick</b>${QN_BANK.svc.map(([k,l])=>`<label class="qn-ck"><input type="checkbox" data-qnch="svc:${k}" ${h.has('svc:'+k)?'':'checked'}><span>${esc(l)}</span></label>`).join('')}<span class="code">A service you untick is not offered, and its questions are not asked.</span></div>
   ${secs.map(s=>`<details><summary>${esc(s.title)} <span class="code">· ${s.svc==='all'?'everyone':s.svc.map(k=>SVCN[k]).join(' / ')}</span></summary>
     ${s.id!=='start'?`<label class="qn-ck"><input type="checkbox" data-qnch="sec:${s.id}" ${h.has('sec:'+s.id)?'':'checked'}><b>Ask this section</b></label>`:''}
     ${s.qs.map(q=>`<label class="qn-ck"><input type="checkbox" data-qnch="${q.id}" ${q.core?'checked disabled':h.has(q.id)?'':'checked'}><span>${esc(q.l)}${q.core?' <span class="code">(always asked)</span>':''}</span></label>`).join('')}
     ${E.add.map((c,i)=>c.sec===s.id&&!c.off?`<div class="qn-row"><span style="flex:1">${esc(c.l)} <span class="code">(${esc({text:'short answer',textarea:'long answer',chips:'pick one',multi:'pick many',yn:'yes / no',date:'date'}[c.t]||c.t)}${c.o&&c.o.length?': '+esc(c.o.join(', ')):''})</span></span><button type="button" class="btn sm ghost warn" data-qncdel="${i}">${ico('trash-2')}<span>Remove</span></button></div>`:'').join('')}
   </details>`).join('')}
   <div class="qn-sec"><b>Add your own question</b>
    <label>Section<select data-qnna="sec">${secs.map(s=>`<option value="${s.id}">${esc(s.title)}</option>`).join('')}</select></label>
    <label>Question<input data-qnna="l" maxlength="200" placeholder="e.g. Do you need a basement?"></label>
    <label>Answer type<select data-qnna="t"><option value="text">Short answer</option><option value="textarea">Long answer</option><option value="chips">Pick one (from a list)</option><option value="multi">Pick many (from a list)</option><option value="yn">Yes / No</option><option value="date">Date</option></select></label>
    <label>Choices (for pick one / pick many) — separate with commas<input data-qnna="o" maxlength="800" placeholder="e.g. Yes, No, Not sure"></label>
    <div><button type="button" class="btn" data-qncadd>${ico('plus')}<span>Add question</span></button></div></div></div>`;}

/* ---------- events ---------- */
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-qnpub],[data-qnbox],[data-qnlead],[data-qnmake],[data-qncopy],[data-qnwa],[data-qnmail],[data-qnans],[data-qnlock],[data-qnstop],[data-qnpubstop],[data-qnprev],[data-qncfg],[data-qntab],[data-qnreload],[data-qnadd],[data-qnfill],[data-qnpic],[data-qnprint],[data-qncdel],[data-qncadd]');
  if(!b)return;const d=b.dataset;e.preventDefault();
  if(d.qnpub!==undefined)return qnPubOpen();
  if(d.qnbox!==undefined)return qnBoxOpen(d.qnbox||'all');
  if(d.qnlead)return qnLeadOpen(d.qnlead);
  if(d.qncopy!==undefined)return copy(d.qncopy);
  if(d.qnwa)return openUrl(`https://wa.me/${d.qnwa}?text=${encodeURIComponent(d.qnmsg||'')}`);
  if(d.qnmail!==undefined)return openUrl(`mailto:?subject=${encodeURIComponent('Your project questionnaire — '+orgName())}&body=${encodeURIComponent(d.qnmail)}`);
  if(d.qnans)return qnAnsOpen(d.qnans);
  if(d.qnpic){const [t,id]=d.qnpic.split('|');return qnPic(t,id);}
  if(d.qnprint!==undefined)return qnPrint();
  if(d.qnadd)return qnAdd(d.qnadd);
  if(d.qnfill)return qnFill(d.qnfill);
  if(d.qnprev!==undefined){if(QN.pub)qnPreview();return;}
  if(d.qncfg!==undefined)return qnCfgOpen();
  if(d.qntab){QN.box=d.qntab;qnBoxDraw();return;}
  if(d.qnreload!==undefined){qnLoad(true);return;}
  if(d.qnmake){if(b.disabled)return;const l=(D.leads||[]).find(x=>x.id===d.qnmake);if(!l)return;b.disabled=true;
    try{const j=await gasApi('qnLink',{lead:l.id,name:l.name||'',phone:l.phone||'',orgName:orgName()});QN.list=QN.list||[];if(!QN.list.some(f=>f.t===j.t))QN.list.unshift({t:j.t,kind:'lead',lead:l.id,name:l.name,phone:l.phone,status:j.status||'new',created:Date.now(),updated:Date.now(),svc:[],nf:0,src:'link'});qnLeadOpen(l.id);qnLoad(true);}
    catch(er){b.disabled=false;toast(er.message||'Could not make the link');}return;}
  if(d.qnlock){const [t,v]=d.qnlock.split('|');try{const j=await gasApi('qnLock',{t,lock:v==='1'});const f=(QN.list||[]).find(x=>x.t===t);if(f)f.locked=j.locked;toast(j.locked?'Closed — the client can only view their answers':'The client can change their answers again');
      if(document.getElementById('qnAnsB'))qnAnsOpen(t);else if(f&&f.lead&&document.getElementById('qnLeadB'))qnLeadOpen(f.lead);}catch(er){toast(er.message);}return;}
  if(d.qnstop){if(!confirm('Stop this link? The client will no longer be able to open it. Their answers stay saved.'))return;const t=d.qnstop;
    try{await gasApi('qnStop',{t});const f=(QN.list||[]).find(x=>x.t===t);if(f)f.status='stopped';toast('Link stopped');if(f&&f.lead)qnLeadOpen(f.lead);else closeLayer();if(S.view==='leads')render();}catch(er){toast(er.message);}return;}
  if(d.qnpubstop!==undefined){if(!confirm('Stop your enquiry link? Instagram and website visitors will no longer be able to open it. You can make a new link afterwards — remember to update your Instagram bio and website.'))return;
    try{await gasApi('qnStop',{t:QN.pub});QN.pub='';toast('Enquiry link stopped');closeLayer();}catch(er){toast(er.message);}return;}
  if(d.qncdel!==undefined&&QN.ed){const c=QN.ed.add[+d.qncdel];if(c&&c.id)c.off=1;else QN.ed.add.splice(+d.qncdel,1);qnCfgDraw();return;}   // a saved question keeps its id, so old answers keep their label
  if(d.qncadd!==undefined&&QN.ed){const g=k=>{const el=document.querySelector(`[data-qnna="${k}"]`);return el?el.value.trim():'';};
    const t=g('t'),l=g('l'),o=g('o').split(',').map(s=>s.trim()).filter(Boolean);
    if(!l){toast('Type the question first');return;}if((t==='chips'||t==='multi')&&o.length<2){toast('Add at least 2 choices, separated with commas');return;}
    if(QN.ed.add.filter(c=>!c.off).length>=30){toast('Up to 30 of your own questions');return;}
    QN.ed.add.push({sec:g('sec'),l,t,o:(t==='chips'||t==='multi')?o.slice(0,20):[]});qnCfgDraw();toast('Added — tap Save to keep it');return;}
},true);
document.addEventListener('change',e=>{const el=e.target;if(!QN.ed||!el.dataset||!el.dataset.qnch)return;const k=el.dataset.qnch;QN.ed.hide=QN.ed.hide.filter(x=>x!==k);if(!el.checked)QN.ed.hide.push(k);},true);
document.addEventListener('input',e=>{const el=e.target;if(!QN.ed||!el.dataset||!el.dataset.qnce)return;QN.ed[el.dataset.qnce]=el.value;},true);
document.addEventListener('submit',async e=>{if(!e.target||e.target.id!=='qnCfgForm')return;e.preventDefault();e.stopPropagation();
  const E=QN.ed;if(QN_BANK.svc.every(([k])=>E.hide.includes('svc:'+k))){toast('Keep at least one service');return;}
  try{const j=await gasApi('qnCfgSet',{cfg:Object.assign({},E,{add:E.add.filter(c=>!c.off)}),orgName:orgName()});QN.cfg=j.cfg;QN.ed=null;toast('Questions saved — the form shows them now');closeLayer();}catch(er){toast(er.message||'Could not save');}},true);
})();
