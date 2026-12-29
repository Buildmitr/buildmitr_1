/* bm-build:ef25b0c143e1 */
/* BuildMitr page code: drawings */
/* every revision's files stay on the row (newest first under the current one) until someone deletes that revision */
const DLRV={};
function dlOlder(x,c){const old=(x.all||[]).filter(o=>o.id!==(c&&c.id)).sort((a,b)=>(b.at||0)-(a.at||0));if(!old.length)return '';
  const key=(S.proj||'')+'|'+DL.disc+'|'+x.k,open=DLRV[key],show=open?old:old.slice(0,3),E=v=>esc(encodeURIComponent(String(v||'')));
  const one=o=>{const sup=o.status==='Superseded',fs=o.files||[];return `<div class="dl-rev"><span class="pill p-grey">${esc(o.rev||'—')}</span> ${sup?`<span class="pill p-red">Superseded — do not use</span>`:`<span class="code">${esc(apStatus(o))}</span>`} <span class="code">${o.at?esc(fdAtT(o.at)):''}${o.fu?' · '+esc(upWho(o)):''}</span>
    <div class="dl-files">${fs.map(ff=>`<span class="dl-f"><a href="/_blob/${esc(ff.id)}" target="_blank" rel="noopener" aria-label="${esc(ff.name)} (${esc(o.rev||'earlier')}${sup?', superseded':''})">${ico(fileIco(ff))}${esc(ff.name)}</a><button type="button" class="btn sm ghost" data-fshare="${E(ff.id)}|${E(ff.name)}|${E(ff.type||'')}|${E(x.k+' '+(o.rev||'')+(sup?' (superseded)':''))}" aria-label="Share ${esc(ff.name)}">${ico('share-2')}</button></span>`).join('')}${safeUrl(o.link)?`<a class="btn sm ghost" href="${esc(safeUrl(o.link))}" target="_blank" rel="noopener noreferrer">${ico('external-link')}Link</a>`:''}${!fs.length&&!safeUrl(o.link)?'<span class="code">No file</span>':''}${dlDelBtn(o,1)}</div></div>`;};
  const body=`${show.map(one).join('')}${old.length>3?`<button type="button" class="btn sm ghost" data-dlrvmore="${esc(key)}" aria-expanded="${open?'true':'false'}">${open?'Show fewer':'Show all '+old.length+' earlier revisions'}</button>`:''}`;
  if(relHide())return `<details class="dl-revs2"><summary class="code dl-revh">Earlier revisions (${old.length}) — for reference only</summary>${body}</details>`;   // site staff and clients: folded, so the current revision is the one they build from
  return `<div class="dl-revs2"><div class="code dl-revh">Earlier revisions — kept</div>${body}</div>`;}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-dlrvmore]');if(!b)return;const k=b.dataset.dlrvmore;DLRV[k]=!DLRV[k];render();});
function relBadge(d){if(!d||!isDrawing(d)||relHide()||!((d.files||[]).length||d.link)||d.status==='Superseded')return '';
  return d.rel?`<span class="pill p-green" title="Released by ${esc(nm(d.rel.by))}, ${esc(fdAt(d.rel.at))}">${ico('eye')} Visible to site & client</span>`
    :`<span class="pill p-grey" title="Clients and site engineers can't see it until the admin releases it">${ico('eye-off')} Not released</span>`;}
function relBtn(d){if(!d||!relCan()||!isDrawing(d)||!((d.files||[]).length||d.link)||d.status==='Superseded')return '';
  if(d.rel)return `<button type="button" class="btn sm ghost" data-dlrel="${esc(d.id)}|0" title="Hide from clients and site engineers">${ico('eye-off')}<span>Withdraw</span></button>`;
  return apStage(d)>=3?`<button type="button" class="btn sm pri" data-dlrel="${esc(d.id)}|1">${ico('send')}<span>Release to site & client</span></button>`:'';}
async function relSet(ids,on){const list=ids.map(id=>D.documents.find(x=>x.id===id)).filter(Boolean).map(d=>['documents',d.id,{rel:on?{by:ME.id,at:Date.now()}:null}]);   // only this field: the rest of each drawing stays as saved
  if(!list.length)return;await write(()=>dbMerge(list),on?`${list.length>1?list.length+' drawings':'Drawing'} released to site engineers & clients`:'Withdrawn — clients and site engineers no longer see it');render();}
function dleOpen(){DLE.L=JSON.parse(JSON.stringify(dlLib(S.proj))).map(t=>({...t,groups:t.groups.map(g=>({...g,items:g.items.map(i=>({...i,o:i.o||i.n}))}))}));
  DLE.t=Math.max(0,DLE.L.findIndex(t=>t.k===DL.disc));DLE.own=!!(proj(S.proj)||{}).drawLib;dleDraw();}
function dleDraw(){const L=DLE.L,T=L[DLE.t];
  const up=(a,i,dir)=>`<button type="button" class="btn sm ghost" data-dlemv="${a}|${i}|${dir}" aria-label="Move ${dir<0?'up':'down'}">${dir<0?'↑':'↓'}</button>`;
  const grp=(G,gi)=>`<div class="dle-grp"><div class="dle-ghead">${ico('folder-open')}<input type="text" value="${esc(G.g)}" data-dleg="${gi}" placeholder="${T.groups.length>1?'Sub-folder name':'Sub-folder name (optional)'}" aria-label="Sub-folder name">
      ${up('g',gi,-1)}${up('g',gi,1)}<button type="button" class="btn sm ghost warn" data-dledelg="${gi}" aria-label="Remove sub-folder">${ico('trash-2')}</button></div>
    ${G.items.map((it,ii)=>`<div class="dle-row"><input type="text" value="${esc(it.n)}" data-dlei="${gi}|${ii}" aria-label="Drawing name">
      <label class="pl-chk"><input type="checkbox" data-dlepf="${gi}|${ii}" ${dlPf(DLE.L&&DLE.L[DLE.t]?DLE.L[DLE.t].k:'',it)?'checked':''}> Each floor</label>
      ${up('i',gi+':'+ii,-1)}${up('i',gi+':'+ii,1)}<button type="button" class="btn sm ghost warn" data-dledeli="${gi}|${ii}" aria-label="Remove ${esc(it.n)}">${ico('trash-2')}</button></div>`).join('')}
    <button type="button" class="btn sm" data-dleaddi="${gi}">${ico('plus')}<span>Add drawing</span></button></div>`;
  document.getElementById('layer').innerHTML=`<div class="drawer qa-drawer"><div class="pane"><div class="pane-h"><h2>Edit drawings list</h2><button type="button" class="btn ghost" data-close aria-label="Close">${ico('x')}</button></div>
   <div class="pane-b" id="dleBody">
    <div class="code" style="margin-bottom:8px">Folders are the tabs; sub-folders make the drop-down. Tick “Each floor” to list a drawing once per floor.</div>
    <div class="dle-tabs">${L.map((t,i)=>`<button type="button" class="btn sm ${i===DLE.t?'pri':''}" data-dlet="${i}">${esc(t.l||t.k)}</button>`).join('')}<button type="button" class="btn sm ghost" data-dleaddt>${ico('plus')}<span>Folder</span></button></div>
    ${T?`<div class="dle-ghead"><label class="code" style="min-width:90px">Folder name</label><input type="text" value="${esc(T.l||T.k)}" data-dletl aria-label="Folder name">
      <button type="button" class="btn sm ghost" data-dlemvt="-1" aria-label="Move folder left">←</button><button type="button" class="btn sm ghost" data-dlemvt="1" aria-label="Move folder right">→</button>
      <button type="button" class="btn sm ghost warn" data-dledelt>${ico('trash-2')}<span>Remove folder</span></button></div>
    ${T.groups.map(grp).join('')}
    <button type="button" class="btn sm" data-dleaddg>${ico('folder-plus')}<span>Add sub-folder</span></button>`:''}
   </div>
   <div class="pane-f srow dle-foot" style="flex-wrap:wrap;gap:8px">
    <button type="button" class="btn pri" data-dlesave="all">${ico('check')}<span>Save for all projects</span></button>
    <button type="button" class="btn" data-dlesave="proj">${ico('check')}<span>Only for ${esc(pname(S.proj))}</span></button>
    ${DLE.own?`<button type="button" class="btn ghost" data-dlesave="unproj">Use company list for this project</button>`:''}
    <button type="button" class="btn ghost" data-dlesave="reset">Back to standard list</button>
    <button type="button" class="btn ghost" data-close>Cancel</button></div></div></div>`;}
async function dleSave(how){const pid=S.proj;
  if(how==='reset'||how==='unproj'){const list=[];if(how==='reset')list.push(['org','drawlib',{tabs:null}]);if(proj(pid)&&proj(pid).drawLib)list.push(['projects',pid,{...recOf(proj(pid)),drawLib:null}]);
    if(await write(()=>dbBatch(list),how==='reset'?'Back to the standard drawings list':'This project now uses the company list')){closeLayer();render();}return;}
  const L=[],seen=new Set();
  for(const t of DLE.L){const l=String(t.l||t.k).trim();if(!l){toast('A folder needs a name');return;}if(seen.has(l.toLowerCase())){toast(`Two folders are called “${l}”`);return;}seen.add(l.toLowerCase());
    const k=t.nw?l:t.k;const gs=[],gseen=new Set();
    for(const g of t.groups){const gn=String(g.g||'').trim();if(gn&&gseen.has(gn.toLowerCase())){toast(`Two sub-folders in “${l}” are called “${gn}”`);return;}gseen.add(gn.toLowerCase());
      const items=g.items.map(i=>({n:String(i.n||'').trim(),pf:!!i.pf,...(i.pfOff?{pfOff:true}:{}),o:i.o})).filter(i=>i.n);gs.push({g:gn,items});}
    if(gs.length>1&&gs.some(g=>!g.g)){toast(`Name every sub-folder in “${l}”`);return;}
    L.push({k,l,groups:gs});}
  /* renamed drawings keep their uploads */
  const mig=[];L.forEach(t=>t.groups.forEach(g=>g.items.forEach(i=>{if(i.o&&i.o!==i.n){const ob=i.o.replace(/s$/,''),nb=i.n.replace(/s$/,'');
    D.documents.filter(d=>d.disc===t.k&&(how!=='proj'?!(proj(d.project)&&proj(d.project).drawLib)||d.project===pid:d.project===pid)).forEach(d=>{const k=d.dkey||d.title;let nk=null;if(k===i.o)nk=i.n;else if(String(k).startsWith(ob+' — '))nk=nb+String(k).slice(ob.length);
      if(nk)mig.push(['documents',d.id,{...recOf(d),dkey:nk,title:d.title===k?nk:d.title}]);});}delete i.o;})));
  const list=[...mig];
  if(how==='proj')list.push(['projects',pid,{...recOf(proj(pid)),drawLib:L}]);
  else{list.push(['org','drawlib',{tabs:L}]);if(proj(pid)&&proj(pid).drawLib)list.push(['projects',pid,{...recOf(proj(pid)),drawLib:null}]);}
  if(await write(()=>dbBatch(list),how==='proj'?`Drawings list saved for ${pname(pid)}`:'Drawings list saved for all projects')){DLE.L=null;closeLayer();render();}}
function dlMissing(pid){return dlLib(pid).map(T=>({T,items:dlItems(pid,T.k).filter(x=>!x.has)})).filter(g=>g.items.length);}
function vDlMissing(pid){const gs=dlMissing(pid),tot=gs.reduce((a,g)=>a+g.items.length,0),all=dlLib(pid).reduce((a,T)=>a+dlItems(pid,T.k).length,0);
  const canT=CANW&&(canEditView('dtasks')||canEditView('tasks'));
  const txt=`*Drawings still missing — ${pname(pid)}* (${tot} of ${all})\n`+gs.map(g=>`\n*${g.T.l||g.T.k}*\n`+g.items.map(x=>'☐ '+x.k).join('\n')).join('\n');
  return header('Missing drawings',`<button class="btn" data-dlmiss="0">${ico('arrow-left')}Drawings library</button>${tot?`<button type="button" class="btn" data-sharesum="${esc(txt)}" data-sharettl="Missing drawings ${esc(pname(pid))}">${ico('share-2')}<span>Share list</span></button>`:''}`)+
  `<div class="box"><div class="dl-prog"><div class="prog"><i style="width:${all?Math.round((all-tot)/all*100):0}%"></i></div><span class="code">${all-tot} of ${all} drawings uploaded · <b>${tot} missing</b></span></div>
   ${gs.length?gs.map(g=>`<div class="al-g">${esc(g.T.l||g.T.k)}<span class="code">${g.items.length} missing</span></div>${g.items.map(x=>{const tk=[...(D.dtasks||[]),...(D.tasks||[])].find(t=>t.project===pid&&!['Completed'].includes(t.status)&&(t.title===`Prepare ${x.k}`||t.doneFile===x.k));
     return `<div class="al-row"><span class="al-ic">${ico('file-text')}</span><div class="al-tx"><div>${esc(x.k)}</div><div class="code">${x.grp&&x.grp!=='General'?esc(x.grp)+' · ':''}${tk?`Task: ${esc(pnm(tk.who))} · ${esc(tk.status||'Not started')}${tk.due?' · due '+esc(fd(tk.due)):''}`:'No one is working on it'}</div></div>
       <button type="button" class="btn sm" data-dlmissgo="${esc(g.T.k)}">Open</button>${canT&&!tk?`<button type="button" class="btn sm pri" data-dlmtask="${esc(g.T.k)}|${esc(x.k)}">${ico('plus')}<span>Give as task</span></button>`:''}</div>`;}).join('')}`).join('')
   :`<div class="hero-empty">${ico('check')}<h2>Nothing missing</h2><p>Every drawing in the list for this project has been uploaded.</p></div>`}</div>`;}
/* ---- Deleted drawings: revisions the admin / project manager deleted; each can be restored for 30 days ---- */
const DLB={pid:'',items:null,busy:false,err:'',days:30,doing:{}};
function dlBinCan(pid){pid=pid||(S.proj!=='all'?S.proj:'');return !!(CANW&&!S.viewAs&&!S.demo&&S.cloud&&typeof isBoss==='function'&&isBoss()&&!(proj(pid)||{}).shared);}   // a project another company shares with us: its deleted drawings are theirs
async function dlBinLoad(pid,force){if(DLB.busy||(!force&&DLB.pid===pid&&DLB.items))return;if(DLB.pid!==pid)DLB.items=null;DLB.busy=true;DLB.pid=pid;DLB.err='';
  try{const j=await gasApi('binList',{project:pid});if(DLB.pid===pid){DLB.items=(j.items||[]).filter(x=>x&&x.id&&x.d);DLB.days=+j.days||30;}}
  catch(e){DLB.err=/Unknown request/i.test(String(e&&e.message||''))?'Deleted drawings need the server update — ask for it to be deployed.':/reach|internet|network/i.test(String(e&&e.message||''))?'No internet — try again when you are online.':'Could not load: '+((e&&e.message)||e);if(DLB.pid===pid&&!DLB.items)DLB.items=[];}
  finally{DLB.busy=false;if(S.view==='drawlib'&&DL.bin)render();}}
function vDlBin(pid){if(DLB.pid!==pid||DLB.items===null)dlBinLoad(pid);const L=DLB.pid===pid&&DLB.items?DLB.items:null,leftT=at=>{const ms=(+at||0)+DLB.days*864e5-Date.now(),d=Math.ceil(ms/864e5),h=Math.ceil(ms/36e5);return ms<=0?'restore today':ms>=864e5?d+' days left to restore':h+' hour'+(h>1?'s':'')+' left to restore';};
  return header('Deleted drawings',`<button class="btn" data-dlbin="0">${ico('arrow-left')}Drawings library</button><button type="button" class="btn" data-dlbinre ${DLB.busy?'disabled':''}>${ico('rotate-ccw')}<span>Refresh</span></button>`)+
  `<div class="box">${DLB.err?`<div class="mn-ban" role="status">${ico('alert-triangle')}<span>${esc(DLB.err)}</span></div>`:''}<p class="code" style="padding:12px 16px 0">Revisions deleted in ${esc(pname(pid))}. Each can be restored for ${DLB.days} days — after that it is removed for good and its file goes to Google Drive's trash.</p>
   ${L===null?`<p class="code" style="padding:16px">Loading…</p>`:L.length?L.map(x=>{const d=x.d||{},f=(d.files||[]);
     return `<div class="al-row"><span class="al-ic">${ico('file-text')}</span><div class="al-tx"><div><b>${esc(d.dkey||d.title||'Drawing')}</b> <span class="code">${esc(d.rev||'')}</span>${d.disc?` <span class="pill p-grey">${esc(d.disc)}</span>`:''}</div>
       <div class="code">${f.map(ff=>esc(ff.name||'file')).join(', ')||'—'}</div><div class="code">Deleted ${esc(fdAtT(x.at))}${x.by?' by '+esc(nm(x.by)):''} · ${leftT(x.at)}</div></div>
       <button type="button" class="btn sm pri" data-dlbinrs="${esc(x.id)}" ${DLB.doing[x.id]?'disabled':''}>${ico('rotate-ccw')}<span>${DLB.doing[x.id]?'Restoring…':'Restore'}</span></button></div>`;}).join('')
   :DLB.err?'':`<div class="hero-empty">${ico('trash-2')}<h2>Nothing deleted</h2><p>No drawing of this project was deleted in the last ${DLB.days} days.</p></div>`}</div>`;}
async function dlBinRestore(id){const x=(DLB.items||[]).find(y=>y.id===id);if(!x||DLB.doing[id])return;DLB.doing[id]=1;render();
  try{const j=await gasApi('binRestore',{id});const d=j.d||x.d||{};DLB.items=(DLB.items||[]).filter(y=>y.id!==id);   // the server also sets which revision is current (Superseded on the others)
    try{audit('restored','documents',id,`${d.dkey||d.title||''} ${d.rev||''}`);}catch(_){}
    try{if(window.bmPollNow)window.bmPollNow();}catch(_){}   // fetch it at once (otherwise in a few seconds)
    toast(`${d.rev||'Revision'} of “${d.dkey||d.title||'the drawing'}” restored`);}
  catch(e){toast(/Unknown request/i.test(String(e&&e.message||''))?'Restoring needs the server update':'Could not restore: '+((e&&e.message)||e));if(e&&(e.code==='missing'||e.code==='conflict'))dlBinLoad(DLB.pid,true);}
  finally{delete DLB.doing[id];render();}}
document.addEventListener('click',e=>{if(!e.target.closest)return;let b;
  if((b=e.target.closest('[data-dlbin]'))){DL.bin=b.dataset.dlbin==='1'&&dlBinCan();DL.miss=false;if(DL.bin){const pid=S.proj!=='all'?S.proj:'';if(pid)dlBinLoad(pid,true);}render();scrollTo(0,0);return;}
  if((b=e.target.closest('[data-dlbinre]'))){const pid=S.proj!=='all'?S.proj:'';if(pid)dlBinLoad(pid,true);render();return;}
  if((b=e.target.closest('[data-dlbinrs]'))){dlBinRestore(b.dataset.dlbinrs);return;}});
/* ---- one file of a revision (e.g. two files uploaded, one wrong): the admin / project manager removes just that file.
   It is kept on the drawing as "removed" and can be put back for 30 days. An approved revision keeps its signed files
   (the server refuses a change) — upload a new revision instead. ---- */
const DLF_DAYS=30;
function dlFCan(c){return !!(c&&(c.files||[]).length>1&&c.status!=='Approved'&&!(typeof apStage==='function'&&apStage(c)>=2)&&typeof dlCanDel==='function'&&dlCanDel(c));}   // once checked, the checked set of files stays (upload a new revision)
function dlFDelBtn(c,f){return dlFCan(c)?`<button type="button" class="btn sm ghost warn" data-dlfdel="${esc(c.id)}|${esc(f.id)}" title="Remove only this file (can be put back for ${DLF_DAYS} days)" aria-label="Remove ${esc(f.name)}">${ico('x')}</button>`:'';}
function dlFRemoved(c){const L=((c&&c.filesDel)||[]).filter(f=>f&&f.id&&Date.now()-(+f.delAt||0)<DLF_DAYS*864e5);if(!L.length||!(typeof dlCanDel==='function'&&dlCanDel(c))||c.status==='Approved'||(typeof apStage==='function'&&apStage(c)>=2))return '';
  return L.map(f=>{const left=Math.max(1,Math.ceil(((+f.delAt||0)+DLF_DAYS*864e5-Date.now())/864e5));return `<span class="dl-f dl-frm code" title="Removed ${esc(fdAtT(+f.delAt||0))}${f.by?' by '+esc(nm(f.by)):''}">${ico('trash-2')}<s>${esc(f.name||'file')}</s> <button type="button" class="btn sm ghost" data-dlfres="${esc(c.id)}|${esc(f.id)}" title="Put this file back (${left} day${left>1?'s':''} left)">${ico('rotate-ccw')}<span>Put back</span></button></span>`;}).join('');}
const dlFFresh=async()=>{try{if(window.bmPollNow)await Promise.race([window.bmPollNow(),new Promise(r=>setTimeout(r,4000))]);}catch(_){}};   // the latest copy from the server before changing the file list
async function dlFDel(id,fid){let d=(D.documents||[]).find(x=>x.id===id);if(!d||!dlFCan(d))return;const f=(d.files||[]).find(x=>x.id===fid);if(!f)return;
  if(!confirm(`Remove “${f.name||'this file'}” from ${d.dkey||d.title||'this drawing'}${d.rev?' '+d.rev:''}?\n\nThe other file${(d.files.length>2)?'s stay':' stays'}. You can put it back for ${DLF_DAYS} days.`))return;
  await dlFFresh();d=(D.documents||[]).find(x=>x.id===id);if(!d||!dlFCan(d)||!(d.files||[]).some(x=>x.id===fid)){toast('This drawing changed meanwhile — nothing was removed. Check it and try again.');render();return;}
  const now=Date.now(),at=(d.files||[]).findIndex(x=>x.id===fid),files=(d.files||[]).filter(x=>x.id!==fid),gone=[...((d.filesDel||[]).filter(x=>x&&x.id!==fid&&now-(+x.delAt||0)<DLF_DAYS*864e5)),{...f,delAt:now,by:ME.id,at}];
  if(await write(()=>db.doc('documents/'+id).update({files,filesDel:gone}),`${f.name||'File'} removed — put it back within ${DLF_DAYS} days`)){try{audit('removed file','documents',id,`${d.dkey||d.title||''} ${d.rev||''}: ${f.name||''}`);}catch(_){}render();}}
async function dlFRes(id,fid){await dlFFresh();const d=(D.documents||[]).find(x=>x.id===id);if(!d||!(typeof dlCanDel==='function'&&dlCanDel(d)))return;const f=(d.filesDel||[]).find(x=>x.id===fid);if(!f){render();return;}
  if(Date.now()-(+f.delAt||0)>=DLF_DAYS*864e5){toast(`It is more than ${DLF_DAYS} days since this file was removed — it can no longer be put back.`);render();return;}
  if(d.status==='Approved'||(typeof apStage==='function'&&apStage(d)>=2)){toast('This revision is checked or approved — its files can not change now. Upload a new revision instead.');return;}
  const g={...f},now=Date.now();delete g.delAt;delete g.by;delete g.at;const fs=(d.files||[]).filter(x=>x.id!==fid),pos=Math.max(0,Math.min(fs.length,Number.isFinite(+f.at)?+f.at:fs.length));fs.splice(pos,0,g);   // back in its old place
  if(await write(()=>db.doc('documents/'+id).update({files:fs,filesDel:(d.filesDel||[]).filter(x=>x&&x.id!==fid&&now-(+x.delAt||0)<DLF_DAYS*864e5)}),`${f.name||'File'} put back`)){try{audit('restored file','documents',id,`${d.dkey||d.title||''} ${d.rev||''}: ${f.name||''}`);}catch(_){}render();}}
document.addEventListener('click',e=>{if(!e.target.closest)return;let b;
  if((b=e.target.closest('[data-dlfdel]'))){const [id,fid]=b.dataset.dlfdel.split('|');dlFDel(id,fid);return;}
  if((b=e.target.closest('[data-dlfres]'))){const [id,fid]=b.dataset.dlfres.split('|');dlFRes(id,fid);return;}});
function vDrawLib(){
  const pid=S.proj!=='all'?S.proj:'';if(pid&&DL.bin&&dlBinCan(pid))return vDlBin(pid);if(pid&&DL.miss)return vDlMissing(pid);
  if(!pid)return header('Drawings library')+`<div class="box hero-empty">${ico('library')}<h2>Choose a project</h2><p>Pick a project at the top to see its Architecture, Structure, MEP, 3D views and Interior drawings.</p></div>`;
  const LIB=dlLib(pid);if(!LIB.some(t=>t.k===DL.disc)){DL.disc=LIB[0].k;DL.grp='';}
  const tabs=LIB.map(T=>{const d=T.k,it=dlItems(pid,d);const n=it.filter(x=>x.has).length;return `<button type="button" class="btn ${DL.disc===d?'pri':''}" data-dldisc="${esc(d)}">${esc(T.l||d)}${dlHasDrop(T)?' ▾':''} <span class="pill ${n===it.length?'p-green':'p-grey'}">${n}/${it.length}</span>${(()=>{const k=dlNewIn(pid,d).length;return k?` <span class="pill dl-new">${k} new</span>`:'';})()}</button>`;}).join('');
  const TT=LIB.find(t=>t.k===DL.disc),G=dlHasDrop(TT)||dlItems(pid,DL.disc).some(x=>x.grp),grps=G?[...(dlHasDrop(TT)?TT.groups.map(x=>x.g||'General'):[]),...[...new Set(dlItems(pid,DL.disc).map(x=>x.grp).filter(g=>g&&g!=='Other'&&!TT.groups.some(t=>(t.g||'General')===g)))],...(dlItems(pid,DL.disc).some(x=>x.grp==='Other')?['Other']:[])]:[];
  if(!grps.includes(DL.grp))DL.grp='';
  const allItems=dlItems(pid,DL.disc),items0=DL.grp?allItems.filter(x=>x.grp===DL.grp):allItems,items=DL.offOnly?items0.filter(x=>x.cur&&(x.cur.files||[]).some(f=>offHas(f.id))):items0,n=items.filter(x=>x.has).length,canUp=CANW&&canEditView('documents')&&!['Site engineer','Supervisor','Client'].includes(curRole());
  const grpSel=G?`<div class="srow" style="padding-top:0"><label class="code" for="dlGrp">${DL.disc==='3D views'?'Show 3D views of':DL.disc==='Interiors'?'Show interior drawings for':'Sub-folder'}</label><select id="dlGrp" data-dlgrp style="max-width:320px">${['',...grps].map(g=>{const it=g?allItems.filter(x=>x.grp===g):allItems;return `<option value="${esc(g)}" ${DL.grp===g?'selected':''}>${g?esc(g):'All'} (${it.filter(x=>x.has).length}/${it.length})</option>`;}).join('')}</select></div>`:'';
  let flN=0,subN=0;
  const rows=items.map((x,i)=>{const c=x.cur,f=(c&&c.files)||[],st=!x.has?'Pending':apStatus(c);
    const newG=G&&!DL.grp&&(dlHasDrop(TT)||x.grp)&&(i===0||items[i-1].grp!==x.grp),newF=x.fl&&(newG||i===0||items[i-1].fl!==x.fl);
    if(newG||(x.fl&&i&&!items[i-1].fl))flN=0;if(newF){flN++;subN=0;}if(x.fl)subN++;
    return `${newG?`<div class="dl-grp">${esc(x.grp)}</div>`:''}${newF?`<div class="dl-fl">${flN}. ${esc(x.fl)}</div>`:''}<div class="dl-row ${x.has?'':'dl-miss'}${x.fl?' dl-sub':''}"><div class="dl-main"><div class="dl-t"><span class="dl-chk">${x.has?'✓':''}</span><b>${x.fl?`<span class="code">${flN}.${subN}</span> ${esc(x.sub)}`:esc(x.k)}</b>${c&&c.rev?` <span class="code">${esc(c.rev)}</span>`:''}${x.has?dlNewPill(c):''} <span class="pill ${apPill(st)}">${esc(st)}</span>${x.has?' '+relBadge(c):''}${x.has&&c.capp?` <span class="pill ${c.capp==='Approved'?'p-green':c.capp==='Waiting'?'':'p-amber'}" title="${esc(c.cnote||'')}">${c.capp==='Approved'?'Client approved':c.capp==='Waiting'?'Waiting for client':'Client asked for changes'}</span>${c.cnote&&c.capp!=='Waiting'?` <span class="code">“${esc(String(c.cnote).slice(0,140))}”</span>`:''}`:''}${x.all.length>1?` <span class="code">· ${x.all.length} revisions</span>`:''}</div>
      ${f.length||c&&c.link||x.has&&mkCopyL(c).length?`<div class="dl-files">${f.map(ff=>`<span class="dl-f"><a href="/_blob/${esc(ff.id)}" target="_blank" rel="noopener" aria-label="${esc(ff.name)}${offHas(ff.id)?' — on this phone':''}">${ico(fileIco(ff))}${esc(ff.name)}${offHas(ff.id)?`<span class="dl-off" title="On this phone — opens with no network">${ico('smartphone')}</span>`:''}</a><button type="button" class="btn sm ghost" data-fshare="${esc(ff.id)}|${esc(ff.name)}|${esc(ff.type||'')}|${esc(x.k)}" aria-label="Share ${esc(ff.name)}">${ico('share-2')}</button>${dlFDelBtn(c,ff)}</span>`).join('')}${dlFRemoved(c)}${c&&safeUrl(c.link)?`<a class="btn sm ghost" href="${esc(safeUrl(c.link))}" target="_blank" rel="noopener">${ico('external-link')}Link</a>`:''}${x.has?mkCopyFiles(c,x.k):''}</div>`:''}
      ${dlOlder(x,c)}
      ${(e0=>e0?`<div class="dl-err" role="alert">${ico('alert-triangle')} ${esc(e0.msg)}</div>`:'')(DLERR[pid+'|'+DL.disc+'|'+x.k])}
      ${c&&c.fu?`<div class="code">Uploaded ${esc(fdAtT(c.at))}${curRole()==='Client'?'':` by ${esc(upWho(c))}`}</div>`:''}
      ${x.has?apChips(c):''}${x.has&&typeof dcaChip==='function'?dcaChip(c):''}${x.has?apLog(c,x.all):''}${x.all.length?trLibLine(pid,x):''}</div>
      <div class="dl-acts">${canUp?`<label class="btn sm pri dl-upl" title="${x.has?'Uploads as the next revision — earlier revisions are kept':'Upload any file: drawings, PDFs, images, videos, models, Excel, Word, ZIP'}">${ico('upload')}<span>Upload${x.has?' <small style="opacity:.8;font-weight:500">new rev</small>':''}</span><input type="file" hidden multiple data-dlup="${esc(x.k)}"></label>`:''}
        ${x.has?`<button type="button" class="btn sm" data-dlshare="${esc(x.k)}">${ico('message-circle')}<span>Share</span></button>`:''}
        ${x.has&&typeof dcaBtn==='function'?dcaBtn(c):''}${x.has?relBtn(c):''}${x.has&&!relHide()?apButtons(c,x.k):''}${x.has&&canUp&&qtCols().length?`<button type="button" class="btn sm" data-dlsend="${esc(c.id)}" title="Give this drawing to someone to update, with your corrections">${ico('send')}<span>Send to…</span></button>`:''}${dlDelBtn(c)}
        ${c&&canUp?`<button type="button" class="btn sm ghost" data-edit="documents:${esc(c.id)}" aria-label="Edit">${ico('pencil')}</button>`:''}</div></div>`;}).join('');
  const nMiss=dlMissing(pid).reduce((a,g)=>a+g.items.length,0);
  return header('Drawings library',`${canView('dcheck')&&typeof dcaAllL==='function'&&dcaAllL(pid).length?`<button type="button" class="btn pri" data-dcaall="${esc(pid)}">${ico('scan-search')}<span>Check all drawings</span></button>`:''}${canView('dcheck')?`<button type="button" class="btn" data-go="dcheck">${ico('scan-search')}<span>Drawing check</span></button>`:''}${offBtn(pid)}${S.cloud&&!S.demo?`<button type="button" class="btn ghost" data-ofmopen title="Files kept on this device">${ico('smartphone')}<span>On this device</span></button>`:''}${dlNewIn(pid).length?`<button type="button" class="btn" data-dlseenall="${esc(pid)}">${ico('check')}<span>Mark ${dlNewIn(pid).length} new as seen</span></button>`:''}<button type="button" class="btn ${nMiss?'warn':''}" data-dlmiss="1">${ico('alert-triangle')}<span>Missing drawings · ${nMiss}</span></button>${dlBinCan(pid)?`<button type="button" class="btn" data-dlbin="1" title="Deleted drawings — restore within 30 days" aria-label="Deleted drawings">${ico('trash-2')}<span class="dlb-t">Deleted</span></button>`:''}`+(canView('designsched')?`<button class="btn" data-go="designsched">${ico('pen-tool')}Design schedule</button>`:canView('schedule')?`<button class="btn" data-go="schedule">${ico('gantt-chart')}Construction schedule</button>`:''))+
   offNote(pid)+dlFloorBox(pid)+`<div class="box">${relCan()?`<div class="dl-edit-row"><button type="button" class="btn sm" data-dledit>${ico('pencil')}<span>Edit list</span></button></div>`:''}<div class="srow">${tabs}</div>${grpSel}
    <div class="dl-prog"><div class="prog"><i style="width:${items.length?Math.round(n/items.length*100):0}%"></i></div><span class="code">${DL.offOnly?`${items.length} on this phone · `:''}${n} of ${items.length} ${esc(DL.grp||(TT&&TT.l)||DL.disc)} ${DL.disc==='3D views'?'views':'drawings'} uploaded</span>
      ${relCan()&&items.some(x=>x.has&&x.cur&&!x.cur.rel&&apStage(x.cur)>=3&&x.cur.status!=='Superseded')?`<button type="button" class="btn sm pri" data-dlrelall>${ico('send')}<span>Release all approved</span></button>`:''}${n?`<button type="button" class="btn sm" data-dlshareall>${ico('share-2')}<span>Share all ${esc(DL.grp||(TT&&TT.l)||DL.disc)}</span></button>`:''}</div>
    <div class="dl-list">${rows}</div>
    ${canUp?`<form id="dlAdd" class="srow"><input name="t" placeholder="${DL.disc==='3D views'?'Add another 3D view, e.g. Balcony 3D':DL.disc==='Interiors'?'Add another interior drawing, e.g. Bar unit details':`Add another ${esc((TT&&TT.l)||DL.disc)} drawing${DL.disc==='Architecture'||DL.disc==='Structure'?', e.g. Lift shaft details':''}`}" style="flex:1;min-width:200px"><button class="btn sm">${ico('plus')}<span>Add to list</span></button></form>`:''}
    <div class="code" style="padding:0 16px 14px">${DL.disc==='3D views'?'Renders (JPG, PNG, PDF), walkthrough videos (MP4) and 3D model files (SketchUp, Revit, GLB, OBJ, ZIP) — up to 200 MB each. For a bigger walkthrough video, put it on Drive or YouTube and add the link with ✎.':'Any file — DWG, PDF, images, videos, 3D models, Excel, Word, ZIP… up to 200 MB each. Upload again any time for the next revision.'} A new upload becomes the next revision (R0, R1…), the older one is kept as Superseded.<br>
      Approval: ① Drafted (draftsman uploads) → ② Checked (architect / project manager) → ③ Approved (senior architect) → the admin taps <b>Release to site & client</b>; only then can clients and site engineers see it. Upload a PDF or image print with the DWG to use <b>Mark up</b> (pen, arrows, boxes, text).</div></div>`;
}
function dlFloorBox(pid){
  const fl=dlFloors(pid),p=proj(pid)||{},ed=CANW&&canEditView('projects');const above=fl.filter(f=>!/cellar|stilt/i.test(f)).length;
  return `<div class="box dl-floors"><div class="srow">${ico('building-2')}<span><b>Floors:</b> ${fl.map(esc).join(' · ')}</span>
    ${ed?`<button type="button" class="btn sm" id="dlFlEdit">${ico('pencil')}<span>${Array.isArray(p.floors)&&p.floors.length?'Change floors':'Set floors'}</span></button>`:''}</div>
    ${DL.flEdit?`<form id="dlFlForm" class="e2form">
      <label>Floors above ground (incl. ground)<input name="n" type="number" min="1" max="30" value="${above||1}" required></label>
      <label class="pl-chk" style="align-self:end"><input type="checkbox" name="cellar" ${fl.includes('Cellar')?'checked':''}>Cellar</label>
      <label class="pl-chk" style="align-self:end"><input type="checkbox" name="stilt" ${fl.includes('Stilt floor')?'checked':''}>Stilt floor</label>
      <label class="wide">Or type the floor names (comma separated)<input name="names" value="${esc(fl.join(', '))}" placeholder="Cellar, Ground floor, First floor, Second floor"></label>
      <div class="srow" style="grid-column:1/-1;padding:0;border:0"><button class="btn pri">${ico('check')}<span>Save floors</span></button><button type="button" class="btn ghost" id="dlFlCancel">Cancel</button>
      <span class="code">Floor plans, ceiling, flooring, shuttering, slab, beam, electrical, lighting, plumbing, drainage and AC drawings are listed once per floor.</span></div></form>`:''}</div>`;
}
async function dlUpload(key,files){return dlUploadTo(S.proj,DL.disc,key,files);}
function dlPickOpen(tgt){let i=DLPICK.inp;
  if(!i){i=document.createElement('input');i.type='file';i.multiple=true;i.hidden=true;i.id='dlPickInp';document.body.appendChild(i);
    i.addEventListener('change',()=>{const t=DLPICK.tgt,fs=[...(i.files||[])];i.value='';dlPickDone();if(t&&fs.length)dlUploadTo(t.pid,t.disc,t.key,fs);});
    i.addEventListener('cancel',()=>dlPickDone());DLPICK.inp=i;}
  DLPICK.tgt=tgt;DLPICK.open=true;DLPICK.t=Date.now();try{i.click();}catch(_){dlPickDone();}}
function apChips(d){const st=apStage(d),a=(d&&d.appr)||{};
  return `<span class="ap-chips" aria-label="Approval stage ${st} of 3">${AP_STEPS.map((s,i)=>{const x=a['s'+(i+1)],done=st>i;
    return `<span class="ap-chip ${done?'on':''} ${st===i&&d&&d.status!=='Sent back'?'next':''}" title="${esc(s.n)}${x?` — ${esc(nm(x.by))}, ${esc(fdAt(x.at))}`:` — ${esc(s.who)}`}"><b>${i+1}</b>${esc(s.n)}${x&&done?`<small>${esc(String(nm(x.by)).split(' ')[0])}</small>`:''}</span>`;}).join('<i class="ap-ln"></i>')}</span>`;}
function apButtons(d,key){if(!d||!((d.files||[]).length||d.link)||d.status==='Superseded')return '';const st=apStage(d),out=[];
  if(st<3&&apCan(st+1,d.project))out.push(`<button type="button" class="btn sm ${st===2?'pri':''}" data-apgo="${esc(d.id)}|${st+1}">${ico(st===2?'check-check':'check')}<span>${esc(AP_STEPS[st].act)}</span></button>`);
  if(st>=1&&apCan(Math.min(st+1,3),d.project))out.push(`<button type="button" class="btn sm ghost" data-apback="${esc(d.id)}">${ico('corner-up-left')}<span>Send back</span></button>`);
  return out.join('');}
function mkCopyMine(x){return !!(x&&CANW&&!S.viewAs&&!S.demo&&(['Admin','Project manager'].includes(curRole())||String(x.by)===String(ME.id)&&Date.now()-(+x.sat||+x.at||0)<864e5));}
function mkCopyFiles(d,k){const L=mkCopyL(d);if(!L.length)return '';
  return `<div class="dl-mks">${L.slice(0,8).map(x=>`<span class="dl-f dl-mk"><a href="/_blob/${esc(x.img.id)}" target="_blank" rel="noopener" data-fname="${esc(x.img.name)}" title="Marked-up copy by ${esc(nm(x.by))}, ${esc(fdAt(x.at))}">${ico('pencil')}<span>${esc(x.img.name)}</span></a>${canEditView('documents')&&CANW&&!S.demo&&/pdf|^image\/(jpe?g|png|webp)/.test(x.img.type||fileType(x.img.name))?`<button type="button" class="btn sm ghost" data-mkre="${esc(d.id)}|${esc(x.img.id)}" title="Draw on this copy again">${ico('pencil')}<span>Edit again</span></button>`:''}${mkCopyMine(x)?`<button type="button" class="btn sm ghost warn" data-rvdel="${esc(d.id)}|${esc(x.at)}" title="Remove this marked-up copy">${ico('trash-2')}<span>Remove</span></button>`:''}<button type="button" class="btn sm ghost" data-fshare="${esc(x.img.id)}|${esc(x.img.name)}|${esc(x.img.type||(/\.pdf$/i.test(x.img.name)?'application/pdf':/\.png$/i.test(x.img.name)?'image/png':'image/jpeg'))}|${esc(k||x.img.name)}" aria-label="Share ${esc(x.img.name)}">${ico('share-2')}</button></span>`).join('')}${L.length>8?`<span class="code">+${L.length-8} older copies in the comments below</span>`:''}</div>`;}
function apLog(d,all){const L=[...((d&&d.rv)||[]),...(all||[]).filter(o=>d&&o.id!==d.id).flatMap(o=>(o.rv||[]).map(x=>({...x,_rev:o.rev||'earlier'})))].sort((a,b)=>(b.at||0)-(a.at||0));if(!L.length)return '';   // comments on earlier revisions stay visible
  const one=x=>`<div class="ap-note ${x.k==='back'?'back':''}">${x.img?(/pdf/.test(x.img.type||'')?`<a href="/_blob/${esc(x.img.id)}" target="_blank" rel="noopener" class="ap-thumb ap-pdf" data-fname="${esc(x.img.name)}">${ico('file-text')}<small>${esc(x.img.name)}</small></a>`:`<a href="/_blob/${esc(x.img.id)}" target="_blank" rel="noopener" aria-label="${esc(x.img.name)}" class="ap-thumb"><img src="/_blob/${esc(x.img.id)}" alt="Marked-up drawing" loading="lazy"></a>`):''}
    <div><b>${esc(nm(x.by))}</b> <span class="code">${esc(x.k==='back'?'sent it back':x.k==='mark'?'marked it up':x.k==='go'?AP_STEPS[(x.st||1)-1].n.toLowerCase():'commented')} · ${esc(fdAt(x.at))}${x._rev?' · on '+esc(x._rev):''}</span>${x.t?`<div>${esc(x.t)}</div>`:''}${trFiles(x.files)}
    ${canDelFiles()&&!x._rev?`<button type="button" class="btn sm ghost warn" data-rvdel="${esc(d.id)}|${esc(x.at)}">${ico('trash-2')}<span>Remove</span></button>`:''}${x.img?`<button type="button" class="btn sm ghost" data-fshare="${esc(x.img.id)}|${esc(x.img.name)}|${esc(x.img.type||'image/jpeg')}|${esc(x.img.name)}">${ico('share-2')}<span>Share</span></button>`:''}</div></div>`;
  return `<details class="ap-log" ${L[0].k==='back'&&d.status==='Sent back'?'open':''}><summary>${ico('message-square')} ${L.length} comment${L.length>1?'s':''} & markup${L[0].t?` — <i>${esc(String(L[0].t).slice(0,60))}</i>`:''}</summary>${L.map(one).join('')}</details>`;}
function apDialog(id,kind,st,o){const d=D.documents.find(x=>x.id===id);if(!d)return;const t=`${d.dkey||d.title}${d.rev?' '+d.rev:''}`;if(kind==='back')sbaState('ap_'+id,!(o&&o.keep));
  const head=kind==='back'?'Send back for changes':AP_STEPS[st-1].act;
  document.getElementById('layer').innerHTML=`<div class="drawer qa-drawer"><div class="pane" style="height:auto;max-height:100%"><div class="pane-h"><h2>${esc(head)}</h2><button type="button" class="btn ghost" data-close aria-label="Close">${ico('x')}</button></div>
   <form id="apForm" class="pane-b" data-id="${esc(id)}" data-kind="${kind}" data-st="${st||0}"><div class="code" style="margin-bottom:8px">${esc(t)} · ${esc(pname(d.project))}</div>
    ${apChips(d)}
    <label style="display:block;margin-top:12px">${kind==='back'?'What needs to change (required)':'Comment (optional)'}<textarea name="t" rows="3" ${kind==='back'?'required':''} placeholder="${kind==='back'?'e.g. Staircase width 1.2 m, update the door schedule':'e.g. Checked dimensions and grid lines'}"></textarea></label>
    ${kind==='back'?`${sbaBox('ap_'+id,d,'ap|'+id,true)}${apBackBox(d)}`:''}
    ${kind!=='back'&&st===3&&relCan()&&isDrawing(d)?`<label class="pl-chk" style="margin-top:8px"><input type="checkbox" name="rel" checked> Also release to site engineers & clients</label>`:''}
    <label class="pl-chk" style="margin-top:8px"><input type="checkbox" name="wa" checked> Tell the team on WhatsApp</label>
    <div class="srow" style="padding:12px 0 0;border:0"><button class="btn ${kind==='back'?'warn':'pri'}">${ico(kind==='back'?'corner-up-left':'check')}<span>${esc(head)}</span></button><button type="button" class="btn ghost" data-close>Cancel</button></div></form></div></div>`;
  if(kind==='back'){sbaRestore('ap_'+id);backCoLate();}setTimeout(()=>{const ta=document.querySelector('#apForm textarea');if(ta)ta.focus();},50);}
function apBackWho(d){const u=d&&(d.upby||d.by);return u&&u!==ME.id&&D.team.some(t=>t.account===u&&t.status!=='Removed')?u:'';}
function apBackBox(d){const tk=apBackFind(d,''),canT=CANW0&&['dtasks','tasks'].some(k=>canEditView(k));   // who corrects it: always chosen here, so the task never goes to the wrong person (or nobody) silently
  if(!tk&&!canT&&!apBackFind(d,apBackWho(d)))return `<input type="hidden" name="who" value="-"><div class="code" style="margin-top:6px">You cannot give tasks, so the drawing is only marked “Sent back”. Ask the admin to give the correction task.</div>`;
  const inP=p=>p.role==='Admin'||(p.projects||[]).includes('all')||(p.projects||[]).includes(d.project);
  const ppl=schPeople().filter(p=>p.account!==ME.id),a=ppl.filter(inP),b=ppl.filter(p=>!inP(p));const def=(tk&&tk[1].who!==ME.id&&tk[1].who)||(tk&&!tk[1].who&&tk[1].forOrg&&shpOf(d.project).some(x=>x.org===tk[1].forOrg)?'@co:'+tk[1].forOrg:'')||apBackWho(d)||'';const due=tk&&tk[1].due&&tk[1].due>today()?tk[1].due:apBackDue();
  const opt=p=>`<option value="${esc(p.account)}" ${p.account===def?'selected':''}>${esc(p.name)} — ${esc(p.role||'')}</option>`;
  return `<label style="display:block;margin-top:10px">Who corrects it<select name="who" required data-backco="${esc(d.project||'')}" data-backsel="${esc(def)}"><option value="">Choose the person…</option>${b.length?`<optgroup label="On this project">${a.map(opt).join('')}</optgroup><optgroup label="Other team (not on this project)">${b.map(opt).join('')}</optgroup>`:a.map(opt).join('')}${backCoOpts(d.project,def)}<option value="-">No one — only mark it sent back</option></select></label>
    <label style="display:block;margin-top:8px">Correct by<input type="date" name="due" min="${esc(today())}" value="${esc(due)}"></label>
    <div class="code" style="margin-top:6px">${tk?`The open task “${esc(tk[1].title)}” goes to the person you pick`:`The person you pick gets the task “Update ${esc(d.dkey||d.title)}” (or their earlier task for it reopens)`} — it stays on their My day every day until the corrected drawing is uploaded.</div>`;}
function sbaAdd(k,fl){const st=sbaState(k);let n=0;
  for(const f of fl){if(f.size>BM_UPMAX){toast(`${f.name} is over 200 MB — not added. Zip it, or put it on Google Drive and paste the link in the note.`);continue;}
    if(st.files.some(x=>x.name===f.name&&x.size===f.size))continue;st.files.push(f);n++;}
  const L=document.getElementById('sbaL_'+k);if(L)L.innerHTML=sbaList(k);if(n)toast(`${n} file${n>1?'s':''} added — ${st.files.length} attached`);}
function sbaKeep(k){const st=sbaState(k),b=document.getElementById('sba_'+k),f=b&&b.closest('form');if(!f)return;const E=f.elements;
  st.form={t:E.t?E.t.value:'',who:E.who?E.who.value:undefined,due:E.due?E.due.value:undefined,doc:E.doc?E.doc.checked:undefined,wa:E.wa?E.wa.checked:undefined};}
function sbaReopen(ret){const [w,a,b]=String(ret||'').split('|');if(w==='ap')apDialog(a,'back',0,{keep:true});else if(w==='tr')trOpen(a,b,'back',{keep:true});else if(w==='sd')trSendForm(a,{keep:true});}
async function mkOpen(id,fileId,ret,o){if(typeof mkGReset==='function')mkGReset();o=o||{};try{OPENF.t=0;}catch(_){}const an=o.any&&o.any.fid?o.any:null;   // any photo or PDF (not a drawing): marked here, then sent, shared or downloaded — nothing is saved into its record
  const af=an?{id:an.fid,name:String(an.name||'Photo'),type:an.type||fileType(an.name||'')||'image/jpeg'}:null;
  const d=an?{id:'any:'+an.fid,title:af.name.replace(/\.[a-z0-9]{2,5}$/i,''),files:[af],rv:[]}:D.documents.find(x=>x.id===id);let f=an?af:fileId?((d&&d.files)||[]).find(x=>x.id===fileId):dlMarkFile(d);
  const reCp=!f&&fileId&&d?mkCopyL(d).find(x=>x.img.id===fileId):null;if(reCp){if(!/pdf|^image\/(jpe?g|png|webp)/.test(reCp.img.type||fileType(reCp.img.name))){toast('This copy cannot be drawn on');return;}f={id:reCp.img.id,name:reCp.img.name,type:reCp.img.type||fileType(reCp.img.name)};}   // editing a marked-up copy again
  if(!d||!f){toast('Upload a PDF or image print of this drawing to mark it up — DWG files cannot be drawn on in a phone or browser.');return;}
  if(typeof mkRefDrop==='function')mkRefDrop();if(typeof mkFree==='function')mkFree();if(typeof fvFree==='function')fvFree();const otok=MK.openTok=(MK.openTok||0)+1;Object.assign(MK,{touched:false,doc:d,file:f,img:null,shapes:[],zoom:1,page:1,pages:1,pdf:null,draw:null,sel:-1,hist:[],redo:[],ret:ret||null,wr:null,drag:null,erasing:false,fv:o.fv||null,view:false,autoRv:null,saved:'[]',tool0:null,noAuto:false,ms:[],xf:null,rot:0,sameBase:f,sameCur:null,calLine:null,calNext:false,imgSmall:false,copyBase:null,copyCur:null,base:null,baseImg:null,baseKey:'',quiet:false,reCopy:null,reName:'',any:an,ref:null,refMove:false,noRef:false,refDrag:null,refBusy:false,refTok:(MK.refTok||0)+1});
  if(reCp){const mine=mkCopyMine(reCp);MK.reCopy=reCp;MK.copyBase=f;MK.copyCur=mine?f:null;MK.autoRv=mine?reCp:null;MK.reName=mine?reCp.img.name:'';}   // own copy (or admin / PM): saved back into the same copy; otherwise a new copy
  if(MK.tool==='hand'&&!o.keepHand)MK.tool='pen';MK.offKept=false;MK.offKey=null;MK.offViaQ=false;MK.offSit=null;if(MK.tool==='pin'&&!pinCanAdd()||MK.tool==='photo'&&!spCanAdd())MK.tool='pen';MKP.new=null;MKP.open=null;MKP.key='';MKP.focus=o.pin||null;   // a pin box never carries over to another drawing
  const back=!ret&&!an&&mkCanBack(d);
  document.getElementById('layer').innerHTML=`<div class="mk" role="dialog" aria-label="Mark up drawing">
   <div class="mk-bar"><button type="button" class="btn sm ghost" data-mkx aria-label="${ret?'Back to the form':'Close'}">${ico(ret?'chevron-left':'x')}</button><b class="mk-t">${esc(d.dkey||d.title)}${d.rev?' '+esc(d.rev):''}</b>${ret||an?'':`<button type="button" class="btn sm mk-pen on" data-mkpen aria-pressed="true" title="Finished marking — your marks save by themselves">${ico('check')}<span>Done</span></button>`}
    <span class="mk-pg" hidden><button type="button" class="btn sm ghost" data-mkpg="-1" aria-label="Previous page">${ico('chevron-left')}</button><span id="mkPg">1/1</span><button type="button" class="btn sm ghost" data-mkpg="1" aria-label="Next page">${ico('chevron-right')}</button></span>
    <button type="button" class="btn sm ghost" data-mkz="-1" aria-label="Zoom out">${ico('zoom-out')}</button><button type="button" class="btn sm ghost mk-zl" data-mkz="0" aria-label="Fit the drawing" title="Fit (pinch in quickly)">100%</button><button type="button" class="btn sm ghost" data-mkz="1" aria-label="Zoom in">${ico('zoom-in')}</button><button type="button" class="btn sm ghost mk-refb" data-mkref aria-label="Reference overlay" title="Lay another drawing or photo see-through over this one">${ico('layers')}</button><button type="button" class="btn sm ghost" data-mkturn aria-label="Turn the drawing a quarter turn" title="Turn the drawing 90°">${ico('rotate-cw')}</button></div>
   <div class="mk-mid"><div class="mk-side" aria-label="Brush">
     <span class="mk-sl-l">Size</span><input type="range" class="mk-vsl" id="mkSzR" min="1" max="12" step="0.5" value="${MK.size}" aria-label="Line thickness" orient="vertical">
     <span class="mk-sl-l">Opacity</span><input type="range" class="mk-vsl" id="mkOpR" min="10" max="100" step="5" value="${Math.round(MK.opa*100)}" aria-label="Opacity" orient="vertical">
     <button type="button" class="btn sm ghost mk-pcl" data-mkpencil aria-pressed="${MK.pencil?'true':'false'}" title="Pencil only: draw with Apple Pencil / stylus, fingers move and zoom">✍</button></div>
    <div class="mk-pair" id="mkPair"><div class="mk-sidep" id="mkSideP" hidden><canvas id="mkSideCv" role="img" aria-label="Earlier revision, side by side"></canvas></div><div class="mk-stage" id="mkStage"><div class="mk-load">Opening ${esc(f.name)}…</div><canvas id="mkCv" hidden></canvas></div></div></div>
   <div class="mk-wr" id="mkWr" hidden><textarea id="mkWrT" rows="3" maxlength="600" placeholder="Write here — Enter starts a new line" aria-label="Text on the drawing"></textarea>
    <div class="mk-wr-o"><span class="code">Size</span>${Object.keys(MK_FS).map(s=>`<button type="button" class="btn sm mk-fs" data-mkfs="${s}">${s}</button>`).join('')}
     <label class="mk-bgchk"><input type="checkbox" id="mkWrBg"> Box behind</label><span style="flex:1"></span>
     <button type="button" class="btn sm ghost" data-mkwr="x">Cancel</button><button type="button" class="btn sm pri" data-mkwr="ok">${ico('check')}<span>Place</span></button></div></div>
   <div class="mk-cal" id="mkCal" hidden><span class="code">Real length of this line:</span><input id="mkCalT" placeholder="e.g. 12'-6&quot; or 3810 mm" aria-label="Real length of the line" maxlength="20" autocomplete="off">
    <button type="button" class="btn sm ghost" data-mkcal="x">Cancel</button><button type="button" class="btn sm pri" data-mkcal="ok">${ico('check')}<span>Set scale</span></button></div>
   <div class="mk-refbar" id="mkRefBar" hidden></div><div class="mk-refpick" id="mkRefPick" hidden></div>
   <div class="mk-opt" id="mkOpt"></div>
   <div class="mk-tools mk-row1">${MK_TOOLS.filter(t=>t[0]==='pin'?pinCanAdd():t[0]==='photo'?spCanAdd():true).map(([k,i,l])=>`<button type="button" class="btn sm mk-tool" data-mktool="${k}" aria-label="${esc(l)}" title="${esc(l)}">${ico(i)}</button>`).join('')}</div>
   <div class="mk-tools mk-row2">${MK_COLORS.map(c=>`<button type="button" class="mk-col" data-mkcol="${c}" style="background:${c}" aria-label="Colour ${c}"></button>`).join('')}<span id="mkRecent">${MK.recent.filter(c=>!MK_COLORS.includes(c)).map(c=>`<button type="button" class="mk-col" data-mkcol="${esc(c)}" style="background:${esc(c)}" aria-label="Colour ${esc(c)}"></button>`).join('')}</span><label class="mk-col mk-colpick" title="Any colour" aria-label="Pick any colour"><input type="color" id="mkColPick" value="${MK.color}"></label>
    <span class="mk-sep"></span>${[1,2,3,5].map(s=>`<button type="button" class="btn sm mk-sz" data-mksz="${s}" aria-label="Line ${s}"><i style="height:${s+1}px"></i></button>`).join('')}
    <span class="mk-sep"></span><button type="button" class="btn sm" data-mkundo aria-label="Undo" title="Undo (Ctrl+Z)">${ico('undo-2')}</button><button type="button" class="btn sm" data-mkredo aria-label="Redo" title="Redo (Ctrl+Y)">${ico('redo-2')}</button>
    <button type="button" class="btn sm" data-mkedit aria-label="Edit text" title="Edit the selected text" hidden>${ico('type')}</button><button type="button" class="btn sm" data-mkdup aria-label="Copy the selected marks" title="Copy (duplicate) the selected marks" hidden>${ico('copy-plus')}</button><button type="button" class="btn sm warn" data-mkdel aria-label="Delete the selected mark" title="Delete the selected mark" hidden>${ico('trash-2')}</button>
    <button type="button" class="btn sm ghost" data-mkclear>Clear</button></div>
   ${an?`<form class="mk-foot" id="mkForm"><input type="hidden" name="t" value=""><span class="code mk-anyh">Not saved by itself — send, share or download it</span>${an.send?`<button class="btn pri" name="go" value="anysend" title="Give it as a task or post it in the chat">${ico('send')}<span>Send</span></button>`:''}<button class="btn" name="go" value="anyshare" aria-label="Share" title="Share the marked picture">${ico('share-2')}<span>Share</span></button><button class="btn" name="go" value="anydl" aria-label="Download" title="Download the marked picture">${ico('download')}<span>Download</span></button></form>`:`<form class="mk-foot" id="mkForm">${ret?'':`<label class="mk-svm" title="Where your marks are saved"><span class="code">Save as</span><select id="mkSaveMode" aria-label="Save the marks as"><option value="copy">Copy</option><option value="same">Same file</option></select></label>`}<textarea name="t" rows="1" maxlength="1500" placeholder="${back?'Comment / what needs to change (optional)':'Comment (optional)'}" aria-label="Comment"></textarea>
    ${ret?`<button class="btn pri" name="go" value="att">${ico('paperclip')}<span>Attach & go back</span></button>`
      :`<button class="btn ${back?'':'pri'}" name="go" value="save" aria-label="Save" title="Save">${ico('save')}<span>Save</span></button><button class="btn" name="go" value="share" aria-label="Share" title="Share">${ico('share-2')}<span>Share</span></button>${back?`<button class="btn warn" name="go" value="back" aria-label="Save and send back" title="Save & send back">${ico('corner-up-left')}<span>Save & send back</span></button>`:''}`}</form>`}</div>`;
  mkTools();
  try{const r=await bmBlob(f.id);const blob=await r.blob();if(otok!==MK.openTok)return;   // closed, or another drawing opened while this one loaded
    if(/pdf/.test(f.type||'')||/\.pdf$/i.test(f.name)){await loadPdfJs();const doc=await pdfjsLib.getDocument({data:new Uint8Array(await blob.arrayBuffer())}).promise;if(otok!==MK.openTok||!document.getElementById('mkCv')){Promise.resolve(doc.destroy()).catch(()=>{});return;}MK.pdf=doc;MK.pages=MK.pdf.numPages;await mkPage(Math.max(1,Math.min(MK.pages,o.page||1)),true);}
    else{const im=await mkImage(blob);if(otok!==MK.openTok||!document.getElementById('mkCv')){im.width=im.height=0;return;}MK.img=im;mkCalLoad();mkReady();}}
  catch(e){const s=document.querySelector('#mkStage .mk-load');if(s)s.textContent='Could not open the drawing: '+(e.message||e);}}
/* a phone with little memory (4 GB or less, or an iPhone/iPad that does not say) gets a smaller page picture: marks stay sharp, the app is not closed */
function mkMaxPx(n){let m=navigator.deviceMemory;if(!m&&/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent)&&'ontouchend' in document)m=3;return m&&m<=4?Math.min(n,2000):n;}
async function mkImage(blob){const max=mkMaxPx(3000);if(typeof createImageBitmap==='function'){try{const b0=await createImageBitmap(blob,{imageOrientation:'from-image'});const k=Math.min(1,max/Math.max(b0.width,b0.height));let bm=b0;if(k<1){b0.close&&b0.close();bm=await createImageBitmap(blob,{imageOrientation:'from-image',resizeWidth:Math.round(b0.width*k),resizeHeight:Math.round(b0.height*k),resizeQuality:'high'});}
    MK.imgSmall=k<1;const c=document.createElement('canvas');c.width=bm.width;c.height=bm.height;c.getContext('2d').drawImage(bm,0,0);bm.close&&bm.close();return c;}catch(_){}}return mkImage0(blob);}
function mkImage0(blob){return new Promise((ok,no)=>{const u=URL.createObjectURL(blob),im=new Image();im.onload=()=>{const c=document.createElement('canvas'),k=Math.min(1,mkMaxPx(3000)/Math.max(im.width,im.height));MK.imgSmall=k<1;c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c);};im.onerror=()=>{URL.revokeObjectURL(u);no(new Error('not a picture'));};im.src=u;});}
async function mkPage(n,first){if(!MK.pdf||(MK.pgBusy&&!first))return;MK.pgBusy=true;const ptok=MK.pgTok=(MK.pgTok||0)+1,otok=MK.openTok;try{await mkPage0(n,ptok,otok);}catch(e){if(ptok===MK.pgTok&&otok===MK.openTok){toast('Could not open that page: '+(e.message||e));if(!MK.img&&MK.pdf&&n!==1&&!first)try{MK.pgBusy=false;await mkPage(1,true);}catch(_){}}}finally{if(ptok===MK.pgTok)MK.pgBusy=false;}}
async function mkPage0(n,ptok,otok){if(!MK.pdf)return;const stale=()=>ptok!==MK.pgTok||otok!==MK.openTok||!document.getElementById('mkCv');if(MK.img&&mkDirty()&&mkCanAuto()){if(!(await mkAuto()))return;await mkDraftKeep();}
  if(MK.img&&!MK.ret&&!mkDirty()){MK.shapes=[];}
  if(MK.shapes.length&&!MK.okLeave){MK.okLeave=true;toast(MK.any?'Marks on this page are not sent — Download or Send first, or tap again to leave them':'Marks on this page are not saved — Save first, or tap again to leave them');return;}const keepRv=MK.copyCur&&MK.autoRv&&MK.autoRv.img&&MK.autoRv.img.id===MK.copyCur.id?MK.autoRv:null;   // one marked-up copy for all pages of this sitting
  mkWrClose();mkCalClose();if(MK.ref&&MK.ref.rot&&MK.ref.src){const R=MK.ref,o=R.src;R.src=mkRotCanvas(o,(4-R.rot)*90);R.rot=0;R.tc=null;R.v=Date.now();if(R.src!==o)o.width=0;R.refit=1;}   // the new page opens upright: so does the reference
  if(MK.shapes.length&&MK.okLeave)await mkDraftDrop();   // tapped again to leave them: not offered back later
  MK.page=Math.max(1,Math.min(MK.pages,n));MK.touched=false;MK.shapes=[];MK.hist=[];MK.redo=[];MK.sel=-1;MK.ms=[];MK.xf=null;MK.rot=0;MK.autoRv=null;MK.saved='[]';mkHB();
  if(keepRv){MK.autoRv=keepRv;MK.copyBase=MK.copyCur;try{const od=MK.pdf;MK.pdf=await pdfjsLib.getDocument({data:new Uint8Array(await (await (await bmBlob(MK.copyCur.id)).blob()).arrayBuffer())}).promise;if(od&&od!==MK.pdf)Promise.resolve(od.destroy()).catch(()=>{});}catch(_){}}
  if(MK.sameCur){const nf=(((D.documents||[]).find(x=>x.id===MK.doc.id)||MK.doc).files||[]).find(f=>f.id===MK.sameCur);if(nf){MK.sameBase=nf;try{const od=MK.pdf;MK.pdf=await pdfjsLib.getDocument({data:new Uint8Array(await (await (await bmBlob(nf.id)).blob()).arrayBuffer())}).promise;if(od&&od!==MK.pdf)Promise.resolve(od.destroy()).catch(()=>{});}catch(_){}}MK.sameCur=null;}mkCalLoad();mkHB();   // marks already written into the file show on every page
  if(stale())return;const pg=await MK.pdf.getPage(MK.page),v0=pg.getViewport({scale:1}),k=Math.min(4,mkMaxPx(2600)/Math.max(v0.width,v0.height)),v=pg.getViewport({scale:k});
  if(stale())return;{const o=MK.img;MK.img=null;if(o&&o.getContext)o.width=o.height=0;if(MK.base){MK.base.width=MK.base.height=0;MK.base=null;}MK.baseKey='';try{if(MKGB.c){MKGB.c.width=0;MKGB.c=null;MKGB.img=null;}}catch(_){}}   // the old page's picture goes before the new one is made
  const c=document.createElement('canvas');c.width=Math.round(v.width);c.height=Math.round(v.height);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
  await pg.render({canvasContext:x,viewport:v}).promise;try{pg.cleanup();}catch(_){}if(stale()){c.width=c.height=0;return;}MK.img=c;mkReady();}
function mkReady(){const cv=document.getElementById('mkCv');if(!cv||!MK.img)return;mkCalLoad();if(MK.ref&&MK.ref.refit){delete MK.ref.refit;mkRefFit(MK.ref);}MK.okLeave=false;cv.width=MK.img.width;cv.height=MK.img.height;cv.hidden=false;
  const l=document.querySelector('#mkStage .mk-load');if(l)l.remove();const pg=document.querySelector('.mk-pg');if(pg){pg.hidden=MK.pages<2;document.getElementById('mkPg').textContent=MK.page+'/'+MK.pages;}
  mkFit();mkDraw();try{mkDraftOffer();}catch(_){}}
function mkMove(s,dx,dy){const m=q=>[q[0]+dx,q[1]+dy,...q.slice(2)];if(s.p)s.p=s.p.map(m);if(s.a)s.a=m(s.a);if(s.b)s.b=m(s.b);}
function mkXf(s,c,f,a){const T=q=>{const r=mkRotP(q,c,a);return [c[0]+(r[0]-c[0])*f,c[1]+(r[1]-c[1])*f,...q.slice(2)];};
  if(s.t==='pen'||s.t==='hl'){s.p=s.p.map(T);return;}
  if(s.t==='line'||s.t==='arrow'||s.t==='meas'||s.t==='callout'){s.a=T(s.a);s.b=T(s.b);if(s.t==='callout'||s.t==='meas')s.k=(s.k||1)*f;return;}
  const c0=mkC(s),c1=T(c0);
  if(s.t==='box'||s.t==='ring'||s.t==='cloud'||s.t==='area'){const hx=(s.b[0]-s.a[0])/2*f,hy=(s.b[1]-s.a[1])/2*f;s.a=[c1[0]-hx,c1[1]-hy];s.b=[c1[0]+hx,c1[1]+hy];}
  else{s.k=(s.k||1)*f;if(s.t==='text'){const m=mkTxtLay(document.getElementById('mkCv').getContext('2d'),s);s.a=[c1[0]-m.w/2,c1[1]-m.h/2];}else s.a=[c1[0],c1[1]];}
  if(a){s.rot=((s.rot||0)+a)%(2*Math.PI);if(Math.abs(s.rot)<1e-6)delete s.rot;}}
function mkXfStart(p,e){const idx=mkSelIdx();if(!idx.length)return false;const bb=mkGroupBB(idx),H=mkHandles(bb),r=mkHR(),c=[(bb[0]+bb[2])/2,(bb[1]+bb[3])/2];
  const mode=Math.hypot(p[0]-H.ro[0],p[1]-H.ro[1])<r?'rot':Math.hypot(p[0]-H.sc[0],p[1]-H.sc[1])<r?'scale':(idx.length>1&&p[0]>=bb[0]&&p[0]<=bb[2]&&p[1]>=bb[1]&&p[1]<=bb[3])?'move':null;
  if(!mode)return false;MK.xf={mode,c,p0:p,last:p,snap:JSON.stringify(MK.shapes),idx,moved:false,pt:e.pointerType};try{e.target.setPointerCapture(e.pointerId);}catch(_){}return true;}
function mkXfMove(p){const x=MK.xf;if(!x)return;if(!x.base)x.base=JSON.parse(x.snap);const all=MK.shapes.slice();x.idx.forEach(i=>{all[i]=JSON.parse(JSON.stringify(x.base[i]));});   // only the chosen marks are copied on each move
  if(x.mode==='move'){const dx=p[0]-x.p0[0],dy=p[1]-x.p0[1];if(!x.moved&&Math.hypot(dx,dy)<3*mkU())return;x.idx.forEach(i=>mkMove(all[i],dx,dy));}
  else if(x.mode==='scale'){const d0=Math.max(1,Math.hypot(x.p0[0]-x.c[0],x.p0[1]-x.c[1])),f=Math.max(.1,Math.min(20,Math.hypot(p[0]-x.c[0],p[1]-x.c[1])/d0));x.f=f;x.idx.forEach(i=>mkXf(all[i],x.c,f,0));}
  else{let a=Math.atan2(p[1]-x.c[1],p[0]-x.c[0])-Math.atan2(x.p0[1]-x.c[1],x.p0[0]-x.c[0]);const st=Math.PI/12,n=Math.round(a/st);if(Math.abs(a-n*st)<Math.PI/45)a=n*st;x.a=a;x.idx.forEach(i=>mkXf(all[i],x.c,1,a));}   // snaps to 15° steps
  x.moved=true;MK.shapes=all;mkDraw();
  if(x.mode!=='move'){const t=x.mode==='scale'?Math.round((x.f||1)*100)+'%':Math.round(((x.a||0)*180/Math.PI+360)%360)+'°';mkHint(t);}}
function mkDup(){const idx=mkSelIdx();if(!idx.length)return;mkPush();const g=24*mkU(),n0=MK.shapes.length;idx.forEach(i=>{const c=JSON.parse(JSON.stringify(MK.shapes[i]));mkMove(c,g,g);MK.shapes.push(c);});
  const nw=idx.map((_,k)=>n0+k);if(nw.length===1){MK.sel=nw[0];MK.ms=[];}else{MK.sel=-1;MK.ms=nw;}MK.tool='sel';mkTools();mkDraw();toast('Copied');}
function mkCalLoad(){MK.cal=null;try{const v=JSON.parse(localStorage.getItem(mkCalKey())||'null');if(v&&v.f>0&&(v.u==='ft'||v.u==='mm')){let f=v.f;const M=MK.img?Math.max(MK.img.width,MK.img.height):0,w0=v.w||(MK.pdf?2600:MK.imgSmall?3000:0);   // the scale was set on a picture of another size (another phone, or before phones got smaller pictures): adjusted to this one
    if(M&&w0&&Math.abs(M/w0-1)>.01)f=f*w0/M;MK.cal={f,u:v.u};}}catch(_){}}
function mkTurn(){if(!MK.img)return;if(MK.wr)mkWrOk();mkCalClose();if(MK.xf)mkXfEnd();const W=MK.img.width,H=MK.img.height,c=document.createElement('canvas');c.width=H;c.height=W;const x=c.getContext('2d');x.translate(H,0);x.rotate(Math.PI/2);x.drawImage(MK.img,0,0);{const o=MK.img;MK.img=c;o.width=o.height=0;if(MK.base){MK.base.width=MK.base.height=0;MK.base=null;}MK.baseImg=null;MK.baseKey='';try{if(MKGB.c){MKGB.c.width=0;MKGB.c=null;MKGB.img=null;}}catch(_){}}
  const fx=s=>{mkXf(s,[W/2,H/2],1,Math.PI/2);mkMove(s,H/2-W/2,W/2-H/2);if(s.t==='box'||s.t==='ring'||s.t==='cloud'||s.t==='area'){/* a quarter turn keeps the box square to the page */const c0=mkC(s),hx=Math.abs(s.b[0]-s.a[0])/2,hy=Math.abs(s.b[1]-s.a[1])/2;s.a=[c0[0]-hy,c0[1]-hx];s.b=[c0[0]+hy,c0[1]+hx];s.rot=((s.rot||0)-Math.PI/2)%(2*Math.PI);if(Math.abs(s.rot)<1e-6)delete s.rot;}};
  const mapJ=j=>{const a=JSON.parse(j);a.forEach(fx);return JSON.stringify(a);};
  MK.shapes.forEach(fx);MK.hist=MK.hist.map(mapJ);MK.redo=MK.redo.map(mapJ);if(MK.saved&&MK.saved.startsWith('['))MK.saved=mapJ(MK.saved);
  MK.rot=((MK.rot||0)+1)%4;const R=MK.ref;if(R&&R.src){const sc=R.f*R.z,w=R.src.width*sc,h=R.src.height*sc,nx=H-(R.y+h),ny=R.x;const o1=R.src,o2=R.tc&&R.tc.c;R.src=mkRotCanvas(R.src,90);R.tc=null;R.rot=((R.rot||0)+1)%4;R.v=Date.now();R.x=nx;R.y=ny;void w;o1.width=0;if(o2)o2.width=0;}   // the reference turns with the page and stays lined up
  const cv=document.getElementById('mkCv');if(cv){cv.width=MK.img.width;cv.height=MK.img.height;}mkFit();mkDraw();}
async function loadPdfLib(){await loadJs('https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js',()=>window.PDFLib);}
function mkRotCanvas(src,deg){deg=((deg%360)+360)%360;if(!deg)return src;const c=document.createElement('canvas'),q=deg===90||deg===270;c.width=q?src.height:src.width;c.height=q?src.width:src.height;const x=c.getContext('2d');
  x.translate(c.width/2,c.height/2);x.rotate(deg*Math.PI/180);x.drawImage(src,-src.width/2,-src.height/2);return c;}
function mkCopyName(d,ext,prev){const L=(d.rv||[]).filter(x=>x.k==='mark'&&(!prev||String(x.at)!==String(prev.at)));const n=Math.max(L.length,...L.map(x=>+((/ - MK(\d+)/.exec((x.img&&x.img.name)||'')||[])[1]||0)))+1;
  return `${String(d.dkey||d.title||'Drawing').replace(/[\\\/:*?"<>|]/g,'-')}${d.rev?' '+String(d.rev).replace(/[\\\/:*?"<>|]/g,'-'):''} - MK${n} (${fd(today())})${MK.pages>1&&ext==='jpg'?' p'+MK.page:''}.${ext}`;}
async function mkSaveCopyPdf(d,auto){const base=MK.copyBase||MK.file,prev=MK.autoRv,snap=JSON.stringify(MK.shapes);
  const ov=document.createElement('canvas');ov.width=MK.img.width;ov.height=MK.img.height;const ox=ov.getContext('2d');MK.shapes.forEach(s=>mkShape(ox,s));
  toast(auto?'Saving your marks…':'Saving the marked-up copy…');try{if(MK.pdf&&MK.pdf.cleanup)await MK.pdf.cleanup().catch(()=>{});}catch(_){}await loadPdfLib();const src=await (await bmBlob(base.id)).arrayBuffer();const doc=await PDFLib.PDFDocument.load(src,{ignoreEncryption:true});const pg=doc.getPage(MK.page-1);
  const tot=((pg.getRotation().angle||0)+(MK.rot||0)*90)%360,un=mkRotCanvas(ov,360-tot);const png=await new Promise(ok=>un.toBlob(ok,'image/png'));if(un!==ov)un.width=un.height=0;ov.width=ov.height=0;const im=await doc.embedPng(await png.arrayBuffer());
  const cb=pg.getCropBox();pg.drawImage(im,{x:cb.x,y:cb.y,width:cb.width,height:cb.height});const blob=new Blob([await doc.save()],{type:'application/pdf'});
  d=(D.documents||[]).find(x=>x.id===d.id)||d;const name=MK.reName&&prev?MK.reName:mkCopyName(d,'pdf',prev);
  const r=await A.upload(new File([blob],name,{type:'application/pdf'}),{type:'application/pdf'});const img={id:r.id,name,type:'application/pdf'};
  const ent={k:'mark',by:ME.id,at:Date.now(),t:'',img,st:apStage(d)},rv=[...(d.rv||[]).filter(x=>!prev||String(x.at)!==String(prev.at)),ent];
  const ok=await write(()=>db.doc('documents/'+d.id).update(prev?{rv,rvDel:[String(prev.at)]}:{rv}),auto?null:'Marked-up copy saved');if(!ok)return false;
  const rec=(D.documents||[]).find(x=>x.id===d.id);if(rec)rec.rv=rv;d.rv=rv;if(MK.doc&&MK.doc.id===d.id)MK.doc.rv=rv;BMF.name[img.id]=name;
  MK.autoRv=ent;MK.copyCur=img;MK.saved=snap;mkDraftKeep();if(auto)toastAct('Marks saved — '+name,'Undo',()=>mkUndoSave(d.id,ent,prev));return ent;}
async function mkSaveSame(d,auto){const base=MK.sameBase||MK.file,cur=MK.sameCur?((d.files||[]).find(f=>f.id===MK.sameCur)||null):base,snap=JSON.stringify(MK.shapes);
  const ov=document.createElement('canvas');ov.width=MK.img.width;ov.height=MK.img.height;const ox=ov.getContext('2d');MK.shapes.forEach(s=>mkShape(ox,s));
  let blob,type=base.type||fileType(base.name);toast(auto?'Saving your marks into the drawing…':'Saving into the drawing…');
  if(mkIsPdf(base)){try{if(MK.pdf&&MK.pdf.cleanup)await MK.pdf.cleanup().catch(()=>{});}catch(_){}await loadPdfLib();const src=await (await bmBlob(base.id)).arrayBuffer();const doc=await PDFLib.PDFDocument.load(src,{ignoreEncryption:true});const pg=doc.getPage(MK.page-1);
    const tot=((pg.getRotation().angle||0)+(MK.rot||0)*90)%360,un=mkRotCanvas(ov,360-tot);const png=await new Promise(ok=>un.toBlob(ok,'image/png'));if(un!==ov)un.width=un.height=0;ov.width=ov.height=0;const im=await doc.embedPng(await png.arrayBuffer());
    const cb=pg.getCropBox();pg.drawImage(im,{x:cb.x,y:cb.y,width:cb.width,height:cb.height});blob=new Blob([await doc.save()],{type:'application/pdf'});type='application/pdf';}
  else{const full=document.createElement('canvas');full.width=MK.img.width;full.height=MK.img.height;const fx=full.getContext('2d');fx.drawImage(MK.img,0,0);fx.drawImage(ov,0,0);
    ov.width=ov.height=0;const un=mkRotCanvas(full,360-(MK.rot||0)*90);const png=/png/.test(type);blob=await new Promise(ok=>un.toBlob(ok,png?'image/png':'image/jpeg',.92));if(un!==full)un.width=un.height=0;full.width=full.height=0;type=png?'image/png':'image/jpeg';}
  const nm=type==='image/jpeg'&&!/\.jpe?g$/i.test(base.name)?base.name.replace(/\.[a-z0-9]{2,5}$/i,'')+'.jpg':base.name;
  const r=await A.upload(new File([blob],nm,{type}),{type});const nf={id:r.id,name:nm,type};d=(D.documents||[]).find(x=>x.id===d.id)||d;   // the latest copy of the record
  const repl=cur?cur.id:base.id,files=(d.files||[]).map(f=>f.id===repl?nf:f);
  if(!(d.files||[]).some(f=>f.id===repl)){toast('This file was removed from the revision meanwhile — your marks were not saved into it. Use “Save a marked-up copy”.');return false;}
  const fprev=MK.sameCur?(d.fprev||[]):[...(d.fprev||[]),{id:base.id,name:base.name,at:Date.now(),by:ME.id}].slice(-30);   // the drawing as it was before the marks (kept in Drive)
  const ok=await write(()=>db.doc('documents/'+d.id).update({files,fprev}),auto?null:'Marks saved into the drawing');if(!ok)return false;
  const rec=(D.documents||[]).find(x=>x.id===d.id);if(rec){rec.files=files;rec.fprev=fprev;}d.files=files;d.fprev=fprev;BMF.name[nf.id]=nf.name;if(MK.doc&&MK.doc.id===d.id){MK.doc.files=files;MK.doc.fprev=fprev;}MK.fpAdd=!MK.sameCur?base.id:MK.fpAdd;
  const was=cur&&cur.id!==base.id?cur:null;MK.sameCur=nf.id;MK.saved=snap;mkDraftKeep();if(MK.fv)MK.fv[0]=nf.id;try{audit('edited','documents',d.id,'Marks saved into the drawing file');}catch(_){}
  if(auto)toastAct('Marks saved into the drawing','Undo',()=>mkUndoSame(d.id,nf,was||base));return true;}
async function mkUndoSame(did,nf,back){const d=(D.documents||[]).find(x=>x.id===did);if(!d)return;if(!(d.files||[]).some(f=>f.id===nf.id)){toast('Nothing to undo — the drawing has been saved again since');return;}const files=(d.files||[]).map(f=>f.id===nf.id?back:f);
  const ok=await write(()=>db.doc('documents/'+d.id).update({files}),'Save undone — the drawing file is as before');if(!ok)return;d.files=files;
  if(MK.doc&&MK.doc.id===did&&MK.sameCur===nf.id){MK.doc.files=files;MK.sameCur=back.id===(MK.sameBase||MK.file).id?null:back.id;MK.saved='__undone__';MK.noAuto=true;if(MK.fv)MK.fv[0]=back.id;}
  if(!document.querySelector('.mk')){const fv=document.querySelector('.drawer.fv');if(fv&&OPENF.cur===nf.id)openFile(back.id,false,back.name);else render();}}
async function mkPen(on){const m=document.querySelector('.mk');if(!m||MK.ret||MK.penBusy)return;on=on===undefined?MK.view:on;
  if(!on){MK.penBusy=true;try{if(MK.wr)mkWrOk();if(mkDirty()&&mkCanAuto()&&!(await mkAuto()))return;}finally{MK.penBusy=false;}
    if(mkDirty()&&!MK.noAuto){toast('Marks could not be saved here — Save, or Clear them first');return;}
    if(mkDirty()&&MK.fv){if(!MK.okPen){MK.okPen=true;toast('These marks are not saved (you undid the save) — tap the pencil again to leave without them');setTimeout(()=>MK.okPen=false,4000);return;}MK.okPen=false;}
    if(MK.fv){MK.shapes=[];mkLeave();return;}   // opened from the file viewer: back to it
    MK.view=true;MK.tool0=MK.tool;MK.tool='hand';MK.sel=-1;}
  else{MK.view=false;MK.tool=MK.tool0&&MK.tool0!=='hand'?MK.tool0:'pen';}
  MK.quiet=false;m.classList.toggle('mk-view',MK.view);const b=document.querySelector('[data-mkpen]');if(b){b.classList.toggle('on',!MK.view);b.setAttribute('aria-pressed',MK.view?'false':'true');b.innerHTML=MK.view?`${ico('pencil')}<span>Mark up</span>`:`${ico('check')}<span>Done</span>`;b.title=MK.view?'Show the markup tools':'Finished marking — your marks save by themselves';}
  mkTools();mkDraw();}
function mkDrawSoon(){if(MK.raf)return;MK.raf=requestAnimationFrame(()=>{MK.raf=0;mkDraw();});}
function mkDel(){const idx=mkSelIdx();if(!idx.length)return;mkPush();MK.shapes=MK.shapes.filter((_,i)=>!idx.includes(i));MK.sel=-1;MK.ms=[];mkTools();mkDraw();}
function mkQsArm(p){if(MK.qsP&&Math.hypot(p[0]-MK.qsP[0],p[1]-MK.qsP[1])<2*mkU())return;MK.qsP=p;clearTimeout(MK.qsT);const d=MK.draw;if(!d||d.qs||!(d.t==='pen'||d.t==='hl')||d.p.length<4)return;
  MK.qsT=setTimeout(()=>{const s=MK.draw;if(!s||s!==d||s.qs)return;const P=s.p,f=P[0],l=P[P.length-1];
    const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),diag=Math.hypot(x1-x0,y1-y0);
    if(diag<20*mkU())return;const o=s.o?{o:s.o}:{};
    if(Math.hypot(l[0]-f[0],l[1]-f[1])<diag*.2)MK.draw={t:'ring',c:s.c,w:s.w,...o,a:[x0,y0],b:[x1,y1],qs:1};   // closed shape → circle / oval
    else MK.draw=s.t==='hl'?{t:'hl',c:s.c,w:s.w,...o,p:[[f[0],f[1]],[l[0],l[1]]],qs:1}:{t:'line',c:s.c,w:s.w,...o,a:[f[0],f[1]],b:[l[0],l[1]],qs:1};               // open stroke → straight line
    mkDraw();try{navigator.vibrate&&navigator.vibrate(10);}catch(_){}},600);}
function mkGReset(){MKG.pts.clear();MKG.ign.clear();MKG.g=null;MKG.pen=0;MKG.pIgn.clear();MK.pend=null;clearTimeout(MK.qsT);}
function mkGestStart(){if(MK.xf&&MK.xf.pt==='touch'){MK.shapes=JSON.parse(MK.xf.snap);MK.xf=null;mkHint('');}const P=[...MKG.pts.values()];const m=[(P[0].x+P[1].x)/2,(P[0].y+P[1].y)/2],st=document.getElementById('mkStage');
  MKG.g={d0:Math.hypot(P[0].x-P[1].x,P[0].y-P[1].y)||1,m0:m,mL:m,z0:MK.zoom,t0:Date.now(),n:MKG.pts.size,moved:false};
  MK.pend=null;if(MK.draw&&MK.drawPt==='touch'){MK.draw=null;clearTimeout(MK.qsT);mkDraw();}                                  // the first finger's start of a line is dropped
  if(MK.erasing&&MK.ersnap){MK.shapes=JSON.parse(MK.ersnap);MK.erasing=false;mkDraw();}
  if(MK.drag){if(MK.drag.moved)MK.shapes=JSON.parse(MK.drag.snap);MK.drag=null;mkDraw();}}
function mkRecent(c){if(!c||MK_COLORS.includes(c))return;MK.recent=[c,...MK.recent.filter(x=>x!==c)].slice(0,4);const r=document.getElementById('mkRecent');if(r)r.innerHTML=MK.recent.map(x=>`<button type="button" class="mk-col" data-mkcol="${esc(x)}" style="background:${esc(x)}" aria-label="Colour ${esc(x)}"></button>`).join('');}
async function mkAuto(){if(MK.wr)mkWrOk();if(!mkDirty())return true;if(!mkCanAuto())return false;const cv=document.getElementById('mkCv');if(!cv||MK.saving)return false;
  MK.saving=true;const sel=MK.sel,ms=MK.ms;MK.sel=-1;MK.ms=[];mkDraw();try{if(!MK.shapes.length)return await mkUnsave();if(navigator.onLine===false&&A&&!MK.ret)return await mkOffSave(MK.doc,cv,'',true);if(MK.saveMode==='same'&&mkSameOk()&&!MK.autoRv){if(await mkSaveSame(MK.doc,true))return true;if(MK.sameCur)return false;toast('Could not save into the drawing — saving a marked-up copy instead');}
  if(MK.pdf&&!MK.ret&&!MK.sameCur)return !!(await mkSaveCopyPdf(MK.doc,true));return await mkSave2(MK.doc,cv,'auto','');}
  catch(e){if(mkNetErr(e)&&!MK.ret&&MK.shapes.length){try{return await mkOffSave(MK.doc,cv,'',true);}catch(_){}}toast('Could not save: '+(e.message||e));return false;}finally{MK.saving=false;MK.sel=sel;MK.ms=ms;mkDraw();}}
async function mkUnsave(){const d=MK.doc;
  if(MK.sameCur){const base=MK.sameBase||MK.file,files=(d.files||[]).map(f=>f.id===MK.sameCur?base:f),fp=(d.fprev||[]).filter((x,i,a)=>!(i===a.length-1&&x.id===MK.fpAdd));const ok=await write(()=>db.doc('documents/'+d.id).update({files,fprev:fp}),null);   // every mark taken off: the drawing file goes back as it was
    if(ok){d.files=files;d.fprev=fp;const rec=(D.documents||[]).find(x=>x.id===d.id);if(rec){rec.files=files;rec.fprev=fp;}if(MK.fv)MK.fv[0]=base.id;MK.sameCur=null;MK.saved='[]';}return ok;}
  const old=MK.autoRv;if(!old){MK.saved='[]';return true;}   // every mark taken off again: this sitting's saved copy is taken off the drawing too
  const rv=(d.rv||[]).filter(x=>String(x.at)!==String(old.at));const ok=await write(()=>db.doc('documents/'+d.id).update({rv,rvDel:[String(old.at)]}),null);
  if(ok){const rec=(D.documents||[]).find(x=>x.id===d.id);if(rec)rec.rv=rv;d.rv=rv;MK.autoRv=null;MK.saved='[]';}return ok;}
async function mkSave(go,txt){const d=MK.doc,cv=document.getElementById('mkCv');if(!d||!cv||!MK.img||MK.saving)return;if(MK.wr)mkWrOk();
  if(MK.any)return mkAnyGo(go);
  if(go==='save'&&!txt&&(MK.autoRv||MK.sameCur)&&!mkDirty()){mkGReset();MK.shapes=[];toast('Marked-up drawing saved');mkLeave();return;}   // already saved by itself
  if(navigator.onLine===false&&!MK.ret){if(go!=='save'){toast('This needs internet — tap Save to keep the marks on this phone for now');return;}   // no network: the marked page waits on this phone
    if(!MK.shapes.length&&!txt){toast(MK.autoRv?'Your marks are saved':'Draw or write something on the drawing first');if(MK.autoRv)mkLeave();return;}if(!A){toast('Saving needs Contributor access.');return;}
    if(!mkDirty()&&!txt&&MK.offKept){mkGReset();MK.shapes=[];mkLeave();return;}
    MK.saving=true;let ok=false;try{ok=await mkOffSave(d,cv,txt,false);}finally{MK.saving=false;}if(ok){mkGReset();MK.shapes=[];MK.saved='[]';mkLeave();}return;}
  if(go==='share'&&!txt&&MK.saveMode==='same'&&mkSameOk()&&!MK.autoRv&&(MK.shapes.length||MK.sameCur)){if(!A){toast('Saving needs Contributor access.');return;}MK.saving=true;MK.sel=-1;MK.ms=[];mkDraw();let ok=true;   // share the drawing with the marks written in, no extra copy
    try{if(mkDirty())ok=await mkSaveSame(d,false);}catch(e){ok=false;toast('Could not save: '+(e.message||e));}finally{MK.saving=false;}if(!ok)return;
    const cf=((D.documents||[]).find(x=>x.id===d.id)||d).files.find(f=>f.id===MK.sameCur);mkGReset();MK.shapes=[];MK.fv=null;mkLeave();if(cf)shareFiles([cf],(d.dkey||d.title||'Drawing')+(d.rev?' '+d.rev:''));return;}
  if((go==='save'||go==='share')&&!MK.shapes.length&&MK.autoRv&&mkDirty()){MK.saving=true;try{await mkUnsave();}finally{MK.saving=false;}mkGReset();toast('No marks — the marked-up copy was taken off');mkLeave();return;}
  if((go==='save'||go==='share')&&MK.pdf&&!MK.sameCur&&!(MK.saveMode==='same'&&mkSameOk())&&(MK.shapes.length||MK.autoRv)){if(!A){toast('Saving needs Contributor access.');return;}MK.saving=true;MK.sel=-1;MK.ms=[];mkDraw();let ent=MK.autoRv;
    try{if(mkDirty()||!ent||txt){ent=await mkSaveCopyPdf(d,false);if(ent&&txt){const dd=(D.documents||[]).find(x=>x.id===d.id)||d;const rv=(dd.rv||[]).map(x=>x===ent||String(x.at)===String(ent.at)?{...x,t:txt}:x);await write(()=>db.doc('documents/'+d.id).update({rv}),null);dd.rv=rv;}}}catch(e){ent=null;toast('Could not save: '+(e.message||e));}finally{MK.saving=false;}
    if(!ent)return;mkGReset();MK.shapes=[];if(go==='share'){MK.fv=null;mkLeave();shareFiles([ent.img],ent.img.name.replace(/\.pdf$/,''));}else mkLeave();return;}
  if(go==='save'&&!txt&&MK.saveMode==='same'&&mkSameOk()&&MK.shapes.length){if(!A){toast('Saving needs Contributor access.');return;}MK.saving=true;const sel=MK.sel;MK.sel=-1;MK.ms=[];mkDraw();let ok=false;
    try{ok=await mkSaveSame(d,false);}catch(e){toast('Could not save: '+(e.message||e));}finally{MK.saving=false;}if(ok){mkGReset();MK.shapes=[];mkLeave();}else{MK.sel=sel;mkDraw();}return;}
  if(!MK.shapes.length&&!txt){toast('Draw or write something on the drawing first');return;}
  if(!A){toast('Saving needs Contributor access.');return;}
  MK.saving=true;document.querySelectorAll('#mkForm button').forEach(b=>b.disabled=true);try{return await mkSave2(d,cv,go,txt);}finally{MK.saving=false;}}
/* any photo or PDF that is not a drawing: the marked picture (this page) is sent as a correction, shared or downloaded — the file and its record stay as they are */
async function mkAnyGo(go){const cv=document.getElementById('mkCv');if(!cv||!MK.img||MK.saving||!MK.any)return;if(MK.wr)mkWrOk();
  if(go!=='anysend'&&!MK.shapes.length){toast('Draw or write something first');return;}
  MK.saving=true;const sel=MK.sel,ms=MK.ms;MK.sel=-1;MK.ms=[];MK.noRef=true;mkDraw();let bl=null;
  try{bl=await new Promise(ok=>cv.toBlob(ok,'image/jpeg',.88));}finally{MK.noRef=false;MK.saving=false;MK.sel=sel;MK.ms=ms;mkDraw();}
  if(!bl){toast('Could not make the marked picture');return;}
  const base=String(MK.file.name||'Photo').replace(/\.[a-z0-9]{2,5}$/i,''),nm=(base+' marked'+(MK.pages>1?' p'+MK.page:'')+'.jpg').replace(/[\\/:*?"<>|]/g,'-');
  if(go==='anysend'){if(MK.anySend)return;MK.anySend=true;const a=MK.any;let ok=false;try{ok=typeof pmkOpen==='function'&&await pmkOpen(a.fid,{blob:bl,name:nm});}finally{MK.anySend=false;}if(ok){mkGReset();MK.shapes=[];MK.saved='[]';MK.fv=null;mkRefDrop();MK.any=null;mkFree();}else toast('Could not open the send form — try again');return;}
  const file=new File([bl],nm,{type:'image/jpeg'});
  if(go==='anyshare'&&navigator.canShare&&navigator.share){let ok=false;try{ok=navigator.canShare({files:[file]});}catch(_){}
    if(ok){try{await navigator.share({files:[file],title:base});MK.saved=JSON.stringify(MK.shapes);return;}catch(e){if(e&&e.name==='AbortError')return;}}}   // sharing refused (e.g. Safari after a slow picture): downloaded instead
  const u=URL.createObjectURL(bl),el=document.createElement('a');el.href=u;el.download=nm;document.body.appendChild(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(u),8000);
  MK.saved=JSON.stringify(MK.shapes);toast(go==='anyshare'?'Sharing is not available on this device — the marked picture was downloaded':'Marked picture downloaded'+(MK.pages>1?' (page '+MK.page+')':''));}
async function mkSave2(d,cv,go,txt){if(MK.any||String(d&&d.id).startsWith('any:'))return false;
  const sel=MK.sel;MK.sel=-1;mkDraw();
  const auto=go==='auto',prev=MK.autoRv,snap=JSON.stringify(MK.shapes);
  MK.noRef=true;mkDraw();let blob;try{blob=await new Promise(ok=>cv.toBlob(ok,'image/jpeg',.85));}finally{MK.noRef=false;mkDraw();}const n=((d.rv||[]).filter(x=>x.k==='mark'&&(!prev||String(x.at)!==String(prev.at))).length)+1;
  const name=MK.reName&&prev&&/\.jpe?g$/i.test(MK.reName)?MK.reName:mkCopyName(d,'jpg',prev);void n;
  const btns=document.querySelectorAll('#mkForm button');btns.forEach(b=>b.disabled=true);toast(auto?'Saving your marks…':'Saving the marked-up drawing…');
  try{const r=await A.upload(new File([blob],name,{type:'image/jpeg'}),{type:'image/jpeg'});const img={id:r.id,name,type:'image/jpeg'};
    const ent={k:'mark',by:ME.id,at:Date.now(),t:txt,img,st:apStage(d)};
    const rv=[...(d.rv||[]).filter(x=>!prev||String(x.at)!==String(prev.at)),ent];
    const ok=await write(()=>db.doc('documents/'+d.id).update(prev?{rv,rvDel:[String(prev.at)]}:{rv}),auto?null:go==='att'?'Marked-up drawing attached':go==='back'?null:'Marked-up drawing saved');
    btns.forEach(b=>b.disabled=false);
    if(!ok){MK.sel=sel;mkDraw();return false;}
    const rec=(D.documents||[]).find(x=>x.id===d.id);if(rec)rec.rv=rv;d.rv=rv;   // seen at once (the send-back form lists it)
    if(auto){MK.autoRv=ent;MK.saved=snap;mkDraftKeep();MK.sel=sel;mkDraw();
      toastAct('Marks saved','Undo',()=>mkUndoSave(d.id,ent,prev));return true;}
    const ret=MK.ret;MK.shapes=[];MK.ret=null;MK.autoRv=null;MK.saved='[]';mkGReset();
    if(go==='att'&&ret){const st=sbaState(ret.k);st.marks[img.id]=true;if(txt){st.form=st.form||{};if(!String(st.form.t||'').trim())st.form.t=txt;}MK.shapes=[];mkDraftDrop();mkRefDrop();mkFree();sbaReopen(ret.ret);return;}
    if(go==='back'){const k='ap_'+d.id;const st=sbaState(k,true);st.marks[img.id]=true;st.form={t:txt};MK.saved=JSON.stringify(MK.shapes);mkDraftDrop();mkRefDrop();mkFree();apDialog(d.id,'back',0,{keep:true});return;}
    if(go==='share'){MK.fv=null;mkLeave();shareFiles([img],name.replace(/\.jpg$/,''));}else mkLeave();}   // sharing opens the share sheet, not the viewer
  catch(e){btns.forEach(b=>b.disabled=false);if(mkNetErr(e)&&(auto||go==='save')&&!MK.ret){MK.sel=sel;const k=await mkOffSave(d,cv,txt,auto);if(k&&!auto){mkGReset();MK.shapes=[];MK.saved='[]';mkLeave();}return k;}toast('Could not save: '+(e.message||e));return false;}}   // the network says online but nothing gets through: kept on this phone
async function mkUndoSave(did,ent,prev){const d=(D.documents||[]).find(x=>x.id===did);if(!d)return;
  const rv=[...(d.rv||[]).filter(x=>String(x.at)!==String(ent.at)),...(prev&&!(d.rv||[]).some(x=>String(x.at)===String(prev.at))?[prev]:[])];
  const ok=await write(()=>db.doc('documents/'+d.id).update({rv,rvDel:[String(ent.at)]}),'Save undone — the marks are not saved');if(!ok)return;d.rv=rv;
  if(MK.copyCur&&ent.img&&MK.copyCur.id===ent.img.id)MK.copyCur=prev&&prev.img||null;
  if(MK.doc&&MK.doc.id===did&&MK.autoRv&&String(MK.autoRv.at)===String(ent.at)){MK.doc.rv=rv;MK.autoRv=prev||null;MK.saved=prev?'__prev__':'[]';MK.noAuto=true;}   // not saved again by itself until something new is drawn
  if(!document.querySelector('.mk'))render();}
function mkLeave(){mkGReset();mkRefDrop();mkDraftKeep();MK.any=null;mkFree();if(MK.raf){cancelAnimationFrame(MK.raf);MK.raf=0;}const fv=MK.fv;MK.fv=null;MK.view=false;if(fv){openFile(...fv);return;}closeLayer();render();}
async function mkClose(){if(MK.penBusy||MK.saving){toast('Saving your marks…');return;}
  if(MK.any){if(mkDirty()&&MK.shapes.length&&!MK.okClose){MK.okClose=true;toast('Marks not sent — tap ✕ again to close without them');setTimeout(()=>MK.okClose=false,4000);return;}MK.okClose=false;MK.shapes=[];mkLeave();return;}   // any photo / PDF: back to the file viewer
  if(!MK.ret&&mkDirty()&&mkCanAuto()){if(MK.closing)return;MK.closing=true;try{const ok=await mkAuto();if(ok){MK.shapes=[];mkGReset();mkRefDrop();mkDraftKeep();closeLayer();mkFree();MK.fv=null;render();return;}}finally{MK.closing=false;}}
  if(!MK.ret&&!mkDirty()){mkGReset();mkDraftKeep();MK.shapes=[];MK.fv=null;mkRefDrop();closeLayer();mkFree();return;}
  if(MK.shapes.length&&!MK.okClose){MK.okClose=true;toast(`Marks not saved — tap ${MK.ret?'←':'✕'} again to ${MK.ret?'go back':'close'} without saving`);setTimeout(()=>MK.okClose=false,4000);return;}
  mkDraftDrop();mkGReset();mkRefDrop();MK.okClose=false;MK.shapes=[];const ret=MK.ret;MK.ret=null;mkFree();if(ret)sbaReopen(ret.ret);else closeLayer();}   // closed on purpose without saving: the kept marks go too
function finForm(src,id,date,pick){
  const t=src==='cal'?(D.cal||[]).find(x=>x.id===id):(D[src]||[]).find(x=>x.id===id);if(!t)return;
  const pid=t.project||pick||'';   // work with no project: the person picks the project here (never the one that happens to be selected)
  const tabs=pid?dlLib(pid):[];const dd=t.doneDisc||t.disc;const disc0=dd&&tabs.some(x=>x.k===dd)?dd:(src==='tasks'?'Structure':'Architecture');const dk=t.doneFile||t.dkey||'';const back=t.status==='Changes requested'?trLast(t,'back'):null;
  const items=d=>pid?dlItems(pid,d).map(x=>x.k):[];
  document.getElementById('layer').innerHTML=`<div class="drawer"><form class="pane" id="finForm" data-src="${src}" data-id="${esc(id)}" data-date="${esc(date||'')}" data-pid="${esc(pid)}"><div class="pane-h"><h2>Finish: ${esc(t.title)}</h2><button type="button" class="btn ghost" data-close aria-label="Close">${ico('x')}</button></div>
  <div class="pane-b" style="display:grid;gap:12px">
    ${back?`<div class="note warn">${ico('corner-up-left')}<span><b>Corrections from ${esc(pnm(back.by))}:</b> ${esc(back.t||'')}${trFiles(back.files)}</span></div>`:''}
    ${t.project?'':`<label>Project (this work has none — choose where the file goes)<select id="finProj"><option value="">Choose…</option>${PJ().map(p=>`<option value="${esc(p.id)}" ${p.id===pid?'selected':''}>${esc(pname(p.id))}</option>`).join('')}</select></label>`}
    ${pid?`<p class="code">The file goes into the Drawings library of ${esc(pname(pid))}${dk?' as the next revision of '+esc(dk):''}. ${src!=='cal'&&trNeeds(t)?`It then goes to ${esc(pnm(t.by))} for review.`:'The task is marked done and the admin is told.'}</p>
    <label>Library folder<select name="disc" id="finDisc">${tabs.map(x=>`<option value="${esc(x.k)}" ${x.k===disc0?'selected':''}>${esc(x.l||x.k)}</option>`).join('')}</select></label>
    <label>Drawing<select name="key" id="finKey"><option value="__new">+ New drawing (name below)</option>${items(disc0).map(k=>`<option ${(dk?k===dk:k.toLowerCase()===String(t.title).toLowerCase())?'selected':''}>${esc(k)}</option>`).join('')}</select></label>
    <label id="finNewL">New drawing name<input name="newk" maxlength="120" value="${esc(String(t.title).replace(/\s*\((every|daily).*\)$/i,''))}"></label>`:`<p class="note">Choose the project above, or just tick the work done.</p>`}
    <label>Files (drawing, PDF, image, model…)<input type="file" name="files" multiple ${pid?'required':''}></label>
    <label>Note (optional)<textarea name="note" rows="2" maxlength="500"></textarea></label>
  </div><div class="pane-f"><button class="btn pri" ${pid?'':'disabled'}>${ico('upload')}<span>Upload & mark done</span></button><button type="button" class="btn ghost" data-close>Cancel</button></div></form></div>`;
  finNew();}
function finNew(){const k=document.getElementById('finKey'),l=document.getElementById('finNewL');if(k&&l)l.hidden=k.value!=='__new';}
/* ================= Task pins on drawings (R4): tap a spot → a task for someone, its pin stays on the drawing =================
   A pin is a normal task (Tasks, My day, bell, review) with pin:{d:document id,f:file id,pg:page,x,y} — x/y are 0…1 across the
   upright page, so the pin stays on its spot at any zoom, turn or print size. Pins are never drawn into saved copies. Open pins of
   EARLIER revisions of the same sheet show (dashed) on a newer revision until they are done. */
const MKP={new:null,open:null,focus:null,key:'',bkey:'',all:[],down:null,last:[],draft:null};
const PIN_ST={'Not started':'#dc2626','In progress':'#d97706','Changes requested':'#ea580c','For review':'#2563eb','Completed':'#16a34a','On hold':'#6b7280'};
const pinCanAdd=()=>!!(MK.doc&&!MK.any&&!MK.ret&&!String(MK.doc.id).startsWith('any:')&&MK.doc.project&&CANW0&&canEditView('tasks'));
/* this sheet and its earlier revisions (same project + drawing number, or the same title when there is no number) — never later ones */
function pinSheet(d){if(!d||!d.project)return [d].filter(Boolean);const k=String(d.dkey||'').trim().toLowerCase(),t=String(d.title||'').trim().toLowerCase(),at=+d.at||0;
  return (D.documents||[]).filter(x=>x.id===d.id||(x.project===d.project&&(+x.at||0)<at&&(k?String(x.dkey||'').trim().toLowerCase()===k:!!t&&!String(x.dkey||'').trim()&&String(x.title||'').trim().toLowerCase()===t)));}
const pinPrints=d=>((d&&d.files)||[]).filter(f=>/pdf|^image\//.test(f.type||fileType(f.name||''))).length;
function pinAll(d){if(!d||MK.any||String(d.id).startsWith('any:')||!canView('tasks'))return [];const ids=new Set(pinSheet(d).map(x=>x.id));ids.add(d.id);
  const fs=new Set([MK.file&&MK.file.id,MK.sameBase&&MK.sameBase.id,MK.copyBase&&MK.copyBase.id].filter(Boolean)),many=pinPrints(d)>1;
  return (D.tasks||[]).filter(t=>t&&t.pin&&ids.has(t.pin.d)&&isFinite(+t.pin.x)&&isFinite(+t.pin.y)&&(t.pin.d===d.id?((!many||!t.pin.f||fs.has(t.pin.f))&&!(t.pin.f&&(d.filesDel||[]).some(z=>z&&z.id===t.pin.f))):!trIsDone('tasks',t)))   // a sheet with several prints: each pin on the print it was put on
    .sort((a,b)=>(+a.at||0)-(+b.at||0)||String(a.id).localeCompare(String(b.id)));}
const pinNo=(t,all)=>all.indexOf(t)+1;
/* upright page (0…1) ⇄ the turned canvas: one quarter turn clockwise maps (u,v) → (1−v,u) */
function pinToCv(u,v){for(let i=0;i<(MK.rot||0);i++)[u,v]=[1-v,u];return [u,v];}
function pinFromCv(u,v){for(let i=0;i<(MK.rot||0);i++)[u,v]=[v,1-u];return [u,v];}
/* fast=1 (every zoom / pinch frame): only the overlay follows the canvas; the pins are rebuilt when the data or the page changes */
function pinLay(fast){const cv=document.getElementById('mkCv'),st=document.getElementById('mkStage');let L=document.getElementById('mkPins');
  if(!cv||!st||cv.hidden||!MK.img||!MK.doc||MK.any){if(L)L.remove();return;}
  if(!L){L=document.createElement('div');L.id='mkPins';L.className='mk-pins';st.appendChild(L);MKP.key='';MKP.bkey='';}
  L.style.left=cv.offsetLeft+'px';L.style.top=cv.offsetTop+'px';L.style.width=cv.offsetWidth+'px';L.style.height=cv.offsetHeight+'px';
  const bkey=MK.doc.id+'|'+(MK.file&&MK.file.id)+'|'+MK.page+'|'+(MK.rot||0)+'|'+(MKP.new?MKP.new.x+','+MKP.new.y:'')+'|'+MKP.focus+'|'+(MKP.open||'');
  if(fast&&bkey===MKP.bkey&&MKP.key)return;MKP.bkey=bkey;
  const all=pinAll(MK.doc),here=all.filter(t=>(+t.pin.pg||1)===MK.page);MKP.all=all;const sps=spAll(MK.doc).filter(r=>(+r.pin.pg||1)===MK.page);
  const offN=MKP.new&&(MKP.new.d!==MK.doc.id||MKP.new.pg!==MK.page),offO=MKP.open&&!here.some(t=>t.id===MKP.open)&&!sps.some(r=>'sp:'+r.id===MKP.open);
  if(offN||offO){pinKeepDraft();const b=document.getElementById('mkPinBar');if(b){b.hidden=true;b.innerHTML='';}MKP.new=null;MKP.open=null;MKP.bkey='';try{mkFitSoon();}catch(_){}}   // another page / drawing: the box closes (typed text is kept for the next pin); never calls mkFit from here
  const key=bkey+'|'+sps.map(r=>[r.id,r.pin.x,r.pin.y,(r.photos||[]).length,r.caption,r.date].join('~')).join('/')+'|'+here.map(t=>[t.id,t.status,t.pin.x,t.pin.y,t.title,t.who,(t.who2||[]).join(','),t.due].join('~')).join('/')+'|'+all.length;
  if(key===MKP.key)return;MKP.key=key;
  const one=(t,n)=>{const [u,v]=pinToCv(+t.pin.x,+t.pin.y),st0=t.status||'Not started',old=t.pin.d!==MK.doc.id,PD=old?(D.documents||[]).find(x=>x.id===t.pin.d):null,od=PD?(PD.rev?'Rev '+PD.rev:'an earlier revision'):'';
    return `<button type="button" class="mk-pin${old?' old':''}${trIsDone('tasks',t)?' done':''}${MKP.focus===t.id||MKP.open===t.id?' hot':''}" data-pin="${esc(t.id)}" style="left:${(u*100).toFixed(3)}%;top:${(v*100).toFixed(3)}%;--c:${PIN_ST[st0]||'#dc2626'}" aria-label="Task ${n}: ${esc(t.title||'')} — ${esc(st0)}" title="${n}. ${esc(t.title||'')} — ${esc(st0)}${whoNm(t)?' · '+esc(whoNm(t)):''}${old?' · from '+esc(od):''}">${n}</button>`;};
  let h=(sps.map(r=>{const [u,v]=pinToCv(+r.pin.x,+r.pin.y),n=(r.photos||[]).length,old=r.pin.d!==MK.doc.id,lab=(r.caption||r.location||'Site photo')+' — '+(r.date?fd(r.date):'')+(old?' · taken on another revision':'');
    return `<button type="button" class="mk-pin ph${old?' old':''}${MKP.open==='sp:'+r.id?' hot':''}" data-sp="${esc(r.id)}" style="left:${(u*100).toFixed(3)}%;top:${(v*100).toFixed(3)}%" aria-label="Site photos: ${esc(lab)}" title="${esc(lab)}">${ico('camera')}${n>1?`<i>${n}</i>`:''}</button>`;}).join(''))+here.map(t=>one(t,pinNo(t,all))).join('');
  if(MKP.new){const [u,v]=pinToCv(MKP.new.x,MKP.new.y);h+=`<span class="mk-pin ghost" style="left:${(u*100).toFixed(3)}%;top:${(v*100).toFixed(3)}%" aria-hidden="true">+</span>`;}
  L.innerHTML=h;
  if(MKP.focus){const b=String(MKP.focus).startsWith('sp:')?L.querySelector(`[data-sp="${CSS.escape(MKP.focus.slice(3))}"]`):L.querySelector(`[data-pin="${CSS.escape(MKP.focus)}"]`);const id=MKP.focus;MKP.focus=null;MKP.key='';MKP.bkey='';
    if(b){requestAnimationFrame(()=>{try{const r=b.getBoundingClientRect(),s=st.getBoundingClientRect();st.scrollLeft+=r.left+r.width/2-(s.left+s.width/2);st.scrollTop+=r.top+r.height/2-(s.top+s.height/2);}catch(_){}pinShow(id);});}
    else toast(String(id).startsWith('sp:')?'This photo spot is not on this page':'This task\'s pin is not on this page');}}
function pinWho(sel){S._whoPid=MK.doc&&MK.doc.project||null;try{return whoChecks(sel,'mkpw');}finally{S._whoPid=null;}}
function pinBar(){let b=document.getElementById('mkPinBar');if(b)return b;const m=document.querySelector('.mk'),o=document.getElementById('mkOpt');if(!m)return null;
  b=document.createElement('div');b.id='mkPinBar';b.className='mk-pinbar';b.hidden=true;if(o)m.insertBefore(b,o);else m.appendChild(b);return b;}
/* typed text in the new-task box is kept when the box closes by itself (page change, tapping another pin) */
function pinKeepDraft(){const t=document.getElementById('mkPinT');if(!MKP.new||!t)return;const w=whoPicked(document.getElementById('mkPinBar'),'mkpw');
  if(t.value.trim())MKP.draft={d:MKP.new.d,t:t.value,w,due:(document.getElementById('mkPinD')||{}).value||''};}
function pinClose(drop){if(drop)MKP.draft=null;else pinKeepDraft();const b=document.getElementById('mkPinBar');if(b){b.hidden=true;b.innerHTML='';}const was=MKP.new||MKP.open;MKP.new=null;MKP.open=null;MKP.key='';MKP.bkey='';if(was){try{mkFit();}catch(_){}}}
/* a new pin: where it goes, what needs doing, who, by when */
function pinNew(p){if(!pinCanAdd()){toast('You cannot give tasks here');return;}const cv=document.getElementById('mkCv');if(!cv||!cv.width)return;
  if(MK.wr)mkWrOk();mkCalClose();const [x,y]=pinFromCv(Math.min(1,Math.max(0,p[0]/cv.width)),Math.min(1,Math.max(0,p[1]/cv.height)));
  const live=MKP.new&&document.getElementById('mkPinT')?{t:document.getElementById('mkPinT').value,w:whoPicked(document.getElementById('mkPinBar'),'mkpw'),due:(document.getElementById('mkPinD')||{}).value}:null;   // tapping again only moves the pin
  const keep=live||(MKP.draft&&MKP.draft.d===MK.doc.id?MKP.draft:null);MKP.draft=null;
  MKP.open=null;MKP.new={d:MK.doc.id,pg:MK.page,x:+x.toFixed(4),y:+y.toFixed(4)};const b=pinBar();if(!b)return;
  const due=keep&&keep.due?keep.due:addDays(today(),3),who=keep?keep.w:MKP.last;
  b.innerHTML=`<form id="mkPinF" class="mk-pinf" autocomplete="off"><div class="mk-pinh">${ico('map-pin')}<b>New task at this spot</b><span class="code mk-pinhint">tap the drawing again to move the pin</span></div>
    <input id="mkPinT" maxlength="200" required placeholder="What needs doing? (e.g. shift column 150 mm left)" aria-label="What needs doing" value="${esc(keep?keep.t:'')}">
    <div class="mk-pinw" aria-label="Who does it">${pinWho(who)}</div>
    <div class="mk-pinr"><label class="code">Due <input type="date" id="mkPinD" value="${esc(due||'')}" aria-label="Due date"></label><span style="flex:1"></span>
     <span class="mk-pinbtn"><button type="button" class="btn sm ghost" data-pinx="new">Cancel</button><button class="btn sm pri" id="mkPinGo">${ico('check')}<span>Give task</span></button></span></div></form>`;
  b.hidden=false;MKP.key='';MKP.bkey='';mkFit();const t=document.getElementById('mkPinT');if(t&&!live){t.focus();}}
async function pinSave(){const N=MKP.new,d=MK.doc,t=document.getElementById('mkPinT'),b=document.getElementById('mkPinBar');if(!N||!d||!t||MKP.busy)return;
  const title=t.value.trim().replace(/\s+/g,' ');if(!title){toast('Write what needs doing');t.focus();return;}
  if(!pinCanAdd()){toast('You cannot give tasks here');return;}
  const who=whoPicked(b,'mkpw'),due=(document.getElementById('mkPinD')||{}).value||'',now=Date.now(),d0=today(),fid=(MK.sameBase&&MK.sameBase.id)||(MK.file&&MK.file.id)||'';
  const rec={project:d.project,title,...whoSet(who),start:d0,due:due&&due<d0?d0:due,progress:0,status:'Not started',source:'Drawing '+(d.dkey||d.title||'')+(d.rev?' '+d.rev:''),notes:'',pin:{d:d.id,...(fid?{f:fid}:{}),pg:N.pg,x:N.x,y:N.y},by:ME.id,at:now,log:[{k:'new',by:ME.id,at:now,t:'Pinned on '+(d.dkey||d.title||'the drawing')+(d.rev?' '+d.rev:'')+(MK.pages>1?', page '+N.pg:'')}]};
  if(d.disc)rec.disc=d.disc;
  MKP.busy=true;const go=document.getElementById('mkPinGo');if(go)go.disabled=true;let nid='';
  try{const ok=await write(async()=>{const r=await db.collection('tasks').add(rec);nid=r&&r.id||'';},who.length?`Task given to ${who.map(pnm).join(', ')} — pinned on the drawing`:'Task pinned on the drawing');
    if(ok===false)return;
    try{if(nid&&!(D.tasks||[]).some(x=>x.id===nid))(D.tasks=D.tasks||[]).push({id:nid,...rec});NTF.mine['tasks|'+nid]=now;}catch(_){}
    MKP.last=who;pinClose(true);pinLay();}
  finally{MKP.busy=false;if(go&&document.body.contains(go))go.disabled=false;}}
/* an existing pin: what it is, and Mark done / Open task */
function pinShow(id){if(String(id).startsWith('sp:'))return spShow(id.slice(3));const t=(D.tasks||[]).find(x=>x.id===id);if(!t||!t.pin||!MK.doc){toast('This task is no longer there');return;}const b=pinBar();if(!b)return;
  if(MKP.new){pinKeepDraft();MKP.new=null;}MKP.open=id;MKP.key='';MKP.bkey='';const all=pinAll(MK.doc),n=pinNo(t,all),st0=t.status||'Not started',od=t.pin.d!==MK.doc.id?(D.documents||[]).find(x=>x.id===t.pin.d):null;
  const late=t.due&&t.due<today()&&!trIsDone('tasks',t),tick=trTickable('tasks',t)&&t.status!=='Changes requested';
  b.innerHTML=`<div class="mk-pinf"><div class="mk-pinh"><span class="mk-pin sm" style="--c:${PIN_ST[st0]||'#dc2626'}">${n||'•'}</span><b class="mk-pint">${esc(t.title||'')}</b></div>
    <div class="code">${esc(st0)}${whoTxt(t)?' · '+esc(whoTxt(t)):' · not given to anyone yet'}${t.due?` · <span style="${late?'color:#f87171;font-weight:700':''}">due ${esc(fd(t.due))}</span>`:''}${t.by?' · from '+esc(pnm(t.by)):''}${od?' · pinned on '+esc(od.rev?'Rev '+od.rev:'an earlier revision'):''}</div>
    <div class="mk-pinr"><span style="flex:1"></span><span class="mk-pinbtn"><button type="button" class="btn sm ghost" data-pinx>Close</button><button type="button" class="btn sm" data-pintask="${esc(t.id)}">${ico('message-square')}<span>Open task</span></button>
     ${tick?`<button type="button" class="btn sm ${trTicked('tasks',t)?'':'pri'}" data-pindone="${esc(t.id)}">${ico(trTicked('tasks',t)?'rotate-ccw':'check')}<span>${trTicked('tasks',t)?'Open again':'Mark done'}</span></button>`:''}</span></div></div>`;
  b.hidden=false;mkFit();}
async function pinDone(id){const t=(D.tasks||[]).find(x=>x.id===id);if(!t||MKP.busy)return;
  if(!(trTickable('tasks',t)&&t.status!=='Changes requested')){toast('You cannot change this task');if(MKP.open===id)pinShow(id);return;}
  const on=!trTicked('tasks',t);
  if(on){const miss=gateMissing(t);if(miss.length){toast('Approve the checklist first: '+miss.join(', '));return;}}
  MKP.busy=true;try{await trTick('tasks',id,on);}finally{MKP.busy=false;}MKP.key='';MKP.bkey='';pinLay();if(MKP.open===id)pinShow(id);}
async function pinOpenTask(id){await mkClose();if(document.querySelector('.mk'))return;MKP.new=null;MKP.open=null;trOpen('tasks',id);}   // the drawing stays open (and the box with it) when it could not close
/* from Tasks: open the drawing at the pin */
async function pinGo(id){const t=(D.tasks||[]).find(x=>x.id===id);if(!t||!t.pin){toast('This task has no pin');return;}
  const d=(D.documents||[]).find(x=>x.id===t.pin.d);if(!d){toast('The drawing of this pin is no longer in the library');return;}const pg=+t.pin.pg||1;
  if(document.querySelector('.mk')){if(MK.doc&&MK.doc.id===d.id){if(MK.page!==pg&&MK.pdf){await mkPage(pg);if(MK.page!==pg)return;}MKP.focus=id;MKP.key='';MKP.bkey='';pinLay();return;}toast('Close the drawing that is open first');return;}
  const f=t.pin.f&&(d.files||[]).some(x=>x.id===t.pin.f)?t.pin.f:null;
  mkOpen(d.id,f,null,{page:pg,pin:id});}
/* a tap on a pin. The drawing's own touch code stops clicks (and, in view / hand / Pencil mode, the pointer events too), so
   taps are read from the pointer on the window, before that code — pinches and a resting palm never open a pin */
window.addEventListener('pointerdown',e=>{const p=e.target.closest&&e.target.closest('.mk-pin[data-pin],.mk-pin[data-sp]');if(!p){if(MKP.down&&e.pointerType==='touch')MKP.down.multi=true;return;}
  if(e.pointerType==='touch'&&typeof MKG!=='undefined'&&(MKG.pen||(MKG.pts&&MKG.pts.size))){MKP.down=null;return;}   // a second finger, or a hand while the Pencil writes
  MKP.down={id:p.dataset.pin||('sp:'+p.dataset.sp),x:e.clientX,y:e.clientY,pid:e.pointerId,at:Date.now()};if(e.pointerType!=='touch')e.preventDefault();},true);
window.addEventListener('pointerup',e=>{const D0=MKP.down;if(!D0||D0.pid!==e.pointerId)return;MKP.down=null;if(D0.multi||Math.hypot(e.clientX-D0.x,e.clientY-D0.y)>12||Date.now()-D0.at>900)return;
  if(typeof MKG!=='undefined'&&MKG.g&&!MKG.g.one)return;   // a pinch went on
  if(!document.querySelector(D0.id.startsWith('sp:')?`.mk-pin[data-sp="${CSS.escape(D0.id.slice(3))}"]`:`.mk-pin[data-pin="${CSS.escape(D0.id)}"]`))return;   // the browser chose the pin for this tap (touch targeting): trust it
  if(MKP.open===D0.id){pinClose();pinLay();return;}pinShow(D0.id);pinLay();},true);
window.addEventListener('pointercancel',()=>{MKP.down=null;},true);
document.addEventListener('keydown',e=>{const k=e.target&&e.target.closest&&e.target.closest('.mk-pin[data-pin],.mk-pin[data-sp]');if(k&&(e.key==='Enter'||e.key===' ')){e.preventDefault();const id=k.dataset.pin||('sp:'+k.dataset.sp);if(MKP.open===id){pinClose();pinLay();}else{pinShow(id);pinLay();}return;}
  if(e.key==='Escape'&&(MKP.new||MKP.open)&&document.getElementById('mkPinBar')&&!document.getElementById('mkPinBar').hidden){e.stopPropagation();pinClose(!!MKP.new);pinLay();}},true);
document.addEventListener('submit',e=>{if(e.target&&e.target.id==='mkPinF'){e.preventDefault();pinSave();}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-pinx],[data-pintask],[data-pindone]');if(!b)return;const d=b.dataset;
  if(d.pinx!==undefined){pinClose(d.pinx==='new');pinLay();return;}
  if(d.pintask){pinOpenTask(d.pintask);return;}
  if(d.pindone){pinDone(d.pindone);}});
/* ================= Site photos on the plan (R5) =================
   A "Site photos" entry (its own section) can carry pin:{d,f,pg,x,y} — where on which drawing the photos were taken. The 📷 tool in
   Mark up asks for the spot, then opens the normal Site photos form (photos upload in the background, also offline), then brings the
   person back to the drawing at that spot. Photos taken on any revision of the same sheet show on every revision of it. */
const spCanAdd=()=>!!(MK.doc&&!MK.any&&!MK.ret&&!String(MK.doc.id).startsWith('any:')&&MK.doc.project&&CANW0&&canEditView('sitephotos'));
function spSheet(d){if(!d||!d.project)return [d].filter(Boolean);const k=String(d.dkey||'').trim().toLowerCase(),t=String(d.title||'').trim().toLowerCase();
  return (D.documents||[]).filter(x=>x.id===d.id||(x.project===d.project&&(k?String(x.dkey||'').trim().toLowerCase()===k:!!t&&!String(x.dkey||'').trim()&&String(x.title||'').trim().toLowerCase()===t)));}
function spAll(d){if(!d||MK.any||String(d.id).startsWith('any:')||!canView('sitephotos'))return [];const ids=new Set(spSheet(d).map(x=>x.id));ids.add(d.id);
  const fs=new Set([MK.file&&MK.file.id,MK.sameBase&&MK.sameBase.id,MK.copyBase&&MK.copyBase.id].filter(Boolean)),many=pinPrints(d)>1;
  return (D.sitephotos||[]).filter(r=>r&&r.pin&&r.project===d.project&&ids.has(r.pin.d)&&isFinite(+r.pin.x)&&isFinite(+r.pin.y)&&(r.pin.d!==d.id||((!many||!r.pin.f||fs.has(r.pin.f))&&!(r.pin.f&&(d.filesDel||[]).some(z=>z&&z.id===r.pin.f)))))
    .sort((a,b)=>String(a.date||'').localeCompare(String(b.date||''))||(+a.at||0)-(+b.at||0));}
/* the spot is chosen on the drawing; the drawing closes (unsaved marks are handled as on any close) and the photo form opens */
async function spNew(p){if(!spCanAdd()){toast('You cannot add site photos here');return;}const cv=document.getElementById('mkCv');if(!cv||!cv.width)return;
  if(mkDirty()){toast('Save or clear your marks first, then tap the spot again');return;}
  if(S.demo){toast('Exit the demo to add site photos.');return;}   // the photo form replaces the drawing — marks are never thrown away for it
  const [x,y]=pinFromCv(Math.min(1,Math.max(0,p[0]/cv.width)),Math.min(1,Math.max(0,p[1]/cv.height)));const d=MK.doc,pg=MK.page,f=(MK.sameBase&&MK.sameBase.id)||(MK.file&&MK.file.id)||'';
  const pin={d:d.id,...(f?{f}:{}),pg,x:+x.toFixed(4),y:+y.toFixed(4)};
  MKP.new={d:d.id,pg,x:pin.x,y:pin.y};MKP.key='';pinLay();   // the spot shows while the drawing closes
  MK.tool='pen';await mkClose();if(document.querySelector('.mk')){MKP.new=null;MKP.key='';pinLay();return;}MKP.new=null;   // back on the drawing, a stray tap never starts another photo entry
  const v0=S.view,p0=S.proj;   // the screen under the form: the drawing comes back only if the person is still there
  openForm('sitephotos',null,{project:d.project,date:today(),location:'',caption:'',_keep:{pin},_cancel:()=>{if(S.view===v0&&S.proj===p0&&!document.querySelector('#layer .drawer, .mk')&&(D.documents||[]).some(x=>x.id===d.id)){toast('No photo added — back to the drawing');mkOpen(d.id,pin.f&&(d.files||[]).some(x=>x.id===pin.f)?pin.f:null,null,{page:pg});}},_back:nid=>{setTimeout(()=>{if(!document.querySelector('.mk')&&(D.documents||[]).some(x=>x.id===d.id))mkOpen(d.id,pin.f&&(d.files||[]).some(x=>x.id===pin.f)?pin.f:null,null,{page:pg,pin:'sp:'+nid});},60);}});
  const h=document.querySelector('.drawer .pane-h h2, .drawer h2');if(h)h.textContent='Site photos at the marked spot — '+(d.dkey||d.title||'drawing')+(d.rev?' '+d.rev:'')+(MK.pages>1||pg>1?' · page '+pg:'');}
/* a photo spot: its photos, what they show, when and who */
function spShow(id){const r=(D.sitephotos||[]).find(x=>x.id===id);if(!r||!r.pin||!MK.doc){toast('These photos are no longer there');return;}const b=pinBar();if(!b)return;
  if(MKP.new){pinKeepDraft();MKP.new=null;}MKP.open='sp:'+id;MKP.key='';MKP.bkey='';const ph=(r.photos||[]).filter(x=>!String(x).startsWith('pend_')),od=r.pin.d!==MK.doc.id?(D.documents||[]).find(x=>x.id===r.pin.d):null;
  const can=canEditView('sitephotos')&&CANW0;
  b.innerHTML=`<div class="mk-pinf"><div class="mk-pinh"><span class="mk-pin ph sm">${ico('camera')}</span><b class="mk-pint">${esc(r.caption||r.location||'Site photos')}</b></div>
    <div class="code">${r.date?esc(fd(r.date)):''}${r.location&&r.caption?' · '+esc(r.location):''}${r.by?' · by '+esc(pnm(r.by)):''}${od?' · taken on '+esc(od.rev?'Rev '+od.rev:'another revision'):''}${ph.length?' · '+ph.length+' photo'+(ph.length>1?'s':''):' · photos still going up'}</div>
    ${ph.length?`<div class="mk-sph" role="list">${ph.map((x,i)=>`<button type="button" class="mk-spt" role="listitem" data-spv="${esc(id)}|${i}" aria-label="Photo ${i+1} of ${ph.length} — open"><img src="/_blob/${esc(x)}" alt="" loading="lazy"></button>`).join('')}</div>`:''}
    ${r.notes?`<div class="mk-pint" style="font-size:13px">${esc(String(r.notes).slice(0,400))}</div>`:''}
    <div class="mk-pinr"><span style="flex:1"></span><span class="mk-pinbtn"><button type="button" class="btn sm ghost" data-pinx>Close</button>${can?`<button type="button" class="btn sm" data-spedit="${esc(id)}">${ico('pencil')}<span>Edit / add photos</span></button>`:''}</span></div></div>`;
  b.hidden=false;mkFit();}
/* a photo, big, over the drawing (the drawing stays open underneath) */
const SPV={id:null,i:0};
function spView(id,i){const r=(D.sitephotos||[]).find(x=>x.id===id);const ph=r?(r.photos||[]).filter(x=>!String(x).startsWith('pend_')):[];if(!ph.length)return;i=Math.max(0,Math.min(ph.length-1,i|0));SPV.id=id;SPV.i=i;
  const m=document.querySelector('.mk');if(!m)return;let v=document.getElementById('mkPhv');if(!v){v=document.createElement('div');v.id='mkPhv';v.className='mk-phv';v.setAttribute('role','dialog');v.setAttribute('aria-modal','true');m.appendChild(v);}
  v.setAttribute('aria-label','Site photo '+(i+1)+' of '+ph.length);
  v.innerHTML=`<div class="mk-phvb"><span class="code" style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.caption||r.location||'Site photo')}${r.date?' · '+esc(fd(r.date)):''} · ${i+1} / ${ph.length}</span>
    <button type="button" class="btn sm ghost" data-spfull="${esc(ph[i])}" aria-label="Open full size (closes the drawing)" title="Open full size">${ico('maximize')}</button><button type="button" class="btn sm ghost" data-spvx aria-label="Close photo">${ico('x')}</button></div>
    <div class="mk-phvi">${ph.length>1?`<button type="button" class="fv-nav fv-prev" data-spvgo="-1" aria-label="Previous photo" ${i===0?'disabled':''}>${ico('chevron-left')}</button>`:''}<img src="/_blob/${esc(ph[i])}" alt="Site photo ${i+1}">${ph.length>1?`<button type="button" class="fv-nav fv-next" data-spvgo="1" aria-label="Next photo" ${i===ph.length-1?'disabled':''}>${ico('chevron-right')}</button>`:''}</div>`;
  const x=v.querySelector('[data-spvx]');if(x)x.focus();}
function spViewClose(){const v=document.getElementById('mkPhv');const id=SPV.id,i=SPV.i;if(v)v.remove();SPV.id=null;const t=id&&document.querySelector(`[data-spv="${CSS.escape(id+'|'+i)}"]`);if(t)t.focus();}
/* while a photo is shown, the drawing's own keys (undo, delete, tools…) do nothing; arrows go to the next / previous photo; Tab stays in the photo */
window.addEventListener('keydown',e=>{const v=document.getElementById('mkPhv');if(!v)return;
  if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();spViewClose();return;}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();e.stopImmediatePropagation();spView(SPV.id,SPV.i+(e.key==='ArrowRight'?1:-1));return;}
  if(e.key==='Tab'){const f=[...v.querySelectorAll('button:not([disabled])')];if(f.length){const i=f.indexOf(document.activeElement);e.preventDefault();f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus();}e.stopImmediatePropagation();return;}
  if(!(e.target&&e.target.closest&&e.target.closest('#mkPhv')&&(e.key==='Enter'||e.key===' ')))e.stopImmediatePropagation();},true);
/* from the Site photos list: open the drawing at the spot */
async function spGo(id,fresh){const r=(D.sitephotos||[]).find(x=>x.id===id);if(!r||!r.pin){if(!fresh)toast('These photos have no spot on a plan');return;}
  const d=(D.documents||[]).find(x=>x.id===r.pin.d);if(!d){toast('The drawing of this spot is no longer in the library');return;}const pg=+r.pin.pg||1;
  if(document.querySelector('.mk')){if(MK.doc&&MK.doc.id===d.id){if(MK.page!==pg&&MK.pdf){await mkPage(pg);if(MK.page!==pg)return;}MKP.focus='sp:'+id;MKP.key='';MKP.bkey='';pinLay();return;}toast('Close the drawing that is open first');return;}
  if(document.querySelector('#layer .drawer'))closeLayer();
  const f=r.pin.f&&(d.files||[]).some(x=>x.id===r.pin.f)?r.pin.f:null;
  mkOpen(d.id,f,null,{page:pg,pin:'sp:'+id});}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-spv],[data-spvx],[data-spvgo],[data-spedit],[data-spfull]');if(!b)return;const d=b.dataset;
  if(d.spfull){const id=d.spfull;spViewClose();(async()=>{await mkClose();if(!document.querySelector('.mk'))openFile(id,true,'Site photo');})();return;}
  if(d.spv){const [id,i]=d.spv.split('|');spView(id,+i);return;}
  if(d.spvx!==undefined){spViewClose();return;}
  if(d.spvgo){spView(SPV.id,SPV.i+(+d.spvgo));return;}
  if(d.spedit){(async()=>{const id=d.spedit;await mkClose();if(document.querySelector('.mk'))return;MKP.open=null;openForm('sitephotos',id);})();}},true);
/* ---- R7: no network — the marked page is kept on this phone (bm-mkq) and saved by itself when online (mkqFlush in app.js) ---- */
async function mkOffSave(d,cv,txt,auto){if(!d||!cv)return false;const sel=MK.sel;MK.sel=-1;MK.ms=[];MK.noRef=true;mkDraw();let blob=null;
  try{blob=await new Promise(ok=>cv.toBlob(ok,'image/jpeg',.85));}finally{MK.noRef=false;MK.sel=sel;mkDraw();}
  if(!blob){toast('Could not keep the marks — try again');return false;}
  if(!MK.offSit)MK.offSit=Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  const fid=(MK.file&&MK.file.id)||'',k=['mk',CLOUD.org||'',ME.id,d.id,fid,MK.page,MK.offSit].join('|');   // one waiting copy per page per sitting: saving again in the same sitting replaces it; a later sitting (marks drawn fresh) is a new copy, like online
  let prev=null;try{prev=(await mkqAll()).find(x=>x.k===k)||null;}catch(_){}
  const it={k,org:CLOUD.org||'',uid:ME.id,d:d.id,f:fid,pg:MK.page,name:(prev&&prev.name)||mkCopyName(d,'jpg',null),blob,t:txt||(prev&&prev.t)||'',at:(prev&&prev.at)||Date.now(),upd:Date.now(),prevAt:(prev&&prev.prevAt)||(MK.autoRv&&MK.autoRv.img&&/jpe?g/i.test(MK.autoRv.img.type||MK.autoRv.img.name||'')?MK.autoRv.at:null)||null};   // a PDF copy (all pages) is never replaced by one page
  try{await mkqPut(it);}catch(e){toast('Could not keep the marks on this phone'+(/full|quota/i.test(String(e&&e.message||e))?' — the phone is full':'')+'. They are still on the screen.');return false;}
  MK.saved=JSON.stringify(MK.shapes);MK.offKept=true;MK.offKey=k;MK.offViaQ=true;mkqCount();try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();}catch(_){}
  const how=MK.pdf||MK.saveMode==='same'?' (as a marked-up picture of this page)':'';toast(auto?'No network — marks kept on this phone'+how+'. They save by themselves when you are online — open the app with network soon.':'No network — the marked-up drawing is kept on this phone'+how+' and saves by itself when you are back online.');return true;}
/* ---- R7: the library with no network — what is on this phone, and marks waiting to save ---- */
function offNote(pid){const on=navigator.onLine!==false,q=(MKQ.list||[]).filter(x=>(D.documents||[]).some(d=>d.id===x.d&&d.project===pid)).length;
  const here=(D.documents||[]).filter(d=>d.project===pid&&d.status!=='Superseded'&&(d.files||[]).some(f=>offHas(f.id))).length;
  if(Date.now()-OFFH.at>60e3)setTimeout(offHasLoad,0);const lost=(MKQ.list||[]).filter(x=>!(D.documents||[]).some(d=>d.id===x.d)).length;
  if(on&&!q&&!lost&&!DL.offOnly)return '';
  return `<div class="box off-note"><div class="srow" style="gap:10px;align-items:flex-start">${ico(on?'smartphone':'wifi-off')}<div style="flex:1;min-width:200px" role="status">
    ${on?'':`<b>No network.</b> ${here?`${here} drawing${here>1?'s':''} of this project ${here>1?'are':'is'} on this phone (marked ${ico('smartphone')}) and open without network.`:'No drawings of this project are on this phone yet — tap “Keep this project offline” next time you have network.'} Marks you save now wait on this phone.`}
    ${q?`<div${on?'':' style="margin-top:4px"'}><b>${q} marked-up drawing${q>1?'s':''} waiting to save</b> — ${on?'saving now…':'they save by themselves when you are back online.'}</div>`:''}${lost?`<div class="code" style="margin-top:4px">${lost} kept marked-up page${lost>1?'s are':' is'} for a drawing not in this list — kept on this phone.</div>`:''}</div>
    ${here||DL.offOnly?`<button type="button" class="btn sm ${DL.offOnly?'pri':''}" data-dloffonly aria-pressed="${!!DL.offOnly}">${ico('smartphone')}<span>${DL.offOnly?'Show all drawings':'Only on this phone'}</span></button>`:''}</div></div>`;}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-dloffonly]');if(!b)return;DL.offOnly=!DL.offOnly;render();});
const mkNetErr=e=>navigator.onLine===false||e instanceof TypeError||/network|failed to fetch|load failed|timed? ?out|offline|internet/i.test(String(e&&(e.message||e)||''));
/* marks kept offline earlier in this session, then saved (or all erased) online: the kept copy is out of date and goes */
{const A0=mkAuto,S0=mkSave;
  mkAuto=async function(){MK.offViaQ=false;const k=MK.offKey,r=await A0();if(r&&k&&!MK.offViaQ&&navigator.onLine!==false&&!mkDirty()){MK.offKey=null;try{await mkqDel(k);mkqCount();}catch(_){}}return r;};
  mkSave=async function(go,txt){MK.offViaQ=false;const k=MK.offKey,r=await S0(go,txt);if(k&&!MK.offViaQ&&navigator.onLine!==false&&(!document.querySelector('.mk')||!mkDirty())&&MK.offKey===k&&go==='save'){MK.offKey=null;try{await mkqDel(k);mkqCount();}catch(_){}}return r;};}
if(typeof bmWrap==='function')bmWrap([["mkOpen", "Mark-up", "Opening the drawing", "pencil"], ["mkSaveCopyPdf", "Mark-up", "Saving the marked-up PDF", "file-up", 1]]);
PK.done("drawings");
