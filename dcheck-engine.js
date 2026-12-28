/* ================= BuildMitr — Drawing Check engine =================
   Pure calculation: no screen, no network. Runs in a web worker and in Node (tests).
   DWG/DXF data -> plain shapes in mm -> sheets (views) -> sheets laid over each other -> rules -> findings.
   Every rule reports whether it RAN or was SKIPPED (and why), so a clean report never hides a check that could not run. */
(function(G){
'use strict';
const R=Math.round,hyp=Math.hypot,abs=Math.abs,PI=Math.PI;

/* ---------- text helpers ---------- */
function plain(s){return String(s==null?'':s).replace(/\\U\+([0-9A-Fa-f]{4})/g,(m,h)=>String.fromCharCode(parseInt(h,16))).replace(/\\S([^;^#\/]*)[\^#\/]([^;]*);/g,' $1/$2').replace(/\\P|\\n|\r?\n/g,'\n').replace(/\\~/g,' ')
  .replace(/\\[ACcFfHQTWpk][^;\\]*;/g,'').replace(/\\[LlOoKk]/g,'').replace(/\\([\\{}])/g,'\u0001$1').replace(/[{}]/g,m=>m).replace(/(^|[^\u0001])[{}]/g,'$1').replace(/\u0001/g,'')
  .replace(/%%[uUoOkK]/g,'').replace(/%%[cC]/g,'Ø').replace(/%%[dD]/g,'°').replace(/%%[pP]/g,'±').replace(/[\u201c\u201d\u2033]/g,'"').replace(/[\u2018\u2019\u2032]/g,"'").replace(/''/g,'"').replace(/[ \t]+/g,' ').trim();}
/* one length -> mm. 12'-6", 9", 1'6", 4 1/2", 230. bare = mm per plain number */
function len(s,bare){s=String(s).trim().replace(/^[±+]/,'');let m;
  if((m=/^(-?\d+(?:\.\d+)?)\s*'\s*-?\s*(?:(\d+(?:\.\d+)?)?(?:\s*(\d+)\/(\d+))?\s*"?)?$/.exec(s)))return (+m[1]*12+(+m[2]||0)+(m[3]?m[3]/m[4]:0))*25.4;
  if((m=/^(\d+(?:\.\d+)?)?(?:\s*(\d+)\/(\d+))?\s*"$/.exec(s))&&(m[1]||m[2]))return ((+m[1]||0)+(m[2]?m[2]/m[3]:0))*25.4;
  if((m=/^(\d+(?:\.\d+)?)\s*(mm|cm|m)?$/i.exec(s))){const v=+m[1],u=(m[2]||'').toLowerCase();return u==='mm'?v:u==='cm'?v*10:u==='m'?v*1000:v*(bare||1);}
  return NaN;}
const LEN='(?:\\d+(?:\\.\\d+)?\\s*\'\\s*-?\\s*(?:\\d+(?:\\.\\d+)?(?:\\s+\\d+\\/\\d+)?\\s*"?)?|\\d+(?:\\.\\d+)?(?:\\s+\\d+\\/\\d+)?\\s*"|\\d+(?:\\.\\d+)?\\s*(?:mm|cm|m)?)';
const SIZE=new RegExp('('+LEN+')\\s*[xX×*]\\s*('+LEN+')','i');
/* "9"X18"" / "230X450" -> [mm,mm]. A bare number under 60 is inches, else mm; "9X18"" takes the unit of its partner */
function size(s,room){s=String(s).replace(/('\s*-?\s*\d{1,2})([1357]\/[248])(?=\s*(?:"|''|$|[Xx×]))/g,'$1 $2');const m=SIZE.exec(s);if(!m)return null;let a=m[1].trim(),b=m[2].trim();
  if(!/['"m]/i.test(a)&&/["]/.test(b)&&!/'/.test(b))a+='"';
  const f=t=>{if(/['"a-z]/i.test(t))return len(t);const v=parseFloat(t);return room?(v<40?v*(/\.\d/.test(t)&&v<15?1000:304.8):v):v<60?v*25.4:v;};
  const x=f(a),y=f(b);return x>0&&y>0?[x,y]:null;}

/* ---------- DXF reader (gives the same shape of data as the DWG reader) ---------- */
function readDxf(txt){
  if(/^AutoCAD Binary DXF/.test(txt))throw new Error('Binary DXF is not supported — save it as DWG or ASCII DXF.');
  const ln=txt.split(/\r\n|\n|\r/),n=ln.length;let i=0;const pr=()=>{const c=parseInt(ln[i],10),v=ln[i+1];i+=2;return [c,v===undefined?'':v];};
  const db={header:{},entities:[],tables:{BLOCK_RECORD:{entries:[]},LAYER:{entries:[]},STYLE:{entries:[]},DIMSTYLE:{entries:[]}}};let sec='',blk=null,hv='';
  const recs=[];let cur=null;
  while(i<n-1){const [c,v]=pr();if(Number.isNaN(c))continue;
    if(c===0){cur={t:v.trim(),g:[]};recs.push(cur);}else if(cur)cur.g.push([c,v]);
    if(c===9)hv=v.trim();else if(hv==='$INSUNITS'&&c===70){db.header.INSUNITS=parseInt(v,10);hv='';}}
  const num=(r,c,d=0)=>{const x=r.g.find(q=>q[0]===c);return x?parseFloat(x[1]):d;},str=(r,c)=>{const x=r.g.find(q=>q[0]===c);return x?x[1].trim():'';},pt=(r,k)=>({x:num(r,10+k),y:num(r,20+k)}),all=(r,c)=>r.g.filter(q=>q[0]===c).map(q=>parseFloat(q[1]));
  let lastIns=null,lastPl=null;
  for(const r of recs){const T=r.t;
    if(T==='SECTION'){sec=str(r,2);continue;}if(T==='ENDSEC'){sec='';continue;}
    if(sec==='TABLES'&&T==='LAYER'){db.tables.LAYER.entries.push({name:str(r,2),off:num(r,62)<0,frozen:!!(num(r,70)&1),colorIndex:abs(num(r,62,7)),lineType:str(r,6)||'Continuous',lineweight:num(r,370,-3)});continue;}
    if(sec==='TABLES'&&T==='STYLE'){db.tables.STYLE.entries.push({name:str(r,2),font:str(r,3),widthFactor:num(r,41,1)});continue;}
    if(sec==='TABLES'&&T==='DIMSTYLE'){db.tables.DIMSTYLE.entries.push({name:str(r,2),DIMLFAC:num(r,144,1),DIMRND:num(r,45),DIMDEC:num(r,271,4)});continue;}
    if(sec==='BLOCKS'&&T==='BLOCK'){blk={name:str(r,2),basePoint:pt(r,0),entities:[]};db.tables.BLOCK_RECORD.entries.push(blk);continue;}
    if(T==='ENDBLK'){blk=null;continue;}
    if(sec!=='ENTITIES'&&!blk)continue;
    if(num(r,67)===1&&!blk)continue;               // paper space
    const out=blk?blk.entities:db.entities,o={type:T,layer:str(r,8),isVisible:num(r,60)!==1};
    const ez=r.g.filter(q=>q[0]===230).pop();if(ez)o.extrusionDirection={x:0,y:0,z:parseFloat(ez[1])};
    if(T==='LINE'){o.startPoint=pt(r,0);o.endPoint=pt(r,1);}
    else if(T==='LWPOLYLINE'){const vs=[];let v=null;r.g.forEach(([c,x])=>{if(c===10){v={x:+x,y:0,bulge:0};vs.push(v);}else if(c===20&&v)v.y=+x;else if(c===42&&v)v.bulge=+x;});o.vertices=vs;o.closed=!!(num(r,70)&1);}
    else if(T==='POLYLINE'){o.type='LWPOLYLINE';o.vertices=[];o.closed=!!(num(r,70)&1);lastPl=o;}
    else if(T==='VERTEX'){if(lastPl)lastPl.vertices.push({x:num(r,10),y:num(r,20),bulge:num(r,42)});continue;}
    else if(T==='SEQEND'){lastPl=null;continue;}
    else if(T==='CIRCLE'){o.center=pt(r,0);o.radius=num(r,40);}
    else if(T==='ARC'){o.center=pt(r,0);o.radius=num(r,40);o.startAngle=num(r,50)*PI/180;o.endAngle=num(r,51)*PI/180;}
    else if(T==='ELLIPSE'){o.center=pt(r,0);o.majorAxisEndPoint=pt(r,1);o.axisRatio=num(r,40,1);}
    else if(T==='SPLINE'){const xs=all(r,10),ys=all(r,20);o.controlPoints=xs.map((x,k)=>({x,y:ys[k]}));}
    else if(T==='SOLID'){o.pts=[pt(r,0),pt(r,1),pt(r,3),pt(r,2)];}
    else if(T==='TEXT'||T==='ATTRIB'){o.text=str(r,1);o.styleName=str(r,7);const j=num(r,72)||num(r,74)||num(r,73);o.startPoint=j&&r.g.some(q=>q[0]===11)?pt(r,1):pt(r,0);o.textHeight=num(r,40);if(T==='ATTRIB'){if(lastIns)lastIns.attribs.push({text:{text:o.text,startPoint:o.startPoint,textHeight:o.textHeight},layer:o.layer});continue;}}
    else if(T==='MTEXT'){o.styleName=str(r,7);o.text=r.g.filter(q=>q[0]===3||q[0]===1).map(q=>q[1]).join('');o.insertionPoint=pt(r,0);o.textHeight=num(r,40);o.attachmentPoint=num(r,71,1);o.rectWidth=num(r,41);}
    else if(T==='INSERT'){o.name=str(r,2);o.insertionPoint=pt(r,0);o.xScale=num(r,41,1);o.yScale=num(r,42,1);o.rotation=num(r,50)*PI/180;o.columnCount=num(r,70,1);o.rowCount=num(r,71,1);o.columnSpacing=num(r,44);o.rowSpacing=num(r,45);o.attribs=[];lastIns=o;}
    else if(T==='DIMENSION'){o.name=str(r,2);o.definitionPoint=pt(r,0);o.textPoint=pt(r,1);o.subDefinitionPoint1=pt(r,3);o.subDefinitionPoint2=pt(r,4);o.dimensionType=num(r,70);o.measurement=num(r,42);o.text=str(r,1);o.styleName=str(r,3);o.rotationAngle=num(r,50)*PI/180;}
    else if(T==='HATCH'){o.patternName=str(r,2);o.solidFill=num(r,70);o.boundaryPaths=[];let p=null,poly=false,edge=null,skip=true;
      r.g.forEach(([c,x])=>{if(c===92){poly=!!(+x&2);p={vertices:[]};o.boundaryPaths.push(p);skip=false;}else if(c===97||c===75)skip=true;else if(!skip&&p&&(c===10||(c===11&&!poly))){edge={x:+x,y:0};p.vertices.push(edge);}else if(!skip&&edge&&(c===20||(c===21&&!poly)))edge.y=+x;});}
    else continue;
    out.push(o);}
  return db;}

/* ---------- shapes ---------- */
/* k: L line · P polyline · C circle · A arc · T text · D dimension · H hatch */
function flatten(db){
  const out=[],blk={},hid=new Set();((db.tables.BLOCK_RECORD||{}).entries||[]).forEach(b=>blk[b.name]=b);
  ((db.tables.LAYER||{}).entries||[]).forEach(l=>{if(l.off||l.frozen)hid.add(l.name);});
  let lim=0;const I=[1,0,0,1,0,0];
  const mul=(m,n)=>[m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]];
  const bul=(vs,cl)=>{const r=[];const n=vs.length;for(let i=0;i<n;i++){const a=vs[i];r.push([a.x,a.y]);const b=vs[(i+1)%n];if(!a.bulge||(i===n-1&&!cl))continue;
      const t=4*Math.atan(a.bulge),d=hyp(b.x-a.x,b.y-a.y);if(!d)continue;const rad=d/2/Math.sin(t/2),an=Math.atan2(b.y-a.y,b.x-a.x)+PI/2-t/2,cx=a.x+rad*Math.cos(an),cy=a.y+rad*Math.sin(an),a0=Math.atan2(a.y-cy,a.x-cx),k=Math.max(2,Math.ceil(abs(t)/0.4));
      for(let q=1;q<k;q++)r.push([cx+abs(rad)*Math.cos(a0+t*q/k),cy+abs(rad)*Math.sin(a0+t*q/k)]);}return r;};
  function walk(es,m,dep,pl,bn){for(const e of es||[]){if(!e||e.isVisible===false)continue;if(++lim>3000000)throw new Error('This drawing is too large to check in one go.');
    const l=(e.layer&&e.layer!=='0')?e.layer:(pl||e.layer||'0');if(hid.has(l)||hid.has(e.layer))continue;
    const mir=e.extrusionDirection&&e.extrusionDirection.z<0&&!/^(LINE|MTEXT|DIMENSION|ELLIPSE|SPLINE)$/.test(e.type),M=mir?mul(m,[-1,0,0,1,0,0]):m;
    const q=(x,y)=>[M[0]*x+M[2]*y+M[4],M[1]*x+M[3]*y+M[5]],sc=hyp(M[0],M[1]);
    switch(e.type){
      case 'LINE':{const a=q(e.startPoint.x,e.startPoint.y),b=q(e.endPoint.x,e.endPoint.y);out.push({k:'L',l,p:[a,b],b:bn});break;}
      case 'LWPOLYLINE':case 'POLYLINE2D':case 'POLYLINE_2D':{const cl=e.closed!=null?e.closed:!!((e.flag||0)&(e.type==='LWPOLYLINE'?512:1));const v=bul(e.vertices||[],cl).map(p=>q(p[0],p[1]));if(v.length>1)out.push({k:'P',l,p:v,c:cl||(v.length>3&&hyp(v[0][0]-v[v.length-1][0],v[0][1]-v[v.length-1][1])<1e-6),b:bn});break;}
      case 'CIRCLE':{const c=q(e.center.x,e.center.y);out.push({k:'C',l,x:c[0],y:c[1],r:e.radius*sc,b:bn});break;}
      case 'ARC':{const c=q(e.center.x,e.center.y),s=q(e.center.x+e.radius*Math.cos(e.startAngle),e.center.y+e.radius*Math.sin(e.startAngle)),t=q(e.center.x+e.radius*Math.cos(e.endAngle),e.center.y+e.radius*Math.sin(e.endAngle));
        let sw=e.endAngle-e.startAngle;while(sw<=0)sw+=2*PI;out.push({k:'A',l,x:c[0],y:c[1],r:e.radius*sc,s,t,sw,cw:M[0]*M[3]-M[1]*M[2]<0,b:bn});break;}
      case 'ELLIPSE':{const mj=e.majorAxisEndPoint||{x:0,y:0},a=hyp(mj.x,mj.y),an=Math.atan2(mj.y,mj.x),v=[];for(let i=0;i<24;i++){const t=i/24*2*PI,x=a*Math.cos(t),y=a*(e.axisRatio||1)*Math.sin(t);v.push(q(e.center.x+x*Math.cos(an)-y*Math.sin(an),e.center.y+x*Math.sin(an)+y*Math.cos(an)));}out.push({k:'P',l,p:v,c:true,el:1,b:bn});break;}
      case 'SPLINE':{const v=((e.fitPoints&&e.fitPoints.length>1?e.fitPoints:e.controlPoints)||[]).map(p=>q(p.x,p.y));if(v.length>1)out.push({k:'P',l,p:v,c:false,b:bn});break;}
      case 'SOLID':{const v=(e.pts||[e.corner1,e.corner2,e.corner4,e.corner3]).filter(Boolean).map(p=>q(p.x,p.y));if(v.length>2)out.push({k:'H',l,p:v,solid:true,pat:'SOLID',b:bn});break;}
      case 'TEXT':case 'ATTDEF':{if(e.type==='ATTDEF')break;const c=q(e.startPoint.x,e.startPoint.y),s=plain(e.text);if(s)out.push({k:'T',l,x:c[0],y:c[1],h:(e.textHeight||0)*sc,s});break;}
      case 'MTEXT':{const s=plain(e.text),h=e.textHeight||0,ls=s.split('\n'),at=(e.attachmentPoint||1)-1,w=(e.rectWidth||0),col=at%3,row=Math.floor(at/3);const c=q(e.insertionPoint.x-(col===1?w*0:0),e.insertionPoint.y-(row===0?h*ls.length*0.75:row===2?-h*ls.length*0.75:0));if(s)out.push({k:'T',l,x:c[0],y:c[1],h:h*sc,s,mc:col});break;}
      case 'DIMENSION':{const a=e.subDefinitionPoint1,b=e.subDefinitionPoint2,ty=(e.dimensionType||0)&7,tp=e.textPoint||e.definitionPoint||{x:0,y:0},c=q(tp.x,tp.y);let v=0;
        if(a&&b&&ty<=1){if(ty===1)v=hyp(b.x-a.x,b.y-a.y);else{const r=e.rotationAngle!=null?e.rotationAngle:e.dimensionRotation!=null?e.dimensionRotation:null,dp=e.definitionPoint||{};let an=r;
              if(an==null)an=Math.atan2(b.y-a.y,b.x-a.x);v=abs((b.x-a.x)*Math.cos(an)+(b.y-a.y)*Math.sin(an));}
          const ms=+e.measurement||0;if(ms>0&&ms<1e9)v=ms;out.push({k:'D',l,st:e.styleName||'',x:c[0],y:c[1],s:plain(e.text),raw:String(e.text||''),v:v*sc,p:[q(a.x,a.y),q(b.x,b.y)]});}break;}
      case 'HATCH':{const v=[];(e.boundaryPaths||[]).forEach(p=>{let w=(p.vertices||[]).map(z=>[z.x,z.y]);if(!w.length&&p.edges)p.edges.forEach(g=>{if(g.start)w.push([g.start.x,g.start.y]);if(g.end)w.push([g.end.x,g.end.y]);if(g.center&&g.radius){w.push([g.center.x-g.radius,g.center.y-g.radius],[g.center.x+g.radius,g.center.y+g.radius]);}});
          if(w.length>1)v.push(w.map(z=>q(z[0],z[1])));});v.forEach(w=>out.push({k:'H',l,p:w,solid:!!e.solidFill||/SOLID/i.test(e.patternName||''),pat:e.patternName||'',b:bn}));break;}
      case 'INSERT':{const b=blk[e.name];if(!b||dep>8||/^\*D/i.test(e.name))break;const co=Math.cos(e.rotation||0),si=Math.sin(e.rotation||0),sx=e.xScale||1,sy=e.yScale||1,bp=b.basePoint||{x:0,y:0},nc=Math.min(Math.max(e.columnCount||1,1),200),nr=Math.min(Math.max(e.rowCount||1,1),200);
        for(let cx=0;cx<nc;cx++)for(let ry=0;ry<nr;ry++){const ox=cx*(e.columnSpacing||0),oy=ry*(e.rowSpacing||0);const T=[co*sx,si*sx,-si*sy,co*sy,e.insertionPoint.x+co*ox-si*oy,e.insertionPoint.y+si*ox+co*oy];walk(b.entities,mul(mul(M,T),[1,0,0,1,-bp.x,-bp.y]),dep+1,l,e.name);}
        (e.attribs||[]).forEach(a=>{const t=a.text&&a.text.text!=null?a.text:a;if(!t||!t.startPoint)return;const c=[m[0]*t.startPoint.x+m[2]*t.startPoint.y+m[4],m[1]*t.startPoint.x+m[3]*t.startPoint.y+m[5]],s=plain(t.text);if(s)out.push({k:'T',l:a.layer||l,x:c[0],y:c[1],h:(t.textHeight||0)*hyp(m[0],m[1]),s});});break;}
    }}}
  const ms=((db.tables.BLOCK_RECORD||{}).entries||[]).find(b=>/^\*?Model_Space$/i.test(b.name));
  walk(db.entities&&db.entities.length?db.entities:(ms?ms.entities:[]),I,0,'','');
  return out.filter(o=>{const b=bb(o);return b.every(Number.isFinite);});}
function bb(o){if(o.k==='C'||o.k==='A')return [o.x-o.r,o.y-o.r,o.x+o.r,o.y+o.r];if(o.k==='T'||o.k==='D'){if(o.k==='D'){const p=o.p;return [Math.min(o.x,p[0][0],p[1][0]),Math.min(o.y,p[0][1],p[1][1]),Math.max(o.x,p[0][0],p[1][0]),Math.max(o.y,p[0][1],p[1][1])];}const w=o.h*0.7*Math.max(...o.s.split('\n').map(z=>z.length)),dx=o.mc===1?w/2:o.mc===2?w:0;return [o.x-dx,o.y,o.x-dx+w,o.y+o.h];}
  let a=1/0,b=1/0,c=-1/0,d=-1/0;for(const p of o.p){if(p[0]<a)a=p[0];if(p[1]<b)b=p[1];if(p[0]>c)c=p[0];if(p[1]>d)d=p[1];}return [a,b,c,d];}
function scalePr(ps,s){if(s!==1)for(const o of ps){if(o.p)o.p=o.p.map(p=>[p[0]*s,p[1]*s]);if(o.x!=null){o.x*=s;o.y*=s;}if(o.r)o.r*=s;if(o.h)o.h*=s;if(o.v)o.v*=s;if(o.s&&Array.isArray(o.s))o.s=[o.s[0]*s,o.s[1]*s];if(o.t)o.t=[o.t[0]*s,o.t[1]*s];}return ps;}

/* ---------- layers ---------- */
const lyr=f=>l=>f(String(l).replace(/^.*(?:\$\d+\$|\|)/,''));
const NOGEO=/GRID|DIM|TEXT|TXT|NUM|NAME|ANNO|TITLE|LEAD/i;
const L_COL=lyr(l=>/COL(?!OU?R)/i.test(l)&&!NOGEO.test(l)&&!/COL[\w-]*[-_ ]?NO\b/i.test(l));
const L_BEAM=lyr(l=>(/BEAM/i.test(l)||/(^|[-_ ])(BM|PB|CB|LB)([-_ ]|$)/i.test(l))&&!NOGEO.test(l)&&!/BEAM[-_ ]?NO/i.test(l));
const L_WALL=lyr(l=>/WA{1,2}LL|BRICK|MASON|BLOCK ?WORK|PARTITION/i.test(l)&&!NOGEO.test(l)&&!/HATCH|HTCH|PATT|SWITCH|ELEV|PAPER|CLAD/i.test(l)&&!/^PDF/i.test(l));
const L_FTG=lyr(l=>/FOOT|FTG|FOUND|PEDESTAL|RAFT/i.test(l)&&!NOGEO.test(l)&&!/FOOT[-_ ]?NO/i.test(l));
const L_MEP=lyr(l=>/PIPE|DUCT|CPVC|U?PVC|SWR|SOIL|WASTE|DRAIN|SEW(ER|AGE)|WATER|RISER|CONDUIT|CABLE|TRAY|RACEWAY|SPRINK|FIRE|PLUMB|SANIT|HVAC|CHILL|REFRIG|(^|[-_ ])(AC|CW|HW|EL|ELEC|PL|FF)([-_ ]|$)/i.test(l)&&!NOGEO.test(l));
const L_DOOR=lyr(l=>/DOOR|(^|[-_ ])(DR|D)([-_ ]|$)/i.test(l));

/* ---------- units ---------- */
const UN={1:25.4,2:304.8,4:1,5:10,6:1000},UNN={'25.4':'inches','304.8':'feet','1':'mm','10':'cm','1000':'metres'};
function units(ps,ins){const dec=UN[ins],rs=[],hs=[];for(const o of ps){if((o.k==='P'&&o.c||o.k==='H')&&L_COL(o.l)){const b=bb(o),w=b[2]-b[0],h=b[3]-b[1];if(w>0&&h>0&&Math.max(w,h)/Math.min(w,h)<8)rs.push(Math.min(w,h));}else if(o.k==='C'&&L_COL(o.l))rs.push(o.r*2);else if(o.k==='T'&&o.h>0)hs.push(o.h);}
  const fit=s=>rs.filter(r=>r*s>=149&&r*s<=1000).length/(rs.length||1);let best=dec||0,why='set in the drawing';
  if(rs.length>=3){const c=[1,25.4,304.8,1000,10].map(s=>[s,fit(s)]).sort((a,b)=>b[1]-a[1])[0];if((!dec||fit(dec)<0.4)&&c[1]>=0.6){best=c[0];why='worked out from the column sizes';}}
  if(!best){hs.sort((a,b)=>a-b);const m=hs[hs.length>>1]||0;const c=[1,25.4,1000,304.8].find(s=>m*s>=40&&m*s<=700);best=c||1;why=c?'guessed from the text height':'not known, taken as mm';}
  return {s:best,name:UNN[String(best)],why,dec:dec?UNN[String(dec)]:'',warn:!dec||(best!==dec)};}

/* ---------- sheets ---------- */
const KINDS={arch:['Architectural floor plan','A'],column:['Column layout','S'],footing:['Footing layout','S'],plinth:['Plinth beam layout','S'],shutter:['Roof / slab beam layout','S'],slabrf:['Slab reinforcement','S'],plumb:['Plumbing & drainage','M'],elec:['Electrical','M'],elecslab:['Slab electrical (conduit) layout','M'],elecwall:['Wall electrical (switch & socket) layout','M'],hvac:['HVAC','M'],fire:['Fire fighting','M'],other:['Other (section, detail, schedule)','X']};
function kindOf(s){const u=s.toUpperCase();
  if(/\b(SECTION|ELEVATION|SCHEDULE|TYPICAL DETAIL|DETAILS?\b(?!.*(LAYOUT|PLAN)))/.test(u)&&!/LAYOUT|FLOOR PLAN/.test(u))return 'other';
  if(/PLUMB|DRAIN|WATER SUPPLY|SANITARY|SEWER|SEWAGE/.test(u))return 'plumb';if(/HVAC|DUCT|AIR.?CON|A\/C|\bAC\b(?=.*(ROOT|ROUT|LAYOUT|PLAN|PIP))|VENTILATION/.test(u)&&!/FURNITURE/.test(u))return 'hvac';if(/FIRE|SPRINKLER/.test(u))return 'fire';if(/\b(SLAB|CEILING|ROOF)\b/.test(u)&&/ELECTR|CONDUIT|\bLIGHT(ING)?\b|\bPOINTS?\b/.test(u)&&!/SKY ?LIGHT|REFLECTED/.test(u))return 'elecslab';if(/\bWALL\b/.test(u)&&/ELECTR|CONDUIT|\bPOINTS?\b|SWITCH|SOCKET/.test(u)||/SWITCH/.test(u)&&/SOCKET/.test(u))return 'elecwall';if(/ELECTR|LIGHTING|POWER LAYOUT|CONDUIT/.test(u))return 'elec';
  if(/PLINTH/.test(u))return 'plinth';if(/FOOTING|FOUNDATION|EXCAVATION/.test(u))return 'footing';if(/SLAB.*(REINF|STEEL|BAR)|REINF.*SLAB/.test(u))return 'slabrf';
  if(/SHUTTER|FRAMING|FORM ?WORK|CENTERING|BEAM.*(LAYOUT|PLAN)|SLAB.*(LAYOUT|PLAN)|ROOF.*LAYOUT/.test(u))return 'shutter';if(/COLUMN/.test(u))return 'column';if(/STAIR|\b(SITE|KEY|LOCATION|CEILING)\b.*PLAN/.test(u))return 'other';
  if(/PLAN\b|PLANNING|ARCH|FLOOR LAYOUT|FURNITURE/.test(u))return 'arch';return '';}
const ORD=['GROUND|G\\.?F\\b','FIRST|1ST|F\\.?F\\b','SECOND|2ND|S\\.?F\\b','THIRD|3RD|T\\.?F\\b','FOURTH|4TH','FIFTH|5TH','SIXTH|6TH','SEVENTH|7TH','EIGHTH|8TH','NINTH|9TH','TENTH|10TH','ELEVENTH|11TH','TWELFTH|12TH','THIRTEENTH|13TH','FOURTEENTH|14TH','FIFTEENTH|15TH'].map(x=>new RegExp('\\b(?:'+x+')'));
const LV=n=>n===-1?'Basement':n===0?'Ground':n===99?'Terrace':n==null?'—':['','First','Second','Third','Fourth','Fifth','Sixth','Seventh','Eighth','Ninth','Tenth'][n]||('Floor '+n);
function levelsOf(s){const u=s.toUpperCase();const r=[];if(/BASEMENT|CELLAR/.test(u))r.push(-1);ORD.forEach((x,i)=>{if(x.test(u))r.push(i);});if(!r.includes(0)&&/STILT|PARKING FLOOR/.test(u))r.push(0);
  if(r.length===2&&r[1]-r[0]>1&&/\bTO\b|-/.test(u)){const a=r[0],b=r[1];r.length=0;for(let i=a;i<=b;i++)r.push(i);}
  if(!r.length){const m=/((?:\d{1,2}\s*(?:ST|ND|RD|TH)?\s*[,&]\s*)*\d{1,2})\s*(?:ST|ND|RD|TH)?\s*FLOORS?\b/.exec(u);if(m)m[1].match(/\d+/g).forEach(x=>{if(+x>0&&+x<60)r.push(+x);});}
  if(!r.length&&/TERRACE|HEAD ?ROOM|PENT ?HOUSE/.test(u))r.push(99);return r;}
const FLOORT=/^(?:(?:STILT|CELLAR|BASEMENT|GROUND|FIRST|SECOND|THIRD|FOURTH|FIFTH|SIXTH|TERRACE|TYPICAL|1ST|2ND|3RD|4TH|5TH)\s+)+FLOOR(?:\s*\(.{0,24}\))?$/i;
const TITLE=/\b(LAYOUT|PLAN|PLANNING|DRAWING|SECTION|ELEVATION|SCHEDULE|DETAILS?|DRG)\b/i;
function views(ps,file){
  const bs=ps.map(bb),T=[];ps.forEach((o,i)=>{if(o.k!=='T')return;const ln=o.s.split('\n'),s=(FLOORT.test(ln[0].trim())&&/AREA|SFT|SQ/i.test(ln.slice(1).join(' '))?ln[0]:o.s).replace(/\n/g,' ');if(s.length<=90&&!/\bNOTES?\b|READ WITH|\bREFER\b|AS PER|\bSHALL\b|\bSEE\b|THIS DRAWING|DRAWING AND\b|PROPERTY OF|DISCREPANC|ANY OTHER/i.test(s)){const fo=FLOORT.test(s.trim());if((TITLE.test(s)&&kindOf(s))||fo)T.push({i,s:s.trim(),h:o.h,x:o.x,y:o.y,kind:kindOf(s)||'arch',lv:levelsOf(s),fo});}});
  const done=[];
  (function split(ix,dep,cell){
    const map=new Map(),par=ix.map((_,k)=>k),fd=a=>{while(par[a]!==a)a=par[a]=par[par[a]];return a;},un=(a,b)=>{a=fd(a);b=fd(b);if(a!==b)par[a]=b;};
    const put=(x,y,k)=>{const cx=Math.floor(x/cell),cy=Math.floor(y/cell);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){if(b<0||(b===0&&a<0)||(!a&&!b)||b>0||a>0){const q=map.get((cx+a)+','+(cy+b));if(q!=null)un(k,q);}}map.set(cx+','+cy,k);};
    ix.forEach((i,k)=>{const o=ps[i];if(o.k==='L'||o.k==='P'||o.k==='H'){const p=o.p,n=p.length;for(let j=0;j<n-(o.c?0:1);j++){const a=p[j],b=p[(j+1)%n],d=hyp(b[0]-a[0],b[1]-a[1]),m=Math.min(Math.ceil(d/cell),400);for(let q=0;q<=m;q++)put(a[0]+(b[0]-a[0])*q/(m||1),a[1]+(b[1]-a[1])*q/(m||1),k);}}
      else{const b=bs[i];put(b[0],b[1],k);put((b[0]+b[2])/2,(b[1]+b[3])/2,k);put(b[2],b[3],k);}});
    let cl={};ix.forEach((i,k)=>{const r=fd(k),b=bs[i],c=cl[r]||(cl[r]={ix:[],b:[1/0,1/0,-1/0,-1/0]});c.ix.push(i);for(let q=0;q<2;q++){c.b[q]=Math.min(c.b[q],b[q]);c.b[q+2]=Math.max(c.b[q+2],b[q+2]);}});
    cl=Object.values(cl).sort((a,b)=>(b.b[2]-b.b[0])*(b.b[3]-b.b[1])-(a.b[2]-a.b[0])*(a.b[3]-a.b[1]));
    const top=[];cl.forEach(c=>{const h=top.find(t=>c.b[0]>=t.b[0]-cell&&c.b[1]>=t.b[1]-cell&&c.b[2]<=t.b[2]+cell&&c.b[3]<=t.b[3]+cell);if(h){for(const z of c.ix)h.ix.push(z);}else top.push(c);});
    // a title standing a little away from its plan joins the nearest plan
    const big=top.filter(c=>c.ix.length>=15),sm=top.filter(c=>c.ix.length<15);
    if(!big.length&&ix.length>=15&&cell<8000)return split(ix,dep,cell*2);
    sm.forEach(c=>{let m=null,md=9000;big.forEach(g=>{const dx=Math.max(g.b[0]-c.b[2],c.b[0]-g.b[2],0),dy=Math.max(g.b[1]-c.b[3],c.b[1]-g.b[3],0),d=hyp(dx,dy);if(d<md){md=d;m=g;}});if(m)for(const z of c.ix)m.ix.push(z);});
    big.forEach(c=>{const set=new Set(c.ix),t=T.filter(q=>set.has(q.i)),mh=Math.max(0,...t.map(q=>q.h)),fl=t.filter(q=>q.fo),mt=fl.length>1?fl.concat(t.filter(q=>!q.fo&&q.kind==='arch'&&q.lv.length&&q.h>=Math.min(...fl.map(z=>z.h))*0.7&&!fl.some(z=>z.lv+''===q.lv+''))):t.filter(q=>q.h>=mh*0.7),key=new Set(mt.map(q=>q.kind+q.lv+(q.fo?R(q.x/3000)+','+R(q.y/3000):'')));
      if(key.size>1&&dep<3){const W=c.b[2]-c.b[0],H=c.b[3]-c.b[1],keep=c.ix.filter(i=>{const b=bs[i];return !((ps[i].k==='P'||ps[i].k==='L')&&((b[2]-b[0]>W*0.85)||(b[3]-b[1]>H*0.85&&H>W*0.4&&(b[2]-b[0]<50))||((b[2]-b[0])>W*0.8&&(b[3]-b[1])>H*0.8)));});
        if(keep.length<c.ix.length)return split(keep,dep+1,cell);
        // still together: each shape goes to the nearest title (titles normally sit under their plan)
        const gs=mt.map(q=>({q,ix:[]}));
        // first by whole groups of touching shapes (half the gap); a group holding one title keeps it
        const gr=new Map();{const cs=cell/2,mp=new Map(),pa=c.ix.map((_,k)=>k),f=a=>{while(pa[a]!==a)a=pa[a]=pa[pa[a]];return a;};c.ix.forEach((i,k)=>{const o=ps[i],pt=(x,y)=>{const X=Math.floor(x/cs),Y=Math.floor(y/cs);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const q=mp.get((X+a)+','+(Y+b));if(q!=null)pa[f(q)]=f(k);}mp.set(X+','+Y,k);};
            if(o.p){const n=o.p.length;for(let j=0;j<(o.c?n:n-1);j++){const A=o.p[j],B=o.p[(j+1)%n],m=Math.min(Math.ceil(hyp(B[0]-A[0],B[1]-A[1])/cs),800)||1;for(let q=0;q<=m;q++)pt(A[0]+(B[0]-A[0])*q/m,A[1]+(B[1]-A[1])*q/m);}}else{const b=bs[i],m=Math.min(Math.ceil((b[2]-b[0])/cs),40)||1;for(let q=0;q<=m;q++)pt(b[0]+(b[2]-b[0])*q/m,(b[1]+b[3])/2);}});
          c.ix.forEach((i,k)=>{const r=f(k),b=bs[i];let g=gr.get(r);if(!g)gr.set(r,g={ix:[],b:[1/0,1/0,-1/0,-1/0]});g.ix.push(i);for(let q=0;q<2;q++){g.b[q]=Math.min(g.b[q],b[q]);g.b[q+2]=Math.max(g.b[q+2],b[q+2]);}});}
        const G=[...gr.values()],mains=G.filter(g=>g.ix.length>=15);
        if(mains.length===mt.length){const pr=[];mains.forEach((g,a)=>mt.forEach((q,k)=>{const b=bs[q.i];pr.push([hyp(Math.max(g.b[0]-b[2],b[0]-g.b[2],0),Math.max(g.b[1]-b[3],b[1]-g.b[3],0)),a,k]);}));pr.sort((x,y)=>x[0]-y[0]);const ua={},uk={};pr.forEach(([d,a,k])=>{if(ua[a]||uk[k])return;ua[a]=uk[k]=1;done.push({ix:mains[a].ix.slice(),t:mt[k]});const D=done[done.length-1];D.gb=mains[a].b;});
          const nd=done.slice(-mains.length);G.forEach(g=>{if(g.ix.length>=15)return;let m=null,md=1/0;nd.forEach(D=>{const d=hyp(Math.max(D.gb[0]-g.b[2],g.b[0]-D.gb[2],0),Math.max(D.gb[1]-g.b[3],g.b[1]-D.gb[3],0));if(d<md){md=d;m=D;}});if(m)for(const z of g.ix)m.ix.push(z);});return;}
        c.ix.forEach(i=>{const b=bs[i],x=(b[0]+b[2])/2,y=(b[1]+b[3])/2;let m=0,md=1/0;gs.forEach((g,k)=>{const dy=y-g.q.y,d=abs(x-g.q.x)+(dy<-3000?abs(dy)*3:abs(dy)*0.6);if(d<md){md=d;m=k;}});gs[m].ix.push(i);});
        gs.forEach(g=>{if(g.ix.length>=15)done.push({ix:g.ix,t:g.q});});return;}
      mt.sort((a,b)=>b.h-a.h||(b.lv.length?1:0)-(a.lv.length?1:0));done.push({ix:c.ix,t:mt[0]||null});});
  })(ps.map((_,i)=>i),0,2000);
  const fk=kindOf(file.replace(/[_-]/g,' ')),fl=levelsOf(file.replace(/[_-]/g,' '));
  /* a sheet that holds one clear title of its own keeps that one, also when a floor name of a neighbour came first */
  done.forEach(d=>{const s=new Set(d.ix);if(d.t&&s.has(d.t.i))return;const own=T.filter(q=>s.has(q.i)),full=own.filter(q=>!q.fo&&q.lv.length),L=full.length?full:own;if(L.length&&new Set(L.map(q=>q.kind+q.lv)).size===1)d.t=L.sort((a,b)=>b.h-a.h)[0];});
  return done.map(d=>{const pr=d.ix.map(i=>ps[i]),b=[1/0,1/0,-1/0,-1/0];d.ix.forEach(i=>{const q=bs[i];b[0]=Math.min(b[0],q[0]);b[1]=Math.min(b[1],q[1]);b[2]=Math.max(b[2],q[2]);b[3]=Math.max(b[3],q[3]);});
    let kind=d.t?d.t.kind:fk,lv=d.t&&d.t.lv.length?d.t.lv:(done.length===1||!d.t?fl:[]);
    if(!kind){const n=f=>pr.filter(o=>(o.k==='L'||o.k==='P')&&f(o.l)).length;const w=n(L_WALL),be=n(L_BEAM),f=n(L_FTG),m=n(L_MEP),co=n(L_COL)+pr.filter(o=>o.k==='C'&&L_COL(o.l)).length;kind=m>w&&m>be&&m>5?'plumb':f>3?'footing':be>3&&be>=w?'shutter':w>5?'arch':co>3?'column':'other';}
    return {file,title:d.t?d.t.s:'(no title found)',sure:!!d.t,kind,lv,b,pr,n:pr.length};}).filter(v=>v.n>=15&&Math.max(v.b[2]-v.b[0],v.b[3]-v.b[1])>=3500).sort((a,b)=>b.n-a.n).slice(0,60);}

/* ---------- what is on a sheet ---------- */
const segsOf=(pr,f)=>{const r=[];for(const o of pr){if((o.k!=='L'&&o.k!=='P')||!f(o.l))continue;const p=o.p,n=p.length;for(let j=0;j<n-(o.c?0:1);j++){const a=p[j],b=p[(j+1)%n];if(hyp(b[0]-a[0],b[1]-a[1])>1)r.push([a[0],a[1],b[0],b[1],o.l]);}}return r;};
const rd=(b,x,y)=>hyp(Math.max(b[0]-x,x-b[2],0),Math.max(b[1]-y,y-b[3],0));
function columns(v){const bx=[],ok=(b,lo,hi)=>{const w=b[2]-b[0],h=b[3]-b[1],mn=Math.min(w,h),mx=Math.max(w,h);return mn>=lo&&mx<=hi&&mx/mn<=10;};
  const add=(b,o)=>{for(const c of bx){const ix=Math.min(c.b[2],b[2])-Math.max(c.b[0],b[0]),iy=Math.min(c.b[3],b[3])-Math.max(c.b[1],b[1]);if(ix>0&&iy>0){const A=(b[2]-b[0])*(b[3]-b[1]),B=(c.b[2]-c.b[0])*(c.b[3]-c.b[1]);if(ix*iy>0.5*Math.min(A,B)){if(o.hatch)c.pats.push([o.hatch,A]);if(A>B)c.b=b.slice();if(o.round)c.round=true;return;}}}
    bx.push({b:b.slice(),round:!!o.round,pats:o.hatch?[[o.hatch,(b[2]-b[0])*(b[3]-b[1])]]:[]});};
  const cand=(f,lo)=>{const ln=[];for(const o of v.pr){if(!f(o))continue;if(o.k==='P'&&(o.c||o.p.length>4)||o.k==='C'){const b=bb(o);if(ok(b,lo,2500))add(b,{round:o.k==='C'||o.el});}else if(o.k==='L'||o.k==='P')ln.push(o);}
    // columns drawn with loose lines: join lines that touch
    if(ln.length&&ln.length<20000){const key=p=>R(p[0]/5)+','+R(p[1]/5),m=new Map(),par=ln.map((_,i)=>i),fd=a=>{while(par[a]!==a)a=par[a]=par[par[a]];return a;};ln.forEach((o,i)=>o.p.forEach(p=>{const k=key(p);if(m.has(k))par[fd(i)]=fd(m.get(k));else m.set(k,i);}));const g={};ln.forEach((o,i)=>{(g[fd(i)]=g[fd(i)]||[]).push(o);});Object.values(g).forEach(q=>{if(q.length<3||q.length>24)return;const b=[1/0,1/0,-1/0,-1/0];q.forEach(o=>{const z=bb(o);b[0]=Math.min(b[0],z[0]);b[1]=Math.min(b[1],z[1]);b[2]=Math.max(b[2],z[2]);b[3]=Math.max(b[3],z[3]);});if(ok(b,lo,2500))add(b,{});});}
    for(const o of v.pr)if(o.k==='H'&&f(o)){const b=bb(o);if(ok(b,lo,2500))add(b,{hatch:(o.pat||'SOLID').toUpperCase()});}};
  cand(o=>L_COL(o.l),140);v.colBy='layer';
  if(bx.length<3&&['column','footing','plinth','shutter','arch'].includes(v.kind)){const keep=bx.length;v.pr.forEach(o=>{if(o.k==='H'&&o.solid){const b=bb(o);if(ok(b,190,1300)&&o.p.length<=8)add(b,{hatch:'SOLID'});}});if(bx.length>keep)v.colBy='solid hatch';}
  // hatches drawn on another layer still tell what kind of column it is
  for(const o of v.pr)if(o.k==='H'&&!L_COL(o.l)){const b=bb(o);if(ok(b,100,2500)){const c=bx.find(c=>b[0]>=c.b[0]-20&&b[1]>=c.b[1]-20&&b[2]<=c.b[2]+20&&b[3]<=c.b[3]+20);if(c)c.pats.push([(o.pat||'SOLID').toUpperCase(),(b[2]-b[0])*(b[3]-b[1])]);}}
  for(let i=bx.length-1,del=new Set(bx.filter(c=>bx.filter(d=>d!==c&&abs((d.b[2]-d.b[0])-(c.b[2]-c.b[0]))<5&&abs((d.b[3]-d.b[1])-(c.b[3]-c.b[1]))<5&&d.b[0]<=c.b[2]+5&&d.b[2]>=c.b[0]-5&&d.b[1]<=c.b[3]+5&&d.b[3]>=c.b[1]-5).length>=2));i>=0;i--)if(del.has(bx[i]))bx.splice(i,1);
  const lab=[];v.pr.forEach(o=>{if(o.k!=='T')return;const m=/^(?:SC|C|COL)\s*[-.]?\s*(\d{1,3}[A-Z]?)(?:$|[\s(,=:])/i.exec(o.s);if(m)lab.push({id:'C'+m[1].toUpperCase(),x:o.x,y:o.y,o,sz:size(o.s)});});
  const pairs=[];bx.forEach((c,i)=>lab.forEach((t,j)=>{const tb=bb(t.o),d=hyp(Math.max(c.b[0]-tb[2],tb[0]-c.b[2],0),Math.max(c.b[1]-tb[3],tb[1]-c.b[3],0));if(d<1800)pairs.push([d,i,j]);}));pairs.sort((a,b)=>a[0]-b[0]);const ui=new Set(),uj=new Set();
  pairs.forEach(([d,i,j])=>{if(ui.has(i)||uj.has(j))return;ui.add(i);uj.add(j);bx[i].id=lab[j].id;bx[i].sz=lab[j].sz;});
  v.looseLab=lab.filter((_,j)=>!uj.has(j)).length;
  return bx.map(c=>({b:c.b,id:c.id||'',sz:c.sz||null,round:c.round,pats:c.pats,cx:(c.b[0]+c.b[2])/2,cy:(c.b[1]+c.b[3])/2,w:c.b[2]-c.b[0],h:c.b[3]-c.b[1]}));}
function grids(v){const cs=v.pr.filter(o=>o.k==='C'&&o.r>=90&&o.r<=900),t=v.pr.filter(o=>o.k==='T'&&/^[A-Z]{0,2}\d{0,2}'?$/i.test(o.s)&&o.s.length&&o.s.length<=3),g=[];
  cs.forEach(c=>{const q=t.find(o=>{const b=bb(o);return hyp((b[0]+b[2])/2-c.x,(b[1]+b[3])/2-c.y)<c.r;});if(q)g.push({id:q.s.toUpperCase(),x:c.x,y:c.y});});
  const r={x:{},y:{}};[g.filter(q=>/^\d/.test(q.id)),g.filter(q=>!/^\d/.test(q.id))].forEach(a=>{if(a.length<2)return;const nx=new Set(a.map(q=>R(q.x/400))).size,ny=new Set(a.map(q=>R(q.y/400))).size,ax=nx>=ny?'x':'y';a.forEach(q=>{if(r[ax][q.id]==null)r[ax][q.id]=q[ax];});});return r;}
const near=(g,x,y,T)=>{const f=(o,v)=>{let m='',d=1/0;for(const k in o){const e=abs(o[k]-v);if(e<d){d=e;m=k;}}return m;};const a=f(g.x,x),b=f(g.y,y);return a&&b?`grid ${a}/${b}`:'';};

/* ---------- laying one sheet over another ---------- */
function wallPts(v){if(v.wp)return v.wp;const m=new Map();segsOf(v.pr,L_WALL).forEach(q=>{if(hyp(q[2]-q[0],q[3]-q[1])<200)return;[[q[0],q[1]],[q[2],q[3]]].forEach(p=>m.set(R(p[0]/20)+','+R(p[1]/20),p));});const a=[...m.values()];return v.wp=a.length>900?a.filter((_,i)=>i%Math.ceil(a.length/900)===0):a;}
function alignW(a,b,low=0.5){const A=wallPts(a),B=wallPts(b);if(A.length<12||B.length<12)return null;const m=new Map();for(const p of A)for(const q of B){const k=R((p[0]-q[0])/50)+','+R((p[1]-q[1])/50);m.set(k,(m.get(k)||0)+1);}
  const nb=(k)=>{const [i,j]=k.split(',').map(Number);let s=0;for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)s+=m.get((i+x)+','+(j+y))||0;return s;};const top=[...m.entries()].sort((x,y)=>y[1]-x[1]).slice(0,40).map(([k])=>[k,nb(k)]).sort((x,y)=>y[1]-x[1])[0];const [i,j]=top[0].split(',').map(Number),dx=[],dy=[];let n=0;for(const q of B){let md=80,mp=null;for(const p of A){const d=hyp(p[0]-q[0]-i*50,p[1]-q[1]-j*50);if(d<md){md=d;mp=p;}}if(mp){n++;dx.push(mp[0]-q[0]);dy.push(mp[1]-q[1]);}}
  const md=v=>v.sort((x,y)=>x-y)[v.length>>1];if(n<12||n/Math.min(A.length,B.length)<low)return null;return {dx:md(dx),dy:md(dy),by:`walls, ${n} of ${B.length} corners`,k:n/B.length,m:n/Math.min(A.length,B.length)};}
function align(a,b){ // shift to add to b so that it sits on a
  const A=a.cols,B=b.cols;let best=null;
  if(A.length>=3&&B.length>=3){const m=new Map(),q=100;for(const p of A)for(const r of B){const k=R((p.cx-r.cx)/q)+','+R((p.cy-r.cy)/q);m.set(k,(m.get(k)||0)+1+(p.id&&p.id===r.id?2:0));}
    const top=[...m.entries()].sort((x,y)=>y[1]-x[1]).slice(0,25);
    for(const [k] of top){const [i,j]=k.split(',').map(Number);const dx=[],dy=[];let n=0,s=0;for(const r of B){let md=300,mp=null;for(const p of A){const d=hyp(p.cx-r.cx-i*q,p.cy-r.cy-j*q);if(d<md){md=d;mp=p;}}if(mp){n++;s+=1+(mp.id&&mp.id===r.id?2:0);[[0,0],[2,0]].forEach(([z])=>dx.push(mp.b[z]-r.b[z]));[[1],[3]].forEach(([z])=>dy.push(mp.b[z]-r.b[z]));}}
      if(n<3)continue;const mode=v=>{const c={};v.forEach(z=>{const w=R(z/5);c[w]=(c[w]||0)+1;});const g=+Object.entries(c).sort((x,y)=>y[1]-x[1])[0][0],u=v.filter(z=>abs(z-g*5)<=7).sort((x,y)=>x-y);return u.length?u[u.length>>1]:0;};
      if(!best||s>best.s)best={s,n,dx:mode(dx),dy:mode(dy),of:Math.min(A.length,B.length)};}}
  if(best&&best.n>=3&&best.n/best.of>=0.4)return {dx:best.dx,dy:best.dy,by:`${best.n} of ${best.of} columns`};
  const gx=Object.keys(a.grid.x).filter(k=>k in b.grid.x),gy=Object.keys(a.grid.y).filter(k=>k in b.grid.y);
  if(gx.length&&gy.length){const md=v=>v.sort((x,y)=>x-y)[v.length>>1];return {dx:md(gx.map(k=>a.grid.x[k]-b.grid.x[k])),dy:md(gy.map(k=>a.grid.y[k]-b.grid.y[k])),by:'grid names'};}
  return alignW(a,b)||alignBox(a,b);}
/* last try, for floor plans of different floors with no columns or grid names: the building outline.
   The outer walls of the floors are lined up (each corner and the centre are tried) and the shift that puts the most lines on top of each other wins. */
const BOXNO=/HATCH|HTCH|PATT|FURN|FURNI|SANIT|FIXT|TREE|PLANT|CAR\b|VEHIC|LOGO|BORDER|SHEET|FRAME|NORTH|DEFPOINT|AXIS|CENTRE|CENTER|DOOR|WIN/i;
function outPts(v){if(v.op)return v.op;let a=v.pr?wallPts(v):(v.wp||[]);if(a.length<40&&v.pr){const m=new Map();segsOf(v.pr,l=>!NOGEO.test(l)&&!BOXNO.test(l)).forEach(q=>{if(hyp(q[2]-q[0],q[3]-q[1])<600)return;[[q[0],q[1]],[q[2],q[3]]].forEach(p=>m.set(R(p[0]/20)+','+R(p[1]/20),p));});const b=[...m.values()];a=b.length>1500?b.filter((_,i)=>i%Math.ceil(b.length/1500)===0):b;}return v.op=a;}
function pBox(P){if(P.length<12)return null;const xs=P.map(p=>p[0]).sort((x,y)=>x-y),ys=P.map(p=>p[1]).sort((x,y)=>x-y),q=f=>Math.floor((P.length-1)*f);return [xs[q(0.02)],ys[q(0.02)],xs[q(0.98)],ys[q(0.98)]];}
function alignBox(a,b){if(a.nobox||b.nobox||!a.pr||!b.pr||!(a.kind==='arch'||a.disc==='M')||!(b.kind==='arch'||b.disc==='M'))return null;const A=outPts(a),B=outPts(b),ba=pBox(A),bb2=pBox(B);if(!ba||!bb2)return null;
  const wa=ba[2]-ba[0],ha=ba[3]-ba[1],wb=bb2[2]-bb2[0],hb=bb2[3]-bb2[1];if(wa<2000||ha<2000||Math.abs(wa-wb)>0.3*Math.max(wa,wb)||Math.abs(ha-hb)>0.3*Math.max(ha,hb))return null;   // a floor of the same building is about the same size
  const c=150,K=(i,j)=>(i+2e6)*4e6+(j+2e6),G=a.opG||(a.opG=new Map());if(!G.size)A.forEach(p=>{const k=K(Math.floor(p[0]/c),Math.floor(p[1]/c));(G.get(k)||G.set(k,[]).get(k)).push(p);});
  const score=(dx,dy,t=c)=>{let n=0;for(const q of B){const x=q[0]+dx,y=q[1]+dy,i=Math.floor(x/c),j=Math.floor(y/c);let hit=false;for(let u=-1;u<=1&&!hit;u++)for(let w=-1;w<=1&&!hit;w++){const L=G.get(K(i+u,j+w));if(L)for(const p of L)if(abs(p[0]-x)<=t&&abs(p[1]-y)<=t){hit=true;break;}}if(hit)n++;}return n;};
  const C=[[ba[0]-bb2[0],ba[1]-bb2[1]],[ba[2]-bb2[2],ba[1]-bb2[1]],[ba[0]-bb2[0],ba[3]-bb2[3]],[ba[2]-bb2[2],ba[3]-bb2[3]],[(ba[0]+ba[2]-bb2[0]-bb2[2])/2,(ba[1]+ba[3]-bb2[1]-bb2[3])/2]];
  let best=null;for(const [dx,dy] of C){const n=score(dx,dy);if(!best||n>best.n)best={n,dx,dy};}if(best.n<12||best.n/Math.min(A.length,B.length)<0.15)return null;
  /* a fine search around the best one with a tight tolerance: walls rarely line up exactly at the outline, and a wall is two lines */
  {let fb={t:score(best.dx,best.dy,30),dx:best.dx,dy:best.dy};for(let u=-400;u<=400;u+=50)for(let w=-400;w<=400;w+=50){const t=score(best.dx+u,best.dy+w,30);if(t>fb.t)fb={t,dx:best.dx+u,dy:best.dy+w};}
    for(let u=-40;u<=40;u+=10)for(let w=-40;w<=40;w+=10){const t=score(fb.dx+u,fb.dy+w,8);if(!fb.t8||t>fb.t8)fb={...fb,t8:t,fx:fb.dx+u,fy:fb.dy+w};}
    best={n:score(fb.fx,fb.fy),dx:fb.fx,dy:fb.fy};}
  /* accepted only when the lines really lie on each other (30 mm), and clearly better than the same plan moved 1.5 m any way: a repeating pattern must not fool it */
  const m=Math.min(A.length,B.length),t30=score(best.dx,best.dy,30),f=t30/m,near=Math.max(...[[1500,0],[-1500,0],[0,1500],[0,-1500]].map(([u,w])=>score(best.dx+u,best.dy+w,30)));if(t30<12||f<0.35||t30<near*1.6)return null;
  return {dx:R(best.dx),dy:R(best.dy),by:`building outline (${R(f*100)}% of the lines meet — check that the floors sit right)`,box:1};}
const mv=(o,dx,dy)=>{const q={...o};if(o.p)q.p=o.p.map(p=>[p[0]+dx,p[1]+dy]);if(o.x!=null){q.x=o.x+dx;q.y=o.y+dy;}if(Array.isArray(o.s))q.s=[o.s[0]+dx,o.s[1]+dy];if(o.t)q.t=[o.t[0]+dx,o.t[1]+dy];return q;};

function hash(segs,c=1500){const m=new Map();segs.forEach((s,i)=>{const n=Math.max(1,Math.ceil(hyp(s[2]-s[0],s[3]-s[1])/(c*0.6)));let last='';for(let q=0;q<=n;q++){const k=Math.floor((s[0]+(s[2]-s[0])*q/n)/c)+','+Math.floor((s[1]+(s[3]-s[1])*q/n)/c);if(k===last)continue;last=k;(m.get(k)||m.set(k,[]).get(k)).push(i);}});
  return (x0,y0,x1,y1)=>{const r=new Set();for(let a=Math.floor(x0/c)-1;a<=Math.floor(x1/c)+1;a++)for(let b=Math.floor(y0/c)-1;b<=Math.floor(y1/c)+1;b++)(m.get(a+','+b)||[]).forEach(i=>r.add(i));return [...r].map(i=>segs[i]);};}
function clip(s,b){let t0=0,t1=1;const dx=s[2]-s[0],dy=s[3]-s[1];for(const [p,q] of [[-dx,s[0]-b[0]],[dx,b[2]-s[0]],[-dy,s[1]-b[1]],[dy,b[3]-s[1]]]){if(!p){if(q<0)return null;}else{const r=q/p;if(p<0){if(r>t1)return null;if(r>t0)t0=r;}else{if(r<t0)return null;if(r<t1)t1=r;}}}return [s[0]+dx*t0,s[1]+dy*t0,s[0]+dx*t1,s[1]+dy*t1];}
function cross(s,t){const d=(s[2]-s[0])*(t[3]-t[1])-(s[3]-s[1])*(t[2]-t[0]);if(abs(d)<1e-6)return null;const u=((t[0]-s[0])*(t[3]-t[1])-(t[1]-s[1])*(t[2]-t[0]))/d,w=((t[0]-s[0])*(s[3]-s[1])-(t[1]-s[1])*(s[2]-s[0]))/d;return u>=0&&u<=1&&w>=0&&w<=1?[s[0]+u*(s[2]-s[0]),s[1]+u*(s[3]-s[1])]:null;}

/* ---------- the check ---------- */
const mm=v=>R(v)+' mm',inch=v=>{const t=R(v/25.4*2)/2,f=Math.floor(t/12);return f?`${f}'-${t-f*12}"`:`${t}"`;};
const RULES={
 units:['Drawing units','All'],colmatch:['Column number and position the same on every structural layout','Structure'],colsize:['Column sizes between floors','Structure'],coldup:['Column numbers repeated or missing','Structure'],colfoot:['Every column has a footing','Structure'],beamsize:['Beam numbers and sizes','Structure'],slabthk:['Slab thickness written on roof layouts','Structure'],
 grid:['Grid spacing the same on every sheet','All'],archcol:['Architectural and structural columns match','Architecture × Structure'],door:['Columns blocking doors','Architecture × Structure'],wallbeam:['Beam under every long wall','Architecture × Structure'],sunken:['Toilets have a sunken slab below','Architecture × Structure'],base:['Electrical, plumbing and AC sheets use the same walls as the floor plan','MEP × Architecture'],roomdim:['Written room sizes match the drawn walls','Architecture'],free:['Columns standing inside rooms','Architecture × Structure'],shaft:['Shafts, ducts and lifts have an opening in the slab','Architecture × Structure'],
 mepcol:['Pipes and ducts passing through columns','MEP × Structure'],mepbeam:['Pipes and ducts crossing beams','MEP × Structure'],dim:['Typed-over dimensions','All'],note:['Unfinished notes','All'],room:['Room sizes','Architecture'],stair:['Stair riser and tread','Architecture'],codecol:['Minimum column size','Structure'],codebeam:['Minimum beam width','Structure']};
function check(vs,opt={}){
  /* how far two drawings may differ before it is reported, in mm */
  const TL=opt.fine?{size:2,shift:3,grid:2,arch:3,sch:3,ftg:5,room:15,dim:3,dimk:0.001,wall:8}:{size:12,shift:25,grid:10,arch:20,sch:15,ftg:30,room:60,dim:13,dimk:0.004,wall:30};
  const F=[],cov={},CAP=opt.cap||60;Object.keys(RULES).forEach(k=>cov[k]={rule:k,name:RULES[k][0],disc:RULES[k][1],ran:0,n:0,why:''});
  const ran=(k,v,w)=>{cov[k].ran++;if(v){const a=cov[k].vw=cov[k].vw||[],z=[v.i,w?w.i:-1].join();if(!a.includes(z))a.push(z);}},cnt=(k,n=1)=>{cov[k].t=(cov[k].t||0)+n;},skip=(k,w)=>{if(!cov[k].why.includes(w))cov[k].why+=(cov[k].why?'; ':'')+w;};
  const add=(rule,sev,v,x,y,title,detail,fix,o={})=>{cov[rule].n++;if(cov[rule].n>CAP)return;const X=x+(v.dx||0),Y=y+(v.dy||0);F.push({rule,sev,view:v.i,with:o.with!=null?o.with:null,x,y,X,Y,at:o.at!==undefined?o.at:near(v.grid,x,y)||(ref?near(ref.gridA,X,Y):''),lv:v.lv[0],title,detail,fix,ref:o.ref||'',disc:RULES[rule][1]});};
  vs.forEach(v=>{if(v.kind==='elecslab'||v.kind==='elecwall'){v.sub=v.kind;v.kind='elec';}});   // slab and wall electrical sheets are checked as electrical sheets
  vs.forEach((v,i)=>{v.i=i;v.cols=columns(v);v.grid=grids(v);v.disc=(KINDS[v.kind]||KINDS.other)[1];v.dx=v.dy=0;v.ok=false;});
  const S=vs.filter(v=>v.disc==='S'),A=vs.filter(v=>v.kind==='arch'),M=vs.filter(v=>v.disc==='M');const nm=v=>v.title==='(no title found)'?`${KINDS[v.kind][0]} (${v.file})`:v.title;
  const maxL=Math.max(0,...vs.flatMap(v=>v.lv.filter(l=>l<99)));vs.forEach(v=>{if(v.lv.includes(99))v.ter=1;if(v.lv.includes(99)&&(v.kind==='arch'||v.disc==='M'))v.lv=[maxL+(vs.some(w=>w!==v&&w.lv.includes(maxL)&&w.kind===v.kind)?1:0)];});
  /* one common origin: the structural sheet with most columns */
  let ref=S.filter(v=>v.kind!=='slabrf').concat(A).filter(v=>v.cols.length>=3).sort((a,b)=>(b.disc==='S')-(a.disc==='S')||b.cols.length-a.cols.length)[0]||vs.find(v=>Object.keys(v.grid.x).length&&Object.keys(v.grid.y).length)||A.filter(v=>wallPts(v).length>=12).sort((a,b)=>wallPts(b).length-wallPts(a).length)[0]||M.filter(v=>v.cols.length>=3).sort((a,b)=>b.cols.length-a.cols.length)[0]||M.filter(v=>wallPts(v).length>=12).sort((a,b)=>wallPts(b).length-wallPts(a).length)[0]||A.filter(v=>outPts(v).length>=12).sort((a,b)=>outPts(b).length-outPts(a).length)[0]||null;
  const AC=new Map();   // each pair is tried once
  if(ref){ref.ok=true;ref.by='base sheet';ref.gridA=ref.grid;let left=vs.filter(v=>v!==ref&&v.kind!=='other'),go=true;while(go){go=false;for(const v of left.slice()){let a=null,base=null;for(const b of [ref,...vs.filter(w=>w.ok&&w!==ref)]){const ck=b.i+','+v.i;if(!AC.has(ck))AC.set(ck,align(b,v));a=AC.get(ck);if(a){base=b;break;}}if(a){v.dx=a.dx+base.dx;v.dy=a.dy+base.dy;v.ok=true;v.by=a.by;left=left.filter(w=>w!==v);go=true;}}}
    if(!Object.keys(ref.gridA.x).length){const gq=v=>v.ok&&Object.keys(v.grid.x).length&&Object.keys(v.grid.y).length,g=vs.find(v=>v.disc==='S'&&gq(v))||vs.find(gq);if(g){ref.gridA={x:{},y:{}};for(const k in g.grid.x)ref.gridA.x[k]=g.grid.x[k]+g.dx;for(const k in g.grid.y)ref.gridA.y[k]=g.grid.y[k]+g.dy;}}}
  let rdN=0;const un=vs.filter(v=>v.kind!=='other'&&!v.ok);
  const cA=(v,c)=>({...c,b:[c.b[0]+v.dx,c.b[1]+v.dy,c.b[2]+v.dx,c.b[3]+v.dy],cx:c.cx+v.dx,cy:c.cy+v.dy});const at=(v)=>v.cA||(v.cA=v.cols.map(c=>cA(v,c)));
  const hit=(v,c,t=0)=>at(v).map(o=>{const ix=Math.min(c.b[2],o.b[2])-Math.max(c.b[0],o.b[0]),iy=Math.min(c.b[3],o.b[3])-Math.max(c.b[1],o.b[1]);return ix>-t&&iy>-t?[Math.max(ix,0)*Math.max(iy,0),o]:null;}).filter(Boolean).sort((a,b)=>b[0]-a[0]).map(z=>z[1])[0]||null;
  const inV=(v,x,y,p=0)=>x>=v.b[0]+v.dx-p&&x<=v.b[2]+v.dx+p&&y>=v.b[1]+v.dy-p&&y<=v.b[3]+v.dy+p;
  const txts=(v,re)=>v.pr.filter(o=>o.k==='T'&&re.test(o.s));
  /* 1. units */
  ran('units');cnt('units',vs.length);const us={};vs.forEach(v=>{if(v.un&&!us[v.file]){us[v.file]=1;if(v.un.warn)add('units','Low',v,(v.b[0]+v.b[2])/2,(v.b[1]+v.b[3])/2,`Units ${v.un.dec?'look wrong':'are not set'} in ${v.file}`,`The drawing ${v.un.dec?`says ${v.un.dec}, but its column sizes only make sense in ${v.un.name}`:'has no units set (INSUNITS)'}. It was checked as ${v.un.name} (${v.un.why}).`,'Set the right units with the UNITS command, so the file inserts at the right size in other drawings.',{at:''});}});
  /* 2. structural layouts against each other */
  const ordS=v=>v.kind==='footing'?-3:v.kind==='column'?-2:v.kind==='plinth'?-1.5:(v.lv[0]==null?50:v.lv[0]);
  const SC=S.filter(v=>v.kind!=='slabrf'&&v.cols.length>=3&&v.ok).sort((a,b)=>ordS(a)-ordS(b));
  if(SC.length>=2){for(let k=1;k<SC.length;k++){const up=SC[k],lo=SC[k-1];const same=ordS(up)<0&&ordS(lo)<0;ran('colmatch',up,lo);ran('colsize',up,lo);cnt('colmatch',up.cols.length+lo.cols.length);cnt('colsize',up.cols.length);
      at(up).forEach((c,ci)=>{const raw=up.cols[ci],o=hit(lo,c,0);
        if(!o){const byId=c.id&&at(lo).find(q=>q.id===c.id);if(byId){const d=hyp(byId.cx-c.cx,byId.cy-c.cy);add('colmatch','High',up,raw.cx,raw.cy,`${c.id} has moved by ${mm(d)}`,`${c.id} on "${nm(up)}" is ${mm(d)} away from ${c.id} on "${nm(lo)}".`,'Correct whichever layout is wrong before the footing or column is marked at site.',{with:lo.i});}
          else if(inV(lo,c.cx,c.cy,500)){const pl=raw.pats.some(p=>/CONC|AR-/.test(p[0]));add('colmatch',pl?'Low':'High',up,raw.cx,raw.cy,`${c.id||'A column'} has no column below it`,`It is on "${nm(up)}" but not on "${nm(lo)}".${pl?' Its hatch marks it as a planted column.':''}`,pl?'Confirm the beam carrying the planted column is designed for it.':'Add it to the layout below, or show it as a planted column and design the beam carrying it.',{with:lo.i});}
          return;}
        if(c.id&&o.id&&c.id!==o.id)add('colmatch','High',up,raw.cx,raw.cy,`Same column is called ${c.id} and ${o.id}`,`"${nm(up)}" says ${c.id}; "${nm(lo)}" says ${o.id} at the same place.`,'Use one number on every sheet, so the right steel goes into the right column.',{with:lo.i});
        const t=TL.size,face=(i)=>abs(c.b[i]-o.b[i])<=t,wC=c.w,hC=c.h,sameSz=abs(wC-o.w)<=t&&abs(hC-o.h)<=t;
        if(sameSz){const d=hyp(c.cx-o.cx,c.cy-o.cy);if(d>TL.shift)add('colmatch',d>75?'High':'Medium',up,raw.cx,raw.cy,`${c.id||'Column'} is shifted by ${mm(d)}`,`Position on "${nm(up)}" does not sit on "${nm(lo)}" (${mm(abs(c.cx-o.cx))} across, ${mm(abs(c.cy-o.cy))} up).`,'Align both layouts to the same grid distances.',{with:lo.i});}
        else{const big=wC>o.w+t||hC>o.h+t;const s=`${R(wC)}×${R(hC)} on "${nm(up)}", ${R(o.w)}×${R(o.h)} on "${nm(lo)}"`;
          if(same)add('colsize','Medium',up,raw.cx,raw.cy,`${c.id||'Column'} size differs between layouts`,`It is ${s} (mm).`,'Correct the wrong sheet.',{with:lo.i});
          else if(big)add('colsize','High',up,raw.cx,raw.cy,`${c.id||'Column'} is bigger above than below`,`It is ${s} (mm).`,'A column should not grow going up. Enlarge the lower column or correct the upper one.',{with:lo.i});
          else if(![[up,c],[lo,o]].some(([w,k])=>w.pr.some(q=>q.k==='T'&&/\bC\.?R\.?\b|REDUC/i.test(q.s)&&(/ALL|TYP/i.test(q.s)||rd(k.b,q.x+w.dx,q.y+w.dy)<1500))))add('colsize','Low',up,raw.cx,raw.cy,`${c.id||'Column'} reduces without a CR mark`,`It is ${s} (mm), and no CR (column reduction) mark was found.`,'Mark the reduction at this level and hatch the part that stops.',{with:lo.i});
          if(!((face(0)||face(2))&&(face(1)||face(3)))&&!(c.b[0]>=o.b[0]-t&&c.b[2]<=o.b[2]+t&&c.b[1]>=o.b[1]-t&&c.b[3]<=o.b[3]+t))add('colmatch','Medium',up,raw.cx,raw.cy,`${c.id||'Column'} faces do not line up`,`The size changes and no two faces stay in line between "${nm(up)}" and "${nm(lo)}".`,'Change the size on one side only, keeping the other faces in line.',{with:lo.i});}
      });
      if(!same&&up.kind==='shutter')at(lo).forEach((c,ci)=>{const raw=lo.cols[ci];if(hit(up,c,0)||(c.id&&at(up).some(q=>q.id===c.id))||!inV(up,c.cx,c.cy,500)||raw.pats.some(p=>!/SOLID/.test(p[0]))||[[up,c],[lo,c]].some(([w,k])=>w.pr.some(q=>q.k==='T'&&/\bT\.?C\.?\b|STOP|TERMINAT/i.test(q.s)&&rd(k.b,q.x+w.dx,q.y+w.dy)<1500)))return;add('colmatch','Low',lo,raw.cx,raw.cy,`${c.id||'A column'} does not continue to "${nm(up)}"`,`It is on "${nm(lo)}" but not on "${nm(up)}", and it is not marked as stopping.`,'Confirm it stops at this level and mark it, or add it to the upper layout.',{with:up.i});});
      if(same)at(lo).forEach((c,ci)=>{if(hit(up,c,0)||(c.id&&at(up).some(q=>q.id===c.id))||!inV(up,c.cx,c.cy,500))return;const raw=lo.cols[ci];add('colmatch','High',lo,raw.cx,raw.cy,`${c.id||'A column'} is missing on "${nm(up)}"`,`It is on "${nm(lo)}" but not on "${nm(up)}".`,'Add it to the layout, or remove it from the other one.',{with:up.i});});
      }}
  else{const w=S.length<2?'needs at least two structural layouts':'the structural layouts could not be laid over each other (columns not recognised)';skip('colmatch',w);skip('colsize',w);}
  S.forEach(v=>{if(v.kind==='slabrf'||!v.cols.length)return;const m={};v.cols.forEach(c=>{if(c.id)(m[c.id]=m[c.id]||[]).push(c);});const nId=v.cols.filter(c=>c.id).length;
    if(nId<3){skip('coldup',`no column numbers read on "${nm(v)}"`);return;}ran('coldup',v);ran('colsize',v);cov.colsize.ran--;cnt('coldup',v.cols.length);Object.entries(m).forEach(([id,a])=>{if(a.length>1)add('coldup',v.kind==='column'?'High':'Medium',v,a[1].cx,a[1].cy,`${id} is used ${a.length} times`,`${a.length} different columns on "${nm(v)}" carry the number ${id}.`,'Give each column its own number, unless your office groups equal columns under one number.');});
    if(v.kind==='column')v.cols.forEach(c=>{if(!c.id)add('coldup','Medium',v,c.cx,c.cy,'Column without a number',`A ${R(c.w)}×${R(c.h)} mm column on "${nm(v)}" has no number close to it.`,'Add the column number.');});
    v.cols.forEach(c=>{if(c.sz){const a=[c.w,c.h].sort((x,y)=>x-y),b=c.sz.slice().sort((x,y)=>x-y);if(!c.round&&(abs(a[0]-b[0])>TL.sch||abs(a[1]-b[1])>TL.sch))add('colsize','High',v,c.cx,c.cy,`${c.id} is drawn and written in different sizes`,`Written ${R(b[0])}×${R(b[1])}, drawn ${R(a[0])}×${R(a[1])} (mm) on "${nm(v)}".`,'Correct the text or the drawing.');}});});
  /* 3. footings */
  const FTS=S.filter(v=>v.kind==='footing');if(FTS.length)FTS.forEach(FT=>{const ft=FT.pr.filter(o=>(o.k==='P'&&o.c||o.k==='C')&&L_FTG(o.l)).map(bb).filter(b=>b[2]-b[0]>=500&&b[3]-b[1]>=500);
    if(ft.length<2)skip('colfoot','no closed footing outlines on a footing layer');else if(!FT.cols.length)skip('colfoot','no columns recognised on the footing layout');else{ran('colfoot',FT);cnt('colfoot',FT.cols.length);FT.cols.forEach(c=>{if(!ft.some(b=>c.cx>=b[0]&&c.cx<=b[2]&&c.cy>=b[1]&&c.cy<=b[3]))add('colfoot','High',FT,c.cx,c.cy,`${c.id||'A column'} has no footing`,`No footing outline surrounds it on "${nm(FT)}".`,'Add the footing, or confirm it stands on a combined footing or beam.');});}});
  else skip('colfoot','no footing layout in the set');
  /* 4. beams and slabs */
  S.filter(v=>v.kind==='shutter'||v.kind==='plinth').forEach(v=>{const L=[];v.pr.forEach(o=>{if(o.k!=='T')return;const m=/^((?:PB|CB|FB|LB|SB|MB|RB|B)\s*-?\s*\d{1,3}[A-Z]?)\b/i.exec(o.s);if(m)L.push({id:m[1].replace(/[\s-]/g,'').toUpperCase(),o,sz:size(o.s)});});
    if(L.length<2){skip('beamsize',`no beam numbers read on "${nm(v)}"`);}else{ran('beamsize',v);cnt('beamsize',L.length*2);cnt('codebeam',L.length);const sz=v.pr.filter(o=>o.k==='T'&&SIZE.test(o.s)&&!/^((?:PB|CB|FB|LB|SB|MB|RB|B|C|F)\s*-?\s*\d)/i.test(o.s)&&size(o.s)&&Math.max(...size(o.s))<2000);
      L.forEach(b=>{if(!b.sz){const lb=bb(b.o);let m=null,md=Math.max(b.o.h*9,1500);sz.forEach(o=>{const c=bb(o),d=hyp(Math.max(lb[0]-c[2],c[0]-lb[2],0),Math.max(lb[1]-c[3],c[1]-lb[3],0));if(d<md){md=d;m=o;}});if(m)b.sz=size(m.s);}
        if(!b.sz)add('beamsize','Medium',v,b.o.x,b.o.y,`${b.id} has no size`,`No size is written beside ${b.id} on "${nm(v)}".`,'Write the beam size, for example 9"X18".');});
      const g={};L.forEach(b=>(g[b.id]=g[b.id]||[]).push(b));Object.entries(g).forEach(([id,a])=>{const q=[...new Set(a.filter(b=>b.sz).map(b=>b.sz.map(R).join('×')))];if(q.length>1)add('beamsize','High',v,a[1].o.x,a[1].o.y,`${id} has two different sizes`,`"${nm(v)}" shows ${id} as ${q.join(' and ')} (mm).`,'Correct the size or renumber one of the beams.');});
      const sm={};L.forEach(b=>{if(b.sz&&!/^CB/.test(b.id)){const [w,d]=b.sz;if(w<198&&d>w)(sm[R(w)]=sm[R(w)]||[]).push(b);}});ran('codebeam',v);Object.entries(sm).forEach(([w,a])=>add('codebeam','Medium',v,a[0].o.x,a[0].o.y,`${a.length} beam${a.length>1?'s are':' is'} narrower than 200 mm`,`${[...new Set(a.map(b=>b.id))].slice(0,12).join(', ')} on "${nm(v)}": width ${w} mm.`,'Use at least 200 mm for beams that resist earthquake forces, or confirm these are not part of the frame.',{ref:'IS 13920:2016, clause 6.1.2'}));}
    if(v.kind==='shutter'){ran('slabthk',v);cnt('slabthk');if(!txts(v,/\bTHK|THICK|\d\s*(MM|")\s*SLAB|SLAB\s*[-=:]?\s*\d/i).length)add('slabthk','Medium',v,(v.b[0]+v.b[2])/2,(v.b[1]+v.b[3])/2,'No slab thickness written',`No text such as "5" THK" was found on "${nm(v)}".`,'Write the thickness in every slab panel.',{at:''});}});
  if(!S.some(v=>v.kind==='shutter'||v.kind==='plinth')){skip('beamsize','no beam layout in the set');skip('codebeam','no beam layout in the set');}else if(!cov.codebeam.ran)skip('codebeam','no beam sizes read');if(!S.some(v=>v.kind==='shutter'))skip('slabthk','no roof beam layout in the set');
  const CL=S.find(v=>v.kind==='column'&&v.cols.length)||SC[0];if(CL){ran('codecol',CL);cnt('codecol',CL.cols.length);const g={};CL.cols.forEach(c=>{const w=Math.min(c.w,c.h);if(!c.round&&w<297)(g[R(w)]=g[R(w)]||[]).push(c);});Object.entries(g).forEach(([w,a])=>add('codecol','Low',CL,a[0].cx,a[0].cy,`${a.length} column${a.length>1?'s are':' is'} ${w} mm wide`,`${[...new Set(a.map(c=>c.id).filter(Boolean))].slice(0,16).join(', ')||'Columns'} on "${nm(CL)}". The ductile detailing code asks for at least 300 mm (and 20 times the largest beam bar passing through).`,'Confirm the seismic zone and the design basis with the structural engineer.',{ref:'IS 13920:2016, clause 7.1.1'}));}
  else skip('codecol','no columns recognised');
  /* 5. grids */
  const gv=vs.filter(v=>Object.keys(v.grid.x).length>1&&Object.keys(v.grid.y).length>1);if(gv.length<2)skip('grid',gv.length?'only one sheet has grid bubbles':'no grid bubbles found (a circle with a letter or number inside)');else{const b=gv.find(v=>v===ref)||gv.find(v=>v.disc==='S')||gv[0];gv.filter(v=>v!==b).forEach(v=>{ran('grid',v,b);['x','y'].forEach(ax=>{const ks=Object.keys(b.grid[ax]).filter(k=>k in v.grid[ax]).sort((p,q)=>b.grid[ax][p]-b.grid[ax][q]);cnt('grid',Math.max(ks.length-1,0));for(let i=1;i<ks.length;i++){const p=b.grid[ax][ks[i]]-b.grid[ax][ks[i-1]],q=v.grid[ax][ks[i]]-v.grid[ax][ks[i-1]];if(abs(p-q)>TL.grid){const o=Object.values(v.grid[ax==='x'?'y':'x'])[0];add('grid','High',v,ax==='x'?v.grid.x[ks[i]]:o,ax==='x'?o:v.grid.y[ks[i]],`Grid ${ks[i-1]}–${ks[i]} spacing differs by ${mm(abs(p-q))}`,`${mm(q)} (${inch(q)}) on "${nm(v)}", ${mm(p)} (${inch(p)}) on "${nm(b)}".`,'Correct the grid. Everything measured from it will be wrong at site.',{with:b.i,at:`grid ${ks[i-1]}–${ks[i]}`});}}});});}
  /* 6. architecture against structure */
  const forL=(l)=>{const c=S.filter(v=>v.ok&&v.cols.length>=3&&v.kind!=='slabrf');return c.filter(v=>v.kind==='shutter'&&v.lv.includes(l))[0]||c.find(v=>v.kind==='column')||c[0]||null;};
  const below=l=>l<=0?(S.find(v=>v.ok&&v.kind==='plinth')||null):(S.find(v=>v.ok&&v.kind==='shutter'&&v.lv.includes(l-1))||null);
  const AR=['archcol','door','wallbeam','sunken','free','shaft'];if(!A.length)AR.forEach(k=>skip(k,'no architectural floor plan in the set'));else if(!S.length)AR.forEach(k=>skip(k,'no structural layout in the set'));
  if(S.length)A.forEach(v=>{const n=nm(v);if(!v.ok){AR.forEach(k=>skip(k,`"${n}" could not be laid over the structure`));return;}
    const l=v.lv[0]==null?0:v.lv[0],s=forL(l),wl=segsOf(v.pr,L_WALL),wh=wl.length?hash(wl):null;
    if(!s)AR.slice(0,2).forEach(k=>skip(k,'no structural columns recognised'));else{
      if(v.cols.length<3)skip('archcol',`no columns drawn on "${n}"`);else{ran('archcol',v,s);cnt('archcol',v.cols.length+s.cols.length);at(v).forEach((c,i)=>{const r=v.cols[i],o=hit(s,c,0);if(!o){let m=null,d=1500;at(s).forEach(q=>{const e=hyp(q.cx-c.cx,q.cy-c.cy);if(e<d){d=e;m=q;}});if(m)add('archcol','High',v,r.cx,r.cy,`${m.id||'Column'} is ${mm(d)} away from the structural position`,`"${n}" and "${nm(s)}" show this column in different places.`,'Agree the position with the architect and correct one drawing.',{with:s.i});else add('archcol','High',v,r.cx,r.cy,'Architectural column missing in the structure',`"${n}" shows a column that is not on "${nm(s)}".`,'Add it to the structure or remove it from the plan.',{with:s.i});}
            else{const d=Math.max(abs(c.w-o.w),abs(c.h-o.h));if(d>TL.arch)add('archcol','Medium',v,r.cx,r.cy,`${o.id||'Column'} size differs from the structure`,`${R(c.w)}×${R(c.h)} on "${n}", ${R(o.w)}×${R(o.h)} on "${nm(s)}" (mm).`,'Update the architectural plan with the structural size.',{with:s.i});}});
          at(s).forEach((c,i)=>{if(!hit(v,c,0)&&inV(v,c.cx,c.cy)&&!at(v).some(q=>hyp(q.cx-c.cx,q.cy-c.cy)<1500))add('archcol','Medium',s,s.cols[i].cx,s.cols[i].cy,`${c.id||'A column'} is not shown on the floor plan`,`It is on "${nm(s)}" but not on "${n}".`,'Show it on the architectural plan and check that it does not disturb the room.',{with:v.i});});}
      /* doors: a quarter circle of 550-1300 mm */
      const drs=v.pr.filter(o=>o.k==='A'&&o.r>=550&&o.r<=1300&&o.sw>1.2&&o.sw<1.95&&(L_DOOR(o.l)||/door/i.test(o.b||'')||wl.length));if(!drs.length)skip('door',`no door swings found on "${n}"`);else{ran('door',v,s);cnt('door',drs.length*s.cols.length);drs.forEach(o=>{const hx=o.x+v.dx,hy=o.y+v.dy,a0=Math.atan2(o.s[1]-o.y,o.s[0]-o.x),a1=Math.atan2(o.t[1]-o.y,o.t[0]-o.x);let sw=a1-a0;while(sw>PI)sw-=2*PI;while(sw<-PI)sw+=2*PI;let m=null,mc=0;
            at(s).forEach(c=>{if(rd(c.b,hx,hy)>o.r)return;let k=0;for(let i=1;i<=8;i++)for(let j=0;j<=8;j++){const q=o.r*(0.12+0.83*i/8),t=a0+sw*(0.06+0.88*j/8),x=hx+q*Math.cos(t),y=hy+q*Math.sin(t);if(x>c.b[0]+15&&x<c.b[2]-15&&y>c.b[1]+15&&y<c.b[3]-15)k++;}if(k>mc){mc=k;m=c;}});
            if(m&&mc>=3)add('door','High',v,o.x,o.y,`${m.id||'A column'} blocks a door`,`A ${mm(o.r)} door on "${n}" opens into the column shown on "${nm(s)}".`,'Move the door, change its swing, or shift or rotate the column.',{with:s.i});});}
      if(!wh)skip('free',`no walls on a wall layer on "${n}"`);else{ran('free',v,s);cnt('free',s.cols.length);at(s).forEach(c=>{if(!inV(v,c.cx,c.cy,-300))return;const g=wh(c.b[0]-v.dx-400,c.b[1]-v.dy-400,c.b[2]-v.dx+400,c.b[3]-v.dy+400);if(!g.some(w=>clip([w[0]+v.dx,w[1]+v.dy,w[2]+v.dx,w[3]+v.dy],[c.b[0]-250,c.b[1]-250,c.b[2]+250,c.b[3]+250])))add('free','Low',v,c.cx-v.dx,c.cy-v.dy,`${c.id||'A column'} stands clear of every wall`,`On "${n}" no wall is within 250 mm of it.`,'Fine for halls and parking. In a room, ask the architect to accept or move it.',{with:s.i});});}}
    const bl=below(l),B=bl?segsOf(bl.pr,L_BEAM).map(q=>[q[0]+bl.dx,q[1]+bl.dy,q[2]+bl.dx,q[3]+bl.dy]):[];
    const what=l<=0?'plinth beam layout':`${LV(l-1).toLowerCase()} floor roof layout`;
    if(!bl)['wallbeam','sunken','shaft'].forEach(k=>{if(!(l<=0&&k!=='wallbeam'))skip(k,`${what} not in the set (needed for "${n}")`);});
    else{ if(!wl.length)skip('wallbeam',`no walls on a wall layer on "${n}"`);else if(B.length<4)skip('wallbeam',`no beam lines on a beam layer on "${nm(bl)}"`);else{ran('wallbeam',v,bl);const bh=hash(B),bad=[];
          wl.forEach(w=>{const W=[w[0]+v.dx,w[1]+v.dy,w[2]+v.dx,w[3]+v.dy],L=hyp(W[2]-W[0],W[3]-W[1]);if(L<1829)return;cnt('wallbeam');const ux=(W[2]-W[0])/L,uy=(W[3]-W[1])/L,g=bh(Math.min(W[0],W[2])-400,Math.min(W[1],W[3])-400,Math.max(W[0],W[2])+400,Math.max(W[1],W[3])+400).filter(b=>{const q=hyp(b[2]-b[0],b[3]-b[1]);return q>200&&abs(((b[2]-b[0])*uy-(b[3]-b[1])*ux)/q)<0.09;});
            let st=null,best=null;const N=Math.ceil(L/150);for(let i=0;i<=N+1;i++){const t=Math.min(i/N,1)*L,x=W[0]+ux*t,y=W[1]+uy*t;const cv=i<=N&&!g.some(b=>{const q=hyp(b[2]-b[0],b[3]-b[1]),bx=(b[2]-b[0])/q,by=(b[3]-b[1])/q,s=(x-b[0])*bx+(y-b[1])*by;return s>=-250&&s<=q+250&&abs((x-b[0])*by-(y-b[1])*bx)<=260;})&&!at(bl).some(c=>rd(c.b,x,y)<60);
              if(cv){if(st==null)st=t;}else{if(st!=null&&t-st>=1829&&(!best||t-st>best[1]-best[0]))best=[st,Math.min(t,L)];st=null;}}
            if(best){const m=(best[0]+best[1])/2;bad.push({x:W[0]+ux*m,y:W[1]+uy*m,ux,uy,L:best[1]-best[0]});}});
          const kept=[];bad.sort((p,q)=>q.L-p.L).forEach(p=>{if(!kept.some(q=>abs(p.ux*q.uy-p.uy*q.ux)<0.1&&abs((p.x-q.x)*q.uy-(p.y-q.y)*q.ux)<400&&abs((p.x-q.x)*q.ux+(p.y-q.y)*q.uy)<(p.L+q.L)/2))kept.push(p);});
          kept.forEach(p=>add('wallbeam','Medium',v,p.x-v.dx,p.y-v.dy,`${mm(p.L)} wall (${inch(p.L)}) has no beam under it`,`The wall on "${n}" has no beam line below it on "${nm(bl)}".`,'Add a beam, or confirm the slab is designed to carry the wall.',{with:bl.i}));}
      if(l>0){const TO=v.pr.filter(o=>o.k==='T'&&/\b(TOILET|BATH(ROOM)?|W\.?C\.?|TOI|POWDER|WASH ?ROOM)\b/i.test(o.s)&&!/WASH ?BASIN/i.test(o.s));if(!TO.length)skip('sunken',`no toilet names on "${n}"`);else{const SH2=bl.pr.filter(o=>o.k==='H'&&/SUNK/i.test(o.l)).map(bb).filter(b=>b[2]-b[0]>700&&b[3]-b[1]>700).map(b=>[b[0]+bl.dx,b[1]+bl.dy,b[2]+bl.dx,b[3]+bl.dy]);ran('sunken',v,bl);cnt('sunken',TO.length);const SU=bl.pr.filter(o=>o.k==='T'&&/SUNK|SUNKEN|DEPRESS|\bSNK\b/i.test(o.s)).map(o=>{const b=bb(o);return [(b[0]+b[2])/2+bl.dx,(b[1]+b[3])/2+bl.dy];});TO.forEach(o=>{const b=bb(o),x=(b[0]+b[2])/2+v.dx,y=(b[1]+b[3])/2+v.dy;if(!SU.some(q=>hyp(q[0]-x,q[1]-y)<2600)&&!SH2.some(q=>rd(q,x,y)<300))add('sunken','High',v,x-v.dx,y-v.dy,`${o.s.replace(/\n/g,' ').slice(0,30)} has no sunken slab`,`No SUNKEN note is near this toilet on "${nm(bl)}".`,'Show the sunken depth on the roof layout below, or confirm the pipes will run under the slab.',{with:bl.i});});}
        const SH=v.pr.filter(o=>o.k==='T'&&/\b(SHAFT|DUCT|O\.?T\.?S|LIFT|ELEVATOR|OPEN TO (SKY|BELOW)|DOUBLE HEIGHT|CUT ?-?OUT)\b/i.test(o.s));if(!SH.length)skip('shaft',`no shaft, duct or lift names on "${n}"`);else{ran('shaft',v,bl);cnt('shaft',SH.length);const xs=bl.pr.filter(o=>o.k==='L').map(o=>[o.p[0][0],o.p[0][1],o.p[1][0],o.p[1][1]]).filter(q=>{const a=abs(q[2]-q[0]),b=abs(q[3]-q[1]);return a>300&&b>300&&a<9000&&b<9000;});
          SH.forEach(o=>{const b=bb(o),x=(b[0]+b[2])/2+v.dx,y=(b[1]+b[3])/2+v.dy;const t=bl.pr.some(q=>q.k==='T'&&/SHAFT|DUCT|O\.?T\.?S|LIFT|OPEN|CUT|VOID|DOUBLE/i.test(q.s)&&hyp(q.x+bl.dx-x,q.y+bl.dy-y)<2500);let c=false;if(!t){const g=xs.filter(q=>hyp((q[0]+q[2])/2+bl.dx-x,(q[1]+q[3])/2+bl.dy-y)<2000);for(let i=0;i<g.length&&!c;i++)for(let j=i+1;j<g.length&&!c;j++){const z=cross(g[i],g[j]);if(z&&hyp((g[i][0]+g[i][2])/2-z[0],(g[i][1]+g[i][3])/2-z[1])<200)c=true;}}
            if(!t&&!c)add('shaft','High',v,x-v.dx,y-v.dy,`${o.s.replace(/\n/g,' ').slice(0,30)} has no opening in the slab below`,`No cut-out (crossed lines or a name) is near it on "${nm(bl)}".`,'Show the opening and the trimming beams or extra bars around it.',{with:bl.i});});}}}
  });
  /* 7. MEP against structure */
  if(!M.length)['mepcol','mepbeam'].forEach(k=>skip(k,'no plumbing, electrical, HVAC or fire drawing in the set'));
  M.forEach(v=>{const n=nm(v);if(!v.ok){['mepcol','mepbeam'].forEach(k=>skip(k,`"${n}" could not be laid over the structure`));return;}
    const P=segsOf(v.pr,L_MEP).map(q=>[q[0]+v.dx,q[1]+v.dy,q[2]+v.dx,q[3]+v.dy,q[4]]);v.pr.forEach(o=>{if(o.k==='C'&&L_MEP(o.l)&&o.r>=20&&o.r<=200){const x=o.x+v.dx,y=o.y+v.dy;P.push([x-o.r,y,x+o.r,y,o.l],[x,y-o.r,x,y+o.r,o.l]);}});if(!P.length){['mepcol','mepbeam'].forEach(k=>skip(k,`no pipe, duct or cable layers recognised on "${n}"`));return;}
    const l=v.lv[0]==null?0:v.lv[0],s=forL(l),ph=hash(P);if(!s){skip('mepcol','no structural columns recognised');}else{ran('mepcol',v,s);cnt('mepcol',P.length*s.cols.length);at(s).forEach(c=>{const b=[c.b[0]+15,c.b[1]+15,c.b[2]-15,c.b[3]-15];let m=null,L=0;ph(c.b[0],c.b[1],c.b[2],c.b[3]).forEach(q=>{const k=clip(q,b);if(k){const d=hyp(k[2]-k[0],k[3]-k[1]);if(d>L){L=d;m=q;}}});if(m&&L>40)add('mepcol','High',v,c.cx-v.dx,c.cy-v.dy,`A service line passes through ${c.id||'a column'}`,`Layer ${m[4]} on "${n}" runs ${mm(L)} inside the column of "${nm(s)}".`,'Re-route it around the column. Do not cut or core columns.',{with:s.i});});}
    const r=v.sub==='elecslab'?(skip('mepbeam',`"${n}" is a slab conduit layout: conduits in the slab cross beams on purpose`),null):S.find(q=>q.ok&&q.kind==='shutter'&&q.lv.includes(l));if(!r){if(v.sub!=='elecslab')skip('mepbeam',`${LV(l).toLowerCase()} floor roof layout not in the set (needed for "${n}")`);return;}const B=segsOf(r.pr,L_BEAM).map(q=>[q[0]+r.dx,q[1]+r.dy,q[2]+r.dx,q[3]+r.dy]);if(!B.length){skip('mepbeam',`no beam lines on a beam layer on "${nm(r)}"`);return;}
    ran('mepbeam',v,r);cnt('mepbeam',B.length);const X=[];B.forEach(b=>ph(Math.min(b[0],b[2]),Math.min(b[1],b[3]),Math.max(b[0],b[2]),Math.max(b[1],b[3])).forEach(q=>{const z=cross(b,q);if(z&&!X.some(p=>hyp(p[0]-z[0],p[1]-z[1])<700))X.push([z[0],z[1],q[4]]);}));
    X.forEach(z=>add('mepbeam','Medium',v,z[0]-v.dx,z[1]-v.dy,'A service line crosses a beam',`Layer ${z[2]} on "${n}" crosses a beam of "${nm(r)}". A plan has no heights, so this shows where to look, not a proven clash.`,'Confirm it runs below the beam with enough headroom, or show a sleeve approved by the structural engineer.',{with:r.i}));});
  /* 7b. MEP sheets against the floor plan they were drawn on */
  if(!M.length)skip('base','no electrical, plumbing or HVAC sheet in the set');else if(!A.length)skip('base','no architectural floor plan in the set');
  else M.forEach(v=>{const n=nm(v),wv=segsOf(v.pr,L_WALL).filter(q=>hyp(q[2]-q[0],q[3]-q[1])>=600);if(wv.length<8){skip('base',`no walls on a wall layer on "${n}"`);return;}
    let best=null;A.filter(a=>(a.lv+'')===(v.lv+'')||!a.lv.length||!v.lv.length).forEach(a=>{const t=alignW(a,v);if(t&&(!best||t.m>best.t.m))best={a,t};});if(!best||best.t.m<(best.t.k<0.65?0.7:0.65)){skip('base',`"${n}" does not match any floor plan of the same floor`);return;}
    const ab=[1/0,1/0,-1/0,-1/0];segsOf(best.a.pr,L_WALL).forEach(q=>{ab[0]=Math.min(ab[0],q[0],q[2]);ab[1]=Math.min(ab[1],q[1],q[3]);ab[2]=Math.max(ab[2],q[0],q[2]);ab[3]=Math.max(ab[3],q[1],q[3]);});const part=best.t.k<0.65,ins=(x,y)=>!part||(x>ab[0]-200&&x<ab[2]+200&&y>ab[1]-200&&y<ab[3]+200);
    const wa=segsOf(best.a.pr,l=>!/TREE|PLANT|SHRUB|GRASS|LANDSC/i.test(l)),ha=hash(wa),{dx,dy}=best.t,bad=[];
    wv.forEach(q=>{if(!ins((q[0]+q[2])/2+best.t.dx,(q[1]+q[3])/2+best.t.dy))return;const S=[q[0]+dx,q[1]+dy,q[2]+dx,q[3]+dy],l=hyp(S[2]-S[0],S[3]-S[1]);const ux=(S[2]-S[0])/l,uy=(S[3]-S[1])/l,g=ha(Math.min(S[0],S[2])-60,Math.min(S[1],S[3])-60,Math.max(S[0],S[2])+60,Math.max(S[1],S[3])+60);let c=0;const N=Math.max(4,Math.ceil(l/150));for(let i=0;i<=N;i++){const x=S[0]+ux*l*i/N,y=S[1]+uy*l*i/N;if(g.some(b=>{const m=hyp(b[2]-b[0],b[3]-b[1])||1,bx=(b[2]-b[0])/m,by=(b[3]-b[1])/m;if(abs(bx*uy-by*ux)>0.1)return false;const s=(x-b[0])*bx+(y-b[1])*by;return s>=-60&&s<=m+60&&abs((x-b[0])*by-(y-b[1])*bx)<=TL.wall;}))c++;}if(c/(N+1)<0.35&&l>=900&&wv.some(w=>{if(w===q)return false;const m=hyp(w[2]-w[0],w[3]-w[1]),vx=(w[2]-w[0])/m,vy=(w[3]-w[1])/m;if(abs(vx*uy-vy*ux)>0.05)return false;const X=(q[0]+q[2])/2-w[0],Y=(q[1]+q[3])/2-w[1],s=X*vx+Y*vy,d=abs(X*vy-Y*vx);return d>=60&&d<=400&&s>=0&&s<=m;}))bad.push({x:(q[0]+q[2])/2,y:(q[1]+q[3])/2,l,ux,uy});});
    if(bad.length/wv.length>0.4){skip('base',`"${n}" and "${nm(best.a)}" are too different to compare`);return;}
    ran('base',v,best.a);cnt('base',wv.length);const kept=[];bad.sort((p,q)=>q.l-p.l).forEach(p=>{if(!kept.some(q=>hyp(p.x-q.x,p.y-q.y)<Math.max(700,q.l*0.6)&&abs(p.ux*q.uy-p.uy*q.ux)<0.1))kept.push(p);});
    kept.slice(0,12).forEach(p=>add('base',p.l>=1500?'High':'Medium',v,p.x,p.y,`${mm(p.l)} wall (${inch(p.l)}) is not on the floor plan`,`"${n}" shows this wall, but "${nm(best.a)}" does not have it here. One of them is an older version.`,'Update the services sheet to the latest floor plan, then check the points and pipes near this wall.',{with:best.a.i}));});
  /* 7c. written room sizes against the walls around the name */
  A.forEach(v=>{const W=segsOf(v.pr,l=>L_WALL(l)||/WINDOW|GLAZ/i.test(l));if(W.length<8){skip('roomdim',`no walls on a wall layer on "${nm(v)}"`);return;}const h=hash(W),done=[];
    v.pr.forEach(o=>{if(o.k!=='T'||o.s.length>60)return;const L=o.s.split('\n').find(z=>SIZE.test(z));if(!L)return;const s=size(L,1);if(!s||Math.min(...s)<900||Math.max(...s)>16000||/ROAD|PLOT|DOOR|WINDOW|@|LIFT|BALCON|SIT ?-?OUT|STAIR|LOBBY|CORRIDOR|PARKING|PASSAGE|VERAND|PORTICO|TERRACE|SHAFT|DUCT/i.test(o.s))return;const b=bb(o),cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2;if(done.some(d=>hyp(d[0]-cx,d[1]-cy)<150))return;done.push([cx,cy]);
      const far=17000,ray=(x,y,ux,uy)=>{const D=[];h(Math.min(x,x+ux*far),Math.min(y,y+uy*far),Math.max(x,x+ux*far),Math.max(y,y+uy*far)).forEach(q=>{const t=cross([x,y,x+ux*far,y+uy*far],q);if(t)D.push(hyp(t[0]-x,t[1]-y));});D.sort((a,b)=>a-b);const u=[];D.forEach(z=>{if(!u.length||z-u[u.length-1]>15)u.push(z);});return u.slice(0,4);},all={x:[],y:[]};
      const xs=[],ys=[];[-600,-300,0,300,600].forEach(k=>{const f=(p,q,o,z)=>{if(!p.length||!q.length)return;o.push(p[0]+q[0]);p.forEach(a=>q.forEach(b=>all[z].push(a+b)));};f(ray(cx,cy+k,-1,0),ray(cx,cy+k,1,0),xs,'x');f(ray(cx+k,cy,0,-1),ray(cx+k,cy,0,1),ys,'y');});if(xs.length<3||ys.length<3)return;cnt('roomdim',2);rdN++;ran('roomdim',v);
      const nr=(a,t)=>a.reduce((p,q)=>abs(q-t)<abs(p-t)?q:p),e1=[abs(nr(xs,s[0])-s[0]),abs(nr(ys,s[1])-s[1])],e2=[abs(nr(xs,s[1])-s[1]),abs(nr(ys,s[0])-s[0])],sw=e2[0]+e2[1]<e1[0]+e1[1],e=sw?e2:e1,t=sw?[s[1],s[0]]:s,g=[nr(xs,t[0]),nr(ys,t[1])];
      const hitAny=(z,t)=>all[z].some(q=>abs(q-t)<=TL.room);if((hitAny('x',s[0])&&hitAny('y',s[1]))||(hitAny('x',s[1])&&hitAny('y',s[0])))return;const steady=(a,q)=>a.filter(z=>abs(z-q)<25).length>=3;const fine=v.un&&v.un.name==='PDF'?Math.max(60,v.un.s*0.27):TL.room,bad=[0,1].filter(i=>e[i]>fine&&e[i]<900&&steady(i?ys:xs,g[i])&&!hitAny(i?'y':'x',t[i]));if(!bad.length||Math.max(...e)>900||Math.min(...g)<850||!steady(xs,g[0])||!steady(ys,g[1]))return;
      add('roomdim',Math.max(...bad.map(i=>e[i]))>150?'High':'Medium',v,cx,cy,`Room size is written ${L.trim().slice(0,24)}, but drawn ${inch(g[sw?1:0])} × ${inch(g[sw?0:1])}`,`On "${nm(v)}" the clear distance between walls differs by ${bad.map(i=>mm(e[i])+' ('+inch(e[i])+')').join(' and ')}.`,'Correct the text or the wall position. Site staff and suppliers use the written size.');});});
  if(!A.length)skip('roomdim','no architectural floor plan in the set');else if(!rdN)skip('roomdim','no room sizes written inside rooms with walls on a wall layer');else cov.roomdim.ran=1;
  /* 8. every sheet on its own */
  let badDim=0,detDim=0;vs.forEach(v=>{const D0=v.pr.filter(o=>o.k==='D'),D=v.kind==='other'||/DETAIL|TYPICAL|SECTION|ELEVATION/i.test(v.title)?[]:D0;if(D0.length&&!D.length)detDim++;const gs=D.length?segsOf(v.pr,l=>L_WALL(l)||L_COL(l)||L_BEAM(l)||L_FTG(l)||L_DOOR(l)||/GRID|WINDOW/i.test(l)):[],gh=gs.length?hash(gs):null,on=p=>gh&&gh(p[0]-50,p[1]-50,p[0]+50,p[1]+50).some(q=>clip(q,[p[0]-40,p[1]-40,p[0]+40,p[1]+40]));if(gh)ran('dim',v);D.forEach(o=>{if(!gh||o.v<600||!on(o.p[0])||!on(o.p[1]))return;cnt('dim');if(!o.s||/<>/.test(o.raw)||!(o.v>0))return;const DW='(?:TYP\\.?|C\\/C|CLEAR|CLR\\.?|MIN\\.?|MAX\\.?|ALL SIDES|\\([^)]*\\))',t=o.s.split('\n')[0].replace(/(\d),(?=\d{3}\b)/g,'$1').replace(/\s*([¼½¾])/g,(m,z)=>' '+{'¼':'1/4','½':'1/2','¾':'3/4'}[z]).replace(new RegExp('^(?:'+DW+'\\s*)+|(?:\\s*'+DW+')+$','gi'),'').trim();const inU=v.un&&v.un.s;const c=[len(t,1),len(t,25.4),len(t,304.8),len(t,1000),len(t,inU||1)].filter(z=>z>0);if(!c.length){if(/\d/.test(t))badDim++;return;}const e=c.reduce((a,b)=>abs(b-o.v)<abs(a-o.v)?b:a),d=abs(e-o.v);if(d>Math.max(TL.dim,o.v*TL.dimk))add('dim',d>50?'High':d>20?'Medium':'Low',v,o.x,o.y,`Dimension says ${o.s.split('\n')[0]}, but it measures ${mm(o.v)} (${inch(o.v)})`,`The text of this dimension was typed over on "${nm(v)}". The difference is ${mm(d)}.`,'Correct the geometry, then let the dimension show its own measured value.');});
    ran('note',v);cnt('note',v.pr.filter(o=>o.k==='T').length);v.pr.forEach(o=>{if(o.k==='T'&&/\bT\.?B\.?[DC]\b|\?\?|\bX{3,}\b|\bHOLD\b|TO BE CONFIRMED|LOREM/i.test(o.s))add('note','Low',v,o.x,o.y,'Unfinished note',`"${o.s.replace(/\n/g,' ').slice(0,80)}" on "${nm(v)}".`,'Complete or remove it before issuing.');});});
  if(detDim)skip('dim',`typed dimensions on ${detDim} detail, section or elevation sheets were left out, because those are often drawn at another scale`);
  if(badDim)skip('dim',`${badDim} typed dimension(s) could not be read as a length`);
  if(!cov.dim.ran)skip('dim','no AutoCAD dimensions found (exploded dimensions cannot be checked)');
  const NB=[[/\bKITCHEN\b/i,5,1800,'Kitchen'],[/\b(BED ?ROOM|BED|LIVING|HALL|DRAWING ROOM|STUDY|OFFICE)\b/i,7.5,2100,'Living or sleeping room'],[/\bW\.?C\.?\b/i,1.1,900,'WC'],[/\b(TOILET|BATH(ROOM)?|TOI)\b/i,1.8,1200,'Bathroom or toilet']];let rn=0,st=0;
  A.forEach(v=>{const T=v.pr.filter(o=>o.k==='T');T.forEach(o=>{const z=NB.find(q=>q[0].test(o.s));if(!z||/WASH ?BASIN|STAIR|BALCONY/i.test(o.s))return;let s=size(o.s,1);if(!s){let m=null,d=Math.max(o.h*4,500);T.forEach(q=>{if(q===o||!SIZE.test(q.s)||q.s.length>28)return;const e=hyp(q.x-o.x,q.y-o.y);if(q.y<=o.y+o.h&&e<d*1.8&&abs(q.y-o.y)<d){m=q;d=abs(q.y-o.y);}});if(m)s=size(m.s,1);}if(!s||Math.min(...s)<500||Math.max(...s)>30000)return;rn++;cnt('room',2);ran('room',v);const a=s[0]*s[1]/1e6,w=Math.min(...s);
        if(a<z[1]-0.02||w<z[2]-5)add('room','Medium',v,o.x,o.y,`${o.s.split('\n')[0].slice(0,28)} is smaller than the usual minimum`,`${mm(s[0])} × ${mm(s[1])} = ${a.toFixed(1)} m². ${z[3]}: at least ${z[1]} m² and ${z[2]} mm wide.`,'Check the local building rules, which can differ, and enlarge the room if needed.',{ref:'NBC 2016, Part 3 (room sizes); now NBCS 2026 (SP 7), local rules decide'});});
    T.forEach(o=>{const r=/RISER?S?\s*[-=:@]?\s*(\d+(?:\.\d+)?\s*(?:mm|")?)/i.exec(o.s),t=/TREADS?\s*[-=:@]?\s*(\d+(?:\.\d+)?\s*(?:mm|")?)/i.exec(o.s);const g=q=>{const z=q[1].trim();let q2=/"$|mm$/i.test(z)?len(z):(+z<20?+z*25.4:+z);return q2>=100&&q2<=400?q2:0;};if(!r&&!t)return;const a=r?g(r):0,b=t?g(t):0;if(!a&&!b)return;st++;ran('stair',v);cnt('stair',(a?1:0)+(b?1:0));if(a>191)add('stair','High',v,o.x,o.y,`Riser is ${mm(a)}`,`More than 190 mm on "${nm(v)}".`,'Add a step so the riser comes down to 190 mm or less (150 mm in public buildings).',{ref:'NBC 2016, Part 4; now NBCS 2026 (SP 7), Part F'});if(b&&b<249)add('stair','High',v,o.x,o.y,`Tread is ${mm(b)}`,`Less than 250 mm on "${nm(v)}".`,'Use a tread of 250 mm or more in a house (300 mm in public buildings).',{ref:'NBC 2016, Part 4; now NBCS 2026 (SP 7), Part F'});});});
  if(rn){cov.room.ran=1;}else skip('room',A.length?'no room sizes written beside the room names':'no architectural floor plan in the set');if(st)cov.stair.ran=1;else skip('stair','no RISER or TREAD sizes written on the floor plans');
  let more={},few=[];if(G.DCE.deep&&!opt.basic)more=G.DCE.deep(vs,{F,add,ran,cnt,skip,cov,nm,TL});if(G.DCE.draft&&!opt.basic)few=G.DCE.draft(vs,{F,add,ran,cnt,skip,cov,nm},opt);if(G.DCE.schedules&&!opt.basic)more.sched=G.DCE.schedules(vs);
  /* room by room, against the norms */
  if(G.DCE.roomScan&&!opt.basic){const sm=new Map();if(G.DCE.openSch)try{G.DCE.openSch(vs.flatMap(v=>v.tx||[])).forEach(q=>{if(!sm.has(q.id))sm.set(q.id,[q.w,q.h]);});}catch(_){}
    const RS=G.DCE.roomScan(vs,sm),K=Object.keys(RULES).filter(k=>G.DCE.ROOMR.has(k)),DR=G.DCE.drains(vs);more.drain=DR.length?DR:null;more.roomN=G.DCE.roomNorm(opt.norm);/* what a person said a room is, in the last check */
    if(RS&&opt.kinds)opt.kinds.forEach(([lv,n,x,y,k])=>{const c=RS.floors.filter(q=>String(q.lv)===String(lv)).flatMap(q=>q.rooms).filter(r=>r.n===n).map(r=>[hyp(r.x-x,r.y-y),r]).sort((a,b)=>a[0]-b[0]);if(c.length&&G.DCE.RKIND[k]&&(c.length===1||c[0][0]<2500)){c[0][1].k=k;c[0][1].ku=1;}});
    if(RS||DR.length){more.room=RS;const J=RS?G.DCE.roomJudge(RS,more.roomN):[];G.DCE.roomFind(RS,J,{vs,ran,cnt,did:(k,g,v)=>{const m=cov[k].kv=cov[k].kv||{},a=m[g]=m[g]||[];if(!a.includes(v.i))a.push(v.i);},add:(rule,sev,v,x,y,ti,de,fx,o)=>{const n=F.length;add(rule,sev,v,x,y,ti,de,fx,{at:'',ref:o.ref});const f=F.length>n?F[F.length-1]:null;if(f){f.key=rule+'|'+o.key;if(o.pts&&o.pts.length>1)f.pts=o.pts.slice(0,80);f.on=[v.i];if(o.rm)f.rm=o.rm;if(o.hs)f.hs=o.hs;if(o.cp)f.cp=o.cp;if(o.bn)f.bn=o.bn;}}},DR);
        if(RS){/* these rooms are judged in full now, so the shorter older checks would only say it twice */
        const inR=f=>RS.floors.some(q=>vs[q.v].lv.join()===vs[f.view].lv.join());for(let i=F.length-1;i>=0;i--){const f=F[i];if((f.rule==='air'||f.rule==='doorw')&&inR(f)){F.splice(i,1);cov[f.rule].n=Math.max(0,cov[f.rule].n-1);}}}}
      K.forEach(k=>{if(!cov[k].ran)skip(k,k==='rdrain'?'no drain chambers with their invert levels written, such as CH=04 TL=100.00 IL=99.45':!RS?'no floor plan with room names that could be measured':{rlight:'no windows could be recognised',rair:'no ventilators could be recognised',rdoor:'no door swings beside the rooms',rgap:'no windows could be recognised',relec:'no electrical points found on these floors',rboard:'no switch boards found on these floors',rpipe:'no plumbing layout with pipes on these floors',relpos:'no fans or lights inside rooms that could be measured',rsafe:'no kitchen sockets beside a sink or hob, no geyser board in the switch board table and no DB found',racpt:'no AC points on these floors'}[k]);});}
  /* slab and wall electrical, plumbing and drainage across sheets */
  if(G.DCE.mep&&!opt.basic)try{more.mepN=more.roomN||(G.DCE.roomNorm?G.DCE.roomNorm(opt.norm):null);G.DCE.mep(vs,{F,add,ran,cnt,skip,cov,nm,N:more.mepN,RS:more.room||null,DR:more.drain||[],did:(k,g,v)=>{const m=cov[k].kv=cov[k].kv||{},a=m[g]=m[g]||[];if(!a.includes(v.i))a.push(v.i);}});}catch(e){if(typeof console!=='undefined')console.warn('MEP checks stopped:',e&&e.message);Object.keys(G.DCE.MEPR?[...G.DCE.MEPR].reduce((o,k)=>(o[k]=1,o),{}):{}).forEach(k=>{if(cov[k]&&!cov[k].ran)skip(k,'this check stopped on an error in the drawing');});}
  {const m=new Map();for(let i=0;i<F.length;i++){const f=F[i];if(!['roomdim','dim','room','note','stair','base'].includes(f.rule))continue;const k=f.rule+'|'+f.title.replace(/\(.*\)/,'');const g=m.get(k);if(g){g.also=(g.also||0)+1;F.splice(i--,1);}else m.set(k,f);}m.forEach(f=>{if(f.also)f.detail+=` The same is seen in ${f.also} more place${f.also>1?'s':''} or cop${f.also>1?'ies':'y'} of the plan.`;});}
  [['archcol',f=>/missing in the structure|away from the structural/.test(f.title),v=>v.cols.length*0.35,'Many columns do not match the structure: is this another version?',(a,b,n)=>`${n} columns of "${a}" do not sit on the columns of "${b}". That usually means the two drawings come from different versions, or that this sheet holds two plans.`,'Confirm which floor plan is final, then bring the structure and the plan to the same version before anything is marked at site.'],['wallbeam',()=>1,()=>9,'Many walls have no beam under them: is this another version?',(a,b,n)=>`${n} long walls of "${a}" have no beam line on "${b}".`,'Confirm both drawings are the same version, then check these walls one by one.']].forEach(([k,t,lim,ti,de,fx])=>{const m={};F.forEach(f=>{if(f.rule===k&&t(f))(m[f.view+'|'+f.with]=m[f.view+'|'+f.with]||[]).push(f);});Object.values(m).forEach(a=>{const v=vs[a[0].view];if(a.length<4||a.length<=lim(v))return;const f=a[0];f.title=ti;f.detail=de(nm(v),nm(vs[f.with]),a.length);f.fix=fx;f.pts=a.map(q=>[q.x,q.y]);const d=new Set(a.slice(1));for(let i=F.length-1;i>=0;i--)if(d.has(F[i]))F.splice(i,1);});});
  /* a plan of another version cannot be trusted for doors, toilets and shafts, so those wait until the versions agree */
  {const bv=new Set(F.filter(f=>/^Many columns do not match/.test(f.title)).map(f=>f.view));if(bv.size)for(let i=F.length-1;i>=0;i--){const f=F[i];if(bv.has(f.view)&&['sunken','shaft','door','free'].includes(f.rule)){F.splice(i,1);cov[f.rule].n=Math.max(0,cov[f.rule].n-1);cov[f.rule].bad=[...new Set([...(cov[f.rule].bad||[]),f.view])];skip(f.rule,`"${nm(vs[f.view])}" looks like another version of the structure, so its results were left out`);}}}
  {const m=new Map();for(let i=0;i<F.length;i++){const f=F[i];if(!((f.rule==='archcol'&&/size differs/.test(f.title))||f.rule==='free'||(f.rule==='archcol'&&/not shown/.test(f.title))||(f.rule==='colsize'&&/bigger|without a CR/.test(f.title))||(f.rule==='colmatch'&&/no column below|does not continue/.test(f.title))))continue;const k=[f.rule,f.view,f.with,f.title.replace(/^(C\d+[A-Z]?|A column|Column)/,'')].join('|'),g=m.get(k);if(g){g.g.push(f);F.splice(i--,1);}else{f.g=[f];m.set(k,f);}}
    m.forEach(f=>{if(f.g.length>1){const n=f.g.length,id=f.g.map(q=>/^C\d+[A-Z]?/.exec(q.title)).filter(Boolean).map(q=>q[0]);f.title=`${n} columns: `+f.title.replace(/^(C\d+[A-Z]?|A column|Column) /,'');f.title=f.title.replace(/^(\d+ columns): (is|has|stands|does|reduces) /,(m,p,v)=>p+' '+({is:'are',has:'have',stands:'stand',does:'do',reduces:'reduce'})[v]+' ');f.detail+=` ${n} columns are affected${id.length?': '+id.join(', '):''}.`;f.pts=f.g.map(q=>[q.x,q.y]);}delete f.g;});}
  const O={High:0,Medium:1,Low:2};F.sort((a,b)=>O[a.sev]-O[b.sev]||(a.rule<b.rule?-1:1));F.forEach((f,i)=>f.id=i+1);
  /* every finding gets its note: why it matters, the value used, the source */
  if(G.DCE.noteOf){const NN=more.mepN||more.roomN||(G.DCE.roomNorm?G.DCE.roomNorm(opt.norm):null);F.forEach(f=>{if(!f.cn){const n=G.DCE.noteOf(f,NN);if(n)f.cn=n;}});}
  return {findings:F,coverage:Object.values(cov),sheets:vs.map(v=>({file:v.file,title:v.title,kind:v.kind,...(v.sub?{sub:v.sub}:{}),st:(()=>{const o={l:0,t:0,b:0,c:0};for(const z of v.pr){if(z.k==='T')o.t++;else if(z.k==='L'||z.k==='P'||z.k==='A')o.l++;else if(z.k==='C')o.c++;if(z.b)o.b++;}return o;})(),lv:v.lv,cols:v.cols.length,ids:v.cols.filter(c=>c.id).length,ok:v.ok,by:v.by||'',dx:v.dx,dy:v.dy})),set:more.set||null,sched:more.sched||null,room:more.room||null,drain:more.drain||null,roomN:more.roomN||null,mepN:more.mepN||null,fine:!!opt.fine,few:[...few],beyond:few.beyond||[],unplaced:un.map(nm),capped:Object.values(cov).filter(c=>c.n>CAP).map(c=>[c.name,c.n-CAP])};}

/* original drawing coordinates of a finding (for the mark-up DXF) are x/unit */
function markDxf(list,unit){const L=['0','SECTION','2','HEADER','9','$ACADVER','1','AC1009','0','ENDSEC','0','SECTION','2','TABLES','0','TABLE','2','LAYER','70','3'];[['BM-CHECK-HIGH',1],['BM-CHECK-MEDIUM',30],['BM-CHECK-LOW',5]].forEach(([n,c])=>L.push('0','LAYER','2',n,'70','0','62',String(c),'6','CONTINUOUS'));L.push('0','ENDTAB','0','ENDSEC','0','SECTION','2','ENTITIES');
  const asc=s=>String(s).replace(/×/g,'x').replace(/[–—]/g,'-').replace(/²/g,'2').replace(/Ø/g,'%%c').replace(/[^\x20-\x7e]/g,'?');
  list.forEach(f=>{const l='BM-CHECK-'+f.sev.toUpperCase(),x=f.x/unit,y=f.y/unit,r=500/unit,h=150/unit;L.push('0','CIRCLE','8',l,'10',String(x),'20',String(y),'30','0','40',String(r));L.push('0','TEXT','8',l,'10',String(x+r*1.1),'20',String(y+r*0.4),'30','0','40',String(h),'1',asc(`#${f.id} ${f.title}`).slice(0,240));});
  L.push('0','ENDSEC','0','EOF');return L.join('\r\n')+'\r\n';}
G.DCE={columns,grids,align,alignW,wallPts,segsOf,hash,clip,cross,L_WALL,L_COL,L_BEAM,L_FTG,L_MEP,L_DOOR,SIZE,near,inch,plain,len,size,readDxf,flatten,units,scalePr,views,check,markDxf,bb,mv,KINDS,RULES,LV,kindOf,levelsOf};
})(typeof globalThis!=='undefined'?globalThis:self);
if(typeof module!=='undefined'&&module.exports)module.exports=globalThis.DCE;
