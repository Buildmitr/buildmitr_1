/* bm-build:b120ae002c91 */
/* BuildMitr page code: reports */
function vReports(){
  const ps=S.proj==='all'?PJ():PJ().filter(p=>p.id===S.proj);
  const rows=ps.map(p=>{
    const pay=D.payments.filter(x=>x.project===p.id);
    const inA=pay.filter(x=>x.dir==='Received from client').reduce((s,x)=>s+(+x.amount||0),0);
    const outA=pay.filter(x=>x.dir!=='Received from client').reduce((s,x)=>s+(+x.amount||0),0);
    const matCost=D.received.filter(x=>x.project===p.id).reduce((s,x)=>s+(+x.qty||0)*(+x.rate||0),0);
    const mdays=D.attendance.filter(a=>a.project===p.id).reduce((s,a)=>s+(a.status==='Present'?1:a.status==='Half day'?.5:0),0)+D.vlabour.filter(v=>v.project===p.id).reduce((s,v)=>s+(+v.count||0),0);
    const ts=D.tasks.filter(t=>t.project===p.id),pc=ts.length?Math.round(ts.reduce((s,t)=>s+(t.status==='Completed'?100:+t.progress||0),0)/ts.length):0;
    const boqV=D.boq.filter(x=>x.project===p.id).reduce((s,x)=>s+(+x.qty||0)*(+x.rate||0),0);
    const boqDone=D.boq.filter(x=>x.project===p.id).reduce((s,x)=>s+(+x.done||0)*(+x.rate||0),0);
    const coV=D.changes.filter(x=>x.project===p.id&&x.status==='Approved').reduce((s,x)=>s+(+x.amount||0),0);
    const value=n(p.value)+coV,area=n(p.area);const poOpen=D.po.filter(x=>x.project===p.id&&['Draft','Sent','Partly received'].includes(x.status)).reduce((s,x)=>s+n(x.qty)*n(x.rate),0);
    return {p,inA,outA,matCost,mdays,pc,boqV,boqDone,coV,value,area,cps:area?outA/area:0,profit:value?value-outA-poOpen:0,open:D.issues.filter(i=>i.project===p.id&&i.status!=='Resolved').length,dprs:D.dpr.filter(d=>d.project===p.id).length};
  });
  const cf=cashFlow();const rh=rateHistory().sort((a,b)=>b.jump-a.jump);
  const moneyBox=`<div class="box"><div class="box-h">${ico('indian-rupee')}<h2>Cost & profit per project</h2></div>${rows.length?`<div class="tbl-wrap"><table><thead><tr><th>Project</th><th class="num">Contract value (incl. changes)</th><th class="num">Built-up area</th><th class="num">Spent so far</th><th class="num">Cost per sq.ft</th><th class="num">Received</th><th class="num">Projected profit</th></tr></thead><tbody>${rows.map(r=>`<tr><td><b>${esc(pname(r.p.id))}</b></td><td class="num">${r.value?inr(r.value):'<span class="code">add in project</span>'}</td><td class="num">${r.area?num(r.area)+' sft':'—'}</td><td class="num">${inr(r.outA)}</td><td class="num">${r.cps?inr(r.cps):'—'}</td><td class="num">${inr(r.inA)}</td><td class="num">${r.value?`<b style="color:${r.profit<0?'var(--red-ink)':'var(--green-ink)'}">${inr(r.profit)}</b> <span class="code">${Math.round(r.profit/r.value*100)}%</span>`:'—'}</td></tr>`).join('')}</tbody></table></div><div class="code" style="padding:8px 16px">Projected profit = contract value + approved changes − paid out − open purchase orders. Add contract value and area when editing a project.</div>`:'<div class="empty">No projects.</div>'}</div>
  <div class="box"><div class="box-h">${ico('trending-up')}<h2>Cash flow forecast</h2></div><div class="tbl-wrap"><table><thead><tr><th></th><th class="num">Next 30 days</th><th class="num">Next 60 days</th><th class="num">Next 90 days</th></tr></thead><tbody>
    ${[['Unpaid invoices (to receive)','invIn',1],['Payment stages coming due (incl. GST)','msIn',1],['Open purchase orders (to pay)','poOut',-1],['Labour at current rate (to pay)','labOut',-1]].map(([l,k,sg])=>`<tr><td>${l}</td>${[30,60,90].map(w=>`<td class="num" style="color:${sg<0?'var(--red-ink)':'inherit'}">${sg<0?'−':''}${inr(cf[w][k])}</td>`).join('')}</tr>`).join('')}
    <tr><td><b>Net cash position</b></td>${[30,60,90].map(w=>`<td class="num"><b style="color:${cf[w].net<0?'var(--red-ink)':'var(--green-ink)'}">${inr(cf[w].net)}</b></td>`).join('')}</tr></tbody></table></div></div>
  <div class="box"><div class="box-h">${ico('package')}<h2>Material rate history</h2></div>${rh.length?`<div class="tbl-wrap"><table><thead><tr><th>Material</th><th>Unit</th><th class="num">Latest</th><th class="num">Average</th><th class="num">Lowest</th><th class="num">Highest</th><th class="num">Change vs avg</th><th>Last bought</th></tr></thead><tbody>${rh.map(r=>`<tr><td><b>${esc(r.material)}</b></td><td>${esc(r.unit)}</td><td class="num">${inr(r.last)}</td><td class="num">${inr(r.avg)}</td><td class="num">${inr(r.min)}</td><td class="num">${inr(r.max)}</td><td class="num"><span class="pill ${r.jump>=10?'p-red':r.jump<=-5?'p-green':'p-grey'}">${r.jump>0?'+':''}${r.jump}%</span></td><td class="code">${fd(r.lastDate)} · ${esc(r.lastVendor)}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">Record material received with a rate to see price trends.</div>'}</div>`;
  const exp=Object.keys(MOD).filter(k=>k!=='posts'||isMkt()).map(k=>`<button class="btn sm" data-export="${k}">${ico('download')}${esc(MOD[k].label)}</button>`).join('');
  return header(label('reports'))+`
  <div class="box"><div class="box-h">${ico('file-bar-chart')}<h2>Project summary</h2></div>
  ${rows.length?`<div class="tbl-wrap"><table><thead><tr><th>Project</th><th>Progress</th><th class="num">Open issues</th><th class="num">DPRs</th><th class="num">BOQ value</th><th class="num">Work done (₹)</th><th class="num">Approved changes</th><th class="num">Man-days</th><th class="num">Material value</th><th class="num">Received</th><th class="num">Paid out</th><th class="num">Balance</th></tr></thead>
  <tbody>${rows.map(r=>`<tr><td><b>${esc(pname(r.p.id))}</b></td><td>${cell({k:'progress',t:'number'},{progress:r.pc})}</td><td class="num">${r.open}</td><td class="num">${r.dprs}</td><td class="num">${inr(r.boqV)}</td><td class="num">${inr(r.boqDone)}</td><td class="num">${inr(r.coV)}</td><td class="num">${num(r.mdays)}</td><td class="num">${inr(r.matCost)}</td><td class="num">${inr(r.inA)}</td><td class="num">${inr(r.outA)}</td><td class="num"><b style="color:${r.inA-r.outA<0?'var(--red-ink)':'inherit'}">${inr(r.inA-r.outA)}</b></td></tr>`).join('')}</tbody></table></div>`:`<div class="empty">Create a project to see its summary.</div>`}</div>
  ${canMoney()?moneyBox:''}
  <div class="box"><div class="box-h">${ico('download')}<h2>Export to Excel (CSV)</h2></div><div style="padding:14px 16px;display:flex;gap:8px;flex-wrap:wrap">${exp}<button class="btn sm" data-export="inventory">${ico('download')}Inventory</button><button class="btn sm" data-export="wages">${ico('download')}Wages (selected month)</button><button class="btn sm" data-export="balances">${ico('download')}Party balances</button></div>
  <div class="code" style="padding:0 16px 14px">Exports follow the project selected at the top. CSV files open in Excel and Google Sheets.</div></div>`;
}
async function downloadDoc(k,id){
  const r=D[k].find(x=>x.id===id);if(!r)return;
  let upiQ='';if(k==='invoices'&&upiLink(r)){try{upiQ=await Promise.race([qrSvg(upiLink(r)),new Promise(res=>setTimeout(()=>res(''),2500))]);}catch(_){upiQ='';}}
  const org=D.org.find(o=>o.id==='main')||{};
  const p=proj(r.project)||{};const e=s=>esc(s||'');
  let title,to,rowsH,total;
  if(k==='invoices'){const c=D.clients.find(x=>x.id===r.client)||{};title=r.kind;to=`<b>${e(c.name)}</b><br>${e(c.address)}${c.gstin?'<br>GSTIN: '+e(c.gstin):''}${c.phone?'<br>'+e(c.phone):''}`;
    const g=gstSplit(r);
    to+=c.state?`<br>State: ${e(c.state)}`:'';
    rowsH=`<tr><td>1</td><td>${e(r.desc).replace(/\n/g,'<br>')}${r.sac?`<br><span class="muted">HSN/SAC: ${e(r.sac)}</span>`:''}</td><td class="n">${inr(r.amount)}</td></tr>${g.rate?(g.inter?`<tr><td></td><td>IGST @ ${g.rate*100}%</td><td class="n">${inr(g.igst)}</td></tr>`:`<tr><td></td><td>CGST @ ${g.rate*50}%</td><td class="n">${inr(g.cgst)}</td></tr><tr><td></td><td>SGST @ ${g.rate*50}%</td><td class="n">${inr(g.sgst)}</td></tr>`):''}`;total=invTotal(r);
    r.__pos=g.pos;}
  else{const v=D.vendors.find(x=>x.id===r.vendor)||{};title='Purchase Order';to=`<b>${e(v.name)}</b><br>${e(v.address)}${v.gstin?'<br>GSTIN: '+e(v.gstin):''}${v.phone?'<br>'+e(v.phone):''}`;
    rowsH=`<tr><td>1</td><td>${e(r.material)} — ${num(r.qty)} ${e(r.unit)} @ ${inr(r.rate)}</td><td class="n">${inr((+r.qty||0)*(+r.rate||0))}</td></tr>`;total=(+r.qty||0)*(+r.rate||0);}
  const html=`<!doctype html><html><head><meta charset="utf-8"><title>${e(title)} ${e(r.no)}</title><style>
body{font-family:Segoe UI,Arial,sans-serif;color:#1a2420;max-width:780px;margin:32px auto;padding:0 24px;font-size:14px}
h1{font-size:22px;margin:0}.top{display:flex;justify-content:space-between;gap:20px;border-bottom:2px solid #2f6b4f;padding-bottom:14px}
.muted{color:#5d6c66}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{border:1px solid #ccd6d1;padding:8px;text-align:left;vertical-align:top}
th{background:#e2efe8}.n{text-align:right;white-space:nowrap}.tot td{font-weight:700;font-size:15px}.grid{display:flex;justify-content:space-between;gap:20px;margin-top:18px}
.foot{margin-top:40px;display:flex;justify-content:space-between}@media print{body{margin:0}}</style></head><body>
<div class="top"><div><h1>${e(org.name||'Your company')}</h1><div class="muted">${e(org.address).replace(/\n/g,'<br>')}${org.gstin?'<br>GSTIN: '+e(org.gstin):''}</div></div>
<div style="text-align:right"><h1>${e(title)}</h1><div>No: <b>${e(r.no)}</b><br>Date: ${fd(r.date)}${r.delivery?'<br>Deliver by: '+fd(r.delivery):''}</div></div></div>
<div class="grid"><div><div class="muted">${k==='po'?'To (vendor)':'Bill to'}</div>${to}</div><div style="text-align:right"><div class="muted">Project / site</div><b>${e(p.name)}</b><br>${e(p.address).replace(/\n/g,'<br>')}</div></div>
<table><thead><tr><th style="width:40px">#</th><th>Description</th><th class="n">Amount</th></tr></thead><tbody>${rowsH}
<tr class="tot"><td></td><td>Total</td><td class="n">${inr(total)}</td></tr>${k==='invoices'&&r.got?`<tr><td></td><td>Received</td><td class="n">${inr(r.got)}</td></tr><tr class="tot"><td></td><td>Balance due</td><td class="n">${inr(total-r.got)}</td></tr>`:''}</tbody></table>
${r.terms?`<p><b>Terms:</b> ${e(r.terms).replace(/\n/g,'<br>')}</p>`:''}
${k==='invoices'?`<p class="muted">Place of supply: ${e(r.__pos||'—')}${org.state?` · Supplier state: ${e(org.state)}`:''}</p>${org.bank||org.upi?`<table><tr><th>Bank details</th><td>${e(org.bank||'')}${org.acc?`<br>A/c no: ${e(org.acc)}`:''}${org.ifsc?`<br>IFSC: ${e(org.ifsc)}`:''}</td><th>UPI</th><td>${e(org.upi||'—')}</td></tr></table>`:''}`:''}
${upiQ?`<div style="display:flex;gap:16px;align-items:center;margin-top:18px"><div style="width:130px">${upiQ}</div><div><b>Scan to pay ${inr(total-(+r.got||0))} by UPI</b><div class="muted">Any UPI app · ${e((D.org.find(o=>o.id==='main')||{}).upi)}</div></div></div>`:''}
<div class="foot"><div class="muted">Thank you for your business.</div><div style="text-align:center"><br><br>Authorised signatory<br><b>${e(org.name||'')}</b></div></div>
<p class="muted" style="margin-top:30px;font-size:12px">Open this file and press Ctrl+P → Save as PDF to print or share it.</p></body></html>`;
  await saveFile(`${(title+'-'+(r.no||'')).replace(/[^\w-]+/g,'-')}.html`,new Blob([html],{type:'text/html'}));
}
function vWages(){
  const rows=wagesRows(),sum=f=>rows.reduce((s,r)=>s+r[f],0);
  return header(label('wages'),CANW?`<button class="btn" data-add="advances">${ico('hand-coins')}Advance</button><button class="btn pri" data-add="attendance">${ico('calendar-check')}Mark attendance</button>`:'')+
  `<div class="box"><div class="filters"><label class="code" style="display:flex;gap:8px;align-items:center">Month <input id="month" type="month" value="${esc(S.month||today().slice(0,7))}" style="width:auto"></label>
   <button class="btn sm" data-export="wages" style="margin-left:auto">${ico('download')}Export</button></div>
  ${rows.length?`<div class="tbl-wrap"><table><thead><tr><th>Worker</th><th>Trade</th><th class="num">Daily wage</th><th class="num">Days</th><th class="num">OT hrs</th><th class="num">Earned</th><th class="num">Advances</th><th class="num">To pay</th></tr></thead>
  <tbody>${rows.map(r=>`<tr><td><b>${esc(r.name)}</b></td><td>${esc(r.trade)}</td><td class="num">${inr(r.wage)}</td><td class="num">${num(r.days)}</td><td class="num">${num(r.ot)}</td><td class="num">${inr(r.gross)}</td><td class="num">${inr(r.advance)}</td><td class="num"><b style="color:${r.net<0?'var(--red-ink)':'inherit'}">${inr(r.net)}</b></td></tr>`).join('')}
  <tr><td><b>Total</b></td><td></td><td></td><td class="num"><b>${num(sum('days'))}</b></td><td class="num"><b>${num(sum('ot'))}</b></td><td class="num"><b>${inr(sum('gross'))}</b></td><td class="num"><b>${inr(sum('advance'))}</b></td><td class="num"><b>${inr(sum('net'))}</b></td></tr></tbody></table></div>
  <div class="code" style="padding:10px 16px">Earned = days × daily wage + OT hours × (daily wage ÷ 8). Half day counts as 0.5.</div>`
  :`<div class="hero-empty">${ico('calculator')}<h2>No attendance this month</h2><p>Add workers under Labour with their daily wage, then mark attendance. Wages are worked out here automatically.</p></div>`}</div>`;
}
function vBalances(){
  const {vend,cli}=balanceRows();
  const tbl=(rows,a,b,c)=>rows.length?`<div class="tbl-wrap"><table><thead><tr><th>Name</th><th class="num">${a}</th><th class="num">${b}</th><th class="num">${c}</th></tr></thead><tbody>${rows.map(r=>`<tr><td><b>${esc(r.name)}</b></td><td class="num">${inr(r.billed)}</td><td class="num">${inr(r.paid)}</td><td class="num"><span class="pill ${r.bal>0?'p-amber':r.bal<0?'p-blue':'p-green'}">${inr(r.bal)}</span></td></tr>`).join('')}</tbody></table></div>`:`<div class="empty">Nothing yet.</div>`;
  return header(label('balances'),`<button class="btn sm" data-export="balances">${ico('download')}Export</button>`)+
  `<div class="box"><div class="box-h">${ico('arrow-down-left')}<h2>Clients — money to receive</h2></div>${tbl(cli,'Billed','Received','Balance due')}</div>
  <div class="box"><div class="box-h">${ico('arrow-up-right')}<h2>Vendors — money to pay</h2></div>${tbl(vend,'Bills (material, labour, equipment)','Paid','Balance to pay')}</div>
  <div class="code">Vendor bills come from Material received (qty × rate), Vendor labour (headcount × rate) and hired Equipment usage. Link payments to the vendor or client so they count here.</div>`;
}
function vBudgetVA(){
  const b=D.budget.filter(inProj),pay=D.payments.filter(p=>inProj(p)&&p.dir!=='Received from client');
  const rows=CATS.map(c=>({c,bud:b.filter(x=>x.cat===c).reduce((s,x)=>s+(+x.amount||0),0),act:pay.filter(x=>(x.cat||'Other')===c).reduce((s,x)=>s+(+x.amount||0),0)})).filter(r=>r.bud||r.act);
  const tb=rows.reduce((s,r)=>s+r.bud,0),ta=rows.reduce((s,r)=>s+r.act,0);
  return header(label('budgetva'),CANW?`<button class="btn pri" data-add="budget">${ico('plus')}Budget line</button>`:'')+
  (rows.length?`<div class="box tiles"><div class="tile"><b>${inr(tb)}</b><span>Budget</span></div><div class="tile"><b>${inr(ta)}</b><span>Spent</span></div><div class="tile"><b style="color:${tb-ta<0?'var(--red-ink)':'inherit'}">${inr(tb-ta)}</b><span>${tb-ta<0?'Over budget':'Remaining'}</span></div></div>
  <div class="box"><div class="tbl-wrap"><table><thead><tr><th>Category</th><th class="num">Budget</th><th class="num">Spent</th><th>Used</th><th class="num">Remaining</th></tr></thead><tbody>${rows.map(r=>{const pc=r.bud?Math.round(r.act/r.bud*100):100;return `<tr><td><b>${esc(r.c)}</b></td><td class="num">${inr(r.bud)}</td><td class="num">${inr(r.act)}</td>
    <td><div style="display:flex;gap:8px;align-items:center"><div class="prog" style="flex:1"><i style="width:${Math.min(100,pc)}%;${pc>100?'background:var(--red-ink)':''}"></i></div><span class="code">${pc}%</span></div></td>
    <td class="num"><b style="color:${r.bud-r.act<0?'var(--red-ink)':'inherit'}">${inr(r.bud-r.act)}</b></td></tr>`;}).join('')}</tbody></table></div></div>
  <div class="code">Spent = payments out, by the cost category chosen on each payment.</div>`
  :`<div class="box hero-empty">${ico('wallet')}<h2>No budget yet</h2><p>Add budget lines per category (Material, Labour, Sub-contract…). Choose a cost category on each payment and the comparison appears here.</p>${CANW?`<button class="btn pri" data-add="budget">${ico('plus')}Add budget line</button>`:''}</div>`);
}
function cashFlow(){
  const t=today(),inDays=d=>{const x=new Date(t+'T00:00');x.setDate(x.getDate()+d);return isoDate(x);};
  const ps=new Set(PJ().filter(p=>S.proj==='all'||p.id===S.proj).map(p=>p.id));
  const out={};[30,60,90].forEach(w=>{
    const end=inDays(w);
    const invIn=D.invoices.filter(i=>ps.has(i.project)&&(i.kind==='Tax invoice'||i.kind==='RA bill')&&i.status!=='Paid').reduce((s,i)=>s+invTotal(i)-n(i.got),0);
    const msIn=D.milestones.filter(m=>ps.has(m.project)&&!m.inv&&msStatus(m)!=='Paid'&&(msStatus(m)==='Due'||(msDueDate(m)&&msDueDate(m)<=end))).reduce((s,m)=>s+msAmount(m)*1.18,0);
    const poOut=D.po.filter(p=>ps.has(p.project)&&['Draft','Sent','Partly received'].includes(p.status)&&(!p.delivery||p.delivery<=end)).reduce((s,p)=>s+n(p.qty)*n(p.rate),0);
    const since=inDays(-14);const lab=D.attendance.filter(a=>ps.has(a.project)&&a.date>=since&&a.date<=t).reduce((s,a)=>{const l=D.labour.find(x=>x.id===a.labour)||{};return s+(a.status==='Present'?1:a.status==='Half day'?.5:0)*n(l.wage)+n(a.ot)*n(l.wage)/8;},0)
      +D.vlabour.filter(v=>ps.has(v.project)&&v.date>=since).reduce((s,v)=>s+n(v.count)*n(v.rate),0);
    const labOut=lab/14*w;
    out[w]={invIn,msIn,poOut,labOut,net:invIn+msIn-poOut-labOut};});
  return out;
}
function gstSplit(inv){
  const rate=GST[inv.gst]||0;const c=D.clients.find(x=>x.id===inv.client)||{};const os=orgVal('state'),cs=c.state||'';
  const inter=os&&cs&&os!==cs;const half=Math.round(n(inv.amount)*rate*50)/100,tax=inter?Math.round(n(inv.amount)*rate*100)/100:2*half;
  return {rate,inter,tax,cgst:inter?0:half,sgst:inter?0:half,igst:inter?tax:0,pos:cs||os||''};
}
/* ================= Weekly client report (R6) =================
   One project, one week (7 days ending on a chosen day): work done by trade, tasks finished, what comes next, site photos
   (daily reports + Site photos), changes waiting for the client, the next payment stage and a note. Every section can be left
   out, photos can be picked one by one. Out as an A4 PDF drawn on the phone (Telugu / Hindi names print as they are, on the
   company letterhead when there is one), shared to WhatsApp with a short text, or downloaded. Nothing is sent by itself. */
const WCR={pid:null,end:null,sec:null,note:'',pick:null,busy:false,tok:0,out:null,sending:false};
const WCR_SEC=[['sum','Summary'],['work','Work done this week'],['done','Tasks finished'],['next','Coming next week'],['photos','Site photos'],['changes','Changes waiting for your approval'],['pay','Next payment stage'],['note','A note from us']];
const wcrMoney=()=>!moneyHidden()&&canView('milestones');
const wcrCan=()=>!!(S.ready!==false&&curRole()!=='Client'&&canView('dpr'));
function wcrDay(v){if(v===undefined||v===null||v==='')return '';if(typeof v==='number'||/^\d{9,}$/.test(String(v))){const d=new Date(+v);return isNaN(d)?'':isoDate(d);}const s0=String(v);if(/^\d{4}-\d\d-\d\d/.test(s0))return s0.slice(0,10);const d=new Date(s0);return isNaN(d)?'':isoDate(d);}   // doneAt / log times are kept as numbers, older ones as dates
function wcrLogDay(t,k){const e=(Array.isArray(t&&t.log)?t.log:[]).filter(x=>x&&x.k===k&&x.at).pop();return e?wcrDay(e.at):'';}
function wcrData(pid,end){const p=(D.projects||[]).find(x=>x.id===pid);if(!p)return null;const st=addDays(end,-6),inW=d=>!!d&&d>=st&&d<=end;
  const dprs=(D.dpr||[]).filter(r=>r.project===pid&&inW(r.date)).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  const work={};dprs.forEach(r=>dprItems(r).forEach(x=>{const l0=String(x.work).trim().split('\n')[0].replace(/\s+/g,' '),l=l0.length>160?l0.slice(0,159)+'…':l0;if(!l)return;const a=(work[x.trade]=work[x.trade]||[]);if(!a.some(y=>y.toLowerCase()===l.toLowerCase())&&a.length<8)a.push(l);}));
  const crews=dprs.map(r=>crewTot(r.crew)).filter(n=>n>0),workers=crews.length?Math.round(crews.reduce((s,n)=>s+n,0)/crews.length):0;
  const ts=(D.tasks||[]).filter(t=>t.project===pid),pc=ts.length?Math.round(ts.reduce((s,x)=>s+(x.status==='Completed'?100:+x.progress||0),0)/ts.length):0;
  const done=ts.filter(t=>t.status==='Completed'&&inW(wcrDay(t.doneAt)||wcrLogDay(t,'done'))).map(t=>t.title||'').filter(Boolean).slice(0,12);
  const n1=addDays(end,1),n7=addDays(end,7),last=dprs[dprs.length-1],next=[];
  const addN=l=>{l=String(l||'').trim().split('\n')[0].replace(/\s+/g,' ').slice(0,160);if(l&&!next.some(y=>y.toLowerCase()===l.toLowerCase())&&next.length<10)next.push(l);};
  if(last)dprPlan(last).forEach(x=>addN((x.trade&&x.trade!=='Other'?x.trade+': ':'')+x.work));
  ts.filter(t=>t.status!=='Completed'&&(t.status==='In progress'||(t.start&&t.start>=n1&&t.start<=n7))).sort((a,b)=>String(a.start||'').localeCompare(String(b.start||''))).forEach(t=>addN(t.title));
  const ok=id=>typeof id==='string'&&id&&!/^pend_/.test(id);
  const ph=[];dprs.forEach(r=>dprPhotosShow(r).forEach(id=>ph.push({id,date:r.date,cap:''})));
  (D.sitephotos||[]).filter(r=>r.project===pid&&inW(r.date)).forEach(r=>(r.photos||[]).filter(ok).forEach(id=>ph.push({id,date:r.date,cap:r.caption||r.location||''})));
  const seen=new Set(),photos=ph.filter(x=>!seen.has(x.id)&&seen.add(x.id)).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  const changes=(D.changes||[]).filter(c=>c.project===pid&&c.status==='Requested').map(c=>({t:String(c.desc||''),amt:+c.amount||0,days:+c.days||0}));
  const ms=(D.milestones||[]).filter(m=>m.project===pid).slice().sort((a,b)=>String(a.due||'9999').localeCompare(String(b.due||'9999'))).map(m=>({m,st:msStatus(m)})).filter(x=>x.st==='Due'||x.st==='Invoiced'||x.st==='Upcoming');
  const pay=ms.find(x=>x.st==='Due'||x.st==='Invoiced')||ms.find(x=>x.st==='Upcoming')||null;
  const c=(D.clients||[]).find(x=>x.id===p.client)||{};
  return {p,c,st,end,dprs,work,workers,pc,done,next,photos,changes,pay:pay?{stage:pay.m.stage||'',st:pay.st,amt:msAmount(pay.m),due:pay.m.due||''}:null};}
const wcrRange=x=>fd(x.st)+' – '+fd(x.end);
function wcrOn(k){return !!(WCR.sec&&WCR.sec[k])&&(k!=='pay'||wcrMoney());}
/* the WhatsApp text that goes with the PDF (or alone) */
function wcrText(x,att){const L=[`Dear ${x.c.name||'Sir/Madam'},`,'',`Weekly progress — ${pname(x.p.id)} (${wcrRange(x)})`];
  if(wcrOn('sum'))L.push('',`Work completed: ${x.pc}% · ${x.dprs.length} day${x.dprs.length===1?'':'s'} of site work${x.workers?` · about ${x.workers} people a day`:''}`);
  if(wcrOn('work')&&Object.keys(x.work).length)Object.entries(x.work).forEach(([k,ws])=>{L.push('',`*${k}*`);ws.slice(0,4).forEach(w=>L.push('• '+w));});
  if(wcrOn('next')&&x.next.length){L.push('','*Coming next week*');x.next.slice(0,5).forEach(w=>L.push('• '+w));}
  if(wcrOn('changes')&&x.changes.length)L.push('',`${x.changes.length} change${x.changes.length>1?'s are':' is'} waiting for your approval in the app.`);
  if(wcrOn('note')&&WCR.note.trim())L.push('',WCR.note.trim());
  if(att)L.push('','The full report'+(wcrOn('photos')&&WCR.pick&&WCR.pick.size?' with photos':'')+' is attached.');L.push('',orgName());return L.join('\n');}
function wcrOpen(pid,end){if(!wcrCan()){toast('Weekly reports are for the project team.');return;}const p=(D.projects||[]).find(x=>x.id===pid);if(!p){toast('Choose a project first.');return;}
  WCR.tok++;WCR.out=null;if(WCR.pid!==pid){WCR.end=null;}
  if(WCR.pid!==pid||!WCR.sec){WCR.sec={sum:1,work:1,done:1,next:1,photos:1,changes:1,pay:1,note:1};WCR.note='';}
  WCR.pid=pid;WCR.end=end||today();WCR.pick=null;wcrDraw();}   // always opens on the 7 days ending today
function wcrDraw(){const x=wcrData(WCR.pid,WCR.end);if(!x){closeLayer();return;}const L=document.getElementById('layer');if(!L)return;
  if(!WCR.pick)WCR.pick=new Set(x.photos.slice(0,9).map(y=>y.id));
  const secs=WCR_SEC.filter(([k])=>k!=='pay'||wcrMoney()).map(([k,l])=>`<label class="wcr-c"><input type="checkbox" data-wcrsec="${k}" ${WCR.sec[k]?'checked':''}><span>${esc(l)}</span></label>`).join('');
  const li=a=>a.length?`<ul>${a.map(w=>`<li>${esc(w)}</li>`).join('')}</ul>`:'<p class="code">Nothing this week.</p>';
  const empty=!x.dprs.length&&!x.photos.length&&!x.done.length;
  const prev=`<div class="wcr-prev">
    ${wcrOn('sum')?`<div class="tiles"><div class="tile"><b>${x.pc}%</b><span>Work completed</span></div><div class="tile"><b>${x.dprs.length}</b><span>Days of site work</span></div>${x.workers?`<div class="tile"><b>${x.workers}</b><span>People a day (avg)</span></div>`:''}<div class="tile"><b>${fd(x.p.end)||'—'}</b><span>Planned handover</span></div></div>`:''}
    ${wcrOn('work')?`<h3>Work done this week</h3>${Object.keys(x.work).length?Object.entries(x.work).map(([k,ws])=>`<b>${esc(k)}</b>${li(ws)}`).join(''):'<p class="code">No daily reports this week.</p>'}`:''}
    ${wcrOn('done')?`<h3>Tasks finished</h3>${li(x.done)}`:''}
    ${wcrOn('next')?`<h3>Coming next week</h3>${li(x.next)}`:''}
    ${wcrOn('photos')?`<h3>Site photos <span class="code">${WCR.pick.size} of ${Math.min(40,x.photos.length)} chosen — tap a photo to add or leave it out</span></h3>${x.photos.length?`<div class="wcr-ph">${x.photos.slice(0,40).map(y=>`<button type="button" class="wcr-pt${WCR.pick.has(y.id)?' on':''}" data-wcrph="${esc(y.id)}" aria-pressed="${WCR.pick.has(y.id)}" aria-label="Photo of ${esc(fd(y.date))}${y.cap?' — '+esc(y.cap):''}"><img src="/_blob/${esc(y.id)}" alt="" loading="lazy"><i>${ico('check')}</i></button>`).join('')}</div>`:'<p class="code">No photos this week.</p>'}`:''}
    ${wcrOn('changes')&&x.changes.length?`<h3>Changes waiting for your approval</h3>${li(x.changes.map(c=>c.t.split('\n')[0].slice(0,140)+(wcrMoney()&&c.amt?' — '+inr(c.amt):'')+(c.days?' · '+c.days+' days':'')))}`:''}
    ${wcrOn('pay')&&x.pay?`<h3>Next payment stage</h3><p>${esc(x.pay.stage)} — ${esc(x.pay.st==='Upcoming'?'coming up':x.pay.st==='Invoiced'?'invoice sent':'due now')}${x.pay.amt?' · '+inr(x.pay.amt):''}${x.pay.due?' · '+esc(fd(x.pay.due)):''}</p>`:''}
    ${wcrOn('note')?`<h3>A note from us</h3><textarea id="wcrNote" rows="3" maxlength="1500" placeholder="e.g. Slab casting is planned on Saturday — you are welcome to visit." aria-label="A note from us">${esc(WCR.note)}</textarea>`:''}
  </div>`;
  L.innerHTML=`<div class="drawer"><div class="pane wcr"><div class="pane-h"><h2 style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">Weekly client report — ${esc(pname(x.p.id))}</h2><button type="button" class="btn ghost" data-close aria-label="Close">${ico('x')}</button></div>
    <div class="pane-b">
      <div class="srow"><button type="button" class="btn sm" data-wcrwk="-7" aria-label="Previous week">${ico('chevron-left')}</button><b style="flex:1;text-align:center">${esc(wcrRange(x))}</b><button type="button" class="btn sm" data-wcrwk="7" aria-label="Next week" ${WCR.end>=today()?'disabled':''}>${ico('chevron-right')}</button></div>
      <p class="code" style="margin:6px 0">For ${esc(x.c.name||'the client')}${x.c.phone?' · '+esc(x.c.phone):' · no phone saved for the client'}. Choose what goes in — nothing is sent until you tap Share.</p>
      ${empty?`<div class="box hero-empty" style="margin:8px 0">${ico('file-text')}<h2>No site work recorded this week</h2><p>Daily reports and site photos of these days fill this report.</p></div>`:''}
      <div class="wcr-secs">${secs}</div>${prev}
      <div class="wcr-act"><button type="button" class="btn pri" data-wcrgo="share" ${WCR.busy?'disabled':''}>${ico('share-2')}<span>Share</span></button><button type="button" class="btn" data-wcrgo="pdf" ${WCR.busy?'disabled':''} aria-label="Download PDF">${ico('download')}<span>PDF</span></button><button type="button" class="btn ghost" data-wcrgo="text" aria-label="Copy message">${ico('copy')}<span>Copy text</span></button>${isBoss()&&!S.viewAs?`<button type="button" class="btn ghost" data-wcrgo="sent">${ico('check')}<span>Mark sent</span></button>`:''}</div>
      <p class="code" id="wcrSt" role="status" aria-live="polite"></p></div></div></div>`;}
/* ---- the PDF: A4 pages drawn on canvases (any script prints), photos as JPEG ---- */
async function wcrPdf(x,tok){
  await loadJs('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',()=>window.jspdf);
  const org=orgMain(),PX=6,lh0=org.lh&&org.lh.id?org.lh:null,lhi=lh0?await docImg(lh0.id).catch(()=>null):null,lh=lhi?lh0:null,top=lh?(+lh.top||45):34,bot=(lh?(+lh.bottom||40):12)+7,X=16,W=178;   // the last 7 mm of the content area hold the page number
  const pages=[];let g,y;const F=(s,b)=>`${b?'bold ':''}${s*0.3528*PX}px Arial, Helvetica, "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif`;
  const page=()=>{const cv=document.createElement('canvas');cv.width=210*PX;cv.height=297*PX;g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);if(lhi)g.drawImage(lhi.im,0,0,cv.width,cv.height);
    g.textBaseline='top';if(!lh){g.fillStyle='#1f3a2e';g.font=F(15,1);g.fillText(org.name||orgName()||'',X*PX,10*PX);const ct=[org.phone,org.email].filter(Boolean).join('  ·  ');if(ct){g.fillStyle='#555';g.font=F(8.5);g.fillText(ct,X*PX,18*PX);}
      g.strokeStyle='#2f6b4f';g.lineWidth=0.6*PX;g.beginPath();g.moveTo(X*PX,26*PX);g.lineTo((X+W)*PX,26*PX);g.stroke();}
    pages.push(cv);y=top;g.fillStyle='#888';g.font=F(7.5);g.textAlign='right';g.fillText(pname(x.p.id)+' · '+wcrRange(x)+' · page '+pages.length,(X+W)*PX,(297-bot+3)*PX);g.textAlign='left';};
  const room=h=>{if(y+h>297-bot)page();};
  const lines=(t,s,b,w)=>{g.font=F(s,b);const out=[];String(t??'').split('\n').forEach(par=>{if(!par.trim()){out.push('');return;}let line='';par.split(/\s+/).forEach(word=>{const fits=t0=>g.measureText(t0).width/PX<=w;
      if(!fits(word)){if(line){out.push(line);line='';}let part='';Array.from(word).forEach(ch=>{if(fits(part+ch)||!part)part+=ch;else{out.push(part);part=ch;}});line=part;return;}   // a very long word (a link) is broken, never runs past the margin
      const c=line?line+' '+word:word;if(fits(c)||!line){line=c;}else{out.push(line);line=word;}});out.push(line);});return out;};
  const mm=v=>v*PX;const text=(t,s,b,col,indent=0)=>{const w=W-indent,ls=lines(t,s,b,w),h=s*0.3528*1.4;ls.forEach(l=>{room(h);g.font=F(s,b);g.fillStyle=col||'#1a1a1a';g.fillText(l,mm(X+indent),mm(y));y+=h;});};
  const head=t=>{room(20);y+=4;g.fillStyle='#2f6b4f';g.font=F(11.5,1);g.fillText(t,mm(X),mm(y));y+=6;g.strokeStyle='#d6e4dc';g.lineWidth=mm(0.3);g.beginPath();g.moveTo(mm(X),mm(y));g.lineTo(mm(X+W),mm(y));g.stroke();y+=3;};
  const list=a=>{if(!a.length){text('Nothing this week.',9.5,0,'#777');return;}a.forEach(w=>{const ls=lines(w,9.5,0,W-5),h=9.5*0.3528*1.4;ls.forEach((l,i)=>{room(h);g.font=F(9.5);g.fillStyle='#1a1a1a';if(!i)g.fillText('•',mm(X+1),mm(y));g.fillText(l,mm(X+5),mm(y));y+=h;});y+=0.6;});};
  page();
  g.fillStyle='#111';g.font=F(16,1);g.fillText('Weekly progress report',mm(X),mm(y));y+=8;text(pname(x.p.id)+(x.p.address?' — '+x.p.address:''),10.5,1,'#333');text(wcrRange(x)+(x.c.name?' · for '+x.c.name:''),9.5,0,'#555');y+=2;
  if(wcrOn('sum')){const T=[[x.pc+'%','Work completed'],[String(x.dprs.length),'Days of site work'],...(x.workers?[[String(x.workers),'People a day (avg)']]:[]),[fd(x.p.end)||'—','Planned handover']];room(20);const tw=(W-(T.length-1)*3)/T.length;
    T.forEach(([v,l],i)=>{const tx=X+i*(tw+3);g.fillStyle='#f1f6f3';g.fillRect(mm(tx),mm(y),mm(tw),mm(16));g.fillStyle='#1f3a2e';g.font=F(14,1);g.fillText(v,mm(tx+3),mm(y+2.5));g.fillStyle='#555';g.font=F(7.5);g.fillText(l,mm(tx+3),mm(y+10.5));});y+=20;}
  if(wcrOn('work')){head('Work done this week');const ks=Object.keys(x.work);if(!ks.length)text('No daily reports this week.',9.5,0,'#777');ks.forEach(k=>{room(15);text(k,10,1,'#1f3a2e');list(x.work[k]);y+=1;});}
  if(wcrOn('done')){head('Tasks finished');list(x.done);}
  if(wcrOn('next')){head('Coming next week');list(x.next);}
  if(wcrOn('changes')&&x.changes.length){head('Changes waiting for your approval');list(x.changes.map(c=>c.t.split('\n')[0].slice(0,200)+(wcrMoney()&&c.amt?' — '+inr(c.amt):'')+(c.days?' · '+c.days+' days':'')));text('Please approve or reject them in the BuildMitr app.',8.5,0,'#777');}
  if(wcrOn('pay')&&x.pay){head('Next payment stage');text(x.pay.stage+' — '+(x.pay.st==='Upcoming'?'coming up':x.pay.st==='Invoiced'?'invoice sent':'due now')+(x.pay.amt?' · '+inr(x.pay.amt):'')+(x.pay.due?' · '+fd(x.pay.due):''),10);}
  if(wcrOn('note')&&WCR.note.trim()){head('A note from us');text(WCR.note.trim(),10);}
  const ph=wcrOn('photos')?x.photos.filter(p=>WCR.pick.has(p.id)):[];
  if(ph.length){const cols=3,gap=3,cw=(W-gap*(cols-1))/cols,chh=cw*0.75,cap=7;room(chh+cap+16);head('Site photos');
    for(let i=0;i<ph.length;i++){if(tok!==WCR.tok)throw new Error('stale');const c=i%cols;if(!c){room(chh+cap+2);}const px0=X+c*(cw+gap),py=y;
      try{const b=await Promise.race([bmBlob(ph[i].id,false).then(r=>r.blob()),new Promise((_,j)=>setTimeout(()=>j(new Error('slow')),20000))]);if(tok!==WCR.tok)throw new Error('stale');const im=await createImageBitmap(b);const r=Math.max(cw/im.width,chh/im.height),sw=cw/r,sh=chh/r;g.save();g.beginPath();g.rect(mm(px0),mm(py),mm(cw),mm(chh));g.clip();g.drawImage(im,(im.width-sw)/2,(im.height-sh)/2,sw,sh,mm(px0),mm(py),mm(cw),mm(chh));g.restore();try{im.close();}catch(_){}}
      catch(_){g.fillStyle='#eee';g.fillRect(mm(px0),mm(py),mm(cw),mm(chh));g.fillStyle='#999';g.font=F(8);g.fillText('Photo could not load',mm(px0+3),mm(py+3));}
      g.fillStyle='#555';g.font=F(7.5);const lab=(fd(ph[i].date)+(ph[i].cap?' · '+ph[i].cap:''));let ch=Array.from(lab),l=lab;while(ch.length>4&&g.measureText(l).width>mm(cw)){ch=ch.slice(0,-1);l=ch.join('')+'…';}g.fillText(l,mm(px0),mm(py+chh+1));
      if(c===cols-1||i===ph.length-1)y+=chh+cap+1;
      const st=tok===WCR.tok&&document.getElementById('wcrSt');if(st&&(i===0||(i+1)%5===0||i===ph.length-1))st.textContent=`Adding photos… ${i+1} / ${ph.length}`;}}
  room(10);y+=4;text('Prepared by '+(orgName()||'')+' · '+fd(today()),8,0,'#888');
  const pdf=new window.jspdf.jsPDF({unit:'mm',format:'a4',compress:true});pages.forEach((c,i)=>{if(i)pdf.addPage();pdf.addImage(c.toDataURL('image/jpeg',0.82),'JPEG',0,0,210,297);c.width=0;c.height=0;});
  pdf.setProperties({title:`${pname(x.p.id)} weekly report ${x.st} to ${x.end}`,author:orgName()||''});return pdf.output('blob');}
const wcrName=x=>(pname(x.p.id).replace(/[^\p{L}\p{M}\p{N} ._()+&,-]+/gu,' ').replace(/\s+/g,' ').trim()||'Project')+' weekly report '+x.end+'.pdf';   // a · or / in the name makes browsers save it as "download"
/* what the report would contain now — a PDF made earlier is reused only when nothing changed */
const wcrKey=()=>[WCR.pid,WCR.end,JSON.stringify(WCR.sec),[...(WCR.pick||[])].join(','),WCR.note].join('|');
function wcrSt(h){const st=document.getElementById('wcrSt');if(st)st.innerHTML=h;}
async function wcrShareNow(o,x){const file=new File([o.blob],o.name,{type:'application/pdf'}),text=wcrText(x,true);
  if(navigator.canShare&&navigator.canShare({files:[file]})){
    try{await navigator.share({files:[file],text,title:o.name});wcrSt('Shared.'+(isBoss()?' Tap “Mark sent” if it went to the client.':''));}
    catch(e){if(e&&e.name==='AbortError')wcrSt('Not shared.');else if(e&&e.name==='NotAllowedError')wcrSt(`The PDF is ready — <button type="button" class="btn sm pri" data-wcrgo="share">${ico('share-2')}<span>Share now</span></button>`);else{await saveFile(o.name,o.blob);wcrSt('Sharing is not available here — the PDF is downloaded.');}}
    return;}
  await saveFile(o.name,o.blob);const ph=x.c.phone,u=ph?waTo(ph,text):'https://wa.me/?text='+encodeURIComponent(text);const w=window.open(u,'_blank');if(w)try{w.opener=null;}catch(_){}
  wcrSt(w?'The PDF is downloaded — attach it in WhatsApp under the message.':`The PDF is downloaded. <a class="btn sm pri" href="${esc(u)}" target="_blank" rel="noopener">${ico('message-circle')}<span>Open WhatsApp</span></a> then attach the PDF.`);}
async function wcrGo(how){const x=wcrData(WCR.pid,WCR.end);if(!x){toast('This project is no longer there.');return;}const nt=document.getElementById('wcrNote');if(nt)WCR.note=nt.value;
  if(how==='text'){try{await navigator.clipboard.writeText(wcrText(x,false));toast('Message copied');}catch(_){toast('Could not copy — select the text and copy it.');}return;}
  if(how==='sent'){if(!isBoss()||S.viewAs||WCR.sending)return;WCR.sending=true;try{const ok=await write(()=>db.doc('projects/'+x.p.id).update({cupd:today()}),'Marked as sent');if(ok!==false){audit('sent weekly report','projects',x.p.id,pname(x.p.id)+' '+wcrRange(x));wcrSt('Marked as sent — the weekly reminder for this project rests for 7 days.');}}finally{WCR.sending=false;}return;}
  const key=wcrKey();if(WCR.out&&WCR.out.key===key){if(how==='share')await wcrShareNow(WCR.out,x);else{await saveFile(WCR.out.name,WCR.out.blob);wcrSt('The PDF is downloaded.');}return;}   // already made: straight from this tap
  if(WCR.busy)return;WCR.busy=true;const tok=++WCR.tok,pid=WCR.pid;document.querySelectorAll('[data-wcrgo="share"],[data-wcrgo="pdf"]').forEach(b=>b.disabled=true);wcrSt('Making the PDF…');const t0=Date.now();
  try{const blob=await wcrPdf(x,tok);if(tok!==WCR.tok||WCR.pid!==pid||!document.querySelector('.pane.wcr'))return;   // the week, project or drawer changed meanwhile
    const o=WCR.out={key,blob,name:wcrName(x)};
    if(how==='pdf'){await saveFile(o.name,blob);wcrSt('The PDF is downloaded.');}
    else if(Date.now()-t0<4000)await wcrShareNow(o,x);   // quick enough to share from this tap
    else wcrSt(`The PDF is ready — <button type="button" class="btn sm pri" data-wcrgo="share">${ico('share-2')}<span>Share now</span></button>`);}
  catch(e){if(tok===WCR.tok){wcrSt('');toast('Could not make the PDF'+(navigator.onLine===false?' — photos need internet the first time.':'. Try again.'));}}
  finally{WCR.busy=false;document.querySelectorAll('[data-wcrgo="share"],[data-wcrgo="pdf"]').forEach(b=>b.disabled=false);}}
/* after a redraw, focus goes back to the control that was used */
function wcrRedraw(sel){const pb0=document.querySelector('.pane.wcr .pane-b'),sy=pb0?pb0.scrollTop:0;WCR.out=null;wcrDraw();const pb=document.querySelector('.pane.wcr .pane-b');if(pb)pb.scrollTop=sy;if(sel){const el=document.querySelector(sel);if(el&&!el.disabled)el.focus();}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-wcrwk],[data-wcrph],[data-wcrgo]');if(!b)return;const d=b.dataset;
  if(!WCR.pid||!document.querySelector('.pane.wcr'))return;
  const nt=document.getElementById('wcrNote');if(nt)WCR.note=nt.value;
  if(d.wcrwk){const n=addDays(WCR.end,+d.wcrwk);WCR.end=n>today()?today():n;WCR.pick=null;WCR.tok++;wcrRedraw(`[data-wcrwk="${d.wcrwk}"]`);return;}
  if(d.wcrph){const id=d.wcrph;if(WCR.pick.has(id))WCR.pick.delete(id);else{if(WCR.pick.size>=18){toast('Up to 18 photos in one report');return;}WCR.pick.add(id);}WCR.out=null;
    b.classList.toggle('on',WCR.pick.has(id));b.setAttribute('aria-pressed',WCR.pick.has(id));const h=b.closest('.wcr-prev').querySelector('h3 .code');if(h)h.textContent=h.textContent.replace(/^\d+/,WCR.pick.size);return;}
  if(d.wcrgo)wcrGo(d.wcrgo);});
document.addEventListener('change',e=>{const c=e.target.closest&&e.target.closest('[data-wcrsec]');if(!c||!WCR.sec)return;const nt=document.getElementById('wcrNote');if(nt)WCR.note=nt.value;WCR.sec[c.dataset.wcrsec]=c.checked?1:0;wcrRedraw(`[data-wcrsec="${c.dataset.wcrsec}"]`);});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='wcrNote'){WCR.note=e.target.value;WCR.out=null;}});
if(typeof bmWrap==='function')bmWrap([["wcrPdf", "Report PDF", "Making the PDF", "file-text"]]);
PK.done("reports");
