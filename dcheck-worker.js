/* BuildMitr — Drawing Check worker: reads DWG/DXF and runs the check away from the screen, so the app never freezes.
   DWG reading uses LibreDWG (GPL-3.0, https://github.com/mlightcad/libredwg-web), loaded unmodified from jsDelivr only when a DWG is opened. */
import './dcheck-engine.js';
const LIB='https://cdn.jsdelivr.net/npm/@mlightcad/libredwg-web@0.10.1/';
const D=globalThis.DCE;let dwg=null,lib=null,VS=[];
const say=t=>postMessage({t:'say',m:t});
async function reader(){if(dwg)return dwg;say('Loading the DWG reader (about 8 MB, first time only)…');try{lib=await import(LIB+'dist/libredwg-web.js');dwg=await lib.LibreDwg.create(LIB+'wasm/');}catch(e){dwg=null;throw new Error('The DWG reader could not be loaded. Check the internet connection, or save the drawing as DXF and upload that.');}return dwg;}
async function open(f){
  if(/\.dxf$/i.test(f.name))return D.readDxf(new TextDecoder('utf-8').decode(f.buf));
  const h=new TextDecoder('latin1').decode(new Uint8Array(f.buf,0,Math.min(6,f.buf.byteLength)));if(!/^AC10/.test(h))throw new Error('This is not a valid DWG file.');
  const l=await reader();say('Reading '+f.name+'…');let d=null;
  try{d=l.dwg_read_data(f.buf,lib.Dwg_File_Type.DWG);if(!d)throw new Error('x');const db=l.convert(d);return db;}
  catch(e){dwg=null;throw new Error('This DWG could not be read. In AutoCAD run AUDIT and save as "AutoCAD 2018 Drawing", or save as DXF.');}
  finally{try{if(d&&dwg)l.dwg_free(d);}catch(_){}}}
onmessage=async e=>{const q=e.data;try{
  if(q.t==='read'){VS=[];const bad=[];
    for(const f of q.files){say('Reading '+f.name+'…');try{const db=await open(f);let p=D.flatten(db);const u=D.units(p,db.header&&db.header.INSUNITS);D.scalePr(p,u.s);say('Finding the sheets in '+f.name+'…');const v=D.views(p,f.name);if(!v.length)throw new Error('No plans were found in model space.');v.forEach(x=>x.un=u);VS.push(...v);}catch(x){bad.push([f.name,(x&&x.message)||'Could not be read.']);}}
    postMessage({t:'sheets',bad,sheets:VS.map((v,i)=>({i,file:v.file,title:v.title,sure:v.sure,kind:v.kind,lv:v.lv,n:v.n,un:v.un.name,s:v.un.s}))});}
  else if(q.t==='check'){say('Checking every sheet against the others…');const use=[];q.set.forEach(s=>{if(!s.use)return;const v=VS[s.i],lv=s.lv.slice();use.push({file:v.file,title:v.title,kind:s.kind,lv,b:v.b,pr:v.pr,n:v.n,un:v.un});});
    const r=D.check(use);postMessage({t:'report',r,pr:use.map(v=>v.pr),b:use.map(v=>v.b),un:use.map(v=>v.un.s)});}
}catch(x){postMessage({t:'err',m:(x&&x.message)||'Something went wrong while checking.'});}};
postMessage({t:'up'});
