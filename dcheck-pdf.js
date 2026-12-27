/* BuildMitr — Drawing Check: reads a PDF plotted from CAD (lines and texts, not scans) into the same shapes as a DWG.
   AutoCAD keeps layer names and the text of its line fonts inside the PDF, so both are used when they are there. */
(function(G){'use strict';
const D=G.DCE,R=Math.round,hyp=Math.hypot,abs=Math.abs,PI=Math.PI,PT=25.4/72;
const mul=(m,n)=>[m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]];
/* circle or arc hidden in a run of points */
function round(p,closed){const n=p.length;if(n<6)return null;const a=p[0],b=p[Math.floor(n/3)],c=p[Math.floor(2*n/3)];
  const d=2*(a[0]*(b[1]-c[1])+b[0]*(c[1]-a[1])+c[0]*(a[1]-b[1]));if(abs(d)<1e-9)return null;const q=z=>z[0]*z[0]+z[1]*z[1];
  const x=(q(a)*(b[1]-c[1])+q(b)*(c[1]-a[1])+q(c)*(a[1]-b[1]))/d,y=(q(a)*(c[0]-b[0])+q(b)*(a[0]-c[0])+q(c)*(b[0]-a[0]))/d,r=hyp(a[0]-x,a[1]-y);
  if(!(r>0.3&&r<4000)||p.some(z=>abs(hyp(z[0]-x,z[1]-y)-r)>Math.max(0.03*r,0.12)))return null;
  let sw=0;for(let i=1;i<n;i++){let t=Math.atan2(p[i][1]-y,p[i][0]-x)-Math.atan2(p[i-1][1]-y,p[i-1][0]-x);while(t>PI)t-=2*PI;while(t<-PI)t+=2*PI;if(abs(t)>1.1)return null;sw+=t;}
  if(closed||abs(sw)>6)return abs(sw)>5?{k:'C',x,y,r}:null;const e=p[n-1];return abs(sw)<0.35?null:{k:'A',x,y,r,s:sw>0?a:e,t:sw>0?e:a,sw:abs(sw),cw:false};}
/* page: {fn,args,OPS,items,notes,names,vt,w,h}  →  shapes in millimetres on paper, y upwards */
function page(o){
  const O=o.OPS,out=[],vt=o.vt,H=o.h;let m=vt.slice(),st=[],ly=[''],col='#000',fil='#000',lw=1,skip=0,big=o.fn.length>250000;const heavy=/HATCH|PATT|TREE|SHRUB|PLANT|GRASS|LANDSC/i;
  const q=(x,y)=>[(m[0]*x+m[2]*y+m[4])*PT,(H-(m[1]*x+m[3]*y+m[5]))*PT];const hx=a=>'#'+[0,1,2].map(i=>(a[i]|0).toString(16).padStart(2,'0')).join('');
  let pend=[];
  const flush=(stroke,fill)=>{const L=ly[ly.length-1]||`PDF ${stroke?col:fil} ${R(lw*Math.sqrt(abs(m[0]*m[3]-m[1]*m[2]))*20)/20}`;for(const s of pend){const p=s.p,n=p.length;if(n<2)continue;let a=1/0,b=1/0,c=-1/0,d=-1/0;for(const z of p){if(z[0]<a)a=z[0];if(z[0]>c)c=z[0];if(z[1]<b)b=z[1];if(z[1]>d)d=z[1];}
      if(c-a<0.2&&d-b<0.2){skip++;continue;}if(big&&heavy.test(L)&&!/SUNK/i.test(L)){skip++;continue;}
      const cl=s.c||(n>3&&hyp(p[0][0]-p[n-1][0],p[0][1]-p[n-1][1])<0.02);
      if(fill&&n>2)out.push({k:'H',l:L,p,solid:true,pat:'SOLID'});
      if(stroke){const r=round(p,cl);if(r){r.l=L;out.push(r);}else out.push(n===2?{k:'L',l:L,p}:{k:'P',l:L,p,c:cl});}
      else if(fill&&n>=4&&n<=6&&Math.min(c-a,d-b)<0.45&&Math.max(c-a,d-b)>0.8)out.push(c-a>d-b?{k:'L',l:L,p:[[a,(b+d)/2],[c,(b+d)/2]]}:{k:'L',l:L,p:[[(a+c)/2,b],[(a+c)/2,d]]});}
    pend=[];};
  for(let i=0;i<o.fn.length;i++){const f=o.fn[i],a=o.args[i];
    if(f===O.constructPath){const op=a[0],v=a[1];let k=0,cur=null,x=0,y=0;pend=[];
      for(const c of op){if(c===O.moveTo){x=v[k++];y=v[k++];cur={p:[q(x,y)]};pend.push(cur);}
        else if(c===O.lineTo){x=v[k++];y=v[k++];if(!cur){cur={p:[]};pend.push(cur);}cur.p.push(q(x,y));}
        else if(c===O.curveTo||c===O.curveTo2||c===O.curveTo3){let x1,y1,x2,y2,x3,y3;if(c===O.curveTo){[x1,y1,x2,y2,x3,y3]=v.slice(k,k+6);k+=6;}else if(c===O.curveTo2){x1=x;y1=y;[x2,y2,x3,y3]=v.slice(k,k+4);k+=4;}else{[x1,y1,x3,y3]=v.slice(k,k+4);x2=x3;y2=y3;k+=4;}
          if(!cur){cur={p:[q(x,y)]};pend.push(cur);}for(let j=1;j<=6;j++){const t=j/6,u=1-t;cur.p.push(q(u*u*u*x+3*u*u*t*x1+3*u*t*t*x2+t*t*t*x3,u*u*u*y+3*u*u*t*y1+3*u*t*t*y2+t*t*t*y3));}x=x3;y=y3;}
        else if(c===O.closePath){if(cur){cur.c=true;if(cur.p.length>2){const z=cur.p[0],w=cur.p[cur.p.length-1];if(hyp(z[0]-w[0],z[1]-w[1])<0.02)cur.p.pop();}cur=null;}}
        else if(c===O.rectangle){const X=v[k++],Y=v[k++],W=v[k++],Z=v[k++];pend.push({c:true,p:[q(X,Y),q(X+W,Y),q(X+W,Y+Z),q(X,Y+Z)]});x=X;y=Y;cur=null;}}}
    else if(f===O.stroke||f===O.closeStroke){if(f===O.closeStroke)pend.forEach(s=>s.c=true);flush(1,0);}
    else if(f===O.fill||f===O.eoFill)flush(0,1);
    else if(f===O.fillStroke||f===O.eoFillStroke)flush(1,1);else if(f===O.closeFillStroke||f===O.closeEOFillStroke){pend.forEach(s=>s.c=true);flush(1,1);}
    else if(f===O.endPath)pend=[];
    else if(f===O.save)st.push([m,col,fil,lw]);else if(f===O.restore){const z=st.pop();if(z)[m,col,fil,lw]=z;}
    else if(f===O.transform)m=mul(m,a);else if(f===O.setLineWidth)lw=a[0];else if(f===O.setStrokeRGBColor)col=hx(a);else if(f===O.setFillRGBColor)fil=hx(a);
    else if(f===O.paintFormXObjectBegin){st.push([m,col,fil,lw]);if(a&&Array.isArray(a[0])&&a[0].length===6)m=mul(m,a[0]);}else if(f===O.paintFormXObjectEnd){const z=st.pop();if(z)[m,col,fil,lw]=z;}
    else if(f===O.beginMarkedContentProps){const p=a[1];let n='';if(a[0]==='OC'&&p){const id=p.id||(p.ids&&p.ids[0]);n=o.names[id]||'';}ly.push(n||ly[ly.length-1]);}else if(f===O.beginMarkedContent)ly.push(ly[ly.length-1]);else if(f===O.endMarkedContent){if(ly.length>1)ly.pop();}
  }
  /* texts: join the pieces of one line, and stacked fractions such as 1 over 2 */
  const T=[];for(const t of o.items){if(!t.str||!t.str.trim())continue;const M=mul(vt,t.transform),h=hyp(M[2],M[3])*PT,an=Math.atan2(-M[1],M[0]);T.push({s:t.str,x:M[4]*PT,y:(H-M[5])*PT,h,an,w:t.width*PT*(hyp(vt[0],vt[1])||1)});}
  for(const t of o.notes||[]){const r=t.rect,a=mul(vt,[1,0,0,1,r[0],r[1]]),b=mul(vt,[1,0,0,1,r[2],r[3]]),x0=Math.min(a[4],b[4])*PT,x1=Math.max(a[4],b[4])*PT,y0=(H-Math.max(a[5],b[5]))*PT,y1=(H-Math.min(a[5],b[5]))*PT,W=x1-x0,Z=y1-y0,v=Z>W*1.3&&t.s.length>2;T.push({s:t.s.trim(),x:v?x1:x0,y:y0,h:v?W:Z,w:v?Z:W,an:v?PI/2:0});}
  T.sort((a,b)=>b.h-a.h);const used=new Set(),L=[];
  const loc=(a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,c=Math.cos(a.an),s=Math.sin(a.an);return [dx*c+dy*s,-dx*s+dy*c];};
  const gx=new Map(),cel=t=>R(t.x/40)+','+R(t.y/40);T.forEach((t,i)=>{const k=cel(t);(gx.get(k)||gx.set(k,[]).get(k)).push(i);});
  const around=(x,y)=>{const r=[],a=R(x/40),b=R(y/40);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)(gx.get((a+i)+','+(b+j))||[]).forEach(z=>r.push(z));return r;};
  T.forEach((t,i)=>{if(used.has(i))return;used.add(i);let end=t.w,start=0,s=t.s,go=true,g=0;while(go&&g++<80){go=false;const ex=t.x+Math.cos(t.an)*end,ey=t.y+Math.sin(t.an)*end;let b=null;
        for(const j of around(ex,ey).concat(around(t.x,t.y))){if(used.has(j))continue;const u=T[j];if(abs(u.an-t.an)>0.05)continue;const [a,d]=loc(t,u);
          if(abs(u.h-t.h)<0.15*t.h&&abs(d)<0.25*t.h){if(a>=end-0.35*t.h&&a-end<0.75*t.h&&(!b||a<b.a))b={a,j,s:(a-end>0.22*t.h&&!/\s$/.test(s)?' ':'')+u.s,e:a+u.w};}
          else if(u.h<t.h*0.85&&u.h>t.h*0.35&&/^\d{1,2}$/.test(u.s.trim())&&a>=end-0.3*t.h&&a-end<0.8*t.h&&abs(d)<1.1*t.h){const v=around(u.x,u.y).find(z=>{if(z===j||used.has(z)||!/^\d{1,2}$/.test(T[z].s.trim())||abs(T[z].h-u.h)>0.1*u.h)return false;const w=loc(u,T[z]);return abs(w[0])<0.8*u.h&&abs(w[1])>0.6*u.h&&abs(w[1])<1.8*u.h;});
            if(v!=null&&(!b||a<b.a)){const up=loc(u,T[v])[1]>0?v:j,dn=up===v?j:v;b={a,j,j2:v,s:' '+T[up].s.trim()+'/'+T[dn].s.trim(),e:a+Math.max(u.w,T[v].w)};}}}
        if(b){used.add(b.j);if(b.j2!=null)used.add(b.j2);s+=b.s;end=Math.max(end,b.e);go=true;}}
    s=D.plain(s).trim();if(!s)return;L.push({s,x:t.x,y:t.y,h:t.h,an:t.an,w:end-start});});
  /* a size written under its room name belongs to it */
  L.forEach(t=>{const v=abs(Math.sin(t.an))>0.5,cx=t.x+Math.cos(t.an)*t.w/2-Math.sin(t.an)*t.h/2,cy=t.y+Math.sin(t.an)*t.w/2+Math.cos(t.an)*t.h/2;out.push({k:'T',l:'',x:v||t.an?cx:t.x,y:v||t.an?cy-t.h/2:t.y,h:t.h,s:t.s,mc:v||t.an?1:0,an:t.an,w:t.w,cx,cy});});
  const box=[o.w*PT,H*PT];
  return {ps:out,box,skip,layers:Object.keys(o.names).length>0,lines:out.length-L.length,texts:L.length};}
const isLen=s=>/^\s*[±]?\d+\s*'\s*-?\s*\d*(\s+\d+\/\d+)?(\s*\d+\/\d+)?\s*"?\s*$/.test(s)||/^\s*\d+(\s+\d+\/\d+)?\s*"\s*$/.test(s)||/^\s*\d{3,5}(\s*mm)?\s*$/i.test(s)||/^\s*\d{1,2}\.\d{2,3}\s*m?\s*$/i.test(s);
const lenOf=s=>{s=s.trim();if(/^\d{1,2}\.\d{2,3}\s*m?$/i.test(s))return parseFloat(s)*1000;return D.len(s.replace(/'-$/,"'"),1);};
/* scale 1:N of the page, by comparing written dimensions and room sizes with the drawn lines */
function scale(ps){const seg=[];for(const o of ps){if(o.k!=='L'&&o.k!=='P'||/HATCH|PATT|FURN/i.test(o.l))continue;const p=o.p,n=p.length;if(n>40)continue;for(let j=0;j<n-(o.c?0:1);j++){const a=p[j],b=p[(j+1)%n];if(hyp(b[0]-a[0],b[1]-a[1])>3)seg.push([a[0],a[1],b[0],b[1]]);}}
  if(!seg.length)return null;const h=D.hash(seg,25),V=[];let id=0,nd=0,nr=0;   // V: [N, text number, 0 dimension / 1 room, length on paper, written length]
  const ok=N=>N>=8&&N<=2500;
  for(const t of ps){if(t.k!=='T'||!isLen(t.s))continue;const v=lenOf(t.s);if(!(v>=300&&v<=80000))continue;id++;nd++;const c=Math.cos(t.an||0),s=Math.sin(t.an||0),r=Math.max(t.h*2.2,3);
    h(t.cx-r,t.cy-r,t.cx+r,t.cy+r).forEach(q=>{const L=hyp(q[2]-q[0],q[3]-q[1]),ux=(q[2]-q[0])/L,uy=(q[3]-q[1])/L;if(abs(ux*s-uy*c)>0.04)return;const mx=(q[0]+q[2])/2-t.cx,my=(q[1]+q[3])/2-t.cy;if(abs(mx*uy-my*ux)>r||abs(mx*ux+my*uy)>Math.max(L*0.12,1.2))return;if(ok(v/L))V.push([v/L,id,0,L,v]);});
    // the line can be broken by its text: two pieces in line, one each side
    const g=h(t.cx-r-t.w/2-2,t.cy-r-t.w/2-2,t.cx+r+t.w/2+2,t.cy+r+t.w/2+2).map(q=>{const L=hyp(q[2]-q[0],q[3]-q[1]);if(abs((q[2]-q[0])/L*s-(q[3]-q[1])/L*c)>0.04)return null;const a=(q[0]-t.cx)*c+(q[1]-t.cy)*s,b=(q[2]-t.cx)*c+(q[3]-t.cy)*s,d=abs(-(q[0]-t.cx)*s+(q[1]-t.cy)*c);return d<t.h*0.7?[Math.min(a,b),Math.max(a,b)]:null;}).filter(Boolean),l=g.filter(z=>z[1]<0&&z[1]>-t.w/2-3*t.h),k=g.filter(z=>z[0]>0&&z[0]<t.w/2+3*t.h);
    l.forEach(a=>k.forEach(b=>{const L=b[1]-a[0];if(abs(a[0]+b[1])<L*0.12&&ok(v/L))V.push([v/L,id,0,L,v]);}));}
  /* room sizes: clear distance to the lines around the name */
  for(const t of ps){if(t.k!=='T'||t.s.length>60)continue;const z=D.size(t.s,1);if(!z||Math.min(...z)<1100||Math.max(...z)>40000)continue;id++;nr++;const ray=(ux,uy,k)=>{const X0=t.cx+(uy?k:0),Y0=t.cy+(ux?k:0),D1=[];h(Math.min(X0,X0+ux*250),Math.min(Y0,Y0+uy*250),Math.max(X0,X0+ux*250),Math.max(Y0,Y0+uy*250)).forEach(q=>{const c=D.cross([X0,Y0,X0+ux*250,Y0+uy*250],q);if(c)D1.push(hyp(c[0]-X0,c[1]-Y0));});D1.sort((a,b)=>a-b);return D1.filter((v,i)=>v>t.h&&(!i||v-D1[i-1]>0.15)).slice(0,4);};
    const X=new Set(),Y=new Set();[-4,-1.8,0,1.8,4].forEach(k=>{const l=ray(-1,0,k*t.h),r=ray(1,0,k*t.h),u=ray(0,1,k*t.h),d=ray(0,-1,k*t.h);l.forEach(a=>r.forEach(b=>X.add(R((a+b)*20)/20)));u.forEach(a=>d.forEach(b=>Y.add(R((a+b)*20)/20)));});[[z[0],z[1]],[z[1],z[0]]].forEach(([a,b])=>X.forEach(x=>{const N=a/x;if(!ok(N))return;Y.forEach(y=>{if(abs(b/y/N-1)<0.03)V.push([N,id*2,1,x,a],[b/y,id*2+1,1,y,b]);});}));}
  if(!V.length)return null;V.sort((a,b)=>a[0]-b[0]);const win=(lo,hi,W)=>{const dm=new Set(),rm=new Set();for(let i=lo;i<hi;i++)(W[i][2]?rm:dm).add(W[i][1]);return [dm.size,rm.size];};
  const all=[];for(let i=0,j=0;i<V.length;i++){while(j<V.length&&V[j][0]<=V[i][0]*1.006)j++;const [a,b]=win(i,j,V);all.push({a,b,i,j});}
  // dimensions are exact, so they decide when enough of them agree; else the room sizes. Between equal fits the larger scale is the inside face of the walls
  const top=k=>{const m=Math.max(...all.map(z=>z[k]));return all.filter(z=>z[k]>=m*0.92&&z[k]>0).sort((x,y)=>V[y.i][0]-V[x.i][0]).map((z,_,t)=>t.filter(q=>abs(V[q.i][0]/V[t[0].i][0]-1)<0.006).sort((x,y)=>y[k]-x[k])[0])[0];};
  const da=all.reduce((m,z)=>!m||z.a>m.a?z:m,null),rb=top('b');let best=da.a>=5&&da.a/nd>=0.4?da:rb&&rb.b>=da.a?rb:da;
  if(best.a+best.b<3)return null;const I=V.slice(best.i,best.j),D0=I.filter(z=>!z[2]),U=D0.length>=3?D0:I;const md=U.map(z=>z[0]).sort((a,b)=>a-b)[U.length>>1],fin=U.filter(z=>abs(z[0]/md-1)<0.004);let N=fin.reduce((s,z)=>s+z[4],0)/fin.reduce((s,z)=>s+z[3],0);
  /* a page can hold a plan and details at different scales: then no single scale is certain */
  const mineD=new Set(I.filter(z=>!z[2]).map(z=>z[1])),agree=best.b>=8;let two='';if(!agree){const at={};for(const q of all){const M=V[q.i][0];if(abs(M/N-1)<0.05)continue;const o=new Set();for(let i=q.i;i<q.j;i++)if(!V[i][2]&&!mineD.has(V[i][1]))o.add(V[i][1]);
      // chance matches are spread out; a real second scale is a usual one (half, double, four times …)
      const r=M/N,rr=[0.2,0.25,0.4,0.5,2,2.5,4,5].some(k=>abs(r/k-1)<0.012);if(rr&&o.size>=3&&o.size>=mineD.size*0.2||o.size>=5&&o.size>=mineD.size*0.45){two='dims '+o.size+' at '+R(M*10)/10;break;}void at;}}
  if(!two&&best.a>=5&&rb&&rb.b>=6&&rb.b/nr/2>=0.4&&abs(V[rb.i][0]/N-1)>0.03)two='rooms';
  if(!two&&!agree){const ar=ps.filter(o=>o.k==='A'&&o.sw>1.4&&o.sw<1.75&&/DOOR|^PDF|^$/i.test(o.l||'')&&o.r*N>120&&o.r*N<6000);if(ar.length>=2&&!ar.some(o=>o.r*N>=500&&o.r*N<=1400))two='doors';}
  const tol=0.003;for(const k of [10,12,16,20,24,25,30,32,36,40,48,50,60,64,72,75,80,90,96,100,120,125,128,144,150,192,200,240,250,300,384,400,480,500,600,1000])if(abs(N/k-1)<tol){N=k;break;}
  return {N,dims:best.a,of:nd,rooms:best.b,ofR:nr*2,two,sure:!two&&(best.a>=6&&best.a/nd>=0.2||best.b>=5&&best.b/nr/2>=0.65||best.a>=10)};}
/* turn paper millimetres into real ones, drop the sheet border, and find walls by their double lines when the PDF has no layers */
function real(pg,N){const ps=pg.ps.filter(o=>{if(o.k==='T')return true;const b=D.bb(o),w=b[2]-b[0],h=b[3]-b[1];return !(w>pg.box[0]*0.8||h>pg.box[1]*0.8);}).map(o=>({...o,p:o.p&&o.p.map(z=>z.slice())}));D.scalePr(ps,N);
  let guess='';if(!ps.some(o=>(o.k==='L'||o.k==='P')&&D.L_WALL(o.l))&&!ps.some(o=>D.L_BEAM(o.l)&&o.k!=='T')){const by={},S=[];for(const o of ps){if(o.k!=='L'&&o.k!=='P')continue;const n=o.p.length;if(n>60)continue;for(let j=0;j<n-(o.c?0:1);j++){const a=o.p[j],b=o.p[(j+1)%n],l=hyp(b[0]-a[0],b[1]-a[1]);if(l>=450&&l<30000)S.push([a[0],a[1],b[0],b[1],o.l,l]);}}
    const h=D.hash(S,1500);S.forEach(s=>{const g=by[s[4]]||(by[s[4]]={t:0,k:0});g.t+=s[5];const ux=(s[2]-s[0])/s[5],uy=(s[3]-s[1])/s[5];let c=0;for(let i=0;i<5;i++){const x=s[0]+ux*s[5]*(i+0.5)/5,y=s[1]+uy*s[5]*(i+0.5)/5;if(h(x-400,y-400,x+400,y+400).some(q=>{if(q===s||q[4]!==s[4])return false;const vx=(q[2]-q[0])/q[5],vy=(q[3]-q[1])/q[5];if(abs(ux*vy-uy*vx)>0.03)return false;const a=(x-q[0])*vx+(y-q[1])*vy,d=abs((x-q[0])*vy-(y-q[1])*vx);return a>=0&&a<=q[5]&&d>=88&&d<=320;}))c++;}if(c>=3)g.k+=s[5];});
    const w=Object.entries(by).filter(([,g])=>g.k>12000&&g.k/g.t>0.5).sort((a,b)=>b[1].k-a[1].k).slice(0,2);if(w.length){guess=w.map(z=>z[0]).join(', ');const set=new Set(w.map(z=>z[0]));ps.forEach(o=>{if(set.has(o.l)&&o.k!=='T')o.l='WALL (from double lines)';});}}
  return {ps,guess};}
/* a page whose own scale is doubtful takes it from a sheet that is sure, when their walls match */
function fit(sure,vs){let best=null;const few=v=>{const a=D.wallPts(v);return {pr:[],wp:a.length>420?a.filter((_,i)=>i%Math.ceil(a.length/420)===0):a};};const A=sure.map(v=>[v,few(v)]).filter(z=>z[1].wp.length>=20).slice(0,8),B=vs.map(few).filter(z=>z.wp.length>=20).slice(0,4);
  const go=(lo,hi,st)=>A.forEach(([v,a])=>B.forEach(b=>{for(let f=lo;f<=hi;f+=st){const t=D.alignW(a,{pr:[],wp:b.wp.map(p=>[p[0]*f,p[1]*f])});if(t&&t.k>=0.6&&(!best||t.k>best.k))best={k:t.k,f,v};}}));
  go(0.86,1.165,0.004);if(!best)return null;const c=best.f;go(c-0.003,c+0.0031,0.001);return best;}
Object.assign(D,{pdfFit:fit,pdfPage:page,pdfScale:scale,pdfReal:real});
})(typeof globalThis!=='undefined'?globalThis:self);
if(typeof module!=='undefined'&&module.exports)module.exports=globalThis.DCE;
