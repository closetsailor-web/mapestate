/* Your Plot admin dashboard. Desktop only, not linked from the player app.
   Data layer: YD.source. Players come from the test server (player accounts, admin_list_players with the admin token); if the server cannot be reached the player lists fall back to the save in this browser. It loads the player app (index.html) in a hidden frame on the same site
   and reads that app's own save and market through its functions (ypAdminPlayerData, ypMktCollect, ypMktOffers, ypUnits). */
const YD_PASS_HASH='610d53497fbc52c6ce7309417a09605388a1665e1704e6f37b3a89f269b24d7d';
const YD_SESSION='yd.session';
const YD_TOKEN='yd.token';
const YD_SB_URL='https://spngguzrgfvjorvszpui.supabase.co';
const YD_SB_KEY='sb_publishable_4YGymxrMm6W-x3bRGEdwow_-s79x0Rw';
const YD_NS='yppreview-25eacc3b9822-test.';
const YD_DAY=86400000;
const YD_ISSUES=['Negative Balance','Stuck Offer','Overdue Bills','Inactive 14+ Days'];
const YD_AGES=[['any','Any Time'],['d1','Under 1 Day'],['w1','1 To 7 Days'],['w2','Over 7 Days']];
const YD={view:'overview',playerId:'',flt:{issue:'all',age:'any'},prop:{q:'',key:'',msg:'',bad:false,sel:new Set(),bulkMsg:'',bulkBad:false,type:'all',loc:'',living:'',page:1,bulk:'',bulkPanel:false,pend:null},source:null,syncMsg:'',syncBad:false};

/* ---------- small shared helpers ---------- */
function ydEl(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;}
function ydMoney(n){n=Math.round(+n||0);return (n<0?'-$':'$')+Math.abs(n).toLocaleString('en-AU');}
function ydWhen(ms){if(!(ms>0))return 'Unknown';const d=new Date(ms);return d.toLocaleDateString('en-AU',{day:'numeric',month:'short',year:'numeric'})+', '+d.toLocaleTimeString('en-AU',{hour:'numeric',minute:'2-digit'});}
function ydAge(ms){if(!(ms>0))return 'Unknown';const d=(Date.now()-ms)/YD_DAY;if(d<1/24)return 'Under An Hour';if(d<1){const h=Math.round(d*24);return h+(h===1?' Hour':' Hours');}return Math.floor(d)+(Math.floor(d)===1?' Day':' Days');}
function ydAgeBand(ms){const d=(Date.now()-ms)/YD_DAY;return d<1?'d1':d<=7?'w1':'w2';}
/* cols: text, or [text,'r'] for right aligned. Cells: text, Node, or {text,num,sub}. */
function ydTable(cols,rows,onRow,empty,cls){const t=ydEl('table',cls||'');const tr=ydEl('tr');cols.forEach(c=>{const th=ydEl('th',Array.isArray(c)?c[1]:'',Array.isArray(c)?c[0]:c);tr.appendChild(th);});t.appendChild(ydEl('thead')).appendChild(tr);const tb=t.appendChild(ydEl('tbody'));
 if(!rows.length){const r=ydEl('tr');const td=ydEl('td','yd-empty',empty||'Nothing to show');td.colSpan=cols.length;r.appendChild(td);tb.appendChild(r);return t;}
 rows.forEach(row=>{const r=ydEl('tr',onRow?'yd-click':'');if(row.cls)r.classList.add(row.cls);row.cells.forEach((c,i)=>{const right=Array.isArray(cols[i])&&cols[i][1]==='r';const td=ydEl('td',(right?'r ':'')+(c&&typeof c==='object'&&c.num?'yd-num':''));if(c instanceof Node)td.appendChild(c);else{const o=c&&typeof c==='object'?c:null;td.append(o?String(o.text==null?'':o.text):String(c==null?'':c));if(o&&o.sub)td.appendChild(ydEl('span','s2',o.sub));}r.appendChild(td);});if(row.sel)r.classList.add('yd-row-sel');if(onRow)r.addEventListener('click',()=>onRow(row));tb.appendChild(r);});return t;}
function ydCard(title,right){const c=ydEl('section','card');const h=ydEl('div','ch');h.appendChild(ydEl('h2','',title));if(right)h.appendChild(typeof right==='string'?ydEl('span','sub',right):right);c.appendChild(h);return c;}
function ydBody(card){return card.appendChild(ydEl('div','cb'));}
function ydStat(label,big,sub,warn){const c=ydEl('div','card kpi'+(warn?' al':''));c.append(ydEl('div','l',label),ydEl('div','v',String(big)));const d=ydEl('div','d');if(sub instanceof Node)d.appendChild(sub);else d.textContent=sub||'';c.appendChild(d);return c;}
function ydHead(title,text,acts){const h=ydEl('div','head');const left=ydEl('div');left.append(ydEl('h1','',title));if(text)left.append(ydEl('p','',text));h.appendChild(left);if(acts){const a=ydEl('div','acts');a.append(...acts);h.appendChild(a);}return h;}
function ydGrid(cols,...kids){const g=ydEl('div','grid');g.style.gridTemplateColumns=cols;g.style.marginBottom='16px';g.append(...kids);return g;}
function ydPill(text,tone){return ydEl('span','pill p-'+(tone||'blue'),text);}
function ydTags(list,tone){const s=ydEl('span');list.forEach(t=>{s.appendChild(ydPill(t,tone||'orange'));s.append(' ');});return s;}
function ydBtn(text,kind,id){const b=ydEl('button','btn '+(kind||'btn-p'),text);b.type='button';if(id)b.id=id;return b;}
function ydLink(text,id){const b=ydEl('button','lnk',text);b.type='button';if(id)b.id=id;return b;}
function ydInitials(name){return String(name||'?').replace(/[^A-Za-z0-9 ]/g,'').split(/\s+/).filter(Boolean).map(w=>w[0]).join('').slice(0,2).toUpperCase()||'?';}
function ydHandle(name,sub){const h=ydEl('div','handle');h.appendChild(ydEl('div','av',ydInitials(name)));const t=ydEl('div');t.append(ydEl('b','',name),ydEl('span','',sub||''));h.appendChild(t);return h;}
function ydField(label,node){const f=ydEl('div','field');const l=ydEl('label','',label);if(node.id)l.htmlFor=node.id;f.append(l,node);return f;}
function ydInput(id,type,val){const i=ydEl('input','inp');i.type=type||'text';if(id)i.id=id;if(val!=null)i.value=String(val);return i;}
function ydSeg(opts,val,on,id){const s=ydEl('div','seg');if(id)s.id=id;s.setAttribute('role','group');opts.forEach(([v,t])=>{const b=ydEl('button','',t);b.type='button';b.dataset.v=v;b.setAttribute('aria-pressed',String(v===val));b.addEventListener('click',()=>{s.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));s.dataset.v=v;on&&on(v);});s.appendChild(b);});s.dataset.v=val;return s;}

/* ---------- login ----------
   The page gate checks the password hash. The same password is then sent once to the server (admin_login), which checks it and returns a 12 hour admin token.
   The token is kept for this tab only and lets the admin write property fixes for every player (admin_save_fixes). Players can only read them. */
async function ydRpc(fn,args){const r=await fetch(YD_SB_URL+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:YD_SB_KEY,Authorization:'Bearer '+YD_SB_KEY,'Content-Type':'application/json'},body:JSON.stringify(args)});const j=await r.json().catch(()=>null);if(!r.ok)throw new Error((j&&j.message)||'The server did not answer ('+r.status+')');return j;}
function ydToken(){try{return sessionStorage.getItem(YD_TOKEN)||'';}catch(e){return '';}}
async function ydHash(text){const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');}
function ydSignedIn(){try{return sessionStorage.getItem(YD_SESSION)===YD_PASS_HASH&&!!ydToken();}catch(e){return false;}}
function ydShowLogin(){document.getElementById('yd-app').hidden=true;document.getElementById('yd-login').hidden=false;document.getElementById('yd-pass').focus();}
document.getElementById('yd-login-form').addEventListener('submit',async e=>{e.preventDefault();const msg=document.getElementById('yd-login-msg');const inp=document.getElementById('yd-pass');
 const h=await ydHash(inp.value);if(h!==YD_PASS_HASH){msg.textContent='That password is not right.';inp.select();return;}
 msg.textContent='Signing In...';let tok='';try{tok=await ydRpc('admin_login',{p_pass:inp.value});}catch(err){msg.textContent='Could not reach the server. Try again.';return;}
 if(tok==='locked'){msg.textContent='Too many tries. Wait 15 minutes.';return;}if(!tok){msg.textContent='The server did not accept that password.';return;}
 try{sessionStorage.setItem(YD_SESSION,h);sessionStorage.setItem(YD_TOKEN,tok);}catch(err){}inp.value='';msg.textContent='';ydStart();});
document.getElementById('yd-signout').addEventListener('click',async()=>{const t=ydToken();try{sessionStorage.removeItem(YD_SESSION);sessionStorage.removeItem(YD_TOKEN);}catch(e){}if(t)ydRpc('admin_logout',{p_token:t}).catch(()=>{});ydShowLogin();});

/* ---------- data layer ---------- */
function ydDeviceSource(){
 const frame=document.getElementById('yd-frame');let ready=null;
 const win=()=>frame.contentWindow;
 const waitFor=(test,ms)=>new Promise(res=>{const t0=Date.now();const tick=()=>{let ok=false;try{ok=!!test();}catch(e){}if(ok||Date.now()-t0>ms)return res(ok);setTimeout(tick,200);};tick();});
 const src={
  name:'Test Server',
  note:'Shows the player accounts and the market saved on the test server.',
  live:false,
  propsReady:false,
  connect(){if(ready)return ready;src.live=false;src.propsReady=false;ready=new Promise(res=>{frame.onload=async()=>{
    await waitFor(()=>typeof win().ypAdminPlayerData==='function'&&typeof win().ypMktCollect==='function'&&win().ypUnits,30000);
    try{await win().ypUnits.ready;}catch(e){}
    const w=win();if(w.ypMktCentre&&!w.ypMktCentre()&&w.ypLoadCentre)w.ypLoadCentre();
    /* Load all map property files in the background so Overview opens straight away. */
    if(typeof w.ypAdminLoadAll==='function'){
      w.ypAdminLoadAll().then(()=>{src.propsReady=true;if(src.live&&win()===w&&['overview','properties','market','map'].includes(YD.view))ydRender();});
    }else{src.propsReady=true;}
    let t=0;w.document.addEventListener('yp-codes',()=>{clearTimeout(t);t=setTimeout(()=>{const a=document.activeElement;if(src.live&&win()===w&&YD.view!=='market'&&!(a&&/INPUT|SELECT/.test(a.tagName)))ydRender();},400);});
    src.live=true;res(src);};frame.src='index.html';});return ready;},
  reload(){ready=null;return src.connect();},
  win,
  serverPlayers:null,
  playersError:'',
  players(){if(src.serverPlayers)return src.serverPlayers;const d=win().ypAdminPlayerData();if(!d.started)return [];return [Object.assign({id:'this-browser',source:'This Browser'},d)];},
  saves(p){if(p&&p.server){if(!p.hasSave)return [];return [{label:'Server Backup',name:p.name,week:p.week|0,cash:+p.cash||0,last:p.backupAt||0}];}const out=[];[['Main Save',YD_NS],['Test Start Save',YD_NS+'fresh.']].forEach(([label,ns])=>{let g=null;try{g=JSON.parse(localStorage.getItem(ns+'fe.global')||'null');}catch(e){}if(g)out.push({label,name:g.username||'',week:g.week|0,cash:+g.cash||0,last:+g.last||0,build:g.bid||''});});return out;},
  market(){const w=win();const data=w.ypMktCollect();return {rows:data.rows,place:data.place,pending:data.pending,offers:w.ypMktOffers()};},
  money(n){const w=win();return typeof w.ypMoneyText==='function'?w.ypMoneyText(n):ydMoney(n);}
 };
 return src;
}

/* ---------- players on the test server ----------
   admin_list_players checks the admin token the same way admin_save_market does and returns only summary fields (no passwords or tokens).
   Each player's automatic server backup, when there is one, supplies the simulation week, balance, properties and history. */
function ydJson(v){if(v==null)return null;if(typeof v==='string'){try{return JSON.parse(v);}catch(e){return null;}}return typeof v==='object'?v:null;}
function ydMs(v){if(v==null||v==='')return 0;const n=+v;if(Number.isFinite(n)&&n>0)return n;const t=Date.parse(v);return Number.isFinite(t)?t:0;}
function ydServerPlayer(r){const w=YD.source.win();const g=ydJson(r.save)||{};
 const label=id=>{try{return w.ypPublicCode(id);}catch(e){return String(id);}};
 const area=id=>{try{return w.ypOfficialSuburb(id)||'';}catch(e){return '';}};
 const buysO=ydJson(r.buys);const buys=buysO&&typeof buysO==='object'?Object.values(buysO):[];
 const rentO=ydJson(r.rentals);const histO=ydJson(r.history);
 const hasSave=!!(r.save&&typeof g==='object'&&Object.keys(g).length);
 const last=Math.max(hasSave?+g.last||0:0,ydMs(r.last_seen_at),ydMs(r.backup_at));
 return {id:String(r.id),server:true,source:'Test Server',hasSave,
  name:r.name||(hasSave&&(g.username||g.nick))||r.email||'No Name',email:r.email||'',
  week:hasSave?g.week|0:(r.week!=null?r.week|0:null),cash:hasSave?+g.cash||0:null,
  last,created:ydMs(r.created_at),backupAt:ydMs(r.backup_at),housing:g.housing||'',
  lease:g.lease?{rent:+g.lease.rent||0,start:g.lease.start|0,end:g.lease.end|0,m2m:!!g.lease.m2m}:null,
  income:g.income?{amt:+g.income.amt||0,freq:g.income.freq||''}:null,vehicles:Array.isArray(g.vehicles)?g.vehicles.length:0,
  notifs:Array.isArray(g.notifs)?g.notifs.slice(0,30).map(n=>({msg:String(n.msg||''),at:+n.t||0,week:n.w|0,type:n.type||''})):[],
  buys:buys.filter(b=>b&&typeof b==='object').map(b=>({id:b.id,code:label(b.id),area:area(b.id),status:b.status||'',ask:+b.ask||0,lastOffer:+b.lastOffer||0,agreed:+b.agreed||0,endedAt:+b.endedAt||0})),
  rentals:(Array.isArray(rentO)?rentO:[]).filter(x=>x&&x.status&&x.status!=='available').map(x=>({id:x.footprintId||x.id,code:label(x.footprintId||x.id),area:area(x.footprintId||x.id),status:x.status,rent:+x.rent||+x.weeklyRent||0})),
  history:(Array.isArray(histO)?histO:[]).slice(-60).map(e=>({id:e.propertyId,code:label(e.propertyId),kind:e.kind,text:e.text||'',reason:e.reason||'',at:+e.at||0})),
  overdue:[],ownedServer:+r.owned_server||0};}
async function ydLoadPlayers(){const S=YD.source;try{const list=await ydRpc('admin_list_players',{p_token:ydToken()});if(!Array.isArray(list))throw new Error('The server sent no player list');
 S.serverPlayers=list.map(ydServerPlayer).sort((a,b)=>b.last-a.last);S.playersError='';S.name='Test Server';S.note='Shows the player accounts and the market saved on the test server.';}
 catch(e){S.serverPlayers=null;S.playersError=e.message||'Try again';S.name='This Browser';S.note='The test server player list could not load ('+S.playersError+'). Showing the save in this browser only.';
  if(/session ended/i.test(S.playersError)){try{sessionStorage.removeItem(YD_TOKEN);}catch(x){}}}}

/* Issues found from real conditions in a player's data. since = when the issue started (wall clock ms). */
function ydIssues(p){const out=[];
 if(p.cash!=null&&p.cash<0)out.push({type:'Negative Balance',since:p.last,detail:'Balance '+ydMoney(p.cash)});
 p.buys.filter(b=>b.status==='negotiating').forEach(b=>{const ev=p.history.filter(e=>String(e.id)===String(b.id)&&e.at>0);const last=ev.length?Math.max(...ev.map(e=>e.at)):0;if(last&&Date.now()-last>3*YD_DAY)out.push({type:'Stuck Offer',since:last,detail:b.code+', no change for '+ydAge(last)});});
 if(p.overdue.length){const first=p.overdue.map(b=>Date.parse(b.date+'T00:00:00')).filter(Number.isFinite);out.push({type:'Overdue Bills',since:first.length?Math.min(...first):p.last,detail:p.overdue.length+(p.overdue.length===1?' bill':' bills')+' not marked paid'});}
 if(p.last>0&&Date.now()-p.last>14*YD_DAY)out.push({type:'Inactive 14+ Days',since:p.last+14*YD_DAY,detail:'Last active '+ydWhen(p.last)});
 return out;}
function ydLastAction(p){const acts=ydActions(p);return acts[0]||{text:'Opened the app',at:p.last};}
function ydActions(p){const a=[];p.history.forEach(e=>a.push({at:e.at,text:(e.code?e.code+': ':'')+(e.text||e.kind)}));p.notifs.forEach(n=>{if(n.msg)a.push({at:n.at,text:n.msg});});return a.filter(x=>x.at>0).sort((x,y)=>y.at-x.at);}

function ydSourceLabels(){document.getElementById('yd-source').textContent='Data: '+YD.source.name;document.getElementById('yd-foot').textContent=YD.source.note;}

/* ---------- views ---------- */
function ydRender(){const main=document.getElementById('yd-main');document.querySelectorAll('.side .nav').forEach(b=>b.classList.toggle('on',b.dataset.view===YD.view||(YD.view==='player'&&b.dataset.view==='players')));
 const fn={overview:ydOverview,flagged:ydFlagged,players:ydPlayers,player:ydPlayer,properties:ydProperties,market:ydMarket,settings:ydSettings,map:ydAmShow}[YD.view]||ydOverview;
 try{const n=YD.source.players().filter(p=>ydIssues(p).length).length;const badge=document.getElementById('yd-flag-n');badge.textContent=String(n);badge.hidden=!n;}catch(e){}
 main.classList.remove('yd-main-map');main.replaceChildren();if(YD.syncMsg)main.appendChild(ydEl('p',YD.syncBad?'yd-note':'yd-ok',YD.syncMsg)).id='yd-sync-msg';try{fn(main);}catch(e){console.error(e);main.appendChild(ydEl('p','yd-note','This section could not load: '+e.message));}}
function ydGo(view,id){YD.view=view;YD.setMsg='';if(!YD.syncBad)YD.syncMsg='';if(id!=null)YD.playerId=id;ydRender();window.scrollTo(0,0);}
document.querySelectorAll('.side .nav').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.view==='map'){YD_AM.wholeOnOpen=true;YD_AM.pendingFocus=null;YD_AM.focus=null;}ydGo(b.dataset.view);}));

function ydStatusBar(parts,total){const box=ydEl('div','statbar');const bar=ydEl('div','bar');parts.forEach(p=>{const s=ydEl('span');s.style.width=(total?p.n/total*100:0)+'%';s.style.background=p.c;bar.appendChild(s);});box.appendChild(bar);
 parts.forEach(p=>{const r=ydEl('div','row');const d=ydEl('span','dot');d.style.background=p.c;r.append(d,p.label,ydEl('b','',p.n.toLocaleString('en-AU')),ydEl('i','',total?Math.round(p.n/total*100)+'%':'0%'));box.appendChild(r);});return box;}
function ydOverview(main){const S=YD.source;const players=S.players();const mk=S.market();const rows=mk.rows;const admin=rows.filter(r=>!r.player);const loading=!S.propsReady&&!rows.length;
 const flagged=players.filter(p=>ydIssues(p).length);const areas=new Set(rows.map(r=>r.area));
 main.appendChild(ydHead('Overview',new Date().toLocaleDateString('en-AU',{weekday:'long',day:'numeric',month:'long',year:'numeric'})+' · '+S.name));
 main.appendChild(ydGrid('repeat(4,1fr)',ydStat('Players',players.length,S.serverPlayers?(players.length===1?'Player account on the test server':'Player accounts on the test server'):'With a save in this browser'),ydStat('Properties',loading?'Loading...':rows.length.toLocaleString('en-AU'),loading?'Loading map properties in the background':(mk.place?'Across '+areas.size+(areas.size===1?' Area':' Areas'):'Across all areas')),ydStat('Open Offers',mk.offers.length,'Waiting for the administrator'),ydStat('Flagged Players',flagged.length,flagged.length?'Need a look':'Nothing flagged',true)));
 const ps=ydCard('Properties By Status');const btn=ydLink('Open Editor');btn.addEventListener('click',()=>ydGo('properties'));ps.querySelector('.ch').appendChild(btn);const pb=ydBody(ps);
 if(loading){pb.appendChild(ydEl('p','sub','Loading properties in the background...'));}else{
  const big=ydEl('div');big.style.cssText='display:flex;align-items:baseline;gap:8px;margin-bottom:10px';const v=ydEl('span','',rows.length.toLocaleString('en-AU'));v.style.font='500 22px Inter';v.style.color='var(--navy)';big.append(v,ydEl('span','sub','Total Properties'));pb.appendChild(big);
  pb.appendChild(ydStatusBar([{label:'For Sale',n:admin.filter(r=>r.status==='sale').length,c:'#1e40af'},{label:'For Rent',n:admin.filter(r=>r.status==='rent').length,c:'#f47b20'},{label:'Off Market',n:admin.filter(r=>r.status==='off').length,c:'#cbd5e1'},{label:'Owned By Players',n:rows.length-admin.length,c:'#0b2545'}],rows.length));}
 const fi=ydCard('Flagged Issues');const all=ydLink('View All');all.addEventListener('click',()=>ydGo('flagged'));fi.querySelector('.ch').appendChild(all);const fb=ydBody(fi);
 const counts=YD_ISSUES.map(t=>({t,n:players.reduce((a,p)=>a+ydIssues(p).filter(i=>i.type===t).length,0)}));const mx=Math.max(1,...counts.map(c=>c.n));
 counts.forEach(c=>{const r=ydEl('div');r.style.cssText='display:grid;grid-template-columns:150px 1fr 30px;align-items:center;gap:12px;height:30px';const bar=ydEl('div','bar');bar.style.height='8px';const f=ydEl('span');f.style.cssText='display:block;height:100%;width:'+(c.n/mx*100)+'%;background:'+(c.t==='Negative Balance'?'var(--orange)':'var(--blue)');bar.appendChild(f);r.append(ydEl('span','',c.t),bar,ydEl('b','',String(c.n)));fb.appendChild(r);});
 fb.appendChild(ydEl('p','sub','Found from each player\'s own data.'));
 main.appendChild(ydGrid('1fr 1fr',ps,fi));
 const oc=ydCard('Open Offers');oc.appendChild(ydTable(['Property',['Offer','r'],['Asking','r'],'Player'],mk.offers.map(o=>({cells:[o.code,{text:S.money(o.amount),num:1},{text:S.money(o.ask),num:1},o.player]})),null,'No open offers'));
 const pc=ydCard('Players');const pall=ydLink('View All');pall.addEventListener('click',()=>ydGo('players'));pc.querySelector('.ch').appendChild(pall);pc.appendChild(ydTable(['Player','Week'],players.map(p=>({p,cells:[ydHandle(p.name||'No Name','Last active '+ydAge(p.last)+' ago'),ydPill(p.week==null?'No Save Yet':'Week '+p.week,'grey')]})),r=>ydGo('player',r.p.id),S.serverPlayers?'No player accounts on the test server':'No player save in this browser'));
 main.appendChild(ydGrid('1.6fr 1fr',oc,pc));}

function ydFlagged(main){const players=YD.source.players();const f=YD.flt;
 main.appendChild(ydHead('Flagged Players','Players with an issue in their data, newest issue first.'));
 const issues=[];players.forEach(p=>ydIssues(p).forEach(i=>issues.push({p,i})));
 const card=ydCard('Flagged Players',issues.length+(issues.length===1?' Issue':' Issues'));
 const bar=ydEl('div','yd-filters');bar.style.cssText='flex-direction:column;align-items:flex-start;gap:10px';
 const chips=(label,opts,val,on,id)=>{const row=ydEl('div');row.id=id;row.style.cssText='display:flex;gap:8px;align-items:center;flex-wrap:wrap';row.appendChild(ydEl('span','sub',label));opts.forEach(([v,t,n])=>{const c=ydEl('button','chip'+(v===val?' on':''),t);c.type='button';c.dataset.v=v;if(n!=null)c.appendChild(ydEl('i','',String(n)));c.addEventListener('click',()=>on(v));row.appendChild(c);});return row;};
 bar.append(chips('Issue Type',[['all','All',issues.length],...YD_ISSUES.map(t=>[t,t,issues.filter(x=>x.i.type===t).length])],f.issue,v=>{f.issue=v;ydRender();},'yd-flt-issue'),chips('Open For',YD_AGES.map(([v,t])=>[v,t,v==='any'?issues.length:issues.filter(x=>ydAgeBand(x.i.since)===v).length]),f.age,v=>{f.age=v;ydRender();},'yd-flt-age'));card.appendChild(bar);
 const rows=issues.filter(({i})=>(f.issue==='all'||i.type===f.issue)&&(f.age==='any'||ydAgeBand(i.since)===f.age)).sort((a,b)=>b.i.since-a.i.since).map(({p,i})=>{const la=ydLastAction(p);return {p,cells:[ydHandle(p.name||'No Name','Week '+p.week),ydPill(i.type,i.type==='Negative Balance'?'orange':'blue'),{text:la.text,sub:ydAge(la.at)+' ago'},{text:ydAge(i.since)},i.detail]};});
 card.appendChild(ydTable(['Player','Issue Type','Last Action','Open For','Detail'],rows,r=>ydGo('player',r.p.id),'No flagged players match these filters'));
 main.appendChild(card);
 const n=ydEl('p','sub','Issue types: '+YD_ISSUES.join(', ')+'. A Stuck Offer is an offer with no change for over 3 days.');n.style.marginTop='12px';main.appendChild(n);}

function ydPlayers(main){const players=YD.source.players();main.appendChild(ydHead('Players',YD.source.note));
 const c=ydCard('All Players',players.length+(players.length===1?' Player':' Players'));c.appendChild(ydTable(['Player',['Week','r'],['Balance','r'],'Issues','Last Action'],players.map(p=>{const la=ydLastAction(p);const is=ydIssues(p);return {p,cells:[ydHandle(p.name||'No Name',p.source),{text:p.week==null?'—':String(p.week),num:1},{text:p.cash==null?'—':ydMoney(p.cash),num:1},is.length?ydTags(is.map(i=>i.type)):ydPill('None','grey'),{text:la.text,sub:ydAge(la.at)+' ago'}]};}),r=>ydGo('player',r.p.id),YD.source.serverPlayers?'No player accounts on the test server':'No player save in this browser'));main.appendChild(c);}

function ydPlayer(main){const S=YD.source;const p=S.players().find(x=>x.id===YD.playerId);
 if(!p){main.appendChild(ydEl('p','yd-note','This player is no longer in the data.'));return;}
 const back=ydBtn('Back To Players','btn-2');back.addEventListener('click',()=>ydGo('players'));
 const is=ydIssues(p);const h=ydHead('Player View','What '+(p.name||'this player')+' sees in their app right now.',[back]);main.appendChild(h);
 const who=ydEl('div','card');who.style.cssText='display:flex;align-items:center;gap:16px;padding:16px 20px;margin-bottom:16px';const hd=ydHandle(p.name||'No Name',p.source+' · Last active '+ydWhen(p.last));hd.querySelector('.av').style.cssText='width:44px;height:44px;font-size:14px';who.appendChild(hd);if(p.server&&p.email&&p.email!==p.name)who.appendChild(ydEl('span','sub',p.email));if(is.length)who.appendChild(ydTags(is.map(i=>i.type)));main.appendChild(who);
 const owned=p.buys.filter(b=>b.status==='owned'||b.status==='contract');
 main.appendChild(ydGrid('repeat(4,1fr)',ydStat('Week',p.week==null?'—':p.week,p.week==null?'No save on the server yet':'Simulation week'),ydStat('Balance',p.cash==null?'—':ydMoney(p.cash),p.cash==null?'No save on the server yet':'Cash on hand',p.cash!=null&&p.cash<0),ydStat('Properties',owned.length,p.buys.filter(b=>b.status==='negotiating').length+' Offers Open'),ydStat('Last Active',ydAge(p.last),ydWhen(p.last))));
 const sc=ydCard('Saves');sc.appendChild(ydTable(['Save',['Week','r'],['Balance','r'],'Last Saved'],S.saves(p).map(s=>({cells:[s.label,{text:String(s.week),num:1},{text:ydMoney(s.cash),num:1},ydWhen(s.last)]})),null,'No saves'));
 const ac=ydCard('Recent Actions');ac.appendChild(ydTable(['Action','When'],ydActions(p).slice(0,12).map(a=>({cells:[a.text,ydWhen(a.at)]})),null,'No actions recorded yet'));
 main.appendChild(ydGrid('1fr 1fr',sc,ac));
 const label={owned:'Owned',contract:'Under Contract',negotiating:'Offer Open',ended:'Talks Ended',walked:'Walked Away',approved:'Approved',active:'Renting',pending:'Applied',declined:'Declined'};
 const prc=ydCard('Properties');prc.appendChild(ydTable(['Property','Area','Status',['Amount','r']],[...p.buys.map(b=>({cells:[b.code,b.area,ydPill(label[b.status]||b.status,b.status==='negotiating'?'orange':'blue'),{text:b.agreed?S.money(b.agreed):b.lastOffer?'Offer '+S.money(b.lastOffer):'',num:1}]})),...p.rentals.map(r=>({cells:[r.code,r.area,ydPill('Rental: '+(label[r.status]||r.status),'grey'),{text:r.rent?S.money(r.rent)+' A Week':'',num:1}]}))],null,'No properties yet'));
 const pc=ydCard('Profile');const dl=ydEl('dl','yd-dl');[['Living',p.housing==='rent'?'Renting':p.housing==='own'?'Owns Their Home':p.housing||'Not Set'],['Lease',p.lease?(S.money(p.lease.rent)+' A Week, Weeks '+p.lease.start+' To '+p.lease.end+(p.lease.m2m?', Month To Month':'')):'None'],['Income',p.income?S.money(p.income.amt)+' '+(p.income.freq==='annual'?'A Year':p.income.freq):'Not Set'],['Vehicles',String(p.vehicles)],['Overdue Bills',p.overdue.length?p.overdue.map(b=>b.name).join(', '):'None']].forEach(([k,v])=>{dl.append(ydEl('dt','',k),ydEl('dd','',v));});ydBody(pc).appendChild(dl);
 main.appendChild(ydGrid('1.4fr 1fr',prc,pc));
 if(is.length){const ic=ydCard('Issues');ic.appendChild(ydTable(['Issue','Detail','Open For'],is.map(i=>({cells:[ydPill(i.type,'orange'),i.detail,ydAge(i.since)]}))));main.appendChild(ic);}}

/* ---------- property fixes: saved on the server for every player ---------- */
async function ydFixesFresh(){const r=await fetch(YD_SB_URL+'/rest/v1/property_fixes?id=eq.1&select=data',{headers:{apikey:YD_SB_KEY,Authorization:'Bearer '+YD_SB_KEY}});if(!r.ok)throw new Error('Could not read the saved fixes ('+r.status+')');const j=await r.json();const d=(j[0]&&j[0].data)||{};return {v:1,b:d.b||{},beds:d.beds||{}};}
async function ydWriteFixes(next){try{const d=await ydRpc('admin_save_fixes',{p_token:ydToken(),p_data:next});YD.source.win().ypCloudSetFixesCache(d||next);}catch(e){if(/session ended/i.test(e.message)){try{sessionStorage.removeItem(YD_TOKEN);}catch(x){}}throw e;}}
/* Writes one change on top of the fixes already on the server. Returns '' when saved, otherwise the reason it was not. */
async function ydSaveFixes(key,fix,beds){return ydSaveFixList([[key,fix]],beds);}
/* The same save for many properties at once: items are [key, fix] pairs (fix null removes it). One call to the server, however many properties. */
async function ydSaveFixList(items,beds){try{const U=YD.source.win().ypUnits;let next=U.nextFixes(await ydFixesFresh(),null,null,beds);items.forEach(([key,fix])=>{next=U.nextFixes(next,key,fix);});await ydWriteFixes(next);return '';}catch(e){return e.message||'Try again';}}
/* Fixes an older admin kept in this browser: sent to the server once (this device wins for the same property), then removed from the device. */
async function ydUploadLocalFixes(){const U=YD.source.win().ypUnits;const l=U.localFixes();const n=Object.keys(l.b).length+Object.keys(l.beds).length;if(!n)return false;
 try{const s=await ydFixesFresh();await ydWriteFixes({v:1,b:Object.assign({},s.b,l.b),beds:Object.assign({},s.beds,l.beds)});U.clearLocalFixes();YD.syncMsg='Uploaded '+n+(n===1?' Fix':' Fixes')+' From This Device';YD.syncBad=false;return true;}
 catch(e){YD.syncMsg='Could Not Upload The Fixes From This Device: '+(e.message||'Try again')+'. They are still on this device.';YD.syncBad=true;return false;}}

/* ---------- admin market: Market Status, prices, board and Living Status, saved on the server for every player ---------- */
const YD_MKT_KEYS=['st','price','rent','board','living'];
function ydMktNorm(d){const o={v:1};YD_MKT_KEYS.forEach(k=>{o[k]=d&&d[k]&&typeof d[k]==='object'&&!Array.isArray(d[k])?Object.assign({},d[k]):{};});return o;}
async function ydMarketFresh(){const r=await fetch(YD_SB_URL+'/rest/v1/admin_market?id=eq.1&select=data',{headers:{apikey:YD_SB_KEY,Authorization:'Bearer '+YD_SB_KEY},cache:'no-store'});if(!r.ok)throw new Error('Could not read the saved market ('+r.status+')');const j=await r.json();const d=ydMktNorm((j[0]&&j[0].data)||{});try{YD.source.win().ypMktSetCloudCache(d);}catch(e){}return d;}
async function ydWriteMarket(next){try{const d=await ydRpc('admin_save_market',{p_token:ydToken(),p_data:ydMktNorm(next)});YD.source.win().ypMktSetCloudCache(d||next);}catch(e){if(/session ended/i.test(e.message)){try{sessionStorage.removeItem(YD_TOKEN);}catch(x){}}throw e;}}
/* change(serverMarket) edits the fresh server copy in place. Returns '' when saved, otherwise the reason it was not. */
async function ydSaveMarket(change){try{const next=await ydMarketFresh();change(next);await ydWriteMarket(next);return '';}catch(e){return e.message||'Try again';}}
let ydMktArrivedT=0;
window.ydMarketCloudArrived=function(){clearTimeout(ydMktArrivedT);ydMktArrivedT=setTimeout(()=>{const a=document.activeElement;if(YD.source&&YD.source.live&&['properties','market','overview','map'].includes(YD.view)&&!(a&&/INPUT|SELECT/.test(a.tagName)))ydRender();},300);};

/* ---------- properties: fix type and details ---------- */
function ydBuildings(){const w=YD.source.win();const place=w.ypMktCentre();const all=typeof w.ypAdminAllFeatures==='function'?w.ypAdminAllFeatures():null;if(!place&&!all)return [];const U=w.ypUnits;const out=[];const seen=new Set();
 for(const f of all||(w.__ygParts&&w.__ygParts.adopted.features)||[]){const p=f.properties||{};const gid=String(p.gameId||'');if(!gid||!w.ypCardEligible(p))continue;
  const key=p.ubKey||gid.slice(4,16);if(seen.has(key))continue;const rec=U.data.blocks.get(key);if(!rec&&String(p.tone||'')!=='home')continue;
  if(!all){const ring=w.ypOuterRings(f.geometry)[0];const pt=ring&&w.ypFootprintPoint(ring);if(!place||!pt||w.ypDistanceM(+place.lon,+place.lat,pt.lon,pt.lat)>2000)continue;}seen.add(key);
  const r=Array.isArray(rec)?null:rec;out.push({gid,key,feature:f,split:key.includes('#'),rec:r,type:U.typeOf(r,gid),code:w.ypPublicCode(gid),area:w.ypOfficialSuburb(gid)||''});}
 return out.sort((a,b)=>a.area.localeCompare(b.area)||String(a.code).localeCompare(String(b.code)));}
function ydMapHref(b){let h='./?adminmap='+encodeURIComponent(b.code||b.gid)+'&gid='+encodeURIComponent(b.gid);try{const w=YD.source.win();const ring=b.feature&&w.ypOuterRings(b.feature.geometry)[0];const pt=ring&&w.ypFootprintPoint(ring);if(pt&&Number.isFinite(+pt.lon)&&Number.isFinite(+pt.lat))h+='&lon='+(+pt.lon).toFixed(6)+'&lat='+(+pt.lat).toFixed(6);}catch(e){}return h;}
function ydPic(b){try{const w=YD.source.win();const p=w.ypUnits.pic(b.feature||b.gid);if(p&&p.src)return p.src;return typeof w.ypFeedHouseSrc==='function'?w.ypFeedHouseSrc({id:b.gid,footprintId:b.gid,feature:b.feature,geometry:b.feature&&b.feature.geometry})||'':'';}catch(e){return '';}}
function ydImg(src){if(!src)return ydEl('span','ph');const i=ydEl('img');i.alt='';i.loading='lazy';i.decoding='async';i.src=src;i.addEventListener('error',()=>i.replaceWith(ydEl('span','ph')),{once:true});return i;}
/* ---------- properties: WordPress-style list with inline Quick Edit (Plot Design properties-v1) ---------- */
const YDP_PAGE=50;
const YDP_TYPES=['House','Townhouse','Unit','Villa','Apartment','Commercial'];
const YDP_LIVING=['Owner-Occupier','Rented','Has Boarders','Vacant'];
const YDP_MKT=[['sale','For Sale'],['rent','For Rent'],['share','Room Share'],['off','Off Market']];
const YDP_SINGLE=['House','Townhouse','Villa','Commercial'];
const YDP_TONE={'Owner-Occupier':'p-navy','Rented':'p-blue','Has Boarders':'p-amber','Vacant':'p-grey'};
function ydpMkt(w){const m=w.ypMkt();if(!m.board||typeof m.board!=='object')m.board={};if(!m.living||typeof m.living!=='object')m.living={};return m;}
function ydpLiving(w,b){const v=ydpMkt(w).living[b.gid];return YDP_LIVING.includes(v)?v:'Vacant';}
function ydpStatus(w,b){return w.ypMktStatus(b.gid)||w.ypMktDefaultFor(b.gid)||'off';}
function ydpBoard(w,b){const v=+ydpMkt(w).board[b.gid]||0;if(v>0)return v;try{const L=typeof w.ypBoardListing==='function'?w.ypBoardListing(b.gid):null;return L&&+L.boardWk>0?+L.boardWk:0;}catch(e){return 0;}}
function ydpBeds(w,b){try{return w.ypHomeBeds(b.gid)|0;}catch(e){return 0;}}
function ydpSpecs(w,b){const beds=ydpBeds(w,b),lv=b.rec?b.rec.lv||1:1,n=b.rec?b.rec.n||1:1;let s=(beds?beds+' Bed · ':'')+lv+' Lvl';if(b.type!=='House'&&(b.rec||n>1))s+=' · '+n+(n===1?' Unit':' Units');return s;}
/* Valuation / Price: the asking price, with the weekly rent or board under it when the property is rented, shared or has boarders. */
function ydpValue(w,b){const st=ydpStatus(w,b),lv=ydpLiving(w,b);let price=0,rent=0;try{price=Math.round(w.ypHomeSalePrice(b.gid)||0);}catch(e){}
 let sub='';
 if(lv==='Has Boarders'||st==='share'){const bd=ydpBoard(w,b);if(bd>0)sub=ydMoney(bd)+'/wk Board';}
 if(!sub&&(st==='rent'||lv==='Rented')){try{rent=Math.round(w.ypHomeWeeklyRent(b.gid)||0);}catch(e){}if(rent>0)sub=ydMoney(rent)+'/wk';}
 return {price,sub};}
function ydpSelect(id,opts,val,cls){const s=ydEl('select','inp'+(cls?' '+cls:''));if(id)s.id=id;opts.forEach(([v,t])=>{const o=ydEl('option','',t);o.value=v;s.appendChild(o);});s.value=val;return s;}
function ydpCheck(label,checked,on){const c=ydEl('input','ypp-cb');c.type='checkbox';c.checked=!!checked;c.setAttribute('aria-label',label);c.addEventListener('change',()=>on(c.checked));return c;}
function ydpMoneyIn(id,val){const wrap=ydEl('div','inp ypp-money');wrap.appendChild(ydEl('i','','$'));const i=ydEl('input');i.type='text';i.inputMode='numeric';i.id=id;i.value=val>0?Math.round(val).toLocaleString('en-AU'):'';wrap.appendChild(i);return {wrap,input:i};}
function ydpNum(v){const s=String(v==null?'':v).replace(/[^0-9.]/g,'');return s===''?0:Math.round(+s||0);}
function ydpPager(st,pages,go){const p=ydEl('span','ypp-pg');const mk=(t,to,dis,lab)=>{const b=ydEl('button','',t);b.type='button';b.disabled=dis;b.setAttribute('aria-label',lab);b.addEventListener('click',()=>go(to));return b;};
 p.append(mk('‹',st.page-1,st.page<=1,'Previous Page'),ydEl('i','',st.page.toLocaleString('en-AU')+' of '+pages.toLocaleString('en-AU')),mk('›',st.page+1,st.page>=pages,'Next Page'));return p;}

function ydProperties(main){
 const S=YD.source;const w=S.win();const st=YD.prop;const U=w.ypUnits;
 st.type=st.type||'all';st.loc=st.loc||'';st.living=st.living||'';st.page=st.page||1;st.pend=st.pend||{type:st.type,loc:st.loc,living:st.living};st.bulk=st.bulk||'';st.sel=st.sel||new Set();
 const dl=ydBtn('Download Backup','btn-2','yd-fix-download');
 dl.addEventListener('click',()=>{const blob=new Blob([JSON.stringify(Object.assign({v:1},U.fixes()),null,1)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='property-fixes.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);});
 main.appendChild(ydHead('Properties','Filter, review and edit property types, details, living status and pricing for every player.',[dl]));
 const list=ydBuildings();
 /* type strip */
 const views=ydEl('div','ypp-views');views.id='ypp-views';
 [['all','All'],...YDP_TYPES.map(t=>[t,t])].forEach(([v,t],i)=>{if(i)views.appendChild(document.createTextNode(' | '));
  const n=v==='all'?list.length:list.filter(b=>b.type===v).length;const a=ydEl('button',st.type===v?'cur':'');a.type='button';a.dataset.type=v;a.append(t+' (',ydEl('b','',n.toLocaleString('en-AU')),')');
  a.addEventListener('click',()=>{st.type=v;st.pend.type=v;st.page=1;ydRender();});views.appendChild(a);});
 main.appendChild(views);
 const card=ydEl('section','card ypp-card');main.appendChild(card);
 /* filter bar */
 const bar=ydEl('div','ypp-bar');
 const bulkSel=ydpSelect('ypp-bulk',[['','Bulk Actions'],['sale','For Sale'],['rent','For Rent'],['share','Room Share'],['off','Off Market'],...YDP_LIVING.map(l=>['living:'+l,'Living Status: '+l]),['details','Change Type / Details'],['unfix','Remove Fixes']],st.bulk,'ypp-bulk');
 bulkSel.setAttribute('aria-label','Bulk Actions');
 const apply=ydBtn('Apply','btn-2','ypp-apply');
 const gap=ydEl('span','ypp-gap');
 const fType=ydpSelect('ypp-f-type',[['all','All Types'],...YDP_TYPES.map(t=>[t,t])],st.pend.type);
 const areas=[...new Set(list.map(b=>b.area).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 const fLoc=ydpSelect('ypp-f-loc',[['','All Locations'],...areas.map(a=>[a,a])],st.pend.loc);
 const fLiv=ydpSelect('ypp-f-living',[['','All Living Statuses'],...YDP_LIVING.map(l=>[l,l])],st.pend.living);
 fType.setAttribute('aria-label','Property Type');fLoc.setAttribute('aria-label','Location');fLiv.setAttribute('aria-label','Living Status');
 const filt=ydBtn('Filter','btn-2','ypp-filter');
 const sw=ydEl('label','ypp-search');sw.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';
 const q=ydEl('input');q.type='search';q.id='yd-prop-search';q.placeholder='Search Property ID, Area Or Type';q.value=st.q;q.setAttribute('aria-label','Search Property ID, Area Or Type');sw.appendChild(q);
 const right=ydEl('div','right');
 const sr=ydEl('div','ypp-sr');sr.append(sw,right);bar.append(bulkSel,apply,gap,fType,fLoc,fLiv,filt,sr);card.appendChild(bar);
 fType.addEventListener('change',()=>{st.pend.type=fType.value;});fLoc.addEventListener('change',()=>{st.pend.loc=fLoc.value;});fLiv.addEventListener('change',()=>{st.pend.living=fLiv.value;});
 bulkSel.addEventListener('change',()=>{st.bulk=bulkSel.value;});
 const bulkBox=ydEl('div','ypp-bulkbox');bulkBox.id='ypp-bulkbox';card.appendChild(bulkBox);
 const msgLine=ydEl('p','ypp-msg');msgLine.id='ypp-bulk-msg';card.appendChild(msgLine);
 const tblWrap=ydEl('div','ypp-tbl');card.appendChild(tblWrap);
 const foot=ydEl('div','ypp-tfoot');card.appendChild(foot);

 const match=()=>{const qq=st.q.trim().toLowerCase();return list.filter(b=>(st.type==='all'||b.type===st.type)&&(!st.loc||b.area===st.loc)&&(!st.living||ydpLiving(w,b)===st.living)&&(!qq||[b.code,b.area,b.type].some(v=>String(v).toLowerCase().includes(qq))));};
 const chosen=()=>list.filter(b=>st.sel.has(b.key));
 const say=(text,bad)=>{st.bulkMsg=text;st.bulkBad=!!bad;msgLine.className=bad?'ypp-msg bad':'ypp-msg';msgLine.textContent=text;msgLine.hidden=!text;};
 const props=k=>k.toLocaleString('en-AU')+(k===1?' Property':' Properties');

 const draw=()=>{
  const rows=match();const pages=Math.max(1,Math.ceil(rows.length/YDP_PAGE));if(st.page>pages)st.page=pages;if(st.page<1)st.page=1;
  const pageRows=rows.slice((st.page-1)*YDP_PAGE,st.page*YDP_PAGE);
  const go=to=>{st.page=to;draw();const c=card.getBoundingClientRect();if(c.top<0)card.scrollIntoView({block:'start'});};
  right.replaceChildren(ydpPager(st,pages,go));
  const t=ydEl('table','ypp-table');const hr=ydEl('tr');
  const allCb=ydpCheck('Select All On This Page',pageRows.length&&pageRows.every(b=>st.sel.has(b.key)),on=>{pageRows.forEach(b=>{if(on)st.sel.add(b.key);else st.sel.delete(b.key);});draw();});
  allCb.id='ypp-all';
  [[allCb,''],'Property','Type','Location','Specs','Living Status',['Valuation / Price','r'],['Action','act']].forEach(c=>{const th=ydEl('th',Array.isArray(c)&&typeof c[0]==='string'?c[1]:'');if(Array.isArray(c)){if(c[0] instanceof Node)th.appendChild(c[0]);else th.textContent=c[0];}else th.textContent=c;hr.appendChild(th);});
  t.appendChild(ydEl('thead')).appendChild(hr);const tb=t.appendChild(ydEl('tbody'));
  if(!pageRows.length){const r=ydEl('tr');const td=ydEl('td','yd-empty',!S.propsReady&&!list.length?'Loading properties in the background...':list.length?'No property matches':'No properties loaded.');td.colSpan=8;r.appendChild(td);tb.appendChild(r);}
  pageRows.forEach(b=>{
   const open=st.key===b.key;const r=ydEl('tr','ypp-row'+(open?' open':''));r.dataset.key=b.key;
   const c0=ydEl('td');c0.appendChild(ydpCheck('Select Property ID '+b.code,st.sel.has(b.key),on=>{if(on)st.sel.add(b.key);else st.sel.delete(b.key);draw();}));r.appendChild(c0);
   const c1=ydEl('td');const prop=ydEl('div','ypp-prop');prop.appendChild(ydImg(ydPic(b)));const pt=ydEl('div');const codeBtn=ydEl('button','lnk ypp-code',b.code);codeBtn.type='button';codeBtn.title='View This Property On The Map';codeBtn.addEventListener('click',()=>ydAmOpenProperty(b));pt.appendChild(codeBtn);
   const qa=ydEl('span','ypp-qa');const e1=ydEl('button','lnk',open?'Close':'Edit');e1.type='button';e1.addEventListener('click',()=>toggle(b));
   const map=ydEl('button','lnk ypp-map-btn','View On Map');map.type='button';map.title='View This Property On The Map';map.addEventListener('click',()=>ydAmOpenProperty(b));
   qa.append(e1,document.createTextNode(' | '),map);pt.appendChild(qa);prop.appendChild(pt);c1.appendChild(prop);r.appendChild(c1);
   r.append(ydEl('td','',b.type),ydEl('td','',b.area),ydEl('td','',ydpSpecs(w,b)));
   const lv=ydpLiving(w,b);const c5=ydEl('td');c5.appendChild(ydEl('span','pill '+(YDP_TONE[lv]||'p-grey'),lv));r.appendChild(c5);
   const v=ydpValue(w,b);const c6=ydEl('td','r');c6.appendChild(ydEl('span','ypp-val',v.price>0?ydMoney(v.price):'—'));if(v.sub)c6.appendChild(ydEl('span','s2',v.sub));r.appendChild(c6);
   const c7=ydEl('td','act');const eb=ydBtn(open?'Close':'Edit','btn-2 ypp-e');eb.type='button';eb.dataset.act=open?'close':'edit';eb.addEventListener('click',()=>toggle(b));c7.appendChild(eb);r.appendChild(c7);
   tb.appendChild(r);
   if(open){const d=ydEl('tr','ypp-drawer');const td=ydEl('td');td.colSpan=8;td.appendChild(ydpQuickEdit(b,list));d.appendChild(td);tb.appendChild(d);}
  });
  tblWrap.replaceChildren(t);
  const k=chosen().length;foot.replaceChildren(ydEl('span','',k.toLocaleString('en-AU')+' Selected'));
  const fr=ydEl('span','ypp-footr');fr.append(ydEl('span','',rows.length.toLocaleString('en-AU')+(rows.length===1?' item':' items')),ydpPager(st,pages,go));foot.appendChild(fr);
 };
 const toggle=b=>{st.key=st.key===b.key?'':b.key;st.msg='';st.bad=false;draw();};
 filt.addEventListener('click',()=>{st.type=st.pend.type;st.loc=st.pend.loc;st.living=st.pend.living;st.page=1;ydRender();});
 q.addEventListener('input',()=>{st.q=q.value;st.page=1;draw();});
 apply.addEventListener('click',()=>ydpBulkApply(st,chosen,say,bulkBox,list,draw));
 say(st.bulkMsg,st.bulkBad);
 if(st.bulkPanel)ydpBulkDetails(bulkBox,st,chosen,say);
 else bulkBox.hidden=true;
 draw();
}
/* Bulk Actions: market status and living status save in this browser's market (G.mkt); type / details and fixes save on the server. */
async function ydpBulkApply(st,chosen,say,bulkBox,list,draw){
 const act=st.bulk;const sel=chosen();
 if(!act)return say('Choose A Bulk Action First',true);
 if(!sel.length)return say('Tick One Or More Properties First',true);
 const w=YD.source.win();
 if(act==='details'){st.bulkPanel=true;ydpBulkDetails(bulkBox,st,chosen,say);return;}
 if(['sale','rent','share','off'].includes(act)){say('Saving...');const ids=sel.map(b=>b.gid);const err=await ydSaveMarket(n=>{ids.forEach(id=>{n.st[id]=act;});});if(err)return say('Not Saved: '+err,true);const m=ydpMkt(w);ids.forEach(id=>{if(m.draft&&m.draft.st)delete m.draft.st[id];});st.bulkMsg='Set '+props2(sel.length)+' To '+Object.fromEntries(YDP_MKT)[act]+' For All Players';st.bulkBad=false;st.sel.clear();ydRender();return;}
 if(act.startsWith('living:')){const l=act.slice(7);say('Saving...');const ids=sel.map(b=>b.gid);const err=await ydSaveMarket(n=>{ids.forEach(id=>{n.living[id]=l;});});if(err)return say('Not Saved: '+err,true);st.bulkMsg='Set '+props2(sel.length)+' To '+l+' For All Players';st.bulkBad=false;st.sel.clear();ydRender();return;}
 if(act==='unfix'){const U=w.ypUnits;const items=sel.filter(b=>!b.split&&U.fixes().b[b.key]).map(b=>[b.key,null]);if(!items.length)return say('None Of The Selected Properties Have A Fix',true);
  say('Saving...');const err=await ydSaveFixList(items);if(err)return say('Not Saved: '+err,true);st.sel.clear();st.bulkMsg='Removed Fixes From '+props2(items.length)+' For All Players';st.bulkBad=false;ydReloadApp();}
}
function props2(k){return k.toLocaleString('en-AU')+(k===1?' Property':' Properties');}
function ydpBulkDetails(box,st,chosen,say){
 const w=YD.source.win();const U=w.ypUnits;box.hidden=false;box.replaceChildren();
 const k=chosen().length;box.appendChild(ydEl('b','ypp-bulk-n',props2(k)+' Selected'));
 box.appendChild(ydEl('p','sub','Change the type, units or levels of every selected property in one save, for all players. Leave a field on Keep to leave it as it is.'));
 const g=ydEl('div','ypp-grid ypp-grid3');
 const type=ydpSelect('yd-bulk-type',[['','Keep Current Type'],...U.types.map(t=>[t,t])],'');
 const n=ydInput('yd-bulk-units','number','');n.min='1';n.placeholder='Keep';
 const lv=ydInput('yd-bulk-levels','number','');lv.min='1';lv.placeholder='Keep';
 g.append(ydField('Property Type',type),ydField('Total Units',n),ydField('Levels',lv));box.appendChild(g);
 const f=ydEl('div','ypp-qfoot');const go=ydBtn('Apply To Selected','btn-p','yd-bulk-apply');const cancel=ydBtn('Cancel','btn-2');
 f.append(go,cancel,ydEl('span','sp'));box.appendChild(f);
 cancel.addEventListener('click',()=>{st.bulkPanel=false;box.hidden=true;box.replaceChildren();});
 go.addEventListener('click',async()=>{
  const sel=chosen().filter(b=>!b.split);const t=type.value,nn=+n.value|0,ll=+lv.value|0;
  if(!sel.length)return say('Tick One Or More Properties First',true);
  if(!t&&!nn&&!ll)return say('Choose A Type, Units Or Levels First',true);
  const items=sel.map(b=>{const rec=b.rec;const fix={type:t||b.type,n:nn||(rec?rec.n:1),lv:ll||(rec?rec.lv:1)};
   const same=fix.type===U.typeOf(rec)&&(fix.type==='House'||(rec&&fix.n===rec.n&&fix.lv===rec.lv));return [b.key,same&&!U.fixes().b[b.key]?null:fix];});
  const c=items.filter(i=>i[1]).length;if(!c)return say('Nothing To Change: They Already Match',true);
  go.disabled=true;say('Saving...');const err=await ydSaveFixList(items);if(err){go.disabled=false;return say('Not Saved: '+err,true);}
  st.sel.clear();st.bulkPanel=false;st.bulkMsg='Saved '+props2(c)+' For All Players';st.bulkBad=false;ydReloadApp();});
}
/* Inline Quick Edit under the active row. */
function ydpQuickEdit(b,list){
 const S=YD.source;const w=S.win();const U=w.ypUnits;const st=YD.prop;const rec=b.rec;const m=ydpMkt(w);
 const qe=ydEl('div','ypp-qe');qe.id='ypp-qe';
 qe.appendChild(ydEl('h3','','Quick Edit · '+(b.code||'')+' · '+(b.area||'')));
 if(b.split){qe.appendChild(ydEl('p','yd-note','This building is split into blocks in the data, so its type cannot be changed here yet.'));}
 const g=ydEl('div','ypp-grid');
 const idIn=ydInput('yd-fix-id','text',b.code);idIn.readOnly=true;idIn.classList.add('dis');
 const type=ydpSelect('yd-fix-type',U.types.map(t=>[t,t]),b.type);type.disabled=b.split;
 const beds=ydInput('yd-fix-beds','number',ydpBeds(w,b));beds.min='1';
 const lv=ydInput('yd-fix-levels','number',rec?rec.lv:1);lv.min='1';lv.disabled=b.split;
 const n=ydInput('yd-fix-units','number',rec?rec.n:1);n.min='1';n.disabled=b.split;
 const liv=ydpSelect('yd-fix-living',YDP_LIVING.map(l=>[l,l]),ydpLiving(w,b));
 const cur=ydpStatus(w,b);const seg=ydEl('div','ypp-seg');seg.id='yd-fix-status';seg.setAttribute('role','group');seg.setAttribute('aria-label','Market Status');seg.dataset.v=cur;
 YDP_MKT.forEach(([v,t])=>{const s=ydEl('button','',t);s.type='button';s.dataset.v=v;s.setAttribute('aria-pressed',String(v===cur));s.addEventListener('click',()=>{seg.dataset.v=v;seg.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===s)));});seg.appendChild(s);});
 let ask=0,rent=0;try{ask=Math.round(w.ypHomeSalePrice(b.gid)||0);}catch(e){}try{rent=Math.round(w.ypHomeWeeklyRent(b.gid)||0);}catch(e){}
 const price=ydpMoneyIn('yd-fix-price',ask),wk=ydpMoneyIn('yd-fix-rent',rent),bd=ydpMoneyIn('yd-fix-board',+m.board[b.gid]||ydpBoard(w,b));
 const bdF=ydField('Weekly Board',bd.wrap);const hint=ydEl('div','ypp-hint');
 try{const L=typeof w.ypBoardListing==='function'?w.ypBoardListing(b.gid):null;if(L&&+L.rooms>0)hint.textContent='Rooms Free: '+(L.advertFree!=null?L.advertFree|0:+L.rooms)+' of '+(+L.rooms);}catch(e){}
 if(hint.textContent)bdF.appendChild(hint);
 const segF=ydField('Market Status',seg);
 g.append(ydField('Property ID',idIn),ydField('Property Type',type),ydField('Bedrooms',beds),ydField('Levels',lv),ydField('Total Units',n));
 const g2=ydEl('div','ypp-grid ypp-grid-b');g2.append(ydField('Living Status',liv),segF,ydField('Asking Price',price.wrap),ydField('Weekly Rent',wk.wrap),bdF);
 qe.append(g,g2);
 /* units inside a unit block: bedrooms and status for each unit, as before */
 let unitRows=[];
 if(rec&&rec.t==='U'&&typeof w.ypuUnitsOf==='function'){
  let units=[];try{units=w.ypuUnitsOf(rec,b.gid)||[];}catch(e){}
  if(units.length){const d=ydEl('details','ypp-units');d.appendChild(ydEl('summary','',units.length+' Units In This Building'));
   const t=ydEl('table','yd-units');const hr=ydEl('tr');['Unit','Level','Bedrooms','Status',['Price','r']].forEach(c=>{const th=ydEl('th',Array.isArray(c)?c[1]:'');th.textContent=Array.isArray(c)?c[0]:c;hr.appendChild(th);});t.appendChild(ydEl('thead')).appendChild(hr);const tb=t.appendChild(ydEl('tbody'));
   units.forEach(u=>{const r=ydEl('tr');const bi=ydInput('','number',u.beds);bi.min='1';
    const ss=ydpSelect('',YDP_MKT,w.ypMktStatus(u.id)||w.ypMktDefaultFor(u.id));
    const sv=ss.value;const pr=sv==='off'?'':sv==='sale'?S.money(w.ypHomeSalePrice(u.id)):S.money(w.ypHomeWeeklyRent(u.id))+' A Week';
    [u.label,u.level,bi,ss,{text:pr}].forEach((c,i)=>{const td=ydEl('td',i===4?'r':'');if(c instanceof Node)td.appendChild(c);else td.textContent=c&&typeof c==='object'?c.text:String(c);r.appendChild(td);});
    tb.appendChild(r);unitRows.push({u,bi,ss,beds0:u.beds|0,st0:sv});});
   d.appendChild(t);qe.appendChild(d);}
 }
 const foot=ydEl('div','ypp-qfoot');
 const save=ydBtn('Save Changes','btn-p','yd-fix-save');const cancel=ydBtn('Cancel','btn-2','yd-fix-cancel');
 const msg=ydEl('span',st.bad?'ypp-msg bad':'ypp-msg',st.msg||'Changes update map and cards for every player.');msg.id='yd-fix-msg';
 const reset=ydBtn('Remove Fix','btn-d','yd-fix-reset');reset.disabled=b.split;
 foot.append(save,cancel,msg,ydEl('span','sp'),reset);qe.appendChild(foot);
 const fail=err=>{st.msg='Not Saved: '+err;st.bad=true;msg.className='ypp-msg bad';msg.textContent=st.msg;save.disabled=false;reset.disabled=false;};
 cancel.addEventListener('click',()=>{st.key='';st.msg='';st.bad=false;ydRender();});
 save.addEventListener('click',async()=>{
  const t=type.value;const fix={type:t,n:Math.max(1,+n.value|0),lv:Math.max(1,+lv.value|0)};
  const bd0=ydpBeds(w,b);const nb=+beds.value|0;
  if(nb<1)return fail('Bedrooms must be 1 or more');
  const bedMap={};if(nb!==bd0)bedMap[b.gid]=nb;
  unitRows.forEach(x=>{const v=+x.bi.value|0;if(v>0&&v!==x.beds0)bedMap[x.u.id]=v;});
  const changedType=!b.split&&(t!==b.type||(rec&&t!=='House'&&(fix.n!==rec.n||fix.lv!==rec.lv)));
  const needFix=changedType||Object.keys(bedMap).length>0;
  msg.className='ypp-msg';msg.textContent='Saving...';save.disabled=true;reset.disabled=true;
  if(needFix){const same=t===U.typeOf(rec)&&(t==='House'||(rec&&fix.n===rec.n&&fix.lv===rec.lv));
   const err=await ydSaveFixes(b.key,b.split?U.fixes().b[b.key]||null:(changedType?(same&&!U.fixes().b[b.key]?null:fix):U.fixes().b[b.key]||null),bedMap);if(err)return fail(err);}
  /* market: status, asking price, weekly rent, weekly board, living status (saved on the server for every player) */
  const mm=ydpMkt(w);const s=seg.dataset.v;const board0=+mm.board[b.gid]||0;const living0=ydpLiving(w,b);
  if(s!==cur){mm.st[b.gid]=s;if(mm.draft&&mm.draft.st)delete mm.draft.st[b.gid];}
  const pv=ydpNum(price.input.value);if(pv>0&&pv!==ask){mm.price[b.gid]=pv;if(mm.draft&&mm.draft.price)delete mm.draft.price[b.gid];}
  const rv=ydpNum(wk.input.value);if(rv>0&&rv!==rent){mm.rent[b.gid]=rv;if(mm.draft&&mm.draft.rent)delete mm.draft.rent[b.gid];}
  const bv=ydpNum(bd.input.value);
  const ch={st:{},price:{},rent:{},board:{},living:{}};
  if(s!==cur)ch.st[b.gid]=s;
  if(pv>0&&pv!==ask)ch.price[b.gid]=pv;
  if(rv>0&&rv!==rent)ch.rent[b.gid]=rv;
  if(bv!==board0&&bv>0)ch.board[b.gid]=bv;else if(bv===0&&bd.input.value.trim()!==''&&board0>0)ch.board[b.gid]=0;
  if(liv.value!==living0)ch.living[b.gid]=liv.value;
  unitRows.forEach(x=>{if(x.ss.value!==x.st0)ch.st[x.u.id]=x.ss.value;});
  if(YD_MKT_KEYS.some(k=>Object.keys(ch[k]).length)){
   const err=await ydSaveMarket(n=>{Object.keys(ch.st).forEach(id=>{n.st[id]=ch.st[id];});['price','rent'].forEach(k=>Object.keys(ch[k]).forEach(id=>{n[k][id]=ch[k][id];}));Object.keys(ch.board).forEach(id=>{if(ch.board[id]>0)n.board[id]=ch.board[id];else delete n.board[id];});Object.keys(ch.living).forEach(id=>{n.living[id]=ch.living[id];});});
   if(err)return fail(err);
   Object.keys(ch.st).forEach(id=>{if(mm.draft&&mm.draft.st)delete mm.draft.st[id];});['price','rent'].forEach(k=>Object.keys(ch[k]).forEach(id=>{if(mm.draft&&mm.draft[k])delete mm.draft[k][id];}));
  }
  st.msg='Saved For All Players';st.bad=false;
  if(needFix)ydReloadApp();else ydRender();
 });
 reset.addEventListener('click',async()=>{
  msg.className='ypp-msg';msg.textContent='Removing...';save.disabled=true;reset.disabled=true;
  const err=await ydSaveFixes(b.key,null,{[b.gid]:0});if(err)return fail(err);
  st.msg='Fix Removed';st.bad=false;ydReloadApp();});
 return qe;
}
async function ydReloadApp(){const main=document.getElementById('yd-main');main.setAttribute('aria-busy','true');await YD.source.reload();main.removeAttribute('aria-busy');ydRender();}

/* ---------- market tools: the Market Report from yp-admin.js, shown here ---------- */
function ydMarket(main){if(!YD.source.propsReady){main.appendChild(ydHead('Market Tools','Loading properties in the background...'));main.appendChild(ydEl('p','sub','Properties are still loading. Market Tools will open automatically as soon as they finish.'));return;}const host=ydEl('div','yd-market');host.id='yd-market';main.appendChild(host);YD.source.win().ypMktOpenReport(host);}

/* ---------- settings: every value in yp-config.js ---------- */
const YD_UNIT={rate:'Rate (0.05 = 5%)',$:'Dollars','$ a week':'Dollars A Week',weeks:'Weeks',years:'Years',days:'Days',rounds:'Rounds',times:'Times',ms:'Milliseconds','times income':'Times Income','weeks of rent':'Weeks Of Rent'};
/* Setting label with an info icon. The icon opens the setting's explanation (desc in yp-config.js) right under it. */
function ydSettingInfo(d){const box=ydEl('div','set-lab-box');const row=ydEl('div','set-lab');row.appendChild(ydEl('span','',d.label));
 const b=ydEl('button','set-info','i');b.type='button';b.setAttribute('aria-label','What this does');const open=(YD.setInfo||[]).includes(d.key);b.setAttribute('aria-expanded',String(open));
 const help=ydEl('p','set-help',d.desc||'');help.hidden=!open;help.id='yd-help-'+d.key.replace(/[^a-z0-9]/gi,'-');b.setAttribute('aria-controls',help.id);b.dataset.key=d.key;
 b.addEventListener('click',()=>{const on=help.hidden;help.hidden=!on;b.setAttribute('aria-expanded',String(on));YD.setInfo=(YD.setInfo||[]).filter(k=>k!==d.key);if(on)YD.setInfo.push(d.key);});
 row.appendChild(b);box.append(row,ydEl('span','s2','Code: '+d.src),help);return box;}
function ydSettings(main){const w=YD.source.win();const list=w.ypCfgList();const n=list.filter(d=>d.changed).length;const groups=w.ypCfgGroups().filter(g=>list.some(d=>d.group===g));if(!groups.includes(YD.setGroup))YD.setGroup=groups[0];
 const save=ydBtn('Save Settings','btn-p','yd-set-save');const reset=ydBtn('Reset All To Defaults','btn-d','yd-set-reset');const dl=ydBtn('Download Settings','btn-2','yd-set-download');
 main.appendChild(ydHead('Settings','Every value the simulation uses that can be changed. Saved changes are used by the player app in this browser the next time it loads.',[ydPill(n+(n===1?' Changed Setting':' Changed Settings'),n?'orange':'grey'),dl,reset,save]));
 const msg=ydEl('p','yd-ok',YD.setMsg||'');msg.id='yd-set-msg';msg.style.margin='0 0 12px';main.appendChild(msg);
 const wrap=ydEl('div','set-wrap');const gc=ydCard('Setting Groups');const gl=ydEl('div','set-groups');groups.forEach(g=>{const ch=list.filter(d=>d.group===g&&d.changed).length;const b=ydEl('button',g===YD.setGroup?'on':'',g);b.type='button';const i=ydEl('i',ch?'ch':'',ch?ch+' Changed':String(list.filter(d=>d.group===g).length));b.appendChild(i);b.addEventListener('click',()=>{YD.setGroup=g;ydRender();});gl.appendChild(b);});gc.appendChild(gl);
 const inputs=[];const vals={};list.forEach(d=>vals[d.key]=d.value);(YD.setDraft||[]).forEach(([k,v])=>vals[k]=v);
 const rows=list.filter(d=>d.group===YD.setGroup);const c=ydCard(YD.setGroup,rows.length+' Settings');
 c.appendChild(ydTable(['Setting','Current Value','Default','Unit'],rows.map(d=>{const i=ydInput('','number',vals[d.key]);i.step='any';i.min='0';i.dataset.key=d.key;i.addEventListener('input',()=>{YD.setDraft=(YD.setDraft||[]).filter(x=>x[0]!==d.key).concat([[d.key,i.value]]);});inputs.push(i);return {cls:d.changed?'yd-changed':'',cells:[ydSettingInfo(d),i,String(d.def),YD_UNIT[d.unit]||d.unit]};}),null,'','set-tbl'));
 wrap.append(gc,c);main.appendChild(wrap);
 save.addEventListener('click',()=>{const all={};list.forEach(d=>all[d.key]=d.value);let bad='';(YD.setDraft||[]).forEach(([k,v])=>{const x=+v;if(v===''||!Number.isFinite(x)||x<0)bad=bad||k;all[k]=x;});if(bad){msg.textContent='Check the value for '+list.find(d=>d.key===bad).label+'.';return;}
  const out=w.ypCfgSave(all);if(!out){msg.textContent='Could not save on this device.';return;}YD.setDraft=[];const k=Object.keys(out).length;YD.setMsg='Saved. '+k+(k===1?' setting differs':' settings differ')+' from default.';msg.textContent='Saving and reloading the app data...';ydReloadApp();});
 reset.addEventListener('click',()=>{w.ypCfgSave({});YD.setDraft=[];YD.setMsg='All settings are back to default.';msg.textContent='Resetting...';ydReloadApp();});
 dl.addEventListener('click',()=>{const v={};w.ypCfgList().forEach(d=>{if(d.changed)v[d.key]=d.value;});const blob=new Blob(['const YP_CONFIG_PUBLISHED='+JSON.stringify(v)+';\n'],{type:'text/plain'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='yp-settings-published.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);});}


/* ---------- in-Admin Map: full regional map inside Admin, every property drawn as its building footprint (no dots, no pins) ---------- */
const YD_AM={map:null,ready:false,section:null,canvas:null,bar:null,note:null,keyLoaded:false,key:'',
 manifest:null,manifestP:null,chunks:new Map(),byGid:new Map(),lookup:null,lookupP:null,areas:null,areasP:null,centres:null,centresP:null,localities:null,localitiesP:null,
 market:null,listings:[],listingsP:null,focus:null,pendingFocus:null,wholeOnOpen:false,moveT:0,filter:{sale:true,rent:true,share:true},ctxIds:''};
const YD_AM_COL={sale:'#ff6a00',rent:'#1a6fff',share:'#7c3aed'};
const YD_AM_LABEL={sale:'For Sale',rent:'For Rent',share:'Room Share',off:'Off Market'};
const YD_AM_PILL={sale:'p-orange',rent:'p-blue',share:'p-navy',off:'p-grey'};
function ydAmEmpty(){return {type:'FeatureCollection',features:[]};}
function ydAmJson(path){return fetch(path,{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error(path+' ('+r.status+')');return r.json();});}
function ydAmManifest(){if(!YD_AM.manifestP)YD_AM.manifestP=ydAmJson('data/chunk-manifest.json').then(j=>{YD_AM.manifest=j;return j;});return YD_AM.manifestP;}
function ydAmLookup(){if(!YD_AM.lookupP)YD_AM.lookupP=ydAmJson('data/codes/lookup.json').then(j=>{const byGid=new Map(),byCode=new Map();const c=j.c||{};for(const pre in c)(c[pre]||[]).forEach((g,i)=>{const code=pre+'-'+String(i+1).padStart(4,'0');if(!byGid.has(g))byGid.set(g,code);byCode.set(code,g);});YD_AM.lookup={byGid,byCode};return YD_AM.lookup;});return YD_AM.lookupP;}
function ydAmAreas(){if(!YD_AM.areasP)YD_AM.areasP=ydAmJson('data/codes/areas.geojson').then(j=>{YD_AM.areas=j;return j;}).catch(()=>null);return YD_AM.areasP;}
function ydAmCentres(){if(!YD_AM.centresP)YD_AM.centresP=ydAmJson('data/codes/centres.json').then(j=>{YD_AM.centres=j.c||{};return YD_AM.centres;}).catch(()=>({}));return YD_AM.centresP;}
function ydAmLocalities(){if(!YD_AM.localitiesP)YD_AM.localitiesP=ydAmJson('data/codes/localities.json').then(j=>{YD_AM.localities=j.prefixes||j.c||j;return YD_AM.localities;}).catch(()=>({}));return YD_AM.localitiesP;}
function ydAmChunk(id){if(!YD_AM.chunks.has(id)){const p=ydAmJson('data/chunks/'+encodeURIComponent(id)+'.json').then(j=>{for(const f of j.features||[]){const g=String((f.properties||{}).gameId||'');if(g&&!YD_AM.byGid.has(g))YD_AM.byGid.set(g,f);}return j;}).catch(()=>({type:'FeatureCollection',features:[]}));YD_AM.chunks.set(id,p);}return YD_AM.chunks.get(id);}
async function ydAmAllChunks(){const m=await ydAmManifest();await Promise.all(m.chunks.map(c=>ydAmChunk(c.id)));}
/* Market ids can be a building (ypb-...) or a unit (<building>[~block]-u<n>); both are drawn on the building footprint. */
function ydAmBaseGid(id){id=String(id||'');const m=/^(ypb-[0-9a-f]+)(?:~[^-\s]+)?(?:-u\d+)?$/i.exec(id);return m?m[1]:id.replace(/(?:~[^-\s]+)?-u\d+$/i,'');}
function ydAmUnitNo(id){const m=/-u(\d+)$/i.exec(String(id||''));return m?+m[1]:0;}
async function ydAmMarket(){try{YD_AM.market=await ydMarketFresh();}catch(e){if(!YD_AM.market){try{const w=YD.source&&YD.source.win();YD_AM.market=w&&typeof w.ypMkt==='function'?ydMktNorm(w.ypMkt()):ydMktNorm({});}catch(x){YD_AM.market=ydMktNorm({});}}}return YD_AM.market;}
function ydAmStatusOf(id){const m=YD_AM.market||{st:{}};const v=m.st[id];if(v)return v;const base=ydAmBaseGid(id);if(base!==id&&m.st[base])return m.st[base];return 'off';}
/* Loads every active listing (sale, rent, share) from the server market and resolves its footprint from the chunk files. */
function ydAmLoadListings(){if(YD_AM.listingsP)return YD_AM.listingsP;YD_AM.listingsP=(async()=>{
 await Promise.all([ydAmMarket(),ydAmLookup(),ydAmManifest()]);
 const m=YD_AM.market||{st:{}};const act=Object.keys(m.st).filter(id=>['sale','rent','share'].includes(m.st[id]));
 if(act.some(id=>!YD_AM.byGid.has(ydAmBaseGid(id))))await ydAmAllChunks();
 const out=[];for(const id of act){const gid=ydAmBaseGid(id);const f=YD_AM.byGid.get(gid);if(!f||!f.geometry)continue;out.push({id,gid,status:m.st[id],feature:f});}
 YD_AM.listings=out;return out;})().finally(()=>{YD_AM.listingsP=null;});return YD_AM.listingsP;}
function ydAmZoom(){return YD_AM.map?YD_AM.map.getZoom():10;}
function ydAmListingsFC(){const z=ydAmZoom();return {type:'FeatureCollection',features:YD_AM.listings.filter(l=>YD_AM.filter[l.status]).map(l=>{const c=ydAmCentre(l.feature);return {type:'Feature',id:l.gid,properties:{id:l.id,gid:l.gid,st:l.status},geometry:ydAmEnlarge(l.feature.geometry,c?c.lat:-24.8,z)};})};}
/* Whole-map zoom: a house footprint is a fraction of a pixel, so each listing footprint is enlarged around its centre
   (same shape, still a polygon, never a dot) until it is at least ~9 px across. From zoom 14 up the true footprint is drawn. */
const YD_AM_MIN_PX=9;
function ydAmRingArea(r){let a=0;for(let i=0,j=r.length-1;i<r.length;j=i++)a+=(r[j][0]*r[i][1]-r[i][0]*r[j][1]);return a/2;}
function ydAmEnlarge(geom,lat,zoom){
 if(zoom>=14)return geom;
 const mpp=156543.03392*Math.cos(lat*Math.PI/180)/Math.pow(2,zoom);
 const polys=geom.type==='Polygon'?[geom.coordinates]:geom.type==='MultiPolygon'?geom.coordinates:null;if(!polys)return geom;
 let best=null,bestA=-1;polys.forEach(p=>{const a=Math.abs(ydAmRingArea(p[0]||[]));if(a>bestA){bestA=a;best=p;}});if(!best)return geom;
 let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;best[0].forEach(c=>{x0=Math.min(x0,c[0]);x1=Math.max(x1,c[0]);y0=Math.min(y0,c[1]);y1=Math.max(y1,c[1]);});
 const sizePx=Math.max((x1-x0)*101000,(y1-y0)*111320)/mpp;if(!(sizePx>0)||sizePx>=YD_AM_MIN_PX)return geom;
 const k=Math.min(YD_AM_MIN_PX/sizePx,400);const cx=(x0+x1)/2,cy=(y0+y1)/2;
 const ring=best[0].map(c=>[cx+(c[0]-cx)*k,cy+(c[1]-cy)*k]);
 return {type:'Polygon',coordinates:[ring]};
}
function ydAmWin(){try{return YD.source&&YD.source.win();}catch(e){return null;}}
function ydAmCode(id,gid){const w=ydAmWin();try{if(w&&typeof w.ypPublicCode==='function'){const c=w.ypPublicCode(id);if(/^[A-Z]{3}-\d{4}/.test(c))return c;}}catch(e){}
 const c=YD_AM.lookup&&YD_AM.lookup.byGid.get(gid||ydAmBaseGid(id));if(!c)return gid||id;const u=ydAmUnitNo(id);return u?c+'-'+u:c;}
function ydAmSuburb(code,gid){const pre=String(code||'').slice(0,3);const L=YD_AM.localities||{};const v=L[pre];if(v)return typeof v==='string'?v:(v.locality||v.name||'');
 const w=ydAmWin();try{if(w&&typeof w.ypOfficialSuburb==='function')return w.ypOfficialSuburb(gid)||'';}catch(e){}return '';}
function ydAmType(gid){const w=ydAmWin();try{const list=ydBuildings();const b=list.find(x=>x.gid===gid);if(b&&b.type)return b.type;}catch(e){}return '';}
function ydAmBuilding(gid){try{return ydBuildings().find(x=>x.gid===gid)||null;}catch(e){return null;}}
function ydAmPrice(id,gid,st){const w=ydAmWin();const m=YD_AM.market||{};let price=0,sub='';
 const ov=+((m.price||{})[id]||(m.price||{})[gid]||0);if(ov>0)price=Math.round(ov);
 if(!price&&w){try{price=Math.round(w.ypHomeSalePrice(id)||0);}catch(e){}}
 if(!price){const f=YD_AM.byGid.get(gid);price=f?Math.round(+(f.properties||{}).estimate||0):0;}
 if(st==='rent'){let r=+((m.rent||{})[id]||0);if(!r&&w){try{r=Math.round(w.ypHomeWeeklyRent(id)||0);}catch(e){}}if(r>0)sub=ydMoney(r)+'/wk';}
 if(st==='share'){const b=+((m.board||{})[id]||0);if(b>0)sub=ydMoney(b)+'/wk Board';}
 return {price,sub};}
function ydAmCentre(f){try{const g=f.geometry;const ring=g.type==='Polygon'?g.coordinates[0]:g.type==='MultiPolygon'?g.coordinates[0][0]:null;if(!ring||!ring.length)return null;let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;for(const c of ring){x0=Math.min(x0,c[0]);x1=Math.max(x1,c[0]);y0=Math.min(y0,c[1]);y1=Math.max(y1,c[1]);}return {lon:(x0+x1)/2,lat:(y0+y1)/2};}catch(e){return null;}}
function ydAmRegionBounds(){let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;const add=c=>{if(!Array.isArray(c))return;if(typeof c[0]==='number'){x0=Math.min(x0,c[0]);x1=Math.max(x1,c[0]);y0=Math.min(y0,c[1]);y1=Math.max(y1,c[1]);return;}c.forEach(add);};
 /* Fit to where the properties actually are (chunk grid), not areas.geojson, whose empty far-north localities stretch the view out to Rockhampton. */
 if(YD_AM.manifest)YD_AM.manifest.chunks.forEach(c=>{if(!(c.features>1))return;x0=Math.min(x0,c.bbox[0]);y0=Math.min(y0,c.bbox[1]);x1=Math.max(x1,c.bbox[2]);y1=Math.max(y1,c.bbox[3]);});
 if(!Number.isFinite(x0)&&YD_AM.areas&&YD_AM.areas.features)YD_AM.areas.features.forEach(f=>add(f.geometry&&f.geometry.coordinates));
 if(!Number.isFinite(x0)&&YD_AM.manifest)YD_AM.manifest.chunks.forEach(c=>{x0=Math.min(x0,c.bbox[0]);y0=Math.min(y0,c.bbox[1]);x1=Math.max(x1,c.bbox[2]);y1=Math.max(y1,c.bbox[3]);});
 return Number.isFinite(x0)?[[x0,y0],[x1,y1]]:null;}
function ydAmSuburbFC(){const out=[];const C=YD_AM.centres||{},L=YD_AM.localities||{};for(const pre in C){const v=C[pre];if(!Array.isArray(v)||!(v[2]>0))continue;const l=L[pre];const name=l?(typeof l==='string'?l:(l.locality||l.name||'')):'';if(!name)continue;out.push({type:'Feature',properties:{name},geometry:{type:'Point',coordinates:[+v[0],+v[1]]}});}return {type:'FeatureCollection',features:out};}
async function ydAmKey(){if(YD_AM.keyLoaded)return YD_AM.key;YD_AM.keyLoaded=true;try{const j=await ydAmJson('config.json');const k=typeof j.key==='string'?j.key.trim():'';if(k&&k!=='MAPTILER_KEY')YD_AM.key=k;}catch(e){}return YD_AM.key;}
function ydAmNote(t){if(!YD_AM.note)return;YD_AM.note.textContent=t||'';YD_AM.note.hidden=!t;}

/* Top bar: listing counts, focused property details, Whole Map. */
function ydAmBuildSection(){
 if(YD_AM.section)return YD_AM.section;
 const sec=ydEl('section','yd-am');sec.id='yd-am';
 const bar=ydEl('div','yd-am-bar');bar.id='yd-am-bar';
 const chips=ydEl('div','yd-am-chips');chips.id='yd-am-chips';
 const info=ydEl('div','yd-am-info');info.id='yd-am-info';
 const acts=ydEl('div','yd-am-acts');const whole=ydBtn('Whole Map','btn-2 btn-s','yd-am-whole');whole.addEventListener('click',()=>ydAmWhole());acts.appendChild(whole);
 bar.append(chips,info,acts);
 const wrap=ydEl('div','yd-am-wrap');const canvas=ydEl('div','yd-am-canvas');canvas.id='yd-am-canvas';const note=ydEl('div','yd-am-note');note.id='yd-am-note';note.hidden=true;wrap.append(canvas,note);
 sec.append(bar,wrap);YD_AM.section=sec;YD_AM.bar=bar;YD_AM.canvas=canvas;YD_AM.note=note;return sec;}
function ydAmDrawBar(){
 const chips=document.getElementById('yd-am-chips'),info=document.getElementById('yd-am-info');if(!chips||!info)return;
 const n={sale:0,rent:0,share:0};YD_AM.listings.forEach(l=>{n[l.status]++;});
 chips.replaceChildren();
 [['sale','For Sale'],['rent','For Rent'],['share','Room Share']].forEach(([k,t])=>{const c=ydEl('button','yd-am-chip yd-am-'+k+(YD_AM.filter[k]?'':' off'));c.type='button';c.dataset.st=k;c.setAttribute('aria-pressed',String(YD_AM.filter[k]));c.title=(YD_AM.filter[k]?'Hide ':'Show ')+t+' On The Map';
  c.append(ydEl('i','yd-am-sw'),ydEl('b','',n[k].toLocaleString('en-AU')),ydEl('span','',t));c.addEventListener('click',()=>{YD_AM.filter[k]=!YD_AM.filter[k];ydAmDrawBar();ydAmDrawListings();});chips.appendChild(c);});
 const off=ydEl('span','yd-am-chip yd-am-off-chip');off.append(ydEl('i','yd-am-sw'),ydEl('span','','Off Market'));off.title='Off Market buildings show in soft grey when zoomed in';chips.appendChild(off);
 info.replaceChildren();
 const f=YD_AM.focus;
 if(f){
  const code=ydAmCode(f.id,f.gid);const st=ydAmStatusOf(f.id);
  const box=ydEl('div','yd-am-prop');box.id='yd-am-prop';box.dataset.code=code;
  box.appendChild(ydEl('b','yd-am-code',code));
  const sub=ydAmSuburb(code,f.gid),type=ydAmType(f.gid);const meta=[sub,type].filter(Boolean).join(' · ');if(meta)box.appendChild(ydEl('span','yd-am-meta',meta));
  const pill=ydEl('span','pill '+(YD_AM_PILL[st]||'p-grey'),YD_AM_LABEL[st]||'Off Market');pill.id='yd-am-pill';box.appendChild(pill);
  const p=ydAmPrice(f.id,f.gid,st);if(p.price>0||p.sub){const pr=ydEl('span','yd-am-price',p.price>0?ydMoney(p.price):'');if(p.sub)pr.appendChild(ydEl('small','',(p.price>0?' · ':'')+p.sub));box.appendChild(pr);}
  const back=ydBtn('Back to Properties','btn-2 btn-s','yd-am-back');back.addEventListener('click',()=>{const b=ydAmBuilding(f.gid);if(b){YD.prop.q=ydAmCode(f.gid,f.gid);}ydGo('properties');});
  box.appendChild(back);info.appendChild(box);
 }else info.appendChild(ydEl('span','yd-am-hint','Click any building on the map to see its details.'));
}
function ydAmDrawListings(){const map=YD_AM.map;if(!map||!YD_AM.ready)return;const s=map.getSource('yd-listings');if(s)s.setData(ydAmListingsFC());}
function ydAmDrawSelected(){const map=YD_AM.map;if(!map||!YD_AM.ready)return;const s=map.getSource('yd-selected');if(!s)return;const f=YD_AM.focus;const ft=f&&YD_AM.byGid.get(f.gid);s.setData(ft&&ft.geometry?{type:'FeatureCollection',features:[{type:'Feature',properties:{gid:f.gid},geometry:ydAmEnlarge(ft.geometry,(ydAmCentre(ft)||{lat:-24.8}).lat,ydAmZoom())}]}:ydAmEmpty());}
async function ydAmContext(){
 const map=YD_AM.map;if(!map||!YD_AM.ready)return;const src=map.getSource('yd-context');if(!src)return;
 const m=YD_AM.manifest;if(!m){return;}
 const bb=map.getBounds();const vis=m.chunks.filter(c=>{const b=c.bbox;return !(b[2]<bb.getWest()||b[0]>bb.getEast()||b[3]<bb.getSouth()||b[1]>bb.getNorth());});
 if(vis.length>24){if(YD_AM.ctxIds!==''){YD_AM.ctxIds='';src.setData(ydAmEmpty());}return;}
 const ids=vis.map(c=>c.id).sort().join(',');if(ids===YD_AM.ctxIds)return;
 const cols=await Promise.all(vis.map(c=>ydAmChunk(c.id)));if(YD.view!=='map')return;
 const listed=new Set(YD_AM.listings.map(l=>l.gid));const feats=[];const seen=new Set();
 cols.forEach(col=>(col.features||[]).forEach(f=>{const p=f.properties||{};const g=String(p.gameId||'');if(!g||!p.adopted||listed.has(g)||seen.has(g)||!f.geometry)return;seen.add(g);feats.push({type:'Feature',id:g,properties:{gid:g},geometry:f.geometry});}));
 YD_AM.ctxIds=ids;src.setData({type:'FeatureCollection',features:feats});
}
/* Zoom 18 on an isolated property can leave every neighbouring building off screen. If no Off Market footprint is visible,
   ease out a little (never below zoom 16.5) until the nearby grey footprints come into view. The property stays centred. */
async function ydAmFitNeighbours(gid){
 const map=YD_AM.map;if(!map||!YD_AM.ready)return;
 await new Promise(r=>{const t=setTimeout(r,1500);map.once('idle',()=>{clearTimeout(t);r();});});
 const cv=map.getCanvas(),W=cv.clientWidth,H=cv.clientHeight;
 const shown=()=>map.queryRenderedFeatures({layers:['yd-context-fill']}).filter(ft=>{const c=ydAmCentre(ft);if(!c)return false;const p=map.project([c.lon,c.lat]);return p.x>=12&&p.y>=12&&p.x<=W-12&&p.y<=H-12;}).length;
 if(shown())return;
 const start=map.getZoom();
 for(let z=start-0.25;z>=16.5-1e-6;z-=0.25){
  if(!YD_AM.focus||YD_AM.focus.gid!==gid)return;
  map.jumpTo({zoom:z});await ydAmContext();await new Promise(r=>{const t=setTimeout(r,1500);map.once('idle',()=>{clearTimeout(t);r();});});
  if(shown())return;
 }
}
function ydAmWhole(){const map=YD_AM.map;const b=ydAmRegionBounds();if(!map||!b)return;map.resize();map.fitBounds(b,{padding:28,duration:0});}
async function ydAmFocusProperty(id,zoom){
 const gid=ydAmBaseGid(id);
 if(!YD_AM.byGid.has(gid))await ydAmAllChunks();
 YD_AM.focus={id:String(id),gid};
 ydAmDrawBar();ydAmDrawSelected();
 const map=YD_AM.map;const ft=YD_AM.byGid.get(gid);const pt=ft&&ydAmCentre(ft);
 if(!ft){ydAmNote('No map footprint found for this property.');return;}
 ydAmNote('');
 if(map&&YD_AM.ready&&pt){map.resize();map.jumpTo({center:[pt.lon,pt.lat],zoom:zoom||18});await ydAmContext();await ydAmFitNeighbours(gid);}
}
function ydAmSelectGid(gid,id){YD_AM.focus={id:id||gid,gid};ydAmDrawBar();ydAmDrawSelected();}
async function ydAmInitMap(){
 try{await ydMapLoadLib();}catch(e){ydAmNote('Could not load the map library.');return;}
 const key=await ydAmKey();const tiles=!!key;
 const blank={version:8,sources:{},layers:[{id:'bg',type:'background',paint:{'background-color':'#e8eef5'}}]};
 const b=ydAmRegionBounds();
 const map=new maplibregl.Map({container:YD_AM.canvas,style:tiles?'https://api.maptiler.com/maps/base-v4/style.json':blank,
  bounds:b||undefined,fitBoundsOptions:{padding:28},center:b?undefined:[152.2,-24.85],zoom:b?undefined:9,
  maxZoom:20,minZoom:3,maxPitch:0,renderWorldCopies:false,attributionControl:false,dragRotate:false,pitchWithRotate:false,
  transformRequest(url){const u=new URL(url,location.href);if(tiles&&u.hostname==='api.maptiler.com'){u.searchParams.set('key',key);return {url:u.href};}return {url};}});
 YD_AM.map=map;map.touchZoomRotate.disableRotation();
 map.addControl(new maplibregl.NavigationControl({showCompass:false}),'top-right');
 map.on('error',e=>{if(e&&e.error&&/glyph|sprite/i.test(String(e.error.message||'')))return;});
 map.on('load',()=>{
  const layers=(map.getStyle()&&map.getStyle().layers)||[];const before=layers.find(l=>l.type==='symbol')?.id;
  if(YD_AM.areas){map.addSource('yd-areas',{type:'geojson',data:YD_AM.areas});map.addLayer({id:'yd-areas-line',type:'line',source:'yd-areas',paint:{'line-color':'#94a3b8','line-width':1,'line-opacity':0.7,'line-dasharray':[3,2]}},before);}
  const subs=ydAmSuburbFC();const glyphs=!!(map.getStyle()&&map.getStyle().glyphs);
  if(subs.features.length&&glyphs){try{map.addSource('yd-suburbs',{type:'geojson',data:subs});map.addLayer({id:'yd-suburbs-label',type:'symbol',source:'yd-suburbs',maxzoom:13,layout:{'text-field':['get','name'],'text-size':12,'text-font':['Noto Sans Regular'],'text-allow-overlap':false,'text-padding':4},paint:{'text-color':'#334155','text-halo-color':'#ffffff','text-halo-width':1.4}});}catch(e){}}
  map.addSource('yd-context',{type:'geojson',data:ydAmEmpty(),tolerance:0});
  map.addLayer({id:'yd-context-fill',type:'fill',source:'yd-context',paint:{'fill-color':'#94a3b8','fill-opacity':0.35}});
  map.addLayer({id:'yd-context-line',type:'line',source:'yd-context',paint:{'line-color':'#64748b','line-width':1}});
  map.addSource('yd-listings',{type:'geojson',data:ydAmEmpty(),tolerance:0});
  map.addLayer({id:'yd-listings-fill',type:'fill',source:'yd-listings',paint:{'fill-color':['match',['get','st'],'sale',YD_AM_COL.sale,'rent',YD_AM_COL.rent,'share',YD_AM_COL.share,'#94a3b8'],'fill-opacity':0.85}});
  map.addLayer({id:'yd-listings-line',type:'line',source:'yd-listings',paint:{'line-color':['match',['get','st'],'sale','#9a3412','#0b2545'],'line-width':['interpolate',['linear'],['zoom'],8,2.5,18,2]}});
  map.addSource('yd-selected',{type:'geojson',data:ydAmEmpty(),tolerance:0});
  map.addLayer({id:'yd-selected-casing',type:'line',source:'yd-selected',paint:{'line-color':'#ffffff','line-width':6,'line-opacity':0.9}});
  map.addLayer({id:'yd-selected-line',type:'line',source:'yd-selected',paint:{'line-color':'#0b2545','line-width':3}});
  YD_AM.ready=true;
  const pick=e=>{const hits=map.queryRenderedFeatures(e.point,{layers:['yd-listings-fill','yd-context-fill']});if(!hits.length)return;const p=hits[0].properties||{};if(p.gid){const l=YD_AM.listings.find(x=>x.gid===p.gid);ydAmSelectGid(p.gid,l?l.id:(p.id||p.gid));}};
  map.on('click',pick);
  map.on('mousemove',e=>{const hits=map.queryRenderedFeatures(e.point,{layers:['yd-listings-fill','yd-context-fill']});map.getCanvas().style.cursor=hits.length?'pointer':'';});
  map.on('zoomend',()=>{ydAmDrawListings();ydAmDrawSelected();});
  map.on('moveend',()=>{clearTimeout(YD_AM.moveT);YD_AM.moveT=setTimeout(ydAmContext,80);});
  ydAmAfterReady();
 });
}
async function ydAmAfterReady(){
 const map=YD_AM.map;map.resize();
 await ydAmLoadListings();
 ydAmDrawListings();YD_AM.ctxIds='';
 if(YD_AM.pendingFocus){const id=YD_AM.pendingFocus;YD_AM.pendingFocus=null;await ydAmFocusProperty(id,18);}
 else{if(YD_AM.wholeOnOpen||!YD_AM.focus)ydAmWhole();YD_AM.wholeOnOpen=false;ydAmDrawSelected();}
 ydAmDrawBar();ydAmContext();
}
/* Called by ydRender when the Map section is shown. */
async function ydAmShow(main){
 document.getElementById('yd-main').classList.add('yd-main-map');
 const sec=ydAmBuildSection();main.appendChild(sec);
 ydAmDrawBar();
 await Promise.all([ydAmManifest(),ydAmAreas(),ydAmCentres(),ydAmLocalities(),ydAmLookup()]);
 if(YD.view!=='map')return;
 if(!YD_AM.map){await ydAmInitMap();return;}
 YD_AM.map.resize();
 await ydAmLoadListings();
 if(YD.view!=='map')return;
 ydAmDrawListings();YD_AM.ctxIds='';
 if(YD_AM.ready){
  if(YD_AM.pendingFocus){const id=YD_AM.pendingFocus;YD_AM.pendingFocus=null;await ydAmFocusProperty(id,18);}
  else if(YD_AM.wholeOnOpen){YD_AM.wholeOnOpen=false;ydAmWhole();ydAmDrawSelected();}
  else ydAmDrawSelected();
  ydAmContext();
 }
 ydAmDrawBar();
}
/* Properties → View On Map (or the property code): switch to the Map tab and fly to that property. */
function ydAmOpenProperty(b){YD_AM.pendingFocus=b.gid;YD_AM.wholeOnOpen=false;ydGo('map');}
async function ydMapLoadLib(){
 if(window.maplibregl)return Promise.resolve();
 return new Promise((resolve,reject)=>{
  if(!document.querySelector('link[href*="maplibre-gl.css"]')){const css=document.createElement('link');css.rel='stylesheet';css.href='https://unpkg.com/maplibre-gl@5.6.2/dist/maplibre-gl.css';document.head.appendChild(css);}
  const s=document.createElement('script');s.src='https://unpkg.com/maplibre-gl@5.6.2/dist/maplibre-gl.js';s.onload=()=>window.maplibregl?resolve():reject(new Error('MapLibre failed to load'));s.onerror=()=>reject(new Error('MapLibre failed to load'));document.head.appendChild(s);
 });
}

/* ---------- start ---------- */
async function ydStart(){document.getElementById('yd-login').hidden=true;document.getElementById('yd-app').hidden=false;const main=document.getElementById('yd-main');
 if(!YD.source){YD.source=ydDeviceSource();}ydSourceLabels();
 main.replaceChildren(ydEl('p','sub','Loading data...'));await YD.source.connect();try{await ydMarketFresh();}catch(e){}if(await ydUploadLocalFixes())await YD.source.reload();await ydLoadPlayers();ydSourceLabels();ydRender();
 if(!ydPlayersTimer&&YD.source.serverPlayers)ydPlayersTimer=setInterval(async()=>{if(document.hidden||!ydSignedIn()||!YD.source||!YD.source.live)return;const before=JSON.stringify(YD.source.serverPlayers);await ydLoadPlayers();if(JSON.stringify(YD.source.serverPlayers)!==before){ydSourceLabels();const a=document.activeElement;if(['overview','players','flagged','player'].includes(YD.view)&&!(a&&/INPUT|SELECT/.test(a.tagName)))ydRender();}},60000);
}
let ydPlayersTimer=0;
if(ydSignedIn())ydStart();else ydShowLogin();
