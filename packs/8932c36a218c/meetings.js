/* bm-build:8932c36a218c */
/* BuildMitr page code: meetings */
function momText(m){const P=m.project?pname(m.project):'';const L=[`*Minutes of meeting — ${m.title||m.kind||'Meeting'}*`,`${P?P+' · ':''}${fd(m.date)}${m.time?' '+m.time:''}${m.place?' · '+m.place:''}`,`Type: ${m.kind||'—'}`];
  const att=[...(m.att||[]).map(pnm),...momLines(m.others)];if(att.length)L.push('','*Present:* '+att.join(', '));
  if(momLines(m.points).length)L.push('','*Discussed*',...momLines(m.points).map((x,i)=>`${i+1}. ${x}`));
  if(momLines(m.decisions).length)L.push('','*Decided*',...momLines(m.decisions).map(x=>'• '+x));
  if((m.acts||[]).length)L.push('','*Action items*',...m.acts.map(a=>`☐ ${a.t} — ${a.who?pnm(a.who):'—'}${a.due?' by '+fd(a.due):''}`));
  if(m.next)L.push('','*Next meeting:* '+fd(m.next));L.push('',`Recorded by ${pnm(m.by)} · ${orgName()}`);return L.join('\n');}
function vMeetings(){
  const tab=MM.tab==='notes'?'notes':MM.tab==='mine'&&mnMay()?'mine':'mom',q=(MM.q||'').trim().toLowerCase(),inP=x=>S.proj==='all'?(!x.project||projOK(x.project)):x.project===S.proj;
  const tabs=`<div class="al-sum"><button type="button" class="al-t ${tab==='mom'?'on':''}" data-mmtab="mom"><b>Minutes of meeting</b><span><i class="pill p-grey">${(n=>n+(n===1?' meeting':' meetings'))(D.meetings.filter(inP).length)}</i>${(()=>{const n=D.meetings.filter(inP).flatMap(m=>m.acts||[]).filter(a=>!['Completed','Done','Resolved'].includes(momActState(a))).length;return n?`<i class="pill p-amber">${n} open actions</i>`:'';})()}</span></button>
    <button type="button" class="al-t ${tab==='notes'?'on':''}" data-mmtab="notes"><b>Project notes</b><span><i class="pill p-grey">${(n=>n+(n===1?' note':' notes'))(D.pnotes.filter(inP).filter(x=>!x.hidden).length)}</i>${D.pnotes.filter(inP).some(n=>n.pin)?`<i class="pill p-blue">${D.pnotes.filter(inP).filter(n=>n.pin).length} pinned</i>`:''}</span></button>${mnMay()?`<button type="button" class="al-t ${tab==='mine'?'on':''}" data-mmtab="mine"><b>${ico('lock')} My notes</b><span><i class="pill p-grey">${MN.list?(n=>n+(n===1?' note':' notes'))(MN.list.filter(x=>!x.hidden).length):'Only you'}</i>${MN.rec?`<i class="pill p-red">Recording</i>`:''}</span></button>`:''}</div>`;
  if(tab==='mine')return vMyNotes(tabs);
  const canAdd=CANW0;
  if(tab==='notes'){const xs=D.pnotes.filter(inP).filter(n=>!n.hidden).filter(n=>!q||(n.t+' '+pname(n.project)+' '+pnm(n.by)).toLowerCase().includes(q)).sort((a,b)=>(b.pin?1:0)-(a.pin?1:0)||(b.at||0)-(a.at||0));
    return header(label('meetings'))+tabs+`<div class="box">${canAdd?`<form id="pnForm" class="tr-f" style="padding:12px 16px;border-bottom:1px solid var(--line)"><label>New note${S.proj==='all'?'':` for <b>${esc(pname(S.proj))}</b>`}<textarea name="t" rows="2" maxlength="2000" required placeholder="e.g. Client wants the kitchen window 6 inch wider — confirm with architect"></textarea></label>
      <div class="srow" style="padding:0;border:0;flex-wrap:wrap;gap:8px">${S.proj==='all'?`<select name="project" aria-label="Project" required><option value="">Project…</option>${D.projects.filter(p=>projOK(p.id)).map(p=>`<option value="${esc(p.id)}">${esc(pname(p.id))}</option>`).join('')}</select>`:''}<label class="pl-chk"><input type="checkbox" name="pin"> Pin to top</label>${A?`<label class="btn sm">${ico('camera')}<span>Photo</span><input type="file" name="files" accept="image/*" capture="environment" multiple hidden></label>`:''}<button class="btn pri">${ico('plus')}<span>Add note</span></button></div></form>`:''}
      <div class="al-bar"><label class="al-q">${ico('search')}<input type="search" id="mmQ" placeholder="Search notes" value="${esc(MM.q||'')}" aria-label="Search notes"></label></div>
      ${xs.length?xs.map(n=>`<div class="al-row ${n.pin?'sev-med':''}"><span class="al-ic">${ico(n.pin?'pin':'notebook-pen')}</span><div class="al-tx"><div style="white-space:pre-wrap">${esc(n.t)}</div>${trThumbs(n.files)}<div class="code">${n.project?esc(pname(n.project))+' · ':''}${esc(pnm(n.by))} · ${esc(trWhen(n.at))}</div></div>
        ${momMine(n)&&CANW0?`<button type="button" class="btn sm ghost" data-pnpin="${esc(n.id)}" title="${n.pin?'Unpin':'Pin to top'}">${n.pin?'Unpin':'Pin'}</button><button type="button" class="btn sm ghost" data-pnarch="${esc(n.id)}" title="Hide this note (kept in history)">${ico('archive')}</button>`:''}</div>`).join(''):`<div class="hero-empty">${ico('notebook-pen')}<h2>No notes yet</h2><p>Keep quick notes for a project here — client requests, site decisions, things to remember.</p></div>`}</div>`;}
  const xs=D.meetings.filter(inP).filter(m=>!q||momText(m).toLowerCase().includes(q)).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||(b.at||0)-(a.at||0));
  return header(label('meetings'),canAdd?`<button type="button" class="btn pri" data-momnew>${ico('plus')}<span>New MOM</span></button>`:'')+tabs+`<div class="box"><div class="al-bar"><label class="al-q">${ico('search')}<input type="search" id="mmQ" placeholder="Search meetings, people, decisions" value="${esc(MM.q||'')}" aria-label="Search meetings"></label></div>
    ${xs.length?xs.map(m=>{const acts=m.acts||[],open=acts.filter(a=>!['Completed','Done','Resolved'].includes(momActState(a))).length;
      return `<div class="al-row"><span class="al-ic">${ico('message-square-text')}</span><div class="al-tx"><div><b>${esc(m.title||m.kind||'Meeting')}</b></div><div class="code">${m.project?esc(pname(m.project))+' · ':''}${esc(fd(m.date))}${m.time?' '+esc(m.time):''} · ${esc(m.kind||'')} · ${(m.att||[]).length+momLines(m.others).length} present${acts.length?` · ${open} of ${acts.length} actions open`:''}</div></div><button type="button" class="btn sm" data-momopen="${esc(m.id)}">Open</button></div>`;}).join('')
      :`<div class="hero-empty">${ico('message-square-text')}<h2>No meetings recorded yet</h2><p>Write the minutes after each site or client meeting. Action items become tasks for the right person, with a due date.</p>${canAdd?`<button type="button" class="btn pri" data-momnew>${ico('plus')}<span>New MOM</span></button>`:''}</div>`}</div>`;
}
function momOpen(id){const m=D.meetings.find(x=>x.id===id);if(!m){toast('This meeting is no longer there');return;}const txt=momText(m);
  document.getElementById('layer').innerHTML=`<div class="drawer"><div class="pane"><div class="pane-h"><h2>${esc(m.title||'Meeting')}</h2><button type="button" class="btn ghost" data-close aria-label="Close">${ico('x')}</button></div><div class="pane-b" style="display:grid;gap:12px">
    <div class="code">${m.project?esc(pname(m.project))+' · ':''}${esc(fd(m.date))}${m.time?' '+esc(m.time):''}${m.place?' · '+esc(m.place):''} · ${esc(m.kind||'')}</div>
    <div><div class="md-g">Present</div><div>${[...(m.att||[]).map(u=>esc(pnm(u))),...momLines(m.others).map(esc)].join(', ')||'—'}</div></div>
    ${momLines(m.points).length?`<div><div class="md-g">Discussed</div><ol class="mom-ol">${momLines(m.points).map(x=>`<li>${esc(x)}</li>`).join('')}</ol></div>`:''}
    ${momLines(m.decisions).length?`<div><div class="md-g">Decided</div><ul class="mom-ol">${momLines(m.decisions).map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:''}
    ${(m.acts||[]).length?`<div><div class="md-g">Action items</div>${m.acts.map(a=>{const st=momActState(a);return `<div class="md-task"><div style="flex:1;min-width:0"><b>${esc(a.t)}</b><div class="code">${esc(a.who?pnm(a.who):'—')}${a.due?' · by '+esc(fd(a.due)):''}</div></div><span class="pill ${trPill(st)}">${esc(st)}</span>${momTc(a)&&a.tid&&trRec(momTc(a),a.tid)?`<button type="button" class="btn sm ghost" data-tropen="${momTc(a)}|${esc(a.tid)}">Task</button>`:''}</div>`;}).join('')}</div>`:''}
    ${m.next?`<div class="code">Next meeting: ${esc(fd(m.next))}</div>`:''}${trThumbs(m.files)}
    ${(m.audio||[]).length?`<div><div class="md-g">Recording · ${mrFmt(m.audio.reduce((s,a)=>s+(+a.dur||0),0))}</div>${m.audio.map((a,i)=>`<div class="srow" style="padding:4px 0;border:0"><span class="code">Part ${i+1} · ${mrFmt(+a.dur||0)}</span><button type="button" class="btn sm" data-mrlisten="${esc(a.id)}">${ico('play')}<span>Listen</span></button></div>`).join('')}${(m.tfiles||[]).map((t,i)=>`<button type="button" class="btn sm ghost" data-mrtxt="${esc(t.id)}">${ico('file-text')}<span>Read transcript${m.tfiles.length>1?' '+(i+1):''}</span></button>`).join('')}${m.transcript?`<details><summary>Transcript</summary><div class="mr-tr">${esc(m.transcript)}</div></details>`:''}</div>`:''}
    <div class="srow" style="padding:0;border:0;flex-wrap:wrap;gap:8px"><button type="button" class="btn pri" data-sharesum="${esc(txt)}" data-sharettl="MOM ${esc(m.title||'')}">${ico('share-2')}<span>Share (WhatsApp / PDF)</span></button>${momMine(m)&&CANW0?`<button type="button" class="btn" data-momedit="${esc(m.id)}">${ico('pencil')}<span>Edit</span></button>`:''}</div>
    <div class="code">Recorded by ${esc(pnm(m.by))} · ${esc(trWhen(m.at))}</div></div></div></div>`;}
async function momSave(f){const id=f.dataset.id,old=id?D.meetings.find(x=>x.id===id):null;const E_=f.elements,v=k=>(E_[k]&&E_[k].value||'').trim();
  const project=v('project');if(!project){toast('Choose the project');return;}if(!v('date')){toast('Choose the date');return;}
  if(MR.busy){toast('Wait until the recording is written into the form');return;}const btn=document.getElementById('momSaveBtn')||f.querySelector('.btn.pri');btn.disabled=true;
  const acts=[...f.querySelectorAll('.mom-act')].map(r=>({t:r.querySelector('[name=at]').value.trim(),who:r.querySelector('[name=aw]').value,due:r.querySelector('[name=ad]').value,tid:r.querySelector('[name=atid]').value,tc:r.querySelector('[name=atc]').value})).filter(a=>a.t);
  let up=[];if(E_.files&&E_.files.files.length){{const pk=phPick(E_.files.files);up=pk.length?await trUpload(await phEach(pk,bmShrink)):[];}if(up===null){btn.disabled=false;return;}}
  let tf=MR.tfile||null;if(!tf&&MR.files.length&&MR.transcript&&MR.formId===(id||'new')){const tu=await trUpload([new File([MR.transcript],`transcript-${v('date')||today()}.txt`,{type:'text/plain'})]);if(tu===null){btn.disabled=false;return;}tf=tu[0]||null;MR.tfile=tf;}
  const withRec=MR.files.length&&MR.formId===(id||'new');
  const rec={...(withRec?{audio:[...((old&&old.audio)||[]),...MR.files],tfiles:[...((old&&old.tfiles)||[]),...(tf?[tf]:[])]}:{}),project,kind:v('kind'),date:v('date'),time:v('time'),title:v('title'),place:v('place'),att:[...f.querySelectorAll('[name=att]:checked')].map(x=>x.value),others:v('others'),points:v('points'),decisions:v('decisions'),next:v('next'),files:[...((old&&old.files)||[]),...up]};
  const col=momTaskCol(),ttl=rec.title||rec.kind,now=Date.now();let made=0,skipped=0;
  for(const a of acts){if(a.tid||!a.who)continue;if(!col){skipped++;continue;}
    const tid='mom_'+now.toString(36)+'_'+Math.random().toString(36).slice(2,7);
    const ok=await write(()=>db.doc(col+'/'+tid).set({project,title:a.t,who:a.who,due:a.due||'',start:rec.date,status:'Not started',progress:0,notes:`From meeting: ${ttl} (${fd(rec.date)})`,by:ME.id,at:now,src:'mom'}));
    if(ok){a.tid=tid;a.tc=col;made++;if(D[col]&&!D[col].some(x=>x.id===tid))D[col].push({id:tid,project,title:a.t,who:a.who,due:a.due||'',status:'Not started',by:ME.id});}}
  rec.acts=acts.map(a=>({t:a.t,who:a.who,due:a.due,...(a.tid?{tid:a.tid,tc:a.tc}:{})}));
  let ok,nid=id;
  if(old)ok=await write(()=>db.doc('meetings/'+id).update(rec),'Minutes saved');
  else ok=await write(async()=>{const r=await db.collection('meetings').add({...rec,by:ME.id,at:now});nid=r.id;},'Minutes saved');
  btn.disabled=false;if(!ok)return;
  if(old)Object.assign(old,rec);else if(!D.meetings.some(x=>x.id===nid))D.meetings.push({id:nid,...rec,by:ME.id,at:now});
  try{audit(old?'edited':'added','meetings',nid,`MOM: ${ttl}`);}catch(_){}
  if(made)toast(`Minutes saved — ${made} task${made>1?'s':''} given out`);if(skipped)toast(`Minutes saved. ${skipped} action item${skipped>1?'s were':' was'} not made into tasks — you cannot give tasks; ask the project manager`);
  if(withRec)mrReset();
  MM.tab='mom';momOpen(nid);render();}
async function pnAdd(f){const t=f.elements.t.value.trim();const project=S.proj!=='all'?S.proj:(f.elements.project&&f.elements.project.value)||'';if(!t){toast('Write the note');return;}if(!project){toast('Choose the project');return;}
  const btn=f.querySelector('.btn.pri');btn.disabled=true;let up=[];
  if(f.elements.files&&f.elements.files.files.length){const now=new Date();{const pk=phPick(f.elements.files.files);up=pk.length?await trUpload(await phEach(pk,x=>bmStamp(x,[`Note · ${pname(project)}`,now.toLocaleString('en-IN'),pnm(ME.id)]))):[];}if(up===null){btn.disabled=false;return;}}
  const rec={project,t,pin:!!(f.elements.pin&&f.elements.pin.checked),files:up,by:ME.id,at:Date.now()};let nid='';
  const ok=await write(async()=>{const r=await db.collection('pnotes').add(rec);nid=r.id;},'Note added');btn.disabled=false;
  if(ok){if(!D.pnotes.some(x=>x.id===nid))D.pnotes.push({id:nid,...rec});render();}}
async function pnPatch(id,patch,msg){const n=D.pnotes.find(x=>x.id===id);if(!n)return;if(await write(()=>db.doc('pnotes/'+id).update(patch),msg)){Object.assign(n,patch);render();}}
async function snapSave(files){const pid=SNAP.pid;if(!pid){toast('Choose the project');return;}const to=(document.getElementById('snapTo')||{}).value||'',tag=(document.getElementById('trPhTag')||{}).value||'Progress',note=((document.getElementById('snapNote')||{}).value||'').trim();
  if(to){const [c,id]=to.split('|');closeLayer();await trPhoto(c,id,files,tag);if(note){const t=trRec(c,id);if(t)await trPatch(c,id,{log:[...(t.log||[]),{k:'note',by:ME.id,at:Date.now(),t:note}]});}return;}
  toast('Adding photo…');const loc=await bmLoc(),now=new Date();const lines=[`${tag} · ${pname(pid)}`,now.toLocaleString('en-IN',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}),`${pnm(ME.id)}${loc?` · GPS ${loc.lat}, ${loc.lng}`:''}`];
  const pk=phPick(files);if(!pk.length)return;const st=await phEach(pk,f=>bmStamp(f,lines));const up=await trUpload(st);if(!up||!up.length)return;
  const rec={project:pid,t:note||`${tag} photo`,pin:false,files:up,ph:tag,...(loc?{loc}:{}),by:ME.id,at:Date.now()};let nid='';
  const ok=await write(async()=>{const r=await db.collection('pnotes').add(rec);nid=r.id;},`Photo added to ${pname(pid)} notes`);
  if(ok){if(!D.pnotes.some(x=>x.id===nid))D.pnotes.push({id:nid,...rec});closeLayer();render();}}
function mrChip(){let c=document.getElementById('mrChip');if(!MR.rec){if(c)c.remove();return;}
  if(!c){c=document.createElement('div');c.id='mrChip';c.setAttribute('role','status');document.body.appendChild(c);}
  c.innerHTML=`<i class="mr-dot"></i><b>Recording</b> <span>${mrFmt((Date.now()-MR.t0)/1000)}</span><button type="button" class="btn sm" data-mrstop>Stop</button>`;}
function mrSegStart(){const mt=mrMime();const r=new MediaRecorder(MR.stream,{...(mt?{mimeType:mt}:{}),audioBitsPerSecond:32000});const chunks=[];
  r.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data);};
  r.onstop=()=>{if(chunks.length)MR.parts.push(new Blob(chunks,{type:r.mimeType||mt||'audio/webm'}));if(MR._after){const f=MR._after;MR._after=null;f();}};
  r.onerror=()=>{toast('Recording stopped — the microphone was interrupted');mrStop();};
  r.start(1000);MR.rec=r;MR.segT0=Date.now();}
async function mrStart(){if(MR.rec||MR.starting)return;if(!navigator.mediaDevices||!window.MediaRecorder){toast('Recording is not supported in this browser. Use Upload recording instead.');return;}
  if(!MR.consent){toast('First tick: everyone present knows this meeting is being recorded');return;}
  MR.starting=true;try{MR.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,channelCount:1}});}catch(e){MR.starting=false;toast('Microphone permission was not given — allow the microphone for BuildMitr and try again');return;}
  MR.starting=false;const fm=document.getElementById('momForm');MR.formId=fm?(fm.dataset.id||'new'):'new';mrReset();MR.t0=Date.now();
  MR.stream.getTracks().forEach(t=>t.onended=()=>{if(MR.rec){toast('The microphone stopped (a call or another app?) — recording saved up to here');mrStop();}});
  try{mrSegStart();}catch(e){try{MR.stream.getTracks().forEach(t=>t.stop());}catch(_){}MR.stream=null;toast('Could not start recording on this device');return;}
  try{MR.lock=navigator.wakeLock?await navigator.wakeLock.request('screen'):null;}catch(_){MR.lock=null;}   // keep the phone awake while recording
  MR.timer=setInterval(()=>{mrChip();const el=document.getElementById('mrTime');if(el)el.textContent=mrFmt((Date.now()-MR.t0)/1000);
    if(MR.rec&&Date.now()-MR.segT0>=300000){const old=MR.rec;MR._after=null;try{old.stop();mrSegStart();}catch(e){mrStop();}}   // a new part every 5 minutes
    if(Date.now()-MR.t0>3*3600e3)mrStop();},1000);
  mrChip();mrPanelRefresh();toast('Recording — you can leave this screen; tap Stop at the bottom when the meeting ends');}
function mrStop(){if(!MR.rec||MR.stopping)return;MR.stopping=true;clearInterval(MR.timer);const r=MR.rec;
  MR._after=()=>{MR.stopping=false;try{MR.stream.getTracks().forEach(t=>t.stop());}catch(_){}MR.stream=null;try{MR.lock&&MR.lock.release();}catch(_){}MR.lock=null;MR.rec=null;mrChip();
    MR.msg=`Recorded ${mrFmt((Date.now()-MR.t0)/1000)} in ${MR.parts.length} part${MR.parts.length>1?'s':''}.`;
    if(document.getElementById('momForm'))mrPanelRefresh();else momForm(MR.formId&&MR.formId!=='new'?MR.formId:'');};
  if(r.state==='inactive'){const f=MR._after;MR._after=null;f();}else{try{r.stop();}catch(_){const f=MR._after;MR._after=null;f();}}}
function mrPanelRefresh(){const b=document.getElementById('mrPanel');if(b)b.innerHTML=mrPanel();}
async function mrGo(){if(MR.busy||!MR.parts.length)return;const f=document.getElementById('momForm');if(!f){toast('Open New MOM first');return;}
  if(MR.draft)return;MR.busy=true;MR.formId=f.dataset.id||'new';const set=t=>{MR.msg=t;mrPanelRefresh();};
  try{const wavs=[];for(let i=0;i<MR.parts.length;i++){set(`Preparing recording part ${i+1} of ${MR.parts.length}…`);wavs.push(...await mrToWavs(MR.parts[i]));}
    if(!wavs.length)throw new Error('The recording is empty.');
    const total=wavs.reduce((s,w)=>s+w.dur,0),texts=MR.tparts;
    for(let i=MR.tparts.length;i<wavs.length;i++){set(`Listening to part ${i+1} of ${wavs.length} (${mrFmt(total)} in all)… this takes about half a minute per part`);
      let fo=MR.files[i];if(!fo){const file=new File([wavs[i].blob],`meeting-${today()}-part${i+1}.wav`,{type:'audio/wav'});const up=await trUpload([file]);if(!up||!up.length)throw new Error('Upload failed — check the internet and try again.');fo={...up[0],dur:Math.round(wavs[i].dur)};MR.files[i]=fo;}
      const up=[fo];
      let j;for(let k=0;k<3;k++){try{j=await gasApi('momAudio',{id:up[0].id,part:i+1,of:wavs.length});break;}catch(e){if(e.code!=='ai_busy'&&e.code!=='net'||k===2)throw e;set(`Busy — trying part ${i+1} again in 20 s…`);await new Promise(r=>setTimeout(r,20000));}}
      texts.push(`— Part ${i+1} —\n`+String(j.text||''));MR.transcript=texts.join('\n\n');}
    set('Writing the minutes…');const pid=(f.elements.project&&f.elements.project.value)||'';
    const d=await gasApi('momDraft',{transcript:MR.transcript,people:momPeople(pid,[ME.id]).map(p=>p.name)});MR.draft=d;mrFill(f,d);if(d.cut)toast('The meeting was very long — the minutes cover the first part only; add the rest by hand');
    MR.msg='Draft written from the recording — check every line, correct anything wrong, then Save. The recording and transcript are saved with the minutes.';}
  catch(e){MR.msg='Could not finish: '+(e.message||e)+' Your recording is kept — tap “Write MOM from recording” to try again.';toast(e.message||'Could not finish');}
  finally{MR.busy=false;mrPanelRefresh();}}
function mrFill(f,d){const E_=f.elements,add=(k,arr)=>{if(!E_[k]||!arr||!arr.length)return;const cur=E_[k].value.trim();E_[k].value=(cur?cur+'\n':'')+arr.join('\n');};
  if(E_.title&&!E_.title.value.trim()&&d.title)E_.title.value=d.title;if(E_.kind&&MOM_KINDS.includes(d.kind))E_.kind.value=d.kind;
  add('others',d.others);add('points',d.points);add('decisions',d.decisions);if(E_.next&&d.next&&!E_.next.value)E_.next.value=d.next;
  const pid=(E_.project&&E_.project.value)||'',ppl=momPeople(pid,[ME.id]);
  const match=n=>{n=String(n||'').trim().toLowerCase();if(!n)return '';const p=ppl.find(x=>x.name.toLowerCase()===n)||ppl.find(x=>x.name.toLowerCase().split(/\s+/)[0]===n.split(/\s+/)[0])||ppl.find(x=>x.name.toLowerCase().includes(n)||n.includes(x.name.toLowerCase()));return p?p.account:'';};
  (d.team||[]).forEach(n=>{const u=match(n);const c=u&&f.querySelector(`[name=att][value="${CSS.escape(u)}"]`);if(c)c.checked=true;});
  const box=document.getElementById('momActs');(d.actions||[]).forEach(a=>{let r=[...box.querySelectorAll('.mom-act:not(.mom-done)')].find(x=>!x.querySelector('[name=at]').value.trim());
    if(!r){const t=box.querySelector('.mom-act:not(.mom-done)');if(!t)return;r=t.cloneNode(true);r.querySelectorAll('input').forEach(i=>i.value='');box.appendChild(r);}
    r.querySelector('[name=at]').value=a.t;const u=match(a.who);const sl=r.querySelector('[name=aw]');if(u&&[...sl.options].some(o=>o.value===u))sl.value=u;if(a.due)r.querySelector('[name=ad]').value=a.due;});}
async function mrListen(id,btn){try{btn.disabled=true;btn.textContent='Loading…';const u=await bmFileUrl(id);const a=document.createElement('audio');a.controls=true;a.src=u;a.style.width='100%';btn.replaceWith(a);a.play().catch(()=>{});}catch(e){btn.disabled=false;btn.textContent='Could not load — try again';}}
async function mrText(id,btn){try{btn.disabled=true;const u=await bmFileUrl(id);const t=await (await fetch(u)).text();const d=document.createElement('div');d.className='mr-tr';d.textContent=t;btn.replaceWith(d);}catch(e){btn.disabled=false;toast('Could not open the transcript');}}
/* ================= My notes — private notes for admins, with a voice recorder, transcript and minutes =================
   Only the person who wrote a note sees it (the server keeps them apart: myNotes list / save).
   Record a meeting or a thought → "Write it out" (transcript in the language spoken) or "Make minutes" (in the language chosen).
   The recording is kept on the phone while it runs (IndexedDB), so a closed app or a dead battery does not lose the meeting. */
const MN={list:null,err:'',old:false,busy:false,q:'',open:'',edit:'',work:{},rec:null};
const MN_LANG=[['te','Telugu'],['en','English'],['hi','Hindi'],['kn','Kannada'],['ta','Tamil'],['orig','Same as spoken']];
const mnLang=()=>{try{const v=localStorage.getItem('bm-mnlang');if(MN_LANG.some(x=>x[0]===v))return v;}catch(_){}return 'en';};
const mnLangName=k=>(MN_LANG.find(x=>x[0]===k)||['','English'])[1];
const mnLocal=()=>!!(S.demo||!S.cloud);   // demo / offline-only app: notes stay in this screen
const mnMay=()=>!!(typeof isAdmin==='function'&&isAdmin());
async function mnLoad(force){if(MN.busy||(MN.list&&!force))return;if(mnLocal()){MN.list=MN.list||[];MN.err='';return;}
  MN.busy=true;try{const j=await gasApi('myNotes',{op:'list'});MN.list=(j.notes||[]).map(mnNorm);MN.err='';MN.old=false;}
  catch(e){MN.old=/Unknown request|unknown action/i.test(String(e&&e.message||''));MN.err=MN.old?'My notes need the server update — ask for it to be deployed. Nothing is lost; recordings can still be made and downloaded.':String((e&&e.message)||e);if(!MN.list)MN.list=[];}
  finally{MN.busy=false;if(S.view==='meetings'&&MM.tab==='mine')render();}}
const mnNorm=n=>({id:String(n.id||''),t:String(n.t||''),body:String(n.body||''),project:n.project||'',pin:!!n.pin,audio:n.audio||null,transcript:String(n.transcript||''),mom:n.mom||null,hidden:!!n.hidden,at:+n.at||0,upd:+n.upd||+n.at||0});
async function mnPut(n){   // save one note (new or changed) → id
  const clean={id:n.id||'',t:String(n.t||'').slice(0,200),body:String(n.body||'').slice(0,20000),project:n.project||'',pin:!!n.pin,audio:n.audio||null,transcript:String(n.transcript||'').slice(0,200000),mom:n.mom||null,hidden:!!n.hidden};
  if(mnLocal()){const id=clean.id||'mn'+Date.now().toString(36);const x=mnNorm({...clean,id,at:n.at||Date.now(),upd:Date.now()});const i=MN.list.findIndex(y=>y.id===id);if(i>=0)MN.list[i]=x;else MN.list.unshift(x);return id;}
  const j=await gasApi('myNotes',{op:'save',note:clean});const x=mnNorm({...clean,id:j.id,at:j.at||n.at||Date.now(),upd:j.upd||Date.now()});const i=MN.list.findIndex(y=>y.id===x.id);if(i>=0)MN.list[i]=x;else MN.list.unshift(x);return x.id;}
function mnText(n){const m=n.mom&&n.mom.d;return [n.t,n.body,n.transcript,m?[m.title,(m.points||[]).join(' '),(m.decisions||[]).join(' '),(m.actions||[]).map(a=>a.t+' '+(a.who||'')).join(' ')].join(' '):'',n.project?pname(n.project):''].join(' ').toLowerCase();}
/* minutes as plain text — for copy, WhatsApp, and the note itself */
function mnMomTxt(n){const m=n.mom&&n.mom.d;if(!m)return '';const L=[],sec=(h,a)=>{if(a&&a.length){L.push('',h);a.forEach(x=>L.push('• '+x));}};
  L.push((m.title||n.t||'Minutes of meeting')+(n.at?' — '+new Date(n.at).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}):''));
  sec(n.mom.h&&n.mom.h.team||'Present',[...(m.team||[]),...(m.others||[])]);sec(n.mom.h&&n.mom.h.points||'Points discussed',m.points);sec(n.mom.h&&n.mom.h.decisions||'Decisions',m.decisions);
  if(m.actions&&m.actions.length){L.push('',n.mom.h&&n.mom.h.actions||'Action items');m.actions.forEach((a,i)=>L.push(`${i+1}. ${a.t}${a.who?' — '+a.who:''}${a.due?' (by '+a.due+')':''}`));}
  if(m.next)L.push('',(n.mom.h&&n.mom.h.next||'Next meeting')+': '+m.next);return L.join('\n').trim();}
function vMyNotes(tabs){if(!mnMay())return header(label('meetings'))+tabs+`<div class="box"><div class="hero-empty">${ico('lock')}<h2>For admins</h2><p>My notes are for the owner and admins.</p></div></div>`;
  if(MN.list===null){mnLoad();return header(label('meetings'))+tabs+`<div class="box"><p class="code" style="padding:16px">Loading your notes…</p></div>`;}
  const q=(MN.q||'').trim().toLowerCase(),xs=MN.list.filter(n=>!n.hidden&&(!q||mnText(n).includes(q))).sort((a,b)=>(b.pin?1:0)-(a.pin?1:0)||(b.upd||b.at)-(a.upd||a.at));
  mnLostCheck();const R=MN.rec,rec=R&&R.state!=='done';
  return header(label('meetings'))+tabs+`${MN.err?`<div class="mn-ban" role="status">${ico('alert-triangle')}<span>${esc(MN.err)}</span></div>`:''}
   <div class="box mn">
    <div class="mn-new">${rec?mnRecPanel():`<form id="mnForm" class="tr-f"><input name="t" maxlength="200" placeholder="Title (optional) — e.g. Meeting with Mr. Rao at site" aria-label="Title">
      <textarea name="body" rows="3" maxlength="20000" placeholder="Write anything — only you can see your notes" aria-label="Note"></textarea>
      <div class="srow" style="padding:0;border:0;flex-wrap:wrap;gap:8px"><select name="project" aria-label="Project (optional)"><option value="">No project</option>${D.projects.filter(p=>projOK(p.id)).map(p=>`<option value="${esc(p.id)}" ${S.proj===p.id?'selected':''}>${esc(pname(p.id))}</option>`).join('')}</select>
       <label class="pl-chk"><input type="checkbox" name="pin"> Pin to top</label><span style="flex:1"></span>
       <button type="button" class="btn" data-mnrec>${ico('mic')}<span>Record</span></button><button class="btn pri">${ico('plus')}<span>Save note</span></button></div></form>`}
     ${MN.lost&&!rec?`<div class="mn-ban mn-lost">${ico('alert-triangle')}<span>A recording from ${esc(trWhen(MN.lost.at))} (${mrFmt(MN.lost.dur||0)}) was not saved — the app closed while it ran.</span><button type="button" class="btn sm pri" data-mnlost="keep">Keep it</button><button type="button" class="btn sm ghost" data-mnlost="drop">Throw away</button></div>`:''}</div>
    <div class="al-bar"><label class="al-q">${ico('search')}<input type="search" id="mnQ" placeholder="Search my notes, transcripts and minutes" value="${esc(MN.q||'')}" aria-label="Search my notes"></label>
     <label class="mn-lg">${ico('languages')}<select id="mnLang" aria-label="Language for minutes">${MN_LANG.map(([k,v])=>`<option value="${k}" ${mnLang()===k?'selected':''}>${k==='orig'?v:'Minutes in '+v}</option>`).join('')}</select></label></div>
    ${xs.length?xs.map(mnCard).join(''):`<div class="hero-empty">${ico('notebook-pen')}<h2>${q?'No note matches':'No notes yet'}</h2><p>${q?'Try other words.':'Write anything, or tap Record for a meeting or discussion — then let the app write it out or make the minutes in Telugu, English or Hindi.'}</p></div>`}
   </div>`;}
function mnCard(n){const w=MN.work[n.id]||'',open=MN.open===n.id,ed=MN.edit===n.id,m=n.mom&&n.mom.d;
  const head=`<div class="mn-h"><span class="al-ic">${ico(n.audio?'mic':n.pin?'pin':'notebook-pen')}</span><button type="button" class="mn-tt" data-mnopen="${esc(n.id)}" aria-expanded="${open}"><b>${esc(n.t||(n.body||n.transcript||'Voice note').split('\n')[0].slice(0,80))}</b><small class="code">${n.project?esc(pname(n.project))+' · ':''}${esc(trWhen(n.at))}${n.audio&&n.audio.dur?' · '+mrFmt(n.audio.dur):''}${m?' · minutes in '+esc(mnLangName(n.mom.lang)):''}${n.pin?' · pinned':''}</small></button>
    <button type="button" class="btn sm ghost" data-mnpin="${esc(n.id)}" aria-label="${n.pin?'Unpin':'Pin to top'}" title="${n.pin?'Unpin':'Pin to top'}">${ico('pin')}</button></div>`;
  if(!open)return `<div class="al-row mn-row ${n.pin?'sev-med':''}">${head}</div>`;
  const body=ed?`<form class="tr-f mn-ed" data-mnedf="${esc(n.id)}"><input name="t" maxlength="200" value="${esc(n.t)}" aria-label="Title"><textarea name="body" rows="5" maxlength="20000" aria-label="Note">${esc(n.body)}</textarea>
      ${m?`<label>Minutes (edit freely)<textarea name="mom" rows="10" maxlength="20000">${esc(n.mom.txt||mnMomTxt(n))}</textarea></label>`:''}
      <div class="srow" style="padding:0;border:0;gap:8px"><button type="button" class="btn ghost" data-mnedx>Cancel</button><button class="btn pri">Save</button></div></form>`
   :`${n.body?`<div class="mn-b">${esc(n.body)}</div>`:''}
    ${n.audio?`<div class="mn-au"><button type="button" class="btn sm" data-mnplay="${esc(n.audio.id)}">${ico('play')}<span>Play recording</span></button></div>`:''}
    ${w?`<div class="mn-work" role="status"><span class="mn-spin" aria-hidden="true"></span><span>${esc(w)}</span></div>`:n.audio?`<div class="srow mn-act" style="padding:0;border:0;flex-wrap:wrap;gap:6px">
       <button type="button" class="btn sm" data-mngo="text" data-id="${esc(n.id)}">${ico('file-text')}<span>${n.transcript?'Write it out again':'Write it out'}</span></button>
       <button type="button" class="btn sm pri" data-mngo="mom" data-id="${esc(n.id)}">${ico('list-checks')}<span>${m?'Make minutes again':'Make minutes'} in ${esc(mnLangName(mnLang()))}</span></button></div>`:''}
    ${m?`<div class="mn-mom"><div class="mn-sh"><b>${ico('list-checks')} Minutes</b><span><button type="button" class="btn sm ghost" data-mncopy="mom" data-id="${esc(n.id)}">${ico('copy')}<span>Copy</span></button><a class="btn sm ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(n.mom.txt||mnMomTxt(n))}">${ico('message-circle')}<span>WhatsApp</span></a></span></div><pre class="mn-pre">${esc(n.mom.txt||mnMomTxt(n))}</pre>${n.mom.cut?`<p class="code">The recording was very long — these minutes cover the first part only.</p>`:''}</div>`:''}
    ${n.transcript?`<details class="mn-tr"><summary>Transcript</summary><div class="mn-sh"><span></span><button type="button" class="btn sm ghost" data-mncopy="tr" data-id="${esc(n.id)}">${ico('copy')}<span>Copy</span></button></div><pre class="mn-pre">${esc(n.transcript)}</pre></details>`:''}
    <div class="srow" style="padding:0;border:0;gap:6px;justify-content:flex-end"><button type="button" class="btn sm ghost" data-mned="${esc(n.id)}">${ico('pencil')}<span>Edit</span></button><button type="button" class="btn sm ghost" data-mnhide="${esc(n.id)}" title="Hide this note (kept, not deleted)">${ico('archive')}<span>Hide</span></button></div>`;
  return `<div class="al-row mn-row mn-open ${n.pin?'sev-med':''}">${head}<div class="mn-body">${body}</div></div>`;}
/* ---------- recorder ---------- */
function mnRecPanel(){const R=MN.rec,el=R.state==='paused'?R.acc:R.acc+(Date.now()-R.t1)/1000;
  return `<div class="mn-rec ${R.state}" role="group" aria-label="Recorder"><span class="mn-dot" aria-hidden="true"></span><b id="mnClock">${mrFmt(el)}</b><span class="code" id="mnRecS">${R.state==='paused'?'Paused':R.state==='saving'?'Saving the recording…':'Recording — keep this screen open'}</span><span style="flex:1"></span>
    ${R.state==='saving'?'':`${R.state==='paused'?`<button type="button" class="btn sm" data-mnrc="resume">${ico('mic')}<span>Resume</span></button>`:`<button type="button" class="btn sm" data-mnrc="pause">${ico('pause')}<span>Pause</span></button>`}
    <button type="button" class="btn sm pri" data-mnrc="stop">${ico('square')}<span>Stop &amp; save</span></button><button type="button" class="btn sm ghost" data-mnrc="cancel" aria-label="Throw this recording away">${ico('x')}</button>`}</div>`;}
const MNDB={db:null};
function mnIdb(){if(MNDB.db)return Promise.resolve(MNDB.db);return new Promise((ok,no)=>{try{const r=indexedDB.open('bm-mnrec',1);r.onupgradeneeded=()=>{r.result.createObjectStore('c',{autoIncrement:true});r.result.createObjectStore('m');};r.onsuccess=()=>{MNDB.db=r.result;ok(r.result);};r.onerror=()=>no(r.error);}catch(e){no(e);}});}
async function mnIdbPut(store,v,k){try{const db=await mnIdb();await new Promise((ok,no)=>{const t=db.transaction(store,'readwrite');k===undefined?t.objectStore(store).add(v):t.objectStore(store).put(v,k);t.oncomplete=ok;t.onerror=()=>no(t.error);});}catch(_){}}
async function mnIdbAll(){try{const db=await mnIdb();return await new Promise((ok,no)=>{const t=db.transaction(['c','m']),out={c:[],m:null};t.objectStore('c').getAll().onsuccess=e=>out.c=e.target.result||[];t.objectStore('m').get('meta').onsuccess=e=>out.m=e.target.result||null;t.oncomplete=()=>ok(out);t.onerror=()=>no(t.error);});}catch(_){return {c:[],m:null};}}
async function mnIdbClear(){try{const db=await mnIdb();await new Promise(ok=>{const t=db.transaction(['c','m'],'readwrite');t.objectStore('c').clear();t.objectStore('m').clear();t.oncomplete=ok;t.onerror=ok;});}catch(_){}}
async function mnLostCheck(){if(MN.rec||MN.lostChecked)return;MN.lostChecked=true;const x=await mnIdbAll();if(x.c.length&&x.m){MN.lost={...x.m,n:x.c.length};if(S.view==='meetings'&&MM.tab==='mine')render();}}
async function mnRecStart(){if(MN.rec)return;if(!window.MediaRecorder||!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){toast('Recording is not possible in this browser — use the app on a phone or Chrome');return;}
  if(MN.lost){toast('First keep or throw away the earlier unsaved recording');return;}
  let stream;try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});}catch(e){toast(e&&e.name==='NotAllowedError'?'Microphone permission was not given — allow the microphone for BuildMitr and try again':'Could not start the microphone');return;}
  const mt=mrMime();let mr;try{mr=new MediaRecorder(stream,{...(mt?{mimeType:mt}:{}),audioBitsPerSecond:32000});}catch(e){stream.getTracks().forEach(t=>t.stop());toast('Could not start recording on this device');return;}
  await mnIdbClear();const R=MN.rec={mr,stream,mime:mr.mimeType||mt||'audio/webm',chunks:[],state:'rec',acc:0,t1:Date.now(),at:Date.now(),lock:null,tick:0};
  mnIdbPut('m',{at:R.at,mime:R.mime,dur:0},'meta');
  mr.ondataavailable=e=>{if(e.data&&e.data.size){R.chunks.push(e.data);mnIdbPut('c',e.data);mnIdbPut('m',{at:R.at,mime:R.mime,dur:Math.round(mnRecDur())},'meta');}};
  mr.onerror=()=>{toast('The microphone stopped — recording saved up to here');mnRecStop(true);};
  stream.getAudioTracks().forEach(t=>t.onended=()=>{if(MN.rec===R&&R.state!=='saving'){toast('The microphone stopped (a call or another app?) — recording saved up to here');mnRecStop(true);}});
  try{mr.start(10000);}catch(e){stream.getTracks().forEach(t=>t.stop());MN.rec=null;toast('Could not start recording on this device');return;}   // a piece every 10 s, kept on the phone at once
  mnLock(true);R.tick=setInterval(mnTick,500);render();toast('Recording — your notes stay private');}
const mnRecDur=()=>{const R=MN.rec;if(!R)return 0;return R.state==='paused'||R.state==='saving'?R.acc:R.acc+(Date.now()-R.t1)/1000;};
function mnTick(){const c=document.getElementById('mnClock');if(c&&MN.rec)c.textContent=mrFmt(mnRecDur());if(MN.rec&&mnRecDur()>3*3600&&MN.rec.state==='rec'){toast('3 hours reached — the recording was saved');mnRecStop(true);}}
async function mnLock(on){const R=MN.rec;try{if(on&&R&&'wakeLock' in navigator){R.lock=await navigator.wakeLock.request('screen');}else if(!on&&R&&R.lock){R.lock.release();R.lock=null;}}catch(_){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&MN.rec&&MN.rec.state==='rec')mnLock(true);});
function mnRecPause(){const R=MN.rec;if(!R||R.state!=='rec')return;try{R.mr.pause();}catch(_){}R.acc+=(Date.now()-R.t1)/1000;R.state='paused';try{R.mr.requestData();}catch(_){}render();}
function mnRecResume(){const R=MN.rec;if(!R||R.state!=='paused')return;try{R.mr.resume();}catch(_){}R.t1=Date.now();R.state='rec';render();}
async function mnRecStop(keep){const R=MN.rec;if(!R||R.state==='saving')return;if(R.state==='rec')R.acc+=(Date.now()-R.t1)/1000;R.state='saving';clearInterval(R.tick);
  await new Promise(ok=>{if(R.mr.state==='inactive')return ok();R.mr.addEventListener('stop',()=>ok(),{once:true});try{R.mr.stop();}catch(_){ok();}setTimeout(ok,4000);});
  R.stream.getTracks().forEach(t=>t.stop());mnLock(false);
  if(!keep){MN.rec=null;await mnIdbClear();render();toast('Recording thrown away');return;}
  render();const blob=new Blob(R.chunks,{type:R.mime.split(';')[0]});await mnKeep(blob,R.at,R.acc);MN.rec=null;render();}
/* upload the recording and make a note of it; the copy on the phone is cleared only when it is safely saved */
async function mnKeep(blob,at,dur){if(!blob||blob.size<1000){await mnIdbClear();toast('The recording was empty');return false;}
  const ext=/mp4|m4a|aac/.test(blob.type)?'m4a':/ogg/.test(blob.type)?'ogg':'webm',d=new Date(at||Date.now());
  const name=`Recording ${d.toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})} ${d.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})}.${ext}`.replace(/[\\/:*?"<>|]/g,'-');
  const file=new File([blob],name,{type:blob.type||'audio/webm'});
  if(mnLocal()){const id='mn'+Date.now().toString(36);window.__mnBlob=window.__mnBlob||{};window.__mnBlob['a'+id]=blob;await mnPut({id:'',t:'',body:'',audio:{id:'a'+id,name,dur:Math.round(dur||0),mime:file.type,size:blob.size},at});await mnIdbClear();MN.open=MN.list[0]&&MN.list[0].id;toast('Recording saved (demo — not uploaded)');return true;}
  let up=null;try{up=await trUpload([file]);}catch(e){up=null;}
  if(!up||!up.length){mnDownload(blob,name);toast('Could not upload the recording — it was downloaded to this device and is also kept in the app; try again later');MN.lost={at,dur:Math.round(dur||0),mime:blob.type};return false;}
  try{const id=await mnPut({id:'',t:'',body:'',audio:{id:up[0].id,name,dur:Math.round(dur||0),mime:file.type,size:blob.size},at});await mnIdbClear();MN.lost=null;MN.open=id;toast('Recording saved to My notes');return true;}
  catch(e){toast(MN.old||/Unknown request/i.test(String(e.message||''))?'Recording uploaded, but My notes need the server update — it is also kept in the app':'Could not save the note: '+(e.message||e));MN.lost={at,dur:Math.round(dur||0),mime:blob.type};return false;}}
function mnDownload(blob,name){try{const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),8000);}catch(_){}}
async function mnLostAct(v){const L=MN.lost;if(!L)return;if(v==='drop'){if(!confirm('Throw away this unsaved recording? It cannot be brought back.'))return;await mnIdbClear();MN.lost=null;render();toast('Thrown away');return;}
  const x=await mnIdbAll();if(!x.c.length){MN.lost=null;render();toast('Nothing left to keep');return;}MN.lost=null;render();toast('Saving the recording…');
  await mnKeep(new Blob(x.c,{type:String((x.m&&x.m.mime)||'audio/webm').split(';')[0]}),L.at,L.dur);render();}
/* ---------- transcript and minutes ---------- */
async function mnBlob(n){if(mnLocal()&&window.__mnBlob&&window.__mnBlob[n.audio.id])return window.__mnBlob[n.audio.id];return await (await bmBlob(n.audio.id)).blob();}
async function mnGo(id,what){const n=(MN.list||[]).find(x=>x.id===id);if(!n||!n.audio||MN.work[id])return;const lang=mnLang();
  const set=t=>{MN.work[id]=t;if(S.view==='meetings'&&MM.tab==='mine')render();};
  try{let tr=n.transcript;
    if(!tr||what==='text'){set('Reading the recording…');const wavs=await mrToWavs(await mnBlob(n));const texts=[];
      for(let i=0;i<wavs.length;i++){set(wavs.length>1?`Writing it out — part ${i+1} of ${wavs.length}…`:'Writing it out…');
        if(mnLocal()){texts.push('(Demo) Transcript of part '+(i+1)+' would appear here, in the language spoken.');continue;}
        const up=await trUpload([new File([wavs[i].blob||wavs[i]],`note-part${i+1}.wav`,{type:'audio/wav'})]);if(!up||!up.length)throw new Error('Upload failed — check the internet and try again');
        let j;for(let k=0;k<3;k++){try{j=await gasApi('momAudio',{id:up[0].id,part:i+1,of:wavs.length,lang:'orig',mine:1});break;}catch(e){if((e.code!=='ai_busy'&&e.code!=='net')||k===2)throw e;set(`Busy — trying part ${i+1} again in 20 s…`);await new Promise(r=>setTimeout(r,20000));}}
        texts.push((wavs.length>1?`— Part ${i+1} —\n`:'')+String(j.text||''));}
      tr=texts.join('\n\n').trim();n.transcript=tr;await mnPut(n);}
    if(what==='mom'){set(`Making the minutes in ${mnLangName(lang)}…`);let d;
      if(mnLocal())d={title:'Site meeting (demo)',team:['Ravi','Suresh'],points:['Slab shuttering on Monday'],decisions:['Use M25'],actions:[{t:'Order steel',who:'Ravi',due:'2026-12-20'}],next:'',h:null};
      else d=await gasApi('momDraft',{transcript:tr,people:[],lang,mine:1});
      if(d&&d.lang&&d.lang!==lang&&lang!=='en')toast('The server wrote the minutes in English — the language choice needs the server update');
      n.mom={lang:d&&d.lang||(mnLocal()?lang:'en'),d:{title:d.title||'',team:d.team||[],others:d.others||[],points:d.points||[],decisions:d.decisions||[],actions:(d.actions||[]).map(a=>({t:String(a.t||''),who:String(a.who||''),due:String(a.due||'')})),next:d.next||''},h:d.h||null,cut:!!d.cut,txt:''};
      if(!n.t&&d.title)n.t=String(d.title).slice(0,200);await mnPut(n);}
    delete MN.work[id];MN.open=id;render();toast(what==='mom'?'Minutes ready — check and edit them':'Written out');}
  catch(e){delete MN.work[id];render();toast((MN.old||/Unknown request/i.test(String(e.message||'')))?'This needs the server update':'Could not finish: '+((e&&e.message)||e));}}
/* ---------- clicks, forms ---------- */
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-mnrec],[data-mnrc],[data-mnopen],[data-mnpin],[data-mnplay],[data-mngo],[data-mncopy],[data-mned],[data-mnedx],[data-mnhide],[data-mnlost]');if(!b)return;const d=b.dataset;
  if(b.hasAttribute('data-mnrec')){mnRecStart();return;}
  if(d.mnrc){if(d.mnrc==='pause')mnRecPause();else if(d.mnrc==='resume')mnRecResume();else if(d.mnrc==='stop')mnRecStop(true);else if(d.mnrc==='cancel'){if(confirm('Throw this recording away? It cannot be brought back.'))mnRecStop(false);}return;}
  if(d.mnlost){mnLostAct(d.mnlost);return;}
  const n=(MN.list||[]).find(x=>x.id===(d.mnopen||d.mnpin||d.id||d.mned||d.mnhide));
  if(d.mnopen){MN.open=MN.open===d.mnopen?'':d.mnopen;MN.edit='';render();return;}
  if(d.mnplay){try{b.disabled=true;const nn=(MN.list||[]).find(x=>x.audio&&x.audio.id===d.mnplay);const bl=nn?await mnBlob(nn):null;const a=document.createElement('audio');a.controls=true;a.src=URL.createObjectURL(bl);a.style.width='100%';b.replaceWith(a);a.play().catch(()=>{});}catch(_){b.disabled=false;toast('Could not load the recording — try again');}return;}
  if(!n)return;
  if(d.mnpin){n.pin=!n.pin;try{await mnPut(n);render();}catch(err){n.pin=!n.pin;toast('Could not save: '+(err.message||err));}return;}
  if(d.mngo){mnGo(n.id,d.mngo);return;}
  if(d.mncopy){const t=d.mncopy==='mom'?(n.mom.txt||mnMomTxt(n)):n.transcript;try{await navigator.clipboard.writeText(t);toast('Copied');}catch(_){toast('Could not copy — select the text and copy it');}return;}
  if(d.mned){MN.edit=n.id;render();return;}
  if(d.mnhide){if(!confirm('Hide this note? It is kept and not deleted.'))return;n.hidden=true;try{await mnPut(n);render();toast('Note hidden');}catch(err){n.hidden=false;toast('Could not save: '+(err.message||err));}return;}});
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-mnedx]')){MN.edit='';render();}});
document.addEventListener('submit',async e=>{const f=e.target;if(f.id==='mnForm'){e.preventDefault();const E_=f.elements,t=E_.t.value.trim(),body=E_.body.value.trim();if(!t&&!body){toast('Write the note');return;}
    const btn=f.querySelector('.btn.pri');btn.disabled=true;try{const id=await mnPut({t,body,project:E_.project.value,pin:E_.pin.checked});MN.open='';toast('Note saved — only you can see it');render();void id;}catch(err){btn.disabled=false;toast(MN.old||/Unknown request/i.test(String(err.message||''))?'My notes need the server update — the note was not saved':'Could not save: '+(err.message||err));}return;}
  if(f.dataset&&f.dataset.mnedf){e.preventDefault();const n=(MN.list||[]).find(x=>x.id===f.dataset.mnedf);if(!n)return;const E_=f.elements,old={t:n.t,body:n.body,mom:n.mom&&{...n.mom}};
    n.t=E_.t.value.trim();n.body=E_.body.value.trim();if(E_.mom&&n.mom)n.mom.txt=E_.mom.value.trim()===mnMomTxt({...n,mom:{...n.mom,txt:''}})?'':E_.mom.value.trim();
    const btn=f.querySelector('.btn.pri');btn.disabled=true;try{await mnPut(n);MN.edit='';render();toast('Saved');}catch(err){Object.assign(n,old);btn.disabled=false;toast('Could not save: '+(err.message||err));}}});
document.addEventListener('input',e=>{const t=e.target;if(!t)return;if(t.id==='mnQ'){MN.q=t.value;clearTimeout(MN.qt);MN.qt=setTimeout(()=>{if(S.view!=='meetings')return;const pos=t.selectionStart;render();const i=document.getElementById('mnQ');if(i){i.focus();try{i.setSelectionRange(pos,pos);}catch(_){}}},250);}});
document.addEventListener('change',e=>{const t=e.target;if(t&&t.id==='mnLang'){try{localStorage.setItem('bm-mnlang',t.value);}catch(_){}render();}});
window.addEventListener('beforeunload',e=>{if(MN.rec&&MN.rec.state!=='saving'){e.preventDefault();e.returnValue='';}});
PK.done("meetings");
