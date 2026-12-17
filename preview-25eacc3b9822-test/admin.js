/* Your Plot admin dashboard. Desktop only, not linked from the player app.
   Data layer: YD.source. 'This Browser': players' data stays on their own devices and is never sent to the server, so the player lists show the save in this browser only. It loads the player app (index.html) in a hidden frame on the same site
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
const YD={view:'overview',playerId:'',flt:{issue:'all',age:'any'},prop:{q:'',key:'',msg:'',bad:false,pick:false,sel:new Set(),bulkMsg:'',bulkBad:false},source:null,syncMsg:'',syncBad:false};

/* ---------- small shared helpers ---------- */
function ydEl(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;}
function ydMoney(n){n=Math.round(+n||0);return (n<0?'-$':'$')+Math.abs(n).toLocaleString('en-AU');}
function ydWhen(ms){if(!(ms>0))return 'Unknown';const d=new Date(ms);return d.toLocaleDateString('en-AU',{day:'numeric',month:'short',year:'numeric'})+', '+d.toLocaleTimeString('en-AU',{hour:'numeric',minute:'2-digit'});}
function ydAge(ms){if(!(ms>0))return 'Unknown';const d=(Date.now()-ms)/YD_DAY;if(d<1/24)return 'Under An Hour';if(d<1)return Math.round(d*24)+' Hours';return Math.floor(d)+(Math.floor(d)===1?' Day':' Days');}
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
  name:'This Browser',
  note:'Shows the save and market stored in this browser only. Players\' data stays on their own devices and is never sent to the server.',
  live:false,
  propsReady:false,
  connect(){if(ready)return ready;src.live=false;src.propsReady=false;ready=new Promise(res=>{frame.onload=async()=>{
    await waitFor(()=>typeof win().ypAdminPlayerData==='function'&&typeof win().ypMktCollect==='function'&&win().ypUnits,30000);
    try{await win().ypUnits.ready;}catch(e){}
    const w=win();if(w.ypMktCentre&&!w.ypMktCentre()&&w.ypLoadCentre)w.ypLoadCentre();
    /* Load all map property files in the background so Overview opens straight away. */
    if(typeof w.ypAdminLoadAll==='function'){
      w.ypAdminLoadAll().then(()=>{src.propsReady=true;if(src.live&&win()===w&&['overview','properties','market'].includes(YD.view))ydRender();});
    }else{src.propsReady=true;}
    let t=0;w.document.addEventListener('yp-codes',()=>{clearTimeout(t);t=setTimeout(()=>{const a=document.activeElement;if(src.live&&win()===w&&YD.view!=='market'&&!(a&&/INPUT|SELECT/.test(a.tagName)))ydRender();},400);});
    src.live=true;res(src);};frame.src='index.html';});return ready;},
  reload(){ready=null;return src.connect();},
  win,
  players(){const d=win().ypAdminPlayerData();if(!d.started)return [];return [Object.assign({id:'this-browser',source:'This Browser'},d)];},
  saves(){const out=[];[['Main Save',YD_NS],['Test Start Save',YD_NS+'fresh.']].forEach(([label,ns])=>{let g=null;try{g=JSON.parse(localStorage.getItem(ns+'fe.global')||'null');}catch(e){}if(g)out.push({label,name:g.username||'',week:g.week|0,cash:+g.cash||0,last:+g.last||0,build:g.bid||''});});return out;},
  market(){const w=win();const data=w.ypMktCollect();return {rows:data.rows,place:data.place,pending:data.pending,offers:w.ypMktOffers()};},
  money(n){const w=win();return typeof w.ypMoneyText==='function'?w.ypMoneyText(n):ydMoney(n);}
 };
 return src;
}

/* Issues found from real conditions in a player's data. since = when the issue started (wall clock ms). */
function ydIssues(p){const out=[];
 if(p.cash<0)out.push({type:'Negative Balance',since:p.last,detail:'Balance '+ydMoney(p.cash)});
 p.buys.filter(b=>b.status==='negotiating').forEach(b=>{const ev=p.history.filter(e=>String(e.id)===String(b.id)&&e.at>0);const last=ev.length?Math.max(...ev.map(e=>e.at)):0;if(last&&Date.now()-last>3*YD_DAY)out.push({type:'Stuck Offer',since:last,detail:b.code+', no change for '+ydAge(last)});});
 if(p.overdue.length){const first=p.overdue.map(b=>Date.parse(b.date+'T00:00:00')).filter(Number.isFinite);out.push({type:'Overdue Bills',since:first.length?Math.min(...first):p.last,detail:p.overdue.length+(p.overdue.length===1?' bill':' bills')+' not marked paid'});}
 if(p.last>0&&Date.now()-p.last>14*YD_DAY)out.push({type:'Inactive 14+ Days',since:p.last+14*YD_DAY,detail:'Last active '+ydWhen(p.last)});
 return out;}
function ydLastAction(p){const acts=ydActions(p);return acts[0]||{text:'Opened the app',at:p.last};}
function ydActions(p){const a=[];p.history.forEach(e=>a.push({at:e.at,text:(e.code?e.code+': ':'')+(e.text||e.kind)}));p.notifs.forEach(n=>{if(n.msg)a.push({at:n.at,text:n.msg});});return a.filter(x=>x.at>0).sort((x,y)=>y.at-x.at);}

function ydSourceLabels(){document.getElementById('yd-source').textContent='Data: '+YD.source.name;document.getElementById('yd-foot').textContent=YD.source.note;}

/* ---------- views ---------- */
function ydRender(){const main=document.getElementById('yd-main');document.querySelectorAll('.side .nav').forEach(b=>b.classList.toggle('on',b.dataset.view===YD.view||(YD.view==='player'&&b.dataset.view==='players')));
 const fn={overview:ydOverview,flagged:ydFlagged,players:ydPlayers,player:ydPlayer,properties:ydProperties,market:ydMarket,settings:ydSettings}[YD.view]||ydOverview;
 try{const n=YD.source.players().filter(p=>ydIssues(p).length).length;const badge=document.getElementById('yd-flag-n');badge.textContent=String(n);badge.hidden=!n;}catch(e){}
 main.replaceChildren();if(YD.syncMsg)main.appendChild(ydEl('p',YD.syncBad?'yd-note':'yd-ok',YD.syncMsg)).id='yd-sync-msg';try{fn(main);}catch(e){console.error(e);main.appendChild(ydEl('p','yd-note','This section could not load: '+e.message));}}
function ydGo(view,id){YD.view=view;YD.setMsg='';if(!YD.syncBad)YD.syncMsg='';if(id!=null)YD.playerId=id;ydRender();window.scrollTo(0,0);}
document.querySelectorAll('.side .nav').forEach(b=>b.addEventListener('click',()=>ydGo(b.dataset.view)));

function ydStatusBar(parts,total){const box=ydEl('div','statbar');const bar=ydEl('div','bar');parts.forEach(p=>{const s=ydEl('span');s.style.width=(total?p.n/total*100:0)+'%';s.style.background=p.c;bar.appendChild(s);});box.appendChild(bar);
 parts.forEach(p=>{const r=ydEl('div','row');const d=ydEl('span','dot');d.style.background=p.c;r.append(d,p.label,ydEl('b','',p.n.toLocaleString('en-AU')),ydEl('i','',total?Math.round(p.n/total*100)+'%':'0%'));box.appendChild(r);});return box;}
function ydOverview(main){const S=YD.source;const players=S.players();const mk=S.market();const rows=mk.rows;const admin=rows.filter(r=>!r.player);const loading=!S.propsReady&&!rows.length;
 const flagged=players.filter(p=>ydIssues(p).length);const areas=new Set(rows.map(r=>r.area));
 main.appendChild(ydHead('Overview',new Date().toLocaleDateString('en-AU',{weekday:'long',day:'numeric',month:'long',year:'numeric'})+' · '+S.name));
 main.appendChild(ydGrid('repeat(4,1fr)',ydStat('Players',players.length,'With a save in this browser'),ydStat('Properties',loading?'Loading...':rows.length.toLocaleString('en-AU'),loading?'Loading map properties in the background':(mk.place?'Across '+areas.size+(areas.size===1?' Area':' Areas'):'Across all areas')),ydStat('Open Offers',mk.offers.length,'Waiting for the administrator'),ydStat('Flagged Players',flagged.length,flagged.length?'Need a look':'Nothing flagged',true)));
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
 const pc=ydCard('Players');const pall=ydLink('View All');pall.addEventListener('click',()=>ydGo('players'));pc.querySelector('.ch').appendChild(pall);pc.appendChild(ydTable(['Player','Week'],players.map(p=>({p,cells:[ydHandle(p.name||'No Name','Last active '+ydAge(p.last)+' ago'),ydPill('Week '+p.week,'grey')]})),r=>ydGo('player',r.p.id),'No player save in this browser'));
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
 const c=ydCard('All Players',players.length+(players.length===1?' Player':' Players'));c.appendChild(ydTable(['Player',['Week','r'],['Balance','r'],'Issues','Last Action'],players.map(p=>{const la=ydLastAction(p);const is=ydIssues(p);return {p,cells:[ydHandle(p.name||'No Name',p.source),{text:String(p.week),num:1},{text:ydMoney(p.cash),num:1},is.length?ydTags(is.map(i=>i.type)):ydPill('None','grey'),{text:la.text,sub:ydAge(la.at)+' ago'}]};}),r=>ydGo('player',r.p.id),'No player save in this browser'));main.appendChild(c);}

function ydPlayer(main){const S=YD.source;const p=S.players().find(x=>x.id===YD.playerId);
 if(!p){main.appendChild(ydEl('p','yd-note','This player is no longer in the data.'));return;}
 const back=ydBtn('Back To Players','btn-2');back.addEventListener('click',()=>ydGo('players'));
 const is=ydIssues(p);const h=ydHead('Player View','What '+(p.name||'this player')+' sees in their app right now.',[back]);main.appendChild(h);
 const who=ydEl('div','card');who.style.cssText='display:flex;align-items:center;gap:16px;padding:16px 20px;margin-bottom:16px';const hd=ydHandle(p.name||'No Name',p.source+' · Last active '+ydWhen(p.last));hd.querySelector('.av').style.cssText='width:44px;height:44px;font-size:14px';who.appendChild(hd);if(is.length)who.appendChild(ydTags(is.map(i=>i.type)));main.appendChild(who);
 const owned=p.buys.filter(b=>b.status==='owned'||b.status==='contract');
 main.appendChild(ydGrid('repeat(4,1fr)',ydStat('Week',p.week,'Simulation week'),ydStat('Balance',ydMoney(p.cash),'Cash on hand',p.cash<0),ydStat('Properties',owned.length,p.buys.filter(b=>b.status==='negotiating').length+' Offers Open'),ydStat('Last Active',ydAge(p.last),ydWhen(p.last))));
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

/* ---------- properties: fix type and details ---------- */
function ydBuildings(){const w=YD.source.win();const place=w.ypMktCentre();const all=typeof w.ypAdminAllFeatures==='function'?w.ypAdminAllFeatures():null;if(!place&&!all)return [];const U=w.ypUnits;const out=[];const seen=new Set();
 for(const f of all||(w.__ygParts&&w.__ygParts.adopted.features)||[]){const p=f.properties||{};const gid=String(p.gameId||'');if(!gid||!w.ypCardEligible(p))continue;
  const key=p.ubKey||gid.slice(4,16);if(seen.has(key))continue;const rec=U.data.blocks.get(key);if(!rec&&String(p.tone||'')!=='home')continue;
  if(!all){const ring=w.ypOuterRings(f.geometry)[0];const pt=ring&&w.ypFootprintPoint(ring);if(!place||!pt||w.ypDistanceM(+place.lon,+place.lat,pt.lon,pt.lat)>2000)continue;}seen.add(key);
  const r=Array.isArray(rec)?null:rec;out.push({gid,key,feature:f,split:key.includes('#'),rec:r,type:U.typeOf(r,gid),code:w.ypPublicCode(gid),area:w.ypOfficialSuburb(gid)||''});}
 return out.sort((a,b)=>a.area.localeCompare(b.area)||String(a.code).localeCompare(String(b.code)));}
function ydPic(b){try{const w=YD.source.win();const p=w.ypUnits.pic(b.feature||b.gid);if(p&&p.src)return p.src;return typeof w.ypFeedHouseSrc==='function'?w.ypFeedHouseSrc({id:b.gid,footprintId:b.gid,feature:b.feature,geometry:b.feature&&b.feature.geometry})||'':'';}catch(e){return '';}}
function ydImg(src){if(!src)return ydEl('span','ph');const i=ydEl('img');i.alt='';i.loading='lazy';i.decoding='async';i.src=src;i.addEventListener('error',()=>i.replaceWith(ydEl('span','ph')),{once:true});return i;}
function ydProperties(main){const S=YD.source;const w=S.win();const st=YD.prop;const U=w.ypUnits;
 const dl=ydBtn('Download Backup','btn-2','yd-fix-download');dl.addEventListener('click',()=>{const blob=new Blob([JSON.stringify(Object.assign({v:1},U.fixes()),null,1)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='property-fixes.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);});
 main.appendChild(ydHead('Properties','Change a property\'s type, levels, units and bedrooms. Saved changes show on the map and cards for every player.',[dl]));
 const list=ydBuildings();const lc=ydCard('Properties',list.length.toLocaleString('en-AU')+' Total');const lb=ydBody(lc);
 const q=ydInput('yd-prop-search','search',st.q);q.placeholder='Search Property ID, Area Or Type';lb.appendChild(q);
 const chipRow=ydEl('div');chipRow.style.cssText='display:flex;gap:6px;flex-wrap:wrap;margin-top:10px';st.type=st.type||'all';
 [['all','All'],...U.types.map(t=>[t,t])].forEach(([v,t])=>{const n=v==='all'?list.length:list.filter(b=>b.type===v).length;const c=ydEl('button','chip'+(st.type===v?' on':''),t);c.type='button';c.appendChild(ydEl('i','',String(n)));c.addEventListener('click',()=>{st.type=v;ydRender();});chipRow.appendChild(c);});lb.appendChild(chipRow);
 const box=ydEl('div','yd-list-scroll');lc.appendChild(box);
 const match=()=>{const qq=st.q.trim().toLowerCase();return list.filter(b=>(st.type==='all'||b.type===st.type)&&(!qq||[b.code,b.area,b.type].some(v=>String(v).toLowerCase().includes(qq))));};
 const bulk=ydBulkPanel(list,st);lb.append(ydBulkBar(st,match,()=>{draw();bulk.paint();}),bulk.node);
 const draw=()=>{const rows=match().slice(0,150);box.replaceChildren();
  if(!rows.length){box.appendChild(ydEl('p','sub',!S.propsReady&&!list.length?'Loading properties in the background...':(list.length?'No property matches':'No properties loaded. Open the map in the player app once to save a search area.'))).style.padding='14px 20px';return;}
  rows.forEach(b=>{const it=ydEl('div','plist'+(b.key===st.key&&!st.pick?' on':'')+(st.sel.has(b.key)?' sel':''));it.dataset.key=b.key;it.tabIndex=0;it.setAttribute('role',st.pick?'checkbox':'button');let cb=null;if(st.pick){cb=ydEl('input','yd-pick');cb.type='checkbox';cb.checked=st.sel.has(b.key);cb.disabled=b.split;cb.tabIndex=-1;cb.setAttribute('aria-label','Select Property ID '+b.code);it.setAttribute('aria-checked',String(cb.checked));it.appendChild(cb);}it.appendChild(ydImg(ydPic(b)));const t=ydEl('div');t.append(ydEl('b','',b.code),ydEl('span','',b.type+(b.rec?' · '+b.rec.n+(b.rec.n===1?' Unit':' Units')+' · '+b.rec.lv+(b.rec.lv===1?' Level':' Levels'):'')));it.appendChild(t);const r=ydEl('div','pr');r.appendChild(ydEl('span','',b.area));if(U.fixes().b[b.key])r.appendChild(ydPill('Fixed','orange'));it.appendChild(r);
   const pick=()=>{if(st.pick){if(b.split)return;st.sel.has(b.key)?st.sel.delete(b.key):st.sel.add(b.key);st.bulkMsg='';cb.checked=st.sel.has(b.key);it.classList.toggle('sel',cb.checked);it.setAttribute('aria-checked',String(cb.checked));bulk.paint();return;}st.key=b.key;st.msg='';st.bad=false;ydRender();};it.addEventListener('click',pick);it.addEventListener('keydown',e=>{if(e.key==='Enter'||(st.pick&&e.key===' ')){e.preventDefault();pick();}});box.appendChild(it);});};
 q.addEventListener('input',()=>{st.q=q.value;draw();});draw();bulk.paint();
 const b=list.find(x=>x.key===st.key);const ec=ydCard('Edit Property',b?'Property ID '+b.code+' · '+b.area:'');if(!b){const p=ydBody(ec).appendChild(ydEl('p','sub','Pick a property from the list.'));}else ydEditor(ec,b);
 const split=ydEl('div','yd-split');split.append(lc,ec);main.appendChild(split);}
/* ---------- bulk select: pick many properties, change them in one save ---------- */
/* The Select button, Select All Matching, Clear. Properties split into blocks cannot be changed here, so they are never selected. */
function ydBulkBar(st,match,redraw){const bar=ydEl('div','yd-selbar');const on=ydBtn(st.pick?'Done':'Select','btn-2 btn-s','yd-pick-toggle');on.setAttribute('aria-pressed',String(st.pick));
 on.addEventListener('click',()=>{st.pick=!st.pick;if(!st.pick){st.sel.clear();st.bulkMsg='';}ydRender();});bar.appendChild(on);
 if(st.pick){const all=ydBtn('Select All Matching','btn-2 btn-s','yd-pick-all');all.addEventListener('click',()=>{match().forEach(b=>{if(!b.split)st.sel.add(b.key);});redraw();});
  const none=ydBtn('Clear','btn-2 btn-s','yd-pick-clear');none.addEventListener('click',()=>{st.sel.clear();st.bulkMsg='';redraw();});bar.append(all,none);}
 return bar;}
/* The bar that changes every selected property together. It shows only while something is selected. */
function ydBulkPanel(list,st){const w=YD.source.win();const U=w.ypUnits;const node=ydEl('div','yd-bulk');node.id='yd-bulk';
 const count=ydEl('b','yd-bulk-n');count.id='yd-bulk-count';
 const type=ydEl('select','inp');type.id='yd-bulk-type';[['','Keep Current Type'],...U.types.map(t=>[t,t])].forEach(([v,t])=>{const o=ydEl('option','',t);o.value=v;type.appendChild(o);});
 const n=ydInput('yd-bulk-units','number','');n.min='1';n.placeholder='Keep';const lv=ydInput('yd-bulk-levels','number','');lv.min='1';lv.placeholder='Keep';
 const g=ydEl('div','ed-grid');g.append(ydField('Type',type),ydField('Total Units',n),ydField('Levels',lv));
 const msg=ydEl('span','yd-ok');msg.id='yd-bulk-msg';const reset=ydBtn('Remove Fixes','btn-d','yd-bulk-reset');const apply=ydBtn('Apply','btn-p','yd-bulk-apply');
 const foot=ydEl('div','ed-foot');foot.append(msg,reset,apply);node.append(count,ydEl('p','sub','Applies to every selected property in one save, for all players.'),g,foot);
 const chosen=()=>list.filter(b=>st.sel.has(b.key)&&!b.split);
 const say=(text,bad)=>{st.bulkMsg=text;st.bulkBad=!!bad;msg.className=bad?'yd-msg':'yd-ok';msg.textContent=text;};
 const busy=on=>{apply.disabled=on;reset.disabled=on;};
 const props=k=>k.toLocaleString('en-AU')+(k===1?' Property':' Properties');
 const paint=()=>{const k=chosen().length;node.hidden=!st.pick||(!k&&!st.bulkMsg);count.textContent=k.toLocaleString('en-AU')+' Selected';apply.textContent='Apply To '+props(k);busy(!k);msg.className=st.bulkBad?'yd-msg':'yd-ok';msg.textContent=st.bulkMsg;};
 const run=async(items,done)=>{busy(true);say('Saving...');const err=await ydSaveFixList(items);if(err){say('Not Saved: '+err,true);busy(false);return;}say(done);ydReloadApp();};
 apply.addEventListener('click',()=>{const t=type.value,nn=+n.value|0,ll=+lv.value|0;if(!t&&!nn&&!ll)return say('Choose A Type, Units Or Levels First',true);
  const items=chosen().map(b=>{const rec=b.rec;const fix={type:t||b.type,n:nn||(rec?rec.n:1),lv:ll||(rec?rec.lv:1)};
   const same=fix.type===U.typeOf(rec)&&(fix.type==='House'||(rec&&fix.n===rec.n&&fix.lv===rec.lv));return [b.key,same&&!U.fixes().b[b.key]?null:fix];});const k=items.filter(i=>i[1]).length;if(!k)return say('Nothing To Change: They Already Match',true);
  run(items,'Saved '+props(k)+' For All Players');});
 reset.addEventListener('click',()=>{const items=chosen().filter(b=>U.fixes().b[b.key]).map(b=>[b.key,null]);if(!items.length)return say('None Of The Selected Properties Have A Fix',true);run(items,'Removed Fixes From '+props(items.length));});
 return {node,paint};}
function ydEditor(card,b){const S=YD.source;const w=S.win();const U=w.ypUnits;const st=YD.prop;
 if(b.split){ydBody(card).appendChild(ydEl('p','yd-note','This building is split into blocks in the data, so its type cannot be changed here yet.'));return;}
 const rec=b.rec;const single=t=>['House','Townhouse','Villa','Commercial'].includes(t);
 const top=ydEl('div','ed-top');top.appendChild(ydImg(ydPic(b)));const right=ydEl('div');
 const type=ydSeg(U.types.map(t=>[t,t]),b.type,()=>sync(),'yd-fix-type');const idIn=ydInput('yd-fix-id','text',b.code);idIn.disabled=true;const tf=ydEl('div','field');tf.append(ydEl('label','','Type'),type);right.append(ydField('Property ID',idIn),tf);top.appendChild(right);card.appendChild(top);
 card.appendChild(ydEl('div','ed-sec','Details'));const g1=ydEl('div','ed-grid');
 const beds=ydInput('yd-fix-beds','number',w.ypHomeBeds(b.gid));beds.min='1';const n=ydInput('yd-fix-units','number',rec?rec.n:1);n.min='1';const lv=ydInput('yd-fix-levels','number',rec?rec.lv:1);lv.min='1';
 const bedsF=ydField('Bedrooms',beds),unitsF=ydField('Total Units',n),levelsF=ydField('Levels',lv);g1.append(bedsF,unitsF,levelsF);card.appendChild(g1);
 card.appendChild(ydEl('p','sub','A Unit has 1 or 2 levels; 3 or more levels makes it an Apartment. The map shows this as: '+U.typeOf(rec)+(U.fixes().b[b.key]?' (fixed here).':'.'))).style.padding='0 20px';
 const psec=ydEl('div','ed-sec','Price And Status (This Browser Only)');const g2=ydEl('div','ed-grid');g2.style.gridTemplateColumns='1fr 2fr';
 const cur=w.ypMktStatus(b.gid)||w.ypMktDefaultFor(b.gid);const price=ydInput('yd-fix-price','number',0);price.min='0';const priceF=ydField('Asking Price',price);
 const status=ydSeg([['sale','For Sale'],['rent','For Rent'],['off','Off Market']],cur,()=>syncPrice(),'yd-fix-status');const statusF=ydField('Status',status);g2.append(priceF,statusF);card.append(psec,g2);
 const syncPrice=()=>{const s=status.dataset.v;priceF.querySelector('label').textContent=s==='sale'?'Asking Price':'Weekly Rent';price.value=String(Math.round(s==='sale'?w.ypHomeSalePrice(b.gid):w.ypHomeWeeklyRent(b.gid)));priceF.style.visibility=s==='off'?'hidden':'visible';};
 const sync=()=>{const t=type.dataset.v;unitsF.hidden=t==='House';levelsF.hidden=t==='House';bedsF.hidden=!single(t);psec.hidden=!single(t);g2.hidden=!single(t);if(single(t))syncPrice();};sync();
 const foot=ydEl('div','ed-foot');const msg=ydEl('span',st.bad?'yd-msg':'yd-ok',st.msg||'');msg.id='yd-fix-msg';const reset=ydBtn('Remove Fix','btn-d','yd-fix-reset');const save=ydBtn('Save Changes','btn-p','yd-fix-save');foot.append(msg,reset,save);card.appendChild(foot);
 const fail=err=>{st.msg='Not Saved: '+err;st.bad=true;msg.className='yd-msg';msg.textContent=st.msg;save.disabled=false;reset.disabled=false;};
 const saved=()=>{st.msg='Saved For All Players';st.bad=false;msg.className='yd-ok';msg.textContent='Saved For All Players';ydReloadApp();};
 save.addEventListener('click',async()=>{const t=type.dataset.v;const fix={type:t,n:Math.max(1,+n.value|0),lv:Math.max(1,+lv.value|0)};const same=t===U.typeOf(rec)&&(t==='House'||(rec&&fix.n===rec.n&&fix.lv===rec.lv));
  const bedMap={};if(single(t)&&(+beds.value|0)!==w.ypHomeBeds(b.gid))bedMap[b.gid]=+beds.value|0;
  msg.className='yd-ok';msg.textContent='Saving...';save.disabled=true;reset.disabled=true;
  const err=await ydSaveFixes(b.key,same&&!U.fixes().b[b.key]?null:fix,bedMap);if(err)return fail(err);
  if(single(t)){const s=status.dataset.v;if(s!==(w.ypMktStatus(b.gid)||w.ypMktDefaultFor(b.gid)))w.ypMktSetLive(b.gid,s);if(s!=='off'){const key=s==='sale'?'price':'rent';const curV=Math.round(key==='price'?w.ypHomeSalePrice(b.gid):w.ypHomeWeeklyRent(b.gid));const v=Math.round(+price.value||0);if(v>0&&v!==curV)w.ypMktSetLiveValue(key,b.gid,v);}}
  saved();});
 reset.addEventListener('click',async()=>{msg.className='yd-ok';msg.textContent='Removing...';save.disabled=true;reset.disabled=true;const err=await ydSaveFixes(b.key,null,{[b.gid]:0});if(err)return fail(err);saved();});
 if(rec&&rec.t==='U'){card.appendChild(ydEl('div','ed-sec','Units'));const units=w.ypuUnitsOf(rec,b.gid);
  card.appendChild(ydTable(['Unit','Level','Bedrooms','Status',['Price','r']],units.map(u=>{const bi=ydInput('','number',u.beds);bi.min='1';bi.addEventListener('change',async()=>{msg.className='yd-ok';msg.textContent='Saving...';const err=await ydSaveFixes(b.key,U.fixes().b[b.key]||null,{[u.id]:+bi.value|0});if(err)return fail(err);saved();});
   const ss=ydEl('select','inp');[['sale','For Sale'],['rent','For Rent'],['off','Off Market']].forEach(([v,t])=>{const o=ydEl('option','',t);o.value=v;ss.appendChild(o);});ss.value=w.ypMktStatus(u.id)||w.ypMktDefaultFor(u.id);ss.addEventListener('change',()=>{w.ypMktSetLive(u.id,ss.value);st.msg='Unit '+u.label+' is now '+ss.options[ss.selectedIndex].text+'.';ydRender();});
   const pr=ss.value==='off'?'':ss.value==='sale'?S.money(w.ypHomeSalePrice(u.id)):S.money(w.ypHomeWeeklyRent(u.id))+' A Week';
   return {cells:[u.label,u.level,bi,ss,{text:pr,num:1}]};}),null,'',"yd-units"));}}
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

/* ---------- start ---------- */
async function ydStart(){document.getElementById('yd-login').hidden=true;document.getElementById('yd-app').hidden=false;const main=document.getElementById('yd-main');
 if(!YD.source){YD.source=ydDeviceSource();}ydSourceLabels();
 main.replaceChildren(ydEl('p','sub','Loading data...'));await YD.source.connect();if(await ydUploadLocalFixes())await YD.source.reload();ydRender();}
if(ydSignedIn())ydStart();else ydShowLogin();
