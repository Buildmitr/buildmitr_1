const fs=require('fs');let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++;};
const app=fs.readFileSync('/home/claude/buildmitr_1/app.js','utf8');
const fn=app.slice(app.indexOf('async function bmUpBig'),app.indexOf('const BMUP={};'));
// server side from the unit test, reused
const srv=fs.readFileSync('t_server.js','utf8').split("const src=fs.readFileSync")[0].split('\n').slice(2).join('\n');
eval(srv.replace(/^const /gm,'var ').replace(/^let /gm,'var ').replace(/^class F/m,'var F=class F'));const mod=new Function(...Object.keys(env),fs.readFileSync('up_server.gs','utf8')+';return {upStart_,upChunk_};')(...Object.values(env));
let netFail=0,calls=[];const toasts=[];
const gasApi=async(a,args)=>{calls.push(a);if(a==='upChunk'&&netFail>0){netFail--;const e=new Error('Could not reach the server.');e.code='net';throw e;}
  try{return a==='upStart'?mod.upStart_({uid:'U1'},'O1',args):mod.upChunk_({uid:'U1'},'O1',args);}catch(e){const x=new Error(e.message);x.code=e.code;throw x;}};
const bmB64=async b=>Buffer.from(await b.arrayBuffer()).toString('base64');const toast=m=>toasts.push(m);const bmKeepLocal=()=>{};
const origST=setTimeout;global.setTimeout=(f)=>origST(f,1);
const BMUP={};const bmUpBig=new Function('gasApi','bmB64','toast','bmKeepLocal','BMUP','return ('+fn.trim().replace(/^async function bmUpBig/,'async function')+')')(gasApi,bmB64,toast,bmKeepLocal,BMUP);
(async()=>{
  const buf=Buffer.alloc(30*1048576+5);for(let i=0;i<buf.length;i+=1001)buf[i]=i&255;
  const file=new File([buf],'plan.pdf',{type:'application/pdf'});
  netFail=2;const r=await bmUpBig(file,'application/pdf',null);
  ok(r.id&&Buffer.from(files[r.id].map(b=>b&255)).equals(buf),'30 MB with two dropped pieces: arrives whole ('+calls.filter(c=>c==='upChunk').length+' piece calls)');
  ok(toasts.some(t=>/plan\.pdf… 100%/.test(t))&&toasts.length>=4,'progress: '+toasts.join(' | '));
  netFail=9;let err=null;try{await bmUpBig(new File([Buffer.alloc(12*1048576)],'x.pdf'),'application/pdf',null);}catch(e){err=e;}
  ok(err&&err.code==='net','line down for good: a clear network error after 5 tries');
  await resume();
})();
// resume after a break: the same file again goes on from where it stopped
async function resume(){
  const buf=Buffer.alloc(26*1048576,3);const file=new File([buf],'resume.pdf',{type:'application/pdf',lastModified:5});
  calls.length=0;netFail=0;let n=0;const real=gasApi;
  let e1=null;netFail=0;
  // let 2 pieces through, then the line drops for good
  const g2=async(a,args)=>{if(a==='upChunk'&&!args.peek&&++n>2){const e=new Error('x');e.code='net';throw e;}return real(a,args);};
  const up1=new Function('gasApi','bmB64','toast','bmKeepLocal','BMUP','return ('+fn.trim().replace(/^async function bmUpBig/,'async function')+')')(g2,bmB64,toast,bmKeepLocal,BMUP);
  try{await up1(file,'application/pdf',null);}catch(e){e1=e;}
  ok(e1&&/16 ?%|62%|is sent/.test(e1.message),'line drops: clear message with how much is sent: '+(e1&&e1.message));
  const starts0=calls.filter(c=>c==='upStart').length;
  const r=await bmUpBig(file,'application/pdf',null);
  ok(r.id&&Buffer.from(files[r.id].map(b=>b&255)).equals(buf),'second try finishes the same upload, byte-exact');
  ok(calls.filter(c=>c==='upStart').length===starts0,'second try did not start a new upload');
  console.log(fails?'FAILS '+fails:'ALL PASS');}
