/* ================= BuildMitr — Drawing Check, clash check =================
   Any kind of object against any other, with a gap the person sets, like Revit's Interference Check.
   Works on plans, so heights are not known: a clash shows where to look. */
(function(G){
'use strict';
const D=G.DCE,{bb,segsOf,cross,clip,L_WALL,L_COL,L_BEAM,L_FTG,L_MEP,L_DOOR}=D,hyp=Math.hypot,PI=Math.PI;
const L_WIN=l=>/WIN(?!G)|VENTIL|GLAZ/i.test(String(l).replace(/^.*(?:\$\d+\$|\|)/,''))&&!/TAG|TEXT|DIM|NAME/i.test(l),L_STAIR=l=>/STAIR|STEP/i.test(l)&&!/TEXT|DIM/i.test(l),L_FUR=l=>/FURN|SANIT|WARD|KITCHEN|COUNTER/i.test(l)&&!/TEXT|DIM/i.test(l);
D.CLASH={column:'Columns',beam:'Beams',wall:'Walls',footing:'Footings',door:'Door swings',window:'Windows',mep:'Pipes, ducts and cables',stair:'Stairs',furn:'Furniture and fittings'};
/* what one sheet holds of a category: boxes, lines or point clouds, in overlay position */
function items(v,c){const dx=v.dx||0,dy=v.dy||0,s=f=>segsOf(v.pr,f).map(q=>({s:[q[0]+dx,q[1]+dy,q[2]+dx,q[3]+dy],l:q[4]}));const box=b=>[b[0]+dx,b[1]+dy,b[2]+dx,b[3]+dy];
  if(c==='column')return (v.cols||D.columns(v)).map(q=>({b:box(q.b),l:q.id||'Column',id:q.id}));
  if(c==='footing')return v.pr.filter(o=>o.k==='P'&&(o.c||o.p.length>4)&&L_FTG(o.l)&&!/EXCAV|PCC/i.test(o.l)).map(o=>({b:box(bb(o)),l:o.l})).filter(q=>q.b[2]-q.b[0]>400&&q.b[3]-q.b[1]>400);
  if(c==='door')return v.pr.filter(o=>o.k==='A'&&o.r>=500&&o.r<=1300&&o.sw>1.2&&o.sw<1.95&&(L_DOOR(o.l)||/door/i.test(o.b||''))).map(o=>{const a0=Math.atan2(o.s[1]-o.y,o.s[0]-o.x);let sw=Math.atan2(o.t[1]-o.y,o.t[0]-o.x)-a0;while(sw>PI)sw-=2*PI;while(sw<-PI)sw+=2*PI;const p=[];for(let i=1;i<=9;i++)for(let j=0;j<=9;j++){const r=o.r*(0.15+0.82*i/9),t=a0+sw*(0.08+0.84*j/9);p.push([o.x+dx+r*Math.cos(t),o.y+dy+r*Math.sin(t)]);}return {p,l:o.l};});
  if(c==='mep'){const r=s(L_MEP);v.pr.forEach(o=>{if(o.k==='C'&&L_MEP(o.l)&&o.r>=20&&o.r<=250)r.push({b:box(bb(o)),l:o.l});});return r;}
  if(c==='window')return s(L_WIN);if(c==='stair')return s(L_STAIR);if(c==='furn')return s(L_FUR);return s(c==='beam'?L_BEAM:L_WALL);}
const bx=q=>q.b||(q.s?[Math.min(q.s[0],q.s[2]),Math.min(q.s[1],q.s[3]),Math.max(q.s[0],q.s[2]),Math.max(q.s[1],q.s[3])]:q.p.reduce((b,p)=>[Math.min(b[0],p[0]),Math.min(b[1],p[1]),Math.max(b[2],p[0]),Math.max(b[3],p[1])],[1/0,1/0,-1/0,-1/0]));
const pb=(p,b)=>hyp(Math.max(b[0]-p[0],p[0]-b[2],0),Math.max(b[1]-p[1],p[1]-b[3],0)),ps=(p,s)=>{const L=(s[2]-s[0])**2+(s[3]-s[1])**2;let u=L?((p[0]-s[0])*(s[2]-s[0])+(p[1]-s[1])*(s[3]-s[1]))/L:0;u=Math.max(0,Math.min(1,u));return hyp(p[0]-s[0]-u*(s[2]-s[0]),p[1]-s[1]-u*(s[3]-s[1]));};
/* [distance, how far they run into each other, place] ; distance 0 = they touch or overlap */
function meet(a,b){if(a.p||b.p){const P=a.p?a:b,o=P===a?b:a;if(o.p){let m=[1/0,0,a.p[0]];a.p.forEach(x=>o.p.forEach(y=>{const d=hyp(x[0]-y[0],x[1]-y[1]);if(d<m[0])m=[d,0,x];}));return m[0]<60?[0,60,m[2]]:m;}let m=1/0,at=P.p[0],n=0;P.p.forEach(x=>{const d=o.b?pb(x,o.b):ps(x,o.s);if(d<m){m=d;at=x;}if(o.b?d===0:d<25)n++;});return n>=(o.b?3:2)?[0,60,at]:[Math.max(m,0.1),0,at];}
  if(a.b&&b.b){const x=Math.min(a.b[2],b.b[2])-Math.max(a.b[0],b.b[0]),y=Math.min(a.b[3],b.b[3])-Math.max(a.b[1],b.b[1]);const at=[(Math.min(a.b[2],b.b[2])+Math.max(a.b[0],b.b[0]))/2,(Math.min(a.b[3],b.b[3])+Math.max(a.b[1],b.b[1]))/2];return x>0&&y>0?[0,Math.min(x,y),at]:[hyp(Math.max(-x,0),Math.max(-y,0)),0,at];}
  if(a.b||b.b){const B=(a.b||b.b),S=a.s||b.s,k=clip(S,B);if(k){const t=[(k[0]+k[2])/2,(k[1]+k[3])/2],dp=Math.min(t[0]-B[0],B[2]-t[0],t[1]-B[1],B[3]-t[1]);return [0,dp<3?0:hyp(k[2]-k[0],k[3]-k[1]),t];}let m=1/0,at=[S[0],S[1]];[[S[0],S[1]],[S[2],S[3]]].forEach(p=>{const d=pb(p,B);if(d<m){m=d;at=p;}});[[B[0],B[1]],[B[2],B[1]],[B[2],B[3]],[B[0],B[3]]].forEach(p=>{const d=ps(p,S);if(d<m){m=d;at=p;}});return [m,0,at];}
  const z=cross(a.s,b.s);if(z){const d=Math.min(hyp(z[0]-a.s[0],z[1]-a.s[1]),hyp(z[0]-a.s[2],z[1]-a.s[3]),hyp(z[0]-b.s[0],z[1]-b.s[1]),hyp(z[0]-b.s[2],z[1]-b.s[3]));return [0,d,z];}let m=1/0,at;[[a.s,b.s],[b.s,a.s]].forEach(([p,q])=>[[p[0],p[1]],[p[2],p[3]]].forEach(e=>{const d=ps(e,q);if(d<m){m=d;at=e;}}));return [m,0,at];}
D.clash=function(vs,A,B,gap){const out=[],used=[],miss=[],on=(v,w)=>v===w||['column','footing'].includes(v.kind)||['column','footing'].includes(w.kind)||v.lv.some(l=>w.lv.includes(l));let tests=0;
  const V=vs.map((v,i)=>({v,i})).filter(q=>q.v.kind!=='other'),get=(c)=>V.map(q=>({...q,L:items(q.v,c)})).filter(q=>q.L.length),LA=get(A),LB=A===B?LA:get(B);if(!LA.length)miss.push(A);if(!LB.length)miss.push(B);
  LA.forEach(a=>LB.forEach(b=>{if(A===B&&a.i>=b.i)return;if(a.v!==b.v&&!(a.v.ok&&b.v.ok))return;if(!on(a.v,b.v))return;used.push([a.i,b.i]);const c=1500,m=new Map();b.L.forEach((o,k)=>{const q=bx(o);if((q[2]-q[0])/c*(q[3]-q[1])/c>4000)return;for(let x=Math.floor((q[0]-gap)/c);x<=Math.floor((q[2]+gap)/c);x++)for(let y=Math.floor((q[1]-gap)/c);y<=Math.floor((q[3]+gap)/c);y++){const z=x+','+y;(m.get(z)||m.set(z,[]).get(z)).push(k);}});const H=[];
      a.L.forEach(o=>{const q=bx(o),s=new Set();if((q[2]-q[0])/c*(q[3]-q[1])/c>4000)return;for(let x=Math.floor(q[0]/c);x<=Math.floor(q[2]/c);x++)for(let y=Math.floor(q[1]/c);y<=Math.floor(q[3]/c);y++)(m.get(x+','+y)||[]).forEach(k=>s.add(k));s.forEach(k=>{const w=b.L[k],r=bx(w);if(r[0]>q[2]+gap||r[2]<q[0]-gap||r[1]>q[3]+gap||r[3]<q[1]-gap)return;tests++;const [d,dp,at]=meet(o,w);if(d>0?d<gap-0.5:dp>5)H.push({d,dp,x:at[0],y:at[1],a:o.l,b:w.l,id:o.id||w.id||''});});});
      H.sort((p,q)=>p.d-q.d||q.dp-p.dp);const K=[];H.forEach(h=>{const g=K.find(z=>h.id&&z.id?h.id===z.id&&hyp(z.x-h.x,z.y-h.y)<3000:hyp(z.x-h.x,z.y-h.y)<600);if(g)g.n++;else K.push({...h,n:1});});K.forEach(h=>out.push({...h,va:a.i,vb:b.i}));}));
  out.sort((p,q)=>p.d-q.d||q.dp-p.dp);return {list:out.slice(0,300),total:out.length,used,miss,tests};};
})(typeof globalThis!=='undefined'?globalThis:self);
if(typeof module!=='undefined'&&module.exports)module.exports=globalThis.DCE;
