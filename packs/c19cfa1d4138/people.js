/* bm-build:c19cfa1d4138 */
/* BuildMitr page code: people — company assets, knowledge base & SOPs, training & skills, performance reviews.
   Records: assets, kb, courses (written by the admin / project manager, read by staff), kbread & trainrec (each person's
   own: accepted articles, course progress), perf (one review per person per period: read by that person, their
   reporting manager and the admin; the person writes only their self review, the manager / admin the rest). */
const PPL_NO=['Client','Sub-contractor'];
const pplStaff=()=>(D.team||[]).filter(t=>t.account&&t.status!=='Removed'&&!PPL_NO.includes(t.role));
const pplBoss=()=>!S.viewAs&&typeof isBoss==='function'&&isBoss();
const pplForRole=(roles,r)=>!(roles||[]).length||roles.includes(r);
const pplRole=()=>S.viewAs||meRole();
const pplText=s=>esc(s||'').replace(/https?:\/\/[^\s<"]+/g,u=>{const m=u.match(/^(.*?)((?:[.,;:!?)\]]|&#39;|&quot;)*)$/);return `<a href="${m[1]}" target="_blank" rel="noopener">${m[1]}</a>${m[2]}`;}).replace(/\n/g,'<br>');
const pplFiles=fs=>(fs||[]).filter(f=>f&&f.id).map(f=>`<span class="dl-f">${ico('file-text')}<a href="/_blob/${esc(f.id)}" target="_blank" rel="noopener" data-fname="${esc(f.name||'file')}">${esc(f.name||'file')}</a></span>`).join(' ');
const pplNewId=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
function pplRoleTicks(attr,sel){const R=[...new Set([...STAFF_ROLES(),...(sel||[])])];
  return `<div class="srow" style="flex-wrap:wrap;gap:4px 14px;padding:0">${R.map(r=>`<label class="pl-chk"><input type="checkbox" ${attr}="${esc(r)}" ${(sel||[]).includes(r)?'checked':''}> ${esc(r)}</label>`).join('')}</div><div class="code">Tick none for everyone.</div>`;}
const pplTicked=(root,attr)=>[...root.querySelectorAll(`[${attr}]`)].filter(x=>x.checked).map(x=>x.getAttribute(attr));
const pplCsv=(name,head,rows)=>{const q=v=>{v=String(v??'');if(/^[=+\-@]/.test(v))v="'"+v;return `"${v.replace(/"/g,'""')}"`;};saveFile(name,new Blob(['\ufeff'+[head.map(q).join(',')].concat(rows.map(r=>r.map(q).join(','))).join('\r\n')],{type:'text/csv'}));};
const pplN=v=>{v=+v;return isFinite(v)?v:0;};   // numbers from records are shown as numbers only
const PPL={dirty:false};   // a quiz or review being filled in: background updates wait
{const _rf=refresh;refresh=function(){if(PPL.dirty&&document.querySelector('#trnQuiz,#pfForm')){S.dirty=true;return;}PPL.dirty=false;return _rf.apply(this,arguments);};}
document.addEventListener('input',e=>{if(e.target.closest&&e.target.closest('#trnQuiz,#pfForm'))PPL.dirty=true;},true);
document.addEventListener('change',e=>{if(e.target.closest&&e.target.closest('#trnQuiz,#pfForm'))PPL.dirty=true;},true);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-go]');if(b&&['kb','training','perf','assets'].includes(b.dataset.go)){KB.open='';TRN.open='';TRN.prog='';PF.open='';}},true);
const pplDays=d=>d?Math.round((dOf(d)-dOf(today()))/864e5):null;

/* ================= Company assets ================= */
const AS={q:'',kind:'',st:'',open:''};
const AS_KINDS=['Laptop / PC','Monitor','Software licence','Survey instrument','Camera','Phone / tablet','Vehicle','Printer / plotter','Furniture','Tool','Other'];
const AS_ST=['In use','Spare','Under repair','Retired','Lost'];
const asLeft=a=>{if(!a.holder)return false;const t=(D.team||[]).find(x=>x.account===a.holder);return !t||t.status==='Removed';};
const asDue=a=>{if(['Retired','Lost'].includes(a.status))return [];const out=[];[['renew','Renewal'],['warranty','Warranty']].forEach(([k,l])=>{const n=pplDays(a[k]);if(n!=null&&n<=30)out.push({k,l,n,d:a[k]});});return out;};
const asMine=()=>(D.assets||[]).filter(a=>a.holder&&a.holder===ME.id&&!['Retired','Lost'].includes(a.status));
function vAssets(){AS.sure='';const boss=pplBoss(),all=(D.assets||[]).slice().sort((a,b)=>String(a.name).localeCompare(String(b.name)));
  if(!boss){const L=asMine();return header('My company assets')+(L.length?`<div class="box">${L.map(a=>asRow(a,false)).join('')}</div>`:`<div class="box hero-empty">${ico('laptop')}<h2>Nothing is issued to you</h2><p>Laptops, licences, instruments or vehicles the company gives you will be listed here.</p></div>`);}
  const q=AS.q.trim().toLowerCase(),L=all.filter(a=>(!AS.kind||a.kind===AS.kind)&&(!AS.st||a.status===AS.st)&&(!q||[a.name,a.tag,a.serial,a.make,a.place,a.holder?nm(a.holder):''].join(' ').toLowerCase().includes(q)));
  const due=all.filter(a=>asDue(a).length),left=all.filter(asLeft);
  const tiles=[[all.length,'Assets'],[all.filter(a=>a.status==='In use').length,'In use'],[all.filter(a=>a.status==='Spare').length,'Spare'],[due.length,'Renewal / warranty in 30 days'],[left.length,'With people who left']];
  return header('Company assets',`<button class="btn pri" data-asedit="new">${ico('plus')}<span>Add asset</span></button><button class="btn" data-ascsv="1">${ico('file-down')}<span>Excel (CSV)</span></button>`)+
   `<div class="box"><div class="tiles">${tiles.map(([n,l])=>`<div class="tile"><b>${n}</b><span>${l}</span></div>`).join('')}</div></div>`+
   (left.length?`<div class="note warn">${ico('alert-triangle')}<span><b>Collect back:</b> ${left.map(a=>esc(a.name)+' — '+esc(nm(a.holder))).join(', ')}</span></div>`:'')+
   (due.length?`<div class="note">${ico('calendar-clock')}<span><b>Due soon:</b> ${due.map(a=>asDue(a).map(x=>`${esc(a.name)} ${x.l.toLowerCase()} ${x.n<0?'ended '+fd(x.d):x.n===0?'today':'on '+fd(x.d)}`).join(', ')).join(' · ')}</span></div>`:'')+
   `<div class="box"><div class="srow" style="flex-wrap:wrap;gap:8px"><input id="asQ" type="search" placeholder="Search name, tag, serial, person" value="${esc(AS.q)}" style="flex:1;min-width:180px">
     <select id="asKind" style="width:auto"><option value="">All types</option>${AS_KINDS.map(k=>`<option ${k===AS.kind?'selected':''}>${esc(k)}</option>`).join('')}</select>
     <select id="asSt" style="width:auto"><option value="">Any status</option>${AS_ST.map(k=>`<option ${k===AS.st?'selected':''}>${esc(k)}</option>`).join('')}</select></div>
   ${L.length?L.map(a=>asRow(a,true)).join(''):`<div class="empty">${all.length?'Nothing matches.':'No assets yet. Add laptops, AutoCAD / Revit licences, total stations, cameras and vehicles — then issue them to people.'}</div>`}</div>`;}
function asRow(a,boss){const d=asDue(a);
  return `<div class="srow" style="flex-wrap:wrap"><span style="flex:1;min-width:200px"><b>${esc(a.name||'—')}</b> <span class="code">${esc(a.kind||'')}${a.tag?' · '+esc(a.tag):''}${a.serial?' · S/N '+esc(a.serial):''}</span><br>
    <span class="code">${a.holder?'With <b>'+esc(nm(a.holder))+'</b>'+(a.since?' since '+fd(a.since):''):'Not issued'}${a.place?' · '+esc(a.place):''}${d.map(x=>` · <span class="${x.n<0?'lb-req':''}">${x.l} ${x.n<0?'ended':'due'} ${fd(x.d)}</span>`).join('')}</span></span>
    <span class="pill ${a.status==='In use'?'p-green':a.status==='Spare'?'p-blue':a.status==='Under repair'?'p-amber':'p-grey'}">${esc(a.status||'Spare')}</span>
    ${boss?`${a.holder?`<button type="button" class="btn sm" data-asret="${esc(a.id)}">${ico('rotate-ccw')}<span>Return</span></button>`:`<button type="button" class="btn sm" data-asissue="${esc(a.id)}">${ico('user-check')}<span>Issue</span></button>`}<button type="button" class="btn sm ghost" data-asedit="${esc(a.id)}" aria-label="Edit ${esc(a.name)}">${ico('pencil')}</button>`:''}
    <button type="button" class="btn sm ghost" data-ashist="${esc(a.id)}" aria-label="History">${ico('history')}</button></div>`;}
function asForm(id){const a=id==='new'?{status:'Spare'}:(D.assets||[]).find(x=>x.id===id);if(!a)return;const f=(k,l,t,extra)=>`<label>${l}<input name="${k}" type="${t||'text'}" value="${esc(a[k]||'')}" ${extra||''}></label>`;
  document.getElementById('layer').innerHTML=`<div class="drawer"><form class="pane" id="asForm" data-id="${esc(id)}"><div class="pane-h"><h2>${id==='new'?'Add asset':'Edit asset'}</h2><button type="button" class="btn ghost" data-close aria-label="Close">${ico('x')}</button></div>
   <div class="pane-b fhead" style="display:grid;gap:12px">${f('name','Name (e.g. Dell laptop 7, Revit 2026 licence)','text','required')}
    <label>Type<select name="kind">${AS_KINDS.map(k=>`<option ${k===a.kind?'selected':''}>${esc(k)}</option>`).join('')}</select></label>
    ${f('tag','Asset tag / number')}${f('serial','Serial no. / licence key reference')}${f('make','Make & model')}${f('place','Kept at (office / site)')}
    ${f('bought','Bought on','date')}${f('cost','Cost (₹)','number','min="0" step="1"')}${f('warranty','Warranty until','date')}${f('renew','Renewal due (licence, insurance, calibration)','date')}
    <label>Status<select name="status">${AS_ST.map(k=>`<option ${k===(a.status||'Spare')?'selected':''}>${esc(k)}</option>`).join('')}</select></label>
    <label class="wide">Notes<textarea name="notes" rows="2">${esc(a.notes||'')}</textarea></label></div>
   <div class="pane-f"><button class="btn pri">${ico('check')}<span>Save</span></button><button type="button" class="btn ghost" data-close>Cancel</button></div></form></div>`;}
function asIssue(id){const a=(D.assets||[]).find(x=>x.id===id);if(!a)return;
  document.getElementById('layer').innerHTML=`<div class="drawer"><form class="pane" id="asIssueForm" data-id="${esc(id)}"><div class="pane-h"><h2>Issue ${esc(a.name)}</h2><button type="button" class="btn ghost" data-close aria-label="Close">${ico('x')}</button></div>
   <div class="pane-b fhead" style="display:grid;gap:12px"><label>To<select name="to" required><option value="">— choose —</option>${pplStaff().map(t=>`<option value="${esc(t.account)}">${esc(t.name)} · ${esc(t.role)}</option>`).join('')}</select></label>
    <label>Date<input type="date" name="on" value="${today()}" required></label><label class="wide">Condition / note<textarea name="note" rows="2" placeholder="e.g. with charger and bag"></textarea></label></div>
   <div class="pane-f"><button class="btn pri">${ico('user-check')}<span>Issue</span></button><button type="button" class="btn ghost" data-close>Cancel</button></div></form></div>`;}
function asHist(id){const a=(D.assets||[]).find(x=>x.id===id);if(!a)return;const H=(a.hist||[]).slice().reverse();
  document.getElementById('layer').innerHTML=`<div class="drawer"><div class="pane"><div class="pane-h"><h2>${esc(a.name)}</h2><button type="button" class="btn ghost" data-close aria-label="Close">${ico('x')}</button></div>
   <div class="pane-b"><div class="code" style="margin-bottom:8px">${esc([a.kind,a.make,a.serial?'S/N '+a.serial:'',a.bought?'bought '+fd(a.bought):'',a.cost?'₹'+a.cost:''].filter(Boolean).join(' · '))}</div>${a.notes?`<p>${pplText(a.notes)}</p>`:''}
   ${H.length?H.map(h=>`<div class="srow"><span class="code" style="min-width:90px">${fd(h.on||'')||fdAt(h.at)}</span><span style="flex:1">${esc(h.act)}${h.to?' — '+esc(nm(h.to)):''}${h.note?` <span class="code">“${esc(h.note)}”</span>`:''}</span><span class="code">${esc(nm(h.by))}</span></div>`).join(''):'<div class="empty">No history yet.</div>'}</div></div></div>`;}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-asedit],[data-asissue],[data-asret],[data-ashist],[data-ascsv]');if(!b)return;const ds=b.dataset;
  if(ds.ashist){asHist(ds.ashist);return;}
  if(!pplBoss())return;
  if(ds.asedit){asForm(ds.asedit);return;}
  if(ds.asissue){asIssue(ds.asissue);return;}
  if(ds.ascsv){pplCsv('Company assets '+today()+'.csv',['Name','Type','Tag','Serial','Make','Status','With','Since','Kept at','Bought','Cost','Warranty until','Renewal due','Notes'],(D.assets||[]).map(a=>[a.name,a.kind,a.tag,a.serial,a.make,a.status,a.holder?nm(a.holder):'',a.since,a.place,a.bought,a.cost,a.warranty,a.renew,a.notes]));return;}
  if(ds.asret){const a=(D.assets||[]).find(x=>x.id===ds.asret);if(!a)return;if(AS.sure!==a.id){AS.sure=a.id;b.innerHTML=`${ico('rotate-ccw')}<span>Tap again — returned</span>`;setTimeout(()=>{if(AS.sure===a.id)AS.sure='';},5000);return;}
    AS.sure='';const who=a.holder;if(await write(()=>db.doc('assets/'+a.id).update({holder:'',since:'',status:'Spare',hist:[...(a.hist||[]),{at:Date.now(),on:today(),by:ME.id,act:'Returned',to:who}]}),`${a.name} returned`)){try{audit('returned','assets',a.id,`${a.name} ← ${nm(who)}`);}catch(_){}render();}}});
document.addEventListener('input',e=>{if(e.target.id==='asQ'){AS.q=e.target.value;clearTimeout(AS.t);AS.t=setTimeout(()=>{const p=e.target.selectionStart;render();const x=document.getElementById('asQ');if(x){x.focus();try{x.setSelectionRange(p,p);}catch(_){}}},250);}});
document.addEventListener('change',e=>{if(e.target.id==='asKind'){AS.kind=e.target.value;render();}if(e.target.id==='asSt'){AS.st=e.target.value;render();}});
document.addEventListener('submit',async e=>{const f=e.target;
  if(f.id==='asForm'){e.preventDefault();if(!pplBoss())return;const id=f.dataset.id,old=id==='new'?null:(D.assets||[]).find(x=>x.id===id),g=k=>String((f.elements[k]||{}).value||'').trim();
    const d={name:g('name'),kind:g('kind'),tag:g('tag'),serial:g('serial'),make:g('make'),place:g('place'),bought:g('bought'),cost:g('cost')?+g('cost'):'',warranty:g('warranty'),renew:g('renew'),status:g('status'),notes:g('notes')};
    if(!d.name){toast('Write the asset name.');return;}
    if(d.status==='In use'&&!(old&&old.holder)){toast('Use Issue to give it to someone — that sets “In use”.');return;}
    if(old){if(old.holder&&['Spare','Retired','Lost'].includes(d.status)&&d.status!==old.status){toast('Use Return first — it is still with '+nm(old.holder)+'.');return;}
      if(await write(()=>db.doc('assets/'+id).update({...d,hist:[...(old.hist||[]),...(d.status!==old.status?[{at:Date.now(),on:today(),by:ME.id,act:'Status: '+d.status}]:[])]}),'Asset saved')){try{audit('edited','assets',id,d.name);}catch(_){}closeLayer();render();}}
    else{const nid=pplNewId('as');if(await write(()=>db.doc('assets/'+nid).set({...d,holder:'',since:'',hist:[{at:Date.now(),on:today(),by:ME.id,act:'Added'}],at:Date.now(),by:ME.id}),'Asset added')){try{audit('added','assets',nid,d.name);}catch(_){}closeLayer();render();}}return;}
  if(f.id==='asIssueForm'){e.preventDefault();if(!pplBoss())return;const a=(D.assets||[]).find(x=>x.id===f.dataset.id),to=f.elements.to.value,on=f.elements.on.value||today(),note=f.elements.note.value.trim();if(!a||!to)return;
    if(a.holder){toast('It is already with '+nm(a.holder)+' — return it first.');return;}
    if(await write(()=>db.doc('assets/'+a.id).update({holder:to,since:on,status:'In use',hist:[...(a.hist||[]),{at:Date.now(),on,by:ME.id,act:'Issued',to,note}]}),`${a.name} issued to ${nm(to)}`)){try{audit('issued','assets',a.id,`${a.name} → ${nm(to)}`);}catch(_){}closeLayer();render();}}});

/* ================= Knowledge base & SOPs ================= */
const KB={q:'',cat:'',open:''};
const kbAll=()=>(D.kb||[]).filter(a=>a&&a.title);
const kbMine=()=>kbAll().filter(a=>pplBoss()||(a.on!==false&&pplForRole(a.roles,pplRole())));
const kbAcc=(a,uid)=>(D.kbread||[]).find(x=>x.art===a.id&&x.user===(uid||ME.id)&&+x.ver===+(a.ver||1));
const kbFor=(a,t)=>a.must&&a.on!==false&&pplForRole(a.roles,t.role)&&t.account!==a.by;   // who must accept (not the writer)
const kbPending=()=>S.viewAs?[]:kbAll().filter(a=>kbFor(a,{role:meRole(),account:ME.id})&&!kbAcc(a));
const kbPeople=a=>pplStaff().filter(t=>kbFor(a,t));
function vKb(){const boss=pplBoss();if(KB.open){const a=kbAll().find(x=>x.id===KB.open);if(a&&(boss||kbMine().includes(a)))return kbOne(a,boss);KB.open='';}
  const L=kbMine(),cats=[...new Set(L.map(a=>a.cat||'General'))].sort(),q=KB.q.trim().toLowerCase();if(KB.cat&&!cats.includes(KB.cat))KB.cat='';
  const sh=L.filter(a=>(!KB.cat||(a.cat||'General')===KB.cat)&&(!q||(a.title+' '+(a.body||'')+' '+(a.cat||'')).toLowerCase().includes(q)));
  const pend=kbPending();
  return header('Knowledge base',boss?`<button class="btn pri" data-kbedit="new">${ico('plus')}<span>New article / SOP</span></button>`:'')+
   (pend.length?`<div class="note warn">${ico('file-signature')}<span>${pend.length} SOP${pend.length>1?'s':''} to read and accept.</span></div>`:'')+
   `<div class="box"><div class="srow" style="flex-wrap:wrap;gap:8px"><input id="kbQ" type="search" placeholder="Search standards, how-tos, rules…" value="${esc(KB.q)}" style="flex:1;min-width:200px"></div>
    ${cats.length>1?`<div class="srow" style="flex-wrap:wrap;gap:6px"><button type="button" class="btn sm ${KB.cat?'':'pri'}" data-kbcat="">All</button>${cats.map(c=>`<button type="button" class="btn sm ${KB.cat===c?'pri':''}" data-kbcat="${esc(c)}">${esc(c)}</button>`).join('')}</div>`:''}
    ${sh.length?sh.sort((a,b)=>(a.cat||'').localeCompare(b.cat||'')||String(a.title).localeCompare(String(b.title))).map(a=>{const ppl=boss?kbPeople(a):[],n=boss&&a.must?ppl.filter(p=>kbAcc(a,p.account)).length:0;
      return `<button type="button" class="nt-row" data-kbopen="${esc(a.id)}"><span class="nt-i">${ico('book-open')}</span><span style="flex:1;min-width:0"><b>${esc(a.title)}</b>${pplN(a.ver)>1?` <span class="code">v${pplN(a.ver)}</span>`:''}<br><span class="code">${esc(a.cat||'General')} · updated ${esc(fdAt(a.upd||a.at))}${(a.roles||[]).length?' · '+esc(a.roles.join(', ')):''}${a.on===false?' · Hidden':''}</span></span>
       ${boss&&a.must?`<span class="pill ${n===ppl.length&&ppl.length?'p-green':'p-amber'}">${n}/${ppl.length} accepted</span>`:''}${kbFor(a,{role:meRole(),account:ME.id})&&!S.viewAs?(kbAcc(a)?`<span class="pill p-green">Accepted</span>`:`<span class="pill p-amber">Read & accept</span>`):''}</button>`;}).join('')
      :`<div class="empty">${L.length?'Nothing matches.':boss?'No articles yet. Add your office standards — CAD layers & dimension rules, detailing rules, site safety, how to issue drawings — so every new person follows the same way.':'Nothing here yet.'}</div>`}</div>`;}
function kbOne(a,boss){const acc=kbAcc(a),ppl=boss?kbPeople(a):[],ver=pplN(a.ver)||1;
  return header(esc(a.title),boss?`<button class="btn" data-kbedit="${esc(a.id)}">${ico('pencil')}<span>Edit</span></button>`:'')+
   `<div class="box"><div class="srow"><button type="button" class="btn sm ghost" data-kbopen="">${ico('arrow-left')}<span>All articles</span></button><span class="code">${esc(a.cat||'General')} · version ${ver} · updated ${esc(fdAt(a.upd||a.at))} by ${esc(nm(a.uby||a.by))}</span></div>
    <div class="nt-body" style="padding:4px 16px 14px">${pplText(a.body)}</div>${(a.files||[]).length?`<div class="srow" style="flex-wrap:wrap">${pplFiles(a.files)}</div>`:''}</div>`+
   (kbFor(a,{role:meRole(),account:ME.id})&&!S.viewAs?(acc?`<div class="note">${ico('check-check')}<span>You accepted version ${pplN(acc.ver)} on ${esc(fdAtT(acc.at))}.</span></div>`
     :`<div class="box"><div class="srow"><label class="pl-chk" style="flex:1"><input type="checkbox" id="kbAgree"> I have read and understood this, and I will follow it.</label><button type="button" class="btn pri" data-kbaccept="${esc(a.id)}">${ico('check')}<span>Accept</span></button></div></div>`):'')+
   (boss&&a.must?`<div class="box"><div class="box-h">${ico('users')}<h2>Who has accepted (version ${ver})</h2></div>${ppl.map(p=>{const s=kbAcc(a,p.account);return `<div class="srow"><b style="flex:1">${esc(p.name)}</b><span class="code">${esc(p.role)}</span>${s?`<span class="pill p-green">${esc(fdAtT(s.at))}</span>`:`<span class="pill p-amber">Pending</span>`}</div>`;}).join('')||'<div class="empty">Nobody in these roles yet.</div>'}</div>`:'');}
let KBE=null;
function kbForm(id){const a=id==='new'?{ver:1,must:true}:kbAll().find(x=>x.id===id);if(!a)return;KBE={id,files:[...(a.files||[])]};const cats=[...new Set(kbAll().map(x=>x.cat||'General'))];
  document.getElementById('layer').innerHTML=`<div class="drawer"><form class="pane" id="kbForm"><div class="pane-h"><h2>${id==='new'?'New article / SOP':'Edit article'}</h2><button type="button" class="btn ghost" data-close aria-label="Close">${ico('x')}</button></div>
   <div class="pane-b" style="display:grid;gap:12px"><label>Title<input name="title" required value="${esc(a.title||'')}" placeholder="e.g. Shuttering layout — beam text and dimension rules"></label>
    <label>Category<input name="cat" list="kbCats" value="${esc(a.cat||'')}" placeholder="e.g. CAD standards, Site safety, HR policy"><datalist id="kbCats">${cats.map(c=>`<option value="${esc(c)}">`).join('')}</datalist></label>
    <label>Text<textarea name="body" rows="12" placeholder="Write the steps or rules. Links (https://…) open on tap.">${esc(a.body||'')}</textarea></label>
    <div><div class="code" style="margin-bottom:4px">Files (PDF, drawings, templates)</div><div id="kbFiles">${kbFilesEd()}</div><input type="file" id="kbUp" multiple></div>
    <div><div class="code" style="margin-bottom:4px">Who should read it</div>${pplRoleTicks('data-kbrole',a.roles)}</div>
    <label class="pl-chk"><input type="checkbox" name="must" ${a.must?'checked':''}> They must read and accept it (shows on their My day until accepted)</label>
    ${id!=='new'&&a.must?`<label class="pl-chk"><input type="checkbox" name="again"> Changed rules — ask everyone to accept again (version ${(pplN(a.ver)||1)+1})</label>`:''}
    <label class="pl-chk"><input type="checkbox" name="hide" ${a.on===false?'checked':''}> Hide from staff</label></div>
   <div class="pane-f"><button class="btn pri">${ico('check')}<span>Save</span></button><button type="button" class="btn ghost" data-close>Cancel</button></div></form></div>`;}
const kbFilesEd=()=>(KBE.files||[]).map((f,i)=>`<span class="dl-f">${ico('file-text')}<span>${esc(f.name)}</span><button type="button" class="btn sm ghost" data-kbfdel="${i}" aria-label="Remove ${esc(f.name)}">${ico('x')}</button></span>`).join(' ')||'<span class="code">No files.</span>';
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-kbopen],[data-kbcat],[data-kbedit],[data-kbaccept],[data-kbfdel]');if(!b)return;const ds=b.dataset;
  if(ds.kbopen!==undefined){KB.open=ds.kbopen;render();scrollTo(0,0);return;}
  if(ds.kbcat!==undefined){KB.cat=ds.kbcat;render();return;}
  if(ds.kbfdel!==undefined&&KBE){KBE.files.splice(+ds.kbfdel,1);document.getElementById('kbFiles').innerHTML=kbFilesEd();return;}
  if(ds.kbedit){if(pplBoss())kbForm(ds.kbedit);return;}
  if(ds.kbaccept){const a=kbAll().find(x=>x.id===ds.kbaccept);if(!a)return;if(!(document.getElementById('kbAgree')||{}).checked){toast('Tick “I have read and understood this” first.');return;}
    const t=myTeamRec()||{};if(await write(()=>db.doc(`kbread/${ME.id}_${a.id}`).set({user:ME.id,art:a.id,ver:pplN(a.ver)||1,at:Date.now(),title:String(a.title).slice(0,120),mgr:t.mgr||''}),'Accepted — thank you'))render();}});
document.addEventListener('change',async e=>{if(e.target.id!=='kbUp'||!KBE)return;const up=await trUpload(e.target.files);e.target.value='';if(up&&up.length){KBE.files.push(...up);const x=document.getElementById('kbFiles');if(x)x.innerHTML=kbFilesEd();}});
document.addEventListener('input',e=>{if(e.target.id==='kbQ'){KB.q=e.target.value;clearTimeout(KB.t);KB.t=setTimeout(()=>{const p=e.target.selectionStart;render();const x=document.getElementById('kbQ');if(x){x.focus();try{x.setSelectionRange(p,p);}catch(_){}}},250);}});
document.addEventListener('submit',async e=>{const f=e.target;if(f.id!=='kbForm')return;e.preventDefault();if(!pplBoss()||!KBE)return;
  const id=KBE.id,old=id==='new'?null:kbAll().find(x=>x.id===id),g=k=>String((f.elements[k]||{}).value||'').trim();
  const d={title:g('title').slice(0,200),cat:g('cat').slice(0,60)||'General',body:g('body').slice(0,40000),files:KBE.files,roles:pplTicked(f,'data-kbrole'),must:f.elements.must.checked,on:!f.elements.hide.checked,upd:Date.now(),uby:ME.id};
  if(!d.title){toast('Write a title.');return;}
  const nid=old?id:pplNewId('kb'),ver=old?((pplN(old.ver)||1)+(f.elements.again&&f.elements.again.checked?1:0)):1;
  if(await write(()=>old?db.doc('kb/'+nid).update({...d,ver}):db.doc('kb/'+nid).set({...d,ver,at:Date.now(),by:ME.id}),old?'Article saved':'Article added')){try{audit(old?'edited':'added','kb',nid,d.title+(old&&ver>(pplN(old.ver)||1)?' (version '+ver+')':''));}catch(_){}KBE=null;closeLayer();KB.open=nid;render();}});

/* ================= Training & skills ================= */
const TRN={open:'',prog:'',ans:{}};
const trnAll=()=>(D.courses||[]).filter(c=>c&&c.title);
const trnMine=()=>trnAll().filter(c=>pplBoss()||(c.on!==false&&pplForRole(c.roles,pplRole())));
const trnRec=(c,uid)=>(D.trainrec||[]).find(x=>x.course===c.id&&x.user===(uid||ME.id));
const trnLid=(l,i)=>String(l&&l.id||i);   // lessons keep their own id, so removing one does not move anyone's progress
const trnSeen=(c,r)=>{const ids=(c.lessons||[]).map(trnLid),s=new Set((r&&r.seen||[]).map(String));return ids.filter(x=>s.has(x));};
function trnState(c,r){const n=(c.lessons||[]).length,seen=trnSeen(c,r).length,quiz=(c.quiz||[]).length;
  if(quiz&&r&&r.passed)return {k:'done',t:'Passed'+(r.score!=null?' · '+pplN(r.score)+'%':''),p:100,cls:'p-green'};
  if(n&&seen<n)return {k:seen?'doing':'new',t:seen?`${seen}/${n} lessons`:'Not started',p:Math.round(seen/n*100),cls:seen?'p-blue':'p-grey'};
  if(quiz)return {k:'quiz',t:r&&r.tries?`Quiz not passed (${pplN(r.score)}%) — try again`:'Quiz pending',p:90,cls:'p-amber'};
  return {k:'done',t:'Completed',p:100,cls:'p-green'};}
const trnKey=c=>(D.coursekey||[]).find(k=>k.id===c.id||k.course===c.id);   // the right answers: only the admin / project manager can read them
const trnDue=()=>S.viewAs?[]:trnAll().filter(c=>c.on!==false&&pplForRole(c.roles,meRole())&&c.by!==ME.id&&trnState(c,trnRec(c)).k!=='done');
function vTraining(){const boss=pplBoss();
  if(TRN.prog){const c=trnAll().find(x=>x.id===TRN.prog);if(c&&boss)return trnProgress(c);TRN.prog='';}
  if(TRN.open){const c=trnAll().find(x=>x.id===TRN.open);if(c&&(boss||trnMine().includes(c)))return trnOne(c);TRN.open='';}
  const L=trnMine().sort((a,b)=>String(a.title).localeCompare(String(b.title)));
  return header('Training',boss?`<button class="btn pri" data-trnedit="new">${ico('plus')}<span>New course</span></button>`:'')+
   (L.length?`<div class="box">${L.map(c=>{const st=trnState(c,trnRec(c)),ppl=boss?pplStaff().filter(t=>pplForRole(c.roles,t.role)):[],dn=boss?ppl.filter(p=>trnState(c,trnRec(c,p.account)).k==='done').length:0,dd=pplDays(c.dueDate);
     return `<button type="button" class="nt-row" data-trnopen="${esc(c.id)}"><span class="nt-i">${ico('graduation-cap')}</span><span style="flex:1;min-width:0"><b>${esc(c.title)}</b><br><span class="code">${(c.lessons||[]).length} lessons${(c.quiz||[]).length?` · quiz (${(c.quiz||[]).length} questions, pass ${pplN(c.pass)||70}%)`:''}${c.cert?' · certificate':''}${c.dueDate?` · finish by ${fd(c.dueDate)}`:''}${(c.roles||[]).length?' · '+esc(c.roles.join(', ')):''}${c.on===false?' · Hidden':''}</span>
       ${boss?'':`<span class="trn-bar"><i style="width:${st.p}%"></i></span>`}</span>${boss?`<span class="pill ${dn===ppl.length&&ppl.length?'p-green':'p-amber'}">${dn}/${ppl.length} done</span>`:`<span class="pill ${st.k!=='done'&&dd!=null&&dd<0?'p-red':st.cls}">${esc(st.t)}</span>`}</button>`;}).join('')}</div>`
     :`<div class="box hero-empty">${ico('graduation-cap')}<h2>No courses yet</h2><p>${boss?'Make short courses for new joiners and each role — office standards, AutoCAD / Revit methods, site safety — with videos, files and a quiz.':'Courses from your company will appear here.'}</p></div>`);}
function trnOne(c){const boss=pplBoss(),r=trnRec(c)||{},seen=new Set(trnSeen(c,r)),st=trnState(c,trnRec(c)),L=c.lessons||[],allSeen=L.every((l,i)=>seen.has(trnLid(l,i))),me=!boss||pplForRole(c.roles,meRole());
  const lesson=(l,i)=>{const id=trnLid(l,i),sn=seen.has(id),url=/^https?:\/\//i.test(l.url||'')?l.url:'';return `<details class="box trn-l" ${!sn&&L.slice(0,i).every((x,j)=>seen.has(trnLid(x,j)))?'open':''}><summary class="box-h"><span class="pill ${sn?'p-green':'p-grey'}">${sn?ico('check'):i+1}</span><h2>${esc(l.title||'Lesson '+(i+1))}</h2></summary>
    <div style="padding:0 16px 14px;display:grid;gap:8px">${l.body?`<div>${pplText(l.body)}</div>`:''}${url?`<div><a class="btn sm" href="${esc(url)}" target="_blank" rel="noopener">${ico(/youtu|vimeo/i.test(url)?'play':'link')}<span>${/youtu|vimeo/i.test(url)?'Watch video':'Open link'}</span></a></div>`:''}${(l.files||[]).length?`<div>${pplFiles(l.files)}</div>`:''}
    ${me&&!S.viewAs&&!sn?`<div><button type="button" class="btn sm pri" data-trnseen="${esc(c.id)}|${esc(id)}">${ico('check')}<span>Mark this lesson done</span></button></div>`:''}</div></details>`;};
  const Q=c.quiz||[];
  const quiz=Q.length&&me&&!S.viewAs?(r.passed?`<div class="note">${ico('award')}<span>Quiz passed with ${pplN(r.score)}% on ${esc(fdAtT(r.passAt||r.at))}.</span>${c.cert?`<button type="button" class="btn sm" data-trncert="${esc(c.id)}">${ico('award')}<span>Certificate</span></button>`:''}</div>`
    :allSeen?`<form class="box" id="trnQuiz" data-id="${esc(c.id)}"><div class="box-h">${ico('check-check')}<h2>Quiz — pass mark ${pplN(c.pass)||70}%</h2>${r.tries?`<span class="code">Last try ${pplN(r.score)}%</span>`:''}</div>
      ${Q.map((q,i)=>`<fieldset class="trn-q"><legend><b>${i+1}.</b> ${esc(q.q)}</legend>${(q.o||[]).map((o,j)=>`<label class="pl-chk"><input type="radio" name="q${i}" value="${j}" required> ${esc(o)}</label>`).join('')}</fieldset>`).join('')}
      <div class="srow"><button class="btn pri">${ico('send')}<span>Submit answers</span></button></div></form>`
    :`<div class="note">${ico('info')}<span>Finish all lessons to open the quiz.</span></div>`)
    :(!Q.length&&me&&!S.viewAs&&st.k==='done'&&c.cert?`<div class="note">${ico('award')}<span>Course completed.</span><button type="button" class="btn sm" data-trncert="${esc(c.id)}">${ico('award')}<span>Certificate</span></button></div>`:'');
  return header(esc(c.title),boss?`<button class="btn" data-trnprog="${esc(c.id)}">${ico('users')}<span>Progress</span></button><button class="btn" data-trnedit="${esc(c.id)}">${ico('pencil')}<span>Edit</span></button>`:'')+
   `<div class="box"><div class="srow"><button type="button" class="btn sm ghost" data-trnopen="">${ico('arrow-left')}<span>All courses</span></button><span class="pill ${st.cls}">${esc(st.t)}</span>${c.dueDate?`<span class="code">Finish by ${fd(c.dueDate)}</span>`:''}</div>${c.desc?`<div style="padding:0 16px 14px">${pplText(c.desc)}</div>`:''}</div>`+
   L.map(lesson).join('')+quiz;}
function trnProgress(c){const ppl=pplStaff().filter(t=>pplForRole(c.roles,t.role));
  return header('Progress · '+esc(c.title),`<button class="btn" data-trncsv="${esc(c.id)}">${ico('file-down')}<span>Excel (CSV)</span></button>`)+
   `<div class="box"><div class="srow"><button type="button" class="btn sm ghost" data-trnprog="">${ico('arrow-left')}<span>Back to course</span></button></div>${ppl.map(p=>{const r=trnRec(c,p.account),st=trnState(c,r);
     return `<div class="srow"><b style="flex:1;min-width:140px">${esc(p.name)}</b><span class="code">${esc(p.role)}</span><span class="pill ${st.cls}">${esc(st.t)}</span>${r&&r.at?`<span class="code">${esc(fdAtT(r.at))}</span>`:''}</div>`;}).join('')||'<div class="empty">Nobody in these roles yet.</div>'}</div>`;}
let TRE=null;
function trnForm(id){const c=id==='new'?{pass:70,cert:true,lessons:[{title:'',body:'',url:'',files:[]}],quiz:[]}:trnAll().find(x=>x.id===id);if(!c)return;const key=(id!=='new'&&trnKey(c)||{}).a||[];
  TRE={id,title:c.title||'',desc:c.desc||'',roles:[...(c.roles||[])],dueDate:c.dueDate||'',pass:pplN(c.pass)||70,cert:!!c.cert,hide:c.on===false,lessons:(c.lessons||[]).map((l,i)=>({...l,id:trnLid(l,i),files:[...(l.files||[])]})),quiz:(c.quiz||[]).map((q,i)=>({q:q.q,o:[...(q.o||[])],a:+key[i]||0}))};trnDraw();}
function trnRead(){const f=document.getElementById('trnForm');if(!f||!TRE)return;const E=f.elements;TRE.title=E.title.value;TRE.desc=E.desc.value;TRE.dueDate=E.dueDate.value;TRE.pass=Math.max(1,Math.min(100,+E.pass.value||70));TRE.cert=E.cert.checked;TRE.hide=E.hide.checked;TRE.roles=pplTicked(f,'data-trnrole');
  TRE.lessons.forEach((l,i)=>{const g=k=>(f.querySelector(`[data-trnl="${i}|${k}"]`)||{}).value||'';l.title=g('title');l.url=g('url').trim();l.body=g('body');});
  TRE.quiz.forEach((q,i)=>{const g=k=>(f.querySelector(`[data-trnq="${i}|${k}"]`)||{}).value||'';q.q=g('q');q.o=g('o').split('\n').map(x=>x.trim()).filter(Boolean);q.a=Math.max(0,(+g('a')||1)-1);});}
function trnDraw(){const c=TRE;
  document.getElementById('layer').innerHTML=`<div class="drawer"><form class="pane" id="trnForm"><div class="pane-h"><h2>${c.id==='new'?'New course':'Edit course'}</h2><button type="button" class="btn ghost" data-close aria-label="Close">${ico('x')}</button></div>
   <div class="pane-b" style="display:grid;gap:12px"><label>Course name<input name="title" required value="${esc(c.title)}" placeholder="e.g. New draftsman — SDB drawing standards"></label>
    <label>About this course<textarea name="desc" rows="2">${esc(c.desc)}</textarea></label>
    <div><div class="code" style="margin-bottom:4px">Who takes it</div>${pplRoleTicks('data-trnrole',c.roles)}</div>
    <div class="lb-times"><label class="code">Finish by (optional)<input type="date" name="dueDate" value="${esc(c.dueDate)}"></label><label class="code">Quiz pass mark (%)<input type="number" name="pass" min="1" max="100" value="${c.pass}"></label></div>
    <label class="pl-chk"><input type="checkbox" name="cert" ${c.cert?'checked':''}> Certificate when passed</label><label class="pl-chk"><input type="checkbox" name="hide" ${c.hide?'checked':''}> Hide from staff</label>
    <div><div class="code" style="margin-bottom:6px">Lessons</div><div style="display:grid;gap:8px">${c.lessons.map((l,i)=>`<div class="lbs-q"><div class="srow" style="padding:0;gap:6px"><b class="code">${i+1}.</b><input data-trnl="${i}|title" value="${esc(l.title||'')}" placeholder="Lesson title" style="flex:1"><button type="button" class="btn sm ghost warn" data-trnldel="${i}" aria-label="Remove lesson">${ico('trash-2')}</button></div>
      <input data-trnl="${i}|url" value="${esc(l.url||'')}" placeholder="Video or web link (YouTube, Google Drive…) — optional" style="margin-top:6px"><textarea data-trnl="${i}|body" rows="3" placeholder="Notes / steps" style="margin-top:6px">${esc(l.body||'')}</textarea>
      <div class="srow" style="padding:6px 0 0;flex-wrap:wrap">${(l.files||[]).map((f,j)=>`<span class="dl-f">${ico('file-text')}<span>${esc(f.name)}</span><button type="button" class="btn sm ghost" data-trnlfdel="${i}|${j}" aria-label="Remove file">${ico('x')}</button></span>`).join(' ')}<label class="btn sm">${ico('upload')}<span>Add file</span><input type="file" hidden multiple data-trnlup="${i}"></label></div></div>`).join('')}</div>
      <button type="button" class="btn sm" data-trnladd="1" style="margin-top:6px">${ico('plus')}<span>Add lesson</span></button></div>
    <div><div class="code" style="margin-bottom:6px">Quiz (optional)</div><div style="display:grid;gap:8px">${c.quiz.map((q,i)=>`<div class="lbs-q"><div class="srow" style="padding:0;gap:6px"><b class="code">Q${i+1}</b><input data-trnq="${i}|q" value="${esc(q.q||'')}" placeholder="Question" style="flex:1"><button type="button" class="btn sm ghost warn" data-trnqdel="${i}" aria-label="Remove question">${ico('trash-2')}</button></div>
      <textarea data-trnq="${i}|o" rows="3" placeholder="Answers, one per line" style="margin-top:6px">${esc((q.o||[]).join('\n'))}</textarea><label class="code" style="margin-top:6px">Correct answer number<input data-trnq="${i}|a" type="number" min="1" value="${(q.a||0)+1}" style="max-width:90px"></label></div>`).join('')}</div>
      <button type="button" class="btn sm" data-trnqadd="1" style="margin-top:6px">${ico('plus')}<span>Add question</span></button></div></div>
   <div class="pane-f"><button class="btn pri">${ico('check')}<span>Save course</span></button><button type="button" class="btn ghost" data-close>Cancel</button></div></form></div>`;}
async function trnCert(c){const r=trnRec(c);if(!c.cert||!r||trnState(c,r).k!=='done')return;toast('Preparing the certificate…');
  try{await loadJs('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',()=>window.jspdf);}catch(_){toast('Could not load the PDF tool');return;}
  const o=orgMain(),pdf=new window.jspdf.jsPDF({unit:'mm',format:'a4',orientation:'landscape'}),who=ME.name||(myTeamRec()||{}).name||'';
  pdf.setDrawColor(33,115,74);pdf.setLineWidth(1.2);pdf.rect(10,10,277,190);pdf.setLineWidth(0.3);pdf.rect(14,14,269,182);
  pdf.setFont('helvetica','bold');pdf.setFontSize(24);pdf.text(String(o.name||orgName()||'').toUpperCase(),148.5,40,{align:'center'});
  pdf.setFontSize(22);pdf.text('CERTIFICATE OF COMPLETION',148.5,70,{align:'center'});pdf.setFont('helvetica','normal');pdf.setFontSize(13);pdf.text('This is to certify that',148.5,88,{align:'center'});
  pdf.setFont('helvetica','bold');pdf.setFontSize(24);pdf.text(String(who),148.5,104,{align:'center'});pdf.setFont('helvetica','normal');pdf.setFontSize(13);
  pdf.text(pdf.splitTextToSize(`has successfully completed the course "${c.title}"${(c.quiz||[]).length&&r.score!=null?` with a score of ${pplN(r.score)}%`:''} on ${fd(isoD(new Date(r.passAt||r.at||Date.now())))}.`,220),148.5,120,{align:'center'});
  pdf.setFontSize(10);pdf.text(`Certificate no. ${String(c.id).slice(-6).toUpperCase()}-${String(ME.id).slice(-5).toUpperCase()}`,24,190);pdf.text('Authorised signatory',262,190,{align:'right'});
  saveFile(`Certificate - ${c.title} - ${who}.pdf`.replace(/[\\/:*?"<>|]/g,'-'),pdf.output('blob'));}
async function trnMark(c,patch){const r=trnRec(c)||{};const t=myTeamRec()||{};   // the server keeps the score and pass result itself — only lesson progress is written here
  return write(()=>db.doc(`trainrec/${ME.id}_${c.id}`).set({user:ME.id,course:c.id,seen:r.seen||[],tries:r.tries||0,score:r.score==null?null:r.score,passed:!!r.passed,...(r.passAt?{passAt:r.passAt}:{}),mgr:t.mgr||'',...patch,at:Date.now()}),null);}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-trnopen],[data-trnprog],[data-trnedit],[data-trnseen],[data-trncert],[data-trncsv],[data-trnladd],[data-trnldel],[data-trnqadd],[data-trnqdel],[data-trnlfdel]');if(!b)return;const ds=b.dataset;
  if(ds.trnopen!==undefined){TRN.open=ds.trnopen;TRN.prog='';render();scrollTo(0,0);return;}
  if(ds.trnprog!==undefined){TRN.prog=ds.trnprog;render();return;}
  if(ds.trnseen){const [cid,lid]=ds.trnseen.split('|'),c=trnAll().find(x=>x.id===cid);if(!c)return;const r=trnRec(c)||{},seen=[...new Set([...(r.seen||[]).map(String),lid])];
    const done=!(c.quiz||[]).length&&trnSeen(c,{seen}).length>=(c.lessons||[]).length;if(await trnMark(c,{seen}))render();if(done)toast('Course completed ✓');return;}
  if(ds.trncert){const c=trnAll().find(x=>x.id===ds.trncert);if(c)trnCert(c);return;}
  if(!pplBoss())return;
  if(ds.trncsv){const c=trnAll().find(x=>x.id===ds.trncsv);if(!c)return;pplCsv(`Training - ${c.title}.csv`,['Name','Role','Status','Score %','Updated'],pplStaff().filter(t=>pplForRole(c.roles,t.role)).map(p=>{const r=trnRec(c,p.account);return [p.name,p.role,trnState(c,r).t,r&&r.score!=null?r.score:'',r&&r.at?fdAtT(r.at):''];}));return;}
  if(ds.trnedit){trnForm(ds.trnedit);return;}
  if(!TRE)return;trnRead();
  if(ds.trnladd)TRE.lessons.push({title:'',body:'',url:'',files:[]});else if(ds.trnldel!==undefined)TRE.lessons.splice(+ds.trnldel,1);else if(ds.trnqadd)TRE.quiz.push({q:'',o:[],a:0});else if(ds.trnqdel!==undefined)TRE.quiz.splice(+ds.trnqdel,1);
  else if(ds.trnlfdel){const [i,j]=ds.trnlfdel.split('|').map(Number);(TRE.lessons[i].files||[]).splice(j,1);}
  const y=(document.querySelector('#trnForm .pane-b')||{}).scrollTop||0;trnDraw();const pb=document.querySelector('#trnForm .pane-b');if(pb)pb.scrollTop=ds.trnladd||ds.trnqadd?pb.scrollHeight:y;});
document.addEventListener('change',async e=>{const t=e.target;if(!t.dataset||t.dataset.trnlup===undefined||!TRE)return;trnRead();const i=+t.dataset.trnlup,up=await trUpload(t.files);if(TRE&&document.getElementById('trnForm'))trnRead();   // keep what was typed during the upload
  if(up&&up.length&&TRE&&TRE.lessons[i]){const y=(document.querySelector('#trnForm .pane-b')||{}).scrollTop||0;TRE.lessons[i].files=[...(TRE.lessons[i].files||[]),...up];trnDraw();const pb=document.querySelector('#trnForm .pane-b');if(pb)pb.scrollTop=y;}});
document.addEventListener('submit',async e=>{const f=e.target;
  if(f.id==='trnForm'){e.preventDefault();if(!pplBoss()||!TRE)return;trnRead();const c=TRE;
    if(!c.title.trim()){toast('Write the course name.');return;}
    const lessons=c.lessons.filter(l=>l.title.trim()||l.body.trim()||l.url||(l.files||[]).length).map((l,i)=>({id:l.id&&!/^\d+$/.test(l.id)?l.id:pplNewId('l'),title:l.title.trim()||'Lesson '+(i+1),body:l.body.slice(0,20000),url:/^https?:\/\//i.test(l.url)?l.url:'',files:l.files||[]}));
    if(c.lessons.some(l=>l.url&&!/^https?:\/\//i.test(l.url))){toast('Links must start with https://');return;}
    const quiz=c.quiz.filter(q=>q.q.trim());if(quiz.some(q=>q.o.length<2||q.a>=q.o.length)){toast('Each question needs at least 2 answers and a correct answer number from the list.');return;}
    if(!lessons.length&&!quiz.length){toast('Add at least one lesson or question.');return;}
    const d={title:c.title.trim().slice(0,200),desc:c.desc.slice(0,4000),roles:c.roles,dueDate:c.dueDate,pass:c.pass,cert:c.cert,on:!c.hide,lessons,quiz:quiz.map(q=>({q:q.q.trim(),o:q.o})),upd:Date.now(),uby:ME.id};
    const nid=c.id==='new'?pplNewId('co'):c.id;   // the right answers are saved apart, where only the admin / project manager can read them
    if(await write(async()=>{if(c.id==='new')await db.doc('courses/'+nid).set({...d,at:Date.now(),by:ME.id});else await db.doc('courses/'+nid).update(d);await db.doc('coursekey/'+nid).set({course:nid,a:quiz.map(q=>q.a),at:Date.now(),by:ME.id});},'Course saved')){try{audit(c.id==='new'?'added':'edited','courses',nid,d.title);}catch(_){}TRE=null;closeLayer();TRN.open=nid;render();}return;}
  if(f.id==='trnQuiz'){e.preventDefault();const c=trnAll().find(x=>x.id===f.dataset.id);if(!c)return;const Q=c.quiz||[],ans=[];for(let i=0;i<Q.length;i++){const v=(f.querySelector(`input[name="q${i}"]:checked`)||{}).value;if(v==null){toast('Answer question '+(i+1)+'.');return;}ans.push(+v);}
    const btn=f.querySelector('button.pri');if(btn)btn.disabled=true;let res=null;
    try{if(S.cloud&&!S.demo){res=await gasApi('trnQuiz',{course:c.id,ans});if(res&&res.rec)await db.doc(`trainrec/${ME.id}_${c.id}`).set(res.rec).catch(()=>{});}   // the server marks the answers and saves the result
      else{const key=(trnKey(c)||{}).a||[],ok=ans.filter((v,i)=>+v===+key[i]).length,score=Math.round(ok/Q.length*100),passed=score>=(pplN(c.pass)||70),r=trnRec(c)||{};
        if(await trnMark(c,{score,passed,tries:(r.tries||0)+1,...(passed&&!r.passed?{passAt:Date.now()}:{})}))res={score,passed};}}
    catch(err){toast(/Unknown request/i.test(err.message||'')?'The quiz needs the server update — ask the admin.':(err.message||'Could not send the answers'));}
    if(btn)btn.disabled=false;PPL.dirty=false;
    if(res){toast(res.passed?`Passed — ${res.score}%`:`${res.score}% — the pass mark is ${pplN(c.pass)||70}%. Read the lessons again and retry.`);render();}}});

/* ================= Performance reviews ================= */
const PF={open:'',per:'',start:false};
const PF_RATE=['','Needs improvement','Below expectations','Meets expectations','Exceeds expectations','Outstanding'];
const PF_DEF={'Draftsman':['Drawings issued on time','Accuracy — few revisions sent back','Follows office CAD standards','Daily log book and attendance'],
  'Architect':['Design deliverables on time','Client feedback and approvals','Coordination with structure and MEP','Mentoring and teamwork'],
  'Structural engineer':['Designs and drawings on time','Checking accuracy','Site queries answered quickly','Learning and teamwork'],
  'Site engineer':['Work progress against schedule','Quality and safety on site','Daily reports and photos','Material and labour control'],
  'Supervisor':['Work progress against schedule','Quality and safety on site','Labour management','Daily reports'],
  'Project manager':['Projects on time and budget','Client satisfaction','Team coordination','Billing and collections'],
  _:['Work done on time','Quality of work','Communication and teamwork','Attendance and daily log book']};
function pfPeriods(){const d=new Date(),y=d.getFullYear(),q=Math.floor(d.getMonth()/3),out=[];for(let k=0;k<6;k++){let qq=q-k,yy=y;while(qq<0){qq+=4;yy--;}const a=new Date(yy,qq*3,1),b=new Date(yy,qq*3+3,0);out.push({k:`Q${qq+1} ${yy}`,from:isoD(a),to:isoD(b)});}return out;}
const pfMgr=p=>{const t=(D.team||[]).find(x=>x.account===p.user);return (t&&t.mgr&&t.mgr!==p.user?t.mgr:'')||p.mgr||'';};   // today's reporting manager (Team page), else the one set at the start
const pfCan=p=>!!p&&!S.viewAs&&p.user!==ME.id&&(isAdmin()||pfMgr(p)===ME.id||p.mgr===ME.id);   // the admin or the reviewer — never your own review
const pfSee=p=>!!p&&(isAdmin()&&!S.viewAs||p.user===ME.id||pfMgr(p)===ME.id||p.mgr===ME.id);
const pfAll=()=>(D.perf||[]).filter(pfSee);
function pfKpi(uid,from,to){const end=to>today()?today():to,att=attStats(uid,from,end);
  const wd=workDays(from,end).filter(d=>checkIn(uid,d)&&!onLeave(uid,d)),wds=new Set(wd),logs=(D.eod||[]).filter(x=>x.user===uid&&wds.has(x.date)).length;
  const lv=leavesOf(uid).filter(l=>l.status==='Approved'&&l.from<=to&&(l.to||l.from)>=from).reduce((s,l)=>s+(l.half?0.5:workDays(l.from>from?l.from:from,(l.to||l.from)<to?(l.to||l.from):to).length),0);
  const tm=(D.team||[]).find(t=>t.account===uid)||{},mine=t=>[].concat(t.who||[]).map(String).some(w=>w===uid||w===tm.id);
  const T=[...(D.tasks||[]),...(D.dtasks||[])].filter(t=>mine(t)&&t.due&&t.due>=from&&t.due<=end),done=T.filter(t=>t.status==='Completed').length,late=T.filter(t=>t.status!=='Completed'&&t.due<today()).length;
  const ms=x=>{const v=+x||0;return v?isoD(new Date(v)):'';},docs=(D.documents||[]).filter(d=>String(d.upby||d.by||'')===uid&&((d.files||[]).length||d.link)&&ms(d.at)>=from&&ms(d.at)<=to),back=docs.filter(d=>d.status==='Sent back').length;
  const tr=(D.trainrec||[]).filter(r=>r.user===uid&&r.passed&&ms(r.passAt||r.at)>=from&&ms(r.passAt||r.at)<=to).length;
  return [['Attendance',workDays(from,end).length?att.pct+'%':'—'],['Late days',att.late],['Leave days',lv],['Log book filled',`${Math.min(logs,wd.length)}/${wd.length} days`],['Tasks due & done',`${done}/${T.length}`],['Tasks overdue',late],['Drawings uploaded',docs.length],['Now sent back for correction',back],['Courses passed',tr]];}
const pfR=v=>{v=Math.round(+v||0);return v>=1&&v<=5?v:0;};   // a rating is a whole number 1–5, nothing else
const pfScore=p=>{const G=p.goals||[],r=(p.mr||{}).r||[];let w=0,s=0;G.forEach((g,i)=>{const v=pfR(r[i]);if(v){w+=(pplN(g.w)||1);s+=(pplN(g.w)||1)*v;}});return w?Math.round(s/w*10)/10:null;};
function vPerf(){if(PF.open){const p=(D.perf||[]).find(x=>x.id===PF.open);if(p&&pfSee(p))return pfOne(p);PF.open='';}
  const P=pfPeriods();if(!PF.per)PF.per=P[0].k;const adm=isAdmin()&&!S.viewAs,team=(adm?pplStaff():pplStaff().filter(t=>t.mgr===ME.id)).filter(t=>t.account!==ME.id);
  const L=pfAll().filter(p=>p.period===PF.per),mine=(D.perf||[]).filter(p=>p.user===ME.id).sort((a,b)=>String(b.from).localeCompare(String(a.from)));
  const cls=s=>s==='Done'?'p-green':s==='Manager review'?'p-amber':'p-blue';
  return header('Performance reviews',adm?`<button class="btn pri" data-pfstart="1">${ico('plus')}<span>Start reviews</span></button>`:'')+
   (mine.length&&!S.viewAs?`<div class="box"><div class="box-h">${ico('target')}<h2>My reviews</h2></div>${mine.map(p=>`<button type="button" class="nt-row" data-pfopen="${esc(p.id)}"><span style="flex:1"><b>${esc(p.period)}</b><br><span class="code">${(p.goals||[]).length} goals${pfMgr(p)?' · reviewer '+esc(nm(pfMgr(p))):''}</span></span><span class="pill ${cls(p.status)}">${esc(p.status==='Goals set'||p.status==='Self review'?'Your self review is due':p.status)}${p.status==='Done'&&p.final!=null?' · '+pplN(p.final)+'/5':''}</span></button>`).join('')}</div>`:'')+
   (adm||team.length?`<div class="box"><div class="box-h">${ico('users')}<h2>${adm?'Team reviews':'People reporting to you'}</h2><select id="pfPer" style="width:auto;margin-left:auto">${P.map(x=>`<option ${x.k===PF.per?'selected':''}>${esc(x.k)}</option>`).join('')}${[...new Set((D.perf||[]).map(p=>p.period))].filter(k=>!P.some(x=>x.k===k)).map(k=>`<option ${k===PF.per?'selected':''}>${esc(k)}</option>`).join('')}</select></div>
     ${team.map(t=>{const p=L.find(x=>x.user===t.account);return p?`<button type="button" class="nt-row" data-pfopen="${esc(p.id)}"><span style="flex:1"><b>${esc(t.name)}</b><br><span class="code">${esc(t.role)}${pfMgr(p)?' · reviewer '+esc(nm(pfMgr(p))):''}</span></span><span class="pill ${cls(p.status)}">${esc(p.status)}${p.status==='Done'&&p.final!=null?' · '+pplN(p.final)+'/5':''}</span></button>`
       :`<div class="srow"><span style="flex:1"><b>${esc(t.name)}</b><br><span class="code">${esc(t.role)}</span></span><span class="pill p-grey">Not started</span></div>`;}).join('')||'<div class="empty">No staff yet.</div>'}</div>`
     :(!mine.length?`<div class="box hero-empty">${ico('target')}<h2>No reviews yet</h2><p>When the admin starts a review for you, set out your goals and self review here.</p></div>`:''));}
function pfStart(){const P=pfPeriods(),ppl=pplStaff().filter(t=>t.account!==ME.id);   // your own review is started by another admin
  document.getElementById('layer').innerHTML=`<div class="drawer"><form class="pane" id="pfStartForm"><div class="pane-h"><h2>Start reviews</h2><button type="button" class="btn ghost" data-close aria-label="Close">${ico('x')}</button></div>
   <div class="pane-b" style="display:grid;gap:12px"><label>Period<select name="per">${P.map(x=>`<option value="${esc(x.k)}" ${x.k===PF.per?'selected':''}>${esc(x.k)} (${fd(x.from)} – ${fd(x.to)})</option>`).join('')}</select></label>
    <div><div class="code" style="margin-bottom:4px">People</div><div class="srow" style="flex-wrap:wrap;gap:4px 14px;padding:0">${ppl.map(t=>`<label class="pl-chk"><input type="checkbox" data-pfwho="${esc(t.account)}" checked> ${esc(t.name)} <span class="code">${esc(t.role)}</span></label>`).join('')}</div></div>
    <div class="note">${ico('info')}<span>Each person gets 4 goals for their role (you can change them in each review), with the numbers BuildMitr already has — attendance, log book, tasks, drawings sent back, courses. The reviewer is their reporting manager (Team page), otherwise you.</span></div></div>
   <div class="pane-f"><button class="btn pri">${ico('check')}<span>Start</span></button><button type="button" class="btn ghost" data-close>Cancel</button></div></form></div>`;}
function pfOne(p){const can=pfCan(p),me=p.user===ME.id&&!S.viewAs,G=p.goals||[],done=p.status==='Done',sr=(p.self||{}).r||[],mr=me&&!done&&!can?[]:((p.mr||{}).r||[]);   // the reviewer's draft is shown to the person only when the review is finished
  const selfEdit=me&&!done&&p.status!=='Manager review',mgrEdit=can&&!done,goalEdit=can&&!done&&p.status!=='Manager review';
  const sel=(attr,i,v,on)=>{v=pfR(v);return on?`<select ${attr}="${i}" style="width:auto"><option value="">—</option>${[1,2,3,4,5].map(n=>`<option value="${n}" ${v===n?'selected':''}>${n} · ${PF_RATE[n]}</option>`).join('')}</select>`:(v?`<b>${v}</b> <span class="code">${PF_RATE[v]}</span>`:'<span class="code">—</span>');};
  return header(`${esc(nm(p.user))} · ${esc(p.period)}`)+
   `<div class="box"><div class="srow"><button type="button" class="btn sm ghost" data-pfopen="">${ico('arrow-left')}<span>All reviews</span></button><span class="pill ${done?'p-green':'p-amber'}">${esc(p.status)}</span><span class="code">${fd(p.from)} – ${fd(p.to)} · reviewer ${esc(nm(pfMgr(p)))}</span>${done&&p.final!=null?`<b style="margin-left:auto">Final ${pplN(p.final)}/5</b>`:''}</div></div>`+
   `<div class="box"><div class="box-h">${ico('bar-chart-3')}<h2>From BuildMitr</h2><span class="code">${p.user===ME.id||isAdmin()||p.mgr===ME.id?'live for this period':''}</span></div><div class="tiles">${pfKpi(p.user,p.from,p.to).map(([l,v])=>`<div class="tile"><b>${esc(String(v))}</b><span>${esc(l)}</span></div>`).join('')}</div></div>`+
   `<form class="box" id="pfForm" data-id="${esc(p.id)}"><div class="box-h">${ico('target')}<h2>Goals</h2>${goalEdit?`<button type="button" class="btn sm" data-pfgadd="1">${ico('plus')}<span>Add goal</span></button>`:''}</div>
    ${G.map((g,i)=>`<div class="lbs-q" style="margin:0 16px 8px">${goalEdit?`<div class="srow" style="padding:0;gap:6px;flex-wrap:wrap"><input data-pfg="${i}" value="${esc(g.t)}" style="flex:1 1 100%" aria-label="Goal ${i+1}"><label class="code">Weight<input data-pfw="${i}" type="number" min="1" max="10" value="${pplN(g.w)||1}" style="max-width:70px"></label><button type="button" class="btn sm ghost warn" data-pfgdel="${i}" aria-label="Remove goal">${ico('trash-2')}</button></div>`:`<b>${i+1}. ${esc(g.t)}</b> <span class="code">weight ${pplN(g.w)||1}</span>`}
      <div class="srow" style="padding:6px 0 0;flex-wrap:wrap;gap:6px 16px"><span style="white-space:nowrap"><span class="code">Self:</span> ${sel('data-pfs',i,sr[i],selfEdit)}</span><span style="white-space:nowrap"><span class="code">Reviewer:</span> ${me&&!done&&!can?'<span class="code">shown when the review is finished</span>':sel('data-pfm',i,mr[i],mgrEdit)}</span></div></div>`).join('')||'<div class="empty">No goals.</div>'}
    <div style="padding:0 16px 14px;display:grid;gap:10px"><label class="code">Self review — what went well, what to improve${selfEdit?`<textarea name="sc" rows="3">${esc((p.self||{}).c||'')}</textarea>`:`<div class="nt-body">${pplText((p.self||{}).c)||'—'}</div>`}</label>
     ${can||done?`<label class="code">Reviewer's comments and plan for next period${mgrEdit?`<textarea name="mc" rows="3">${esc((p.mr||{}).c||'')}</textarea>`:`<div class="nt-body">${pplText((p.mr||{}).c)||'—'}</div>`}</label>`:''}
     <div class="srow" style="padding:0;flex-wrap:wrap">${selfEdit?`<button class="btn" name="go" value="selfsave">${ico('check')}<span>Save</span></button><button class="btn pri" name="go" value="selfsend">${ico('send')}<span>Submit self review</span></button>`:''}
      ${goalEdit?`<button class="btn" name="go" value="goals">${ico('check')}<span>Save goals</span></button>`:''}
      ${mgrEdit?`<button class="btn" name="go" value="mgrsave">${ico('check')}<span>Save</span></button><button class="btn pri" name="go" value="finish">${ico('award')}<span>Finish review</span></button>`:''}
      ${done&&isAdmin()&&!S.viewAs?`<button class="btn" name="go" value="reopen">${ico('rotate-ccw')}<span>Reopen</span></button>`:''}</div></div></form>`;}
function pfRead(f,p){const G=(p.goals||[]).map((g,i)=>({t:String((f.querySelector(`[data-pfg="${i}"]`)||{}).value??g.t).trim().slice(0,200),w:Math.max(1,Math.min(10,+((f.querySelector(`[data-pfw="${i}"]`)||{}).value??g.w)||1))}));
  const rd=a=>(p.goals||[]).map((_,i)=>{const x=f.querySelector(`[${a}="${i}"]`);return x?pfR(x.value):0;});return {G,sr:rd('data-pfs'),mr:rd('data-pfm')};}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#pfForm button[name=go]');if(b)PF.go=b.value;},true);   // older phones do not say which button sent the form
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-pfopen],[data-pfstart],[data-pfgadd],[data-pfgdel]');if(!b)return;const ds=b.dataset;
  if(ds.pfopen!==undefined){PF.open=ds.pfopen;render();scrollTo(0,0);return;}
  if(ds.pfstart){if(isAdmin()&&!S.viewAs)pfStart();return;}
  const f=document.getElementById('pfForm'),p=f&&(D.perf||[]).find(x=>x.id===f.dataset.id);if(!p||!pfCan(p))return;const {G}=pfRead(f,p);
  if(ds.pfgadd)G.push({t:'New goal',w:1});else G.splice(+ds.pfgdel,1);
  if(await write(()=>db.doc('perf/'+p.id).update({goals:G}),null))render();});
document.addEventListener('change',e=>{if(e.target.id==='pfPer'){PF.per=e.target.value;render();}});
document.addEventListener('submit',async e=>{const f=e.target;
  if(f.id==='pfStartForm'){e.preventDefault();if(!isAdmin()||S.viewAs)return;const per=pfPeriods().find(x=>x.k===f.elements.per.value);if(!per)return;const who=pplTicked(f,'data-pfwho');if(!who.length){toast('Tick at least one person.');return;}
    const have=new Set((D.perf||[]).filter(p=>p.period===per.k).map(p=>p.user)),nw=who.filter(u=>!have.has(u));if(!nw.length){toast('They already have a review for '+per.k+'.');return;}
    const ok=await write(async()=>{for(const u of nw){const t=(D.team||[]).find(x=>x.account===u)||{};await db.doc(`perf/${u}_${per.k.replace(/\s+/g,'')}`).set({user:u,name:t.name||'',role:t.role||'',mgr:t.mgr&&t.mgr!==u?t.mgr:ME.id,period:per.k,from:per.from,to:per.to,goals:(PF_DEF[t.role]||PF_DEF._).map(x=>({t:x,w:1})),self:{},mr:{},status:'Goals set',at:Date.now(),by:ME.id});}},`${nw.length} review${nw.length>1?'s':''} started for ${per.k}`);
    if(ok){PF.per=per.k;closeLayer();render();}return;}
  if(f.id!=='pfForm')return;e.preventDefault();const p=(D.perf||[]).find(x=>x.id===f.dataset.id);if(!p)return;const go=(e.submitter||{}).value||PF.go||'';PF.go='';const {G,sr,mr}=pfRead(f,p);
  if(go==='selfsave'||go==='selfsend'){if(p.user!==ME.id||S.viewAs||['Done','Manager review'].includes(p.status))return;if(go==='selfsend'&&sr.some(v=>!v)){toast('Rate yourself on every goal first.');return;}
    if(await write(()=>db.doc('perf/'+p.id).update({self:{r:sr,c:String((f.elements.sc||{}).value||'').slice(0,4000),at:Date.now()},...(go==='selfsend'?{status:'Manager review'}:{})}),go==='selfsend'?'Self review sent to '+nm(pfMgr(p)):'Saved')){PPL.dirty=false;render();}return;}
  if(!pfCan(p))return;
  if(go==='goals'){if(G.some(g=>!g.t)){toast('Write each goal, or remove it.');return;}if(await write(()=>db.doc('perf/'+p.id).update({goals:G}),'Goals saved')){PPL.dirty=false;render();}return;}
  if(go==='reopen'){if(isAdmin()&&await write(()=>db.doc('perf/'+p.id).update({status:'Manager review',final:null,doneAt:null}),'Review reopened')){try{audit('reopened','perf',p.id,`${nm(p.user)} ${p.period}`);}catch(_){}render();}return;}
  if(go==='mgrsave'||go==='finish'){if(go==='finish'&&!G.length){toast('Add at least one goal first.');return;}if(go==='finish'&&mr.some(v=>!v)){toast('Give a rating for every goal first.');return;}
    const rec={mr:{r:mr,c:String((f.elements.mc||{}).value||'').slice(0,4000),at:Date.now(),by:ME.id}};const fin=go==='finish'?pfScore({...p,...rec}):null;
    if(go==='finish'&&p.status!=='Manager review'&&!confirm(`${nm(p.user)} has not submitted a self review yet. Finish the review anyway?`))return;
    if(await write(()=>db.doc('perf/'+p.id).update({...rec,...(go==='finish'?{status:'Done',final:fin,doneAt:Date.now()}:{})}),go==='finish'?`Review finished — ${fin}/5`:'Saved')){if(go==='finish')try{audit('finished','perf',p.id,`${nm(p.user)} ${p.period}: ${fin}/5`);}catch(_){}PPL.dirty=false;render();}}});

/* ================= My day: things to do here ================= */
function pplDayBox(){if(S.viewAs||!ME||!ME.id||PPL_NO.includes(meRole()))return '';const kb=kbPending(),tr=trnDue(),pf=(D.perf||[]).filter(p=>p.user===ME.id&&['Goals set','Self review'].includes(p.status)),as=asMine();
  const rv=(D.perf||[]).filter(p=>pfMgr(p)===ME.id&&p.user!==ME.id&&p.status==='Manager review');
  const rows=[kb.length?`<button type="button" class="nt-row" data-go="kb">${ico('book-open')}<span style="flex:1">${kb.length} SOP${kb.length>1?'s':''} to read and accept</span></button>`:'',
    tr.length?`<button type="button" class="nt-row" data-go="training">${ico('graduation-cap')}<span style="flex:1">${tr.length} course${tr.length>1?'s':''} to finish${tr.some(c=>c.dueDate&&c.dueDate<today())?' — some are overdue':''}</span></button>`:'',
    pf.length?`<button type="button" class="nt-row" data-go="perf">${ico('target')}<span style="flex:1">Your self review for ${esc(pf[0].period)} is due</span></button>`:'',
    rv.length?`<button type="button" class="nt-row" data-go="perf">${ico('target')}<span style="flex:1">${rv.length} review${rv.length>1?'s':''} waiting for your rating</span></button>`:'',
    as.length?`<button type="button" class="nt-row" data-go="assets">${ico('laptop')}<span style="flex:1">${as.length} company asset${as.length>1?'s':''} with you</span></button>`:'',
    ...(pplBoss()?(()=>{const A=D.assets||[],due=A.filter(a=>asDue(a).length).length,left=A.filter(asLeft).length;return [due?`<button type="button" class="nt-row" data-go="assets">${ico('calendar-clock')}<span style="flex:1">${due} asset renewal${due>1?'s':''} / warrant${due>1?'ies':'y'} due in 30 days</span></button>`:'',left?`<button type="button" class="nt-row" data-go="assets">${ico('alert-triangle')}<span style="flex:1">Collect ${left} asset${left>1?'s':''} from people who left</span></button>`:''];})():[])].filter(Boolean);
  return rows.length?`<div class="box"><div class="box-h">${ico('users')}<h2>For you</h2></div>${rows.join('')}</div>`:'';}
if(typeof bmWrap==='function')bmWrap([["trnCert", "Training certificate", "Making the PDF", "award"]]);
PK.done("people");
