/* ================= BuildMitr — Design presentation: rendered drawings =================
   Drawn from the room data of the plans (no pictures are copied):
   · prRender(f,p): presentation floor plan — solid walls, floor finishes, furniture for each kind of room, plants, door tags, sizes, area
   · prAir(f,p,wd,mode): air-flow plan — summer breeze through windows and doors (blue), winter sun and warmth (red)
   · prIso(p): isometric sun-path diagram — the house in 3D on a compass ground, summer and winter sun arcs with rays */
const PD_FLOOR={tile:['#efede8','#dedbd3',600],wood:['#e3d2b8','#cdb894',150],wet:['#e3e8ea','#cdd5d8',300],deck:['#dcc9a8','#c3ad86',120],stair:['#ebe6dc','#cfc7b8',0],out:['#eceae4','#dcd8cf',400]};
const pdNm=z=>String(z&&z.n||'').toUpperCase(),pdLo=z=>String(z&&z.n||'').toLowerCase();
function pdKind(z){const n=String(z.n||'').toUpperCase(),k=z.k||'',zn=prZone(z);if(/SHOP|SHUTTER|SHOWROOM|RETAIL/.test(n))return 'shop';
  if(k==='stair'||/STAIR|మెట్లు/.test(n))return 'stair';if(k==='lift'||/LIFT/.test(n))return 'lift';if(/POOJA|PUJA|పూజ/.test(n))return 'pooja';if(/KITCHEN|వంట|కిచెన్/.test(n))return 'kitchen';
  if(/UTILITY|WASH AREA|LAUNDRY|W\/KITCHEN|WORK/.test(n))return 'utility';if(k==='wet'||/TOILET|BATH|\bW\.?C\b|WASH ROOM|HAND WASH|టాయిలెట్|బాత్/.test(n))return 'toilet';if(/DINING|భోజన/.test(n))return 'dining';
  if(/STUDY|OFFICE/.test(n))return 'study';if(/STORE/.test(n))return 'store';if(/PARKING|PORCH|CAR/.test(n))return 'parking';if(/BALCONY|SIT ?OUT|TERRACE|DECK|బాల్కనీ/.test(n)||k==='open')return 'open';if(/COURT|GARDEN|LAWN/.test(n))return 'court';
  if(zn==='priv')return 'bed';if(/LIVING|HALL|LOUNGE|FAMILY|DRAWING|హాల్/.test(n)||k==='living')return 'living';if(/FOYER|PASSAGE|LOBBY|CORRIDOR/.test(n)||k==='pass')return 'pass';return zn==='serv'?'store':'living';}
const pdFloorOf=K=>K==='bed'||K==='study'?'wood':K==='toilet'||K==='utility'?'wet':K==='open'?'deck':K==='stair'?'stair':K==='court'||K==='parking'?'out':'tile';
/* plan → canvas */
function pdView(f,W,H,pad,right){const B=prBox(f);if(!B)return null;const sc=Math.min((W-2*pad-(right||0))/(B[2]-B[0]+460),(H-2*pad)/(B[3]-B[1]+460)),ox=pad+((W-2*pad-(right||0))-(B[2]-B[0])*sc)/2,oy=H-pad-((H-2*pad)-(B[3]-B[1])*sc)/2;
  return {B,sc,X:x=>ox+(x-B[0])*sc,Y:y=>oy-(y-B[1])*sc};}
/* which wall of a room a door or window sits on, and where along it */
function pdSide(z,x,y){const d=[Math.abs(x-z.b[0]),Math.abs(x-z.b[2]),Math.abs(y-z.b[1]),Math.abs(y-z.b[3])],m=Math.min(...d);return m<500?d.indexOf(m):-1;}
const pdInward=[[1,0],[-1,0],[0,-1],[0,1]];   // canvas direction into the room from each side: left, right, bottom, top
/* local frame on a wall: x along the wall, y into the room (mm × sc) */
function pdWall(g,v,z,sd,along){const x0=v.X(z.b[0]),x1=v.X(z.b[2]),y0=v.Y(z.b[1]),y1=v.Y(z.b[3]);const [ix,iy]=pdInward[sd];
  const cx=sd===0?x0:sd===1?x1:(x0+x1)/2,cy=sd===2?y0:sd===3?y1:(y0+y1)/2;g.translate(cx,cy);g.rotate(Math.atan2(-ix,iy));if(along)g.translate(along*v.sc,0);}
const pdSgn=[1,-1,-1,1];   // plan direction of the local x axis on each wall
const pdLen=(z,sd)=>sd<2?prRh(z):prRw(z),pdDep=(z,sd)=>sd<2?prRw(z):prRh(z);
function pdDoors(z){return (z.dr||[]).map(d=>({sd:pdSide(z,d[0],d[1]),at:d,w:d[2]})).filter(d=>d.sd>=0);}
const pdOut=o=>o.out==null||o.out===1;
function pdWins(z){return (z.win||[]).map(w=>({sd:w[3],at:w,w:w[2],out:w[4]})).filter(w=>w.sd>=0&&w.sd<4);}
/* the best wall for something long: no door on it, long enough; ties go to the wall facing the door */
function pdBestWall(z,need,avoid){const D=pdDoors(z),W=pdWins(z);let best=-1,bs=-1e9;for(let sd=0;sd<4;sd++){if(avoid&&avoid.includes(sd))continue;const L=pdLen(z,sd);if(L<need)continue;let s=L/1000;if(D.some(d=>d.sd===sd))s-=10;if(W.some(w=>w.sd===sd))s-=1.5;
  if(D.length&&D[0].sd===[1,0,3,2][sd])s+=3;if(s>bs){bs=s;best=sd;}}return best;}
/* where along a wall is free of doors (mm from the wall's centre) */
function pdFree(z,sd,w){const L=pdLen(z,sd),D=pdDoors(z).filter(d=>d.sd===sd).map(d=>{const c=(sd<2?d.at[1]-z.b[1]:d.at[0]-z.b[0])-L/2;return [c-d.w/2-150,c+d.w/2+150];});
  const tries=[0,-(L-w)/2+100,(L-w)/2-100];for(const t of tries){if(Math.abs(t)+w/2>L/2+1)continue;if(!D.some(([a,b])=>t+w/2>a&&t-w/2<b))return t;}return null;}
function rr(g,x,y,w,h,r){g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h);}
const PD_INK='#4a4a4a',PD_FILL='#ffffff';
function pdStroke(g,lw){g.strokeStyle=PD_INK;g.lineWidth=lw||1.2;}
/* ---- furniture (local frame: x along wall, y into room, units px) ---- */
function fBed(g,s,dbl){const W=(dbl?1800:1000)*s,L=2000*s;g.fillStyle=PD_FILL;pdStroke(g);rr(g,-W/2,0,W,L,6*s*10);g.fill();g.stroke();g.fillStyle='#f4efe6';rr(g,-W/2,L*0.33,W,L*0.67,4*s*10);g.fill();g.stroke();
  g.beginPath();g.moveTo(-W/2,L*0.42);g.lineTo(W/2,L*0.42);g.stroke();g.fillStyle='#fff';const pw=dbl?W/2-120*s:W-160*s;[dbl?-W/4:0,dbl?W/4:null].forEach(c=>{if(c===null)return;rr(g,c-pw/2,80*s,pw,380*s,40*s);g.fill();g.stroke();});
  if(dbl){[-1,1].forEach(k=>{g.fillStyle='#c9a77c';rr(g,k*(W/2+60*s)+(k<0?-450*s:0),40*s,450*s,420*s,20*s);g.fill();g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(k*(W/2+60*s+225*s),250*s,90*s,0,7);g.fill();g.stroke();});}}
function fWard(g,s,L){g.fillStyle='#b98f62';pdStroke(g);g.fillRect(-L/2*s,0,L*s,600*s);g.strokeRect(-L/2*s,0,L*s,600*s);g.strokeStyle='rgba(60,40,20,.5)';for(let x=-L/2+300;x<L/2;x+=600){g.beginPath();g.moveTo(x*s,0);g.lineTo(x*s,600*s);g.stroke();}}
function fSofa(g,s,L){const D=850*s;L*=s;g.fillStyle='#d8d2c6';pdStroke(g);rr(g,-L/2,0,L,D,60*s);g.fill();g.stroke();g.fillStyle='#ece7dd';rr(g,-L/2+180*s,200*s,L-360*s,D-230*s,40*s);g.fill();g.stroke();
  const n=Math.max(2,Math.round(L/(700*s)));for(let i=1;i<n;i++){const x=-L/2+180*s+i*(L-360*s)/n;g.beginPath();g.moveTo(x,200*s);g.lineTo(x,D-30*s);g.stroke();}}
function fTable(g,s,cx,cy,w,h,chairs,round){g.fillStyle='#c9a77c';pdStroke(g);if(round){g.beginPath();g.ellipse(cx*s,cy*s,w/2*s,h/2*s,0,0,7);g.fill();g.stroke();}else{rr(g,(cx-w/2)*s,(cy-h/2)*s,w*s,h*s,30*s);g.fill();g.stroke();}
  if(!chairs)return;g.fillStyle='#fff';const cw=420*s;const put=(x,y)=>{rr(g,x-cw/2,y-cw/2,cw,cw,60*s);g.fill();g.stroke();};const n=Math.max(1,Math.round(w/650));
  for(let i=0;i<n;i++){const x=(cx-w/2+(i+0.5)*w/n)*s;put(x,(cy-h/2-260)*s);put(x,(cy+h/2+260)*s);}if(chairs>2*n){put((cx-w/2-260)*s,cy*s);put((cx+w/2+260)*s,cy*s);}}
function fCounter(g,s,L){g.fillStyle='#f3f1ec';pdStroke(g);g.fillRect(-L/2*s,0,L*s,600*s);g.strokeRect(-L/2*s,0,L*s,600*s);}
function fSink(g,s,x){g.fillStyle='#e6eef2';pdStroke(g,1);rr(g,(x-380)*s,100*s,760*s,420*s,50*s);g.fill();g.stroke();g.beginPath();g.moveTo(x*s,100*s);g.lineTo(x*s,520*s);g.stroke();}
function fHob(g,s,x){pdStroke(g,1);g.fillStyle='#3d3d3d';g.fillRect((x-360)*s,90*s,720*s,440*s);g.strokeStyle='#999';[[-170,-110],[170,-110],[-170,110],[170,110]].forEach(([a,b])=>{g.beginPath();g.arc((x+a)*s,(310+b)*s,80*s,0,7);g.stroke();});}
function fFridge(g,s,x){g.fillStyle='#fff';pdStroke(g);g.fillRect((x-350)*s,0,700*s,700*s);g.strokeRect((x-350)*s,0,700*s,700*s);}
function fWC(g,s){g.fillStyle='#fff';pdStroke(g,1);g.fillRect(-230*s,0,460*s,180*s);g.strokeRect(-230*s,0,460*s,180*s);g.beginPath();g.ellipse(0,430*s,190*s,270*s,0,0,7);g.fill();g.stroke();g.beginPath();g.ellipse(0,450*s,120*s,180*s,0,0,7);g.stroke();}
function fBasin(g,s){g.fillStyle='#fff';pdStroke(g,1);rr(g,-300*s,0,600*s,450*s,40*s);g.fill();g.stroke();g.beginPath();g.ellipse(0,230*s,200*s,150*s,0,0,7);g.stroke();}
function fShower(g,s,w,h){g.save();g.strokeStyle='#8aa3b3';g.setLineDash([6,5]);g.lineWidth=1.2;g.strokeRect(-w/2*s,0,w*s,h*s);g.setLineDash([]);g.beginPath();g.moveTo(-w/2*s,0);g.lineTo(w/2*s,h*s);g.moveTo(w/2*s,0);g.lineTo(-w/2*s,h*s);g.stroke();g.restore();}
function fWash(g,s){g.fillStyle='#fff';pdStroke(g);g.fillRect(-300*s,0,600*s,600*s);g.strokeRect(-300*s,0,600*s,600*s);g.beginPath();g.arc(0,300*s,200*s,0,7);g.stroke();}
function fDesk(g,s){g.fillStyle='#c9a77c';pdStroke(g);g.fillRect(-600*s,0,1200*s,600*s);g.strokeRect(-600*s,0,1200*s,600*s);g.fillStyle='#fff';g.beginPath();g.arc(0,850*s,220*s,0,7);g.fill();g.stroke();}
function fTV(g,s,L){g.fillStyle='#8c6d4f';pdStroke(g);g.fillRect(-L/2*s,0,L*s,400*s);g.strokeRect(-L/2*s,0,L*s,400*s);g.fillStyle='#2b2b2b';g.fillRect(-L*0.35*s,40*s,L*0.7*s,70*s);}
function fShelves(g,s,L){g.fillStyle='#e0d6c6';pdStroke(g);g.fillRect(-L/2*s,0,L*s,450*s);g.strokeRect(-L/2*s,0,L*s,450*s);for(let x=-L/2;x+450<=L/2+1;x+=450){g.beginPath();g.moveTo(x*s,0);g.lineTo((x+450)*s,450*s);g.stroke();}}
function fCar(g,s){g.fillStyle='#fff';pdStroke(g);rr(g,-900*s,300*s,1800*s,4300*s,350*s);g.fill();g.stroke();rr(g,-750*s,1500*s,1500*s,1700*s,200*s);g.stroke();}
function fPlant(g,x,y,r,seed){const R=(k)=>{const t=Math.sin(seed*99+k*12.9898)*43758.5453;return t-Math.floor(t);};g.save();g.translate(x,y);
  for(let i=0;i<14;i++){const a=i/14*Math.PI*2+R(i)*0.4,l=r*(0.65+R(i+20)*0.4);g.fillStyle=['#5f8f4e','#6fa35a','#4f7d42','#83b56a'][i%4];g.beginPath();g.ellipse(Math.cos(a)*l*0.5,Math.sin(a)*l*0.5,l*0.55,l*0.18,a,0,7);g.fill();}
  g.fillStyle='#3f6b35';g.beginPath();g.arc(0,0,r*0.18,0,7);g.fill();g.restore();}
/* furniture for one room */
function pdFurnish(g,v,z){g.save();g.beginPath();g.rect(v.X(z.b[0]),v.Y(z.b[3]),prRw(z)*v.sc,prRh(z)*v.sc);g.clip();try{pdFurnish0(g,v,z);}finally{g.restore();}}
function pdFurnish0(g,v,z){const K=pdKind(z),s=v.sc,W=prRw(z),H=prRh(z),put=(sd,along,fn)=>{g.save();pdWall(g,v,z,sd,(along||0)*pdSgn[sd]);fn();g.restore();};const D=pdDoors(z);
  if(K==='bed'){if(Math.min(W,H)<2100)return;const dbl=Math.min(W,H)>=2700,need=(dbl?1800+1100:1100);let sd=pdBestWall(z,need);if(sd<0)sd=pdBestWall(z,dbl?1800:1000);if(sd<0)return;const at=pdFree(z,sd,need)??pdFree(z,sd,dbl?1800:1000);if(at===null)return;put(sd,at,()=>fBed(g,s,dbl&&pdLen(z,sd)>=2900));
    /* wardrobe on a side wall, at the end away from the bed */
    const sw=[0,1,2,3].filter(x=>x!==sd&&x!==[1,0,3,2][sd]).sort((a,b)=>(D.some(d=>d.sd===a)?1:0)-(D.some(d=>d.sd===b)?1:0))[0],Ls=pdLen(z,sw),wl=Math.min(1800,Ls-2150);
    if(wl>=900){const far=(sd===0||sd===2)?1:-1,c=far*(Ls/2-wl/2-50),dd=[...pdDoors(z).filter(d=>d.sd===sw).map(d=>[(sw<2?d.at[1]-z.b[1]:d.at[0]-z.b[0])-Ls/2,d.w]),...pdWins(z).filter(w=>w.sd===sw).map(w=>[(sw<2?w.at[1]-z.b[1]:w.at[0]-z.b[0])-Ls/2,w.w])];if(!dd.some(([x,ww])=>Math.abs(x-c)<wl/2+ww/2+100))put(sw,c,()=>fWard(g,s,wl));}}
  else if(K==='living'){const L=Math.min(2400,Math.max(1500,Math.min(W,H)*0.6));const sd=pdBestWall(z,L);if(sd<0||pdDep(z,sd)<2200)return;const at=pdFree(z,sd,L);if(at===null)return;put(sd,at,()=>{fSofa(g,s,L);fTable(g,s,0,1450,1000,550,0);});
    const op=[1,0,3,2][sd];if(pdDep(z,sd)>3200&&!D.some(d=>d.sd===op)){const a2=pdFree(z,op,1600);if(a2!==null)put(op,a2,()=>fTV(g,s,1600));}}
  else if(K==='dining'){const big=Math.max(W,H)>=3300&&Math.min(W,H)>=2600,w=big?1800:1200,h=big?900:800;g.save();g.translate(v.X((z.b[0]+z.b[2])/2),v.Y((z.b[1]+z.b[3])/2));if(H>W)g.rotate(Math.PI/2);fTable(g,s,0,0,w,h,big?6:4);g.restore();}
  else if(K==='kitchen'){if(Math.min(W,H)<1200)return;const ws=pdWins(z).map(w=>w.sd),sd=[0,1,2,3].filter(x=>!D.some(d=>d.sd===x)).sort((a,b)=>(ws.includes(b)?1:0)-(ws.includes(a)?1:0)||pdLen(z,b)-pdLen(z,a))[0];if(sd===undefined)return;
    const L=pdLen(z,sd)-100;put(sd,0,()=>{fCounter(g,s,L);fSink(g,s,ws.includes(sd)?0:-L/2+500);fHob(g,s,L/2-600);});const s2=[0,1,2,3].filter(x=>x!==sd&&x!==[1,0,3,2][sd]&&!D.some(d=>d.sd===x))[0];
    if(s2!==undefined&&pdDep(z,s2)>1600){const Ls=pdLen(z,s2),n=(sd===0||sd===2)?-1:1,L2=Math.min(2200,Ls-650-850);if(L2>=600)put(s2,n*(Ls/2-650-L2/2),()=>fCounter(g,s,L2));if(Ls>=650+Math.max(0,L2)+800)put(s2,-n*(Ls/2-400),()=>fFridge(g,s,0));}}
  else if(K==='toilet'){if(Math.min(W,H)<800)return;const sd=pdBestWall(z,700)>=0?pdBestWall(z,700):0,L=pdLen(z,sd),wa=pdFree(z,sd,500);put(sd,wa===null?0:L>1500?(wa||(-(L/2-400))):wa,()=>fWC(g,s));const sd2=[0,1,2,3].find(x=>x!==sd&&!D.some(d=>d.sd===x)&&pdLen(z,x)>=700)??sd;put(sd2,sd2===sd?L/2-450:0,()=>fBasin(g,s));
    if(L>1500&&pdDep(z,sd)>1300)put(sd,L/2-480,()=>fShower(g,s,880,880));}
  else if(K==='utility'){const sd=pdBestWall(z,700);if(sd>=0){put(sd,-pdLen(z,sd)/2+450,()=>fWash(g,s));if(pdLen(z,sd)>1600)put(sd,pdLen(z,sd)/2-500,()=>{fCounter(g,s,900);fSink(g,s,0);});}}
  else if(K==='study'){const sd=pdBestWall(z,1300);if(sd>=0)put(sd,pdFree(z,sd,1200)??0,()=>fDesk(g,s));}
  else if(K==='shop'){const ws=[0,1,2,3].filter(x=>!D.some(d=>d.sd===x)).sort((a,b)=>pdLen(z,b)-pdLen(z,a));ws.slice(0,2).forEach(sd=>{if(pdLen(z,sd)>1200)put(sd,0,()=>fShelves(g,s,pdLen(z,sd)-400));});const fr=D.length?D[0].sd:ws.length>2?ws[2]:-1;if(fr>=0&&pdDep(z,fr)>3000){const cl=Math.min(2400,pdLen(z,fr)*0.45);put(fr,0,()=>{g.translate(0,1400*s);fCounter(g,s,cl);});}}
  else if(K==='store'){const sd=pdBestWall(z,900);if(sd>=0)put(sd,0,()=>fShelves(g,s,pdLen(z,sd)-200));}
  else if(K==='pooja'){const sd=pdBestWall(z,800);if(sd>=0)put(sd,0,()=>{g.fillStyle='#e7c88d';pdStroke(g);g.fillRect(-450*s,0,900*s,450*s);g.strokeRect(-450*s,0,900*s,450*s);g.fillStyle='#d9822b';g.beginPath();g.arc(0,220*s,90*s,0,7);g.fill();});}
  else if(K==='parking'){g.save();g.translate(v.X((z.b[0]+z.b[2])/2),v.Y((z.b[1]+z.b[3])/2));if(W>H)g.rotate(Math.PI/2);g.translate(0,-2450*s);fCar(g,s);g.restore();}
  else if(K==='open'){const sd=[0,1,2,3].sort((a,b)=>pdLen(z,b)-pdLen(z,a))[0];if(pdDep(z,sd)>=900&&pdLen(z,sd)>=1500)put(sd,0,()=>{g.fillStyle='#fff';pdStroke(g);[-450,450].forEach(x=>{rr(g,(x-230)*s,150*s,460*s,460*s,80*s);g.fill();g.stroke();});g.fillStyle='#c9a77c';g.beginPath();g.arc(0,380*s,170*s,0,7);g.fill();g.stroke();});}
  else if(K==='stair'){const lv=W>H,n=Math.floor((lv?W:H)/260);g.strokeStyle='#8a8172';g.lineWidth=1;for(let i=1;i<n;i++){g.beginPath();if(lv){const x=v.X(z.b[0]+i*260);g.moveTo(x,v.Y(z.b[1]));g.lineTo(x,v.Y(z.b[3]));}else{const y=v.Y(z.b[1]+i*260);g.moveTo(v.X(z.b[0]),y);g.lineTo(v.X(z.b[2]),y);}g.stroke();}
    const cx=v.X((z.b[0]+z.b[2])/2),cy=v.Y((z.b[1]+z.b[3])/2);g.strokeStyle='#333';g.lineWidth=1.5;g.beginPath();if(lv){g.moveTo(v.X(z.b[0]+300),cy);g.lineTo(v.X(z.b[2]-300),cy);}else{g.moveTo(cx,v.Y(z.b[1]+300));g.lineTo(cx,v.Y(z.b[3]-300));}g.stroke();
    g.fillStyle='#333';g.font=`600 ${Math.max(9,Math.min(24,200*s))}px sans-serif`;g.textAlign='center';g.fillText('UP',lv?v.X(z.b[0]+500):cx+250*s,lv?cy-120*s:v.Y(z.b[1]+500));}
  else if(K==='lift'){g.strokeStyle='#777';g.lineWidth=1;const x0=v.X(z.b[0]+150),x1=v.X(z.b[2]-150),y0=v.Y(z.b[1]+150),y1=v.Y(z.b[3]-150);g.strokeRect(x0,y1,x1-x0,y0-y1);g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.moveTo(x0,y1);g.lineTo(x1,y0);g.stroke();}
  else if(K==='court'){fPlant(g,v.X((z.b[0]+z.b[2])/2),v.Y((z.b[1]+z.b[3])/2),Math.min(W,H)*s*0.32,z.b[0]);}}
/* floors, walls, openings */
function pdFloor(g,v,z,base){const k=pdFloorOf(pdKind(z)),[bg,ln,step]=PD_FLOOR[k],x0=v.X(z.b[0]),x1=v.X(z.b[2]),y0=v.Y(z.b[3]),y1=v.Y(z.b[1]);g.save();g.beginPath();g.rect(x0,y0,x1-x0,y1-y0);g.clip();g.fillStyle=base||bg;g.fillRect(x0,y0,x1-x0,y1-y0);
  if(!base&&step){g.strokeStyle=ln;g.lineWidth=0.8;const st=step*v.sc,lv=prRw(z)>=prRh(z);if(k==='wood'||k==='deck'){if(lv)for(let y=y0;y<y1;y+=st){g.beginPath();g.moveTo(x0,y);g.lineTo(x1,y);g.stroke();}else for(let x=x0;x<x1;x+=st){g.beginPath();g.moveTo(x,y0);g.lineTo(x,y1);g.stroke();}}
    else{for(let x=x0;x<x1;x+=st){g.beginPath();g.moveTo(x,y0);g.lineTo(x,y1);g.stroke();}for(let y=y0;y<y1;y+=st){g.beginPath();g.moveTo(x0,y);g.lineTo(x1,y);g.stroke();}}}g.restore();}
function pdWalls(g,v,f){const T=115*v.sc;g.fillStyle='#161616';
  f.rooms.forEach(z=>{const x0=v.X(z.b[0]),x1=v.X(z.b[2]),y0=v.Y(z.b[3]),y1=v.Y(z.b[1]),op=pdKind(z)==='open'||pdKind(z)==='court';
    const side=(sd,r)=>{if(op&&!pdShared(f,z,sd))return;g.fillRect(...r);};side(0,[x0-T,y0-T,T,y1-y0+2*T]);side(1,[x1,y0-T,T,y1-y0+2*T]);side(2,[x0-T,y1,x1-x0+2*T,T]);side(3,[x0-T,y0-T,x1-x0+2*T,T]);});}
/* the parts of a room side (0..1 along the iso corner order) not against another room */
function pdOpenSpans(f,z,sd){const t=300,lo=sd<2?z.b[1]:z.b[0],hi=sd<2?z.b[3]:z.b[2],L=hi-lo;if(L<=0)return [];if(!z||!z.b)return [];const cov=f.rooms.filter(q=>q!==z&&q.b&&(sd===0?Math.abs(q.b[2]-z.b[0])<t:sd===1?Math.abs(q.b[0]-z.b[2])<t:sd===2?Math.abs(q.b[3]-z.b[1])<t:Math.abs(q.b[1]-z.b[3])<t)).map(q=>sd<2?[q.b[1],q.b[3]]:[q.b[0],q.b[2]]).map(([a,b])=>[Math.max(lo,a),Math.min(hi,b)]).filter(([a,b])=>b-a>t).sort((a,b)=>a[0]-b[0]);
  const free=[];let cur=lo;cov.forEach(([a,b])=>{if(a>cur+t)free.push([cur,a]);cur=Math.max(cur,b);});if(hi>cur+t)free.push([cur,hi]);const rev=sd===3||sd===0;return free.map(([a,b])=>rev?[(hi-b)/L,(hi-a)/L]:[(a-lo)/L,(b-lo)/L]);}
/* is this side of a room against another room (so an open balcony keeps that wall) */
function pdShared(f,z,sd){const t=300;return f.rooms.some(q=>q!==z&&q.b&&(sd===0?Math.abs(q.b[2]-z.b[0])<t:sd===1?Math.abs(q.b[0]-z.b[2])<t:sd===2?Math.abs(q.b[3]-z.b[1])<t:Math.abs(q.b[1]-z.b[3])<t)&&(sd<2?q.b[1]<z.b[3]-t&&q.b[3]>z.b[1]+t:q.b[0]<z.b[2]-t&&q.b[2]>z.b[0]+t));}
function pdCut(g,v,z,o,doorTag){const T=118*v.sc,s=v.sc,sd=o.sd,c=sd<2?o.at[1]:o.at[0],w=o.w,x0=z.b[0],x1=z.b[2],y0=z.b[1],y1=z.b[3];
  const t2=o.kind==='w'?T:T*2.05,rect=sd===0?[v.X(x0)-t2,v.Y(c+w/2),t2,w*s]:sd===1?[v.X(x1),v.Y(c+w/2),t2,w*s]:sd===2?[v.X(c-w/2),v.Y(y0),w*s,t2]:[v.X(c-w/2),v.Y(y1)-t2,w*s,t2];
  g.fillStyle=o.kind==='w'?'#fff':o.base||PD_FLOOR[pdFloorOf(pdKind(z))][0];g.fillRect(...rect);if(o.kind==='cut')return;
  if(o.kind==='w'){g.strokeStyle='#4b6f8a';g.lineWidth=1;const [x,y,ww,hh]=rect;g.beginPath();if(sd<2){g.moveTo(x+ww*0.35,y);g.lineTo(x+ww*0.35,y+hh);g.moveTo(x+ww*0.65,y);g.lineTo(x+ww*0.65,y+hh);}else{g.moveTo(x,y+hh*0.35);g.lineTo(x+ww,y+hh*0.35);g.moveTo(x,y+hh*0.65);g.lineTo(x+ww,y+hh*0.65);}g.stroke();g.strokeStyle='#161616';g.strokeRect(...rect);return;}
  /* door: leaf and swing into the room */
  g.save();pdWall(g,v,z,sd,(c-(sd<2?(y0+y1)/2:(x0+x1)/2))*pdSgn[sd]);const r=w*s;g.strokeStyle='#5b4a3a';g.lineWidth=1.3;g.beginPath();g.moveTo(-r/2,0);g.lineTo(-r/2,r);g.stroke();g.lineWidth=0.8;g.beginPath();g.arc(-r/2,0,r,Math.PI/2,0,true);g.stroke();
  if(doorTag){g.rotate(-Math.atan2(-pdInward[sd][0],pdInward[sd][1]));g.fillStyle='#222';g.font=`600 ${Math.max(9,Math.min(22,170*s))}px Georgia,"Times New Roman","Noto Sans Telugu","Nirmala UI",serif`;g.textAlign='center';g.fillText(doorTag,0,0);}g.restore();}
/* ---- the presentation floor plan ---- */
function prRender(f,p,W,H,opt){opt=opt||{};{const B=prBox(f);if(!B)return null;H=1400;W=Math.min(5000,Math.max(1000,Math.round((H-260)*(B[2]-B[0]+460)/(B[3]-B[1]+460))+220));}const [c,g]=prCanvas(W,H),v=pdView(f,W,H-90,90,opt.right||0);if(!v)return null;const s=v.sc,u=p.unit;g.fillStyle='#ffffff';g.fillRect(0,0,W,H);
  /* soft shadow under the house */
  g.save();g.shadowColor='rgba(0,0,0,.28)';g.shadowBlur=40;g.shadowOffsetX=18;g.shadowOffsetY=22;g.fillStyle='#fff';f.rooms.forEach(z=>{const T=230*s;g.fillRect(v.X(z.b[0])-T/2,v.Y(z.b[3])-T/2,prRw(z)*s+T,prRh(z)*s+T);});g.restore();
  f.rooms.forEach(z=>pdFloor(g,v,z));f.rooms.forEach(z=>pdFurnish(g,v,z));pdWalls(g,v,f);
  /* openings: windows and doors; door tags MD (main), D1, D2 (toilets and stores) */
  const Gr=prGraph(f),start=Gr.R[Gr.start];
  f.rooms.forEach(z=>{pdWins(z).forEach(o=>{if(o.out===0)return;pdCut(g,v,z,{...o,kind:'w'});});});
  const grp=new Map(),rank=z=>['toilet','store','utility','pooja'].includes(pdKind(z))?3:pdKind(z)==='bed'?2:1;f.rooms.forEach(z=>pdDoors(z).forEach(o=>{const key=Math.round(o.at[0]/200)+','+Math.round(o.at[1]/200);if(!grp.has(key))grp.set(key,[]);grp.get(key).push({z,o});}));
  grp.forEach(L=>{const best=L.slice().sort((a,b)=>rank(b.z)-rank(a.z))[0],z=best.z,o=best.o;L.forEach(q=>{if(q!==best)pdCut(g,v,q.z,{...q.o,kind:'cut'},null);});
    const outside=L.length<2&&!f.rooms.some(q=>q!==z&&o.at[0]>=q.b[0]-350&&o.at[0]<=q.b[2]+350&&o.at[1]>=q.b[1]-350&&o.at[1]<=q.b[3]+350);const tag=opt.tags===false?null:outside&&(z===start||prZone(z)==='pub'||prZone(z)==='circ')?'MD':L.some(q=>rank(q.z)===3)?'D2':'D1';pdCut(g,v,z,{...o,kind:'d'},tag);});
  /* plants beside open spaces */
  f.rooms.filter(z=>pdKind(z)==='open').forEach((z,i)=>{const r=Math.min(520,Math.max(prRw(z),prRh(z))*0.22)*s;const inside=(x,y)=>f.rooms.some(q=>x>q.b[0]-200&&x<q.b[2]+200&&y>q.b[1]-200&&y<q.b[3]+200),rm=r/s;if(!inside(z.b[0]-rm*0.6,z.b[1]-rm*0.2))fPlant(g,v.X(z.b[0])-r*0.6,v.Y(z.b[1])+r*0.2,r,i+1);if(!inside(z.b[2]+rm*0.5,z.b[3]+rm*0.1))fPlant(g,v.X(z.b[2])+r*0.5,v.Y(z.b[3])-r*0.1,r*0.85,i+7);});
  /* names and sizes */
  f.rooms.forEach(z=>{const cx=v.X((z.b[0]+z.b[2])/2),cy=v.Y((z.b[1]+z.b[3])/2),K=pdKind(z),fs=Math.max(10,Math.min(20,Math.min(prRw(z),prRh(z))*s/7));if(K==='stair'||K==='lift')return;
    const sz=u==='m'?`${Math.round(prRw(z)/10)} X ${Math.round(prRh(z)/10)}`:`${prFt(prRw(z))} X ${prFt(prRh(z))}`,ty=K==='bed'?cy+Math.min(prRw(z),prRh(z))*s*0.12:cy;
    g.textAlign='center';g.font=`600 ${fs}px Georgia,"Times New Roman","Noto Sans Telugu","Nirmala UI",serif`;const tw=Math.max(g.measureText(pdNm(z)).width,g.measureText(sz).width);g.fillStyle='rgba(255,255,255,.72)';g.fillRect(cx-tw/2-6,ty-fs-2,tw+12,fs*2.25);
    g.fillStyle='#1f1f1f';g.fillText(pdNm(z),cx,ty);g.font=`${fs*0.9}px Georgia,"Times New Roman","Noto Sans Telugu","Nirmala UI",serif`;g.fillText(sz,cx,ty+fs*1.05);});
  if(opt.title!==false){const st=prStats(p),me=st.fl.find(x=>x.f===f);g.fillStyle='#1f1f1f';g.textAlign='center';g.font='500 30px Georgia,"Times New Roman","Noto Sans Telugu","Nirmala UI",serif';g.fillText(String(f.n||'FLOOR PLAN').toUpperCase(),(W-(opt.right||0))/2,H-46);
    g.font='26px Georgia,"Times New Roman","Noto Sans Telugu","Nirmala UI",serif';g.fillText(`AREA - ${prArea(me?me.bua:prBua(f),u).replace('sq.ft','sqft').replace('sq.m','sqm')}`,(W-(opt.right||0))/2,H-14);}
  prArrowN(g,W-(opt.right||0)-70,90,30,+p.north||0);if(u==='m'){g.fillStyle='#777';g.font='14px sans-serif';g.textAlign='left';g.fillText('Room sizes in cm',20,H-14);}
  return c.toDataURL('image/jpeg',0.92);}

/* ---- air flow: summer breeze (blue) and winter sun (red) ---- */
function pdArrow(g,a,b,bend,col,w){const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,cx=mx-dy/L*bend,cy=my+dx/L*bend;g.strokeStyle=col;g.fillStyle=col;g.lineWidth=w;g.lineCap='round';
  g.beginPath();g.moveTo(a[0],a[1]);g.quadraticCurveTo(cx,cy,b[0],b[1]);g.stroke();const an=Math.atan2(b[1]-cy,b[0]-cx),h=w*2.6;g.beginPath();g.moveTo(b[0]+Math.cos(an)*h*0.6,b[1]+Math.sin(an)*h*0.6);g.lineTo(b[0]-Math.cos(an-0.55)*h,b[1]-Math.sin(an-0.55)*h);g.lineTo(b[0]-Math.cos(an+0.55)*h,b[1]-Math.sin(an+0.55)*h);g.closePath();g.fill();}
function prAir(f,p,wd,mode,W,H,pic){let c,g,v;
  if(pic&&pic.el&&pic.b){/* on the architect's own drawing: same drawing mm, so arrows land on its windows */const e=pic.el,b=pic.b,f0=Math.min(1,1400/Math.max(e.naturalWidth,e.naturalHeight)),iw=Math.round(e.naturalWidth*f0),ih=Math.round(e.naturalHeight*f0),k=iw/(b[2]-b[0]);W=iw;H=ih+90;[c,g]=prCanvas(W,H);g.fillStyle='#ffffff';g.fillRect(0,0,W,H);g.drawImage(e,0,0,iw,ih);g.fillStyle='rgba(255,255,255,.45)';g.fillRect(0,0,iw,ih);v={sc:k,X:x=>(x-b[0])*k,Y:y=>ih-(y-b[1])*k};}
  else{{const B=prBox(f);if(!B)return null;H=1200;W=Math.min(5000,Math.max(1100,Math.round((H-330)*(B[2]-B[0]+460)/(B[3]-B[1]+460))+300));}[c,g]=prCanvas(W,H);v=pdView(f,W,H-80,150,0);if(!v)return null;g.fillStyle='#ffffff';g.fillRect(0,0,W,H);}
  const s=v.sc,N=+p.north||0;if(!(pic&&pic.el)){
  f.rooms.forEach(z=>pdFloor(g,v,z,'#e9e9e6'));pdWalls(g,v,f);f.rooms.forEach(z=>pdWins(z).forEach(o=>{if(o.out!==0)pdCut(g,v,z,{...o,kind:'w'});}));const seen=new Set();f.rooms.forEach(z=>pdDoors(z).forEach(o=>{const k=Math.round(o.at[0]/200)+','+Math.round(o.at[1]/200);pdCut(g,v,z,{...o,kind:seen.has(k)?'cut':'d',base:'#e9e9e6'},null);seen.add(k);}));
  f.rooms.forEach(z=>{if(['stair','lift'].includes(pdKind(z)))return;g.fillStyle='#9a9a95';g.textAlign='center';g.font=`600 ${Math.max(10,Math.min(17,Math.min(prRw(z),prRh(z))*s/8))}px Georgia,"Times New Roman","Noto Sans Telugu","Nirmala UI",serif`;g.fillText(pdNm(z),v.X((z.b[0]+z.b[2])/2),v.Y(z.b[1])-12);});}
  const cen=z=>[v.X((z.b[0]+z.b[2])/2),v.Y((z.b[1]+z.b[3])/2)],nrm=[[-1,0],[1,0],[0,1],[0,-1]],wp=(z,o)=>[v.X(o.at[0]),v.Y(o.at[1])];
  const summer=mode!=='winter',col=summer?'rgba(116,164,214,.9)':'rgba(196,110,92,.9)',lw=Math.max(7,Math.min(16,260*s));
  let from=summer?((wd&&wd.season&&(wd.season.summer||wd.season.monsoon)||{}).from):null;if(summer&&from==null)from=225;
  const notes=[];
  if(summer){const t=prRad(from+180+N),flow=[Math.sin(t),-Math.cos(t)],dot=(a,b)=>a[0]*b[0]+a[1]*b[1];const inRooms=new Set();
    f.rooms.forEach((z,i)=>pdWins(z).forEach(o=>{if(!pdOut(o))return;const n=nrm[o.sd],d=dot(n,flow),p0=wp(z,o),cz=cen(z);
      if(d<-0.25){inRooms.add(i);pdArrow(g,[p0[0]+n[0]*1500*s,p0[1]+n[1]*1500*s],[p0[0]+(cz[0]-p0[0])*0.55,p0[1]+(cz[1]-p0[1])*0.55],30,col,lw);}}));
    const Gr=prGraph(f),R=Gr.R,idx=z=>f.rooms.indexOf(z),got=new Set(inRooms),q=[...inRooms];
    while(q.length){const a=q.shift();Gr.E.filter(e=>idx(R[e[0]])===a||idx(R[e[1]])===a).forEach(e=>{const A=f.rooms[a],B=idx(R[e[0]])===a?R[e[1]]:R[e[0]],bi=idx(B);const ca=cen(A),cb=cen(B);if(dot([cb[0]-ca[0],cb[1]-ca[1]],flow)<=0||got.has(bi))return;got.add(bi);q.push(bi);
      const dp=[v.X(e[2][0]),v.Y(e[2][1])];pdArrow(g,[ca[0]+(dp[0]-ca[0])*0.3,ca[1]+(dp[1]-ca[1])*0.3],[dp[0]+(cb[0]-dp[0])*0.6,dp[1]+(cb[1]-dp[1])*0.6],-25,col,lw*0.85);});}
    f.rooms.forEach((z,i)=>{if(!got.has(i))return;pdWins(z).forEach(o=>{if(!pdOut(o))return;const n=nrm[o.sd];if(dot(n,flow)<=0.25)return;const p0=wp(z,o),cz=cen(z);pdArrow(g,[cz[0]+(p0[0]-cz[0])*0.35,cz[1]+(p0[1]-cz[1])*0.35],[p0[0]+n[0]*1400*s,p0[1]+n[1]*1400*s],-30,col,lw);});});
    const dead=f.rooms.filter((z,i)=>!got.has(i)&&['bed','living','dining','kitchen','study'].includes(pdKind(z)));notes.push(got.size===0&&typeof PR!=='undefined'&&PR.pos?`Breeze from the ${prDirOf(from).toLowerCase()} (${from}°).`:`Breeze from the ${prDirOf(from).toLowerCase()} (${from}°). ${got.size} space${got.size===1?' gets':'s get'} moving air${dead.length&&!(typeof PR!=='undefined'&&PR.pos)?'; '+dead.map(pdLo).slice(0,4).join(', ')+' need a fan or an opening on the windward side':''}.`);}
  else{/* low winter sun (21 Dec, 9:00–15:00) through windows that face it */const lat=p.lat!=null?+p.lat:17.4,lng=p.lng!=null?+p.lng:78.5,y=new Date().getFullYear(),warm=[];
    [9,12,15].forEach(h=>{const sp=prSun(lat,lng,prAt(y,12,21,h,0));if(sp.alt<=0)return;const t=prRad(sp.az+180+N),dir=[Math.sin(t),-Math.cos(t)];
      f.rooms.forEach(z=>pdWins(z).forEach(o=>{if(!pdOut(o))return;const n=nrm[o.sd];if(n[0]*dir[0]+n[1]*dir[1]>-0.35)return;const p0=wp(z,o),cz=cen(z);warm.push(z);
        g.setLineDash([2,10]);pdArrow(g,[p0[0]+n[0]*1800*s-dir[0]*300*s,p0[1]+n[1]*1800*s-dir[1]*300*s],[p0[0]+dir[0]*Math.min(prRw(z),prRh(z))*0.45*s,p0[1]+dir[1]*Math.min(prRw(z),prRh(z))*0.45*s],0,col,lw*0.7);g.setLineDash([]);}));});
    const W2=[...new Set(warm)];notes.push(`Winter sun (21 December, 9 am to 3 pm) ${W2.length?`reaches ${W2.map(pdLo).slice(0,5).join(', ')}, warming ${W2.length===1?'it':'them'} on winter mornings.`:(typeof PR!=='undefined'&&PR.pos)?'stays off the windows, so the rooms keep cool through the year.':'reaches no room directly through a window. Rooms stay cooler; add a window facing south or south-east where winter warmth is wanted.'}`);}
  /* compass and wind sign */
  prArrowN(g,W-70,80,28,N);if(summer){const t=prRad(from+180+N),x=110,y=110;pdArrow(g,[x-Math.sin(t)*60,y+Math.cos(t)*60],[x+Math.sin(t)*60,y-Math.cos(t)*60],0,col,10);g.fillStyle='#333';g.font='15px sans-serif';g.textAlign='center';g.fillText('wind',x,y+95);}
  g.fillStyle='#1f1f1f';g.textAlign='left';g.font='600 24px sans-serif';g.fillText(`${String(f.n||'').toUpperCase()} | ${summer?'AIR FLOW - SUMMER BREEZE':'WINTER - SUN AND WARMTH'}`.slice(0,70),24,H-52);g.font='16px sans-serif';g.fillStyle='#555';g.fillText(summer?'SUMMER AND MONSOON MONTHS':'WINTER MONTHS',24,H-24);
  return {img:c.toDataURL('image/jpeg',0.9),note:notes.join(' ')};}

/* ---- isometric sun path ---- */
function prIso(p,W=1400,H=1300){const [c,g]=prCanvas(W,H);g.fillStyle='#ffffff';g.fillRect(0,0,W,H);const N=+p.north||0,L=prStack(p),lat=p.lat!=null?+p.lat:17.4,lng=p.lng!=null?+p.lng:78.5,yr=new Date().getFullYear();
  const G=(L.find(x=>x.at===0)||L[0]||{}).f,GB=G&&prBox(G);if(!GB)return null;const gc=[(GB[0]+GB[2])/2,(GB[1]+GB[3])/2],ext=Math.max(GB[2]-GB[0],GB[3]-GB[1]);
  if(!(ext>0))return null;const R=ext*1.35,nUp=Math.max(1,L.filter(x=>x.at>=0).length),cx=W/2,cy=H*0.62,K=Math.min(Math.min(W,H)*0.33/R,(cy-80)/(nUp*3150+R*0.2)),cos30=Math.cos(Math.PI/6),sin30=0.5;
  const P=(E,Nn,Z)=>[cx+(E+Nn)*cos30*K,cy+((E-Nn)*sin30-Z)*K];
  const w=(x,y)=>{const dx=x-gc[0],dy=y-gc[1],a=prRad(-N);return [dx*Math.cos(a)+dy*Math.sin(a),-dx*Math.sin(a)+dy*Math.cos(a)];};   // plan mm → east, north
  /* ground circle, rings and compass */
  g.strokeStyle='#6b6b6b';g.lineWidth=2;g.beginPath();for(let i=0;i<=72;i++){const a=i/72*2*Math.PI,[x,y]=P(Math.sin(a)*R,Math.cos(a)*R,0);i?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();
  g.strokeStyle='#b9b2a6';g.lineWidth=1;g.setLineDash([6,6]);[0.33,0.66].forEach(k=>{g.beginPath();for(let i=0;i<=72;i++){const a=i/72*2*Math.PI,[x,y]=P(Math.sin(a)*R*k,Math.cos(a)*R*k,0);i?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();});
  for(let a=0;a<360;a+=30){const [x0,y0]=P(0,0,0),[x1,y1]=P(Math.sin(prRad(a))*R,Math.cos(prRad(a))*R,0);g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();}g.setLineDash([]);
  [['N',0],['E',90],['S',180],['W',270]].forEach(([t,a])=>{const [x,y]=P(Math.sin(prRad(a))*R*1.12,Math.cos(prRad(a))*R*1.12,0);g.fillStyle='#8a8a8a';g.font='600 22px sans-serif';g.textAlign='center';g.fillText(t,x,y+8);});
  /* sun arcs */
  const sunAt=(mo,da,h)=>{const s=prSun(lat,lng,prAt(yr,mo,da,Math.floor(h),Math.round((h%1)*60)));return {...s,pt:P(Math.cos(prRad(s.alt))*Math.sin(prRad(s.az))*R,Math.cos(prRad(s.alt))*Math.cos(prRad(s.az))*R,Math.sin(prRad(Math.max(0,s.alt)))*R)};};
  const arc=(mo,da,col,dash)=>{g.strokeStyle=col;g.lineWidth=4;g.setLineDash(dash||[]);g.beginPath();let on=false;for(let h=5;h<=19.01;h+=0.1){const s=sunAt(mo,da,h);if(s.alt<-0.5){continue;}on?g.lineTo(...s.pt):g.moveTo(...s.pt);on=true;}g.stroke();g.setLineDash([]);};
  arc(6,21,'#8f2f27');arc(12,21,'#e3a08f');
  /* house: each room as a block, exterior faces only, lit by the winter morning sun */
  const sunW=sunAt(12,21,10),lit=[Math.cos(prRad(sunW.alt))*Math.sin(prRad(sunW.az)),Math.cos(prRad(sunW.alt))*Math.cos(prRad(sunW.az))];const FH=3150;
  const faces=[];L.filter(x=>x.at>=0&&x.f.rooms.some(z=>z.b)).forEach(({f,at,dx,dy})=>{const z0=at*FH,z1=z0+(at===Math.max(...L.map(q=>q.at))?3000:FH);
    f.rooms.forEach(zr=>{const b=[zr.b[0]+dx,zr.b[1]+dy,zr.b[2]+dx,zr.b[3]+dy],corn=[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]].map(([x,y])=>w(x,y));
      for(let i=0;i<4;i++){const A0=corn[i],B0=corn[(i+1)%4],sd=[2,1,3,0][i];const spans=pdOpenSpans(f,zr,sd);for(const [t0,t1] of spans){const a=[A0[0]+(B0[0]-A0[0])*t0,A0[1]+(B0[1]-A0[1])*t0],bb=[A0[0]+(B0[0]-A0[0])*t1,A0[1]+(B0[1]-A0[1])*t1];const ne=[bb[1]-a[1],-(bb[0]-a[0])],ln=Math.hypot(...ne)||1;const n=[ne[0]/ln,ne[1]/ln];if(n[0]-n[1]<=0.01)continue;
        faces.push({d:at*1e8+((a[0]+bb[0])/2-(a[1]+bb[1])/2),pts:[P(a[0],a[1],z0),P(bb[0],bb[1],z0),P(bb[0],bb[1],z1),P(a[0],a[1],z1)],sh:0.55+0.45*Math.max(0,n[0]*lit[0]+n[1]*lit[1]),wins:(zr.win||[]).filter(x=>x[3]===sd&&(x[4]==null||x[4]===1)).map(x=>{const X=x[0]+dx,Y=x[1]+dy,t=i===0?(X-b[0])/(b[2]-b[0]):i===1?(Y-b[1])/(b[3]-b[1]):i===2?(b[2]-X)/(b[2]-b[0]):(b[3]-Y)/(b[3]-b[1]);return {t:(t-t0)/((t1-t0)||1),w:x[2]/Math.hypot(bb[0]-a[0],bb[1]-a[1])};}).filter(o=>o.t>0&&o.t<1),a,bb,z0});}}
      faces.push({top:1,d:at*1e8+5e7,pts:corn.map(([x,y])=>P(x,y,z1))});});});
  faces.sort((a,b)=>a.d-b.d);
  faces.forEach(F=>{g.beginPath();F.pts.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.closePath();if(F.top){g.fillStyle='#fbf6ee';g.fill();g.strokeStyle='#7b6f63';g.lineWidth=1.2;g.stroke();return;}
    const r=Math.round(230*F.sh),gg=Math.round(196*F.sh),bl=Math.round(184*F.sh);g.fillStyle=`rgb(${r},${gg},${bl})`;g.fill();g.strokeStyle='#7b6f63';g.lineWidth=1.2;g.stroke();
    F.wins.forEach(o=>{const t0=Math.max(0,o.t-o.w/2),t1=Math.min(1,o.t+o.w/2),at=(t,z)=>P(F.a[0]+(F.bb[0]-F.a[0])*t,F.a[1]+(F.bb[1]-F.a[1])*t,F.z0+z);g.fillStyle='rgba(120,48,40,.75)';g.beginPath();[at(t0,900),at(t1,900),at(t1,2100),at(t0,2100)].forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.closePath();g.fill();});});
  /* suns and rays */
  const top=P(0,0,L.filter(x=>x.at>=0).length*FH);const sunIcon=(s,col,label,left)=>{if(s.alt<=2)return;const [x,y]=s.pt;g.save();g.strokeStyle=col;g.setLineDash([10,8]);g.lineWidth=3;g.beginPath();g.moveTo(x,y);g.lineTo(top[0],top[1]);g.stroke();g.restore();
    g.fillStyle=col;for(let i=0;i<8;i++){const a=i/8*Math.PI*2;g.beginPath();g.moveTo(x+Math.cos(a)*26,y+Math.sin(a)*26);g.lineTo(x+Math.cos(a+0.2)*40,y+Math.sin(a+0.2)*40);g.lineTo(x+Math.cos(a-0.2)*40,y+Math.sin(a-0.2)*40);g.closePath();g.fill();}
    g.beginPath();g.arc(x,y,22,0,7);g.fill();g.fillStyle='#2a2a2a';g.font='600 16px sans-serif';g.textAlign=left?'right':'left';g.fillText(label,x+(left?-50:50),y+6);};
  sunIcon(sunAt(6,21,9),'#8f2f27','SUMMER MORNING',false);sunIcon(sunAt(6,21,15.5),'#8f2f27','SUMMER AFTERNOON',true);sunIcon(sunAt(12,21,9),'#e3a08f','WINTER MORNING',false);sunIcon(sunAt(12,21,12.3),'#e3a08f','WINTER MIDDAY',false);
  g.fillStyle='#2a2a2a';g.font='600 30px sans-serif';g.textAlign='left';g.fillText('SUN PATH',36,60);g.font='16px sans-serif';g.fillStyle='#555';g.fillText(`${p.lat!=null?(+p.lat).toFixed(4)+', '+(+p.lng).toFixed(4):'Location not set'}  ·  dark: 21 June  ·  light: 21 December`,36,88);
  return c.toDataURL('image/jpeg',0.92);}

/* ---- area chart for the area statement slide ---- */
function prAreaImg(p,W=1200,H=800){const st=prStats(p),u=p.unit;if(!st.plot&&!st.tot)return null;const [c,g]=prCanvas(W,H);g.fillStyle='#ffffff';g.fillRect(0,0,W,H);
  const rows=[['Plot',st.plot,'#e6d3c4'],['Inside setbacks',st.bArea,'#dcbfa9'],...st.fl.map(x=>[`Built-up: ${String(x.f.n||'')}`,x.bua,'#c98f72']),['Total built-up',st.tot,'#a9583a'],['Open on the plot',st.open,'#cfdcc6']].filter(r=>r[1]>0);
  const mx=Math.max(...rows.map(r=>r[1]),1),x0=300,bw=W*0.6-x0-110,bh=Math.min(54,(H*0.62)/rows.length-14);g.font='600 30px sans-serif';g.fillStyle='#1f1f1f';g.textAlign='left';g.fillText('AREAS',30,50);
  rows.forEach(([l,v,col],i)=>{const y=80+i*(bh+16);g.fillStyle='#333';g.font='24px sans-serif';g.textAlign='right';g.fillText(l.replace(/^Built-up: /,'').slice(0,20),x0-14,y+bh*0.68);g.fillStyle=col;g.fillRect(x0,y,bw*v/mx,bh);g.fillStyle='#1f1f1f';g.textAlign='left';g.font='600 24px sans-serif';g.fillText(prArea(v,u),x0+bw*v/mx+10,y+bh*0.68);});
  const ring=(cx,cy,r,val,lim,max,label,fmt)=>{g.lineWidth=r*0.28;g.strokeStyle='#e4e1da';g.beginPath();g.arc(cx,cy,r,Math.PI*0.75,Math.PI*2.25);g.stroke();const a=Math.min(1,val/max);if(lim&&val>lim&&typeof PR!=='undefined'&&PR.pos)lim=null;g.strokeStyle=lim&&val>lim?'#b23a2a':'#a9583a';g.beginPath();g.arc(cx,cy,r,Math.PI*0.75,Math.PI*(0.75+1.5*a));g.stroke();
    if(lim){const b=Math.PI*(0.75+1.5*Math.min(1,lim/max));g.strokeStyle='#1f1f1f';g.lineWidth=4;g.beginPath();g.moveTo(cx+Math.cos(b)*(r-r*0.2),cy+Math.sin(b)*(r-r*0.2));g.lineTo(cx+Math.cos(b)*(r+r*0.2),cy+Math.sin(b)*(r+r*0.2));g.stroke();}
    g.fillStyle='#1f1f1f';g.textAlign='center';g.font=`700 ${r*0.42}px sans-serif`;g.fillText(fmt(val),cx,cy+r*0.12);g.font=`${r*0.17}px sans-serif`;g.fillStyle='#555';g.fillText(label,cx,cy+r*0.45);if(lim){g.fillText(`permitted ${fmt(lim)}`,cx,cy+r*0.68);}};
  const lg=+p.perm.gc||0,lf=+p.perm.far||0;ring(W*0.83,H*0.27,H*0.19,st.gc,lg||null,100,'ground coverage',v=>Math.round(v)+'%');ring(W*0.83,H*0.74,H*0.19,st.far,lf||null,Math.max(3,lf*1.4,st.far*1.2),'FAR / FSI',v=>v.toFixed(2));
  return c.toDataURL('image/jpeg',0.92);}

/* spaces with no roof of their own: terraces, open-to-sky, courts, shafts */
const pdSky=z=>z&&(z.k==='shaft'||/TERRACE|OPEN TO SKY|\bOTS\b|COURT|SKY/i.test(String(z.n||''))||pdKind(z)==='court');
/* ---- basic elevations of the four sides, from the plans ---- */
const PR_ELEV={South:[[0,-1],[1,0]],North:[[0,1],[-1,0]],East:[[1,0],[0,1]],West:[[-1,0],[0,-1]]};   // [toward the viewer, to the viewer's right] in east/north
function prElev(p,side,W=1400,H=860){const L=prStack(p).filter(x=>x.at>=0&&x.f.rooms.some(z=>z.b));if(!L.length)return null;const [vv,uu]=PR_ELEV[side]||PR_ELEV.South,N=+p.north||0,a=prRad(-N),u=p.unit;
  const rot=(x,y)=>[x*Math.cos(a)+y*Math.sin(a),-x*Math.sin(a)+y*Math.cos(a)],U=(x,y)=>{const r=rot(x,y);return r[0]*uu[0]+r[1]*uu[1];},Dp=(x,y)=>{const r=rot(x,y);return r[0]*vv[0]+r[1]*vv[1];};
  const FH=3150,SL=150,PAR=1000,MUM=2700,PL=450,top=Math.max(...L.map(x=>x.at)),nrm=[[-1,0],[1,0],[0,-1],[0,1]],F=[];
  const cover=(at,x,y)=>{const q=L.find(o=>o.at===at);return !!q&&q.f.rooms.some(z=>z.b&&x>z.b[0]+q.dx&&x<z.b[2]+q.dx&&y>z.b[1]+q.dy&&y<z.b[3]+q.dy);};
  L.forEach(({f,at,dx,dy})=>{const z0=at*FH;f.rooms.forEach(z=>{if(!z.b)return;const b=[z.b[0]+dx,z.b[1]+dy,z.b[2]+dx,z.b[3]+dy],K=pdKind(z);
    const seg={2:[[b[0],b[1]],[b[2],b[1]]],1:[[b[2],b[1]],[b[2],b[3]]],3:[[b[2],b[3]],[b[0],b[3]]],0:[[b[0],b[3]],[b[0],b[1]]]};
    const roofHere=!cover(at+1,(b[0]+b[2])/2,(b[1]+b[3])/2),sky=pdSky(z);
    /* a wall span split where the floor above covers it: parapet only on the parts open to the sky */
    const pdUpSplit=(s0,s1,A,B,nv,at2)=>{const n=24,out=[];let cur=null;for(let i=0;i<n;i++){const t=s0+(s1-s0)*(i+0.5)/n,P=[A[0]+(B[0]-A[0])*t-nv[0]*300,A[1]+(B[1]-A[1])*t-nv[1]*300],o=!cover(at2+1,P[0],P[1]);if(!cur||cur[2]!==o){cur=[s0+(s1-s0)*i/n,0,o];out.push(cur);}cur[1]=s0+(s1-s0)*(i+1)/n;}return out;};
    for(const sd of [0,1,2,3]){const n=rot(...nrm[sd]);if(n[0]*vv[0]+n[1]*vv[1]<0.3)continue;const [A,B]=seg[sd];
      const fs=Math.abs((()=>{const L0=Math.hypot(B[0]-A[0],B[1]-A[1])||1,r=rot((B[0]-A[0])/L0,(B[1]-A[1])/L0);return r[0]*uu[0]+r[1]*uu[1];})())||1;
      for(const [s0,s1] of pdOpenSpans(f,z,sd))for(const [t0,t1,par] of pdUpSplit(s0,s1,A,B,nrm[sd],at)){const P0=[A[0]+(B[0]-A[0])*t0,A[1]+(B[1]-A[1])*t0],P1=[A[0]+(B[0]-A[0])*t1,A[1]+(B[1]-A[1])*t1],ua=U(...P0),ub=U(...P1),mid=[(P0[0]+P1[0])/2,(P0[1]+P1[1])/2];
        const op=[];(z.win||[]).forEach(w=>{if(w[3]!==sd||w[4]===0)return;const X=w[0]+dx,Y=w[1]+dy,c=U(X,Y);if(c<Math.min(ua,ub)-50||c>Math.max(ua,ub)+50)return;const wet=['toilet','utility'].includes(K);const sill=w[5]>=0&&w[5]!=null?w[5]:wet?1500:900;op.push({k:'w',c,w:w[2]*fs,h0:Math.min(sill,2000),h1:2100});});
        pdDoors(z).filter(d=>d.sd===sd).forEach(d=>{const X=d.at[0]+dx,Y=d.at[1]+dy;if(f.rooms.some(q=>q!==z&&q.b&&d.at[0]>=q.b[0]-350&&d.at[0]<=q.b[2]+350&&d.at[1]>=q.b[1]-350&&d.at[1]<=q.b[3]+350))return;const c=U(X,Y);op.push({k:d.w>1500||K==='shop'?'s':'d',c,w:d.w*fs,h0:0,h1:d.w>1500?2700:2100});});
        const e0=t0<=s0+1e-6?120*fs:0,e1=t1>=s1-1e-6?120*fs:0,lo=Math.min(ua,ub)-(ua<=ub?e0:e1),hi=Math.max(ua,ub)+(ua<=ub?e1:e0);F.push(sky?{u0:lo,u1:hi,z0,z1:z0+150,d:Dp(...mid),op:[],par:1}:{u0:lo,u1:hi,z0,z1:z0+FH,d:Dp(...mid),op,par});}}
    /* staircase and lift headroom on the roof */
    if(!sky&&roofHere&&(K==='stair'||K==='lift')){const cs=[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]],us=cs.map(c=>U(...c)),ds=cs.map(c=>Dp(...c));F.push({u0:Math.min(...us),u1:Math.max(...us),z0:z0+FH,z1:z0+FH+MUM+SL,d:Math.max(...ds),op:[],mum:1});}});});
  if(!F.length)return null;
  const u0=Math.min(...F.map(q=>q.u0)),u1=Math.max(...F.map(q=>q.u1)),zt=Math.max(...F.map(q=>q.z1+(q.par?PAR:0))),dmin=Math.min(...F.map(q=>q.d)),dmax=Math.max(...F.map(q=>q.d));
  const [c,g]=prCanvas(W,H);g.fillStyle='#ffffff';g.fillRect(0,0,W,H);const padL=150,padR=210,padT=70,padB=130,sc=Math.min((W-padL-padR)/((u1-u0)||1),(H-padT-padB)/(zt+PL)),X=v=>padL+(v-u0)*sc+((W-padL-padR)-(u1-u0)*sc)/2,Y=zz=>H-padB-(zz+PL)*sc;
  /* ground and plinth */
  g.fillStyle='#d9d2c4';g.fillRect(X(u0)-20,Y(0),(u1-u0)*sc+40,PL*sc);g.strokeStyle='#3a3a3a';g.lineWidth=1.2;g.strokeRect(X(u0)-20,Y(0),(u1-u0)*sc+40,PL*sc);
  g.strokeStyle='#222';g.lineWidth=3;g.beginPath();g.moveTo(X(u0)-90,Y(-PL));g.lineTo(X(u1)+90,Y(-PL));g.stroke();g.strokeStyle='#8a8172';g.lineWidth=1;for(let x=X(u0)-90;x<X(u1)+90;x+=14){g.beginPath();g.moveTo(x,Y(-PL));g.lineTo(x-10,Y(-PL)+10);g.stroke();}
  F.sort((a,b)=>a.d-b.d).forEach(q=>{const k=dmax>dmin?(q.d-dmin)/(dmax-dmin):1,sh=Math.round(214+28*k),col=`rgb(${sh},${sh-6},${sh-18})`,x0=X(q.u0),x1=X(q.u1),w=x1-x0;if(w<1)return;
    const yb=Y(q.z0),yt=Y(q.z1);g.fillStyle=col;g.fillRect(x0-0.8,yt,w+1.6,yb-yt);
    /* floor slab band */
    g.fillStyle=`rgb(${sh-30},${sh-36},${sh-46})`;g.fillRect(x0-0.8,yt,w+1.6,SL*sc);
    q.op.forEach(o=>{const a0=X(o.c-o.w/2),a1=X(o.c+o.w/2),h0=Y(q.z0+o.h0),h1=Y(q.z0+o.h1);if(o.k==='w'){g.fillStyle='#7f9db3';g.fillRect(a0,h1,a1-a0,h0-h1);g.strokeStyle='#2b2b2b';g.lineWidth=1.4;g.strokeRect(a0,h1,a1-a0,h0-h1);g.beginPath();g.moveTo((a0+a1)/2,h1);g.lineTo((a0+a1)/2,h0);g.stroke();g.fillStyle='#5d5d5d';g.fillRect(a0-4,h1-5,a1-a0+8,5);}
      else if(o.k==='s'){g.fillStyle='#b9b9b4';g.fillRect(a0,h1,a1-a0,h0-h1);g.strokeStyle='#5d5d5d';g.lineWidth=1;for(let y=h1+5;y<h0;y+=6){g.beginPath();g.moveTo(a0,y);g.lineTo(a1,y);g.stroke();}g.strokeRect(a0,h1,a1-a0,h0-h1);}
      else{g.fillStyle='#8c6d4f';g.fillRect(a0,h1,a1-a0,h0-h1);g.strokeStyle='#2b2b2b';g.lineWidth=1.4;g.strokeRect(a0,h1,a1-a0,h0-h1);}});
    if(q.par){const yp=Y(q.z1+PAR);g.fillStyle=col;g.fillRect(x0-0.8,yp,w+1.6,yt-yp);g.fillStyle='#8f877a';g.fillRect(x0-3,yp-5,w+6,6);}
    /* outline: top and bottom always; a side only where the wall steps back or ends (no seam between rooms on one wall line) */
    const yT=q.par?Y(q.z1+PAR):yt,joint=(uu)=>F.some(o=>o!==q&&!o.mum===!q.mum&&o.z0===q.z0&&Math.abs(o.d-q.d)<300&&(Math.abs(o.u0-uu)<80||Math.abs(o.u1-uu)<80));
    g.strokeStyle='rgba(40,40,40,.7)';g.lineWidth=1.2;g.beginPath();g.moveTo(x0,yT);g.lineTo(x1,yT);g.moveTo(x0,yb);g.lineTo(x1,yb);if(!joint(q.u0)){g.moveTo(x0,yT);g.lineTo(x0,yb);}if(!joint(q.u1)){g.moveTo(x1,yT);g.lineTo(x1,yb);}g.stroke();});
  /* levels on the right */
  const lv=[[0,'GL / FFL']].concat([...new Set(F.filter(q=>!q.mum).map(q=>q.z1))].sort((a,b)=>a-b).map(z=>[z,z===Math.max(...F.filter(q=>!q.mum).map(q=>q.z1))?'TERRACE':'SLAB'])),xr=X(u1)+40;
  g.font='15px sans-serif';g.textAlign='left';lv.forEach(([zz,t])=>{const y=Y(zz);g.strokeStyle='#555';g.lineWidth=1;g.setLineDash([5,4]);g.beginPath();g.moveTo(X(u1)+8,y);g.lineTo(xr+20,y);g.stroke();g.setLineDash([]);g.fillStyle='#222';g.beginPath();g.moveTo(xr+20,y);g.lineTo(xr+30,y-8);g.lineTo(xr+10,y-8);g.closePath();g.fill();g.fillText(`${t} +${prLen(zz,u)}`,xr+36,y+5);});
  /* overall height on the left */
  const xl=X(u0)-60;g.strokeStyle='#333';g.lineWidth=1.2;g.beginPath();g.moveTo(xl,Y(0));g.lineTo(xl,Y(zt));g.moveTo(xl-8,Y(0));g.lineTo(xl+8,Y(0));g.moveTo(xl-8,Y(zt));g.lineTo(xl+8,Y(zt));g.stroke();g.save();g.translate(xl-10,(Y(0)+Y(zt))/2);g.rotate(-Math.PI/2);g.textAlign='center';g.fillStyle='#222';g.font='15px sans-serif';g.fillText(prLen(zt,u),0,0);g.restore();
  g.fillStyle='#1f1f1f';g.textAlign='center';g.font='600 26px Georgia,"Times New Roman",serif';g.fillText(`${side.toUpperCase()} ELEVATION`,W/2,H-62);g.font='15px sans-serif';g.fillStyle='#666';g.fillText(`Seen from the ${side.toLowerCase()} · floor to floor ${prLen(FH,u)}, parapet ${prLen(PAR,u)} (assumed)`,W/2,H-36);
  return c.toDataURL('image/jpeg',0.92);}

/* ---- the architect's own drawing, from the DWG lines of a Drawing check, coloured room by room ---- */
const PD_ROOMC={bed:'#e8d3b1',toilet:'#d6e2ea',kitchen:'#e6dcc8',utility:'#e6dcc8',store:'#e6dcc8',pooja:'#efd9a8',open:'#d5e5c9',court:'#d5e5c9',stair:'#e1ddd4',lift:'#e1ddd4',living:'#efe6d6',dining:'#efe6d6',study:'#e8dfcf',pass:'#f1ede6',parking:'#e4e0d8',shop:'#efe6d6'};
const pdArea=p=>{let s=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];s+=a[0]*b[1]-b[0]*a[1];}return Math.abs(s)/2e6;};
function pdLines(prims,rooms,opt){opt=opt||{};const R=(rooms||[]).filter(z=>z&&z.b);if(!prims||!prims.length||!R.length)return null;
  const TXT=/^(TEXT|PDF.*|DEFPOINTS)$/i,HAT=/HATCH/i,TREE=/ARBOL|TREE|PLANT|SHRUB|LANDSC|LIQUIDAMBAR|GRASS|PALM/i,WALL=/WALL|SILL|COL/i;
  /* the box: the rooms, plus the garden, parking and setbacks around them, without the title block */
  const rb=[Math.min(...R.map(z=>z.b[0])),Math.min(...R.map(z=>z.b[1])),Math.max(...R.map(z=>z.b[2])),Math.max(...R.map(z=>z.b[3]))],m=Math.max(3000,0.35*Math.max(rb[2]-rb[0],rb[3]-rb[1]));
  /* only what is joined to the plan (a garden, parking, the compound wall): a 1 m grid grown out from the rooms, so a next plan or the title block nearby stays out */
  const G=1000,cell=new Set(),key=(i,j)=>i+','+j;let np=0;prims.forEach(o=>{if(TXT.test(o.l||'')||!o.p)return;o.p.forEach(q=>{if(q[0]>rb[0]-m&&q[0]<rb[2]+m&&q[1]>rb[1]-m&&q[1]<rb[3]+m){cell.add(key(Math.floor(q[0]/G),Math.floor(q[1]/G)));np++;}});});
  if(np<20)return null;const seen=new Set(),Q=[];for(let i=Math.floor(rb[0]/G);i<=Math.floor(rb[2]/G);i++)for(let j=Math.floor(rb[1]/G);j<=Math.floor(rb[3]/G);j++){seen.add(key(i,j));Q.push([i,j]);}
  let bx=[rb[0],rb[1],rb[2],rb[3]];while(Q.length){const [i,j]=Q.pop();for(let a=-2;a<=2;a++)for(let d=-2;d<=2;d++){const k=key(i+a,j+d);if(seen.has(k)||!cell.has(k))continue;const x=(i+a)*G,y=(j+d)*G;if(x<rb[0]-m||x>rb[2]+m||y<rb[1]-m||y>rb[3]+m)continue;seen.add(k);Q.push([i+a,j+d]);bx=[Math.min(bx[0],x),Math.min(bx[1],y),Math.max(bx[2],x+G),Math.max(bx[3],y+G)];}}
  const pad=2200,b=[bx[0]-pad,bx[1]-pad,bx[2]+pad,bx[3]+pad],bw=b[2]-b[0],bh=b[3]-b[1];
  const MX=opt.max||2400,s=MX/Math.max(bw,bh),W=Math.max(200,Math.round(bw*s)),H=Math.max(200,Math.round(bh*s)),[c,g]=prCanvas(W,H),X=x=>(x-b[0])*s,Y=y=>H-(y-b[1])*s;
  const inBox=q=>q[0]>=b[0]&&q[0]<=b[2]&&q[1]>=b[1]&&q[1]<=b[3],cnt={};let nL=0;prims.forEach(o=>{if(o.k==='L'){cnt[o.l]=(cnt[o.l]||0)+1;nL++;}});
  g.fillStyle='#ffffff';g.fillRect(0,0,W,H);g.beginPath();g.rect(0,0,W,H);g.clip();
  /* floor finishes from the drawing's hatches, then the rooms in colour */
  prims.forEach(o=>{if(o.k!=='H'||!o.p||o.p.length<3||!o.p.some(inBox))return;const A=pdArea(o.p);if(WALL.test(o.l||''))return;if(!(HAT.test(o.l||'')||/FLOOR/i.test(o.l||'')))return;
    g.fillStyle=/FLOOR/i.test(o.l)?'#ece6db':'#dcd6cb';g.globalAlpha=0.8;g.beginPath();o.p.forEach((q,i)=>i?g.lineTo(X(q[0]),Y(q[1])):g.moveTo(X(q[0]),Y(q[1])));g.closePath();g.fill();g.globalAlpha=1;});
  R.forEach(z=>{g.fillStyle=PD_ROOMC[pdKind(z)]||'#efe6d6';g.fillRect(X(z.b[0]),Y(z.b[3]),(z.b[2]-z.b[0])*s,(z.b[3]-z.b[1])*s);});
  const path=(p,close)=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(X(q[0]),Y(q[1])):g.moveTo(X(q[0]),Y(q[1])));if(close)g.closePath();};
  prims.forEach(o=>{const l=o.l||'';if(TXT.test(l))return;const tree=TREE.test(l);
    if(o.k==='H'){if(!o.p||o.p.length<3||!o.p.some(inBox))return;if(WALL.test(l)&&pdArea(o.p)<3){g.fillStyle='#1b1b1b';path(o.p,1);g.fill();}return;}
    if(o.k==='L'||o.k==='P'){if(!o.p||!o.p.some(inBox))return;if(o.k==='L'&&(HAT.test(l)||!tree&&!/WALL/i.test(l)&&cnt[l]>20000&&cnt[l]>0.6*nL))return;
      if(o.k==='P'&&o.c&&/WALL/i.test(l)&&pdArea(o.p)<6){g.fillStyle='#1b1b1b';path(o.p,1);g.fill();return;}
      g.strokeStyle=tree?'#7aa36a':'#1f1f1f';g.lineWidth=tree?0.5:(/WALL/i.test(l)?1.4:0.8);path(o.p,o.k==='P'&&o.c);g.stroke();return;}
    if(o.k==='A'&&o.s&&o.t&&inBox([o.x,o.y])){const a0=Math.atan2(o.s[1]-o.y,o.s[0]-o.x),a1=Math.atan2(o.t[1]-o.y,o.t[0]-o.x);let d=a1-a0;while(d<=-Math.PI)d+=2*Math.PI;while(d>Math.PI)d-=2*Math.PI;if(Math.abs(Math.abs(d)-Math.abs(o.sw||d))>0.2)d=d>0?d-2*Math.PI:d+2*Math.PI;
      g.strokeStyle=tree?'#7aa36a':'#3a3a3a';g.lineWidth=0.8;g.beginPath();g.arc(X(o.x),Y(o.y),o.r*s,-a0,-a0-d,d>0);g.stroke();return;}
    if(o.k==='C'&&inBox([o.x,o.y])){g.strokeStyle=tree?'#7aa36a':'#3a3a3a';g.lineWidth=0.8;g.beginPath();g.arc(X(o.x),Y(o.y),Math.max(1,(o.r||100)*s),0,2*Math.PI);g.stroke();}});
  /* the drawing's own room names and sizes, made readable */
  prims.forEach(o=>{if(o.k!=='T'||!o.s||!inBox([o.x,o.y])||/^(PDF.*|DEFPOINTS)$/i.test(o.l||''))return;const t=String(o.s);if(/SLAB AREA|SITE AREA|LAYOUT|DRAWING|SCALE|\bMRS?\.|RESIDENTIAL|CLIENT|PROJECT|\bDATE\b|ARCHITECT|CHKD|\bREV\b|NOTES?:/i.test(t))return;
    const fs=Math.max(11,Math.min(30,(o.h||150)*s*1.7)),L=t.split('\n').map(x=>x.trim()).filter(Boolean),tw=(o.h||150)*0.7*Math.max(...L.map(x=>x.length)),tx=o.x-(o.mc===1?tw/2:o.mc===2?tw:0)+tw/2,ty=L.length>1?o.y:o.y+(o.h||150)/2;g.textAlign='center';L.forEach((ln,k)=>{g.font=`${k?'':'600 '}${fs}px Arial,"Noto Sans Telugu","Nirmala UI",sans-serif`;g.fillStyle='rgba(255,255,255,.7)';const w=g.measureText(ln).width;g.fillRect(X(tx)-w/2-3,Y(ty)+(k-(L.length-1)/2)*fs*1.15-fs*0.85,w+6,fs*1.1);g.fillStyle='#1d1d1d';g.fillText(ln,X(tx),Y(ty)+(k-(L.length-1)/2)*fs*1.15);});});
  return {u:c.toDataURL('image/jpeg',0.9),b};}
