/* ================= BuildMitr — automatic drawing check =================
   When a CAD drawing (DWG, DXF or a PDF plotted from CAD) is filed in the Drawings library, this device checks it:
   1. against the older revision of the same drawing (what changed, and are the earlier mistakes corrected), and
   2. against the project's other current drawings (columns, beams, toilets, services …).
   If an error is found, a PDF report with pictures is attached and the drawing goes back to the person who uploaded it, with the normal "Sent back" flow.
   Someone who may check drawings can accept it with a reason; the accepted items are not raised again on the next revision. */
const DCA={q:[],run:null,w:null,file:{},say:'',err:{},resume:false};
const DCA_CAD=/\.(dwg|dxf|pdf)$/i,DCA_DISC=['Architecture','Structure','MEP','Interiors'],DCA_MAX=80e6;
const dcaCfg=()=>{const m=(D.org||[]).find(o=>o.id==='main')||{},c=m.dcAuto||{};return {on:c.on!==false,back:['high','med','chg','never'].includes(c.back)?c.back:'high'};};
const dcaCad=d=>((d&&d.files)||[]).filter(f=>DCA_CAD.test(f.name||''));
/* the DWG says more than its PDF, so a PDF with the same name is not read twice */
const dcaPick=d=>{const L=dcaCad(d),c=L.filter(f=>!/\.pdf$/i.test(f.name));return c.length?c:L;};
const dcaOk=d=>!!(d&&DCA_DISC.includes(d.disc)&&dcaCad(d).length);
const dcaKey=()=>'bm-dcq:'+((typeof CLOUD!=='undefined'&&CLOUD.org)||'local')+':'+(ME.id||'');
function dcaSave(){try{const L=[...(DCA.run?[DCA.run.id]:[]),...DCA.q.map(x=>x.id)];if(L.length)localStorage.setItem(dcaKey(),JSON.stringify(L.slice(0,30)));else localStorage.removeItem(dcaKey());}catch(_){}}
/* called by the library after a file is filed */
function dcaAdd(id,hand){const d=(D.documents||[]).find(x=>x.id===id);if(!dcaOk(d)||(!hand&&!dcaCfg().on)||(DCA.run&&DCA.run.id===id)||DCA.q.some(x=>x.id===id))return false;delete DCA.err[id];DCA.q.push({id,hand:!!hand,org:dcOrg()});dcaSave();dcaNext();return true;}
function dcaNext(){if(DCA.run||!DCA.q.length)return;const j=DCA.run=DCA.q.shift();DCA.say='Waiting to start';dcaDraw();
  dcaDo(j).catch(e=>{DCA.err[j.id]=(e&&e.message)||'The check did not finish.';}).finally(()=>{DCA.run=null;DCA.say='';if(DCA.w&&!DCA.q.length){DCA.w.terminate();DCA.w=null;}dcaSave();dcaDraw(1);dcaNext();});}
let dcaT=0;
function dcaDraw(full){const x=document.getElementById('dca_'+(DCA.run&&DCA.run.id));if(x&&!full){x.textContent=DCA.say;return;}clearTimeout(dcaT);dcaT=setTimeout(()=>{if(S.view==='drawlib'&&!document.querySelector('#layer .drawer,.mk')&&!DLPICK.open)render();},60);}
const dcaSay=t=>{DCA.say=t;dcaDraw();};
function dcaAsk(msg,tr){if(!DCA.w){DCA.w=new Worker('dcheck-worker.js',{type:'module'});}const w=DCA.w;return new Promise((ok,no)=>{const tm=setTimeout(()=>{end();w.terminate();DCA.w=null;no(new Error('This drawing took more than 10 minutes, so the check was stopped.'));},600000),end=()=>{clearTimeout(tm);w.onmessage=w.onerror=null;};
    w.onmessage=e=>{const q=e.data;if(q.t==='say')dcaSay(q.m);else if(q.t==='auto'){end();ok(q);}else if(q.t==='err'){end();no(new Error(q.m));}};w.onerror=()=>{end();DCA.w=null;no(new Error('The checker could not start. Refresh the app and try again.'));};w.postMessage(msg,tr||[]);});}
async function dcaGet(f){const h=DCA.file[f.id];if(h)return h;const r=await bmBlob(f.id);return new File([await r.blob()],f.name,{type:f.type||''});}
async function dcaDo(j){let d=D.documents.find(x=>x.id===j.id);if(!dcaOk(d))return;if(j.org!==dcOrg())throw new Error('The company was changed before the check started.');
  const pid=d.project,key=d.dkey||d.title,mine=D.documents.filter(x=>x.project===pid),pv=mine.filter(x=>x.id!==d.id&&x.disc===d.disc&&(x.dkey||x.title)===key&&dcaCad(x).length&&(x.at||0)<=(d.at||0)).sort((a,b)=>(b.at||0)-(a.at||0))[0]||null;
  const oth=mine.filter(x=>x.id!==d.id&&dcaOk(x)&&!(x.disc===d.disc&&(x.dkey||x.title)===key)&&!['Superseded','Sent back'].includes(x.status)).sort((a,b)=>({Structure:0,Architecture:1,MEP:2,Interiors:3}[a.disc]-({Structure:0,Architecture:1,MEP:2,Interiors:3}[b.disc]))||(b.at||0)-(a.at||0));
  const files=[],pdfs=[],bad=[],left=[],sb=mine.filter(x=>x.id!==d.id&&dcaOk(x)&&x.status==='Sent back'&&!(x.disc===d.disc&&(x.dkey||x.title)===key)).map(x=>`${x.dkey||x.title}${x.rev?' '+x.rev:''}`);let sz=0;const take=async(rec,set,f,must)=>{const lab=`${rec.dkey||rec.title}${rec.rev?' '+rec.rev:''}`;if(!must&&(sz+(f.size||0)>DCA_MAX||files.length+pdfs.length>=24)){left.push(lab);return;}
      let b;try{dcaSay('Opening '+lab);b=await dcaGet(f);}catch(e){if(set==='new')throw new Error(`${f.name} could not be opened: ${(e&&e.message)||'try again'}`);bad.push([f.name,'could not be opened']);return;}
      if(!must&&sz+b.size>DCA_MAX){left.push(lab);return;}sz+=b.size;const meta={name:f.name,set,lib:{key:rec.dkey||rec.title,disc:rec.disc,rev:rec.rev||''}};
      if(/\.pdf$/i.test(f.name)){try{(await dcPdfPages(b,()=>{},bad)).forEach(p=>pdfs.push({...p,name:f.name,...meta}));}catch(_){bad.push([f.name,'This PDF could not be read.']);}}else files.push({...meta,buf:await b.arrayBuffer()});};
  for(const f of dcaPick(d))await take(d,'new',f,1);if(pv)for(const f of dcaPick(pv))await take(pv,'old',f,1);for(const o of oth)for(const f of dcaPick(o))await take(o,'other',f,0);
  const q=await dcaAsk({t:'auto',files,pdfs,bad},files.map(f=>f.buf));
  if(j.org!==dcOrg())return;d=D.documents.find(x=>x.id===j.id);if(!d)return;
  const now=Date.now(),t=`${key}${d.rev?' '+d.rev:''}`;
  if(!q.nNew){const r={at:now,by:ME.id,res:'no',why:(q.bad.find(b=>dcaPick(d).some(f=>f.name===b[0]))||[])[1]||'No floor plan or layout was recognised in this file.'};await dcaPut(d,r);return;}
  /* earlier mistakes of this drawing: corrected, still there, or accepted */
  let base=null;const pd=pv&&pv.dck&&pv.dck.data;if(pd){try{base=JSON.parse(await (await bmBlob(pd.id)).text());}catch(_){base=null;}}
  const rep={id:'da'+now.toString(36),at:now,name:t,proj:pid,...q.chk};rep.findings.forEach(f=>{f.st='Open';});
  if(base&&Array.isArray(base.findings)){try{DCE.track(base,rep);}catch(_){}}else{rep.closed=[];rep.round=1;}
  rep.name=t;rep.findings=rep.findings.filter(f=>f.trk!=='nocheck'&&f.trk!=='manual'||f.st==='Open');
  const c=dcaCfg(),open=rep.findings.filter(f=>f.st==='Open'),sure=open.filter(f=>f.trk!=='nocheck'&&f.trk!=='manual'),n=s=>sure.filter(f=>f.sev===s).length,rev=q.rev,big=rev?rev.findings.filter(f=>f.sev==='High'):[];
  const err=c.back==='never'?0:c.back==='med'?n('High')+n('Medium'):n('High')+(c.back==='chg'?big.length:0),fail=err>0;
  dcaSay('Writing the report');const L=[...sure.slice(0,40),...(rev?rev.findings.slice(0,40):[])];sure.slice(0,40).forEach(f=>{f.svg=dcSnap(rep,f,q.pr);});if(rev)rev.findings.slice(0,40).forEach(f=>{f.svg=dcSnap(rev,f,q.rpr);});void L;
  const info={t,pid,pv,d,rep,rev,sure,wait:open.filter(f=>!sure.includes(f)),left:[...new Set(left)],sb,acc:rep.findings.filter(f=>f.st==='False alarm').length,bad:q.bad,oth:[...new Set(q.used||[])],fail,err};
  const safe=t.replace(/[^\w \-]+/g,' ').replace(/\s+/g,' ').trim(),pdf=await dcaPdf(info),slim={...rep,findings:rep.findings.map(({svg,...f})=>f),closed:(rep.closed||[]).map(({svg,...f})=>f)};
  const up=await trUpload([new File([pdf],`${safe} drawing check report.pdf`,{type:'application/pdf'}),new File([JSON.stringify(slim)],`${safe} drawing check data.json`,{type:'application/json'})]);if(!up||up.length<2)throw new Error('The report could not be uploaded.');
  const dck={at:now,by:ME.id,res:fail?'err':n('High')+n('Medium')?'warn':'ok',h:n('High'),m:n('Medium'),l:n('Low'),fixed:rep.sum?rep.sum.done:0,chg:rev?rev.findings.length:0,vs:pv?pv.rev||'the older file':'',rep:up[0],data:up[1],...(info.acc?{na:info.acc}:{})};
  if(!(await dcaPut(d,dck)))throw new Error('The result could not be saved on the drawing.');
  const live=D.documents.find(x=>x.id===d.id);
  if(fail&&live&&!['Superseded','Approved'].includes(live.status))await dcaBack(live,info,up[0]);
  else toast(fail?`${t}: ${err} error${err>1?'s':''} found. It is already ${String(live&&live.status||'').toLowerCase()}, so it was not sent back.`:`${t}: drawing check finished, ${sure.length?sure.length+' item'+(sure.length>1?'s':'')+' to look at':'no errors found'}`);}
async function dcaPut(d,dck){const ok=await write(()=>db.doc('documents/'+d.id).update({dck}),null);if(ok){const x=D.documents.find(z=>z.id===d.id);if(x)x.dck=dck;}return ok;}
/* back to the person who uploaded it, with the report: the same steps as "Send back" in the library */
async function dcaBack(d,info,file){const who=d.upby||d.by||ME.id,lim=info.sure.filter(f=>f.sev==='High'||dcaCfg().back==='med'),L=(lim.length?lim:info.sure).slice(0,8),chg=dcaCfg().back==='chg'&&info.rev?info.rev.findings.filter(f=>f.sev==='High').slice(0,6):[];
  const txt=`Automatic drawing check: ${info.err} item${info.err>1?'s':''} to correct.\n${[...L.map(f=>`${f.id}. ${f.title}${f.at?' ('+f.at+')':''}`),...chg.map(f=>`Changed: ${f.title}`)].join('\n')}\nThe attached report shows each place. Correct them and upload the drawing again, or ask a checker to accept it.`;
  const ok=await apSave(d.id,'back',0,txt,false,null,who,'',{files:[file],quiet:1});if(!ok)DCA.err[d.id]='Errors were found, but you are not allowed to send this drawing back. Please tell the checker; the report is attached.';return ok;}
/* ---- the PDF report ---- */
async function dcaImg(svg){return new Promise(ok=>{const im=new Image(),u=URL.createObjectURL(new Blob([svg.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="960" height="720" ')],{type:'image/svg+xml'}));im.onload=()=>{const c=document.createElement('canvas');c.width=960;c.height=720;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,960,720);g.drawImage(im,0,0,960,720);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',0.82));};im.onerror=()=>{URL.revokeObjectURL(u);ok('');};im.src=u;});}
async function dcaPdf(o){await loadJs('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',()=>window.jspdf);const p=new window.jspdf.jsPDF({unit:'mm',format:'a4'}),X=14,W=182;let y=18;
  const cl=s=>String(s==null?'':s).replace(/[×]/g,'x').replace(/[–—]/g,'-').replace(/²/g,'2').replace(/↔/g,'and').replace(/[’‘]/g,"'").replace(/[“”]/g,'"').replace(/½/g,' 1/2').replace(/¼/g,' 1/4').replace(/¾/g,' 3/4').replace(/·/g,'-').replace(/[^\x09\x0a\x20-\x7e\xa1-\xff]/g,'?');
  const need=h=>{if(y+h>283){p.addPage();y=16;}},tx=(s,z,b,c,x=X,w=W)=>{p.setFont('helvetica',b?'bold':'normal');p.setFontSize(z);p.setTextColor(...(c||[28,36,32]));p.splitTextToSize(cl(s),w).forEach(l=>{need(z*0.45);p.text(l,x,y);y+=z*0.45;});},gap=h=>{y+=h;};
  const n=s=>o.sure.filter(f=>f.sev===s).length;
  tx('Drawing check report',18,1);gap(2);tx(`${o.t} - ${pname(o.pid)}`,12,1);tx(`${new Date(o.rep.at).toLocaleString('en-IN',{dateStyle:'long',timeStyle:'short'})} - uploaded by ${o.d.upname||nm(o.d.upby||o.d.by)}`,9.5,0,[85,97,92]);gap(3);
  tx(o.fail?`Result: sent back, ${o.err} item${o.err>1?'s':''} to correct`:o.sure.length?'Result: not sent back, but please look at the items below':'Result: no errors found by the checks that ran',13,1,o.fail?[165,32,15]:o.sure.length?[140,84,0]:[20,83,45]);gap(1);
  tx(`${n('High')} high, ${n('Medium')} medium and ${n('Low')} low priority items.${o.rep.sum?` From the last check: ${o.rep.sum.done} corrected, ${o.rep.sum.still} still there, ${o.rep.sum.nocheck} could not be checked.`:''}`,10);
  tx(o.pv?`Older revision: ${o.pv.rev||'earlier file'}. ${o.rev?`${o.rev.findings.length} change${o.rev.findings.length===1?'':'s'} listed at the end.`:'The two files could not be laid over each other, so their differences are not listed.'}`:'There is no older revision to compare with.',10);
  tx(o.oth.length?`Checked against: ${o.oth.join(', ')}.`:'There are no other CAD drawings in this project yet, so only this drawing was checked.',10);
  if(o.acc)tx(`${o.acc} item${o.acc>1?'s were':' was'} accepted by a checker on an earlier revision, so ${o.acc>1?'they are':'it is'} not listed.`,10);if(o.sb.length)tx(`Not used, because they are sent back for correction: ${o.sb.join(', ')}.`,9.5,0,[140,84,0]);
  if(o.left.length)tx(`Not used, to keep the check quick: ${o.left.join(', ')}.`,9.5,0,[140,84,0]);if(o.bad.length)tx(`Could not be read: ${o.bad.map(b=>b[0]+' ('+b[1]+')').join('; ')}`,9.5,0,[140,84,0]);
  gap(2);tx('This is a checking aid. It can miss mistakes and raise false alarms, and it does not check strength. A qualified engineer must approve the drawing.',8.5,0,[85,97,92]);gap(4);
  const card=async(f,r)=>{const im=f.svg?await dcaImg(f.svg):'',s=r.sheets[f.view],w2=im?108:W,h=cl(f.detail+f.fix+f.title).length/ (im?52:95)*4.4+22;need(Math.max(im?56:0,Math.min(h,120)));const y0=y,pg=p.internal.getNumberOfPages();p.setDrawColor(205,214,210);p.line(X,y-3,X+W,y-3);
    tx(`${f.id}. ${f.ch||f.sev}${f.at?' - '+f.at:''}${f.trk==='still'?' - still there from the last check':f.trk==='back'?' - marked fixed, but still there':''}`,8.5,1,f.sev==='High'?[165,32,15]:f.sev==='Medium'?[140,84,0]:[43,92,158],X,w2);tx(f.title,11,1,null,X,w2);tx(f.detail,9.5,0,null,X,w2);tx((f.ch?'Then: ':'Correct it: ')+f.fix,9.5,0,null,X,w2);if(s)tx(`${s.file}${s.title!=='(no title found)'?' - '+s.title:''}`,8,0,[85,97,92],X,w2);
    if(im&&p.internal.getNumberOfPages()===pg){p.addImage(im,'JPEG',X+114,y0-1,68,51);p.rect(X+114,y0-1,68,51);y=Math.max(y,y0+53);}gap(5);};
  if(o.sure.length){tx('What to correct',14,1);gap(4);for(const f of o.sure.slice(0,40))await card(f,o.rep);if(o.sure.length>40)tx(`${o.sure.length-40} more items are not shown. Correct these first.`,10);}
  if(o.wait.length){need(16);tx('Earlier items that could not be checked this time',12,1);gap(1);o.wait.slice(0,20).forEach(f=>tx(`${f.id}. ${f.title}`,9.5));gap(4);}
  const done=(o.rep.closed||[]).filter(f=>f.doneAt===o.rep.at&&f.st==='Checked');if(done.length){need(16);tx('Corrected since the last check',12,1,[20,83,45]);gap(1);done.slice(0,40).forEach(f=>tx(`${f.id}. ${f.title}`,9.5));gap(4);}
  if(o.rev&&o.rev.findings.length){need(30);tx(`What changed since ${o.pv.rev||'the older file'}`,14,1);tx('Green is new, red was removed, grey is the same as before. A change is not always a mistake.',9,0,[85,97,92]);gap(4);for(const f of o.rev.findings.slice(0,40))await card(f,o.rev);if(o.rev.findings.length>40)tx(`${o.rev.findings.length-40} more changes are not shown.`,10);}
  const sk=o.rep.coverage.filter(c=>!c.ran);if(sk.length){need(20);tx('Checks that could not run',12,1);gap(1);sk.forEach(c=>tx(`${c.name}: ${c.why||'nothing to check'}`,8.5,0,[85,97,92]));}
  const N=p.internal.getNumberOfPages();for(let i=1;i<=N;i++){p.setPage(i);p.setFont('helvetica','normal');p.setFontSize(8);p.setTextColor(110,120,115);p.text(cl(`${o.t} - page ${i} of ${N}`),X,291);}return p.output('blob');}
/* ---- what the library shows under a drawing ---- */
function dcaChip(d){if(!d||d.status==='Superseded'||!dcaOk(d)||relHide())return '';const k=d.dck,wait=DCA.q.some(x=>x.id===d.id),can=CANW&&canEditView('documents')&&!S.viewAs;let p='',b='';const pill=(c,t)=>`<span class="pill ${c}">${t}</span>`;
  if(DCA.run&&DCA.run.id===d.id)return `<div class="srow dca" style="padding:6px 0;border:0;flex-wrap:wrap;gap:8px" role="status">${pill('p-blue','Checking')}<span class="code" id="dca_${esc(d.id)}">${esc(DCA.say)}</span><span class="code">Keep BuildMitr open until it finishes.</span></div>`;
  if(wait)p=pill('p-grey','Waiting to be checked');else if(DCA.err[d.id])p=pill('p-amber','Check not finished')+`<span class="code">${esc(DCA.err[d.id])}</span>`;
  else if(!k)p=pill('p-grey','Drawing check not run');else if(k.acc)p=pill('p-green','Accepted by a checker')+`<span class="code">${esc(nm(k.acc.by))}: ${esc(k.acc.t)}</span>`;else if(k.res==='no')p=pill('p-grey','Could not be checked')+`<span class="code">${esc(k.why||'')}</span>`;
  else p=pill(k.res==='err'?'p-red':k.res==='warn'?'p-amber':'p-green',k.res==='ok'?(k.na?`Drawing check: nothing new, ${k.na} accepted earlier`:'Drawing check: no errors found'):`Drawing check: ${k.h} high, ${k.m} medium`)+(k.fixed?`<span class="code">${k.fixed} corrected since ${esc(k.vs)}</span>`:'')+(k.chg?`<span class="code">${k.chg} change${k.chg>1?'s':''} since ${esc(k.vs)}</span>`:'');
  if(k&&k.rep)b+=`<a class="btn sm" href="/_blob/${esc(k.rep.id)}" target="_blank" rel="noopener" data-fname="${esc(k.rep.name)}">${ico('file-text')}<span>See the report</span></a>`;
  if(can&&!wait)b+=`<button type="button" class="btn sm ghost" data-dcachk="${esc(d.id)}">${ico('scan-search')}<span>${k?'Check again':'Check now'}</span></button>`;
  if(k&&k.res==='err'&&!k.acc&&!wait&&apCan(2,d.project))b+=`<button type="button" class="btn sm ghost" data-dcaacc="${esc(d.id)}">${ico('check')}<span>Accept it</span></button>`;
  return `<div class="srow dca" style="padding:6px 0;border:0;flex-wrap:wrap;gap:8px">${p}${b}</div>`;}
/* a checker accepts the drawing as it is: the items become "false alarm", so the next revision is not sent back for them */
async function dcaAccept(id){const d=D.documents.find(x=>x.id===id);if(!d||!d.dck||!apCan(2,d.project))return;const why=(prompt('Why is this drawing correct? Your name and this reason stay on the drawing.')||'').trim();if(!why)return;let data=d.dck.data;
  try{if(data){const r=JSON.parse(await (await bmBlob(data.id)).text());r.findings.forEach(f=>{if(f.st==='Open'&&f.trk!=='nocheck'&&f.trk!=='manual')f.st='False alarm';});const up=await trUpload([new File([JSON.stringify(r)],data.name,{type:'application/json'})]);if(up&&up[0])data=up[0];}}catch(_){}
  const now=Date.now(),dck={...d.dck,data,acc:{by:ME.id,at:now,t:why.slice(0,300)}},back=d.status==='Sent back',rv=[...(d.rv||[]),{k:'note',by:ME.id,at:now,t:'Accepted after the drawing check: '+why.slice(0,300)}],o={dck,rv,...(back?{status:'For checking',appr:{s1:{by:d.upby||d.by||ME.id,at:now}}}:{})};
  if(await write(()=>db.doc('documents/'+id).update(o),back?'Accepted. It is back in "For checking".':'Accepted')){Object.assign(d,o);render();}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-dcachk],[data-dcaacc]');if(!b)return;e.preventDefault();if(b.dataset.dcachk){if(!dcaAdd(b.dataset.dcachk,1))toast('It is already in the queue.');}else dcaAccept(b.dataset.dcaacc);});
/* settings, in Drawing check → Auto check (admin) */
function dcaSetV(){const c=dcaCfg(),a=isAdmin(),w=[...(DCA.run?[DCA.run]:[]),...DCA.q].length,o=(v,t,s)=>`<label class="pl-chk" style="align-items:flex-start;margin:8px 0"><input type="radio" name="dcaBack" value="${v}" ${c.back===v?'checked':''} ${a?'':'disabled'}><span><b>${t}</b><br><span class="dc-m">${s}</span></span></label>`;
  return dcBox('Check every uploaded drawing','scan-search',`<p>When someone uploads a DWG, DXF or CAD PDF in the Drawings library, it is compared with its older revision and with the project's other current drawings. If an error is found, it goes back to the person who uploaded it, with a PDF report that shows each place.</p>
   <label class="pl-chk" style="margin:10px 0"><input type="checkbox" id="dcaOn" ${c.on?'checked':''} ${a?'':'disabled'}><b>Check automatically after each upload</b></label>
   <h3>When should a drawing be sent back?</h3>${o('high','When a high priority error is found','Recommended. Smaller items are listed in the report.')}${o('med','When a high or medium priority item is found','Stricter. Expect more false alarms.')}${o('chg','Also when columns, walls or beams changed since the older revision','Every such change must then be accepted by a checker.')}${o('never','Never','The report is attached, and people decide.')}
   ${a?'':'<p class="dc-m">Only an admin can change this.</p>'}<p class="dc-m">The check runs on the phone or computer that uploaded the drawing, so BuildMitr must stay open until it finishes. If it is closed, the check starts again when that person opens BuildMitr next.${w?` Now in the queue: ${w}.`:''}</p>`);}
document.addEventListener('change',e=>{const t=e.target;if(!t||(t.id!=='dcaOn'&&t.name!=='dcaBack')||!isAdmin())return;const c={...dcaCfg()};if(t.id==='dcaOn')c.on=t.checked;else c.back=t.value;write(()=>db.doc('org/main').update({dcAuto:c}),'Saved for the whole company').then(ok=>{if(ok){const m=D.org.find(x=>x.id==='main');if(m)m.dcAuto=c;}render();});});
/* a check that was cut off (app closed) starts again */
setInterval(()=>{if(DCA.resume||typeof S==='undefined'||!S.ready||!ME.id||!(D.documents||[]).length)return;DCA.resume=true;let L=[];try{L=JSON.parse(localStorage.getItem(dcaKey())||'[]');}catch(_){}L.forEach(id=>{const d=D.documents.find(x=>x.id===id);if(d&&d.status!=='Superseded'&&!(d.dck&&d.dck.at>(d.at||0)))dcaAdd(id);});if(!DCA.q.length&&!DCA.run)dcaSave();},4000);
