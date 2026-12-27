/* ================= BuildMitr — Drawing Check, clash check =================
   Any kind of object against any other, with a gap the person sets, like Revit's Interference Check.
   Works on plans, so heights are not known: a clash shows where to look. */
(function(G){
'use strict';
const D=G.DCE,{bb,segsOf,hash,cross,clip,L_WALL,L_COL,L_BEAM,L_FTG,L_MEP,L_DOOR}=D,hyp=Math.hypot,abs=Math.abs,PI=Math.PI;
const own=l=>String(l).replace(/^.*(?:\$\d+\$|\|)/,''),L_WIN=l=>/WIN(?!G)|VENTIL|GLAZ/i.test(own(l))&&!/TAG|TEXT|DIM|NAME/i.test(l),L_STAIR=l=>/STAIR|STEP/i.test(l)&&!/TEXT|DIM/i.test(l),L_FUR=l=>/FURN|SANIT|WARD|KITCHEN|COUNTER/i.test(l)&&!/TEXT|DIM/i.test(l);
D.CLASH={column:'Columns',beam:'Beams',wall:'Walls',footing:'Footings',door:'Door swings',window:'Windows',mep:'Pipes, ducts and cables',stair:'Stairs',furn:'Furniture and fittings'};
const LINES=new Set(['beam','wall','window','mep','stair','furn']);
/* two parallel duct lines are the two sides of one duct, and the strip between them is solid. Each side belongs to its nearest partner only, so the free space between two ducts stays free */
const DUCT=l=>/DUCT|HVAC/i.test(own(l))&&!/PIPE|CABLE|COND|TRAY|SHAFT|DRAIN|REFRIG/i.test(own(l));
function strips(S){const q=[];S.forEach(z=>{const s=z.s,L=hyp(s[2]-s[0],s[3]-s[1]);if(L<300)return;const a=s.slice();a.i=q.length;q.push({s:a,l:z.l,L,ux:(s[2]-s[0])/L,uy:(s[3]-s[1])/L,m:1/0,c:[]});});if(q.length<2||q.length>20000)return [];const h=hash(q.map(z=>z.s),2000),r=[];
  q.forEach((a,i)=>{const s=a.s;h(Math.min(s[0],s[2])-2000,Math.min(s[1],s[3])-2000,Math.max(s[0],s[2])+2000,Math.max(s[1],s[3])+2000).forEach(t=>{const j=t.i,b=q[j];if(j<=i||b.l!==a.l||abs(a.ux*b.uy-a.uy*b.ux)>0.01)return;const e=[0,2].map(k=>(t[k]-s[0])*a.ux+(t[k+1]-s[1])*a.uy),lo=Math.max(0,Math.min(...e)),hi=Math.min(a.L,Math.max(...e));if(hi-lo<300)return;
      const o=((t[0]+t[2])/2-s[0])*-a.uy+((t[1]+t[3])/2-s[1])*a.ux,w=abs(o);if(w<100||w>2000)return;a.m=Math.min(a.m,w);b.m=Math.min(b.m,w);a.c.push([j,o,Math.max(Math.min(0,...e),lo-w*1.2-50),Math.min(Math.max(a.L,...e),hi+w*1.2+50)]);});});
  q.forEach(a=>a.c.forEach(([j,o,lo,hi])=>{if(abs(o)>Math.min(a.m,q[j].m)+1)return;const P=(t,k)=>[a.s[0]+a.ux*t-a.uy*k,a.s[1]+a.uy*t+a.ux*k];r.push({g:[P(lo,0),P(hi,0),P(hi,o),P(lo,o)],l:a.l,st:1});}));return r;}
/* what one sheet holds of a kind, in overlay position: b = box, c = circle, s = line, g = solid outline, p = points of a door swing */
function items(v,c){const dx=v.dx||0,dy=v.dy||0,s=f=>segsOf(v.pr,f).map(q=>({s:[q[0]+dx,q[1]+dy,q[2]+dx,q[3]+dy],l:q[4]})),box=b=>[b[0]+dx,b[1]+dy,b[2]+dx,b[3]+dy];
  /* closed outlines that are an object, not a room or a zone: judged by how thick the shape is (twice the area over the length round it) */
  const solid=(f,max)=>v.pr.filter(o=>o.k==='P'&&o.c&&o.p.length>3&&o.p.length<60&&f(o.l)).filter(o=>{const b=bb(o);if(Math.min(b[2]-b[0],b[3]-b[1])<40)return false;let A=0,l=0;o.p.forEach((p,i)=>{const q=o.p[(i+1)%o.p.length];A+=p[0]*q[1]-q[0]*p[1];l+=hyp(q[0]-p[0],q[1]-p[1]);});return l>0&&abs(A)/l<=max;}).map(o=>({g:o.p.map(p=>[p[0]+dx,p[1]+dy]),l:o.l}));
  if(c==='column')return (v.cols||D.columns(v)).map(q=>({...(q.round&&abs(q.w-q.h)<2?{c:[q.cx+dx,q.cy+dy,(q.w+q.h)/4]}:{b:box(q.b)}),l:q.id||'Column',id:q.id}));
  if(c==='footing')return v.pr.filter(o=>o.k==='P'&&(o.c||o.p.length>4)&&L_FTG(o.l)&&!/EXCAV|PCC/i.test(o.l)).map(o=>({b:box(bb(o)),l:o.l})).filter(q=>q.b[2]-q.b[0]>400&&q.b[3]-q.b[1]>400);
  if(c==='door')return v.pr.filter(o=>o.k==='A'&&o.r>=500&&o.r<=1300&&o.sw>1.2&&o.sw<1.95&&(L_DOOR(o.l)||/door/i.test(o.b||''))).map(o=>{const a0=Math.atan2(o.s[1]-o.y,o.s[0]-o.x);let sw=Math.atan2(o.t[1]-o.y,o.t[0]-o.x)-a0;while(sw>PI)sw-=2*PI;while(sw<-PI)sw+=2*PI;const p=[];for(let i=1;i<=9;i++)for(let j=0;j<=9;j++){const r=o.r*(0.15+0.82*i/9),t=a0+sw*(0.08+0.84*j/9);p.push([o.x+dx+r*Math.cos(t),o.y+dy+r*Math.sin(t)]);}return {p,l:o.l,h:[o.x+dx,o.y+dy,o.r]};});
  if(c==='mep'){const r=s(L_MEP);v.pr.forEach(o=>{if(o.k==='C'&&L_MEP(o.l)&&o.r>=20&&o.r<=250)r.push({c:[o.x+dx,o.y+dy,o.r],l:o.l});});return r.concat(solid(L_MEP,1250),strips(r.filter(q=>q.s&&DUCT(q.l))));}
  if(c==='window')return s(L_WIN);if(c==='stair')return s(L_STAIR);if(c==='furn')return s(L_FUR).concat(solid(L_FUR,950));if(c==='beam')return s(L_BEAM).concat(solid(L_BEAM,450));return s(L_WALL);}
const around=P=>P.reduce((b,p)=>[Math.min(b[0],p[0]),Math.min(b[1],p[1]),Math.max(b[2],p[0]),Math.max(b[3],p[1])],[1/0,1/0,-1/0,-1/0]);
const bx=q=>q.b||(q.c?[q.c[0]-q.c[2],q.c[1]-q.c[2],q.c[0]+q.c[2],q.c[1]+q.c[2]]:q.s?[Math.min(q.s[0],q.s[2]),Math.min(q.s[1],q.s[3]),Math.max(q.s[0],q.s[2]),Math.max(q.s[1],q.s[3])]:around(q.g||q.p));
const ps=(p,s)=>{const L=(s[2]-s[0])**2+(s[3]-s[1])**2;let u=L?((p[0]-s[0])*(s[2]-s[0])+(p[1]-s[1])*(s[3]-s[1]))/L:0;u=Math.max(0,Math.min(1,u));const x=s[0]+u*(s[2]-s[0]),y=s[1]+u*(s[3]-s[1]);return [hyp(p[0]-x,p[1]-y),x,y];};
const inG=(p,g)=>{let c=false;for(let i=0,j=g.length-1;i<g.length;j=i++){const a=g[i],b=g[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
const edges=o=>{const g=o.g||[[o.b[0],o.b[1]],[o.b[2],o.b[1]],[o.b[2],o.b[3]],[o.b[0],o.b[3]]];return g.map((a,i)=>{const b=g[(i+1)%g.length];return [a[0],a[1],b[0],b[1]];});};
/* how far point p is from an object: above 0 = outside, below 0 = that far inside, and the nearest place on its edge */
const far=(p,o)=>{if(o.s)return ps(p,o.s);if(o.c){const d=hyp(p[0]-o.c[0],p[1]-o.c[1]),k=d?o.c[2]/d:0;return [d-o.c[2],o.c[0]+(p[0]-o.c[0])*k,o.c[1]+(p[1]-o.c[1])*k];}
  let m=[1/0,p[0],p[1]];edges(o).forEach(e=>{const q=ps(p,e);if(q[0]<m[0])m=q;});const i=o.b?p[0]>o.b[0]&&p[0]<o.b[2]&&p[1]>o.b[1]&&p[1]<o.b[3]:inG(p,o.g);return i?[-m[0],m[1],m[2]]:m;};
/* the middle of an object, when it lies inside it (not so for an L shape) */
const mid=o=>{if(o.b)return [[(o.b[0]+o.b[2])/2,(o.b[1]+o.b[3])/2]];const n=o.g.length,c=o.g.reduce((s,p)=>[s[0]+p[0]/n,s[1]+p[1]/n],[0,0]);return inG(c,o.g)?[c]:[];};
/* two objects: d = clear distance (0 when they touch or overlap), dp = how deep they run into each other, len = how long, x and y = where */
function meet(a,b){const R=(d,dp,at,len)=>({d:Math.max(0,d),dp:Math.max(0,dp),x:at[0],y:at[1],len:Math.max(0,len||0)});
  if(a.p||b.p){const P=a.p?a:b,o=P===a?b:a;if(o.p){let m=1/0,at=P.p[0];P.p.forEach(x=>o.p.forEach(y=>{const d=hyp(x[0]-y[0],x[1]-y[1]);if(d<m){m=d;at=x;}}));return m<60?R(0,60,at):R(m,0,at);}
    let m=1/0,at=P.p[0],n=0;P.p.forEach(x=>{const d=Math.max(0,far(x,o)[0]);if(d<m){m=d;at=x;}if(o.s?d<25:d===0)n++;});return n>=(o.s?2:3)?R(0,60,at):R(Math.max(m,0.1),0,at);}
  if(a.c&&b.c){const d=hyp(a.c[0]-b.c[0],a.c[1]-b.c[1]),t=a.c[2]+b.c[2],k=d?a.c[2]/d:0,dp=Math.min(t-d,2*Math.min(a.c[2],b.c[2]));return R(d-t,dp,[a.c[0]+(b.c[0]-a.c[0])*k,a.c[1]+(b.c[1]-a.c[1])*k],dp);}
  if(a.c||b.c){const C=(a.c||b.c),o=a.c?b:a,q=far([C[0],C[1]],o);if(o.s){const h=C[2]-q[0];return R(-h,h,[q[1],q[2]],h>0?2*Math.sqrt(Math.max(0,C[2]*C[2]-q[0]*q[0])):0);}const dp=Math.min(C[2]-q[0],2*C[2]);return R(q[0]-C[2],dp,q[0]<=0?[C[0],C[1]]:[q[1],q[2]],dp);}
  if(a.b&&b.b){const x=Math.min(a.b[2],b.b[2])-Math.max(a.b[0],b.b[0]),y=Math.min(a.b[3],b.b[3])-Math.max(a.b[1],b.b[1]),at=[(Math.min(a.b[2],b.b[2])+Math.max(a.b[0],b.b[0]))/2,(Math.min(a.b[3],b.b[3])+Math.max(a.b[1],b.b[1]))/2];return x>0&&y>0?R(0,Math.min(x,y),at,Math.min(x,y)):R(hyp(Math.max(-x,0),Math.max(-y,0)),0,at);}
  if(a.s&&b.s){const z=cross(a.s,b.s);if(z){const e=q=>Math.min(hyp(z[0]-q[0],z[1]-q[1]),hyp(z[0]-q[2],z[1]-q[3]));return R(0,Math.min(e(a.s),e(b.s)),z);}let m=[1/0,0,0];[[a.s,b.s],[b.s,a.s]].forEach(([p,q])=>[[p[0],p[1]],[p[2],p[3]]].forEach(e=>{const d=ps(e,q);if(d[0]<m[0])m=[d[0],e[0],e[1]];}));return R(m[0],0,[m[1],m[2]]);}
  if(a.b&&b.s||a.s&&b.b){const B=a.b||b.b,S=a.s||b.s,k=clip(S,B);if(k){let dp=0,at=[(k[0]+k[2])/2,(k[1]+k[3])/2];for(let i=0;i<=8;i++){const p=[k[0]+(k[2]-k[0])*i/8,k[1]+(k[3]-k[1])*i/8],e=Math.min(p[0]-B[0],B[2]-p[0],p[1]-B[1],B[3]-p[1]);if(e>dp)dp=e;}return R(0,dp,at,hyp(k[2]-k[0],k[3]-k[1]));}
    let m=[1/0,0,0];edges({b:B}).forEach(e=>{[[S[0],S[1],e],[S[2],S[3],e],[e[0],e[1],S]].forEach(([x,y,q])=>{const d=ps([x,y],q);if(d[0]<m[0])m=[d[0],x,y];});});return R(m[0],0,[m[1],m[2]]);}
  /* a solid outline with a line, a box or another outline */
  const g=a.g?a:b,o=g===a?b:a,E=o.s?[o.s]:edges(o),V=o.s?[[o.s[0],o.s[1]],[(o.s[0]+o.s[2])/2,(o.s[1]+o.s[3])/2],[o.s[2],o.s[3]]]:[...E.map(e=>[e[0],e[1]]),...mid(o)];let dp=0,at=null,m=[1/0,0,0];
  V.forEach(p=>{const d=far(p,g);if(-d[0]>dp){dp=-d[0];at=p;}if(d[0]>=0&&d[0]<m[0])m=[d[0],p[0],p[1]];});if(!o.s)[...g.g,...mid(g)].forEach(p=>{const d=far(p,o);if(-d[0]>dp){dp=-d[0];at=p;}if(d[0]>=0&&d[0]<m[0])m=[d[0],p[0],p[1]];});
  edges(g).forEach(e=>E.forEach(f=>{const z=cross(e,f);if(z){const t=Math.min(...[e,f].map(q=>Math.min(hyp(z[0]-q[0],z[1]-q[1]),hyp(z[0]-q[2],z[1]-q[3]))));m=[0,z[0],z[1]];if(t>dp){dp=t;at=z;}}else [[e[0],e[1],f],[f[0],f[1],e],[f[2],f[3],e]].forEach(([x,y,q])=>{const d=ps([x,y],q);if(d[0]<m[0])m=[d[0],x,y];});}));return dp>0?R(0,dp,at):R(m[0],0,[m[1],m[2]]);}
/* the same kind twice on one sheet: parts that belong together are not a clash */
const together=(o,w,A)=>{if(A==='door'){const d=hyp(o.h[0]-w.h[0],o.h[1]-w.h[1]);return d<20||abs(d-o.h[2]-w.h[2])<=80;}   // drawn twice, or the two leaves of one door
  const p=bx(o),q=bx(w),t=20,i=(a,b)=>a[0]>=b[0]-t&&a[1]>=b[1]-t&&a[2]<=b[2]+t&&a[3]<=b[3]+t;return i(p,q)||i(q,p);};
D.clash=function(vs,A,B,gap){const out=[],used=[],miss=[],nm=v=>v.title==='(no title found)'?D.KINDS[v.kind][0]:v.title,skip={lay:new Set(),floor:0,none:new Set()},free=v=>['column','footing'].includes(v.kind),same=A===B,ln=LINES.has(A);let tests=0,strip=0;const OB=c=>c==='column'||c==='footing'||c==='door',ctr=o=>o.h?[o.h[0],o.h[1]]:o.c?[o.c[0],o.c[1]]:[(o.b[0]+o.b[2])/2,(o.b[1]+o.b[3])/2],nr=(p,q)=>!p||!q||hyp(p[0]-q[0],p[1]-q[1])<150,
    /* the same place: the same column, footing or door; for two lines, within 600 mm */
    at1=(z,h)=>nr(z.oa,h.oa)&&nr(z.ob,h.ob)&&hyp(z.x-h.x,z.y-h.y)<(z.oa||z.ob?3000:600);
  const V=vs.map((v,i)=>({v,i})).filter(q=>q.v.kind!=='other'),get=c=>V.map(q=>({...q,L:items(q.v,c)})).filter(q=>q.L.length),LA=get(A),LB=same?LA:get(B);if(!LA.length)miss.push(A);if(!LB.length&&!same)miss.push(B);
  LA.forEach(a=>LB.forEach(b=>{if(same&&a.i>b.i)return;const one=a.i===b.i;if(!one&&!(a.v.ok&&b.v.ok)){[a,b].forEach(q=>{if(!q.v.ok)skip.lay.add(nm(q.v));});return;}
      if(!one&&!free(a.v)&&!free(b.v)){if(!a.v.lv.length||!b.v.lv.length)[a,b].forEach(q=>{if(!q.v.lv.length)skip.none.add(nm(q.v));});else if(!a.v.lv.some(l=>b.v.lv.includes(l))){skip.floor++;return;}}
      /* the same objects drawn again on another sheet are copies, not clashes; services of two trades are not copies */
      if(same&&!one&&!(A==='mep'&&a.v.kind!==b.v.kind))return;
      used.push([a.i,b.i]);const c=1500,m=new Map(),big=[],wide=q=>(q[2]-q[0])/c*(q[3]-q[1])/c>4000;b.L.forEach((o,k)=>{const q=bx(o);if(wide(q)){big.push(k);return;}for(let x=Math.floor((q[0]-gap)/c);x<=Math.floor((q[2]+gap)/c);x++)for(let y=Math.floor((q[1]-gap)/c);y<=Math.floor((q[3]+gap)/c);y++){const z=x+','+y;(m.get(z)||m.set(z,[]).get(z)).push(k);}});const H=[];
      a.L.forEach((o,oi)=>{const q=bx(o),s=new Set(big);if(wide(q))b.L.forEach((_,k)=>s.add(k));else for(let x=Math.floor(q[0]/c);x<=Math.floor(q[2]/c);x++)for(let y=Math.floor(q[1]/c);y<=Math.floor(q[3]/c);y++)(m.get(x+','+y)||[]).forEach(k=>s.add(k));
        s.forEach(k=>{if(same&&one&&k<=oi)return;const w=b.L[k],r=bx(w);if(r[0]>q[2]+gap||r[2]<q[0]-gap||r[1]>q[3]+gap||r[3]<q[1]-gap)return;tests++;
          if(same){if(ln){if(!o.s||!w.s)return;const z=cross(o.s,w.s);if(!z)return;const t=meet(o,w);if(t.dp>20)H.push({...t,a:o.l,b:w.l,id:''});return;}if(together(o,w,A))return;}
          const t=meet(o,w);if(t.d>0?t.d<gap-0.05:(t.dp>1||gap>0)){H.push({...t,a:o.l,b:w.l,id:o.id||w.id||'',oa:OB(A)?ctr(o):null,ob:OB(B)?ctr(w):null});if(o.st||w.st)strip=1;}});});
      H.sort((p,q)=>p.d-q.d||q.dp-p.dp);const K=[];H.forEach(h=>{const g=K.find(z=>at1(z,h));if(g){g.n++;if(h.len>g.len)g.len=h.len;}else K.push({...h,n:1});});K.forEach(h=>{
        /* columns, footings and walls are drawn again on many layouts: the same place is listed once, not once for each layout */
        const cp=(c,v,i)=>c==='column'||c==='footing'||c==='wall'&&(l=>!l.length||!v.lv.length||v.lv.some(q=>l.includes(q)))(vs[i].lv),g=a.v.ok&&b.v.ok&&out.find(z=>z.ok&&(z.va===a.i||cp(A,a.v,z.va))&&(z.vb===b.i||cp(B,b.v,z.vb))&&at1(z,h));
        if(g){if(h.d<g.d||h.d===g.d&&h.dp>g.dp)Object.assign(g,h,{va:a.i,vb:b.i,n:Math.max(g.n,h.n)});return;}out.push({...h,va:a.i,vb:b.i,ok:a.v.ok&&b.v.ok});});}));
  out.sort((p,q)=>p.d-q.d||q.dp-p.dp);
  /* why something was left out, in words */
  const L=s=>[...s].slice(0,5).map(x=>`"${x}"`).join(', ')+(s.size>5?` and ${s.size-5} more`:''),note=[];if(skip.lay.size)note.push(`${L(skip.lay)} could not be laid over the other sheets, so ${skip.lay.size>1?'they were':'it was'} not compared with them.`);if(skip.none.size)note.push(`The floor of ${L(skip.none)} is not known, so ${skip.none.size>1?'they were':'it was'} compared with every floor.`);if(!used.length&&skip.floor)note.push('The two kinds are on sheets of different floors.');if(same&&ln)note.push('For two lines of the same kind, only real crossings are listed.');
  if(strip)note.push('Two parallel lines on a duct layer are taken as the two sides of one duct.');out.forEach(q=>{delete q.oa;delete q.ob;delete q.ok;});
  return {list:out.slice(0,300),total:out.length,used,miss,tests,note,onlyX:same&&ln};};
})(typeof globalThis!=='undefined'?globalThis:self);
if(typeof module!=='undefined'&&module.exports)module.exports=globalThis.DCE;
