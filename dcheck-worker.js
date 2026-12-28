/* BuildMitr — Drawing Check worker: reads DWG/DXF and runs the check away from the screen, so the app never freezes.
   DWG reading uses LibreDWG (GPL-3.0, https://github.com/mlightcad/libredwg-web), loaded unmodified from jsDelivr only when a DWG is opened. */
import './dcheck-engine.js';
import './dcheck-deep.js';
import './dcheck-draft.js';
import './dcheck-clash.js';
import './dcheck-room.js';
import './dcheck-mep.js';
import './dcheck-words.js';
import './dcheck-pdf.js';
import './dcheck-rev.js';
/* the reader is kept with the app (vendor/), so it loads where cdn.jsdelivr.net is slow or blocked; jsDelivr is only the second try */
const LIBS=[new URL('vendor/libredwg-web/',self.location.href).href,'https://cdn.jsdelivr.net/npm/@mlightcad/libredwg-web@0.10.1/'];
const D=globalThis.DCE;let dwg=null,lib=null,VS=[],PG=[],USE=[];
let mute=false;const say=t=>{if(!mute)postMessage({t:'say',m:t});};
const MEM=e=>/out of memory|Cannot enlarge memory|memory access out of bounds|allocation failed|Array buffer allocation|OOM/i.test(String((e&&e.message)||e||''));
async function reader(){if(dwg)return dwg;say('Loading the DWG reader (about 8 MB, first time only)…');let mem=false;
  for(const L of LIBS){try{lib=await import(L+'dist/libredwg-web.js');dwg=await lib.LibreDwg.create(L+'wasm');return dwg;}catch(e){dwg=null;if(MEM(e))mem=true;}}
  if(!mem&&self.navigator&&navigator.onLine===false)throw new Error('This device is offline and the DWG reader is not saved on it yet. Connect to the internet once and try again.');
  throw new Error(mem?'This device does not have enough free memory to open the DWG reader. Close other tabs and apps and try again, or use a computer.':'The DWG reader could not be loaded. Refresh the app (pull down, or Ctrl+Shift+R on a computer) and try again. If it still fails, save the drawing as DXF and upload that.');}
async function open(f){
  if(/\.dxf$/i.test(f.name))return D.readDxf(new TextDecoder('utf-8').decode(f.buf));
  const h=new TextDecoder('latin1').decode(new Uint8Array(f.buf,0,Math.min(6,f.buf.byteLength)));if(!/^AC10/.test(h))throw new Error('This is not a valid DWG file.');
  const l=await reader();say('Reading '+f.name+'…');let d=null;
  try{d=l.dwg_read_data(f.buf,lib.Dwg_File_Type.DWG);if(!d)throw new Error('x');const db=l.convert(d);return db;}
  catch(e){dwg=null;if(MEM(e))throw new Error(`This drawing (${Math.round(f.buf.byteLength/1048576)} MB) needs more memory than this device has free. Close other tabs and apps and try again, check it on a computer, or PURGE the drawing in AutoCAD first.`);if(f.buf.byteLength>60e6)throw new Error('This DWG could not be read. It may be too big for the memory of this device, so try it on a computer. Otherwise in AutoCAD run PURGE and AUDIT and save as "AutoCAD 2018 Drawing", or save as DXF.');throw new Error('This DWG could not be read. In AutoCAD run AUDIT and save as "AutoCAD 2018 Drawing", or save as DXF.');}
  finally{try{if(d&&dwg)l.dwg_free(d);}catch(_){}}}
/* sheets of one PDF page at scale 1:N */
function pdfViews(p,N,how){const r=D.pdfReal(p.pg,N),v=D.views(r.ps,p.name);if(!v.length&&r.ps.length>40){const b=[1/0,1/0,-1/0,-1/0];r.ps.forEach(o=>{const q=D.bb(o);b[0]=Math.min(b[0],q[0]);b[1]=Math.min(b[1],q[1]);b[2]=Math.max(b[2],q[2]);b[3]=Math.max(b[3],q[3]);});v.push({file:p.name,title:'(no title found)',sure:false,kind:D.kindOf(p.name.replace(/[_-]/g,' '))||'other',lv:D.levelsOf(p.name.replace(/[_-]/g,' ')),b,pr:r.ps,n:r.ps.length});}
  const plain=p.name.replace(/[_-]/g,' ').replace(/ELEVATIONS?|SECTIONS?/gi,'');v.forEach(x=>{if(x.kind==='other'&&!x.sure&&D.wallPts(x).length>=60&&x.pr.filter(o=>o.k==='T'&&/ROOM|TOILET|KITCHEN|BED|LIVING|BALCON/i.test(o.s)).length>=3)x.kind=D.kindOf(plain)||'arch';});p.N=N;p.how=how;v.forEach(x=>{x.un={s:N,name:'PDF',warn:false,dec:'PDF'};x.pdf=p;x.set=p.set;x.guess=!!r.guess;});return v;}
const list=()=>{const o=VS.map((v,i)=>({i,set:v.set,file:v.file,title:v.title,sure:v.sure,kind:v.kind,doc:D.isDoc(v),lv:v.lv,n:v.n,un:v.un.name,s:v.un.s,...(v.pdf?{pdf:{k:v.pdf.k,N:Math.round(v.pdf.N*10)/10,how:v.pdf.how,page:v.pdf.no,pages:v.pdf.of},guess:v.guess}:{})}));return o;};
function pair(){const O=VS.map((v,i)=>[v,i]).filter(z=>z[0].set==='old'),N=VS.map((v,i)=>[v,i]).filter(z=>z[0].set!=='old');return D.revPairs(O.map(z=>z[0]),N.map(z=>z[0])).map(p=>({i:N[p.i][1],j:O[p.j][1],q:p.q}));}
onmessage=async e=>{const q=e.data;try{
  if(q.t==='read'){VS=[];PG=[];const bad=q.bad||[];
    for(const f of q.files){say('Reading '+f.name+'…');try{const db=await open(f);f.buf=null;let p=D.flatten(db);const u=D.units(p,db.header&&db.header.INSUNITS);D.scalePr(p,u.s);say('Finding the sheets in '+f.name+'…');const v=D.views(p,f.name);if(!v.length)throw new Error('No plans were found in model space.');const ft=D.noteText(p),fi=D.fileInfo(db,p,u.s);v.forEach(x=>{x.un=u;x.set=f.set;x.ft=ft;fi(x);});VS.push(...v);}catch(x){bad.push([f.name,(x&&x.message)||'Could not be read.']);}}
    PG=(q.pdfs||[]).map((p,k)=>({...p,k,sc:D.pdfScale(p.pg.ps)}));for(const p of PG)if(p.sc&&p.sc.sure)VS.push(...pdfViews(p,p.sc.N,p.sc.dims>=p.sc.rooms?'dims':'rooms'));
    for(const p of PG)if(!(p.sc&&p.sc.sure)){say('Working out the scale of '+p.name+'…');const N=p.sc?p.sc.N:100,v=pdfViews(p,N,'ask'),f=v.length?D.pdfFit(VS.filter(x=>x.kind==='arch'||x.kind!=='other'),v.filter(x=>x.kind!=='other')):null;VS.push(...(f?pdfViews(p,N*f.f,'match'):v));}
    postMessage({t:'sheets',bad,sheets:list(),pairs:q.rev?pair():null});}
  else if(q.t==='scale'){const p=PG[q.k];say('Reading the page again at 1:'+q.N+'…');const at=VS.findIndex(v=>v.pdf===p);VS=VS.filter(v=>v.pdf!==p);VS.splice(at<0?VS.length:at,0,...pdfViews(p,q.N,'you'));postMessage({t:'sheets',bad:q.bad||[],sheets:list(),pairs:q.rev?pair():null});}
  else if(q.t==='auto'){   // the automatic check of one uploaded drawing: new file, its older revision, and the other current drawings
    const bad=q.bad||[],V=[],P=[];const name=(v,f)=>{v.forEach(x=>{x.set=f.set;x.lib=f.lib;});const L=v.filter(x=>x.kind!=='other'||!x.sure),k=D.kindOf(String(f.lib.key||'')),lv=D.levelsOf(String(f.lib.key||''));const one=v.filter(x=>x.kind!=='other').length<=1;if(one&&L.length)L.slice().sort((a,b)=>b.n-a.n).slice(0,1).forEach(x=>{if(!x.sure){if(k&&k!=='other')x.kind=k;x.title=f.lib.key;}if(!x.lv.length&&lv.length)x.lv=lv;});return v;};
    for(const f of q.files){say('Reading '+f.name+'…');try{const db=await open(f);f.buf=null;const p=D.flatten(db),u=D.units(p,db.header&&db.header.INSUNITS);D.scalePr(p,u.s);const v=D.views(p,f.name);if(!v.length)throw new Error('No plans were found in model space.');const ft=D.noteText(p),fi=D.fileInfo(db,p,u.s);v.forEach(x=>{x.un=u;x.ft=ft;fi(x);});V.push(...name(v,f));}catch(x){bad.push([f.name,(x&&x.message)||'Could not be read.']);}}
    const pg=(q.pdfs||[]).map((p,k)=>({...p,k,sc:D.pdfScale(p.pg.ps)}));for(const p of pg)if(p.sc&&p.sc.sure)V.push(...name(pdfViews(p,p.sc.N,'dims'),p));
    for(const p of pg)if(!(p.sc&&p.sc.sure)){const N=p.sc?p.sc.N:100,v=pdfViews(p,N,'ask').filter(x=>x.kind!=='other'),f=v.length?D.pdfFit(V.filter(x=>x.kind!=='other'),v):null;if(f)V.push(...name(pdfViews(p,N*f.f,'match'),p));else bad.push([p.name,'The scale of this PDF is not certain, so it was left out. Upload the DWG with it.']);}
    const NW=V.filter(v=>v.set==='new'&&v.kind!=='other'),OL=V.filter(v=>v.set==='old'&&v.kind!=='other'),OT=V.filter(v=>v.set==='other'&&v.kind!=='other'),ND=V.filter(v=>v.set==='new'&&D.isDoc(v)),OD=V.filter(v=>v.set==='other'&&D.isDoc(v));if(!NW.length&&!ND.length){postMessage({t:'auto',nNew:0,bad});return;}
    say('Comparing with the older revision…');let rev=null,rpr=null;if(OL.length&&NW.length){const cp=a=>a.map(v=>({...v})),N=cp(NW),O=cp(OL),pr=D.revPairs(O,N);if(pr.length){const {pr:x,b,un,...r}=D.revCompare(O,N,pr);rev=r;rpr=x;}}
    say('Checking with the other drawings…');const use=[...NW,...OT,...ND,...OD].map(v=>({file:v.file,title:v.title,kind:v.kind,lv:v.lv.slice(),b:v.b,pr:v.pr,n:v.n,un:v.un,ft:v.ft,nm:v.nm,ins:v.ins,guess:v.guess,isNew:v.set==='new'})),r=D.check(use,{std:q.std||null,norm:q.norm||null,cap:200});r.fp=D.revPrint(use);
    const sum={};r.unNew=use.map((v,i)=>v.isNew&&v.kind!=='other'&&use.length>1&&!r.sheets[i].ok?(v.title==='(no title found)'?v.file:v.title):'').filter(Boolean).filter(x=>!sum[x]&&(sum[x]=1));if(!OT.length)r.unNew=[];if(OT.length&&use.some((v,i)=>v.isNew&&r.sheets[i].ok)&&!OT.some((v,k)=>r.sheets[NW.length+k].ok))r.unNew=NW.map(v=>v.title==='(no title found)'?v.file:v.title);
    r.findings=r.findings.filter(f=>f.rule!=='set'&&[f.view,f.with].some(i=>i!=null&&use[i].isNew));r.coverage=r.coverage.filter(c=>c.rule!=='set');r.set=null;r.findings.forEach((f,i)=>{f.id=i+1;if([f.view,f.with].some(k=>k!=null&&use[k].guess)&&!['room','note','stair','units'].includes(f.rule)&&!D.DOC.has(f.rule)){if(f.sev==='High')f.sev='Medium';f.detail+=' This PDF has no layers, so its walls were worked out from double lines. Confirm this one by eye.';}});
    const need=new Set();r.findings.forEach(f=>[f.view,f.with].forEach(i=>i!=null&&need.add(i)));postMessage({t:'auto',nNew:NW.length+ND.length,bad,chk:r,pr:use.map((v,i)=>need.has(i)?v.pr:null),rev,rpr,used:[...new Set(OT.map(v=>v.lib.key+(v.lib.rev?' '+v.lib.rev:'')))]});}
  else if(q.t==='check'){say('Checking every sheet against the others…');const use=[];q.set.forEach(s=>{if(!s.use)return;const v=VS[s.i],lv=s.lv.slice();use.push({file:v.file,title:v.title,kind:s.kind,lv,b:v.b,pr:v.pr,n:v.n,un:v.un,ft:v.ft,nm:v.nm,ins:v.ins,guess:v.guess});});USE=use;
    const r=D.check(use,{fine:!!q.fine,std:q.std||null,norm:q.norm||null,kinds:q.kinds||null});r.fp=D.revPrint(use);r.findings.forEach(f=>{if([f.view,f.with].some(i=>i!=null&&use[i].guess)&&!['room','note','stair','units'].includes(f.rule)&&!D.DOC.has(f.rule)){if(f.sev==='High')f.sev='Medium';f.detail+=' This PDF has no layers, so its walls were worked out from double lines. Confirm this one by eye.';}});postMessage({t:'report',r,pr:use.map(v=>v.pr),b:use.map(v=>v.b),un:use.map(v=>v.un.s)});}
  else if(q.t==='clash'){if(!USE.length)throw new Error('Run the check on the drawings first.');say('Looking for clashes…');postMessage({t:'clash',a:q.a,b:q.b,gap:q.gap,...D.clash(USE,q.a,q.b,q.gap)});}
  else if(q.t==='names'){mute=true;try{const db=await open(q.file),p=D.flatten(db),n=D.names(db,p,true);if(!Object.keys(n.L).length)throw new Error('No layers were found in this drawing.');postMessage({t:'names',name:q.file.name,nm:n});}catch(x){postMessage({t:'names',err:(x&&x.message)||'This drawing could not be read.'});}finally{mute=false;}}
  else if(q.t==='rev'){say('Comparing the revisions…');const N=[],O=[],prs=[];q.pairs.forEach(p=>{const n={...VS[p.i]},o={...VS[p.j]};if(q.kind[p.i])n.kind=q.kind[p.i];N.push(n);O.push(o);prs.push({i:N.length-1,j:O.length-1});});const {pr,b,un,...r}=D.revCompare(O,N,prs);postMessage({t:'report',r,pr,b,un});}
}catch(x){postMessage({t:'err',m:(x&&x.message)||'Something went wrong while checking.'});}};
postMessage({t:'up'});
