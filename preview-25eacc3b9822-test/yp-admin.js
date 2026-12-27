/* Admin market control.
   The administrator owns every property that a player does not own. The Market Report now lives in the admin dashboard (admin.html),
   which loads this app in a hidden frame and calls these functions. ?admin=1 still adds the Market Status control to property cards on this device.
   Each property is For Sale, For Rent or Off Market. The status, asking price and weekly rent live in G.mkt, so they are saved with the game.
   Offers from players go to the administrator (see ypSubmitOffer, which marks the offer record seller:'admin'). */
(function(){try{const q=new URLSearchParams(location.search).get('admin');if(q==='1')localStorage.setItem('yp-admin','1');else if(q==='0')localStorage.removeItem('yp-admin');}catch(e){}})();
const YP_MKT_LABEL={sale:'For Sale',rent:'For Rent',share:'Room Share',off:'Off Market'};
const YP_MKT_LIMIT={price:[50000,50000000],rent:[50,5000]};
function ypAdminOn(){try{return localStorage.getItem('yp-admin')==='1';}catch(e){return false;}}
function ypMkt(){const blank=()=>({st:{},price:{},rent:{},type:{},draft:{st:{},price:{},rent:{},type:{}},pub:0});if(typeof G==='undefined'||!G)return blank();if(!G.mkt)G.mkt=blank();if(!G.mkt.draft)G.mkt.draft={st:{},price:{},rent:{}};const m=G.mkt;m.type=ypTypeWatch(m.type||{});m.draft.type=ypTypeWatch(m.draft.type||{});return m;}
const YP_MKT_TYPES=['House','Unit','Apartment','Villa','Townhouse','Commercial'];
/* Property types changed in the admin Market Report, saved with the game in G.mkt.type (draft in G.mkt.draft.type).
   The one shared lookup every type reader uses. A unit id also follows a type set on its building, and a building follows a type set on one of its units.
   live: a draft type map, for the admin list only. '' means no admin type. */
/* Index of one type map, built once and kept until that map changes (same keys and values), so lookups do not scan every key. */
const ypTypeIdxCache=new WeakMap();
/* Each admin type map is a Proxy that counts its changes, so the index is reused until a type is set or removed. */
const ypTypeRev=new WeakMap();
function ypTypeWatch(o){if(!o||typeof o!=='object')return o;if(ypTypeRev.has(o))return o;let n=0;const p=new Proxy(o,{set(t,k,v){if(t[k]!==v)n++;t[k]=v;ypTypeRev.set(p,n);return true;},deleteProperty(t,k){n++;ypTypeRev.set(p,n);return delete t[k];}});ypTypeRev.set(p,n);return p;}
function ypTypeIndex(t){
 const rev=ypTypeRev.get(t);const c=ypTypeIdxCache.get(t);
 if(c&&rev!==undefined&&c.rev===rev)return c;
 if(c&&rev===undefined){const keys=Object.keys(t);if(c.keys.length===keys.length&&keys.every((k,i)=>c.keys[i]===k&&c.vals[i]===t[k]))return c;}
 const keys=Object.keys(t);const idx={rev,keys,vals:keys.map(k=>t[k]),hash:new Map(),units:new Map(),split:new Map()};
 for(const q of keys){const mm=/^(ypb-[0-9a-f]+)/.exec(q);if(mm){const h=mm[1].slice(4,16);if(!idx.hash.has(h))idx.hash.set(h,mm[1]);}
  if(!/-u\d+$/.test(q))continue;
  const b=/^(ypb-[0-9a-f]+)/.exec(q)[1];if(!idx.units.has(b))idx.units.set(b,q);
  const sp=/^(ypb-[0-9a-f]+~[A-Z]+)-/.exec(q);if(sp&&!idx.split.has(sp[1]))idx.split.set(sp[1],q);}
 ypTypeIdxCache.set(t,idx);return idx;
}
function ypTypeOverride(id,live){
 id=String(id||'');if(!id||typeof G==='undefined'||!G||!G.mkt)return '';
 const t=live||ypMkt().type;if(!t)return '';
 const ok=v=>YP_MKT_TYPES.includes(v)?v:'';
 if(t[id])return ok(t[id]);
 const u=/^(ypb-[0-9a-f]+)(?:~([A-Z]+))?-u\d+$/.exec(id);if(u){if(u[2]&&t[u[1]+'~'+u[2]])return ok(t[u[1]+'~'+u[2]]);if(t[u[1]])return ok(t[u[1]]);return '';}
 let p=/^(ypb-[0-9a-f]+)(?:~([A-Z]+))?$/.exec(id);
 if(!p){const k=/^([0-9a-f]{12})(?:#([A-Z]+))?$/.exec(id);if(!k)return '';const ix=ypTypeIndex(t);const g=ix.hash.get(k[1]);if(!g)return '';p=[null,g,k[2]];if(t[p[1]])return ok(t[p[1]]);}
 const ix=ypTypeIndex(t);const q=p[2]?ix.split.get(p[1]+'~'+p[2]):ix.units.get(p[1]);
 return q?ok(t[q]):'';
}
/* ---------- admin market on the server (test server, admin_market) ----------
   Market Status, Asking Price, Weekly Rent, Weekly Board and Living Status set in Admin are saved on the server for every player.
   The server copy is the source of truth: once it has loaded, it replaces st, price, rent, board and living in this device's market,
   so a change saved in Admin on any device shows on every player's map and listings. Type changes and drafts stay on this device.
   Only Admin writes it, through admin_save_market with the admin session token. Players only read it. */
const YP_MKT_CLOUD_KEYS=['st','price','rent','board','living'];
const YP_MKT_SB_URL='https://spngguzrgfvjorvszpui.supabase.co';
const YP_MKT_SB_KEY='sb_publishable_4YGymxrMm6W-x3bRGEdwow_-s79x0Rw';
const YP_MKT_CACHE='yp.cloudMarket.v1';
let ypMktCloud=null,ypMktCloudLoading=null,ypMktCloudAt=0;
function ypMktCloudNorm(d){const o={v:1};YP_MKT_CLOUD_KEYS.forEach(k=>{o[k]=d&&d[k]&&typeof d[k]==='object'&&!Array.isArray(d[k])?Object.assign({},d[k]):{};});if(d&&d.pics&&typeof d.pics==='object'&&!Array.isArray(d.pics))o.pics=Object.assign({},d.pics);return o;}
function ypMktApplyCloud(){if(!ypMktCloud)return;if(typeof G==='undefined'||!G)return;const m=ypMkt();YP_MKT_CLOUD_KEYS.forEach(k=>{m[k]=Object.assign({},ypMktCloud[k]);});}
function ypMktSetCloudCache(d){ypMktCloud=ypMktCloudNorm(d);if(typeof ypHousePicSet==='function')ypHousePicSet(ypMktCloud.pics);ypMktCloudAt=Date.now();try{localStorage.setItem(YP_MKT_CACHE,JSON.stringify(ypMktCloud));}catch(e){}ypMktApplyCloud();}
try{const c=JSON.parse(localStorage.getItem(YP_MKT_CACHE)||'null');if(c&&typeof c==='object'){ypMktCloud=ypMktCloudNorm(c);if(typeof ypHousePicSet==='function')ypHousePicSet(ypMktCloud.pics);}}catch(e){}
(function(){const base=window.ypCloudSetFixesCache;if(typeof base!=='function')return;window.ypCloudSetFixesCache=function(){const out=base.apply(this,arguments);if(typeof ypHousePicClear==='function')ypHousePicClear();return out;};})();
let ypHousePicWriteRev=0;window.ypHousePicSetCloud=function(pics){ypHousePicWriteRev++;const d=ypMktCloud?ypMktCloudNorm(ypMktCloud):ypMktCloudNorm({});d.pics=pics||{};ypMktSetCloudCache(d);};
function ypMktAfterCloud(){
 try{if(typeof ypRefreshBuildingTypes==='function')ypRefreshBuildingTypes();}catch(e){}
 try{if(typeof ypRunSearch==='function'&&window.__ypListCentre)ypRunSearch();}catch(e){}
 try{const r=typeof ypMktView!=='undefined'&&ypMktView.root;if(r&&r.isConnected)ypMktRender();}catch(e){}
 try{if(window.parent!==window&&typeof window.parent.ydMarketCloudArrived==='function')window.parent.ydMarketCloudArrived();}catch(e){}
}
function ypMktLoadCloud(){
 if(ypMktCloudLoading)return ypMktCloudLoading;
 const before=ypMktCloud?JSON.stringify(ypMktCloud):'';const picRev=ypHousePicWriteRev;
 ypMktCloudLoading=fetch(YP_MKT_SB_URL+'/rest/v1/admin_market?id=eq.1&select=data',{headers:{apikey:YP_MKT_SB_KEY,Authorization:'Bearer '+YP_MKT_SB_KEY},cache:'no-store'})
  .then(r=>r.ok?r.json():null).then(j=>{if(j&&j[0]){let data=j[0].data||{};if(picRev!==ypHousePicWriteRev&&ypMktCloud){data=Object.assign({},data,{pics:ypMktCloud.pics||{}});}ypMktSetCloudCache(data);if(JSON.stringify(ypMktCloud)!==before)ypMktAfterCloud();else ypMktApplyCloud();}},()=>{})
  .then(()=>{ypMktCloudLoading=null;return ypMktCloud;});
 return ypMktCloudLoading;
}
window.ypMktSetCloudCache=ypMktSetCloudCache;
window.ypMktRefreshCloud=function(){return ypMktLoadCloud();};
window.ypMktCloudData=function(){return ypMktCloud?ypMktCloudNorm(ypMktCloud):null;};
/* Admin only: save the whole market on the server. Resolves with the saved market, rejects with the reason. */
window.ypMktSaveCloud=function(token,data){
 return fetch(YP_MKT_SB_URL+'/rest/v1/rpc/admin_save_market',{method:'POST',headers:{apikey:YP_MKT_SB_KEY,Authorization:'Bearer '+YP_MKT_SB_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_token:token||'',p_data:ypMktCloudNorm(data)})})
  .then(async r=>{const j=await r.json().catch(()=>null);if(!r.ok)throw new Error((j&&j.message)||'The server did not answer ('+r.status+')');ypMktSetCloudCache(j||data);return ypMktCloud;});
};
window.ypMktReady=ypMktLoadCloud();
(function(){let n=0;const t=setInterval(()=>{ypMktApplyCloud();if(++n>60||(typeof G!=='undefined'&&G&&ypMktCloudAt))clearInterval(t);},250);})();
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&Date.now()-ypMktCloudAt>15000)ypMktLoadCloud();});
window.addEventListener('pageshow',e=>{if(e.persisted)ypMktLoadCloud();});
(function(){const base=window.ypSearchItems;if(typeof base!=='function')return;window.ypSearchItems=function(){if(Date.now()-ypMktCloudAt>20000)ypMktLoadCloud();return base.apply(this,arguments);};})();

function ypMktStatus(id){return ypMkt().st[id]||'';}
function ypMktBlocks(id,kind){const s=ypMktStatus(id);return !!s&&s!==kind;}
function ypMktOverride(kind,id){const m=ypMkt();const v=kind==='price'?m.price[id]:m.rent[id];return +v>0?+v:0;}
/* Units follow the same status: For Sale and For Rent show in the building lists, Off Market hides them. */
(function(){const base=window.ypuUnitsOf;if(typeof base!=='function')return;window.ypuUnitsOf=function(rec,gid){const out=base.apply(this,arguments);const m=ypMkt();out.forEach(u=>{if(u.code0===undefined)u.code0=u.code;const st=m.st[u.id];u.code=st==='sale'?'S':st==='rent'?'L':st==='share'?'M':st==='off'?'V':u.code0;});return out;};})();
function ypMktSave(){try{if(typeof save==='function')save();}catch(e){}}
function ypMktCentre(){return window.__ypListCentre||window.__ypPlace||null;}
function ypMktFeatures(){return window.__ygParts&&window.__ygParts.adopted&&window.__ygParts.adopted.features||[];}
/* Admin dashboard: every property on the map, read straight from the building chunk files the map uses (data/chunks), with the same unit-block decoration,
   property codes and suburbs. Loaded once; the map in the hidden frame is not needed. */
const ypAdminAll={p:null,features:null,byGid:new Map()};
async function ypAdminPool(items,limit,fn){const out=new Array(items.length);let i=0;const work=async()=>{while(i<items.length){const idx=i++;out[idx]=await fn(items[idx]);}};await Promise.all(Array.from({length:Math.min(limit,items.length)},work));return out;}
async function ypAdminFetchJson(url,tries=2){for(let a=0;;a++){try{const r=await fetch(url);if(!r.ok)throw new Error(r.status);return await r.json();}catch(e){if(a>=tries)throw e;await new Promise(r=>setTimeout(r,250*(a+1)));}}}
function ypAdminLoadAll(){if(ypAdminAll.p)return ypAdminAll.p;
 ypAdminAll.p=(async()=>{
  const hex=[];for(let i=0;i<256;i++)hex.push(i.toString(16).padStart(2,'0'));
  const codeNames=['localities',...hex];
  const codes=typeof ypCodeShard==='function'?ypAdminPool(codeNames,16,h=>ypCodeShard(h)):Promise.resolve();
  const man=await ypAdminFetchJson('data/chunk-manifest.json');
  const cols=await ypAdminPool(man.chunks,16,c=>ypAdminFetchJson('data/chunks/'+c.id+'.json?v=prices1'));
  if(window.ypUnits&&window.ypUnits.ready){try{await window.ypUnits.ready;}catch(e){}}
  let feats=cols.flatMap(c=>c.features||[]).filter(f=>f.properties&&f.properties.adopted);
  if(window.ypUnits&&typeof window.ypUnits.decorate==='function')feats=window.ypUnits.decorate(feats);
  await codes;
  feats.forEach(f=>{const id=String(f.properties.gameId||'');if(id&&!ypAdminAll.byGid.has(id))ypAdminAll.byGid.set(id,f);});
  ypAdminAll.features=feats;
  if(!window.__ygParts)window.__ygParts={adopted:{type:'FeatureCollection',features:feats},held:{type:'FeatureCollection',features:[]}};
  return feats;})().catch(e=>{console.warn('admin all properties',e);ypAdminAll.p=null;return null;});
 return ypAdminAll.p;}
window.ypAdminLoadAll=ypAdminLoadAll;window.ypAdminAllFeatures=()=>ypAdminAll.features;

/* Every property on the map, with its status and owner. Uses the full set loaded by ypAdminLoadAll when it is ready. */
function ypMktCollect(){
 const place=ypMktCentre();const rows=[];const all=ypAdminAll.features;let pending=all?false:!ypOverlayPartsReady();if(!place&&!all)return {rows,pending:false,place:null};
 const area=place?ypAreaSearch(place):false;const suburb=area||!place?'':ypSearchedSuburb(place);
 const stock=ypReadStock().rentals||[];
 const letIds=new Set(stock.filter(r=>r.owner==='player'&&r.status&&r.status!=='available').map(r=>String(r.footprintId||r.id)));
 const owned=ypOwnedFootprints();const buys=ypReadBuys().buys||{};const m=ypMkt();const seen=new Set();
 const push=(id,type,official,def,player)=>{type=ypTypeOverride(id)||type;const explicit=m.st[id]||'';rows.push({id,type,area:official,def,explicit,status:explicit||def,player,code:ypPublicCode(id)});};
 for(const f of (all||ypMktFeatures())){const p=f&&f.properties||{};const id=String(p.gameId||'');if(!id||seen.has(id)||!ypCardEligible(p))continue;
  if(!all){const ring=ypOuterRings(f.geometry)[0];const pt=ring&&ypFootprintPoint(ring);if(!place||!pt||ypDistanceM(+place.lon,+place.lat,pt.lon,pt.lat)>2000)continue;}
  seen.add(id);const official=ypOfficialSuburb(id);if(!official){pending=true;ypPublicCode(id);continue;}if(!all&&suburb&&ypSuburbKey(official)!==ypSuburbKey(suburb))continue;
  if(p.ub==='U'&&window.ypUnits&&ypUnits.data.ready&&typeof ypuUnitsOf==='function'){const rec=ypUnits.data.blocks.get(p.ubKey);if(!rec||rec.t!=='U')continue;
   ypuUnitsOf(rec,id).forEach(u=>{const b=buys[u.id];const yours=!!b&&(b.status==='owned'||b.status==='contract');push(u.id,ypUnits.isApartment(rec)?'Apartment':'Unit',official,'off',yours?'sold':'');});continue;}
  if(String(p.tone||'')!=='home')continue;
  push(id,'House',official,'off',owned.has(id)?(letIds.has(id)?'let':'sold'):'');}
 return {rows,pending,place};
}
/* Offers waiting for the administrator: any open negotiation, since every player offer is made to the admin. */
function ypMktOffers(){const out=[];const buys=ypReadBuys().buys||{};Object.values(buys).forEach(r=>{if(!r||r.status!=='negotiating'||(r.seller&&r.seller!=='admin'))return;out.push({id:r.id,code:ypPublicCode(r.id),amount:+r.lastOffer||0,ask:+r.ask||0,player:(typeof G!=='undefined'&&G&&(G.username||G.nick))||'Player'});});return out;}
function ypMktMoney(n){return typeof ypMoneyText==='function'?ypMoneyText(n):'$'+Math.round(n);}
function ypMktRange(vals,suffix){if(!vals.length)return 'None';const lo=Math.min(...vals),hi=Math.max(...vals);return (lo===hi?ypMktMoney(lo):ypMktMoney(lo)+' To '+ypMktMoney(hi))+(suffix||'');}
/* ---- live changes (one property at a time, from its detail card) ---- */
function ypMktSetLiveValue(key,id,n){const m=ypMkt();m[key][id]=n;delete m.draft[key][id];ypMktSave();if(typeof ypRunSearch==='function')ypRunSearch();}
function ypMktSetLive(id,status){const m=ypMkt();m.st[id]=status;delete m.draft.st[id];ypMktSave();if(typeof ypRunSearch==='function')ypRunSearch();}
function ypMktSegment(id,current,onPick,disabled){const seg=document.createElement('div');seg.className='yp-listings-seg';seg.setAttribute('role','group');seg.setAttribute('aria-label','Market Status');Object.keys(YP_MKT_LABEL).forEach(k=>{const b=document.createElement('button');b.type='button';b.textContent=YP_MKT_LABEL[k];b.dataset.status=k;b.setAttribute('aria-selected',String(k===current));b.disabled=!!disabled;b.addEventListener('click',()=>{if(b.disabled)return;seg.querySelectorAll('button').forEach(x=>x.setAttribute('aria-selected',String(x===b)));onPick(k);});seg.appendChild(b);});return seg;}
function ypMktDefaultFor(id){return 'off';}
function ypMktInject(panelId,pid,tries){
 if(!ypAdminOn()||!pid)return;const panel=document.getElementById(panelId);
 if(!panel){if((tries|0)<8)setTimeout(()=>ypMktInject(panelId,pid,(tries|0)+1),150);return;}
 if(panel.querySelector('#yp-mkt-ctl'))return;
 const host=panel.querySelector('.yp-step-body')||panel.querySelector('.card');if(!host)return;
 const sec=document.createElement('section');sec.id='yp-mkt-ctl';sec.className='yp-week-card';
 const h=document.createElement('h2');h.className='yp-week-title';h.textContent='Admin: Market Status';
 const own=document.createElement('p');own.className='yp-limit';const rec=typeof ypBuyFor==='function'?ypBuyFor(pid):null;const player=!!rec&&(rec.status==='owned'||rec.status==='contract');own.textContent=player?'Owned By A Player':'Owned By The Administrator';
 const msg=document.createElement('p');msg.className='yp-listings-hint';msg.id='yp-mkt-msg';
 const cur=ypMktStatus(pid)||ypMktDefaultFor(pid);
 sec.append(h,own,ypMktSegment(pid,cur,k=>{ypMktSetLive(pid,k);msg.textContent='Saved: '+YP_MKT_LABEL[k];},player),msg);
 host.appendChild(sec);
}
(function(){const wrap=(name,idOf,panel)=>{const base=window[name];if(typeof base!=='function')return;window[name]=function(){const out=base.apply(this,arguments);if(ypAdminOn()){const pid=idOf.apply(this,arguments);setTimeout(()=>ypMktInject(panel,pid,0),120);}return out;};};
 wrap('ypOpenSaleDetail',function(f){return f&&f.properties&&f.properties.gameId;},'yp-sale-detail');
 wrap('ypOpenRentalDetail',function(id){const r=(ypReadStock().rentals||[]).find(x=>x.id===id);return r&&(r.footprintId||r.id);},'yp-rent-detail');})();
/* ---- Market Report ---- */
let ypMktView={chip:'all',type:'all',q:'',shown:30,msg:'',saved:{},root:null,sel:new Set(),bulk:{},bmsg:'',rows:[],card:null};
function ypMktEff(row){const d=ypMkt().draft;return d.st[row.id]||row.status;}
function ypMktChange(row){const d=ypMkt().draft;return d.st[row.id]!==undefined||d.price[row.id]!==undefined||d.rent[row.id]!==undefined||d.type[row.id]!==undefined;}
function ypMktDraftCount(d){return Object.keys(d.st).length+Object.keys(d.price).length+Object.keys(d.rent).length+Object.keys(d.type).length;}
/* host: the element in the admin dashboard that shows the report. */
function ypMktOpenReport(host){if(!host)return;host.replaceChildren();ypMktView={chip:'all',type:'all',q:'',shown:30,msg:'',saved:{},root:host,sel:new Set(),bulk:{type:'Unit',status:'sale',field:'rent',method:'pct',amt:''},bmsg:'',rows:[],card:null};ypMktRender();}
function ypMktRender(){
 const root=ypMktView.root;if(!root||!root.isConnected)return;const keep=root.scrollTop;
 const data=ypMktCollect();const m=ypMkt();const rows=data.rows;
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
 const admin=rows.filter(r=>!r.player);const by=s=>admin.filter(r=>r.status===s);
 const split=list=>{const h=list.filter(r=>r.type==='House').length,a=list.filter(r=>r.type==='Apartment').length;return h+' Houses, '+a+' Apartments, '+list.filter(r=>r.type==='Unit').length+' Units';};
 const wrap=el('div','yp-mkt-wrap');
 const top=el('div','yp-mkt-top');top.append(el('h1','yp-week-title yp-mkt-h','Market Report'));wrap.appendChild(top);
 wrap.appendChild(el('p','yp-limit','Figures cover every property on the map. The administrator owns every property a player does not.'+(data.pending?' Still loading more properties.':'')));
 const grid=el('div','yp-mkt-grid');
 const stat=(label,big,sub)=>{const c=el('section','yp-week-card yp-mkt-stat');c.append(el('h2','yp-week-title',label),el('b','yp-feed-big',String(big)),el('span','yp-feed-sub',sub||''));return c;};
 grid.append(stat('Admin Owns',admin.length,split(admin)),stat('For Sale',by('sale').length,split(by('sale'))),stat('For Rent',by('rent').length,split(by('rent'))),stat('Off Market',by('off').length,split(by('off'))),stat('Owned By Players',rows.length-admin.length,split(rows.filter(r=>r.player))));
 const offers=ypMktOffers();const oc=el('section','yp-week-card yp-mkt-stat');oc.id='yp-mkt-offers';oc.append(el('h2','yp-week-title','Open Offers'),el('b','yp-feed-big',String(offers.length)),el('span','yp-feed-sub',offers.length?'Waiting for the administrator':'None waiting'));
 offers.slice(0,5).forEach(o=>oc.appendChild(el('p','yp-mkt-offer',o.code+' · '+ypMktMoney(o.amount)+' · '+o.player)));grid.appendChild(oc);wrap.appendChild(grid);
 const areas=new Map();admin.forEach(r=>{const a=areas.get(r.area)||{sale:[],rent:[],off:0};if(r.status==='sale')a.sale.push(r);else if(r.status==='rent')a.rent.push(r);else a.off++;areas.set(r.area,a);});
 const ac=el('section','yp-week-card');ac.appendChild(el('h2','yp-week-title','By Area'));const tbl=el('div','yp-mkt-areas');
 const hdr=['Area','For Sale','Sale Prices','For Rent','Weekly Rents','Off Market'];hdr.forEach(t=>tbl.appendChild(el('span','yp-mkt-th',t)));
 [...areas.keys()].sort().forEach(k=>{const a=areas.get(k);tbl.append(el('span','yp-mkt-td yp-mkt-area',k),el('span','yp-mkt-td',String(a.sale.length)),el('span','yp-mkt-td',ypMktRange(a.sale.map(r=>ypHomeSalePrice(r.id)))),el('span','yp-mkt-td',String(a.rent.length)),el('span','yp-mkt-td',ypMktRange(a.rent.map(r=>ypHomeWeeklyRent(r.id)),' A Week')),el('span','yp-mkt-td',String(a.off)));});
 if(!areas.size)tbl.appendChild(el('span','yp-mkt-td','No properties loaded yet'));ac.appendChild(tbl);wrap.appendChild(ac);
 /* list: chips, search, rows */
 const chips=[['all','All',rows.length],['sale','Available For Sale',by('sale').length],['rent','Available For Rent',by('rent').length],['player','Sold / Let To Players',rows.length-admin.length],['off','Off Market',by('off').length]];
 const lc=el('section','yp-week-card');lc.appendChild(el('h2','yp-week-title','Properties'));
 const chipRow=el('div','yp-mkt-chips');chips.forEach(c=>{const b=el('button','yp-mkt-chip',c[1]+' ('+c[2]+')');b.type='button';b.id='yp-mkt-chip-'+c[0];b.setAttribute('aria-pressed',String(ypMktView.chip===c[0]));b.addEventListener('click',()=>{ypMktView.chip=c[0];ypMktView.shown=30;chipRow.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));ypMktList(lc,ypMktView.rows);});chipRow.appendChild(b);});lc.appendChild(chipRow);
 const typeRow=el('div','yp-mkt-chips');typeRow.style.marginTop='8px';[['all','All Types',rows.length],...YP_MKT_TYPES.map(t=>[t,t,rows.filter(r=>r.type===t).length])].forEach(c=>{const b=el('button','yp-mkt-chip',c[1]+' ('+c[2]+')');b.type='button';b.id='yp-mkt-type-'+c[0];b.setAttribute('aria-pressed',String(ypMktView.type===c[0]));b.addEventListener('click',()=>{ypMktView.type=c[0];ypMktView.shown=30;typeRow.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));ypMktList(lc,ypMktView.rows);});typeRow.appendChild(b);});lc.appendChild(typeRow);
 const q=el('input','yp-mkt-search');q.type='search';q.id='yp-mkt-search';q.placeholder='Search By Property ID Or Area';q.value=ypMktView.q;q.addEventListener('input',()=>{ypMktView.q=q.value;ypMktView.shown=30;ypMktList(lc,rows);});lc.appendChild(q);
 const bulkBox=el('div','yp-mkt-bulk');bulkBox.id='yp-mkt-bulk';bulkBox.hidden=true;lc.appendChild(bulkBox);
 const listBox=el('div','yp-mkt-list');listBox.id='yp-mkt-list';lc.appendChild(listBox);ypMktView.rows=rows;ypMktView.card=lc;
 const pub=el('div','yp-mkt-pub');const n=ypMktDraftCount(m.draft);
 const pb=el('button','hwb','Publish Prices');pb.type='button';pb.id='yp-mkt-publish';pb.disabled=!n;pb.addEventListener('click',ypMktPublish);pub.append(pb,el('span','yp-listings-hint',ypMktView.msg||(n?n+(n===1?' Draft Change Not Published':' Draft Changes Not Published'):'No Draft Changes')));
 wrap.append(lc,pub);root.replaceChildren(wrap);ypMktList(lc,rows);root.scrollTop=keep;
}
function ypMktList(card,rows){
 const box=card.querySelector('#yp-mkt-list');if(!box)return;const v=ypMktView;const qq=v.q.trim().toLowerCase();
 let list=rows.filter(r=>(v.chip==='all'||(v.chip==='player'?!!r.player:(!r.player&&r.status===v.chip)))&&(v.type==='all'||r.type===v.type));
 if(qq)list=list.filter(r=>String(r.code).toLowerCase().includes(qq)||String(r.area).toLowerCase().includes(qq));
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
 const frag=document.createDocumentFragment();const bar=el('div','yp-mkt-selbar');bar.appendChild(el('p','yp-mkt-count',list.length+(list.length===1?' Property':' Properties')));
 const pickable=list.filter(r=>!r.player);const all=el('button','yp-mkt-chip','Select All Shown');all.type='button';all.id='yp-mkt-select-all';all.disabled=!pickable.length;all.addEventListener('click',()=>{pickable.forEach(r=>v.sel.add(r.id));v.bmsg='';ypMktList(card,rows);});bar.appendChild(all);frag.appendChild(bar);
 list.slice(0,v.shown).forEach(r=>frag.appendChild(ypMktRow(r)));
 if(list.length>v.shown){const more=el('button','hwx','Show More');more.type='button';more.id='yp-mkt-more';more.addEventListener('click',()=>{v.shown+=30;ypMktList(card,rows);});frag.appendChild(more);}
 box.replaceChildren(frag);ypMktBulkDraw(card,rows);
}
function ypMktRow(r){
 const m=ypMkt();const d=m.draft;const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
 const row=el('div','yp-mkt-row');row.dataset.id=r.id;
 const pick=el('label','yp-mkt-pick');if(!r.player){const cb=document.createElement('input');cb.type='checkbox';cb.id='yp-mkt-pick-'+String(r.id).slice(-8);cb.checked=ypMktView.sel.has(r.id);cb.setAttribute('aria-label','Select Property '+r.code);cb.addEventListener('change',()=>{if(cb.checked)ypMktView.sel.add(r.id);else ypMktView.sel.delete(r.id);ypMktView.bmsg='';ypMktBulkDraw(ypMktView.card,ypMktView.rows);});pick.appendChild(cb);}row.appendChild(pick);
 const info=el('div','yp-mkt-info');info.append(el('b','',r.code),el('span','',r.area+' · '+r.type+(r.player?(r.player==='let'?' · Let To A Player':' · Sold To A Player'):'')));
 const eff=ypMktEff(r);const changed=ypMktChange(r);if(changed)info.appendChild(el('span','yp-mkt-draft','Draft'));
 row.appendChild(info);
 if(r.player){row.appendChild(el('span','yp-mkt-note','Owned By A Player'));return row;}
 const seg=ypMktSegment(r.id,eff,k=>{if(k===r.status)delete d.st[r.id];else d.st[r.id]=k;ypMktSave();ypMktRender();},false);row.appendChild(seg);
 if(eff!=='off'){const sale=eff==='sale';const key=sale?'price':'rent';const lim=YP_MKT_LIMIT[key];
  const cur=d[key][r.id]!==undefined?d[key][r.id]:(sale?ypHomeSalePrice(r.id):ypHomeWeeklyRent(r.id));
  const f=el('label','yp-listings-field yp-mkt-field');f.appendChild(el('span','',sale?'Asking Price':'Weekly Rent'));
  const inp=document.createElement('input');inp.type='text';inp.inputMode='numeric';inp.pattern='[0-9]*';inp.className='yp-mkt-input';inp.id='yp-mkt-in-'+key+'-'+String(r.id).slice(-8);inp.value=String(Math.round(cur));inp.setAttribute('aria-label',sale?'Asking price in dollars':'Rent in dollars a week');
  const note=el('span','yp-mkt-hint','');
  inp.addEventListener('change',()=>{const n=Math.round(+String(inp.value).replace(/[^0-9.]/g,''));
   if(!(n>=lim[0]&&n<=lim[1])){note.textContent='Enter '+ypMktMoney(lim[0])+' To '+ypMktMoney(lim[1])+(sale?'':' A Week');note.className='yp-mkt-hint yp-mkt-bad';return;}
   const live=sale?ypHomeSalePrice(r.id):ypHomeWeeklyRent(r.id);const liveBase=m[key][r.id]>0?m[key][r.id]:live;
   if(n===Math.round(liveBase))delete d[key][r.id];else d[key][r.id]=n;ypMktSave();inp.value=String(n);note.textContent='Draft Saved';note.className='yp-mkt-hint yp-mkt-ok';
   const draft=ypMktChange(r);let tag=info.querySelector('.yp-mkt-draft');if(draft&&!tag)info.appendChild(el('span','yp-mkt-draft','Draft'));else if(!draft&&tag)tag.remove();
   const pub=ypMktView.root&&ypMktView.root.querySelector('#yp-mkt-publish');if(pub){const c=ypMktDraftCount(d);pub.disabled=!c;const hint=pub.parentNode.querySelector('.yp-listings-hint');if(hint)hint.textContent=c?c+(c===1?' Draft Change Not Published':' Draft Changes Not Published'):'No Draft Changes';}});
  f.append(inp,note);row.appendChild(f);}
 const tf=ypMktTypeField(r);const priceField=row.querySelector('.yp-mkt-field');
 if(priceField){priceField.replaceWith(tf);tf.appendChild(priceField);}else row.appendChild(tf);
 return row;
}
/* Bulk edit: tick properties (or Select All Shown after searching and picking a type), then change the type, status or price of all of them at once.
   Every change goes into the same draft as a single edit and goes live with Publish Prices. */
function ypMktPicked(){const v=ypMktView;return v.rows.filter(r=>!r.player&&v.sel.has(r.id));}
function ypMktBulkDraw(card,rows){
 const box=card&&card.querySelector('#yp-mkt-bulk');if(!box)return;const v=ypMktView;const list=ypMktPicked();const b=v.bulk;
 box.replaceChildren();box.hidden=!list.length;if(!list.length)return;
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
 const top=el('div','yp-mkt-bulk-top');const cnt=el('b','',list.length+' Selected');cnt.id='yp-mkt-sel-count';top.appendChild(cnt);
 const clr=el('button','yp-mkt-chip','Clear Selection');clr.type='button';clr.id='yp-mkt-clear';clr.addEventListener('click',()=>{v.sel.clear();v.bmsg='';ypMktList(card,rows);});top.appendChild(clr);box.appendChild(top);
 const field=(label,id,opts,val,on)=>{const f=el('label','yp-listings-field yp-mkt-field');f.appendChild(el('span','',label));const s=document.createElement('select');s.className='yp-mkt-input';s.id=id;opts.forEach(o=>{const x=document.createElement('option');x.value=o[0];x.textContent=o[1];s.appendChild(x);});s.value=val;s.addEventListener('change',()=>on(s.value));f.appendChild(s);return f;};
 const go=(text,id,fn)=>{const g=el('button','hwb',text);g.type='button';g.id=id;g.addEventListener('click',fn);return g;};
 const row=el('div','yp-mkt-bulk-row');
 const g1=el('div','yp-mkt-bulk-grp');g1.append(field('Type','yp-mkt-bulk-type',YP_MKT_TYPES.map(t=>[t,t]),b.type,x=>{b.type=x;}),go('Apply Type','yp-mkt-bulk-type-go',()=>ypMktBulkType(list)));
 const g2=el('div','yp-mkt-bulk-grp');g2.append(field('Status','yp-mkt-bulk-status',Object.keys(YP_MKT_LABEL).map(k=>[k,YP_MKT_LABEL[k]]),b.status,x=>{b.status=x;}),go('Apply Status','yp-mkt-bulk-status-go',()=>ypMktBulkStatus(list)));
 const g3=el('div','yp-mkt-bulk-grp');const amt=el('label','yp-listings-field yp-mkt-field');amt.appendChild(el('span','',b.method==='pct'?'Percent (Minus To Lower)':'Dollars'));
 const inp=document.createElement('input');inp.type='text';inp.inputMode='decimal';inp.className='yp-mkt-input';inp.id='yp-mkt-bulk-amt';inp.value=b.amt;inp.setAttribute('aria-label',b.method==='pct'?'Percent change':'Exact dollars');inp.addEventListener('input',()=>{b.amt=inp.value;});amt.appendChild(inp);
 g3.append(field('Change','yp-mkt-bulk-field',[['rent','Weekly Rent'],['price','Asking Price']],b.field,x=>{b.field=x;}),field('How','yp-mkt-bulk-method',[['pct','By Percent'],['exact','Set Exact Value']],b.method,x=>{b.method=x;ypMktBulkDraw(card,rows);}),amt,go('Apply Price','yp-mkt-bulk-price-go',()=>ypMktBulkPrice(list)));
 row.append(g1,g2,g3);box.appendChild(row);
 const note=el('p','yp-mkt-hint'+(v.bmsg&&v.bmsgBad?' yp-mkt-bad':' yp-mkt-ok'),v.bmsg||'Changes are drafts until you press Publish Prices.');note.id='yp-mkt-bulk-msg';box.appendChild(note);
}
function ypMktBulkDone(msg,bad){const v=ypMktView;v.msg='';v.bmsg=msg;v.bmsgBad=!!bad;ypMktSave();ypMktRender();}
function ypMktBulkType(list){const d=ypMkt().draft;const t=ypMktView.bulk.type;if(!YP_MKT_TYPES.includes(t))return;list.forEach(r=>{if(t===r.type)delete d.type[r.id];else d.type[r.id]=t;});ypMktBulkDone('Type Set To '+t+' For '+list.length+(list.length===1?' Property':' Properties')+'. Draft Saved.');}
function ypMktBulkStatus(list){const d=ypMkt().draft;const k=ypMktView.bulk.status;if(!YP_MKT_LABEL[k])return;list.forEach(r=>{if(k===r.status)delete d.st[r.id];else d.st[r.id]=k;});ypMktBulkDone('Status Set To '+YP_MKT_LABEL[k]+' For '+list.length+(list.length===1?' Property':' Properties')+'. Draft Saved.');}
/* Price: percent change or exact value on the weekly rent of the selected rentals, or the asking price of the selected sales (the same limits and draft rules as a single edit). */
function ypMktBulkPrice(list){
 const m=ypMkt();const d=m.draft;const b=ypMktView.bulk;const sale=b.field==='price';const key=sale?'price':'rent';const lim=YP_MKT_LIMIT[key];const pct=b.method==='pct';
 const x=parseFloat(String(b.amt).replace(/[^0-9.\-]/g,''));
 if(!Number.isFinite(x)||(pct?(x===0||x<=-100):x<=0)){ypMktBulkDone(pct?'Enter A Percent, Like 10 Or -10.':'Enter A Dollar Amount.',true);return;}
 let done=0,skip=0,held=0;
 list.forEach(r=>{if(ypMktEff(r)!==(sale?'sale':'rent')){skip++;return;}
  const cur=d[key][r.id]!==undefined?d[key][r.id]:(sale?ypHomeSalePrice(r.id):ypHomeWeeklyRent(r.id));
  let n=Math.round(pct?cur*(1+x/100):x);const c=Math.min(lim[1],Math.max(lim[0],n));if(c!==n)held++;n=c;
  const live=sale?ypHomeSalePrice(r.id):ypHomeWeeklyRent(r.id);const liveBase=m[key][r.id]>0?m[key][r.id]:live;
  if(n===Math.round(liveBase))delete d[key][r.id];else d[key][r.id]=n;done++;});
 const what=sale?'Asking Price':'Weekly Rent';
 ypMktBulkDone(done?what+' Changed For '+done+(done===1?' Property':' Properties')+'. Draft Saved.'+(skip?' '+skip+' Skipped, Not '+(sale?'For Sale':'For Rent')+'.':'')+(held?' '+held+' Held At The Limit.':''):'Nothing Changed. None Of The Selected Properties Are '+(sale?'For Sale':'For Rent')+'.',!done);
}
/* Type picker: the same field box as Asking Price, with a dropdown of the six property types. Draft until Publish Prices. */
function ypMktTypeField(r){
 const m=ypMkt();const d=m.draft;const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
 const box=el('div','');
 const f=el('label','yp-listings-field yp-mkt-field');f.appendChild(el('span','','Type'));
 const sel=document.createElement('select');sel.className='yp-mkt-input';sel.id='yp-mkt-in-type-'+String(r.id).slice(-8);sel.setAttribute('aria-label','Property Type');
 YP_MKT_TYPES.forEach(t=>{const o=document.createElement('option');o.value=t;o.textContent=t;sel.appendChild(o);});
 sel.value=d.type[r.id]!==undefined?d.type[r.id]:r.type;
 sel.addEventListener('change',()=>{const t=sel.value;if(!YP_MKT_TYPES.includes(t))return;if(t===r.type)delete d.type[r.id];else d.type[r.id]=t;ypMktSave();ypMktRender();});
 f.appendChild(sel);box.appendChild(f);return box;
}
/* Publish: draft statuses, asking prices and rents go live in the game market. */
function ypMktPublish(){const m=ypMkt();const d=m.draft;let n=0;
 Object.keys(d.st).forEach(id=>{m.st[id]=d.st[id];n++;});Object.keys(d.type).forEach(id=>{m.type[id]=d.type[id];n++;});['price','rent'].forEach(key=>Object.keys(d[key]).forEach(id=>{m[key][id]=d[key][id];n++;}));
 m.draft={st:{},price:{},rent:{},type:{}};m.pub=Date.now();
 if(window.parent!==window){let tok='';try{tok=sessionStorage.getItem('yd.token')||'';}catch(e){}if(tok){const m2=ypMkt();window.ypMktSaveCloud(tok,{st:m2.st,price:m2.price,rent:m2.rent,board:m2.board||{},living:m2.living||{}}).then(()=>{ypMktView.msg+=' And Saved For Every Player.';ypMktRender();},e=>{ypMktView.msg='Saved On This Device Only. Not Saved For Every Player: '+(e.message||'Try again');ypMktRender();});}}ypMktView.sel.clear();ypMktView.bmsg='';ypMktSave();ypMktView.msg='Published '+n+(n===1?' Change':' Changes')+' To The Live Market';
 if(typeof ypRefreshBuildingTypes==='function')ypRefreshBuildingTypes();if(typeof ypRunSearch==='function')ypRunSearch();ypMktRender();}
document.addEventListener('yp-codes',()=>{const r=ypMktView.root;if(r&&r.isConnected&&!window.__ypMktBusy){window.__ypMktBusy=1;setTimeout(()=>{window.__ypMktBusy=0;const act=r.ownerDocument.activeElement;if(r.isConnected&&!act?.classList?.contains('yp-mkt-input'))ypMktRender();},400);}});
/* ---- Admin dashboard data (admin.html) ----
   One plain snapshot of this device's player save, read by the dashboard's data layer. Later a server can return the same shape for every player. */
function ypAdminPlayerData(){
 const g=typeof G!=='undefined'&&G?G:null;const read=(fn,fb)=>{try{return typeof fn==='function'?fn():fb;}catch(e){return fb;}};
 const overdue=read(typeof ypBillsOverdueOccurrences==='function'?ypBillsOverdueOccurrences:null,[]).map(b=>({id:b.id,name:b.name,amount:+b.amount||0,date:b.occDate}));
 const label=id=>{try{return ypPublicCode(id);}catch(e){return String(id);}};
 const area=id=>{try{return ypOfficialSuburb(id)||'';}catch(e){return '';}};
 return {
  started:!!(g&&g.started),name:g&&(g.username||g.nick)||'',week:g?g.week|0:0,cash:g?+g.cash||0:0,last:g?+g.last||0:0,housing:g&&g.housing||'',
  lease:g&&g.lease?{rent:+g.lease.rent||0,start:g.lease.start|0,end:g.lease.end|0,m2m:!!g.lease.m2m}:null,
  income:g&&g.income?{amt:+g.income.amt||0,freq:g.income.freq||''}:null,vehicles:g&&Array.isArray(g.vehicles)?g.vehicles.length:0,
  notifs:g&&Array.isArray(g.notifs)?g.notifs.slice(0,30).map(n=>({msg:String(n.msg||''),at:+n.t||0,week:n.w|0,type:n.type||''})):[],
  buys:Object.values(read(ypReadBuys,{buys:{}}).buys||{}).map(r=>({id:r.id,code:label(r.id),area:area(r.id),status:r.status||'',ask:+r.ask||0,lastOffer:+r.lastOffer||0,agreed:+r.agreed||0,endedAt:+r.endedAt||0})),
  rentals:(read(ypReadStock,{rentals:[]}).rentals||[]).filter(r=>r&&r.status&&r.status!=='available').map(r=>({id:r.footprintId||r.id,code:label(r.footprintId||r.id),area:area(r.footprintId||r.id),status:r.status,rent:+r.rent||+r.weeklyRent||0})),
  history:(read(ypReadHistory,{events:[]}).events||[]).slice(-60).map(e=>({id:e.propertyId,code:label(e.propertyId),kind:e.kind,text:e.text||'',reason:e.reason||'',at:+e.at||0})),
  overdue
 };
}

/* Index the map buildings used to identify land pictures. Same result as the original lookup,
   without scanning every building for each house. */
(function(){
 if(typeof ypBuildingTone!=='function')return;
 let index=null,last=null,len=-1;
 ypBuildingTone=function(x,id){
  if(x&&typeof x==='object'){const p=x.properties||x;if(p.tone)return String(p.tone);}
  const fs=window.__ygParts&&window.__ygParts.adopted&&window.__ygParts.adopted.features||[];
  if(!id)return '';
  if(!index||fs!==last||fs.length!==len){
   index=new Map();last=fs;len=fs.length;
   for(const f of fs){if(f&&f.properties){const k=String(f.properties.gameId);if(!index.has(k))index.set(k,f);}}
  }
  const f=index.get(id);
  return f?String(f.properties.tone||''):'';
 };
})();
