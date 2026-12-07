// Tester 3: bmUpBig + upStart_/upChunk_ with a Buffer-based pretend Drive (supports partial keep, no Range, lost answers)
const fs=require('fs'),crypto=require('crypto');let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++;};
const H=b=>crypto.createHash('sha256').update(b).digest('hex');
const app=fs.readFileSync('/home/claude/buildmitr_1/app.js','utf8');
const cut=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b));
const cache={},files={},sess={};let nid=0;
let driveHook=null;   // (S, start, payload) => {keep:n, noRange:bool} to override
class F extends Error{constructor(m,c){super(m);this.code=c;}}
const env={fail_:(m,c)=>{throw new F(m,c);},sharedIn_:()=>[],inScope_:()=>true,folder_:org=>({getId:()=>'FOLDER_'+org}),
  thumbSave_:(p,f,t64)=>{thumbs.push(t64.length);return 'T1';},ScriptApp:{getOAuthToken:()=>'tok'},
  Utilities:{getUuid:()=>'aaaa-bbbb-'+(++nid).toString(16),base64Decode:s=>Buffer.from(s,'base64')},
  CacheService:{getScriptCache:()=>({get:k=>cache[k]||null,put:(k,v)=>{cache[k]=v;},putAll:o=>Object.assign(cache,o)})},
  DriveApp:{getFileById:id=>({getSize:()=>files[id].length,getParents:()=>({next:()=>({})})})},
  UrlFetchApp:{fetch:(u,o)=>{
    if(/uploadType=resumable/.test(u)){const s='S'+(++nid);sess[s]={size:+o.headers['X-Upload-Content-Length'],bufs:[],len:0,type:o.headers['X-Upload-Content-Type']};
      return {getResponseCode:()=>200,getHeaders:()=>({Location:'https://up/'+s}),getContentText:()=>''};}
    const S=sess[u.split('/').pop()];const mt=/bytes (\d+)-(\d+)\/(\d+)/.exec(o.headers['Content-Range']);const start=+mt[1];
    if(S.done)return {getResponseCode:()=>200,getHeaders:()=>({}),getContentText:()=>JSON.stringify({id:S.done,size:String(S.size)})};
    if(start>S.len)throw new Error('gap: Drive has '+S.len+' got start '+start);
    let pay=o.payload.slice(S.len-start);   // real Drive ignores bytes it already has
    let h=driveHook&&driveHook(S,start,o.payload);if(h&&h.noRange){S.bufs=[];S.len=0;return {getResponseCode:()=>308,getHeaders:()=>({}),getContentText:()=>''};}let keep=h&&h.keep!=null?Math.min(h.keep,pay.length):pay.length;
    S.bufs.push(pay.slice(0,keep));S.len+=keep;
    if(S.len<S.size){const hd=h&&h.noRange||S.len===0?{}:{Range:'bytes=0-'+(S.len-1)};return {getResponseCode:()=>308,getHeaders:()=>hd,getContentText:()=>''};}
    const id='D'+(++nid);files[id]=Buffer.concat(S.bufs);S.done=id;files[id].type=S.type;
    return {getResponseCode:()=>200,getHeaders:()=>({}),getContentText:()=>JSON.stringify({id,size:String(files[id].length)})};}}};
let thumbs=[];
const mod=new Function(...Object.keys(env),fs.readFileSync('up_server.gs','utf8')+';return {upStart_,upChunk_};')(...Object.values(env));
// client
let calls=[],toasts=[],loseAfter=null,oldServer=false,delay=0,upCalls=[];
const gasApi=async(a,args)=>{calls.push([a,args.start,!!args.t64]);if(delay)await new Promise(r=>setImmediate(r));
  if(oldServer&&a!=='upload'){const e=new Error('Unknown request: '+a);e.code='error';throw e;}
  if(a==='upload'){upCalls.push(args.b64.length);return {id:'SMALL'+(++nid)};}
  let r;try{r=a==='upStart'?mod.upStart_({uid:'U1'},'O1',args):mod.upChunk_({uid:'U1'},'O1',args);}catch(e){const x=new Error(e.message);x.code=e.code;throw x;}
  if(loseAfter&&loseAfter(a,args,r)){const e=new Error('The server took too long to answer.');e.code='net';throw e;}
  return r;};
const bmB64=async b=>Buffer.from(await b.arrayBuffer()).toString('base64');
const toast=m=>toasts.push(m);const bmKeepLocal=()=>{};
const origST=setTimeout;global.setTimeout=(f)=>origST(f,1);
const BM_UPMAX=200*1048576;
const bmUpBig=new Function('gasApi','bmB64','toast','bmKeepLocal',cut('async function bmUpBig','const bmB64=blob=>')+';return bmUpBig;')(gasApi,bmB64,toast,bmKeepLocal);
const gaSrc=cut('function gasAssets(org){','\n}',)+'\n}';
const gaFull=app.slice(app.indexOf('function gasAssets(org){'));const gaTxt=gaFull.slice(0,gaFull.indexOf('\n}\n')+2);
let thumbFor=null;const CLOUD={};
const gasAssets=new Function('gasApi','bmB64','toast','bmKeepLocal','bmShrink','bmThumbOf','bmUpBig','BM_UPMAX','CLOUD','return ('+gaTxt+')')(gasApi,bmB64,toast,bmKeepLocal,async f=>f,async f=>thumbFor,bmUpBig,BM_UPMAX,CLOUD);
const A=gasAssets('O1');
const mk=n=>{const b=Buffer.allocUnsafe(n);crypto.randomFillSync(b);return b;};
const fake=(size,name='f.zip',type='application/zip')=>({size,name,type,slice:()=>{throw new Error('should not read');},arrayBuffer:()=>{throw new Error('read');}});
const MB=1048576;
(async()=>{
  const reset=()=>{calls=[];toasts=[];loseAfter=null;driveHook=null;oldServer=false;upCalls=[];thumbs=[];thumbFor=null;};
  const chunks=()=>calls.filter(c=>c[0]==='upChunk').map(c=>c[1]);
  // 1. boundaries
  reset();let b=mk(9.5*MB);let r=await A.upload(new File([b],'a.pdf',{type:'application/pdf'}));
  ok(upCalls.length===1&&!calls.some(c=>c[0]==='upStart'),'9.5 MB exactly → single "upload" ('+r.id+')');
  reset();b=mk(9.5*MB+1);r=await A.upload(new File([b],'a.pdf',{type:'application/pdf'}));
  ok(!upCalls.length&&files[r.id]&&H(files[r.id])===H(b),'9.5 MB+1 → pieces, byte-exact; starts '+chunks().join(','));
  for(const [n,lbl] of [[16*MB,'16 MB (2×8)'],[24*MB,'24 MB (3×8)'],[8*MB+1,'8 MB+1 (bmUpBig direct)'],[24*MB+1,'24 MB+1 (1-byte last piece)']]){
    reset();b=mk(n);r=await bmUpBig(new File([b],'x.bin'),'application/zip',null);
    ok(H(files[r.id])===H(b)&&chunks().length===Math.ceil(n/(8*MB)),lbl+': byte-exact, '+chunks().length+' pieces');}
  reset();b=mk(200*MB);r=await A.upload(new File([b],'big.zip',{type:'application/zip'}));
  ok(H(files[r.id])===H(b)&&chunks().length===25,'200 MB exactly: byte-exact in 25 pieces; last toast '+toasts.slice(-1));b=null;
  reset();let e=null;try{await A.upload(fake(200*MB+1));}catch(x){e=x;}ok(e&&/larger than 200 MB/.test(e.message)&&!calls.length,'200 MB+1 refused before any call: '+(e&&e.message));
  e=null;try{mod.upStart_({uid:'U9'},'O1',{name:'z.zip',type:'application/zip',size:200*MB+1});}catch(x){e=x;}ok(e&&e.code==='too_big','server refuses 200 MB+1 (too_big)');
  // 2. Drive 308 without Range / short Range
  reset();b=mk(20*MB+5);let n308=0;driveHook=(S,start)=>{if(start===8*MB&&n308++===0)return {keep:0,noRange:true};};
  try{r=await bmUpBig(new File([b],'x.bin'),'application/zip',null);ok(H(files[r.id])===H(b),'308 no Range on piece 2 (Drive keeps 0): resent from 0, byte-exact; starts '+chunks().join(','));}catch(x){ok(0,'308 no Range: '+x.message+' starts '+chunks().join(','));}
  reset();b=mk(20*MB+5);n308=0;driveHook=(S,start)=>{if(start===0&&n308++===0)return {noRange:true};};
  try{r=await bmUpBig(new File([b],'x.bin'),'application/zip',null);ok(H(files[r.id])===H(b),'308 no Range on piece 1: resent from 0, byte-exact; starts '+chunks().join(','));}catch(x){ok(0,'308 no Range piece 1: '+x.message+' starts '+chunks().join(','));}
  reset();b=mk(20*MB+5);n308=0;driveHook=(S,start)=>{if(start===8*MB&&n308++===0)return {keep:2*MB+5};};
  try{r=await bmUpBig(new File([b],'x.bin'),'application/zip',null);ok(H(files[r.id])===H(b),'short Range, odd size (kept 2 MB+5): byte-exact; starts '+chunks().join(','));}catch(x){ok(0,'short Range odd: '+x.message+' starts '+chunks().join(','));}
  reset();b=mk(20*MB+5);n308=0;driveHook=(S,start)=>{if(start===8*MB&&n308++===0)return {keep:3*MB};};
  try{r=await bmUpBig(new File([b],'x.bin'),'application/zip',null);ok(H(files[r.id])===H(b),'short Range (kept 3 of 8 MB): byte-exact; starts '+chunks().join(','));}catch(x){ok(0,'short Range: '+x.message);}
  reset();b=mk(12*MB);n308=0;driveHook=(S,start)=>{if(S.len+((S.size-S.len))===S.size&&start===8*MB&&n308++===0)return {keep:1*MB};};
  try{r=await bmUpBig(new File([b],'x.bin'),'application/zip',null);ok(H(files[r.id])===H(b),'short Range on LAST piece: byte-exact; starts '+chunks().join(','));}catch(x){ok(0,'short Range last: '+x.message);}
  reset();b=mk(12*MB);driveHook=()=>({keep:0,noRange:true});
  try{await bmUpBig(new File([b],'x.bin'),'application/zip',null);ok(0,'Drive never keeps: should stop');}catch(x){ok(/not taking/.test(x.message)&&chunks().length<5,'Drive keeps nothing ever: stops with "'+x.message+'" after '+chunks().length+' pieces');}
  // 3. lost answers
  reset();b=mk(20*MB+5);let lost=0;loseAfter=(a,args,res)=>a==='upChunk'&&res.id&&lost++===0;
  r=await bmUpBig(new File([b],'x.bin'),'application/zip',null);ok(H(files[r.id])===H(b)&&Object.keys(sess).length&&chunks().length===4,'last answer lost → resent, same file id, byte-exact; starts '+chunks().join(','));
  reset();b=mk(20*MB+5);lost=0;loseAfter=(a,args)=>a==='upChunk'&&args.start===8*MB&&lost++===0;
  r=await bmUpBig(new File([b],'x.bin'),'application/zip',null);ok(H(files[r.id])===H(b),'middle answer lost → resent, byte-exact; starts '+chunks().join(','));
  // 2+3 combined: Drive kept part AND the answer was lost
  reset();b=mk(20*MB+5);n308=0;lost=0;driveHook=(S,start)=>{if(start===8*MB&&n308++===0)return {keep:3*MB};};loseAfter=(a,args)=>a==='upChunk'&&args.start===8*MB&&lost++===0;
  try{r=await bmUpBig(new File([b],'x.bin'),'application/zip',null);ok(H(files[r.id])===H(b),'short Range + answer lost: byte-exact');}catch(x){ok(0,'short Range + answer lost: FAILS with "'+x.message+'" ('+x.code+'); starts '+chunks().join(','));}
  {const f=new File([b],'x.bin',{lastModified:5});reset();n308=0;lost=0;driveHook=(S,start)=>{if(start===8*MB&&n308++===0)return {keep:3*MB};};loseAfter=(a,args)=>a==='upChunk'&&args.start===8*MB&&lost++===0;
   let e1=null;try{await bmUpBig(f,'application/zip',null);}catch(x){e1=x;}reset();r=await bmUpBig(f,'application/zip',null);
   ok(e1&&H(files[r.id])===H(b),'...same case, person uploads again: resumes via peek, byte-exact; calls '+calls.map(c=>c[0]+':'+(c[1]/MB|0)).join(','));}
  {reset();const bb=mk(30*MB),f=new File([bb],'r.bin',{lastModified:7});let k=0;const real=loseAfter;loseAfter=(a,args)=>a==='upChunk'&&args.start===16*MB&&k++<8;
   let e1=null;try{await bmUpBig(f,'application/zip',null);}catch(x){e1=x;}const m1=e1&&e1.message;reset();r=await bmUpBig(f,'application/zip',null);
   ok(/53% is sent/.test(m1)&&H(files[r.id])===H(bb)&&calls[0][0]==='upChunk','line drops 8× → "'+m1+'"; upload again resumes, byte-exact; calls '+calls.map(c=>c[0]+':'+(c[1]/MB|0)).join(','));}
  // 4. old server
  reset();oldServer=true;e=null;try{await A.upload(new File([mk(9.6*MB)],'plan9.pdf',{type:'application/pdf'}));}catch(x){e=x;}
  ok(e&&/10 MB/.test(e.message),'old server message: "'+(e&&e.message)+'" code='+(e&&e.code));
  ok(/larger than (10|200) MB/.test(e.message),'offline photo queue regex: '+/larger than (10|200) MB/.test(e.message));
  // 5. two at once
  reset();delay=1;const b1=mk(18*MB+3),b2=mk(17*MB+9);const [r1,r2]=await Promise.all([bmUpBig(new File([b1],'one.bin'),'application/zip',null),bmUpBig(new File([b2],'two.bin'),'application/zip',null)]);delay=0;
  ok(r1.id!==r2.id&&H(files[r1.id])===H(b1)&&H(files[r2.id])===H(b2),'two uploads together: both byte-exact, separate files; interleaved calls '+calls.map(c=>c[1]/MB|0).join(','));
  // 6. photo preview only with last piece
  reset();thumbFor=new Blob([mk(40000)],{type:'image/jpeg'});b=mk(20*MB);r=await A.upload(new File([b],'p.jpg',{type:'image/jpeg'}));
  const withT=calls.filter(c=>c[0]==='upChunk').map(c=>c[2]);ok(withT.join()==='false,false,true'&&thumbs.length===1&&H(files[r.id])===H(b),'photo 20 MB: preview flags per piece '+withT.join()+', thumb saved '+thumbs.length);
  reset();thumbFor=new Blob([mk(40000)],{type:'image/jpeg'});lost=0;loseAfter=(a,args,res)=>a==='upChunk'&&res.id&&lost++===0;b=mk(10*MB);r=await A.upload(new File([b],'p.jpg',{type:'image/jpeg'}));
  ok(thumbs.length===1,'photo, last answer lost: preview saved once ('+thumbs.length+')');
  console.log(fails?'FAILS '+fails:'ALL PASS');
})().catch(e=>{console.log('CRASH',e);});
