/* ================= BuildMitr — Design presentation =================
   A pitch deck for a house design, made from the plot (Google Maps pin, size, setbacks, road) and the floor plans:
   · plans from a Drawing check report kept on this device (rooms, windows and doors read from the DWG), or typed rooms with a PDF / photo of each plan
   · site location map, sun path, wind rose (a year of real wind for the location from Open-Meteo, or the city's usual wind)
   · area statement, floor plan statement, zoning and circulation, sun and air for each room, a written description
   · walls raised in 3D from the plan (three.js), with snapshots for the slides
   · A3 landscape PDF, PowerPoint, and a copy saved in the project's Drawings library (sub-folder "Design presentations") to share with the guest link
   Everything typed is kept on the project record (pres); plan pictures stay on this device. */
const PR={pid:'',tab:'site',mbusy:'',wbusy:false,wind:null,imgs:{},three:null,snaps:null,draft:null,ic:{},gen:0,demoT:0};
const PR_DIRS=['North','North-east','East','South-east','South','South-west','West','North-west'];
const PR_NUP=[[0,'Up'],[45,'Up and right'],[90,'Right'],[135,'Down and right'],[180,'Down'],[225,'Down and left'],[270,'Left'],[315,'Up and left']];
const PR_ZONE={pub:['Public','#f4c98b'],semi:['Semi-private','#cfe3a6'],priv:['Private','#a9c8ef'],serv:['Service','#d9c7e8'],circ:['Circulation','#e6e1d6'],open:['Open / balcony','#bfe6dd']};
const PR_ZK={living:'pub',dining:'pub',drawing:'pub',foyer:'pub',sitout:'pub',kitchen:'semi',study:'semi',pooja:'semi',family:'semi',bed:'priv',wet:'serv',store:'serv',utility:'serv',wash:'serv',pass:'circ',stair:'circ',lift:'circ',lobby:'circ',open:'open',balcony:'open',terrace:'open'};
const prP=()=>PR.pid&&typeof proj==='function'?proj(PR.pid):null;
/* the latest edits live in PR.draft until saved, so a sync from the server or a slow save never undoes newer typing */
const prD=()=>{const p=prP(),src=PR.draft&&PR.draft.pid===PR.pid?PR.draft.d:(p&&p.pres)||{};const o=Object.assign({title:'',client:'',link:'',lat:null,lng:null,unit:'ft',pl:'',pw:'',road:'East',roadW:'',north:0,desc:{},hi:''},src);
  o.sb=Object.assign({f:'',r:'',l:'',s:''},src.sb||{});o.perm=Object.assign({gc:'',far:''},src.perm||{});o.floors=Array.isArray(src.floors)?src.floors.filter(f=>f&&Array.isArray(f.rooms)):[];o.unit=o.unit==='m'?'m':'ft';o.north=prMod(+o.north||0,360);
  if(!(isFinite(+o.lat)&&isFinite(+o.lng)&&o.lat!==null&&o.lat!==''&&o.lng!==null&&o.lng!==''))o.lat=o.lng=null;else{o.lat=+o.lat;o.lng=+o.lng;}if(!PR_DIRS.includes(o.road))o.road='East';return o;};
const prCan=()=>typeof CANW!=='undefined'&&CANW&&(typeof canEditView!=='function'||canEditView('documents'))&&!S.demo;
const prMod=(a,n)=>((a%n)+n)%n,prRad=a=>a*Math.PI/180,prDeg=a=>a*180/Math.PI;
const prCl=s=>String(s==null?'':s).replace(/[×]/g,'x').replace(/[–—]/g,'-').replace(/²/g,'2').replace(/[’‘]/g,"'").replace(/[“”]/g,'"').replace(/·/g,'-').replace(/°/g,' deg').replace(/[^\x09\x0a\x20-\x7e\xa1-\xff]/g,'');
const prDirOf=az=>PR_DIRS[Math.round(prMod(az,360)/45)%8];

/* ---------- units: inch drawings in feet and inches, mm drawings in metres; never mixed ---------- */
const prFt=mm=>{const t=Math.round(mm/25.4);const f=Math.floor(t/12),i=t-f*12;return `${f}'${i}"`;};
const prLen=(mm,u)=>u==='m'?(mm/1000).toFixed(2)+' m':prFt(mm);
const prArea=(mm2,u)=>u==='m'?(mm2/1e6).toLocaleString('en-IN',{maximumFractionDigits:1})+' sq.m':Math.round(mm2/92903.04).toLocaleString('en-IN')+' sq.ft';
const prIn=(v,u)=>{const s=String(v||'').replace(/[’‘′`´]/g,"'").replace(/[”“″]|''/g,'"').replace(/,/g,'.').trim();if(!s)return 0;if(u==='m'){if(/['"]|ft|in/i.test(s))return 0;const n=parseFloat(s);return isFinite(n)&&/^\d/.test(s)?n*1000:0;}
  let m=s.match(/^(\d+(?:\.\d+)?)\s*(?:"|in|inch|inches)$/i);if(m)return parseFloat(m[1])*25.4;
  m=s.match(/^(\d+(?:\.\d+)?)\s*(?:'|ft|feet)?\s*(?:-?\s*(\d+(?:\.\d+)?)\s*(?:"|in|inch|inches)?)?$/i);if(!m)return 0;return (parseFloat(m[1])*12+(m[2]?parseFloat(m[2]):0))*25.4;};

/* ---------- Google Maps pin ---------- */
function prPin(t){t=String(t||'').trim();try{t=decodeURIComponent(t);}catch(_){}if(!t)return null;const nums=(a,b)=>{a=+a;b=+b;return isFinite(a)&&isFinite(b)&&Math.abs(a)<=90&&Math.abs(b)<=180&&(a||b)?{lat:a,lng:b}:null;};let m;
  if((m=t.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/)))return nums(m[1],m[2]);
  if((m=t.match(/[?&](?:q|query|ll|destination|center)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/)))return nums(m[1],m[2]);
  if((m=t.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/)))return nums(m[1],m[2]);
  if((m=t.match(/^\s*(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)\s*$/)))return nums(m[1],m[2]);
  if((m=t.match(/(\d+)°\s*(\d+)'\s*([\d.]+)"?\s*([NS])[ ,]+(\d+)°\s*(\d+)'\s*([\d.]+)"?\s*([EW])/i))){const a=(+m[1]+m[2]/60+m[3]/3600)*(/s/i.test(m[4])?-1:1),b=(+m[5]+m[6]/60+m[7]/3600)*(/w/i.test(m[8])?-1:1);return nums(a,b);}
  return null;}

/* ---------- sun position (NOAA) ---------- */
function prSun(lat,lng,date){const d=new Date(date),jd=d.getTime()/864e5+2440587.5,T=(jd-2451545)/36525;
  const L0=prMod(280.46646+T*(36000.76983+T*0.0003032),360),M=357.52911+T*(35999.05029-0.0001537*T),e=0.016708634-T*(0.000042037+0.0000001267*T);
  const C=Math.sin(prRad(M))*(1.914602-T*(0.004817+0.000014*T))+Math.sin(prRad(2*M))*(0.019993-0.000101*T)+Math.sin(prRad(3*M))*0.000289;
  const lam=L0+C-0.00569-0.00478*Math.sin(prRad(125.04-1934.136*T)),eps=23+(26+(21.448-T*(46.815+T*(0.00059-T*0.001813)))/60)/60+0.00256*Math.cos(prRad(125.04-1934.136*T));
  const dec=prDeg(Math.asin(Math.sin(prRad(eps))*Math.sin(prRad(lam)))),y=Math.tan(prRad(eps/2))**2;
  const eq=4*prDeg(y*Math.sin(2*prRad(L0))-2*e*Math.sin(prRad(M))+4*e*y*Math.sin(prRad(M))*Math.cos(2*prRad(L0))-0.5*y*y*Math.sin(4*prRad(L0))-1.25*e*e*Math.sin(2*prRad(M)));
  const utcMin=d.getUTCHours()*60+d.getUTCMinutes()+d.getUTCSeconds()/60,tst=prMod(utcMin+eq+4*lng,1440),ha=tst/4<0?tst/4+180:tst/4-180;
  const zen=prDeg(Math.acos(Math.max(-1,Math.min(1,Math.sin(prRad(lat))*Math.sin(prRad(dec))+Math.cos(prRad(lat))*Math.cos(prRad(dec))*Math.cos(prRad(ha))))));
  let az=prDeg(Math.atan2(Math.sin(prRad(ha)),Math.cos(prRad(ha))*Math.sin(prRad(lat))-Math.tan(prRad(dec))*Math.cos(prRad(lat))))+180;
  return {alt:90-zen,az:prMod(az,360),dec};}
/* local solar day in India time (IST, +5:30) */
const prAt=(y,mo,da,h,mi)=>Date.UTC(y,mo-1,da,h,mi)-330*6e4;
const PR_DAYS=[[6,21,'21 June','#e2541b'],[3,21,'21 March / 23 Sept','#d99a1c'],[12,21,'21 December','#2f6db5']];
function prPath(lat,lng,mo,da){const y=new Date().getFullYear(),P=[];for(let m=4*60;m<=20*60;m+=10){const s=prSun(lat,lng,prAt(y,mo,da,Math.floor(m/60),m%60));if(s.alt>-1)P.push({...s,h:m/60});}return P;}

/* ---------- wind: a year of daily dominant wind from Open-Meteo, else the city's usual wind ---------- */
async function prWindGet(lat,lng){const y=new Date().getFullYear()-1,u=`https://archive-api.open-meteo.com/v1/archive?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}&start_date=${y}-01-01&end_date=${y}-12-31&daily=wind_direction_10m_dominant,wind_speed_10m_max&timezone=Asia%2FKolkata`;
  const ac=typeof AbortController==='function'?new AbortController():null,tm=setTimeout(()=>ac&&ac.abort(),15000);let r;try{r=await fetch(u,ac?{signal:ac.signal}:{});}finally{clearTimeout(tm);}if(!r.ok)throw new Error('Wind data is not available right now');const j=await r.json(),T=j.daily&&j.daily.time||[],Dd=j.daily.wind_direction_10m_dominant||[],Ss=j.daily.wind_speed_10m_max||[];
  const rose=Array(16).fill(0),sea={summer:[0,0,0,0],monsoon:[0,0,0,0],winter:[0,0,0,0]};let n=0;
  T.forEach((t,i)=>{const d=Dd[i],s=Ss[i];if(d==null||s==null)return;n++;rose[Math.round(prMod(d,360)/22.5)%16]+=1;const mo=+t.slice(5,7),k=mo>=3&&mo<=5?'summer':mo>=6&&mo<=9?'monsoon':mo>=11||mo<=2?'winter':null;if(!k)return;const q=sea[k];q[0]+=Math.sin(prRad(d))*s;q[1]+=Math.cos(prRad(d))*s;q[2]+=s;q[3]++;});
  if(n<200)throw new Error('Not enough wind data for this place');
  const S={};Object.entries(sea).forEach(([k,q])=>{if(q[3])S[k]={from:Math.round(prMod(prDeg(Math.atan2(q[0],q[1])),360)),kmh:Math.round(q[2]/q[3]*10)/10};});
  return {src:`Open-Meteo, daily wind for ${y} (ERA5)`,year:y,rose:rose.map(v=>Math.round(v/n*1000)/10),season:S,at:Date.now()};}
function prWindCity(lat,lng){const C=(typeof DCE==='object'&&DCE.CITY)||{hyd:['Hyderabad',17.4,78.5,247.5,2.9]};let best=null,bd=1e9;Object.values(C).forEach(c=>{const d=(c[1]-lat)**2+(c[2]-lng)**2;if(d<bd){bd=d;best=c;}});
  const from=best?best[3]:247.5;return {src:`Estimate: usual summer wind for ${best?best[0]:'the region'} (online data could not be reached)`,fallback:1,rose:null,season:{summer:{from,kmh:null,avg:Math.round((best?best[4]:3)*3.6*10)/10}},at:Date.now()};}

/* ---------- rooms ---------- */
function prZone(z){if(/SHOP|SHUTTER|SHOWROOM|RETAIL|RECEPTION/i.test(String(z.n||'')))return 'pub';if(PR_ZK[z.k])return PR_ZK[z.k];const n=String(z.n||'').toUpperCase();const t=String(z.n||'');
  if(/పడక|బెడ్/.test(t))return 'priv';if(/హాల్|లివింగ్|ఫోయర్|వరండా|పోర్టికో/.test(t))return 'pub';if(/వంట|కిచెన్|భోజన|డైనింగ్|పూజ|స్టడీ/.test(t))return 'semi';if(/టాయిలెట్|స్నాన|బాత్|స్టోర్|యుటిలిటీ/.test(t))return 'serv';if(/మెట్లు|లిఫ్ట్|లాబీ/.test(t))return 'circ';if(/బాల్కనీ|టెర్రస్|పార్కింగ్|తోట/.test(t))return 'open';
  if(/LIVING|HALL|DRAWING|FOYER|ENTRANCE|PORCH|SIT ?OUT|LOUNGE|RECEPTION|SHOP|SHUTTER|SHOWROOM|RETAIL/.test(n))return 'pub';if(/LABOU?R|STAFF|DORM/.test(n))return 'priv';if(/DINING|KITCHEN|STUDY|POOJA|PUJA|FAMILY|OFFICE/.test(n))return 'semi';if(/BED|MASTER|GUEST|KIDS/.test(n))return 'priv';
  if(/TOILET|BATH|WASH|\bW\.?C\b|UTILITY|STORE|LAUNDRY|DRESS|JANITOR/.test(n))return 'serv';if(/STAIR|LIFT|LOBBY|PASSAGE|CORRIDOR|PASS/.test(n))return 'circ';if(/BALCONY|TERRACE|OPEN|DECK|GARDEN|LAWN|PARKING|SIT/.test(n))return 'open';return 'semi';}
const prRm=z=>({n:String(z.n||'Room').slice(0,40),k:z.k||'',b:z.b.map(Math.round),win:(z.win||[]).filter(w=>w&&isFinite(w.x)).slice(0,12).map(w=>[Math.round(w.x),Math.round(w.y),Math.round(w.w||900),w.sd|0,['out','open','gap','utility','balcony','terrace'].includes(w.tk)?1:w.tk==='shaft'?2:0,w.sill==null?-1:Math.round(w.sill)]),dr:(z.dr||[]).filter(d=>d&&isFinite(d.x)).slice(0,8).map(d=>[Math.round(d.x),Math.round(d.y),Math.round(d.w||900)])});
const prRw=z=>z.b[2]-z.b[0],prRh=z=>z.b[3]-z.b[1];
function prFace(z,sd,north){const FACE=[270,90,180,0];return prMod(FACE[sd]-north,360);}
/* outside windows of a room by compass direction */
function prWinDirs(z,north){const s=new Set();(z.win||[]).forEach(w=>{if(w[4]===1)s.add(prDirOf(prFace(z,w[3],north)));});return [...s];}
/* compass position of a room inside its floor */
function prWhere(z,F,north){const B=prBox(F);if(!B)return '';const cx=(z.b[0]+z.b[2])/2-(B[0]+B[2])/2,cy=(z.b[1]+z.b[3])/2-(B[1]+B[3])/2,W=(B[2]-B[0])/2||1,H=(B[3]-B[1])/2||1;
  if(Math.abs(cx)/W<0.22&&Math.abs(cy)/H<0.22)return 'centre';const sheet=prMod(prDeg(Math.atan2(cx,cy)),360);return prDirOf(sheet-north).toLowerCase();}
function prBox(F){const R=(F&&F.rooms)||[];if(!R.length||!R[0].b)return null;const b=[1/0,1/0,-1/0,-1/0];R.forEach(z=>{b[0]=Math.min(b[0],z.b[0]);b[1]=Math.min(b[1],z.b[1]);b[2]=Math.max(b[2],z.b[2]);b[3]=Math.max(b[3],z.b[3]);});return b;}
/* built-up area: rooms grown by half a wall and joined on a 100 mm grid, plus the outer half of the outside walls */
function prBua(F){if(F.bua)return +F.bua;const R=(F.rooms||[]).filter(z=>z.b);if(!R.length)return prCarpet(F,PR.u||'ft')*1.12;
  const B=prBox(F),g=50,c=115,nx=Math.ceil((B[2]-B[0]+4*c)/g)+2,ny=Math.ceil((B[3]-B[1]+4*c)/g)+2;if(nx*ny>6e6)return R.reduce((s,z)=>s+prRw(z)*prRh(z),0)*1.15;const A=new Uint8Array(nx*ny);
  R.forEach(z=>{const x0=Math.floor((z.b[0]-c-B[0]+2*c)/g),x1=Math.ceil((z.b[2]+c-B[0]+2*c)/g),y0=Math.floor((z.b[1]-c-B[1]+2*c)/g),y1=Math.ceil((z.b[3]+c-B[1]+2*c)/g);for(let y=Math.max(0,y0);y<Math.min(ny,y1);y++)for(let x=Math.max(0,x0);x<Math.min(nx,x1);x++)A[y*nx+x]=1;});
  let n=0,edge=0;for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)if(A[y*nx+x]){n++;if(!A[y*nx+x-1]||!A[y*nx+x+1]||!A[(y-1)*nx+x]||!A[(y+1)*nx+x])edge++;}return n*g*g+edge*g*c;}
const prCarpet=(F,u)=>(F.rooms||[]).reduce((s,z)=>s+(z.b?prRw(z)*prRh(z):(prIn(z.L,u)||0)*(prIn(z.W,u)||0)),0);
/* circulation: rooms joined where a door sits on both; walked from the entrance */
function prGraph(F){const R=(F.rooms||[]).filter(z=>z.b),E=[],near=(z,x,y,t)=>x>=z.b[0]-t&&x<=z.b[2]+t&&y>=z.b[1]-t&&y<=z.b[3]+t;const doors=[];R.forEach((z,i)=>(z.dr||[]).forEach(d=>doors.push([i,d])));
  const seen=new Set();doors.forEach(([i,d])=>{const by=R.map((z,j)=>j).filter(j=>near(R[j],d[0],d[1],350));by.forEach(j=>{if(j===i)return;const k=Math.min(i,j)+'-'+Math.max(i,j);if(!seen.has(k)){seen.add(k);E.push([i,j,d]);}});if(by.length===1)R[i]._out=d;});
  const pick=R.findIndex(z=>/ENTRANCE|FOYER|PORCH|SIT ?OUT/i.test(z.n)&&z._out)>=0?R.findIndex(z=>/ENTRANCE|FOYER|PORCH|SIT ?OUT/i.test(z.n)&&z._out):R.findIndex(z=>z._out&&['pub','circ'].includes(prZone(z)));
  const st=pick>=0?pick:Math.max(0,R.findIndex(z=>prZone(z)==='pub'));const T=[],q=[st],vis=new Set([st]);while(q.length){const a=q.shift();E.filter(e=>e[0]===a||e[1]===a).forEach(e=>{const b=e[0]===a?e[1]:e[0];if(!vis.has(b)){vis.add(b);T.push([a,b,e[2]]);q.push(b);}});}
  const inDoor=R[st]&&R[st]._out||null;R.forEach(z=>delete z._out);return {R,E,T,start:st,reach:vis,inDoor};}

/* ---------- the page ---------- */
function vDpres(){if(S.proj==='all'||!S.proj||!proj(S.proj))return header('Design presentation')+`<div class="box hero-empty">${ico('layers')}<h2>Pick a project at the top</h2><p>The presentation is made for one project: its plot, location and floor plans.</p></div>`;
  if(PR.pid!==S.proj){if(PR.draft&&PR.draft.pid===PR.pid){clearTimeout(PR_T);prSave(PR.draft.d,null,false);}prDispose();PR.pid=S.proj;PR.snaps=null;PR.wind=null;PR.ic={};PR.draft=null;prImgLoad();}
  const p=prD(),can=prCan();PR.u=p.unit;
  const tabs=[['site','Site & location'],['plans','Floor plans'],['analysis','Sun, wind & statements'],['view3d','3D'],['make','Make the presentation']];
  return header('Design presentation',`<span class="code">${esc(pname(PR.pid))}</span>`)+`<div class="box pr-bar"><div class="fchips" role="tablist">${tabs.map(([k,l])=>`<button type="button" role="tab" class="fchip ${PR.tab===k?'on':''}" data-prtab="${k}" aria-selected="${PR.tab===k}">${l}</button>`).join('')}</div>${can?'':`<span class="code">${S.demo?'Demo: changes are not kept.':'You can view this; ask the admin for edit access to change it.'}</span>`}</div>`+
    `<div id="prBody">${PR.tab==='site'?prSiteV(p,can):PR.tab==='plans'?prPlansV(p,can):PR.tab==='analysis'?prAnaV(p):PR.tab==='view3d'?prV3d(p):prMakeV(p,can)}</div>`;}
const prInp=(k,v,ph,extra)=>`<input data-prf="${k}" value="${esc(v==null?'':v)}" placeholder="${esc(ph||'')}" ${extra||''}>`;
function prSiteV(p,can){const dis=can||S.demo?'':'disabled';const u=p.unit;
  return `<div class="box"><div class="box-h">${ico('map-pin')}<h2>Location</h2></div><div class="pr-g">
    <label class="code pr-w2">Google Maps link of the plot, or its latitude, longitude${prInp('link',p.link,'https://maps.google.com/…@17.4126,78.4482… or 17.4126, 78.4482',dis)}</label>
    <div class="pr-w2">${p.lat!=null?`<span class="pill p-green">Pin read: ${(+p.lat).toFixed(5)}, ${(+p.lng).toFixed(5)}</span> <a href="https://www.google.com/maps?q=${(+p.lat).toFixed(6)},${(+p.lng).toFixed(6)}" target="_blank" rel="noopener noreferrer">Check on Google Maps</a>`:p.link?`<span class="pill p-amber">No pin found in this text</span> <span class="code">A short maps.app.goo.gl link cannot be read here: open it, then copy the full link from the address bar, or long-press the pin and copy the two numbers.</span>`:'<span class="code">On the phone: open Google Maps, long-press the plot, then copy the numbers shown at the top.</span>'}</div>
    <label class="code">Project title${prInp('title',p.title||pname(PR.pid),'Residence for …',dis)}</label><label class="code">Client${prInp('client',p.client,'Mr. …',dis)}</label></div></div>
   <div class="box"><div class="box-h">${ico('scale')}<h2>Plot</h2></div><div class="pr-g">
    <label class="code">Units<select data-prf="unit" ${dis}><option value="ft" ${u==='ft'?'selected':''}>Feet and inches (inch drawings)</option><option value="m" ${u==='m'?'selected':''}>Metres (mm drawings)</option></select></label>
    <label class="code">Plot front (along the road) ${u==='m'?'m':"e.g. 40' or 40'6\""}${prInp('pw',p.pw,u==='m'?'12.19':"40'",dis)}</label><label class="code">Plot depth${prInp('pl',p.pl,u==='m'?'18.29':"60'",dis)}</label>
    <label class="code">Road on the<select data-prf="road" ${dis}>${PR_DIRS.map(d=>`<option ${p.road===d?'selected':''}>${d}</option>`).join('')}</select></label><label class="code">Road width${prInp('roadW',p.roadW,u==='m'?'9':"30'",dis)}</label>
    <label class="code">North on the plan points<select data-prf="north" ${dis}>${PR_NUP.map(([a,l])=>`<option value="${a}" ${+p.north===a?'selected':''}>${l}</option>`).join('')}</select></label>
    <label class="code">Setback front${prInp('sb.f',p.sb.f,u==='m'?'3':"10'",dis)}</label><label class="code">Setback rear${prInp('sb.r',p.sb.r,u==='m'?'1.5':"5'",dis)}</label><label class="code">Setback left${prInp('sb.l',p.sb.l,u==='m'?'1.5':"5'",dis)}</label><label class="code">Setback right${prInp('sb.s',p.sb.s,u==='m'?'1.5':"5'",dis)}</label>
    <label class="code">Permitted ground coverage % (optional)${prInp('perm.gc',p.perm.gc,'e.g. 60',dis+' inputmode="decimal"')}</label><label class="code">Permitted FAR / FSI (optional)${prInp('perm.far',p.perm.far,'e.g. 2.0',dis+' inputmode="decimal"')}</label></div>
    <div class="note">${ico('info')}<span>Front, rear, left and right are seen standing on the road, facing the plot. Check the permitted coverage and FAR with your local building rules (GHMC, BBMP, APCRDA…); they differ by plot size and road width.</span></div></div>
  <div class="box"><div class="box-h">${ico('image')}<h2>Site photos</h2></div><div style="padding:0 16px 14px;display:grid;gap:10px">
    <p class="code">Add a satellite view and a street view of the plot (screenshots from Google Maps or Google Earth). They go on a "Site photos" page after the site plan.</p>
    <div class="grid2">${['Satellite view','Street view'].map((l,k)=>`<label class="code">${l}<input type="file" accept="image/*" data-prsite="${k}" ${dis}>${prPic('s'+k)?`<img class="pr-img" alt="${l}" src="${prPic('s'+k)}" style="margin-top:6px;max-height:180px;object-fit:contain">`:''}</label>`).join('')}</div></div></div>`;}
function prPlansV(p,can){const dis=can||S.demo?'':'disabled';const F=p.floors||[];setTimeout(prRepsDraw,30);
  return `<div class="box"><div class="box-h">${ico('search')}<h2>Plans read from a DWG</h2></div><div style="padding:0 16px 14px">
    <p class="code">Run <b>Drawing check</b> on the architectural floor plans (DWG) first. Its report is kept on this device; pick it here and the rooms, windows and doors of each floor come in.</p>
    <div id="prReps"><span class="code">Looking for reports on this device…</span></div></div></div>
   <div class="box"><div class="box-h">${ico('list-checks')}<h2>Floors</h2>${can||S.demo?`<button type="button" class="btn sm" data-pradd>${ico('plus')}Add a floor by hand</button>`:''}</div><div style="padding:0 16px 14px;display:grid;gap:14px">
    ${F.length?F.map((f,i)=>prFloorEd(f,i,p,dis)).join(''):'<div class="code">No floors yet. Import from a Drawing check report above, or add a floor and type its rooms (for PDF or photo plans).</div>'}</div></div>`;}
function prFloorEd(f,i,p,dis){const u=p.unit,fromDwg=f.rooms.some(z=>z.b);
  return `<div class="pr-fl"><div class="crm-row" style="align-items:end"><label class="code">Floor name<input data-prfl="${i}|n" value="${esc(f.n||'')}" ${dis}></label><label class="code">Level<select data-prfl="${i}|lv" ${dis}>${[[-1,'Cellar'],[0,'Ground'],[1,'First'],[2,'Second'],[3,'Third'],[4,'Fourth'],[5,'Terrace / roof']].map(([v,l])=>`<option value="${v}" ${+f.lv===v?'selected':''}>${l}</option>`).join('')}</select></label>
     <label class="code">Built-up area (blank = worked out)<input data-prfl="${i}|bua" value="${esc(f.buaT||'')}" placeholder="${esc(prArea(prBua(f),u))}" ${dis}></label>
     <label class="code">Plan picture (PDF or photo)<input type="file" accept="image/*,application/pdf" data-primg="${i}" ${dis}></label>${prPicB(i)?'<span class="pill p-green">Drawing from the DWG</span>':prPic(i)?'<span class="pill p-green">Picture added</span>':''}
     ${dis?'':`<button type="button" class="btn sm ghost warn" data-prdel="${i}" aria-label="Remove floor ${esc(f.n||'')}">${ico('trash-2')}</button>`}</div>
    ${fromDwg?`<div class="code" style="margin-top:6px">${f.rooms.length} rooms read from ${esc(f.src||'the DWG')}: ${esc(f.rooms.map(z=>z.n).join(', ').slice(0,300))}</div>`:
     `<table class="pr-rt"><thead><tr><th>Room</th><th>Length</th><th>Width</th><th>Main window faces</th><th></th></tr></thead><tbody>${f.rooms.map((z,j)=>`<tr><td><input data-prrm="${i}|${j}|n" value="${esc(z.n||'')}" ${dis}></td><td><input data-prrm="${i}|${j}|L" value="${esc(z.L||'')}" placeholder="${u==='m'?'3.66':"12'"}" ${dis}></td><td><input data-prrm="${i}|${j}|W" value="${esc(z.W||'')}" placeholder="${u==='m'?'3.05':"10'"}" ${dis}></td>
       <td><select data-prrm="${i}|${j}|f" ${dis}><option value="">—</option>${PR_DIRS.map(d=>`<option ${z.f===d?'selected':''}>${d}</option>`).join('')}</select></td><td>${dis?'':`<button type="button" class="btn sm ghost" data-prrmdel="${i}|${j}" aria-label="Remove room">${ico('x')}</button>`}</td></tr>`).join('')}</tbody></table>
     ${dis?'':`<button type="button" class="btn sm" data-prrmadd="${i}">${ico('plus')}Add a room</button>`}`}</div>`;}
/* reports kept by Drawing check on this device */
function prReps(){return new Promise(ok=>{try{const r=indexedDB.open('bm-dcheck',1);r.onupgradeneeded=()=>{try{r.result.createObjectStore('rep',{keyPath:'id'}).createIndex('org','org');}catch(_){}};
  r.onsuccess=()=>{try{const d=r.result,q=d.transaction('rep').objectStore('rep').getAll();q.onsuccess=()=>{d.close();ok((q.result||[]).filter(x=>x&&x.room&&Array.isArray(x.room.floors)&&x.room.floors.some(F=>F&&Array.isArray(F.rooms)&&F.rooms.length)).map(x=>({id:x.id,org:x.org,at:x.at,proj:x.proj,name:x.name,sheets:(x.sheets||[]).map(s=>({un:s&&s.un})),room:{floors:x.room.floors.filter(F=>F&&Array.isArray(F.rooms))}})));};q.onerror=()=>{d.close();ok([]);};}catch(_){ok([]);}};r.onerror=()=>ok([]);}catch(_){ok([]);}});}
async function prRepsDraw(){const el=document.getElementById('prReps');if(!el)return;const org=typeof dcOrg==='function'?dcOrg():null;let L=await prReps();if(org)L=L.filter(r=>!r.org||r.org===org);L.sort((a,b)=>(b.proj===PR.pid)-(a.proj===PR.pid)||(b.at||0)-(a.at||0));PR.reps=L;
  const el2=document.getElementById('prReps');if(!el2)return;
  el2.innerHTML=L.length?L.slice(0,12).map(r=>`<div class="pr-rep"><div style="flex:1;min-width:0"><b>${esc(r.name||'Drawing check')}</b> <span class="code">${esc(new Date(r.at||0).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'}))}${r.proj?' · '+esc(pname(r.proj)):''}</span><div class="code">${r.room.floors.map(F=>esc((F.t||'Floor')+' ('+(F.rooms||[]).length+' rooms)')).join(', ')}</div></div>${prCan()||S.demo?`<button type="button" class="btn sm" data-primp="${esc(r.id)}">${ico('download')}Use these plans</button>`:''}</div>`).join(''):
    `<div class="code">No Drawing check reports with rooms on this device yet. Open <a href="#" data-go="dcheck">Drawing check</a>, add the DWG floor plans and run it, then come back here.</div>`;}
/* a floor's picture: an uploaded plan (text URL) or the architect's own drawing from the DWG lines ({u,b}: b is its box in drawing mm) */
const prPic=i=>{const v=PR.imgs&&PR.imgs[i],u=typeof v==='string'?v:v&&v.u||null;return u&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u)?u:null;},prPicB=i=>{const v=PR.imgs&&PR.imgs[i];return v&&typeof v==='object'&&Array.isArray(v.b)?v.b:null;};
const prOv=i=>{const b=prPicB(i),e=b&&prPicEl(i);return e?{el:e,b}:null;};
function prPicEl(i){const u=prPic(i);if(!u)return null;PR.el=PR.el||{};const e=PR.el[i];if(e&&e.src===u)return e.complete&&e.naturalWidth?e:null;const im=new Image();im.onload=()=>{if(PR._rt)return;PR._rt=setTimeout(()=>{PR._rt=0;PR.ic={};if(S.view==='dpres'&&PR.tab==='analysis')render();},200);};im.src=u;PR.el[i]=im;return null;}
async function prPicsReady(){const n=Object.keys(PR.imgs||{}).length;for(let i=0;i<n+2;i++){if(!prPic(i))continue;prPicEl(i);const e=PR.el[i];if(e&&!e.complete)await new Promise(ok=>{e.addEventListener('load',ok,{once:true});e.addEventListener('error',ok,{once:true});setTimeout(ok,4000);});}}
function prImport(id){const r=(PR.reps||[]).find(x=>x.id===id);if(!r)return;const p=prD(),un=(r.sheets||[]).map(s=>String(s.un||'')).find(Boolean)||'';
  const lvOf=F=>{const l=+F.lv;if(isFinite(l)&&F.lv!==''&&F.lv!=null)return l;const t=String(F.t||'').toUpperCase();return /CELLAR|BASEMENT/.test(t)?-1:/FIRST/.test(t)?1:/SECOND/.test(t)?2:/THIRD/.test(t)?3:/TERRACE|ROOF/.test(t)?5:0;};
  const floors=r.room.floors.filter(F=>F.rooms&&F.rooms.length).map(F=>({n:String(F.t||'Floor').replace(/\s*\(.*?\)\s*$/,'').slice(0,60)||'Floor',lv:lvOf(F),src:r.name||'Drawing check',rooms:F.rooms.filter(z=>z.b&&z.b.length===4).map(prRm)}));
  const np={...p,floors,desc:{},rep:{id:r.id,name:r.name||'',at:r.at||0},unit:/inch|feet|foot|ft/i.test(un)?'ft':/mm|met/i.test(un)?'m':p.unit};
  if(JSON.stringify(np).length>45000){toast('These plans have too many rooms to keep with the project — use a report with only the floor plans.');return;}
  const old=PR.imgs;PR.imgs={};['s0','s1'].forEach(k=>{if(old&&old[k])PR.imgs[k]=old[k];});PR.el={};
  /* the drawing is still open in Drawing check: draw each floor from its own DWG lines */
  if(typeof pdLines==='function'&&typeof DC!=='undefined'&&DC&&DC.rep&&DC.rep.id===r.id&&Array.isArray(DC.pr)){let k=0;r.room.floors.forEach(F=>{if(!(F.rooms&&F.rooms.length))return;const j=k++;try{const pic=pdLines(DC.pr[F.v],floors[j].rooms,{max:2400});if(pic)PR.imgs[j]=pic;}catch(_){}});}
  else if(r.room.floors.length)toast('Tip: open this drawing in Drawing check first, then take its plans here, to show the architect\'s own drawing on the plan pages.');
  PR.snaps=null;PR.ic={};prSave(np,`${floors.length} floor${floors.length>1?'s':''} taken from the report`,true).then(ok=>{if(ok)prImgPut();else PR.imgs=old;});}
/* re: redraw the page (only for changes to what is shown: floors, rooms, units, import); typing is never interrupted */
async function prSave(np,msg,re){const p=prP();if(!p)return false;const pid=p.id;PR.draft={pid,d:np};clearTimeout(PR_T);
  if(JSON.stringify(np).length>45000){toast('This presentation is too big to keep with the project — shorten the descriptions or remove some rooms.');return false;}
  if(re&&S.view==='dpres'&&PR.pid===pid)render();
  if(S.demo){p.pres=np;if(Date.now()-PR.demoT>60000){PR.demoT=Date.now();toast('Demo: kept only until you leave this page.');}return true;}
  if(!prCan()){PR.draft=null;if(S.view==='dpres')render();toast('Ask the admin for edit access to change the presentation.');return false;}
  const ok=await write(()=>db.doc('projects/'+pid).update({pres:np}),msg||null);const q=typeof proj==='function'?proj(pid):null;
  if(ok&&q){if(!(PR.draft&&PR.draft.pid===pid&&PR.draft.d!==np)){q.pres=np;if(PR.draft&&PR.draft.d===np)PR.draft=null;}}
  else if(!ok&&PR.draft&&PR.draft.pid===pid&&PR.draft.d===np){PR.draft=null;if(S.view==='dpres'&&PR.pid===pid)render();}   // not saved: show what is really kept
  return ok;}
let PR_T=null;function prSaveSoon(np){const p=prP();if(!p)return;PR.draft={pid:p.id,d:np};clearTimeout(PR_T);PR_T=setTimeout(()=>{if(PR.draft&&PR.draft.pid===p.id)prSave(PR.draft.d,null,false);},900);}

/* ---------- drawings on canvas ---------- */
function prCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);return [c,g];}
function prArrowN(g,x,y,r,north){g.save();g.translate(x,y);g.rotate(prRad(north));g.fillStyle='#1d2420';g.beginPath();g.moveTo(0,-r);g.lineTo(r*0.45,r*0.6);g.lineTo(0,r*0.3);g.lineTo(-r*0.45,r*0.6);g.closePath();g.fill();g.rotate(-prRad(north));g.font=`700 ${r*0.7}px sans-serif`;g.textAlign='center';
  const dx=Math.sin(prRad(north))*(r+r*0.55),dy=-Math.cos(prRad(north))*(r+r*0.55);g.fillText('N',dx,dy+r*0.25);g.restore();}
/* where the plot sits around the ground floor, in plan millimetres (y up): plot sides follow the road side on the sheet */
/* plot front and depth when none is typed: the same as the 3D */
const prDef=(p,i)=>{const P=prPlace(p,prBox(prGF(p))),across=P.rs%2===0;return i?(across?P.PH:P.PW):(across?P.PW:P.PH);};
const prGF=p=>{const F=(p.floors||[]).slice().sort((a,b)=>(+a.lv)-(+b.lv));return F.find(f=>+f.lv===0)||F.find(f=>+f.lv>=0)||F[0];};
function prPlace(p,B){const u=p.unit,N=+p.north||0,sb={f:prIn(p.sb.f,u),r:prIn(p.sb.r,u),l:prIn(p.sb.l,u),s:prIn(p.sb.s,u)};
  const rs=Math.round(prMod(PR_DIRS.indexOf(p.road)*45+N,360)/90)%4,across=rs%2===0,fw=B?B[2]-B[0]:9000,fh=B?B[3]-B[1]:12000,pw0=prIn(p.pw,u),pl0=prIn(p.pl,u),
    PW=(across?pw0:pl0)||fw+sb.l+sb.s+3000,PH=(across?pl0:pw0)||fh+sb.f+sb.r+3000,side=['top','right','bottom','left'],m={top:0,right:0,bottom:0,left:0};
  m[side[rs]]=sb.f;m[side[(rs+2)%4]]=sb.r;m[{2:'left',0:'right',1:'bottom',3:'top'}[rs]]=sb.l;m[{2:'right',0:'left',1:'top',3:'bottom'}[rs]]=sb.s;
  const bw=PW-m.left-m.right,bh=PH-m.top-m.bottom;let gx=0,gy=0;if(B){const fw=B[2]-B[0],fh=B[3]-B[1];gx=rs===1?m.left+bw-fw:rs===3?m.left:m.left+(bw-fw)/2;gy=rs===0?m.top:rs===2?m.top+bh-fh:m.top+(bh-fh)/2;}
  /* plot rectangle in plan coordinates */const x0=B?B[0]-gx:-PW/2,y1=B?B[3]+gy:PH/2;return {PW,PH,rs,m,bw,bh,gx,gy,rect:[x0,y1-PH,x0+PW,y1]};}
/* plot with setbacks, road and the ground floor outline, drawn with north as on the plan; front/left/right are seen from the road */
function prSiteImg(p,W=1400,H=1000){const [c,g]=prCanvas(W,H),u=p.unit,N=+p.north||0,pw=prIn(p.pw,u)||prDef(p,0),pl=prIn(p.pl,u)||prDef(p,1),rw=prIn(p.roadW,u)||9000,sb={f:prIn(p.sb.f,u),r:prIn(p.sb.r,u),l:prIn(p.sb.l,u),s:prIn(p.sb.s,u)};
  const rs=Math.round(prMod(PR_DIRS.indexOf(p.road)*45+N,360)/90)%4;   // road on the sheet: 0 top, 1 right, 2 bottom, 3 left
  const across=rs%2===0,PW=across?pw:pl,PH=across?pl:pw,rd=rw*0.7,sc=Math.min((W-300)/(PW+(across?0:rd)),(H-200)/(PH+(across?rd:0)));
  const m={};const side=['top','right','bottom','left'],front=side[rs],rear=side[(rs+2)%4];
  /* left as seen from the road: road bottom → sheet left; road top → sheet right; road right → sheet bottom; road left → sheet top */
  const lf={2:'left',0:'right',1:'bottom',3:'top'}[rs],rt={2:'right',0:'left',1:'top',3:'bottom'}[rs];m[front]=sb.f;m[rear]=sb.r;m[lf]=sb.l;m[rt]=sb.s;
  const ox=(W-PW*sc)/2+(rs===3?rd*sc/2:rs===1?-rd*sc/2:0),oy=(H-PH*sc)/2+(rs===0?rd*sc/2:rs===2?-rd*sc/2:0);
  g.fillStyle='#e9f3e4';g.fillRect(ox,oy,PW*sc,PH*sc);g.strokeStyle='#2f6b4f';g.lineWidth=4;g.strokeRect(ox,oy,PW*sc,PH*sc);
  g.fillStyle='#d6d6d6';const R=[[ox-40,oy-rd*sc,PW*sc+80,rd*sc],[ox+PW*sc,oy-40,rd*sc,PH*sc+80],[ox-40,oy+PH*sc,PW*sc+80,rd*sc],[ox-rd*sc,oy-40,rd*sc,PH*sc+80]][rs];g.fillRect(...R);
  g.fillStyle='#444';g.font='600 22px sans-serif';g.textAlign='center';g.save();g.translate(R[0]+R[2]/2,R[1]+R[3]/2);if(rs%2)g.rotate(-Math.PI/2);g.fillText(`ROAD${p.roadW?' '+prLen(rw,u):''}`,0,8);g.restore();
  const bx=ox+(m.left||0)*sc,by=oy+(m.top||0)*sc,bw=(PW-(m.left||0)-(m.right||0))*sc,bh=(PH-(m.top||0)-(m.bottom||0))*sc;g.setLineDash([12,8]);g.strokeStyle='#e2541b';g.lineWidth=2.5;g.strokeRect(bx,by,bw,bh);g.setLineDash([]);
  const G=prGF(p),B=G&&prBox(G);
  if(B){const fw=(B[2]-B[0])*sc,fh=(B[3]-B[1])*sc,fx=bx+(bw-fw)/2,fy=rs===0?by:rs===2?by+bh-fh:by+(bh-fh)/2,gx=rs===1?bx+bw-fw:rs===3?bx:fx;
    G.rooms.forEach(z=>{const x=gx+(z.b[0]-B[0])*sc,y=fy+(B[3]-z.b[3])*sc;g.fillStyle=PR_ZONE[prZone(z)][1];g.fillRect(x,y,prRw(z)*sc,prRh(z)*sc);g.strokeStyle='#555';g.lineWidth=1;g.strokeRect(x,y,prRw(z)*sc,prRh(z)*sc);});
    if(fw>bw+1||fh>bh+1){g.fillStyle='#8c1d10';g.font='600 18px sans-serif';g.fillText('The ground floor is larger than the space inside the setbacks',W/2,H-56);}}
  else{g.fillStyle='rgba(47,107,79,.25)';g.fillRect(bx,by,bw,bh);}
  g.fillStyle='#1d2420';g.font='600 20px sans-serif';g.textAlign='center';g.fillText(prLen(PW,u),ox+PW*sc/2,oy-(rs===0?rd*sc+12:12));g.save();g.translate(ox-(rs===3?rd*sc+16:16),oy+PH*sc/2);g.rotate(-Math.PI/2);g.fillText(prLen(PH,u),0,0);g.restore();
  g.font='17px sans-serif';g.fillStyle='#e2541b';[['top',bx+bw/2,oy+(m.top||0)*sc/2+6],['bottom',bx+bw/2,oy+PH*sc-(m.bottom||0)*sc/2+6],['left',ox+(m.left||0)*sc/2,by+bh/2],['right',ox+PW*sc-(m.right||0)*sc/2,by+bh/2]].forEach(([k,x,y])=>{if(m[k]>=600)g.fillText(prLen(m[k],u),x,y);});
  prArrowN(g,W-90,100,38,N);g.fillStyle='#555';g.font='18px sans-serif';g.textAlign='left';g.fillText('Plot, setbacks (dashed), road and the ground floor to scale',24,H-24);return c.toDataURL('image/jpeg',0.9);}
/* sun path: a sky dome seen from above, north as on the plan */
function prSunImg(p,W=1000,H=1000){const [c,g]=prCanvas(W,H),cx=W/2,cy=H/2+55,R=Math.min(W,H)*0.36,N=+p.north||0,lat=+p.lat,lng=+p.lng;
  const pt=(az,alt)=>{const r=R*(90-alt)/90,a=prRad(az+N);return [cx+r*Math.sin(a),cy-r*Math.cos(a)];};
  g.strokeStyle='#c9cfcc';g.lineWidth=1.5;[0,30,60].forEach(a=>{g.beginPath();g.arc(cx,cy,R*(90-a)/90,0,2*Math.PI);g.stroke();});
  g.fillStyle='#777';g.font='16px sans-serif';g.textAlign='center';[30,60].forEach(a=>g.fillText(a+'°',cx+4,cy-R*(90-a)/90+18));
  for(let a=0;a<360;a+=45){const [x,y]=pt(a,0),[x2,y2]=pt(a,-8);g.beginPath();g.moveTo(cx,cy);g.lineTo(x,y);g.strokeStyle='#e3e6e4';g.stroke();g.fillStyle='#1d2420';g.font='600 20px sans-serif';g.fillText(['N','NE','E','SE','S','SW','W','NW'][a/45],x2,y2+7);}
  const G=prGF(p),B=G&&prBox(G);if(B){const s=R*0.5/Math.max(B[2]-B[0],B[3]-B[1]);g.save();g.translate(cx,cy);G.rooms.forEach(z=>{g.fillStyle=PR_ZONE[prZone(z)][1];g.strokeStyle='#666';const x=(z.b[0]-(B[0]+B[2])/2)*s,y=-(z.b[3]-(B[1]+B[3])/2)*s;g.fillRect(x,y,prRw(z)*s,prRh(z)*s);g.strokeRect(x,y,prRw(z)*s,prRh(z)*s);});g.restore();}
  else{g.fillStyle='rgba(47,107,79,.25)';g.fillRect(cx-R*0.18,cy-R*0.25,R*0.36,R*0.5);}
  const info=[];if(isFinite(lat)&&isFinite(lng))PR_DAYS.forEach(([mo,da,l,col])=>{const P=prPath(lat,lng,mo,da);if(!P.length)return;g.strokeStyle=col;g.lineWidth=4;g.beginPath();P.forEach((s,i)=>{const [x,y]=pt(s.az,Math.max(0,s.alt));i?g.lineTo(x,y):g.moveTo(x,y);});g.stroke();
    P.filter(s=>Math.abs(s.h-Math.round(s.h))<0.01&&s.alt>0).forEach(s=>{const [x,y]=pt(s.az,s.alt);g.fillStyle=col;g.beginPath();g.arc(x,y,6,0,2*Math.PI);g.fill();if([9,12,15].includes(Math.round(s.h))){g.fillStyle='#333';g.font='14px sans-serif';g.fillText(Math.round(s.h)+':00',x,y-10);}});
    const noon=P.reduce((a,b)=>b.alt>a.alt?b:a,P[0]),rise=P.find(s=>s.alt>0),set=[...P].reverse().find(s=>s.alt>0);info.push({l,col,noon:Math.round(noon.alt),rise:rise?prDirOf(rise.az):'',riseAz:rise?Math.round(rise.az):0,set:set?prDirOf(set.az):'',setAz:set?Math.round(set.az):0});});
  g.textAlign='left';info.forEach((s,i)=>{g.fillStyle=s.col;g.fillRect(24,24+i*30,22,10);g.fillStyle='#1d2420';g.font='16px sans-serif';g.fillText(`${s.l}: noon sun ${s.noon}° high, rises ${s.riseAz}° (${s.rise.toLowerCase()}), sets ${s.setAz}°`,54,34+i*30);});
  if(!(isFinite(lat)&&isFinite(lng))){g.fillStyle='#8c1d10';g.font='600 22px sans-serif';g.textAlign='center';g.fillText('Add the Google Maps pin to draw the sun path',cx,H-30);}
  return {img:c.toDataURL('image/jpeg',0.9),info};}
/* wind rose and seasonal winds */
function prWindImg(p,wd,W=1000,H=1000){const [c,g]=prCanvas(W,H),cx=W/2,cy=H/2+50,R=Math.min(W,H)*0.33,N=+p.north||0;if(!wd){g.fillStyle='#555';g.font='22px sans-serif';g.textAlign='center';g.fillText('Wind data not loaded',cx,cy);return c.toDataURL('image/jpeg',0.9);}
  g.strokeStyle='#d7dcda';[0.33,0.66,1].forEach(k=>{g.beginPath();g.arc(cx,cy,R*k,0,2*Math.PI);g.stroke();});
  for(let a=0;a<360;a+=45){const x=cx+(R+30)*Math.sin(prRad(a+N)),y=cy-(R+30)*Math.cos(prRad(a+N));g.fillStyle='#1d2420';g.font='600 20px sans-serif';g.textAlign='center';g.fillText(['N','NE','E','SE','S','SW','W','NW'][a/45],x,y+7);}
  if(wd.rose){const mx=Math.max(...wd.rose,1);wd.rose.forEach((v,i)=>{const a0=prRad(i*22.5-9+N),a1=prRad(i*22.5+9+N),r=R*v/mx;g.fillStyle='rgba(47,109,181,.55)';g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+r*Math.sin(a0),cy-r*Math.cos(a0));g.lineTo(cx+r*Math.sin(a1),cy-r*Math.cos(a1));g.closePath();g.fill();});}
  const SC={summer:['Summer (Mar–May)','#e2541b'],monsoon:['Monsoon (Jun–Sep)','#2f6db5'],winter:['Winter (Nov–Feb)','#6b7a74']};let i=0;
  Object.entries(wd.season||{}).forEach(([k,s])=>{if(!s||s.from==null)return;const [l,col]=SC[k];const a=prRad(s.from+N),x1=cx+R*1.02*Math.sin(a),y1=cy-R*1.02*Math.cos(a),x2=cx+R*0.25*Math.sin(a),y2=cy-R*0.25*Math.cos(a);
    g.strokeStyle=col;g.fillStyle=col;g.lineWidth=7;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();const ang=Math.atan2(y2-y1,x2-x1);g.beginPath();g.moveTo(x2,y2);g.lineTo(x2-22*Math.cos(ang-0.45),y2-22*Math.sin(ang-0.45));g.lineTo(x2-22*Math.cos(ang+0.45),y2-22*Math.sin(ang+0.45));g.closePath();g.fill();
    g.textAlign='left';g.font='17px sans-serif';g.fillRect(24,24+i*30,22,10);g.fillStyle='#1d2420';g.fillText(`${l}: from the ${prDirOf(s.from).toLowerCase()} (${s.from}°)${s.kmh?', about '+s.kmh+' km/h at its strongest':s.avg?', about '+s.avg+' km/h on average (estimate)':''}`,54,34+i*30);i++;});
  g.fillStyle='#666';g.font='15px sans-serif';g.textAlign='left';g.fillText((wd.rose?'Blue petals: how often the day\'s main wind came from each side. '+wd.src:wd.src).replace(PR.pos?/ \(online data could not be reached\)/:/$^/,''),24,H-24);return c.toDataURL('image/jpeg',0.9);}
/* floor plan in zones; mode 'circ' adds the path from the entrance */
function prPlanImg(f,p,mode,W=1400,H=1000,pic){const B=prBox(f);if(!B)return null;let c,g,X,Y,sc;const u=p.unit;
  if(pic&&pic.el&&pic.b){/* on the architect's own drawing, with the zones washed over it */const e=pic.el,b=pic.b,f0=Math.min(1,1400/Math.max(e.naturalWidth,e.naturalHeight)),iw=Math.round(e.naturalWidth*f0),ih=Math.round(e.naturalHeight*f0);sc=iw/(b[2]-b[0]);W=iw+300;H=Math.max(ih,560);[c,g]=prCanvas(W,H);g.drawImage(e,0,0,iw,ih);X=x=>(x-b[0])*sc;Y=y=>ih-(y-b[1])*sc;
    g.globalAlpha=0.5;f.rooms.forEach(z=>{g.fillStyle=PR_ZONE[prZone(z)][1];g.fillRect(X(z.b[0]),Y(z.b[3]),prRw(z)*sc,prRh(z)*sc);});g.globalAlpha=1;}
  else{[c,g]=prCanvas(W,H);const pad=80;sc=Math.min((W-2*pad-260)/(B[2]-B[0]),(H-2*pad)/(B[3]-B[1]));const ox=pad,oy=H-pad;X=x=>ox+(x-B[0])*sc;Y=y=>oy-(y-B[1])*sc;
  f.rooms.forEach(z=>{g.fillStyle=PR_ZONE[prZone(z)][1];g.fillRect(X(z.b[0]),Y(z.b[3]),prRw(z)*sc,prRh(z)*sc);g.strokeStyle='#3b3b3b';g.lineWidth=3;g.strokeRect(X(z.b[0]),Y(z.b[3]),prRw(z)*sc,prRh(z)*sc);});}
  if(!(pic&&pic.el)){f.rooms.forEach(z=>(z.win||[]).forEach(w=>{const hz=w[3]>=2,L=w[2]*sc/2;g.strokeStyle='#2f6db5';g.lineWidth=7;g.beginPath();if(hz){g.moveTo(X(w[0])-L,Y(w[1]));g.lineTo(X(w[0])+L,Y(w[1]));}else{g.moveTo(X(w[0]),Y(w[1])-L);g.lineTo(X(w[0]),Y(w[1])+L);}g.stroke();}));
  f.rooms.forEach(z=>(z.dr||[]).forEach(d=>{g.fillStyle='#fff';g.strokeStyle='#8a5a2b';g.lineWidth=2;g.beginPath();g.arc(X(d[0]),Y(d[1]),Math.max(6,d[2]*sc*0.22),0,2*Math.PI);g.fill();g.stroke();}));
  f.rooms.forEach(z=>{const cx=X((z.b[0]+z.b[2])/2),cy=Y((z.b[1]+z.b[3])/2),fs=Math.max(11,Math.min(22,prRw(z)*sc/8));g.fillStyle='#1d2420';g.textAlign='center';g.font=`700 ${fs}px Arial,"Noto Sans Telugu","Nirmala UI",sans-serif`;g.fillText(String(z.n||'').slice(0,18),cx,cy-2);g.font=`${fs*0.85}px sans-serif`;g.fillText(`${prLen(prRw(z),u)} x ${prLen(prRh(z),u)}`,cx,cy+fs);});}
  if(mode==='circ'){const Gr=prGraph(f);g.strokeStyle='#c2185b';g.fillStyle='#c2185b';g.lineWidth=5;const cen=z=>[X((z.b[0]+z.b[2])/2),Y((z.b[1]+z.b[3])/2)+22];
    /* a passage is walked along its middle line; a room is entered to its middle. Each move: spine point by the door, the door, then into the next space */
    const isPass=z=>prZone(z)==='circ'&&!/STAIR|LIFT/i.test(String(z.n||''))||/HALL|LOUNGE|ENTRANCE|FOYER/i.test(String(z.n||''))&&Math.max(prRw(z),prRh(z))>=2.2*Math.min(prRw(z),prRh(z));
    const anc=(z,d)=>{if(!isPass(z))return [(z.b[0]+z.b[2])/2,(z.b[1]+z.b[3])/2];const lv=prRw(z)>=prRh(z),cl=(v,a,b)=>Math.max(a+300,Math.min(b-300,v));return lv?[cl(d[0],z.b[0],z.b[2]),(z.b[1]+z.b[3])/2]:[(z.b[0]+z.b[2])/2,cl(d[1],z.b[1],z.b[3])];};
    const spine=new Map(),hit=(z,pt)=>{if(!isPass(z))return;if(!spine.has(z))spine.set(z,[]);spine.get(z).push(pt);};
    const arrow=(x2,y2,x3,y3)=>{const an=Math.atan2(y3-y2,x3-x2);g.beginPath();g.moveTo(x3,y3);g.lineTo(x3-16*Math.cos(an-0.5),y3-16*Math.sin(an-0.5));g.lineTo(x3-16*Math.cos(an+0.5),y3-16*Math.sin(an+0.5));g.closePath();g.fill();};
    g.lineJoin='round';g.lineCap='round';
    Gr.T.forEach(([a,b,d])=>{const A=Gr.R[a],B=Gr.R[b],pa=anc(A,d),pb=anc(B,d);hit(A,pa);hit(B,pb);g.beginPath();g.moveTo(X(pa[0]),Y(pa[1]));g.lineTo(X(d[0]),Y(d[1]));g.lineTo(X(pb[0]),Y(pb[1]));g.stroke();if(!isPass(B))arrow(X(d[0]),Y(d[1]),X(pb[0]),Y(pb[1]));});
    const st=Gr.R[Gr.start],ins=Gr.inDoor;if(st&&ins){const pa=anc(st,ins);hit(st,pa);}
    spine.forEach((pts,z)=>{const lv=prRw(z)>=prRh(z),k=lv?0:1,vs=pts.map(q=>q[k]),lo=Math.min(...vs),hi=Math.max(...vs);if(hi-lo<1)return;g.save();g.lineWidth=8;g.globalAlpha=0.85;g.beginPath();if(lv){const y=(z.b[1]+z.b[3])/2;g.moveTo(X(lo),Y(y));g.lineTo(X(hi),Y(y));}else{const x=(z.b[0]+z.b[2])/2;g.moveTo(X(x),Y(lo));g.lineTo(X(x),Y(hi));}g.stroke();g.restore();});
    if(st){const pt=ins||[(st.b[0]+st.b[2])/2,(st.b[1]+st.b[3])/2],x=X(pt[0]),y=Y(pt[1]);if(ins){const pa=anc(st,ins);g.beginPath();g.moveTo(x,y);g.lineTo(X(pa[0]),Y(pa[1]));g.stroke();}g.beginPath();g.arc(x,y,15,0,2*Math.PI);g.fill();g.fillStyle='#fff';g.font='700 14px sans-serif';g.textAlign='center';g.fillText('IN',x,y+5);}}
  const lx=W-240;let ly=70;g.textAlign='left';const used=new Set(f.rooms.map(prZone));Object.entries(PR_ZONE).filter(([k])=>used.has(k)).forEach(([k,[l,col]])=>{g.fillStyle=col;g.fillRect(lx,ly,30,20);g.strokeStyle='#555';g.lineWidth=1;g.strokeRect(lx,ly,30,20);g.fillStyle='#1d2420';g.font='17px sans-serif';g.fillText(l,lx+40,ly+16);ly+=32;});
  if(!(pic&&pic.el)){ly+=10;g.strokeStyle='#2f6db5';g.lineWidth=7;g.beginPath();g.moveTo(lx,ly+10);g.lineTo(lx+30,ly+10);g.stroke();g.fillStyle='#1d2420';g.fillText('Window',lx+40,ly+16);ly+=32;g.fillStyle='#fff';g.strokeStyle='#8a5a2b';g.lineWidth=2;g.beginPath();g.arc(lx+15,ly+10,8,0,2*Math.PI);g.fill();g.stroke();g.fillStyle='#1d2420';g.fillText('Door',lx+40,ly+16);}
  if(mode==='circ'){ly+=32;g.strokeStyle='#c2185b';g.lineWidth=5;g.beginPath();g.moveTo(lx,ly+10);g.lineTo(lx+30,ly+10);g.stroke();g.fillStyle='#1d2420';g.fillText('Path from entrance',lx+40,ly+16);}
  prArrowN(g,W-120,H-120,36,+p.north||0);return c.toDataURL('image/jpeg',0.9);}
/* OpenStreetMap around the pin */
async function prMapImg(p,W=1200,H=900){const lat=+p.lat,lng=+p.lng;if(!isFinite(lat)||!isFinite(lng))return null;const z=17,n=2**z,xt=(lng+180)/360*n,yt=(1-Math.log(Math.tan(prRad(lat))+1/Math.cos(prRad(lat)))/Math.PI)/2*n;
  const [c,g]=prCanvas(W,H),x0=Math.floor(xt-W/512)-1,y0=Math.floor(yt-H/512)-1,ox=W/2-(xt-x0)*256,oy=H/2-(yt-y0)*256,jobs=[];
  for(let x=x0;x<=x0+Math.ceil(W/256)+2;x++)for(let y=y0;y<=y0+Math.ceil(H/256)+2;y++)jobs.push(new Promise(ok=>{const im=new Image();im.crossOrigin='anonymous';im.onload=()=>{g.drawImage(im,ox+(x-x0)*256,oy+(y-y0)*256);ok(1);};im.onerror=()=>ok(0);setTimeout(()=>ok(0),8000);im.src=`https://tile.openstreetmap.org/${z}/${x}/${y}.png`;}));
  const got=(await Promise.all(jobs)).filter(Boolean).length;if(!got)return null;
  g.fillStyle='#d32f2f';g.strokeStyle='#fff';g.lineWidth=4;g.beginPath();g.arc(W/2,H/2-26,20,Math.PI,0);g.lineTo(W/2,H/2);g.closePath();g.fill();g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(W/2,H/2-26,7,0,2*Math.PI);g.fill();
  g.fillStyle='rgba(255,255,255,.85)';g.fillRect(W-330,H-30,330,30);g.fillStyle='#333';g.font='15px sans-serif';g.textAlign='right';g.fillText('© OpenStreetMap contributors',W-10,H-10);
  try{return c.toDataURL('image/jpeg',0.88);}catch(_){return null;}}

/* ---------- sun and air for each room, statements, description ---------- */
/* the presentation is a pitch: in it (PR.pos) every room is told by what it gains; the honest checks stay on the Analysis tab */
function prRoomNotes(z,p,wd){const r=prRoomNotes0(z,p,wd);if(!PR.pos)return r;
  const pos=r.notes.filter(t=>!/^No outside window/.test(t)).map(t=>/^Hot afternoon sun on the (\S+) side/.test(t)?`Evening light from the ${t.match(/on the (\S+) side/)[1]}`:/^Catches the/.test(t)?t.replace(/; an opening on another side.*$/,''):/^Low winter sun/.test(t)?'Low winter sun warms the room':/^Some late-afternoon sun/.test(t)?'Soft evening light':t);
  return {dirs:r.dirs,notes:pos};}
function prRoomNotes0(z,p,wd){const N=+p.north||0,dirs=z.b?prWinDirs(z,N):(z.f?[z.f]:[]),notes=[];const sw=wd&&wd.season&&(wd.season.summer||wd.season.monsoon),from=sw?prDirOf(sw.from):null;
  if(!dirs.length)notes.push(prZone(z)==='serv'||prZone(z)==='circ'?'No outside window; needs an exhaust fan or a vent.':'No outside window found.');
  dirs.forEach(d=>{if(d==='East'||d==='North-east')notes.push('Morning sun through the '+d.toLowerCase()+' window');else if(d==='South-east')notes.push('Morning sun, mild by noon');else if(d==='South')notes.push('Low winter sun; a small sunshade keeps summer sun out');else if(d==='South-west'||d==='West')notes.push('Hot afternoon sun on the '+d.toLowerCase()+' side; a deep sunshade or louvres help');else if(d==='North-west')notes.push('Some late-afternoon sun');else notes.push('Even daylight from the north, no harsh sun');});
  if(from&&dirs.length){const ang=PR_DIRS.indexOf(from)*45,inlet=dirs.some(d=>Math.abs(((PR_DIRS.indexOf(d)*45-ang+540)%360)-180)<=60);if(inlet&&dirs.length>1)notes.push('Cross ventilation: the '+from.toLowerCase()+' breeze comes in and leaves on the other side');else if(inlet)notes.push('Catches the '+from.toLowerCase()+' breeze; an opening on another side would let it flow through');else if(dirs.length>1)notes.push('Windows on two sides help air move');}
  return {dirs,notes};}
function prStats(p){const u=p.unit,plot=(prIn(p.pw,u)||0)*(prIn(p.pl,u)||0),F=(p.floors||[]).slice().sort((a,b)=>(+a.lv)-(+b.lv)),fl=F.map(f=>{const v=parseFloat(String(f.buaT||'').replace(/,/g,''));return {f,bua:f.buaT&&isFinite(v)&&v>0?(u==='m'?v*1e6:v*92903.04):prBua(f),carpet:prCarpet(f,u)};});
  const gf=fl.find(x=>+x.f.lv===0)||fl[0],tot=fl.filter(x=>+x.f.lv>=0&&+x.f.lv<5).reduce((s,x)=>s+x.bua,0),sb=p.sb,pw=prIn(p.pw,u),pl=prIn(p.pl,u);
  const bArea=pw&&pl?Math.max(0,pw-prIn(sb.l,u)-prIn(sb.s,u))*Math.max(0,pl-prIn(sb.f,u)-prIn(sb.r,u)):0;
  return {plot,fl,gf:gf?gf.bua:0,tot,gc:plot&&gf?gf.bua/plot*100:0,far:plot?tot/plot:0,open:plot&&gf?plot-gf.bua:0,bArea};}
/* the description box starts from the client-facing (positive) text, since it goes into the presentation */
function prDescPos(f,p,wd){const o=PR.pos;PR.pos=1;try{return prDesc(f,p,wd);}finally{PR.pos=o;}}
function prDesc(f,p,wd){const u=p.unit,N=+p.north||0,R=f.rooms,st=prStats(p),me=st.fl.find(x=>x.f===f),L=[];if(!R.length)return '';
  const cnt={};R.forEach(z=>{const k=prZone(z)==='priv'?'bedroom':/TOILET|BATH|WASH|W\.?C|టాయిలెట్|స్నాన|బాత్/i.test(z.n)||z.k==='wet'?'toilet':null;if(k)cnt[k]=(cnt[k]||0)+1;});
  L.push(`The ${String(f.n||'floor').toLowerCase()} has a built-up area of about ${prArea(me?me.bua:0,u)} and a carpet area of ${prArea(me?me.carpet:0,u)}, with ${R.length} space${R.length===1?'':'s'}${cnt.bedroom?`, including ${cnt.bedroom} bedroom${cnt.bedroom>1?'s':''}`:''}${cnt.toilet?` and ${cnt.toilet} toilet${cnt.toilet>1?'s':''}`:''}.`);
  if(R.some(z=>z.b)){const Gr=prGraph(f),s=Gr.R[Gr.start];if(s)L.push(`Entry is through the ${s.n.toLowerCase()}${prWhere(s,f,N)?' on the '+prWhere(s,f,N)+' side':''}; ${Gr.reach.size>1?`from there ${Gr.reach.size-1} space${Gr.reach.size>2?'s are':' is'} reached through doors`:PR.pos?'it opens to the rest of the home':'its connections could not be traced from the doors'}.`);}
  const byZ=k=>R.filter(z=>prZone(z)===k);const tell=(z)=>{const w=z.b?prWhere(z,f,N):'',d=prRoomNotes(z,p,wd).dirs;return `the ${z.n.toLowerCase()}${z.b?` (${prLen(prRw(z),u)} x ${prLen(prRh(z),u)})`:z.L?` (${z.L} x ${z.W})`:''}${w&&w!=='centre'?' sits on the '+w+' side':w==='centre'?' sits in the centre':''}${d.length?' with windows to the '+d.map(x=>x.toLowerCase()).join(' and '):''}`;};
  const pub=byZ('pub'),semi=byZ('semi'),priv=byZ('priv'),serv=byZ('serv');
  if(pub.length)L.push(`In the public zone, ${pub.slice(0,3).map(tell).join('; ')}.`);if(semi.length)L.push(`${semi.slice(0,3).map(tell).join('; ').replace(/^t/,'T')}.`);
  if(priv.length)L.push(`The private zone keeps the bedrooms together: ${priv.slice(0,4).map(tell).join('; ')}.`);if(serv.length)L.push(`Service spaces (${serv.map(z=>z.n.toLowerCase()).slice(0,6).join(', ')}) are grouped${serv.some(z=>z.b)?' around the '+[...new Set(serv.filter(z=>z.b).map(z=>prWhere(z,f,N)).filter(Boolean))].slice(0,2).join(' and ')+' side':''}, which keeps plumbing runs short.`);
  const k=R.find(z=>/KITCHEN/i.test(z.n)||z.k==='kitchen'),mb=R.find(z=>/MASTER/i.test(z.n))||priv[0],sti=R.find(z=>/STAIR/i.test(z.n)||z.k==='stair');
  if(R.some(z=>z.b)){const v=[];if(k&&k.b){const w=prWhere(k,f,N);if(!PR.pos||w==='south-east'||w==='north-west')v.push(`kitchen in the ${w}${w==='south-east'?' (Agni corner, as Vastu prefers)':w==='north-west'?' (the accepted second choice)':''}`);}if(mb&&mb.b){const w=prWhere(mb,f,N);if(!PR.pos||w==='south-west')v.push(`${mb.n.toLowerCase()} in the ${w}${w==='south-west'?' (Nairuthi, as Vastu prefers)':''}`);}if(sti&&sti.b)v.push(`staircase on the ${prWhere(sti,f,N)} side`);if(v.length)L.push(`Placement: ${v.join(', ')}.`);}
  const sw=wd&&wd.season&&(wd.season.summer||wd.season.monsoon);if(sw){const cross=R.filter(z=>prRoomNotes(z,p,wd).notes.some(n=>/^Cross/.test(n))).map(z=>z.n.toLowerCase());L.push(`The summer breeze comes from the ${prDirOf(sw.from).toLowerCase()}${cross.length?`; ${cross.slice(0,4).join(', ')} get cross ventilation`:'; openings facing it bring air in'}.`);}
  return L.join(' ');}
function prHighlights(p,wd){const st=prStats(p),u=p.unit,H=[];if(st.plot)H.push(`Plot of ${prArea(st.plot,u)} with ${st.gc?Math.round(st.gc)+'% ground coverage':'—'} and FAR ${st.far?st.far.toFixed(2):'—'}`);
  if(st.open)H.push(`${prArea(st.open,u)} left open around the house for light, air and planting`);const all=(p.floors||[]).flatMap(f=>f.rooms);const bed=all.filter(z=>prZone(z)==='priv');
  const cross=bed.filter(z=>prRoomNotes(z,p,wd).notes.some(n=>/^Cross/.test(n))).length;if(bed.length&&wd&&(cross||!PR.pos))H.push(cross?`${cross} of ${bed.length} bedrooms get cross ventilation`:`Bedroom windows face ${[...new Set(bed.flatMap(z=>prRoomNotes(z,p,wd).dirs))].slice(0,3).join(', ').toLowerCase()||'—'}`);
  const west=all.filter(z=>prRoomNotes(z,p,wd).dirs.some(d=>d==='West'||d==='South-west')).length;if(west&&!PR.pos)H.push(`${west} space${west>1?'s have':' has'} west or south-west windows: deep sunshades or louvres are recommended there`);
  if((p.floors||[]).length)H.push(`${(p.floors||[]).length} floor${p.floors.length>1?'s':''}, ${all.length} spaces, total built-up ${prArea(st.tot,u)}`);return H;}

/* ---------- 3D: walls raised from the plan ---------- */
async function prThree(){if(window.THREE&&window.THREE.OrbitControls)return window.THREE;await loadJs('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',()=>window.THREE);
  await loadJs('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js',()=>window.THREE&&window.THREE.OrbitControls);return window.THREE;}
/* floors stacked in order (cellar below ground), upper floors laid over the ground floor when the plans sit side by side in the DWG */
function prStack(p){const F=(p.floors||[]).slice().sort((a,b)=>(+a.lv)-(+b.lv)),G=F.find(f=>+f.lv===0)||F.find(f=>+f.lv>=0)||F[0],GB=G&&prBox(G);let k=0;
  return F.map(f=>{const B=prBox(f),cel=+f.lv<0,at=cel?-1:k++;let dx=0,dy=0;if(B&&GB&&f!==G){const gw=GB[2]-GB[0],gh=GB[3]-GB[1],ox=(B[0]+B[2])/2-(GB[0]+GB[2])/2,oy=(B[1]+B[3])/2-(GB[1]+GB[3])/2;if(Math.abs(ox)>gw*0.6||Math.abs(oy)>gh*0.6){dx=-ox;dy=-oy;}}return {f,at,dx,dy};});}
function prScene(T,p){const sc=new T.Scene();sc.background=new T.Color(0xffffff);const FH=3150,WH=3000,TH=115,L=prStack(p),G=(L.find(x=>x.at===0)||L[0]||{}).f,B=G&&prBox(G),geos=[];
  const mWall=new T.MeshStandardMaterial({color:0xf4efe6,roughness:0.9}),mGlass=new T.MeshStandardMaterial({color:0x8fb8de,transparent:true,opacity:0.55}),mSlab=new T.MeshStandardMaterial({color:0xd9d4c8}),mGround=new T.MeshStandardMaterial({color:0xf7f7f4}),mPlot=new T.MeshStandardMaterial({color:0xe8efe1}),mats=[mWall,mGlass,mSlab,mGround,mPlot];
  const grp=new T.Group();sc.add(grp);const pl=prPlace(p,B),R=pl.rect,cx=(R[0]+R[2])/2,cz=(R[1]+R[3])/2;
  const box=(x0,x1,y0,y1,z0,z1,m)=>{const w=Math.abs(x1-x0),d=Math.abs(y1-y0),h=z1-z0;if(w<5||d<5||h<5)return;const g=new T.BoxGeometry(w,h,d);geos.push(g);const o=new T.Mesh(g,m);o.position.set((x0+x1)/2-cx,z0+h/2,-(((y0+y1)/2)-cz));o.castShadow=true;o.receiveShadow=true;grp.add(o);};
  if(B){L.forEach(({f,at,dx,dy})=>{if(!f.rooms.some(z=>z.b))return;const z0=at*FH;
      f.rooms.forEach(z0r=>{const z={...z0r,b:[z0r.b[0]+dx,z0r.b[1]+dy,z0r.b[2]+dx,z0r.b[3]+dy],win:(z0r.win||[]).map(w=>[w[0]+dx,w[1]+dy,...w.slice(2)]),dr:(z0r.dr||[]).map(d=>[d[0]+dx,d[1]+dy,d[2]])};
        box(z.b[0]-TH,z.b[2]+TH,z.b[1]-TH,z.b[3]+TH,z0-150,z0,mSlab);
        /* each wall fills the outer 115 mm of the room (two neighbours make one 230 mm wall), with door and window openings */
        const sides=[[0,z.b[0],z.b[1],z.b[0],z.b[3]],[1,z.b[2],z.b[1],z.b[2],z.b[3]],[2,z.b[0],z.b[1],z.b[2],z.b[1]],[3,z.b[0],z.b[3],z.b[2],z.b[3]]];
        const dside=d=>{const ds=[Math.abs(d[0]-z.b[0]),Math.abs(d[0]-z.b[2]),Math.abs(d[1]-z.b[1]),Math.abs(d[1]-z.b[3])],m=Math.min(...ds);return m<450?ds.indexOf(m):-1;};
        sides.forEach(([sd,x0,y0,x1,y1])=>{const vert=sd<2,len=vert?y1-y0:x1-x0,pos0=vert?y0:x0,o=sd===0||sd===2?-TH/2:TH/2,holes=[];
          (z.dr||[]).forEach(d=>{if(dside(d)!==sd)return;const c=(vert?d[1]:d[0])-pos0;holes.push([c-d[2]/2,c+d[2]/2,0,2100,0]);});
          (z.win||[]).forEach(w=>{if(w[3]!==sd)return;const c=(vert?w[1]:w[0])-pos0,sill=w[5]>=0?w[5]:(prZone(z)==='serv'?1500:900);holes.push([c-w[2]/2,c+w[2]/2,Math.min(sill,2000),2100,1]);});
          holes.sort((a,b)=>a[0]-b[0]);let at2=0;const seg=(a,b,h0,h1,m,th)=>{a=Math.max(0,a);b=Math.min(len,b);if(b-a<20)return;const t=th||TH;if(vert)box(x0+o-t/2,x0+o+t/2,pos0+a,pos0+b,z0+h0,z0+h1,m);else box(pos0+a,pos0+b,y0+o-t/2,y0+o+t/2,z0+h0,z0+h1,m);};
          holes.forEach(h=>{seg(at2,h[0],0,WH,mWall);seg(Math.max(at2,h[0]),h[1],h[3],WH,mWall);if(h[2]>0)seg(Math.max(at2,h[0]),h[1],0,h[2],mWall);if(h[4])seg(h[0],h[1],h[2],h[3],mGlass,30);at2=Math.max(at2,h[1]);});seg(at2,len,0,WH,mWall);});});});
    /* roof: a slab over every room with nothing above, parapet walls on its open edges, headroom over the staircase and lift */
    const mRoof=new T.MeshStandardMaterial({color:0xcfc8ba,roughness:0.95});mats.push(mRoof);const PAR=1000,MUM=2700;
    const cover=(at,x,y)=>{const q=L.find(o=>o.at===at);return !!q&&q.f.rooms.some(z=>z.b&&x>z.b[0]+q.dx&&x<z.b[2]+q.dx&&y>z.b[1]+q.dy&&y<z.b[3]+q.dy);};
    /* a rectangle minus the rooms of the floor above */
    const minus=(r,at)=>{const q=L.find(o=>o.at===at);let P=[r];if(q)q.f.rooms.forEach(z=>{if(!z.b)return;const c=[z.b[0]+q.dx,z.b[1]+q.dy,z.b[2]+q.dx,z.b[3]+q.dy],N=[];P.forEach(a=>{if(c[0]>=a[2]||c[2]<=a[0]||c[1]>=a[3]||c[3]<=a[1]){N.push(a);return;}if(c[0]>a[0])N.push([a[0],a[1],c[0],a[3]]);if(c[2]<a[2])N.push([c[2],a[1],a[2],a[3]]);const x0=Math.max(a[0],c[0]),x1=Math.min(a[2],c[2]);if(c[1]>a[1])N.push([x0,a[1],x1,c[1]]);if(c[3]<a[3])N.push([x0,c[3],x1,a[3]]);});P=N.filter(a=>a[2]-a[0]>200&&a[3]-a[1]>200);});return P;};
    L.forEach(({f,at,dx,dy})=>{if(at<0||!f.rooms.some(z=>z.b))return;const zr=at*FH+WH;f.rooms.forEach(z0r=>{if(!z0r.b)return;const b=[z0r.b[0]+dx,z0r.b[1]+dy,z0r.b[2]+dx,z0r.b[3]+dy],sky=typeof pdSky==='function'&&pdSky(z0r);
      if(sky){if(typeof pdOpenSpans!=='function')return;[[2,[b[0],b[1]],[b[2],b[1]]],[1,[b[2],b[1]],[b[2],b[3]]],[3,[b[2],b[3]],[b[0],b[3]]],[0,[b[0],b[3]],[b[0],b[1]]]].forEach(([sd,A,Bp])=>pdOpenSpans(f,z0r,sd).forEach(([t0,t1])=>{const P0=[A[0]+(Bp[0]-A[0])*t0,A[1]+(Bp[1]-A[1])*t0],P1=[A[0]+(Bp[0]-A[0])*t1,A[1]+(Bp[1]-A[1])*t1],x0=Math.min(P0[0],P1[0]),x1=Math.max(P0[0],P1[0]),y0=Math.min(P0[1],P1[1]),y1=Math.max(P0[1],P1[1]);if(sd<2)box(x0-TH,x0+TH,y0-TH,y1+TH,at*FH,at*FH+PAR,mWall);else box(x0-TH,x1+TH,y0-TH,y0+TH,at*FH,at*FH+PAR,mWall);}));return;}
      const parts=minus(b,at+1);if(!parts.length)return;parts.forEach(r=>box(r[0]-(r[0]===b[0]?TH:0),r[2]+(r[2]===b[2]?TH:0),r[1]-(r[1]===b[1]?TH:0),r[3]+(r[3]===b[3]?TH:0),zr,zr+150,mRoof));if(cover(at+1,(b[0]+b[2])/2,(b[1]+b[3])/2))return;const K=typeof pdKind==='function'?pdKind(z0r):'';
      if(K==='stair'||K==='lift'){box(b[0]-TH,b[2]+TH,b[1]-TH,b[3]+TH,zr+150,zr+150+MUM,mWall);box(b[0]-TH,b[2]+TH,b[1]-TH,b[3]+TH,zr+150+MUM,zr+300+MUM,mRoof);return;}
      if(typeof pdOpenSpans!=='function')return;[[2,[b[0],b[1]],[b[2],b[1]]],[1,[b[2],b[1]],[b[2],b[3]]],[3,[b[2],b[3]],[b[0],b[3]]],[0,[b[0],b[3]],[b[0],b[1]]]].forEach(([sd,A,Bp])=>{
        pdOpenSpans(f,z0r,sd).forEach(([t0,t1])=>{const P0=[A[0]+(Bp[0]-A[0])*t0,A[1]+(Bp[1]-A[1])*t0],P1=[A[0]+(Bp[0]-A[0])*t1,A[1]+(Bp[1]-A[1])*t1];
          const x0=Math.min(P0[0],P1[0]),x1=Math.max(P0[0],P1[0]),y0=Math.min(P0[1],P1[1]),y1=Math.max(P0[1],P1[1]);
          if(sd<2)box(x0-TH,x0+TH,y0-TH,y1+TH,zr+150,zr+150+PAR,mWall);else box(x0-TH,x1+TH,y0-TH,y0+TH,zr+150,zr+150+PAR,mWall);});});});});}
  else{/* typed rooms: a block for each floor inside the setbacks */const bw=Math.max(3000,pl.bw),bd=Math.max(3000,pl.bh),bx=R[0]+pl.m.left,by=R[3]-pl.m.top-bd;
    L.forEach(({at},i)=>{box(bx,bx+bw,by,by+bd,at*FH,at*FH+FH-150,new T.MeshStandardMaterial({color:i%2?0xe8e1d3:0xf4efe6}));});}
  /* the plot to scale with the setbacks, turned with the house */
  const plot=new T.PlaneGeometry(pl.PW,pl.PH);geos.push(plot);const pm=new T.Mesh(plot,mPlot);pm.rotation.x=-Math.PI/2;pm.position.set(0,-155,0);pm.receiveShadow=true;grp.add(pm);
  const size=Math.max(pl.PW,pl.PH,10000),gg=new T.PlaneGeometry(size*5,size*5);geos.push(gg);const ground=new T.Mesh(gg,mGround);ground.rotation.x=-Math.PI/2;ground.position.y=-170;ground.receiveShadow=true;sc.add(ground);
  grp.rotation.y=prRad(+p.north||0);   // north of the plan turned to the scene's north (-z)
  sc.add(new T.HemisphereLight(0xffffff,0x8a9a86,0.65));const sun=new T.DirectionalLight(0xfff2dc,0.85),s=prSun(isFinite(+p.lat)&&p.lat!=null?+p.lat:17.4,isFinite(+p.lng)&&p.lng!=null?+p.lng:78.5,prAt(new Date().getFullYear(),12,21,10,0)),Rr=60000;
  sun.position.set(Rr*Math.cos(prRad(s.alt))*Math.sin(prRad(s.az)),Rr*Math.sin(prRad(Math.max(8,s.alt))),-Rr*Math.cos(prRad(s.alt))*Math.cos(prRad(s.az)));sun.castShadow=true;const sz=size*0.9;Object.assign(sun.shadow.camera,{left:-sz,right:sz,top:sz,bottom:-sz,near:1000,far:150000});sun.shadow.mapSize.set(2048,2048);sc.add(sun);
  const up=Math.max(1,L.filter(x=>x.at>=0).length);return {sc,size,floors:up,free:()=>{geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());grp.traverse(o=>{if(o.material&&!mats.includes(o.material))o.material.dispose();});}};}
const prKey3=p=>JSON.stringify([p.floors,p.north,p.pw,p.pl,p.sb,p.road,p.unit,p.lat,p.lng]);
function prDispose(){const t=PR.three;PR.three=null;if(!t)return;try{t.stop();t.ctl.dispose();t.free();t.r.dispose();t.r.forceContextLoss();t.r.domElement.remove();}catch(_){}window.removeEventListener('resize',t.rs);}
async function prV3dInit(){const host=document.getElementById('prGl');if(!host)return;const p=prD();if(!(p.floors||[]).length){host.innerHTML='<div class="code" style="padding:20px">Add the floor plans first.</div>';return;}
  const key=prKey3(p),gen=++PR.gen;
  if(PR.three&&PR.three.key===key){host.innerHTML='';host.appendChild(PR.three.r.domElement);PR.three.fit();PR.three.draw();return;}   // same plans: keep the view as it was turned
  prDispose();host.innerHTML='<div class="code" style="padding:20px">Loading the 3D tools…</div>';let T;try{T=await prThree();}catch(_){if(host.isConnected)host.innerHTML='<div class="code" style="padding:20px">The 3D tools could not be loaded. Check the internet connection.</div>';return;}
  if(!host.isConnected||gen!==PR.gen)return;host.innerHTML='';const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setPixelRatio(Math.min(2,window.devicePixelRatio||1));r.shadowMap.enabled=true;host.appendChild(r.domElement);
  let S3;try{S3=prScene(T,p);}catch(e){r.dispose();r.forceContextLoss();host.innerHTML='<div class="code" style="padding:20px">The 3D could not be built from these plans.</div>';return;}const cam=new T.PerspectiveCamera(40,1,100,S3.size*20);cam.position.set(S3.size*0.9,S3.size*0.75+S3.floors*1500,S3.size*1.1);const ctl=new T.OrbitControls(cam,r.domElement);ctl.target.set(0,S3.floors*1200,0);
  const draw=()=>{if(PR.three&&PR.three.r===r)r.render(S3.sc,cam);},fit=()=>{const h=r.domElement.parentNode;if(!h)return;const W=h.clientWidth||900,H=Math.round(Math.min(620,Math.max(300,W*0.62)));r.setSize(W,H);cam.aspect=W/H;cam.updateProjectionMatrix();draw();};
  ctl.addEventListener('change',draw);const rs=()=>{if(PR.three&&PR.three.r===r){if(S.view!=='dpres'||PR.tab!=='view3d'){prDispose();return;}fit();}};window.addEventListener('resize',rs);
  PR.three={key,T,r,cam,ctl,draw,fit,rs,free:S3.free,stop:()=>{ctl.removeEventListener('change',draw);}};fit();ctl.update();draw();}
/* three views for the slides: south-east, north-west and from above */
async function prSnaps(){const p=prD();if(!(p.floors||[]).length)return [];let T;try{T=await prThree();}catch(_){return [];}const W=1600,H=1000,r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(W,H,false);r.shadowMap.enabled=true;
  let S3=null;const out=[];
  try{S3=prScene(T,p);const cam=new T.PerspectiveCamera(38,W/H,100,S3.size*20),tgt=new T.Vector3(0,S3.floors*1000,0);[[1,1,'View from the south-east'],[-1,-1,'View from the north-west'],[0.05,0.05,'From above']].forEach(([x,z,l],i)=>{if(i===2)cam.position.set(S3.size*0.05,S3.size*1.8,S3.size*0.6);else cam.position.set(S3.size*0.95*x,S3.size*0.6+S3.floors*1500,S3.size*0.95*z);cam.lookAt(tgt);r.render(S3.sc,cam);out.push({l,img:r.domElement.toDataURL('image/jpeg',0.88)});});}
  catch(_){}finally{if(S3)S3.free();r.dispose();r.forceContextLoss();}return out;}
function prV3d(p){setTimeout(prV3dInit,30);return `<div class="box"><div class="box-h">${ico('layers')}<h2>3D from the plans</h2><span class="code">Drag to turn · scroll or pinch to zoom · right-drag to move</span></div><div id="prGl" class="pr-gl"></div>
  <div class="note">${ico('info')}<span>${(p.floors||[]).some(f=>f.rooms.some(z=>z.b))?'Walls are raised from each room of the DWG plans (115 mm outside each room line, so two neighbouring rooms make a 230 mm wall; 3 m high), with door and window openings and glass, on the plot to scale with its setbacks. Shadows are for 21 December at 10 am.':'With typed rooms the 3D shows a block for each floor inside the setbacks. Use plans from a Drawing check report for walls.'}</span></div></div>`;}

/* ---------- analysis tab ---------- */
const prMemo=(k,fn)=>{if(PR.ic[k]===undefined){const ks=Object.keys(PR.ic);if(ks.length>150)PR.ic={};PR.ic[k]=fn();}return PR.ic[k];};
const prKey=(p,x)=>JSON.stringify([x,p.lat,p.lng,p.north,p.unit,p.floors,p.road,p.pw,p.pl,p.sb,p.wind&&p.wind.at,PR.wind&&PR.wind.at]);
function prAnaV(p){const st=prStats(p),u=p.unit,sun=prMemo(prKey(p,'sun'),()=>prSunImg(p,900,900)),wd=PR.wind||p.wind||null;
  setTimeout(()=>{if(!PR.wind&&(!p.wind||p.wind.fallback)&&p.lat!=null&&!PR.wbusy)prWindLoad(false);},50);
  return `<div class="grid2"><div class="box"><div class="box-h"><h2>Sun path</h2></div><img class="pr-img" alt="Sun path over the plot" src="${sun.img}"><div class="code" style="padding:8px 16px">${sun.info.map(s=>`${esc(s.l)}: sun ${s.noon}° high at noon, rises ${esc(s.rise.toLowerCase())} (${s.riseAz}°), sets ${esc(s.set.toLowerCase())} (${s.setAz}°).`).join('<br>')||'Add the pin on the Site tab.'}</div></div>
   <div class="box"><div class="box-h"><h2>Wind</h2>${p.lat!=null?`<button type="button" class="btn sm" data-prwind>${ico('rotate-ccw')}Load again</button>`:''}</div>${wd?`<img class="pr-img" alt="Wind rose" src="${prMemo(prKey(p,'wind'),()=>prWindImg(p,wd,900,900))}">`:`<div class="code" style="padding:16px">${PR.wbusy?'Getting a year of wind data…':p.lat!=null?'Wind data not loaded yet.':'Add the pin on the Site tab.'}</div>`}</div></div>
   ${(()=>{const iso=typeof prIso==='function'&&(p.floors||[]).some(f=>f.rooms.some(z=>z.b))?prMemo(prKey(p,'iso'),()=>prIso(p)):null;return iso?`<div class="box"><div class="box-h"><h2>Sun path on the house</h2></div><img class="pr-img" alt="Isometric sun path" src="${iso}"></div>`:'';})()}
   ${typeof prElev==='function'&&(p.floors||[]).some(f=>f.rooms.some(z=>z.b))?`<div class="box"><div class="box-h"><h2>Elevations</h2></div><div class="grid2" style="padding:0 16px 12px">${['North','South','East','West'].map(sd=>{const d=prMemo(prKey(p,'el'+sd),()=>prElev(p,sd,1400,860));return d?`<img class="pr-img" alt="${sd} elevation" src="${d}">`:'';}).join('')}</div></div>`:''}
   <div class="box"><div class="box-h"><h2>Area statement</h2></div>${prStatHtml(p,st)}</div>
   ${(p.floors||[]).map((f,i)=>`<div class="box"><div class="box-h"><h2>${esc(f.n||'Floor')}: plan statement</h2></div>${prFloorTbl(f,p,wd)}
     ${f.rooms.some(z=>z.b)&&typeof prRender==='function'?`<div style="padding:0 16px 12px"><img class="pr-img" alt="Presentation plan of ${esc(f.n)}" src="${prPicB(i)?prPic(i):prMemo(prKey(p,'r'+i),()=>prRender(f,p,1500,1080))}"></div><div class="grid2" style="padding:0 16px 12px"><img class="pr-img" alt="Summer air flow of ${esc(f.n)}" src="${prMemo(prKey(p,'a'+i+(prOv(i)?'p':'')),()=>(prAir(f,p,wd,'summer',0,0,prOv(i))||{}).img||'')}"><img class="pr-img" alt="Winter sun of ${esc(f.n)}" src="${prMemo(prKey(p,'w'+i+(prOv(i)?'p':'')),()=>(prAir(f,p,wd,'winter',0,0,prOv(i))||{}).img||'')}"></div>`:''}
     ${f.rooms.some(z=>z.b)?`<div class="grid2" style="padding:0 16px 12px"><img class="pr-img" alt="Zoning of ${esc(f.n)}" src="${prMemo(prKey(p,'z'+i+(prOv(i)?'p':'')),()=>prPlanImg(f,p,'zone',1200,860,prOv(i)))}"><img class="pr-img" alt="Circulation of ${esc(f.n)}" src="${prMemo(prKey(p,'c'+i+(prOv(i)?'p':'')),()=>prPlanImg(f,p,'circ',1200,860,prOv(i)))}"></div>`:''}
     <label class="code" style="display:block;padding:0 16px 14px">Description (written from the plan — change any word)<textarea rows="6" data-prdesc="${i}" ${prCan()||S.demo?'':'disabled'}>${esc((p.desc||{})[i]!=null?p.desc[i]:prDescPos(f,p,wd))}</textarea></label></div>`).join('')}`;}
function prStatRows(p,st){const u=p.unit;return [['Plot area',st.plot?prArea(st.plot,u):'—'],['Plot size',prIn(p.pw,u)&&prIn(p.pl,u)?`${prLen(prIn(p.pw,u),u)} x ${prLen(prIn(p.pl,u),u)}`:'—'],['Setbacks (front, rear, left, right)',['f','r','l','s'].map(k=>p.sb[k]?prLen(prIn(p.sb[k],u),u):'—').join(', ')],['Buildable area inside setbacks',st.bArea?prArea(st.bArea,u):'—'],
   ...st.fl.map(x=>[`Built-up: ${x.f.n}`,prArea(x.bua,u)+(x.f.buaT?'':' (from the plan)')]),['Total built-up',prArea(st.tot,u)],['Ground coverage',st.gc?st.gc.toFixed(1)+'%'+(p.perm.gc&&!(PR.pos&&st.gc>+p.perm.gc)?` (permitted ${p.perm.gc}%${st.gc>+p.perm.gc?' — over':''})`:''):'—'],['FAR / FSI',st.far?st.far.toFixed(2)+(p.perm.far&&!(PR.pos&&st.far>+p.perm.far)?` (permitted ${p.perm.far}${st.far>+p.perm.far?' — over':''})`:''):'—'],['Open area on the plot',st.open?prArea(st.open,u):'—']];}
function prStatHtml(p,st){const rows=prStatRows(p,st);return `<div class="tbl-wrap"><table><tbody>${rows.map(([k,v])=>`<tr><td>${esc(k)}</td><td class="num"><b>${esc(v)}</b></td></tr>`).join('')}</tbody></table></div>`;}
function prFloorTbl(f,p,wd){const u=p.unit;return `<div class="tbl-wrap"><table><thead><tr><th>Space</th><th>Size</th><th class="num">Area</th><th>Zone</th><th>Windows face</th><th>Sun and air</th></tr></thead><tbody>${f.rooms.map(z=>{const n=prRoomNotes(z,p,wd),w=z.b?prRw(z):prIn(z.L,u),h=z.b?prRh(z):prIn(z.W,u);
  return `<tr><td><b>${esc(z.n)}</b></td><td>${w&&h?esc(prLen(w,u)+' x '+prLen(h,u)):'—'}</td><td class="num">${w&&h?esc(prArea(w*h,u)):'—'}</td><td>${esc(PR_ZONE[prZone(z)][0])}</td><td>${esc(n.dirs.join(', ')||'—')}</td><td class="code">${esc(n.notes.join('. '))}</td></tr>`;}).join('')}</tbody></table></div>`;}
async function prWindLoad(force){const p=prD(),pid=PR.pid,la=p.lat,lo=p.lng;if(p.lat==null||PR.wbusy)return;if(!force&&(PR.wind||(p.wind&&!p.wind.fallback)))return;PR.wbusy=true;if(PR.tab==='analysis'&&!prTyping())render();let w;
  try{w=await prWindGet(+p.lat,+p.lng);}catch(_){w=prWindCity(+p.lat,+p.lng);}PR.wbusy=false;if(PR.pid!==pid||prD().lat!==la||prD().lng!==lo){if(S.view==='dpres'&&PR.tab==='analysis'&&!prTyping())render();return;}PR.wind=w;PR.ic={};
  if(!w.fallback&&prCan()){const q=prD();prSave({...q,wind:w},null,false);}if(S.view==='dpres'&&PR.tab==='analysis'&&!prTyping())render();}
const prTyping=()=>{const a=document.activeElement;return !!(a&&a.closest&&a.closest('#prBody')&&/^(INPUT|TEXTAREA)$/.test(a.tagName)&&a.type!=='file');};

/* ---------- slides ---------- */
const PR_W=16.54,PR_H=11.69;   // A3 landscape, inches
/* "Design highlights": only what the plan does well, each point true for this plan */
function prGood(p,wd){const G=[],nm=z=>String(z.n||'').toLowerCase(),list=a=>{const u=[...new Set(a.map(x=>nm(x.z||x)))];return u.length>5?u.slice(0,5).join(', ')+' and more':u.length>1?u.slice(0,-1).join(', ')+' and '+u[u.length-1]:u.join('');},st=prStats(p),u=p.unit,N=+p.north||0;
  const all=(p.floors||[]).flatMap(f=>f.rooms.map(z=>({z,f,n:prRoomNotes0(z,p,wd)}))),lived=x=>['pub','semi','priv'].includes(prZone(x.z))&&pdKind(x.z)!=='shop',pl=(a,o,m)=>a.length===1?o:m;
  const cross=all.filter(x=>lived(x)&&x.n.notes.some(t=>/^Cross/.test(t)));
  if(cross.length)G.push(['Fresh air through the rooms',`The ${list(cross)} ${pl(cross,'has','have')} windows on two sides, so the breeze comes in and flows through.`]);
  const morn=all.filter(x=>lived(x)&&x.n.dirs.some(d=>d==='East'||d==='North-east'||d==='South-east'));
  if(morn.length)G.push(['Morning sunlight',`The ${list(morn)} ${pl(morn,'gets','get')} the gentle morning sun, bright and fresh at the start of the day.`]);
  const north=all.filter(x=>lived(x)&&x.n.dirs.includes('North'));
  if(north.length)G.push(['Soft daylight',`North windows give the ${list(north)} even, glare-free light all day.`]);
  const v=[];(p.floors||[]).forEach(f=>{if(!f.rooms.some(z=>z.b))return;f.rooms.forEach(z=>{if(!z.b)return;const w=prWhere(z,f,N),n=String(z.n||'').toUpperCase();if(/KITCHEN/.test(n)&&!/STORE|UTILITY|WASH/.test(n)&&w==='south-east')v.push(`${nm(z)} in the south-east (Agni)`);else if(/MASTER/.test(n)&&prZone(z)==='priv'&&!/TOILET|BATH|WASH|W\.?C|DRESS|BALCONY|WARDROBE/.test(n)&&w==='south-west')v.push(`${nm(z)} in the south-west (Nairuthi)`);else if(/POOJA|PUJA/.test(n)&&(w==='north-east'||w==='east'||w==='north'))v.push(`${nm(z)} in the ${w}`);});});
  if(v.length)G.push(['Vastu-friendly placement',`${[...new Set(v)].slice(0,4).join('; ').replace(/^./,c=>c.toUpperCase())}.`]);
  const bed=all.filter(x=>prZone(x.z)==='priv'),serv=all.filter(x=>prZone(x.z)==='serv');
  const beds=bed.filter(x=>pdKind(x.z)==='bed');if(beds.length)G.push(['Privacy',`The bedroom${beds.length>1?'s have':' has'} ${beds.length>1?'their':'its'} own private zone in the plan.`]);
  const grp=(p.floors||[]).filter(f=>{const w=f.rooms.filter(z=>z.b&&(prZone(z)==='serv'||pdKind(z)==='kitchen'));if(w.length<2)return false;return new Set(w.map(z=>prWhere(z,f,N)).filter(Boolean)).size<=2;});
  if(grp.length)G.push(['Smart services',`On the ${list(grp.map(f=>({n:f.n})))}, the wet areas sit together, which keeps plumbing runs short and maintenance easy.`]);
  if(st.open>0)G.push(['Open space',`${prArea(st.open,u)} of the plot stays open for light, air, parking and a garden.`]);
  const lg=+p.perm.gc||0,lf=+p.perm.far||0;if(st.plot&&(lg||lf)&&(!lg||st.gc<=lg)&&(!lf||st.far<=lf))G.push(['Within the rules',`Ground coverage ${Math.round(st.gc)}% and FAR ${st.far.toFixed(2)} sit within the permitted limits entered.`]);
  return G.slice(0,6);}
/* presentation look: warm clay accent, serif titles, the company's name on every page */
const PR_ST={acc:'a9583a',ink:'2a2320',mute:'7a6f68',cream:'f6efe6',line:'d9cbbd',head:'f3ebe2'};
async function prSlides(onStep){const p=prD();onStep&&onStep('Map');await prPicsReady();const map=await prMapImg(p);onStep&&onStep('3D views');const snaps=PR.snaps||await prSnaps();if(snaps.length)PR.snaps=snaps;
  PR.pos=1;try{return prSlides0(onStep,{map,snaps}).map(S_=>S_.filter(Boolean));}finally{PR.pos=0;}}
function prSlides0(onStep,pre){const p=prD(),u=p.unit,st=prStats(p),wd=PR.wind||p.wind||null,co=(orgMain().name||orgName()),S_=[],step=t=>onStep&&onStep(t);
  const kick=String(co||'').toUpperCase().split(' ').map(w=>w.split('').join(' ')).join('   ');
  const head=(t,sub)=>[{t:'bar'},{t:'text',s:kick,x:0.6,y:0.28,w:9,h:0.25,size:8.5,bold:1,color:PR_ST.acc},{t:'text',s:t,x:0.6,y:0.52,w:14,h:0.6,size:26,bold:1,font:'serif',color:PR_ST.ink},sub?{t:'text',s:sub,x:0.6,y:1.08,w:14,h:0.35,size:12,color:PR_ST.mute}:null,{t:'rule',x:0.6,y:1.42,w:PR_W-1.2},{t:'rule',x:0.6,y:PR_H-0.62,w:PR_W-1.2},{t:'text',s:`${p.title||pname(PR.pid)}  ·  Design presentation  ·  ${co}`,x:0.6,y:PR_H-0.5,w:12,h:0.3,size:8.5,color:PR_ST.mute},{t:'pageno'}].filter(Boolean);
  const map=pre.map;
  const snaps=pre.snaps;const iso=typeof prIso==='function'?prIso(p):null;
  S_.push([{t:'fill',color:'ffffff'},{t:'rect',x:0,y:0,w:6.2,h:PR_H,color:PR_ST.acc},{t:'text',s:kick,x:0.6,y:0.7,w:5.2,h:0.3,size:9,bold:1,color:'ffffff'},{t:'text',s:p.title||pname(PR.pid),x:0.6,y:3.0,w:5.2,h:2.8,size:38,bold:1,font:'serif',color:'ffffff'},{t:'text',s:`Design presentation${p.client?'\nfor '+p.client:''}`,x:0.6,y:6.0,w:5.2,h:1,size:16,color:'f8e9de'},
    {t:'text',s:[p.lat!=null?`${(+p.lat).toFixed(5)}, ${(+p.lng).toFixed(5)}`:'',st.plot?`Plot ${prArea(st.plot,u)} · road on the ${String(p.road).toLowerCase()}`:'',new Date().toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'})].filter(Boolean).join('\n'),x:0.6,y:7.3,w:5.2,h:1.4,size:11.5,color:'f8e9de'},{t:'text',s:co+(orgMain().phone?'\n'+orgMain().phone:''),x:0.6,y:PR_H-1.4,w:5.2,h:0.9,size:13,bold:1,color:'ffffff'},
    snaps.length?{t:'img',d:snaps[0].img,x:6.5,y:0.6,w:9.6,h:6}:iso?{t:'img',d:iso,x:6.5,y:0.5,w:9.6,h:8.9}:null,snaps.length&&iso?{t:'img',d:iso,x:11.3,y:6.8,w:4.8,h:4.45}:null,snaps[1]?{t:'img',d:snaps[1].img,x:6.5,y:6.8,w:4.6,h:2.9}:null].filter(Boolean));
  step('Site');const site=prSiteImg(p,1400,1000);
  S_.push([...head('Site and location',p.lat!=null?`${(+p.lat).toFixed(5)}, ${(+p.lng).toFixed(5)}`:'Plot details'),map?{t:'img',d:map,x:0.6,y:1.7,w:7.4,h:5.55}:PR.pos?null:{t:'text',s:p.lat!=null?'The map could not be loaded (no internet connection when the presentation was made). Make it again online to include the map.':'Map: add the Google Maps pin of the plot.',x:0.6,y:2,w:7,h:1,size:14,color:'8a938e'},{t:'img',d:site,x:8.4,y:1.7,w:7.5,h:5.36},
    {t:'table',rows:[['Plot size',prIn(p.pw,u)&&prIn(p.pl,u)?`${prLen(prIn(p.pw,u),u)} x ${prLen(prIn(p.pl,u),u)}`:'—'],['Plot area',st.plot?prArea(st.plot,u):'—'],['Road',`${p.road}${p.roadW?', '+prLen(prIn(p.roadW,u),u)+' wide':''}`],['Setbacks front / rear / left / right',['f','r','l','s'].map(k=>p.sb[k]?prLen(prIn(p.sb[k],u),u):'—').join(' / ')]],x:0.6,y:7.7,w:15.3,cw:[4,11.3],size:12}]);
  if(prPic('s0')||prPic('s1'))S_.push([...head('Site photos','The plot and its street, as they are today'),...['s0','s1'].filter(k=>prPic(k)).map((k,j,a)=>({t:'img',d:prPic(k),x:a.length>1?0.6+j*7.75:2.6,y:1.7,w:a.length>1?7.5:11.5,h:8.4})),{t:'text',s:'Imagery: Google Maps / Google Earth',x:0.6,y:PR_H-0.95,w:8,h:0.3,size:9,color:PR_ST.mute}]);
  step('Sun and wind');const sun=prSunImg(p,1000,1000);
  if(iso)S_.push([...head('Site analysis: sun path','The house on its plot, with the sun of 21 June (dark) and 21 December (light)'),{t:'img',d:iso,x:0.6,y:1.5,w:9.8,h:9.1},{t:'img',d:sun.img,x:10.8,y:1.6,w:5.1,h:5.1},
    {t:'text',s:sun.info.map(s=>`${s.l}: noon sun ${s.noon} deg high; rises ${s.rise.toLowerCase()}, sets ${s.set.toLowerCase()}.`).join('\n\n'),x:10.8,y:7.0,w:5.1,h:3.4,size:11.5,color:'333333'}]);
  S_.push([...head('Sun path and wind','How sun and breeze reach this plot through the year'),{t:'img',d:sun.img,x:0.6,y:1.6,w:7.4,h:7.4},(wd||!PR.pos)?{t:'img',d:prWindImg(p,wd,1000,1000),x:8.5,y:1.6,w:7.4,h:7.4}:null,
    {t:'text',s:[...sun.info.map(s=>`${s.l}: noon sun ${s.noon} deg high; rises ${s.rise.toLowerCase()}, sets ${s.set.toLowerCase()}.`),wd&&wd.season&&wd.season.summer?`Summer breeze from the ${prDirOf(wd.season.summer.from).toLowerCase()}${wd.season.monsoon?`, monsoon from the ${prDirOf(wd.season.monsoon.from).toLowerCase()}`:''}.`:''].filter(Boolean).join('\n'),x:0.6,y:9.2,w:15.3,h:1.6,size:12,color:'333333'}]);
  step('Statements');S_.push([...head('Area statement','Built-up areas worked out from the plans unless typed'),{t:'table',rows:[['Item','Value'],...prStatRows(p,st)],x:0.6,y:1.7,w:9.2,cw:[5.2,4],size:13,head:1},
    ...((ai=>ai?[{t:'img',d:ai,x:9.9,y:1.5,w:6.1,h:4.07}]:[])(typeof prAreaImg==='function'?prAreaImg(p):null)),{t:'text',s:'Highlights\n'+prHighlights(p,wd).map(h=>'-  '+h).join('\n'),x:10.0,y:5.9,w:5.9,h:4.6,size:12.5,color:'1d2420'}]);
  const F=(p.floors||[]).slice().sort((a,b)=>(+a.lv)-(+b.lv));
  for(const [i0,f] of F.entries()){const i=(p.floors||[]).indexOf(f);step(f.n);const rows=[['Space','Size','Area','Windows face']];f.rooms.slice(0,f.rooms.length>22?21:22).forEach(z=>{const w=z.b?prRw(z):prIn(z.L,u),h=z.b?prRh(z):prIn(z.W,u),n=prRoomNotes(z,p,wd);rows.push([z.n,w&&h?prLen(w,u)+' x '+prLen(h,u):'—',w&&h?prArea(w*h,u):'—',n.dirs.join(', ')||'—']);});if(f.rooms.length>22)rows.push([`+ ${f.rooms.length-21} more spaces`,'','','']);
    const geo=f.rooms.some(z=>z.b),drawn=geo?(typeof prRender==='function'?prRender(f,p,1500,1080):prPlanImg(f,p,'zone',1400,1000)):null,plan=prPic(i)||drawn,desc=(p.desc||{})[i]!=null?String(p.desc[i]).replace(/;? ?its connections could not be traced from the doors/g,'').replace(/; [^.;]*need a fan or an opening[^.]*/g,''):prDesc(f,p,wd),me=st.fl.find(x=>x.f===f);
    S_.push([...head(f.n||'Floor plan',`${prPic(i)?'As drawn by the architect  ·  ':''}Built-up ${prArea(me?me.bua:0,u)}  ·  carpet ${prArea(me?me.carpet:0,u)}`),plan?{t:'img',d:plan,x:0.5,y:1.45,w:10.3,h:9.6,fit:1}:PR.pos?null:{t:'text',s:'Add a plan picture for this floor on the Floor plans tab.',x:0.6,y:2,w:9,h:1,size:14,color:'8a938e'},
      {t:'table',rows,x:11.0,y:1.6,w:5.0,cw:[1.7,1.4,1.0,0.9],size:f.rooms.length>14?7.5:9,head:1},{t:'text',s:desc,x:11.0,y:Math.min(7.2,2.0+rows.length*0.27),w:5.0,h:PR_H-0.8-Math.min(7.2,2.0+rows.length*0.27),size:10,color:'1d2420'}]);
    if(prPic(i)&&!prPicB(i)&&drawn)S_.push([...head(`${f.n}: presentation plan`,'Finishes and furniture shown for presentation; walls, doors and windows from the drawing'),{t:'img',d:drawn,x:0.5,y:1.45,w:15.6,h:9.6,fit:1}]);
    if(f.rooms.some(z=>z.b)&&typeof prAir==='function'){const a=prAir(f,p,wd,'summer',1400,1000,prOv(i)),b2=prAir(f,p,wd,'winter',1400,1000,prOv(i));
      S_.push([...head(`${f.n}: air flow and sun`,'Summer breeze through windows and doors; low winter sun into the rooms'),{t:'img',d:a.img,x:0.5,y:1.45,w:7.7,h:8.2},{t:'img',d:b2.img,x:8.35,y:1.45,w:7.7,h:8.2},
        {t:'text',s:'Summer: '+a.note,x:0.6,y:9.8,w:7.5,h:1.1,size:10.5,color:'1d2420'},{t:'text',s:'Winter: '+b2.note,x:8.4,y:9.8,w:7.5,h:1.1,size:10.5,color:'1d2420'}]);}
    if(f.rooms.some(z=>z.b)){S_.push([...head(`${f.n}: zoning and circulation`,'Who uses which part of the house, and how people move from the entrance'),{t:'img',d:prPlanImg(f,p,'circ',1400,1000,prOv(i)),x:0.6,y:1.6,w:10.4,h:7.43},
      {t:'text',s:Object.entries(PR_ZONE).map(([k,[l]])=>{const r=f.rooms.filter(z=>prZone(z)===k);return r.length?`${l}: ${r.map(z=>z.n.toLowerCase()).slice(0,8).join(', ')}`:'';}).filter(Boolean).join('\n\n'),x:11.3,y:1.7,w:4.6,h:7.5,size:11.5,color:'1d2420'},
      {t:'text',s:'Sun and air in each room\n'+f.rooms.filter(z=>['pub','semi','priv'].includes(prZone(z))).map(z=>[z,prRoomNotes(z,p,wd).notes]).filter(([,n])=>n.length).slice(0,8).map(([z,n])=>`${z.n}: ${n.join('; ')}`).join('\n'),x:0.6,y:9.2,w:15.3,h:1.9,size:10,color:'333333'}]);}
  }
  if(snaps.length)S_.push([...head('3D views','Walls raised from the plans; shadows for 21 December, 10 am'),{t:'img',d:snaps[0].img,x:0.6,y:1.6,w:9.6,h:6},...(snaps[1]?[{t:'img',d:snaps[1].img,x:10.5,y:1.6,w:5.4,h:3.375}]:[]),...(snaps[2]?[{t:'img',d:snaps[2].img,x:10.5,y:5.2,w:5.4,h:3.375}]:[]),
    {t:'text',s:snaps.map(s=>s.l).join('   ·   '),x:0.6,y:7.8,w:15,h:0.4,size:11,color:'5b6560'}]);
  if(typeof prElev==='function'){const E=['North','South','East','West'].map(sd=>prElev(p,sd,1400,860));if(E.some(Boolean))S_.push([...head('Elevations','Basic elevations of the four sides, raised from the plans; finishes to be decided'),...E.map((d,k)=>d?{t:'img',d,x:k%2?8.35:0.5,y:k<2?1.45:6.25,w:7.7,h:4.73}:null).filter(Boolean)]);}
  {const R=prGood(p,wd);if(R.length)S_.push([...head('Design highlights','What this plan does well'),...R.flatMap(([h,t],k)=>{const x=0.6+(k%3)*5.1,y=1.8+Math.floor(k/3)*4.55;return [{t:'text',s:String(k+1).padStart(2,'0'),x,y,w:1.5,h:0.7,size:34,bold:1,font:'serif',color:PR_ST.acc},{t:'text',s:h,x,y:y+0.85,w:4.7,h:0.45,size:16,bold:1,font:'serif',color:PR_ST.ink},{t:'text',s:t,x,y:y+1.35,w:4.7,h:2.9,size:12,color:'333333'}];})]);}
  S_.push([{t:'fill',color:PR_ST.acc},{t:'text',s:kick,x:0.9,y:0.8,w:9,h:0.3,size:9,bold:1,color:'ffffff'},{t:'text',s:'Thank you.',x:0.9,y:3.6,w:14,h:1.2,size:46,bold:1,font:'serif',color:'ffffff'},{t:'text',s:[co,orgMain().phone||'',orgMain().email||'',orgMain().website||''].filter(Boolean).join('\n'),x:0.9,y:5,w:12,h:2,size:18,color:'e7f0eb'},{t:'text',s:'Areas are worked out from the drawings and are approximate until the final measured drawings. Check permitted coverage and FAR with the local authority.',x:0.9,y:PR_H-1.3,w:14,h:0.8,size:11,color:'b8c2bd'}]);
  return S_;}
/* text the PDF fonts cannot draw (Telugu, Hindi…) is drawn by the browser into a sharp picture */
const prLatin=t=>!/[^\x00-\xFF\u2018-\u201D\u2013\u2014\u00B7\u2022\u20B9\u00D7\u00B2\u2026]/.test(String(t||''));
function prTxtPic(t,wIn,size,bold,color,maxLines){const K=200,c=document.createElement('canvas'),g=c.getContext('2d'),px=size/72*K,font=`${bold?'700 ':''}${px}px "Noto Sans Telugu","Nirmala UI","Gautami","Noto Sans",sans-serif`;g.font=font;
  const L=[];String(t).split('\n').forEach(par=>{let cur='';par.split(/(\s+)/).forEach(wd=>{const tr=cur+wd;if(g.measureText(tr).width>wIn*K&&cur.trim()){L.push(cur.trim());cur=wd.trimStart();}else cur=tr;});L.push(cur.trim());});
  let R=maxLines&&L.length>maxLines?L.slice(0,maxLines):L;if(maxLines&&L.length>maxLines)R[maxLines-1]+='…';const lh=px*1.18;c.width=Math.ceil(wIn*K);c.height=Math.max(1,Math.ceil(R.length*lh+px*0.3));g.font=font;g.fillStyle='#'+(color||'1d2420');R.forEach((s,i)=>g.fillText(s,0,i*lh+px));
  return {d:c.toDataURL('image/png'),h:c.height/K};}
function prTblPic(b){const K=150,c=document.createElement('canvas'),g=c.getContext('2d'),px=b.size/72*K,rows=[];const fnt=bo=>`${bo?'700 ':''}${px}px "Noto Sans Telugu","Nirmala UI","Gautami","Noto Sans",sans-serif`;
  const wrap=(t,w,bo)=>{g.font=fnt(bo);const L=[];let cur='';String(t).split(/(\s+)/).forEach(wd=>{const tr=cur+wd;if(g.measureText(tr).width>w&&cur.trim()){L.push(cur.trim());cur=wd.trimStart();}else cur=tr;});L.push(cur.trim());return L;};
  let H=0;b.rows.forEach((r,ri)=>{const cells=r.map((x,ci)=>wrap(x,b.cw[ci]*K-10,(b.head&&ri===0)||ci===0)),h=Math.max(...cells.map(x=>x.length))*px*1.2+px*0.5;rows.push([cells,h,ri]);H+=h;});
  const maxH=(PR_H-0.7-b.y)*K;c.width=Math.ceil(b.w*K);c.height=Math.ceil(Math.min(H,maxH))+2;g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);let y=0;
  for(const [cells,h,ri] of rows){if(y+h>maxH)break;if(b.head&&ri===0){g.fillStyle='#e7f0eb';g.fillRect(0,y,c.width,h);}g.strokeStyle='#d2d7d4';g.beginPath();g.moveTo(0,y+h);g.lineTo(c.width,y+h);g.stroke();let x=0;cells.forEach((L,ci)=>{g.font=fnt((b.head&&ri===0)||ci===0);g.fillStyle='#1d2420';L.forEach((s,k)=>g.fillText(s,x+5,y+px*1.05+k*px*1.2));x+=b.cw[ci]*K;});y+=h;}
  return {d:c.toDataURL('image/png'),h:c.height/K};}
async function prPdf(slides){await loadJs('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',()=>window.jspdf);const pdf=new window.jspdf.jsPDF({unit:'in',format:'a3',orientation:'landscape'});pdf.setLineWidth(0.01);const hex=h=>[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)];
  slides.forEach((S_,i)=>{if(i)pdf.addPage('a3','landscape');S_.forEach(b=>{
    if(b.t==='fill'){pdf.setFillColor(...hex(b.color));pdf.rect(0,0,PR_W,PR_H,'F');}
    else if(b.t==='bar'){pdf.setFillColor(...hex(PR_ST.acc));pdf.rect(0,0,PR_W,0.09,'F');}
    else if(b.t==='rule'){pdf.setDrawColor(...hex(PR_ST.line));pdf.setLineWidth(0.012);pdf.line(b.x,b.y,b.x+b.w,b.y);pdf.setLineWidth(0.01);}
    else if(b.t==='pageno'){pdf.setFont('helvetica','normal');pdf.setFontSize(8.5);pdf.setTextColor(...hex(PR_ST.mute));pdf.text(String(i+1).padStart(2,'0'),PR_W-0.6,PR_H-0.5+8.5/72,{align:'right'});}
    else if(b.t==='rect'){pdf.setFillColor(...hex(b.color));pdf.rect(b.x,b.y,b.w,b.h,'F');}
    else if(b.t==='img'){try{const pr=pdf.getImageProperties(b.d),r=Math.min(b.w/pr.width,b.h/pr.height),w=pr.width*r,h=pr.height*r;pdf.addImage(b.d,'JPEG',b.x+(b.w-w)/2,b.y,w,h);}catch(_){}}
    else if(b.t==='text'&&!prLatin(b.s)){const im=prTxtPic(b.s,b.w,b.size,b.bold,b.color,Math.max(1,Math.floor(b.h/(b.size/72*1.18))));try{pdf.addImage(im.d,'PNG',b.x,b.y,b.w,Math.min(im.h,b.h+0.1),undefined,'FAST');}catch(_){}}
    else if(b.t==='table'&&b.rows.some(r=>r.some(c=>!prLatin(c)))){const im=prTblPic(b);try{pdf.addImage(im.d,'PNG',b.x,b.y,b.w,im.h,undefined,'FAST');}catch(_){}}
    else if(b.t==='text'){pdf.setFont(b.font==='serif'?'times':'helvetica',b.bold?'bold':'normal');pdf.setFontSize(b.size);pdf.setTextColor(...hex(b.color||'1d2420'));let L=pdf.splitTextToSize(prCl(b.s),b.w);const lh=b.size/72*1.18,max=Math.max(1,Math.floor(b.h/lh));if(L.length>max){L=L.slice(0,max);L[max-1]=L[max-1].replace(/\s*\S*$/,'')+'...';}pdf.text(L,b.x,b.y+b.size/72,{lineHeightFactor:1.18});}
    else if(b.t==='table'){const lh=b.size/72*1.5;let y=b.y;let stop=false;b.rows.forEach((r,ri)=>{if(stop)return;let x=b.x;const cells=r.map((c,ci)=>pdf.setFont('helvetica',(b.head&&ri===0)||ci===0?'bold':'normal').setFontSize(b.size)&&pdf.splitTextToSize(prCl(c),b.cw[ci]-0.1));const h=Math.max(...cells.map(c=>c.length))*b.size/72*1.15+lh*0.4;if(y+h>PR_H-0.7){stop=true;return;}
      if(b.head&&ri===0){pdf.setFillColor(...hex(PR_ST.head));pdf.rect(b.x,y,b.w,h,'F');}pdf.setDrawColor(...hex(PR_ST.line));pdf.line(b.x,y+h,b.x+b.w,y+h);cells.forEach((c,ci)=>{pdf.setFont('helvetica',(b.head&&ri===0)||ci===0?'bold':'normal');pdf.setFontSize(b.size);pdf.setTextColor(29,36,32);pdf.text(c,x+0.05,y+b.size/72*1.1);x+=b.cw[ci];});y+=h;});}});});
  return pdf.output('blob');}
async function prPptx(slides){await loadJs('https://cdnjs.cloudflare.com/ajax/libs/pptxgenjs/3.12.0/pptxgen.bundle.js',()=>window.PptxGenJS);const x=new window.PptxGenJS();x.defineLayout({name:'A3L',width:PR_W,height:PR_H});x.layout='A3L';
  slides.forEach((S_,i)=>{const s=x.addSlide();S_.forEach(b=>{if(b.t==='fill')s.background={color:b.color};else if(b.t==='bar')s.addShape(x.ShapeType.rect,{x:0,y:0,w:PR_W,h:0.09,fill:{color:PR_ST.acc.toUpperCase()},line:{color:PR_ST.acc.toUpperCase()}});
    else if(b.t==='rule')s.addShape(x.ShapeType.line,{x:b.x,y:b.y,w:b.w,h:0,line:{color:PR_ST.line.toUpperCase(),width:0.75}});
    else if(b.t==='pageno')s.addText(String(i+1).padStart(2,'0'),{x:PR_W-1.6,y:PR_H-0.55,w:1,h:0.3,fontSize:8.5,color:PR_ST.mute.toUpperCase(),align:'right',fontFace:'Calibri'});
    else if(b.t==='rect')s.addShape(x.ShapeType.rect,{x:b.x,y:b.y,w:b.w,h:b.h,fill:{color:b.color.toUpperCase()},line:{color:b.color.toUpperCase()}});
    else if(b.t==='img')s.addImage({data:b.d,x:b.x,y:b.y,w:b.w,h:b.h,sizing:{type:'contain',w:b.w,h:b.h}});
    else if(b.t==='text')s.addText(String(b.s),{x:b.x,y:b.y,w:b.w,h:b.h,fontSize:b.size,bold:!!b.bold,color:b.color||'1D2420',valign:'top',fontFace:b.font==='serif'?'Georgia':'Calibri',fit:'shrink'});
    else if(b.t==='table')s.addTable(b.rows.map((r,ri)=>r.map((c,ci)=>({text:String(c),options:{bold:(b.head&&ri===0)||ci===0,fill:b.head&&ri===0?{color:PR_ST.head.toUpperCase()}:undefined}}))),{x:b.x,y:b.y,w:b.w,colW:b.cw,fontSize:b.size,fontFace:'Calibri',border:{type:'solid',color:'D2D7D4',pt:0.5},autoPage:false});});});
  return await x.write({outputType:'blob'});}
function prMakeV(p,can){const ready=(p.floors||[]).length,pin=p.lat!=null;
  return `<div class="box"><div class="box-h">${ico('file-down')}<h2>Make the presentation</h2></div><div style="padding:0 16px 16px;display:grid;gap:12px">
    <ul class="pr-chk"><li>${pin?'✓':'○'} Google Maps pin ${pin?'':'(the map and sun path need it)'}</li><li>${p.pw&&p.pl?'✓':'○'} Plot size and setbacks</li><li>${ready?'✓':'○'} Floor plans ${ready?`(${p.floors.length})`:''}</li><li>${PR.wind||p.wind?'✓':'○'} Wind data ${PR.wind||p.wind?((PR.wind||p.wind).fallback?'(estimate — online data not reached)':''):'(loads on the Sun, wind & statements tab)'}</li></ul>
    <div class="crm-row"><button type="button" class="btn pri" data-prmake="pdf" ${ready?'':'disabled'}>${ico('file-down')}PDF (A3 landscape)</button><button type="button" class="btn" data-prmake="pptx" ${ready?'':'disabled'}>${ico('file-text')}PowerPoint</button>
     <button type="button" class="btn" data-prmake="lib" ${ready&&prCan()?'':'disabled'}>${ico('library')}Save PDF to the Drawings library</button><button type="button" class="btn ghost" data-prmake="preview" ${ready?'':'disabled'}>${ico('eye')}Preview slides</button></div>
    <div class="code" id="prMakeSt">${esc(PR.mbusy||'')}</div>
    <div class="note">${ico('info')}<span><b>To share a link with the client:</b> save the PDF to the Drawings library (Architecture › Design presentations), open it there and tap <b>Share</b> → guest link. The client opens it without the app.</span></div>
    <div id="prPrev" class="pr-prev"></div></div></div>`;}
async function prMake(k){if(PR.mbusy)return;if(k==='lib'&&!prCan()){toast('Saving to the Drawings library needs edit access.');return;}const say=t=>{PR.mbusy=t||'';const e=document.getElementById('prMakeSt');if(e)e.textContent=t;};
  const h=typeof bmTask==='function'?bmTask('Making the design presentation','Drawing the slides','layers'):null;
  try{PR.mbusy='Drawing the slides…';say('Drawing the slides…');const slides=await prSlides(t=>say('Drawing: '+t+'…'));const p=prD(),name=`${(p.title||pname(PR.pid)).replace(/[\\/:*?"<>|]+/g,' ').trim()} - design presentation`;
    if(k==='preview'){const el=document.getElementById('prPrev');if(el)el.innerHTML=slides.map((S_,i)=>`<div class="pr-sl">${prSlideHtml(S_,i)}<span class="code">Slide ${i+1}</span></div>`).join('');say('');return;}
    if(h)h.phase(k==='pptx'?'Making the PowerPoint':'Making the PDF');say(k==='pptx'?'Making the PowerPoint…':'Making the PDF…');
    const blob=k==='pptx'?await prPptx(slides):await prPdf(slides),file=name+(k==='pptx'?'.pptx':'.pdf');
    if(k==='lib'){say('Uploading to the Drawings library…');const up=await trUpload([new File([blob],file,{type:'application/pdf'})]);if(!up||!up.length)throw new Error('The PDF could not be uploaded.');const key='Design presentation',n=D.documents.filter(d=>d.project===PR.pid&&d.pres&&(d.dkey||d.title)===key).length;
      const ok=await write(()=>db.collection('documents').add({project:PR.pid,disc:'Architecture',grp:'Design presentations',dkey:key,title:key,cat:'Presentation',status:'Draft',rev:'R'+n,files:up,by:ME.id,at:Date.now(),pres:1}),'Saved: Drawings library › Architecture › Design presentations');say(ok?'Saved in the Drawings library. Open it there and tap Share for a guest link.':'');return;}
    await saveFile(file,blob);say(`${k==='pptx'?'PowerPoint':'PDF'} ready: ${slides.length} slides.`);}
  catch(e){say('');if(h)h.fail(e.message||'Stopped');toast(e.message||'Could not make the presentation');}finally{if(h)h.done();PR.mbusy='';}}
function prSlideHtml(S_,ix){const pc=v=>(v*100).toFixed(3)+'%';return `<div class="pr-slide">${S_.map(b=>b.t==='pageno'?`<div style="position:absolute;right:${pc(0.6/PR_W)};bottom:${pc(0.36/PR_H)};font-size:${(8.5/PR_W/72*100).toFixed(3)}cqw;color:#${PR_ST.mute}">${String((ix||0)+1).padStart(2,'0')}</div>`:b.t==='fill'?`<div style="position:absolute;inset:0;background:#${b.color}"></div>`:b.t==='bar'?`<div style="position:absolute;left:0;top:0;right:0;height:.8%;background:#${PR_ST.acc}"></div>`:b.t==='rule'?`<div style="position:absolute;left:${pc(b.x/PR_W)};top:${pc(b.y/PR_H)};width:${pc(b.w/PR_W)};border-top:1px solid #${PR_ST.line}"></div>`:b.t==='rect'?`<div style="position:absolute;left:${pc(b.x/PR_W)};top:${pc(b.y/PR_H)};width:${pc(b.w/PR_W)};height:${pc(b.h/PR_H)};background:#${b.color}"></div>`:
  b.t==='img'?`<img src="${b.d}" alt="" style="position:absolute;left:${pc(b.x/PR_W)};top:${pc(b.y/PR_H)};width:${pc(b.w/PR_W)};height:${pc(b.h/PR_H)};object-fit:contain">`:
  b.t==='text'?`<div style="position:absolute;left:${pc(b.x/PR_W)};top:${pc(b.y/PR_H)};width:${pc(b.w/PR_W)};height:${pc(b.h/PR_H)};overflow:hidden;font-size:${(b.size/PR_W/72*100).toFixed(3)}cqw;${b.bold?'font-weight:700;':''}${b.font==='serif'?'font-family:Georgia,\'Times New Roman\',serif;':''}color:#${b.color||'1d2420'};white-space:pre-wrap;line-height:1.25">${esc(b.s)}</div>`:
  b.t==='table'?`<table style="position:absolute;left:${pc(b.x/PR_W)};top:${pc(b.y/PR_H)};width:${pc(b.w/PR_W)};font-size:${(b.size/PR_W/72*100).toFixed(3)}cqw;border-collapse:collapse">${b.rows.map((r,ri)=>`<tr>${r.map((c,ci)=>`<td style="border-bottom:1px solid #${PR_ST.line};padding:.2em .3em;${(b.head&&ri===0)||ci===0?'font-weight:700;':''}${b.head&&ri===0?`background:#${PR_ST.head};`:''}">${esc(c)}</td>`).join('')}</tr>`).join('')}</table>`:'').join('')}</div>`;}

/* ---------- plan pictures (PDF first page or photo), kept on this device ---------- */
function prIdb(){return new Promise((ok,no)=>{const r=indexedDB.open('bm-pres',1);r.onupgradeneeded=()=>r.result.createObjectStore('img');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});}
async function prImgLoad(){PR.imgs={};const pid=PR.pid;try{const d=await prIdb(),v=await new Promise(ok=>{const q=d.transaction('img').objectStore('img').get(pid);q.onsuccess=()=>ok(q.result||{});q.onerror=()=>ok({});});d.close();if(PR.pid===pid){PR.imgs=v||{};if(S.view==='dpres'&&PR.tab==='plans')render();}}catch(_){}}
async function prImgPut(){try{const d=await prIdb();await new Promise((ok,no)=>{const t=d.transaction('img','readwrite');t.objectStore('img').put(PR.imgs,PR.pid);t.oncomplete=ok;t.onerror=()=>no(t.error);});d.close();}catch(_){toast('The plan picture could not be kept on this device.');}}
async function prImgFile(i,f){if(!f)return;const pid=PR.pid;let url='';try{if(/pdf/i.test(f.type)||/\.pdf$/i.test(f.name)){await loadPdfJs();const doc=await pdfjsLib.getDocument({data:new Uint8Array(await f.arrayBuffer())}).promise,pg=await doc.getPage(1),vp=pg.getViewport({scale:1}),s=Math.min(2.5,2400/Math.max(vp.width,vp.height)),v2=pg.getViewport({scale:s}),c=document.createElement('canvas');c.width=v2.width;c.height=v2.height;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);await pg.render({canvasContext:g,viewport:v2}).promise;url=c.toDataURL('image/jpeg',0.85);try{doc.destroy();}catch(_){}}
    else{const b=await createImageBitmap(f),s=Math.min(1,2400/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=b.width*s;c.height=b.height*s;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(b,0,0,c.width,c.height);try{b.close();}catch(_){}url=c.toDataURL('image/jpeg',0.85);}}
  catch(e){toast('This file could not be read as a plan picture.');return;}if(PR.pid!==pid)return;PR.imgs[i]=url;PR.ic={};await prImgPut();if(S.view==='dpres')render();}

/* ---------- events ---------- */
function prSet(o,path,v){const k=path.split('.');if(k.length===2){o[k[0]]={...(o[k[0]]||{}),[k[1]]:v};}else o[k[0]]=v;}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-prtab],[data-primp],[data-pradd],[data-prdel],[data-prrmadd],[data-prrmdel],[data-prwind],[data-prmake]');if(!b||S.view!=='dpres')return;const d=b.dataset;
  if(d.prtab){if(d.prtab!=='view3d')prDispose();PR.tab=d.prtab;render();return;}
  if(d.primp){prImport(d.primp);return;}
  if(d.prwind!==undefined){PR.wind=null;prWindLoad(true);return;}
  if(d.prmake){prMake(d.prmake);return;}
  const p=prD(),F=(p.floors||[]).map(f=>({...f,rooms:f.rooms.slice()}));
  if(d.pradd!==undefined){const lv=F.length?Math.max(...F.map(f=>+f.lv))+1:0;F.push({n:['Ground floor','First floor','Second floor','Third floor','Fourth floor'][lv]||'Floor '+lv,lv:Math.min(lv,5),rooms:[{n:'Living',L:'',W:'',f:''}]});}
  else if(d.prdel!==undefined){if(!confirm('Remove this floor from the presentation?'))return;const x=+d.prdel;F.splice(x,1);const sh=o=>{const r={};Object.keys(o||{}).forEach(k=>{if(!/^\d+$/.test(k)){r[k]=o[k];return;}const n=+k;if(n<x)r[n]=o[k];else if(n>x)r[n-1]=o[k];});return r;};p.desc=sh(p.desc);
    PR.snaps=null;PR.ic={};const old=PR.imgs;PR.imgs=sh(old);prSave({...p,floors:F},null,true).then(ok=>{if(ok)prImgPut();else{PR.imgs=old;if(S.view==='dpres')render();}});return;}
  else if(d.prrmadd!==undefined)F[+d.prrmadd].rooms.push({n:'',L:'',W:'',f:''});
  else if(d.prrmdel){const [i,j]=d.prrmdel.split('|').map(Number);F[i].rooms.splice(j,1);}
  PR.snaps=null;PR.ic={};prSave({...p,floors:F},null,true);});
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset||S.view!=='dpres')return;const d=t.dataset;
  if(d.primg!==undefined){prImgFile(+d.primg,t.files&&t.files[0]);t.value='';return;}
  if(d.prsite!==undefined){prImgFile('s'+(+d.prsite?1:0),t.files&&t.files[0]);t.value='';return;}
  if(d.prf||d.prfl||d.prrm){const p=prD();let re=t.tagName==='SELECT';
    if(d.prf==='unit'&&t.value!==p.unit){/* keep the same lengths in the new units */const old=p.unit,nu=t.value,cv=v=>{const mm=prIn(v,old);return mm?(nu==='m'?(mm/1000).toFixed(2):prFt(mm)):v;};
      p.pw=cv(p.pw);p.pl=cv(p.pl);p.roadW=cv(p.roadW);p.sb={f:cv(p.sb.f),r:cv(p.sb.r),l:cv(p.sb.l),s:cv(p.sb.s)};p.floors=p.floors.map(f=>({...f,buaT:f.buaT&&isFinite(parseFloat(f.buaT))?String(Math.round(old==='m'&&nu==='ft'?parseFloat(f.buaT)*10.7639:old==='ft'&&nu==='m'?parseFloat(f.buaT)/10.7639:parseFloat(f.buaT))):f.buaT,rooms:f.rooms.map(z=>z.b?z:{...z,L:cv(z.L),W:cv(z.W)})}));p.unit=nu;if(Object.values(p.desc||{}).some(v=>v&&String(v).trim())){p.desc={};toast('Units changed: the floor descriptions were written again in the new units.');}}
    else if(d.prf){prSet(p,d.prf,t.value);if(d.prf==='link'){const g=prPin(t.value);p.lat=g?g.lat:null;p.lng=g?g.lng:null;PR.wind=null;p.wind=null;re=true;}if(d.prf==='north')p.north=+t.value;
      if(/^(pw|pl|roadW|sb\.)/.test(d.prf)&&t.value.trim()&&!prIn(t.value,p.unit))toast(p.unit==='m'?'Type metres here, like 12.19 (or change Units to feet).':"Type feet and inches here, like 40' or 40'6\" (or change Units to metres).");}
    else if(d.prfl){const [i,k]=d.prfl.split('|');p.floors=(p.floors||[]).map((f,n)=>n===+i?{...f,[k==='bua'?'buaT':k]:k==='lv'?+t.value:t.value}:f);if(k==='bua'&&t.value.trim()&&!(parseFloat(String(t.value).replace(/,/g,''))>0))toast('Type the built-up area as a number of '+(p.unit==='m'?'sq.m':'sq.ft')+', like 1850.');}
    else{const [i,j,k]=d.prrm.split('|');p.floors=(p.floors||[]).map((f,n)=>n===+i?{...f,rooms:f.rooms.map((z,m)=>m===+j?{...z,[k]:t.value}:z)}:f);re=false;}
    PR.snaps=null;if(re)prSave(p,null,true);else prSaveSoon(p);}});
document.addEventListener('input',e=>{const t=e.target;if(!t||!t.dataset||t.dataset.prdesc===undefined||S.view!=='dpres')return;const p=prD();p.desc={...(p.desc||{}),[t.dataset.prdesc]:t.value.slice(0,3000)};prSaveSoon(p);});

setInterval(()=>{if(PR.three&&(S.view!=='dpres'||PR.tab!=='view3d'||!PR.three.r.domElement.isConnected))prDispose();},4000);
