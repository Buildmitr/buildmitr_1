// unit test of upStart_/upChunk_ with a pretend Google Drive
const fs=require('fs');let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++;};
const cache={},files={},sess={};let nid=0,failNext=0,noRange=0;
class F extends Error{constructor(m,c){super(m);this.code=c;}}
const env={
  fail_:(m,c)=>{throw new F(m,c);},sharedIn_:()=>[],inScope_:()=>true,folder_:org=>({getId:()=>'FOLDER_'+org}),
  thumbSave_:()=> 'T1',
  ScriptApp:{getOAuthToken:()=>'tok'},
  Utilities:{getUuid:()=>'aaaa-bbbb-'+(++nid),base64Decode:s=>Array.from(Buffer.from(s,'base64')).map(b=>b>127?b-256:b)},
  CacheService:{getScriptCache:()=>({get:k=>cache[k]||null,put:(k,v)=>{cache[k]=v;},putAll:o=>Object.assign(cache,o)})},
  DriveApp:{getFileById:id=>({getSize:()=>files[id].length,getParents:()=>({next:()=>({})})})},
  UrlFetchApp:{fetch:(u,o)=>{
    if(/uploadType=resumable/.test(u)){const meta=JSON.parse(o.payload);const s='S'+(++nid);sess[s]={meta,size:+o.headers['X-Upload-Content-Length'],buf:[]};
      if(o.headers.Authorization!=='Bearer tok'||o.followRedirects!==false)throw new Error('bad init');return {getResponseCode:()=>200,getHeaders:()=>({Location:'https://up/'+s}),getContentText:()=>''};}
    const S=sess[u.split('/').pop()];if(failNext>0){failNext--;return {getResponseCode:()=>503,getHeaders:()=>({}),getContentText:()=>''};}
    const mt=/bytes (\d+)-(\d+)\/(\d+)/.exec(o.headers['Content-Range']);if(+mt[1]!==S.buf.length)throw new Error('gap');
    for(const b of o.payload)S.buf.push(b);
    if(S.buf.length<S.size)return {getResponseCode:()=>308,getHeaders:()=>(noRange?{}:{Range:'bytes=0-'+(S.buf.length-1)}),getContentText:()=>''};
    const id='D'+(++nid);files[id]=S.buf;files[id].meta=S.meta;return {getResponseCode:()=>200,getHeaders:()=>({}),getContentText:()=>JSON.stringify({id,size:String(S.buf.length)})};}}};
const src=fs.readFileSync('up_server.gs','utf8');
const mod=new Function(...Object.keys(env),src+';return {upStart_,upChunk_};')(...Object.values(env));
const m={uid:'U1'},m2={uid:'U2'};const call=(f,...a)=>{try{return f(...a);}catch(e){return {err:e.message,code:e.code};}};
const send=(buf,user=m)=>{const st=mod.upStart_(user,'O1',{name:'a b.pdf',type:'application/pdf',size:buf.length});let got=0,r;
  while(true){const end=Math.min(buf.length,got+st.chunk);r=call(mod.upChunk_,user,'O1',{sid:st.sid,start:got,b64:buf.slice(got,end).toString('base64')});if(r.err)return r;if(r.id)return r;got=r.got;}};
const big=Buffer.alloc(20*1048576+777);for(let i=0;i<big.length;i+=999)big[i]=i&255;
let r=send(big);ok(r.id&&Buffer.from(files[r.id].map(b=>b&255)).equals(big),'20 MB file arrives byte for byte');
ok(files[r.id].meta.description==='bmup:U1'&&files[r.id].meta.parents[0]==='FOLDER_O1','marked with uploader, in the company folder');
ok(cache['fu_'+r.id]==='U1'&&cache['fo_'+r.id]==='O1','uploader may attach it (fu_/fo_)');
// retry of a piece already received
const st=mod.upStart_(m,'O1',{name:'x.pdf',type:'application/pdf',size:big.length});
const p1=big.slice(0,8388608).toString('base64');const a1=mod.upChunk_(m,'O1',{sid:st.sid,start:0,b64:p1});const a2=mod.upChunk_(m,'O1',{sid:st.sid,start:0,b64:p1});
ok(a1.got===8388608&&a2.got===8388608,'a piece sent twice counts once');
ok(call(mod.upChunk_,m2,'O1',{sid:st.sid,start:8388608,b64:p1}).code==='denied','someone else cannot use my upload');
ok(call(mod.upChunk_,m,'O1',{sid:st.sid,start:16777216,b64:p1}).err,'a gap is refused');
ok(call(mod.upChunk_,m,'O1',{sid:st.sid,start:8388608,b64:Buffer.alloc(1000).toString('base64')}).err,'a middle piece that is not a 256 KB multiple is refused');
failNext=1;ok(call(mod.upChunk_,m,'O1',{sid:st.sid,start:8388608,b64:p1}).code==='net','Drive busy → network error (phone sends again)');
ok(mod.upChunk_(m,'O1',{sid:st.sid,start:8388608,b64:p1}).got===16777216,'... and the retry is taken');
ok(call(mod.upStart_,m,'O1',{name:'x.html',type:'text/html',size:20}).code==='bad','web page refused');
ok(call(mod.upStart_,m,'O1',{name:'x.zip',type:'application/zip',size:201*1048576}).code==='too_big','over 200 MB refused');
ok(call(mod.upStart_,m,'O1',{name:'x.zip',type:'application/zip',size:0}).code==='bad','empty refused');
ok(call(mod.upChunk_,m,'O1',{sid:'nope',start:0,b64:'AA=='}).err,'unknown upload refused');
// finished answer lost: asking again gives the id
const small=Buffer.alloc(300000,7);const s2=mod.upStart_(m,'O1',{name:'s.pdf',type:'application/pdf',size:small.length});
const f1=mod.upChunk_(m,'O1',{sid:s2.sid,start:0,b64:small.toString('base64')});const f2=mod.upChunk_(m,'O1',{sid:s2.sid,start:0,b64:small.toString('base64')});
ok(f1.id&&f2.id===f1.id,'last piece sent again returns the same file (no second file)');
// daily cap 2 GB per person
cache['upd_U2']=String(1900*1048576);let capErr=call(mod.upStart_,m2,'O1',{name:'z.zip',type:'application/zip',size:199*1048576});const capOk=!call(mod.upStart_,m2,'O1',{name:'z.zip',type:'application/zip',size:100*1048576}).err;ok(capOk,'under the day cap: allowed');ok(Number(cache['upd_U1'])>=big.length,'finished big files are counted ('+cache['upd_U1']+')');
ok(capErr&&capErr.code==='too_big','2 GB a day per person: then refused');
console.log(fails?'FAILS '+fails:'ALL PASS');
