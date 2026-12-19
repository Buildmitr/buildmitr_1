/* bm-build:e8ef326b885e */
/* BuildMitr page code: library */
function stdAccTxt(list){list=(list||[]).filter(x=>x!=='Admin'&&x!=='Project manager');if(!list.length)return 'Admin & project manager only';const ppl=list.filter(x=>D.team.some(t=>t.account===x));
  return 'Admin, project manager, '+[list.includes('all')?'everyone in the team':'',...list.filter(x=>x!=='all'&&!ppl.includes(x)),...ppl.map(u=>pnm(u))].filter(Boolean).join(', ');}
function vStdLib(){
  const fs=stdFolders().filter(stdCanSee),boss=isAdmin()||curRole()==='Project manager',adm=stdAdmin();
  if(STD.f&&!fs.some(f=>f.id===STD.f))STD.f='';
  const top0=fs.filter(f=>!f.parent||!fs.some(p=>p.id===f.parent)),kids=id=>fs.filter(f=>f.parent===id);
  const files=(D.stdlib||[]).filter(x=>stdCanSee(stdF(x.folder)));
  const inF=id=>{const ids=[id,...stdDesc(id).filter(k=>fs.some(f=>f.id===k))];return files.filter(x=>ids.includes(x.folder));};
  const q=STD.q.trim().toLowerCase(),cur=stdF(STD.f);
  let list=q?files.filter(x=>(x.title+' '+(x.notes||'')+' '+(x.tags||'')+' '+stdFilesOf(x).files.map(f=>f.name).join(' ')).toLowerCase().includes(q)):STD.f?files.filter(x=>x.folder===STD.f):[];
  list=list.sort((a,b)=>String(a.title).localeCompare(String(b.title)));
  const fbtn=(f,lvl)=>{const e=stdEff(f),lk=stdChain(f).some(y=>y.lock);return `<button type="button" class="std-f ${STD.f===f.id?'on':''}" data-stdf="${esc(f.id)}" style="padding-left:${12+Math.min(lvl,6)*16}px">${ico('folder')}<span>${esc(f.name)}</span>${lk?ico('lock'):''}${e.adm?'<span class="pill p-amber" title="Admin only">A</span>':''}<span class="code">${inF(f.id).length||''}</span></button>`;};
  const branch=(f,lvl,seen)=>{if(seen.has(f.id))return '';seen.add(f.id);return fbtn(f,lvl)+kids(f.id).map(k=>branch(k,lvl+1,seen)).join('');};
  const seen=new Set();let tree=top0.map(f=>branch(f,0,seen)).join('');tree+=fs.filter(f=>!seen.has(f.id)).map(f=>branch(f,0,seen)).join('');   // a folder caught in a loop still shows
  const row=x=>{const f=stdF(x.folder),mine=x.by===ME.id,canEd=boss||(mine&&stdCanUp(f)),xf=stdFilesOf(x),own=!!x.lock;
    const fl=xf.locked&&!xf.open?`<div class="std-lk">${ico('lock')}<span>Locked — enter the PIN to open</span><button type="button" class="btn sm" data-stdunlock="${esc(x.id)}">${ico('lock-open')}<span>Unlock</span></button></div>`
      :`<div class="dl-files">${xf.files.map(fl=>`<span class="dl-f"><a href="/_blob/${esc(fl.id)}" target="_blank" rel="noopener">${ico(fileIco(fl))}${esc(fl.name)}</a></span>`).join('')}</div>`;
    return `<div class="std-r"><div style="flex:1;min-width:0"><b>${esc(x.title)}</b>${x.rev?` <span class="pill p-grey">${esc(x.rev)}</span>`:''}${xf.locked?` <span class="pill ${xf.open?'p-green':'p-amber'}">${ico(xf.open?'lock-open':'lock')}${xf.open?'Open for now':own?'PIN':'Folder PIN'}</span>`:''}
      ${fl}
      <div class="code">${[q&&f?esc(stdPath(f)):'',x.by&&pnm(x.by)!=='—'?esc(pnm(x.by)):'',x.at?fdAt(x.at):''].filter(Boolean).join(' · ')}${x.notes?' · '+esc(x.notes):''}</div>${xf.old.length?`<details class="std-old"><summary class="code">${xf.old.length} older version${xf.old.length>1?'s':''}</summary>${xf.old.map(o=>`<div class="code">${esc(o.rev||'—')}${o.at?' · '+fdAt(o.at):''}: ${(o.files||[]).map(fl=>`<a href="/_blob/${esc(fl.id)}" target="_blank" rel="noopener">${esc(fl.name)}</a>`).join(', ')}</div>`).join('')}</details>`:''}</div>
      <div class="cal-act">${!xf.locked&&!stdEff(f||{}).adm&&PJ().length&&CANW0&&canEditView('documents')?`<button type="button" class="btn sm" data-stdproj="${esc(x.id)}" title="Copy into a project's Drawings library">${ico('files')}<span>To project</span></button>`:''}
      ${stdCanUp(f)&&(!xf.locked||xf.open)?`<button type="button" class="btn sm" data-stdup="${esc(x.folder)}|${esc(x.id)}">${ico('upload')}<span>New version</span></button>`:''}
      ${adm?(own?`<button type="button" class="btn sm ghost" data-stdunlockrm="${esc(x.id)}" title="Remove this file's PIN lock">${ico('lock-open')}<span>Remove lock</span></button><button type="button" class="btn sm ghost" data-stdlockf="${esc(x.id)}" title="Change the PIN">${ico('lock')}<span>Change PIN</span></button>`:`<button type="button" class="btn sm ghost" data-stdlockf="${esc(x.id)}" title="Lock this file with a PIN">${ico('lock')}<span>Lock</span></button>`):''}
      ${canEd?`<button type="button" class="btn sm ghost" data-stddel="${esc(x.id)}" aria-label="Delete">${ico('trash-2')}</button>`:''}</div></div>`;};
  const ce=cur?stdEff(cur):null,clk=cur?stdChain(cur).find(y=>y.lock):null;
  const head=header(label('stdlib'),`${boss?`<button type="button" class="btn" id="stdFolders">${ico('settings')}<span>Folders & access</span></button>`:''}${cur&&stdCanUp(cur)?`<button type="button" class="btn pri" data-stdup="${esc(cur.id)}|">${ico('upload')}<span>Upload to ${esc(cur.name)}</span></button>`:''}`);
  return head+`<div class="note">${ico('archive')}<span>Company standard files for every project. Each folder shows who can see it and who can upload.</span></div>
  <div class="std-w"><div class="box std-tree"><div class="std-s"><input type="search" id="stdQ" placeholder="Search all standard files" value="${esc(STD.q)}" aria-label="Search the Common library"></div>${tree||'<div class="empty">No folders are shared with you yet.</div>'}</div>
  <div class="box">${cur&&!q?`<div class="box-h">${ico('folder')}<h2>${esc(cur.name)}</h2><span class="code">${list.length} file${list.length===1?'':'s'}</span>${boss&&!(ce.adm&&!adm)?`<button type="button" class="btn sm" data-stdsub="${esc(cur.id)}" style="margin-left:auto">${ico('plus')}<span>Sub-folder</span></button>`:''}</div>
    ${cur.parent?`<div class="srow"><span class="code">${esc(stdPath(cur))}</span></div>`:''}
    <div class="srow"><span class="code">${ce.adm?'🔒 Admin only':`👁 Can see: ${esc(stdAccTxt(ce.view))} · ⬆ Can upload: ${esc(stdAccTxt(ce.up))}`}${cur.inh&&cur.parent?' (same as the folder it is in)':''}${clk?` · 🔑 Files open with the PIN of “${esc(clk.name)}”`:''}</span></div>
    ${kids(cur.id).length?`<div class="srow" style="flex-wrap:wrap;gap:6px">${kids(cur.id).map(k=>`<button type="button" class="btn sm" data-stdf="${esc(k.id)}">${ico('folder')}<span>${esc(k.name)}</span><span class="code">${inF(k.id).length||''}</span></button>`).join('')}</div>`:''}`:q?`<div class="box-h">${ico('search')}<h2>Search: ${esc(STD.q)}</h2><span class="code">${list.length} found</span></div>`:''}
    ${cur||q?(list.length?list.map(row).join(''):`<div class="empty">${q?'Nothing found.':'No files in this folder yet.'+(stdCanUp(cur)?' Press Upload to add the first one.':'')}</div>`):
      `<div class="empty">Pick a folder on the left${files.length?` — ${files.length} standard file${files.length>1?'s':''} in the library`:''}.</div>`}</div></div>`;}
function stdUpForm(fid,id){const f=stdF(fid),x=id?(D.stdlib||[]).find(r=>r.id===id):null;if(!f)return;
  document.getElementById('layer').innerHTML=`<div class="drawer"><form class="pane" id="stdUpForm" data-f="${esc(fid)}" data-id="${esc(id||'')}"><div class="pane-h"><h2>${x?'New version: '+esc(x.title):'Upload to '+esc(f.name)}</h2><button type="button" class="btn ghost" data-close aria-label="Close">${ico('x')}</button></div>
  <div class="pane-b" style="display:grid;gap:12px">
    <label>Title<input name="title" required maxlength="140" value="${esc(x?x.title:'')}" placeholder="e.g. Isolated footing typical detail"></label>
    <label>Folder<select name="folder">${stdFolders().filter(stdCanUp).map(o=>`<option value="${esc(o.id)}" ${o.id===(x?x.folder:fid)?'selected':''}>${esc(stdPath(o))}</option>`).join('')}</select></label>
    <label>Version / revision (optional)<input name="rev" maxlength="20" value="${esc(x&&x.rev?'':'')}" placeholder="${x&&x.rev?'was '+esc(x.rev):'e.g. R0, 2026'}"></label>
    <label>Files (DWG, PDF, Excel, Word, images…)<input type="file" name="files" multiple required></label>
    <label>Notes / tags (optional)<input name="notes" maxlength="300" value="${esc(x&&x.notes||'')}"></label>
    <p class="code">${stdEff(f).adm?'Admin only':'Will be visible to: '+esc(stdAccTxt(stdEff(f).view))}${stdChain(f).some(y=>y.lock)||(x&&x.lock)?' · 🔑 PIN locked':''}</p>
  </div><div class="pane-f"><button class="btn pri">${ico('upload')}<span>Upload</span></button><button type="button" class="btn ghost" data-close>Cancel</button></div></form></div>`;}
function stdFolderForm(){const all=stdFolders(),adm=stdAdmin(),fs=adm?all:all,ppl=schPeople(),roles=[...new Set([...STAFF_ROLES(),'Client','Sub-contractor'])].filter(r=>r!=='Admin');
  const chips=(name,list,i,off)=>`<div class="std-acc"${off?' style="opacity:.5"':''}><label class="qa-ck"><input type="checkbox" data-sa="${i}|${name}|all" ${list.includes('all')?'checked':''} ${off?'disabled':''}> Everyone in the team</label>
    ${roles.map(r=>`<label class="qa-ck"><input type="checkbox" data-sa="${i}|${name}|${esc(r)}" ${list.includes(r)?'checked':''} ${off?'disabled':''}> ${esc(r)}</label>`).join('')}
    ${ppl.map(p=>`<label class="qa-ck"><input type="checkbox" data-sa="${i}|${name}|${esc(p.account)}" ${list.includes(p.account)?'checked':''} ${off?'disabled':''}> 👤 ${esc(p.name)}</label>`).join('')}</div>`;
  const depth=f=>stdChain(f,fs).length-1,order=[];{const seen=new Set();const add=(f)=>{if(seen.has(f.id))return;seen.add(f.id);order.push(f);fs.filter(x=>x.parent===f.id).forEach(add);};fs.filter(f=>!f.parent||!fs.some(p=>p.id===f.parent)).forEach(add);fs.forEach(add);}
  document.getElementById('layer').innerHTML=`<div class="drawer"><form class="pane" id="stdFForm"><div class="pane-h"><h2>Common library — folders & access</h2><button type="button" class="btn ghost" data-close aria-label="Close">${ico('x')}</button></div>
  <div class="pane-b" style="display:grid;gap:10px"><p class="code">Add folders and folders inside folders, choose who can see and who can upload, and lock private ones with a PIN. The admin and project manager always can, except in “Admin only” folders. Clients see a folder only if you tick “Client”.</p>
  ${order.filter(f=>adm||!stdEff(f,fs).adm).map(f=>{const i=fs.indexOf(f),inh=!!(f.inh&&f.parent),e=stdEff(f,fs),bad=new Set([f.id,...stdDesc(f.id,fs)]);
    return `<details class="box std-fe" data-i="${i}" data-id="${esc(f.id)}" style="margin-left:${Math.min(depth(f),6)*14}px"><summary><b>${depth(f)?'↳ ':''}${esc(f.name)}</b>${f.lock?' 🔑':''}${e.adm?' <span class="pill p-amber">Admin only</span>':''} <span class="code">${e.adm?'':`👁 ${esc(stdAccTxt(e.view))} · ⬆ ${esc(stdAccTxt(e.up))}`}</span></summary>
    <div style="display:grid;gap:8px;padding:10px 0">
      <label>Name<input data-sn="${i}" value="${esc(f.name)}" maxlength="60"></label>
      <label>Inside folder<select data-sp="${i}"><option value="">— top level —</option>${fs.filter(o=>!bad.has(o.id)).map(o=>`<option value="${esc(o.id)}" ${f.parent===o.id?'selected':''}>${esc(stdPath(o,fs))}</option>`).join('')}</select></label>
      ${f.parent?`<label class="pl-chk"><input type="checkbox" data-sinh="${i}" ${inh?'checked':''}> Same access as the folder it is in</label>`:''}
      <b class="code">Who can see</b>${chips('view',inh?e.view:(f.view||[]),i,inh)}
      <b class="code">Who can upload</b>${chips('up',inh?e.up:(f.up||[]),i,inh)}
      ${adm?`<label class="pl-chk"><input type="checkbox" data-sadm="${i}" ${f.adm?'checked':''}> Admin only — hidden from project managers and everyone else (folders inside it too)</label>
      <div class="srow" style="padding:0;flex-wrap:wrap;gap:8px"><label class="pl-chk" style="flex:1"><input type="checkbox" data-slock="${i}" ${f.lock?'checked':''}> Lock with a PIN — files here and in its folders open only after the PIN is entered</label><button type="button" class="btn sm" data-stdpinf="${i}">${ico('lock')}<span>${STD_PIN['f:'+f.id]?'PIN ready ✓':f.lock?'Change PIN':'Set PIN'}</span></button></div>`
       :(f.adm||f.lock?`<p class="code">${f.adm?'Admin only. ':''}${f.lock?'Locked with a PIN. ':''}Only the admin can change this.</p>`:'')}
      <button type="button" class="btn sm danger" data-sfdel="${i}">${ico('trash-2')}<span>Remove folder</span></button></div></details>`;}).join('')}
  <button type="button" class="btn" id="stdFAdd">${ico('plus')}<span>Add folder</span></button></div>
  <div class="pane-f"><button class="btn pri">${ico('check')}<span>Save</span></button><button type="button" class="btn ghost" data-close>Cancel</button></div></form></div>`;}
function stdFolderForm2(open){const save=stdFolders;stdFolders=()=>STD_EDIT;try{stdFolderForm();}finally{stdFolders=save;}
  if(open!==undefined){document.querySelectorAll('.std-fe').forEach(d=>d.open=+d.dataset.i===open);}}
function stdCollect(){const F=document.getElementById('stdFForm');if(!F||!STD_EDIT)return;
  STD_EDIT=STD_EDIT.map((f,i)=>{const n=F.querySelector(`[data-sn="${i}"]`),p=F.querySelector(`[data-sp="${i}"]`),ih=F.querySelector(`[data-sinh="${i}"]`),ad=F.querySelector(`[data-sadm="${i}"]`),lk=F.querySelector(`[data-slock="${i}"]`);
    const pick=k=>[...F.querySelectorAll(`[data-sa^="${i}|${k}|"]:checked`)].map(c=>c.dataset.sa.split('|').slice(2).join('|'));
    const parent=p?p.value:f.parent,inh=!!(parent&&(ih?ih.checked:f.inh));
    return {...f,name:n?n.value.trim()||f.name:f.name,parent,inh,view:inh?(f.view||[]):pick('view'),up:inh?(f.up||[]):pick('up'),adm:ad?ad.checked:!!f.adm,lock:lk?lk.checked:!!f.lock};});}
function stdPinForm(mode,key,name,later){const open=mode==='open';
  document.getElementById('layer').innerHTML=`<div class="drawer${later?' lb-must':''}"><form class="pane" id="stdPinF" data-key="${esc(key)}" data-mode="${mode}"${later?' data-later="1"':''} autocomplete="off"><div class="pane-h"><h2>${ico('lock')} ${open?'Unlock':'Set PIN for'} “${esc(name)}”</h2><button type="button" class="btn ghost" ${later?'data-stdpinback="1"':'data-close'} aria-label="Close">${ico('x')}</button></div>
  <div class="pane-b" style="display:grid;gap:12px">${open?`<p class="code">This is private. Enter the PIN the admin gave you — it stays open for about 10 minutes.</p>`:`<p class="code">4 to 8 digits. Share it only with the people who may open ${key.startsWith('f:')?'this folder':'this file'}. Changing it later locks out the old PIN.</p>`}
    <label>PIN<input name="pin" type="password" inputmode="numeric" pattern="[0-9]*" minlength="4" maxlength="8" required autocomplete="off" autofocus></label>
    ${open?'':`<label>PIN again<input name="pin2" type="password" inputmode="numeric" pattern="[0-9]*" minlength="4" maxlength="8" required autocomplete="off"></label>`}</div>
  <div class="pane-f"><button class="btn pri">${ico(open?'lock-open':'check')}<span>${open?'Unlock':later?'Use this PIN':'Lock with this PIN'}</span></button><button type="button" class="btn ghost" ${later?'data-stdpinback="1"':'data-close'}>Cancel</button></div></form></div>`;
  setTimeout(()=>{const x=document.querySelector('#stdPinF [name=pin]');if(x)x.focus();},50);}
function stdToProj(x){const pid0=S.proj!=='all'?S.proj:'';
  document.getElementById('layer').innerHTML=`<div class="drawer"><form class="pane" id="stdPjForm" data-id="${esc(x.id)}"><div class="pane-h"><h2>Copy to a project</h2><button type="button" class="btn ghost" data-close aria-label="Close">${ico('x')}</button></div>
  <div class="pane-b" style="display:grid;gap:12px"><p class="code">“${esc(x.title)}” goes into the project's Drawings library (the same file — nothing is uploaded again).</p>
    <label>Project<select name="pid" id="stdPj">${PJ().map(p=>`<option value="${esc(p.id)}" ${p.id===pid0?'selected':''}>${esc(pname(p.id))}</option>`).join('')}</select></label>
    <label>Library folder<select name="disc" id="stdPjD"></select></label>
    <label>Drawing name<input name="key" maxlength="120" value="${esc(x.title)}"></label></div>
  <div class="pane-f"><button class="btn pri">${ico('files')}<span>Copy</span></button><button type="button" class="btn ghost" data-close>Cancel</button></div></form></div>`;stdPjDisc();}
function stdPjDisc(){const p=document.getElementById('stdPj'),d=document.getElementById('stdPjD');if(!p||!d)return;d.innerHTML=dlLib(p.value).map(t=>`<option value="${esc(t.k)}">${esc(t.l||t.k)}</option>`).join('');}
PK.done("library");
