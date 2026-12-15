/* ================= BuildMitr — Creator Coach =================
   A Creedom-style growth coach for every organisation's own YouTube channel and Instagram account.
   - YouTube: the person signs in with Google (read-only YouTube + YouTube Analytics access).
   - Instagram: a Professional account's access token from the organisation's Meta developer app.
   - The coach chat and the "write it nicely" step use the organisation's own Claude API key.
   Tokens, the key and the fetched numbers stay on THIS device, separately for each organisation
   (nothing is sent to the BuildMitr server). Nothing is ever deleted: weekly snapshots are only added. */
(function(){
const I={'trending-up':'<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
  'youtube':'<path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"/><path d="m10 15 5-3-5-3z"/>',
  'instagram':'<rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>',
  'refresh-cw':'<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  'calendar-days':'<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/><path d="M8 14h.01"/><path d="M12 14h.01"/><path d="M16 14h.01"/><path d="M8 18h.01"/><path d="M12 18h.01"/><path d="M16 18h.01"/>',
  'clapperboard':'<path d="M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3Z"/><path d="m6.2 5.3 3.1 3.9"/><path d="m12.4 3.4 3.1 4"/><path d="M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  'zap':'<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
  'clock':'<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  'compass':'<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
  'bookmark':'<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
  'heart':'<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  'key':'<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>'};
Object.keys(I).forEach(k=>{if(typeof ICONS!=='undefined'&&!ICONS[k])ICONS[k]=I[k];});
const st=document.createElement('style');st.textContent=`.cc-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 10px}
.cc-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin:6px 0}
.cc-tile{border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--panel)}.cc-tile b{display:block;font-size:20px}.cc-tile span{color:var(--muted,#667);font-size:12px}
.cc-list{display:grid;gap:6px;margin:6px 0}.cc-row{display:grid;grid-template-columns:1fr auto;gap:2px 10px;border:1px solid var(--line);border-radius:10px;padding:8px 10px;background:var(--panel)}
.cc-row{grid-template-columns:minmax(0,1fr) auto}.cc-row>*{min-width:0;overflow-wrap:anywhere}.cc-chat,.cc-chat>*{min-width:0}.cc-msg{overflow-wrap:anywhere}
.cc-sugg{display:flex;flex-wrap:wrap;gap:6px}.cc-sugg .btn{white-space:normal;text-align:left;height:auto;max-width:100%}
.cc-row .ag-m,.cc-m{color:var(--muted,#667);font-size:12px}.cc-tip{display:flex;gap:8px;align-items:flex-start;margin:6px 0}
.cc-chat{display:grid;gap:8px;margin:8px 0}.cc-msg{white-space:pre-wrap;border-radius:12px;padding:8px 12px;max-width:92%}
.cc-me{justify-self:end;background:var(--accent-bg,#e8f1ee)}.cc-ai{justify-self:start;background:var(--bg);border:1px solid var(--line)}
.cc-f{display:grid;gap:3px;font-size:13px;margin:6px 0}.cc-f input,.cc-f select,.cc-f textarea{width:100%;box-sizing:border-box}
.cc-steps{margin:4px 0 4px 18px;padding:0}.cc-steps li{margin:3px 0}`;document.head.appendChild(st);
})();

const CC={tab:'overview',busy:'',err:'',chat:[],q:'',org:null};
function ccOrgCheck(){const o=ccOrg();if(CC.org!==o){Object.assign(CC,{org:o,chat:[],q:'',report:'',err:'',igTok:'',ckey:'',igChange:false});}}
const CC_YT_SCOPES='https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/yt-analytics.readonly';
const CC_IG='https://graph.instagram.com/v23.0';
const CC_MODEL='claude-haiku-5-5';
const ccOrg=()=>(typeof CLOUD!=='undefined'&&CLOUD.org)||'local';
const ccKey=()=>'bm-coach-'+ccOrg();
function ccGet(){try{return JSON.parse(localStorage.getItem(ccKey())||'{}')||{};}catch(_){return {};}}
function ccSet(f){return ccSetFor(ccOrg(),f);}
function ccSetFor(org,f){const k='bm-coach-'+org;let o={};try{o=JSON.parse(localStorage.getItem(k)||'{}')||{};}catch(_){}f(o);try{localStorage.setItem(k,JSON.stringify(o));}catch(_){toast('This device has no room to keep the coach data.');}return o;}
const ccN=x=>{x=+x||0;return x>=1e7?(x/1e7).toFixed(1)+' Cr':x>=1e5?(x/1e5).toFixed(1)+' L':x>=1e3?(x/1e3).toFixed(1)+'K':String(Math.round(x));};
const ccP=x=>(Math.round((+x||0)*10)/10)+'%';
const ccD=d=>{try{return new Date(d).toLocaleDateString('en-IN',{day:'numeric',month:'short'});}catch(_){return '';}};
const ccDay=n=>{const d=new Date(Date.now()-n*864e5);return d.toISOString().slice(0,10);};
const CC_SRC={SHORTS:'the Shorts feed',YT_SEARCH:'YouTube search',SUBSCRIBER:'subscribers',RELATED_VIDEO:'suggested videos',BROWSE:'the home page',EXT_URL:'outside links',PLAYLIST:'playlists',NOTIFICATION:'notifications',YT_CHANNEL:'your channel page',NO_LINK_OTHER:'direct / unknown',END_SCREEN:'end screens',HASHTAGS:'hashtags',YT_OTHER_PAGE:'other YouTube pages'};
const WD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const ccAge=d=>Math.max(1,(Date.now()-new Date(d).getTime())/864e5);
function ccDur(s){const m=/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(s||'');if(!m)return 0;return (+m[1]||0)*86400+(+m[2]||0)*3600+(+m[3]||0)*60+(+m[4]||0);}
const ccMin=s=>{s=Math.round(+s||0);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};

/* ---------------- YouTube ---------------- */
let CC_TC=null;
function ccYtToken(force){
  const org0=ccOrg();
  return new Promise((ok,no)=>{
    const s=ccGet();if(!force&&s.yt&&s.yt.token&&s.yt.exp>Date.now()+60000)return ok(s.yt.token);
    const cid=window.BM_CONFIG&&BM_CONFIG.googleClientId;if(!cid)return no(new Error('Google sign-in is not set up in config.js (googleClientId).'));
    loadJs('https://accounts.google.com/gsi/client',()=>window.google&&google.accounts&&google.accounts.oauth2).then(()=>{
      CC_TC=google.accounts.oauth2.initTokenClient({client_id:cid,scope:CC_YT_SCOPES,
        callback:r=>{if(r.error)return no(new Error(r.error==='access_denied'?'Google access was not allowed.':'Google sign-in failed: '+r.error));
          ccSetFor(org0,o=>{o.yt=Object.assign(o.yt||{},{token:r.access_token,exp:Date.now()+(+r.expires_in||3600)*1000});});ok(r.access_token);},
        error_callback:e=>no(new Error(e&&e.type==='popup_closed'?'The Google window was closed before access was given.':e&&e.type==='popup_failed_to_open'?'The Google window could not open. Allow pop-ups, or open BuildMitr in Chrome.':'Google sign-in failed.'))});
      CC_TC.requestAccessToken({prompt:(s.yt&&s.yt.data)?'':'consent'});
    }).catch(()=>no(new Error('Could not load Google sign-in. Check the internet connection.')));
  });
}
async function ccYtGet(tok,url){
  const r=await fetch(url,{headers:{Authorization:'Bearer '+tok}});let j={};try{j=await r.json();}catch(_){}
  if(!r.ok){const e=(j.error||{}),rs=((e.errors||[])[0]||{}).reason||'',m=e.message||('HTTP '+r.status);
    if(r.status===401){ccSet(o=>{if(o.yt)o.yt.exp=0;});throw new Error('Google access has expired. Tap Refresh to sign in again.');}
    if(/accessNotConfigured|SERVICE_DISABLED/i.test(rs+m))throw new Error('The YouTube API is not turned on in the Google Cloud project. Open Setup and follow step 1.');
    if(/insufficient/i.test(rs+m))throw new Error('YouTube access was not given. Tap Refresh and tick both YouTube boxes.');
    throw new Error('YouTube: '+m);}
  return j;
}
async function ccYtFetch(force){
  const org=ccOrg();const tok=await ccYtToken(force);const Y='https://www.googleapis.com/youtube/v3/',A='https://youtubeanalytics.googleapis.com/v2/reports?ids=channel==MINE';
  const ch=((await ccYtGet(tok,Y+'channels?part=snippet,statistics,contentDetails&mine=true')).items||[])[0];
  if(!ch)throw new Error('This Google account has no YouTube channel. Sign in with the account that owns the channel.');
  const up=ch.contentDetails.relatedPlaylists.uploads;
  const pl=await ccYtGet(tok,Y+'playlistItems?part=contentDetails&maxResults=50&playlistId='+encodeURIComponent(up));
  const ids=(pl.items||[]).map(x=>x.contentDetails.videoId).filter(Boolean);
  const vs=ids.length?(await ccYtGet(tok,Y+'videos?part=snippet,statistics,contentDetails&id='+ids.join(','))).items||[]:[];
  const s=ccDay(28),e=ccDay(1);
  const ana=async(q)=>{try{return await ccYtGet(tok,A+'&startDate='+s+'&endDate='+e+q);}catch(x){if(/expired|not turned on|not given/.test(x.message))throw x;return null;}};
  const tot=await ana('&metrics=views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,subscribersGained,subscribersLost,likes,shares,comments');
  const byV=await ana('&metrics=views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,subscribersGained,likes,shares&dimensions=video&sort=-views&maxResults=50');
  const trf=await ana('&metrics=views&dimensions=insightTrafficSourceType&sort=-views');
  const days=await ana('&metrics=views,subscribersGained&dimensions=day&sort=day');
  const row=(rep)=>{if(!rep||!rep.rows)return [];const h=rep.columnHeaders.map(c=>c.name);return rep.rows.map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]])));};
  const av={};row(byV).forEach(r=>{av[r.video]=r;});
  const vids=vs.map(v=>{const d=ccDur(v.contentDetails.duration),a=av[v.id]||null;
    return {id:v.id,title:v.snippet.title,pub:v.snippet.publishedAt,dur:d,short:d>0&&d<=180,views:+v.statistics.viewCount||0,likes:+v.statistics.likeCount||0,comments:+v.statistics.commentCount||0,
      a28:a?{views:+a.views||0,avd:+a.averageViewDuration||0,avp:+a.averageViewPercentage||0,subs:+a.subscribersGained||0,shares:+a.shares||0}:null};});
  const t=row(tot)[0]||null;
  const data={at:Date.now(),channel:{id:ch.id,title:ch.snippet.title,subs:+ch.statistics.subscriberCount||0,views:+ch.statistics.viewCount||0,videos:+ch.statistics.videoCount||0,hidden:!!ch.statistics.hiddenSubscriberCount},
    p28:t?{views:+t.views||0,minutes:+t.estimatedMinutesWatched||0,avd:+t.averageViewDuration||0,avp:+t.averageViewPercentage||0,subsG:+t.subscribersGained||0,subsL:+t.subscribersLost||0,likes:+t.likes||0,shares:+t.shares||0}:null,
    traffic:row(trf).map(r=>[r.insightTrafficSourceType,+r.views||0]),days:row(days).map(r=>[r.day,+r.views||0,+r.subscribersGained||0]),vids,
    noAnalytics:!t};
  ccSetFor(org,o=>{o.yt=Object.assign(o.yt||{},{data});});return data;
}

/* ---------------- Instagram ---------------- */
async function ccIgGet(url){
  let r,j={};try{r=await fetch(url);}catch(_){throw new Error('Could not reach Instagram. Check the internet connection.');}
  try{j=await r.json();}catch(_){}
  if(!r.ok||j.error){const m=(j.error&&j.error.message)||('HTTP '+r.status);
    if(/session|expired|validat|OAuth/i.test(m))throw new Error('The Instagram token is not valid or has expired. Make a new token (Setup, step 2) and paste it again.');
    throw new Error('Instagram: '+m);}
  return j;
}
async function ccIgFetch(){
  const org=ccOrg();const s=ccGet();const tok=s.ig&&s.ig.token;if(!tok)throw new Error('Paste the Instagram access token first (Setup, step 2).');
  const q='access_token='+encodeURIComponent(tok);
  const me=await ccIgGet(CC_IG+'/me?fields=user_id,username,name,followers_count,follows_count,media_count&'+q);
  const md=await ccIgGet(CC_IG+'/me/media?fields=id,caption,media_type,media_product_type,timestamp,permalink,like_count,comments_count&limit=40&'+q);
  const items=md.data||[];
  const ins=await Promise.all(items.map(async m=>{
    const mets=m.media_product_type==='STORY'?'reach':'reach,saved,shares,views,total_interactions';
    try{const j=await ccIgGet(CC_IG+'/'+m.id+'/insights?metric='+mets+'&'+q);const o={};(j.data||[]).forEach(x=>{o[x.name]=+(((x.values||[])[0]||{}).value)||(x.total_value&&+x.total_value.value)||0;});return o;}
    catch(_){return null;}}));
  const posts=items.map((m,i)=>{const n=ins[i]||{};return {id:m.id,cap:(m.caption||'').slice(0,160),capLen:(m.caption||'').length,type:m.media_product_type==='REELS'?'Reel':m.media_type==='CAROUSEL_ALBUM'?'Carousel':m.media_type==='VIDEO'?'Video':'Post',
    ts:m.timestamp,link:m.permalink,likes:+m.like_count||0,comments:+m.comments_count||0,reach:n.reach||0,saved:n.saved||0,shares:n.shares||0,views:n.views||0,inter:n.total_interactions||0,noIns:!ins[i]};});
  const data={at:Date.now(),acct:{username:me.username,name:me.name||'',followers:+me.followers_count||0,following:+me.follows_count||0,media:+me.media_count||0},posts};
  ccSetFor(org,o=>{o.ig=Object.assign(o.ig||{},{data});});
  // long-lived tokens last 60 days: renew quietly when it is older than a week (works only for tokens that are at least 24 hours old)
  if(!s.ig.renewed||Date.now()-s.ig.renewed>7*864e5){try{const r=await ccIgGet('https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&'+q);if(r.access_token)ccSetFor(org,o=>{if(o.ig){o.ig.token=r.access_token;o.ig.renewed=Date.now();}});}catch(_){}}
  return data;
}

/* ---------------- the coach's own reading of the numbers (no AI needed) ---------------- */
const avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0;
function ccBestDay(list,dateK,valK){const g={};list.forEach(x=>{const d=new Date(x[dateK]);if(isNaN(d))return;(g[d.getDay()]=g[d.getDay()]||[]).push(x[valK]);});
  const r=Object.entries(g).filter(([,v])=>v.length>=2).map(([k,v])=>[WD[k],avg(v),v.length]).sort((a,b)=>b[1]-a[1]);return r;}
function ccBestHour(list,dateK,valK){const g={};list.forEach(x=>{const d=new Date(x[dateK]);if(isNaN(d))return;const h=d.getHours();const b=h<9?'6–9 am':h<12?'9 am–12 pm':h<15?'12–3 pm':h<18?'3–6 pm':h<21?'6–9 pm':'9 pm–12 am';(g[b]=g[b]||[]).push(x[valK]);});
  return Object.entries(g).filter(([,v])=>v.length>=2).map(([k,v])=>[k,avg(v),v.length]).sort((a,b)=>b[1]-a[1]);}
function ccYtTips(y){
  const t=[];if(!y||!y.vids.length)return t;
  const v=y.vids.map(x=>Object.assign({},x,{vpd:x.views/ccAge(x.pub)}));
  const sh=v.filter(x=>x.short),lg=v.filter(x=>!x.short);
  const recent=v.filter(x=>ccAge(x.pub)<=30).length;
  t.push(['calendar-days',recent>=8?`Good rhythm: ${recent} uploads in the last 30 days. Keep it steady.`:`Only ${recent} upload${recent===1?'':'s'} in the last 30 days. Channels grow faster with a fixed schedule — aim for at least 2 a week.`]);
  if(sh.length>=3&&lg.length>=3){const a=avg(sh.map(x=>x.views)),b=avg(lg.map(x=>x.views));t.push(['clapperboard',a>b*1.3?`Shorts get ${ccN(a)} views on average vs ${ccN(b)} for long videos. Use Shorts to pull people in, and link each Short to a related long video.`:b>a*1.3?`Long videos (avg ${ccN(b)} views) beat Shorts (avg ${ccN(a)}). Your audience likes depth — put more effort into long videos.`:`Shorts (avg ${ccN(a)}) and long videos (avg ${ccN(b)}) do about the same. Keep both going.`]);}
  const lgA=lg.filter(x=>x.a28&&x.a28.views>=50);const weak=lgA.filter(x=>x.a28.avp<30);
  if(weak.length)t.push(['timer',`${weak.length} long video${weak.length===1?' keeps':'s keep'} viewers for under 30% of the length (e.g. “${weak[0].title.slice(0,60)}”). Make the first 15 seconds stronger: show the result or the question straight away, no long intro.`]);
  const shA=sh.filter(x=>x.a28&&x.a28.views>=50);const shW=shA.filter(x=>x.a28.avp<70);
  if(shW.length)t.push(['zap',`${shW.length} Short${shW.length===1?' is':'s are'} watched to under 70%. Shorts need a hook in the first second and should end quickly after the payoff.`]);
  const bd=ccBestDay(v,'pub','vpd');if(bd.length>=2)t.push(['calendar-check',`Uploads on ${bd[0][0]} do best (about ${ccN(bd[0][1])} views/day vs ${ccN(bd[bd.length-1][1])} on ${bd[bd.length-1][0]}).`]);
  const bh=ccBestHour(v,'pub','vpd');if(bh.length>=2)t.push(['clock',`Videos published ${bh[0][0]} get the most views per day. Schedule uploads for that time.`]);
  if(y.p28&&y.p28.views>0){const r=y.p28.subsG/y.p28.views*1000;t.push(['user-plus',r<2?`Only ${r.toFixed(1)} new subscribers per 1,000 views. Ask clearly for the subscribe and tell people what the next video will be.`:`${r.toFixed(1)} new subscribers per 1,000 views — healthy. Keep the same call-to-action.`]);}
  if(y.traffic&&y.traffic.length){const tot=y.traffic.reduce((s,x)=>s+x[1],0),top=y.traffic[0];const nm=CC_SRC;const _x={SHORTS:'the Shorts feed',YT_SEARCH:'YouTube search',SUBSCRIBER:'subscribers',RELATED_VIDEO:'suggested videos',BROWSE:'the home page',EXT_URL:'outside links',PLAYLIST:'playlists',NOTIFICATION:'notifications',YT_CHANNEL:'your channel page',NO_LINK_OTHER:'direct / unknown'};
    t.push(['compass',`Most views come from ${nm[top[0]]||top[0]} (${Math.round(top[1]/tot*100)}%).${top[0]==='YT_SEARCH'?' Titles with the exact words people search (in Telugu and English) are working — keep doing that.':top[0]==='SHORTS'?' Turn the best Shorts into long videos to keep those viewers.':''}`]);}
  return t;
}
function ccIgTips(g){
  const t=[];if(!g||!g.posts.length)return t;const p=g.posts.filter(x=>!x.noIns);
  const rl=p.filter(x=>x.type==='Reel'),ot=p.filter(x=>x.type!=='Reel');
  if(rl.length>=3&&ot.length>=3){const a=avg(rl.map(x=>x.reach)),b=avg(ot.map(x=>x.reach));t.push(['clapperboard',a>b*1.3?`Reels reach ${ccN(a)} people on average vs ${ccN(b)} for posts/carousels. Make Reels the main format.`:`Posts/carousels reach about as many people as Reels (${ccN(b)} vs ${ccN(a)}). Carousels with useful tips are worth keeping.`]);}
  const sv=p.filter(x=>x.reach>=100).map(x=>Object.assign({},x,{sr:(x.saved+x.shares)/x.reach*100})).sort((a,b)=>b.sr-a.sr);
  if(sv.length>=3)t.push(['bookmark',`Most saved/shared: “${(sv[0].cap||'(no caption)').slice(0,60)}” (${sv[0].sr.toFixed(1)}% of people saved or shared it). Make more posts like this one — saves and shares push reach the most.`]);
  const bd=ccBestDay(p,'ts','reach');if(bd.length>=2)t.push(['calendar-check',`Posts on ${bd[0][0]} reach the most people (avg ${ccN(bd[0][1])}).`]);
  const bh=ccBestHour(p,'ts','reach');if(bh.length>=2)t.push(['clock',`Posting ${bh[0][0]} gives the best reach. Schedule for that time.`]);
  const recent=g.posts.filter(x=>ccAge(x.ts)<=30).length;t.push(['calendar-days',recent>=12?`${recent} posts in 30 days — good consistency.`:`${recent} posts in the last 30 days. 3–5 Reels a week is a good target to grow.`]);
  if(g.acct.followers>0&&p.length){const er=avg(p.slice(0,12).map(x=>(x.likes+x.comments+x.saved+x.shares)))/g.acct.followers*100;t.push(['heart',`Engagement on the last 12 posts is about ${er.toFixed(1)}% of followers${er<1?' — low. Ask a question in the caption and reply to every comment in the first hour.':er>5?' — very good.':'.'}`]);}
  return t;
}

/* ---------------- AI (Claude) ---------------- */
function ccSummary(){
  const s=ccGet(),y=s.yt&&s.yt.data,g=s.ig&&s.ig.data;const o={organisation:(typeof orgName==='function'?orgName():''),today:new Date().toISOString().slice(0,10)};
  if(y)o.youtube={channel:y.channel,last28days:y.p28,trafficSources:y.traffic,tips:ccYtTips(y).map(x=>x[1]),
    videos:y.vids.slice(0,30).map(v=>({title:v.title,published:v.pub.slice(0,16),lengthSec:v.dur,short:v.short,views:v.views,likes:v.likes,comments:v.comments,last28:v.a28}))};
  if(g)o.instagram={account:g.acct,tips:ccIgTips(g).map(x=>x[1]),posts:g.posts.slice(0,30).map(p=>({type:p.type,posted:(p.ts||'').slice(0,16),caption:p.cap,likes:p.likes,comments:p.comments,reach:p.reach,views:p.views,saved:p.saved,shares:p.shares}))};
  return o;
}
async function ccClaude(messages,sys){
  const key=(ccGet().claudeKey||'').trim();if(!key)throw new Error('Add your Claude API key in Setup (step 3) to use the AI coach.');
  let r,j={};
  try{r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},
    body:JSON.stringify({model:ccGet().model||CC_MODEL,max_tokens:1500,system:sys,messages})});}
  catch(_){throw new Error('Could not reach the AI. Check the internet connection.');}
  try{j=await r.json();}catch(_){}
  if(!r.ok){const m=(j.error&&j.error.message)||('HTTP '+r.status);
    if(r.status===401)throw new Error('The Claude API key is not valid. Check it in Setup.');
    if(r.status===429)throw new Error('Too many AI requests right now — wait a minute and try again.');
    if(/credit|billing/i.test(m))throw new Error('The Claude account has no credit left. Add credit at console.anthropic.com.');
    throw new Error('AI: '+m);}
  return (j.content||[]).filter(x=>x.type==='text').map(x=>x.text).join('\n').trim();
}
const ccSys=()=>{const te=(ccGet().lang||'en')==='te';
  return `You are "Mitr Coach", a friendly, practical social media growth coach inside BuildMitr. You coach the organisation below on its own YouTube channel and Instagram account, using ONLY the numbers given here. Say why something worked or failed, in plain words, and give concrete next steps (titles, hooks, posting times, formats, topics). Never invent numbers you were not given; if data is missing, say what to connect. Keep answers short and scannable (short paragraphs or bullets, under 250 words unless asked for more). ${te?'Reply in simple Telugu (Telugu script), keeping platform words like Reel, Short, views, subscribers in English.':'Reply in simple English.'}\n\nDATA (JSON):\n`+JSON.stringify(ccSummary()).slice(0,60000);};
async function ccAsk(q){
  q=String(q||'').trim();if(!q||CC.busy)return;CC.chat.push({role:'user',content:q});CC.q='';CC.busy='chat';CC.err='';render();
  const org=ccOrg();
  try{const msgs=CC.chat.slice(-12);while(msgs.length&&msgs[0].role!=='user')msgs.shift();
    const a=await ccClaude(msgs,ccSys());if(ccOrg()===org)CC.chat.push({role:'assistant',content:a||'(no answer)'});}
  catch(e){if(ccOrg()===org){CC.chat.pop();CC.q=q;CC.err=e.message;}}
  finally{CC.busy='';render();}
}

/* ---------------- weekly report ---------------- */
function ccReport(){
  const s=ccGet(),y=s.yt&&s.yt.data,g=s.ig&&s.ig.data,L=[];
  L.push(`*Creator Coach — ${(typeof orgName==='function'?orgName():'')}*`,`Week ending ${new Date().toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}`,'');
  if(y){L.push(`*YouTube — ${y.channel.title}*`,`Subscribers: ${y.channel.hidden?'hidden':ccN(y.channel.subs)}`);
    if(y.p28)L.push(`Last 28 days: ${ccN(y.p28.views)} views · ${ccN(y.p28.minutes/60)} hours watched · +${y.p28.subsG}/−${y.p28.subsL} subscribers`);
    const w=y.vids.filter(v=>ccAge(v.pub)<=7);if(w.length)L.push(`New this week: ${w.length} (${w.map(v=>`${v.title.slice(0,40)} — ${ccN(v.views)}`).join('; ')})`);
    const top=y.vids.filter(v=>v.a28).sort((a,b)=>b.a28.views-a.a28.views)[0];if(top)L.push(`Top video (28 days): ${top.title.slice(0,60)} — ${ccN(top.a28.views)} views`);
    ccYtTips(y).slice(0,3).forEach(t=>L.push('• '+t[1]));L.push('');}
  if(g){L.push(`*Instagram — @${g.acct.username}*`,`Followers: ${ccN(g.acct.followers)}`);
    const w=g.posts.filter(p=>ccAge(p.ts)<=7);if(w.length)L.push(`Posted this week: ${w.length} · reach ${ccN(w.reduce((s,p)=>s+p.reach,0))}`);
    const top=g.posts.slice().sort((a,b)=>b.reach-a.reach)[0];if(top)L.push(`Best recent post: ${(top.cap||top.type).slice(0,50)} — reach ${ccN(top.reach)}`);
    ccIgTips(g).slice(0,3).forEach(t=>L.push('• '+t[1]));}
  if(!y&&!g)L.push('Connect YouTube or Instagram to get the report.');
  return L.join('\n').trim();
}
function ccSnapshot(){const s=ccGet(),y=s.yt&&s.yt.data,g=s.ig&&s.ig.data;if(!y&&!g)return;
  const wk=ccDay(0);ccSet(o=>{o.snaps=o.snaps||[];const last=o.snaps[o.snaps.length-1];if(last&&(Date.parse(wk)-Date.parse(last.d))<7*864e5)return;
    o.snaps.push({d:wk,ytSubs:y?y.channel.subs:null,ytViews:y?y.channel.views:null,ytV28:y&&y.p28?y.p28.views:null,igF:g?g.acct.followers:null});});}

/* ---------------- screens ---------------- */
const ccMd=t=>esc(t).replace(/^#{1,4} +(.+)$/gm,'<b>$1</b>').replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/^(\s*)[*-] +/gm,'$1• ');
const ccTile=(v,l)=>`<div class="cc-tile"><b>${esc(v)}</b><span>${esc(l)}</span></div>`;
const ccTips=t=>t.length?t.map(([ic,x])=>`<div class="cc-tip">${ico(ic)}<span>${esc(x)}</span></div>`).join(''):'<p class="cc-m">Not enough posts yet to spot patterns.</p>';
const ccBox=(t,ic,b,act='',nm='')=>`<div class="box"><div class="box-h">${ico(ic)}<h2 style="flex:1">${esc(t)}${nm?` <span data-notr>${esc(nm)}</span>`:''}</h2>${act}</div><div style="padding:0 16px 14px">${b}</div></div>`;
const ccErr=()=>CC.err?`<div class="note" style="background:var(--amber);color:var(--amber-ink)">${ico('info')}<span>${esc(CC.err)}</span></div>`:'';
const ccWhen=t=>t?`<span class="cc-m">Updated ${new Date(t).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})}</span>`:'';
const ccBtn=(k,l,ic,pri)=>`<button class="btn ${pri?'pri':''}" data-cc="${k}" ${CC.busy?'disabled':''}>${ico(ic)}<span>${CC.busy===k?'Working…':esc(l)}</span></button>`;

function vCoach(){
  ccOrgCheck();
  const s=ccGet(),y=s.yt&&s.yt.data,g=s.ig&&s.ig.data;
  const tabs=[['overview','Overview','trending-up'],['youtube','YouTube','youtube'],['instagram','Instagram','instagram'],['coach','Ask the coach','sparkles'],['report','Weekly report','send'],['setup','Setup','settings']];
  const tb=`<div class="cc-tabs">${tabs.map(([k,l,ic])=>`<button class="btn sm ${CC.tab===k?'pri':''}" data-cctab="${k}">${ico(ic)}<span>${l}</span></button>`).join('')}</div>`;
  let b='';
  if(CC.tab==='overview')b=ccOverview(s,y,g);else if(CC.tab==='youtube')b=ccYtView(s,y);else if(CC.tab==='instagram')b=ccIgView(s,g);
  else if(CC.tab==='coach')b=ccCoachView(s,y,g);else if(CC.tab==='report')b=ccReportView(y,g);else b=ccSetupView(s);
  return header(esc(label('coach')))+`<div class="note">${ico('trending-up')}<span>Your AI growth coach for YouTube and Instagram: see what worked, why, and what to post next. Connections and numbers are kept on this device only, separately for each organisation.</span></div>`+tb+ccErr()+b;
}
function ccOverview(s,y,g){
  if(!y&&!g)return ccBox('Get started','sparkles',`<p>Connect your channel and account to see your coach's advice.</p><ol class="cc-steps"><li>Open <b>Setup</b> once to turn on the YouTube API, get an Instagram token and add the Claude key.</li><li>Tap <b>Connect YouTube</b> and/or paste the Instagram token.</li><li>Check the tips here, and ask the coach anything in <b>Ask the coach</b>.</li></ol>
    <div class="srow">${ccBtn('yt','Connect YouTube','youtube',1)}<button class="btn" data-cctab="setup">${ico('settings')}<span>Setup</span></button></div>`);
  let o='';
  if(y)o+=ccBox('YouTube —','youtube',`<div class="cc-tiles">${ccTile(y.channel.hidden?'Hidden':ccN(y.channel.subs),'Subscribers')}${y.p28?ccTile(ccN(y.p28.views),'Views, last 28 days')+ccTile(ccN(y.p28.minutes/60),'Hours watched, 28 days')+ccTile('+'+ccN(y.p28.subsG-y.p28.subsL),'Net new subscribers, 28 days'):ccTile(ccN(y.channel.views),'Total views')}</div><h3>Coach's tips</h3>${ccTips(ccYtTips(y).slice(0,4))}`,ccWhen(y.at),y.channel.title);
  if(g)o+=ccBox('Instagram —','instagram',`<div class="cc-tiles">${ccTile(ccN(g.acct.followers),'Followers')}${ccTile(ccN(g.posts.filter(p=>ccAge(p.ts)<=30).reduce((s,p)=>s+p.reach,0)),'Reach of posts from last 30 days')}${ccTile(g.posts.filter(p=>ccAge(p.ts)<=30).length,'Posts in 30 days')}</div><h3>Coach's tips</h3>${ccTips(ccIgTips(g).slice(0,4))}`,ccWhen(g.at),'@'+g.acct.username);
  const sn=(s.snaps||[]).slice(-8);
  if(sn.length>=2)o+=ccBox('Growth over the weeks','bar-chart-3',`<div class="cc-list">${sn.slice().reverse().map(x=>`<div class="cc-row"><span>${esc(ccD(x.d))}</span><span class="cc-m">${x.ytSubs!=null?'YT subs '+ccN(x.ytSubs)+' · ':''}${x.igF!=null?'IG followers '+ccN(x.igF):''}</span></div>`).join('')}</div>`);
  return `<div class="srow">${ccBtn('all','Refresh all','refresh-cw',1)}<button class="btn" data-cctab="coach">${ico('sparkles')}<span>Ask the coach</span></button></div>`+o;
}
function ccYtView(s,y){
  if(!y)return ccBox('Connect YouTube','youtube',`<p>Sign in with the Google account that owns the channel. BuildMitr only asks to <b>read</b> your channel and its analytics — it cannot upload, edit or delete anything.</p><div class="srow">${ccBtn('yt','Connect YouTube','youtube',1)}</div><p class="cc-m">First time? Do Setup step 1 so Google allows the connection.</p>`);
  const v=y.vids.map(x=>Object.assign({},x,{vpd:x.views/ccAge(x.pub)}));
  const best=v.slice().sort((a,b)=>b.vpd-a.vpd).slice(0,5),worst=v.filter(x=>ccAge(x.pub)>=3).sort((a,b)=>a.vpd-b.vpd).slice(0,5);
  const row=x=>`<div class="cc-row"><a data-notr href="https://youtu.be/${esc(x.id)}" target="_blank" rel="noopener noreferrer">${esc(x.title)}</a><b>${ccN(x.views)}</b><span class="cc-m">${esc(ccD(x.pub))} · ${x.short?'Short':'Video'} ${ccMin(x.dur)}${x.a28?` · watched ${ccP(x.a28.avp)} (avg ${ccMin(x.a28.avd)})`:''}</span><span class="cc-m">${ccN(x.vpd)}/day</span></div>`;
  return `<div class="srow">${ccBtn('yt','Refresh','refresh-cw',1)}${ccWhen(y.at)}</div>`+
    (y.noAnalytics?`<div class="note">${ico('info')}<span>Watch-time numbers did not load. Turn on the <b>YouTube Analytics API</b> (Setup step 1) and tap Refresh.</span></div>`:'')+
    ccBox('What the coach sees','sparkles',ccTips(ccYtTips(y)))+
    ccBox('Doing best (views per day since upload)','trending-up',`<div class="cc-list">${best.map(row).join('')}</div>`)+
    ccBox('Needs attention','info',`<div class="cc-list">${worst.map(row).join('')||'<p class="cc-m">—</p>'}</div><div class="srow"><button class="btn sm" data-ccask="Why did my weakest videos underperform, and how should I fix the next ones?">${ico('sparkles')}<span>Ask the coach why</span></button></div>`)+
    (y.traffic.length?ccBox('Where views come from (28 days)','compass',`<div class="cc-list">${y.traffic.slice(0,8).map(([k,n])=>`<div class="cc-row"><span>${esc(CC_SRC[k]||k.replace(/_/g,' ').toLowerCase())}</span><b>${ccN(n)}</b></div>`).join('')}</div>`):'');
}
function ccIgView(s,g){
  const tokBox=ccBox('Connect Instagram','instagram',`<label class="cc-f"><span>Instagram access token (Professional account)</span><input type="password" data-ccin="igTok" placeholder="IGAA…" autocomplete="off"></label><div class="srow">${ccBtn('igsave','Save & load','instagram',1)}</div><p class="cc-m">Get the token from your Meta developer app — see Setup step 2.</p>`);
  if(!g)return tokBox;
  const row=p=>`<div class="cc-row"><a data-notr href="${esc(p.link)}" target="_blank" rel="noopener noreferrer">${esc((p.cap||'(no caption)').slice(0,90))}</a><b>${p.noIns?'—':ccN(p.reach)}</b><span class="cc-m">${esc(ccD(p.ts))} · ${p.type} · ♥ ${ccN(p.likes)} · 💬 ${ccN(p.comments)}${p.noIns?'':` · saved ${ccN(p.saved)} · shared ${ccN(p.shares)}`}</span><span class="cc-m">reach</span></div>`;
  const ps=g.posts.filter(p=>!p.noIns);
  return `<div class="srow">${ccBtn('ig','Refresh','refresh-cw',1)}${ccWhen(g.at)}<button class="btn sm" data-cc="igchange">${ico('key')}<span>Change token</span></button></div>`+
    (CC.igChange?tokBox:'')+
    ccBox('What the coach sees','sparkles',ccTips(ccIgTips(g)))+
    ccBox('Best reach','trending-up',`<div class="cc-list">${ps.slice().sort((a,b)=>b.reach-a.reach).slice(0,5).map(row).join('')}</div>`)+
    ccBox('Lowest reach','info',`<div class="cc-list">${ps.filter(p=>ccAge(p.ts)>=2).sort((a,b)=>a.reach-b.reach).slice(0,5).map(row).join('')||'<p class="cc-m">—</p>'}</div><div class="srow"><button class="btn sm" data-ccask="Why did my lowest-reach Instagram posts do badly, and what should I post instead?">${ico('sparkles')}<span>Ask the coach why</span></button></div>`)+
    ccBox('Recent posts','images',`<div class="cc-list">${g.posts.slice(0,15).map(row).join('')}</div>`);
}
function ccCoachView(s,y,g){
  const lang=s.lang||'en';
  const sugg=['Why did my last video get fewer views?','What should I post next week? Give 5 ideas with titles.','Which posting time works best for me?','Write 3 better titles for my weakest video.','How can I get more subscribers from Shorts?','Make a 4-week content plan.'];
  const chat=CC.chat.map(m=>`<div data-notr class="cc-msg ${m.role==='user'?'cc-me':'cc-ai'}">${m.role==='user'?esc(m.content):ccMd(m.content)}</div>`).join('');
  return ccBox('Ask the coach','sparkles',`${!y&&!g?`<div class="note">${ico('info')}<span>Connect YouTube or Instagram first — the coach answers from your real numbers.</span></div>`:''}
    <div class="srow"><span class="cc-m" style="flex:1">Answer in</span><select data-cclang="1" style="width:auto"><option value="en" ${lang==='en'?'selected':''}>English</option><option value="te" ${lang==='te'?'selected':''}>తెలుగు</option></select>${CC.chat.length?`<button class="btn sm" data-cc="clear">${ico('rotate-ccw')}<span>New chat</span></button>`:''}</div>
    <div class="cc-chat">${chat||`<p class="cc-m">Try one of these:</p><div class="cc-sugg">${sugg.map(q=>`<button class="btn sm" data-ccask="${esc(q)}">${esc(q)}</button>`).join('')}</div>`}${CC.busy==='chat'?'<div class="cc-msg cc-ai">Thinking…</div>':''}</div>
    <label class="cc-f"><textarea rows="2" data-ccin="q" placeholder="Ask anything about your channel or account…">${esc(CC.q)}</textarea></label>
    <div class="srow">${ccBtn('send','Send','send',1)}</div>
    ${!(s.claudeKey||'').trim()?`<p class="cc-m">The coach needs a Claude API key — add it in Setup step 3.</p>`:''}`);
}
function ccReportView(y,g){
  const t=CC.report||ccReport();
  return ccBox('Weekly report','send',`<p class="cc-m">A short summary to send on WhatsApp. Refresh the numbers first for the latest report.</p><pre data-notr class="ag-txt" style="white-space:pre-wrap">${esc(t)}</pre>
    <div class="srow"><a class="btn pri" href="https://wa.me/?text=${encodeURIComponent(t)}" target="_blank" rel="noopener noreferrer">${ico('message-circle')}<span>Share on WhatsApp</span></a><button class="btn" data-cc="copy">${ico('copy')}<span>Copy</span></button>
    ${(y||g)?ccBtn('polish','Write it nicely (AI)','sparkles'):''}${CC.report?`<button class="btn" data-cc="plain">${ico('rotate-ccw')}<span>Plain numbers</span></button>`:''}</div>`);
}
function ccSetupView(s){
  const origin=location.origin;
  return ccBox('1. YouTube — turn on Google access (once)','youtube',`<ol class="cc-steps">
    <li>Open <a href="https://console.cloud.google.com/apis/library" target="_blank" rel="noopener noreferrer">Google Cloud → APIs &amp; Services → Library</a> in the <b>same project</b> as BuildMitr's Google sign-in.</li>
    <li>Turn on <b>YouTube Data API v3</b> and <b>YouTube Analytics API</b>.</li>
    <li>Go to <b>OAuth consent screen → Data access → Add scopes</b> and add <span class="code">youtube.readonly</span> and <span class="code">yt-analytics.readonly</span>.</li>
    <li>While the app is in <b>Testing</b>, add each channel owner's Gmail under <b>Audience → Test users</b>. For all customers, submit the app for Google verification.</li>
    <li>Check that <span class="code">${esc(origin)}</span> is listed under the OAuth client's <b>Authorised JavaScript origins</b>.</li></ol>
    <div class="srow">${ccBtn('yt','Connect YouTube','youtube',1)}${s.yt&&s.yt.data?`<span class="pill p-green">Connected: <span data-notr>${esc(s.yt.data.channel.title)}</span></span>`:''}</div>`)+
  ccBox('2. Instagram — get an access token','instagram',`<ol class="cc-steps">
    <li>The Instagram account must be <b>Professional</b> (Creator or Business): Instagram → Settings → Account type.</li>
    <li>At <a href="https://developers.facebook.com/apps" target="_blank" rel="noopener noreferrer">developers.facebook.com/apps</a> create an app (type <b>Business</b>) and add the <b>Instagram</b> product → <b>API setup with Instagram login</b>.</li>
    <li>Under <b>Generate access tokens</b>, add the Instagram account (it must accept the tester invite in Instagram → Settings → Website permissions), then tap <b>Generate token</b> and copy it.</li>
    <li>Paste it below. It lasts 60 days and BuildMitr renews it automatically each week while you use the coach.</li></ol>
    <label class="cc-f"><span>Instagram access token</span><input type="password" data-ccin="igTok" placeholder="${s.ig&&s.ig.token?'Saved — paste a new one to replace':'IGAA…'}" autocomplete="off"></label>
    <div class="srow">${ccBtn('igsave','Save & load','instagram',1)}${s.ig&&s.ig.data?`<span class="pill p-green">Connected: <span data-notr>@${esc(s.ig.data.acct.username)}</span></span>`:''}</div>`)+
  ccBox('3. AI coach — Claude API key','key',`<ol class="cc-steps"><li>Create a key at <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener noreferrer">console.anthropic.com</a> and add a little credit (pay per use).</li><li>Paste it below. It is kept only on this device for this organisation and sent only to Anthropic.</li></ol>
    <label class="cc-f"><span>Claude API key</span><input type="password" data-ccin="ckey" placeholder="${(s.claudeKey||'').trim()?'Saved — paste a new one to replace':'sk-ant-…'}" autocomplete="off"></label>
    <label class="cc-f"><span>Model</span><select data-ccmodel="1"><option value="claude-haiku-5-5" ${(s.model||CC_MODEL)==='claude-haiku-5-5'?'selected':''}>Claude Haiku 5.5 — fast, lowest cost (recommended)</option><option value="claude-sonnet-5-5" ${s.model==='claude-sonnet-5-5'?'selected':''}>Claude Sonnet 5.5 — deeper advice, costs more</option></select></label>
    <div class="srow">${ccBtn('keysave','Save key','key',1)}${(s.claudeKey||'').trim()?'<span class="pill p-green">Key saved</span>':''}</div>`)+
  `<p class="cc-m" style="padding:0 4px">Connected on one device? Each phone or computer connects once on its own — the tokens and numbers are not sent to the BuildMitr server.</p>`;
}

/* ---------------- taps and typing ---------------- */
async function ccDo(k){
  if(CC.busy)return;CC.err='';
  const run=async(id,fn)=>{CC.busy=id;render();try{await fn();}catch(e){CC.err=e.message||'Something went wrong.';}finally{CC.busy='';ccSnapshot();render();}};
  if(k==='yt')return run('yt',()=>ccYtFetch(false));
  if(k==='ig')return run('ig',()=>ccIgFetch());
  if(k==='all'){const s=ccGet();return run('all',async()=>{const errs=[];if(s.yt&&s.yt.data)try{await ccYtFetch(false);}catch(e){errs.push(e.message);}if(s.ig&&s.ig.token)try{await ccIgFetch();}catch(e){errs.push(e.message);}if(errs.length)throw new Error(errs.join(' '));});}
  if(k==='igsave'){const v=(CC.igTok||'').trim();if(!v){CC.err='Paste the Instagram token first.';render();return;}ccSet(o=>{o.ig=Object.assign(o.ig||{},{token:v,renewed:0});});CC.igTok='';CC.igChange=false;return run('igsave',()=>ccIgFetch());}
  if(k==='igchange'){CC.igChange=!CC.igChange;render();return;}
  if(k==='keysave'){const v=(CC.ckey||'').trim();if(!/^sk-ant-/.test(v)){CC.err='That does not look like a Claude API key (it starts with sk-ant-).';render();return;}ccSet(o=>{o.claudeKey=v;});CC.ckey='';toast('Claude key saved on this device');render();return;}
  if(k==='send')return ccAsk(CC.q);
  if(k==='clear'){CC.chat=[];CC.err='';render();return;}
  if(k==='copy'){try{await navigator.clipboard.writeText(CC.report||ccReport());toast('Copied');}catch(_){toast('Could not copy');}return;}
  if(k==='plain'){CC.report='';render();return;}
  if(k==='polish')return run('polish',async()=>{const te=(ccGet().lang||'en')==='te';CC.report=await ccClaude([{role:'user',content:`Rewrite this weekly creator report for WhatsApp: friendly, clear, under 180 words, keep every number exactly, use *bold* for headings, end with the 3 most important actions for next week.${te?' Write it in simple Telugu.':''}\n\n${ccReport()}`}],ccSys());});
}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-cc],[data-cctab],[data-ccask]');if(!b||S.view!=='coach')return;e.preventDefault();const d=b.dataset;
  if(d.cctab){CC.tab=d.cctab;CC.err='';scrollTo(0,0);render();return;}
  if(d.ccask!==undefined){CC.tab='coach';ccAsk(d.ccask);return;}
  if(d.cc)ccDo(d.cc);},true);
document.addEventListener('input',e=>{const el=e.target;if(S.view!=='coach'||!el.dataset||!el.dataset.ccin)return;CC[el.dataset.ccin]=el.value;},true);
document.addEventListener('change',e=>{const el=e.target;if(S.view!=='coach'||!el.dataset)return;
  if(el.dataset.cclang){ccSet(o=>{o.lang=el.value;});CC.report='';render();return;}
  if(el.dataset.ccmodel){ccSet(o=>{o.model=el.value;});toast('Model saved');}},true);
document.addEventListener('keydown',e=>{const el=e.target;if(S.view!=='coach'||!el.dataset||el.dataset.ccin!=='q')return;if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();CC.q=el.value;ccAsk(CC.q);}},true);
if(typeof S!=='undefined'&&S.view==='coach'&&S.ready)render();
