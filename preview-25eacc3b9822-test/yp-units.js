/* Unit blocks: property types from open address data (Bundaberg Regional).
   Units in a block are separate properties: id = <block gameId>[~<block letter>]-u<unit number>.
   Data: data/unit-blocks.json, built from QLD address points and cadastre (CC BY 4.0). */
const YPU={blocks:new Map(),cx:new Map(),sp:{},villas:new Set(),ready:false,units:new Map(),byId:new Map(),view:{on:false}};
YPU.readyP=fetch('data/unit-blocks.json?v=units2').then(r=>r.json()).then(j=>{
  const b=j.b||{};YPU.sp=j.sp||{};
  for(const key in b){const v=b[key];const hash=key.indexOf('#');const rec={key,gid12:key.slice(0,12),split:hash>0?key.slice(hash+1):'',t:v[0],n:v[1]|0,lv:Math.max(1,v[2]|0),fl:v[3]|0,cx:v[4]|0,blk:v[5]|0};ypuNormalise(rec,rec.n,rec.lv,false);
    YPU.blocks.set(key,rec);
    if(!rec.split){YPU.blocks.set(rec.gid12,rec);}else{const l=YPU.blocks.get(rec.gid12+'#')||[];l.push(rec);YPU.blocks.set(rec.gid12+'#',l);}
    if(rec.t==='U'){const l=YPU.cx.get(rec.cx)||[];l.push(rec);YPU.cx.set(rec.cx,l);}}
  YPU.cx.forEach(l=>l.sort((a,b)=>(a.blk-b.blk)||(a.split<b.split?-1:1)));
}).catch(e=>console.warn('unit-blocks',e)).finally(()=>{YPU.ready=true;});
/* Villa buildings: keys listed in data/villas.json. They are T records shown as Villa. */
const YPU_VILLAS_P=fetch('data/villas.json?v=villas1').then(r=>r.json()).then(j=>{(j.keys||[]).forEach(k=>YPU.villas.add(String(k)));}).catch(e=>console.warn('villas',e));
/* Property fixes made in the admin dashboard. Published fixes: data/property-fixes.json. Live fixes for every player: the server (yp-cloud.js). The admin dashboard once kept fixes on one device (localStorage yp.propertyFixes.v1); it now uploads those to the server once and clears them.
   Shape: {v:1,b:{<building key>:{type,n,lv}},beds:{<property id>:bedrooms}}. type is House, Unit, Apartment, Townhouse, Villa or Commercial.
   They are applied to the building data before the map reads it, so the map, popups and cards all use the fixed values. */
const YPU_FIX_KEY='yp.propertyFixes.v1';
const YPU_TYPES=['House','Unit','Apartment','Townhouse','Villa','Commercial'];
const YPU_FIX={pub:{v:1,b:{},beds:{}},orig:new Map()};
const YPU_FIX_P=Promise.all([fetch('data/property-fixes.json?v=fixes1').then(r=>r.ok?r.json():null).then(j=>{if(j&&j.b)YPU_FIX.pub={v:1,b:j.b||{},beds:j.beds||{}};}).catch(()=>{}),window.ypCloudFixesP||null]);
function ypuFixesLocal(){try{const o=JSON.parse(localStorage.getItem(YPU_FIX_KEY)||'null');if(o&&o.v===1)return {v:1,b:o.b||{},beds:o.beds||{}};}catch(e){}return {v:1,b:{},beds:{}};}
/* Live fixes from the server (yp-cloud.js) sit on top of the published file. */
function ypuFixesCloud(){try{return typeof window.ypCloudFixesCache==='function'?window.ypCloudFixesCache():{v:1,b:{},beds:{}};}catch(e){return {v:1,b:{},beds:{}};}}
function ypuFixes(){const p=YPU_FIX.pub,c=ypuFixesCloud();return {v:1,b:Object.assign({},p.b,c.b),beds:Object.assign({},p.beds,c.beds)};}
/* The fixes saved on this device by the older admin, cleared once the admin has uploaded them. */
function ypuClearLocalFixes(){try{localStorage.removeItem(YPU_FIX_KEY);return true;}catch(e){return false;}}
/* For the admin dashboard: the given server fixes after one change (fix null removes it, beds 0 removes a bedroom fix). */
function ypuNextFixes(base,key,fix,beds){const c=base||{};const o={v:1,b:Object.assign({},c.b),beds:Object.assign({},c.beds)};if(key){if(fix)o.b[key]=fix;else delete o.b[key];}Object.keys(beds||{}).forEach(id=>{const n=+beds[id];if(n>0)o.beds[id]=n;else delete o.beds[id];});return o;}
function ypuFixBeds(id){const n=+ypuFixes().beds[String(id||'')];return n>0?n:0;}
function ypuTypeOf(rec,id){const ov=id&&typeof ypTypeOverride==='function'?ypTypeOverride(id):'';if(ov)return ov;if(!rec)return 'House';if(rec.t==='U')return ypuKindLabel(rec);if(rec.t==='C')return 'Commercial';return ypuIsVilla(rec)?'Villa':'Townhouse';}
/* Put one building back to its data-file record, then apply its fix. */
function ypuApplyFix(key){
  if(!YPU_FIX.orig.has(key))YPU_FIX.orig.set(key,YPU.blocks.get(key)||null);
  const base=YPU_FIX.orig.get(key);const fix=ypuFixes().b[key];const old=YPU.blocks.get(key);
  if(old&&old.t==='U'){const l=YPU.cx.get(old.cx);if(l){const i=l.indexOf(old);if(i>=0)l.splice(i,1);}}
  YPU.blocks.delete(key);if(base)YPU.villas.delete(key);
  for(const k of [...YPU.units.keys()])if(k.startsWith(key+'|'))YPU.units.delete(k);
  let rec=base?Object.assign({},base):null;
  if(fix&&YPU_TYPES.includes(fix.type)){
    if(fix.type==='House')rec=null;
    else{const t=fix.type==='Commercial'?'C':fix.type==='Townhouse'||fix.type==='Villa'?'T':'U';
      rec=Object.assign(rec||{key,gid12:key,split:'',fl:0,cx:-(ypuHash(key)%1000000)-1,blk:0},{t});
      const nn=Math.max(1,fix.n|0||rec.n|0||1);
      let lv=Math.max(1,fix.lv|0||rec.lv|0||1);if(fix.type==='Apartment')lv=Math.max(3,lv);if(fix.type==='Unit')lv=Math.min(2,lv);ypuNormalise(rec,nn,lv,true);
      if(fix.type==='Villa')YPU.villas.add(key);else YPU.villas.delete(key);}}
  else if(YPU.villasBase&&YPU.villasBase.has(key))YPU.villas.add(key);
  if(rec){YPU.blocks.set(key,rec);if(rec.t==='U'){const l=YPU.cx.get(rec.cx)||[];l.push(rec);l.sort((a,b)=>(a.blk-b.blk)||(a.split<b.split?-1:1));YPU.cx.set(rec.cx,l);}}
  for(const [id,u] of [...YPU.byId])if(u.rec&&u.rec.key===key)YPU.byId.delete(id);
}
YPU.readyP=Promise.all([YPU.readyP,YPU_VILLAS_P,YPU_FIX_P]).then(()=>{YPU.villasBase=new Set(YPU.villas);Object.keys(ypuFixes().b).forEach(ypuApplyFix);});
function ypuHash(s){let h=2166136261;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function ypuRnd(s){return ypuHash(s)/4294967296;}
function ypuLetter(i){return i<26?String.fromCharCode(65+i):ypuLetter(Math.floor(i/26)-1)+String.fromCharCode(65+i%26);}
function ypuComplex(rec){const l=rec&&rec.t==='U'?YPU.cx.get(rec.cx):null;return l&&l.length?l:[rec];}
function ypuBlockLetter(rec){const l=ypuComplex(rec);return l.length>1?ypuLetter(l.indexOf(rec)):'';}
const YPU_NAME_A=['Marlinvale','Sandpiper','Driftwood','Seabreeze','Kestrel','Banksia','Saltbush','Pelican','Jacaranda','Wavecrest','Bluewater','Frangipani','Moonstone','Seaspray','Gullwing','Sunbird','Reefside','Palmcrest','Ironbark','Lorikeet','Brolga','Tidewater','Silvergull','Shellgrit'];
const YPU_NAME_B=['Court','Place','Gardens','Terraces','Residences','Lodge','Rise','Views','Mews','Apartments'];
const YPU_AGENTS=['Maren Holt','Tobias Wren','Ilse Varga','Dane Corley','Priya Nandakumar','Hollis Grant','Josie Pike','Rafe Lindqvist','Noor Abbasi','Callum Reay'];
function ypuName(rec){const l=ypuComplex(rec);const seed=l.map(r=>r.key).sort()[0];const h=ypuHash(seed);return YPU_NAME_A[h%YPU_NAME_A.length]+' '+YPU_NAME_B[(h>>>8)%YPU_NAME_B.length];}
function ypuTitle(rec){const L=ypuBlockLetter(rec);return ypuName(rec)+(L?', Block '+L:'');}
function ypuLevelName(li){return li?'Level '+li:'Ground Level';}
/* Full gameId of a block, from the loaded map features (the data file keeps a 12-character prefix). */
function ypuFullGid(rec,hint){if(hint&&String(hint).slice(4,16)===rec.gid12)return String(hint);try{const f=(window.__ygParts&&window.__ygParts.adopted.features||[]).find(x=>x.properties&&String(x.properties.gameId).slice(4,16)===rec.gid12);if(f)return String(f.properties.gameId);}catch(e){}return 'ypb-'+rec.gid12;}
/* Building sizes follow the seven building photos (images/buildings). Each photo has one profile: levels, total units and where the homes sit.
   ypuProfileFor picks the profile that fits a building's levels and units best; that one choice sets the numbers, the units table and the photo.
   - 3 levels = walk-up (2 a level), 4 = low block (4 a level), 5 = glass block (2 a level), 6 or more levels, or more than 40 units, = tower (8 a level).
   - 1 or 2 units on 1 level = brick duplex, 3 or more units = villa row (5 homes), 2 homes of 2 levels = townhouses. Low buildings keep every home on the ground.
   - A building fixed in the admin keeps exactly the Total Units and Levels typed there, spread evenly over its levels; its photo comes from the same profiles. */
const YPU_PROFILES={
  walkup:{pic:'walkup-3-level',lv:3,per:2,n:6},
  block:{pic:'apartment-block-5-level',lv:4,per:4,n:16},
  glass:{pic:'coastal-glass-apartments',lv:5,per:2,n:10},
  tower:{pic:'high-rise-tower',lv:16,per:8,n:128},
  townhouse:{pic:'new-duplex-townhouse',lv:2,per:2,n:2,ground:true},
  duplex:{pic:'old-brick-duplex',lv:1,per:2,n:2,ground:true},
  villa:{pic:'villa-row',lv:1,per:5,n:5,ground:true}};
function ypuProfileFor(lv,n){
  lv=Math.max(1,lv|0);n=Math.max(0,n|0);const P=YPU_PROFILES;
  if(lv>=3){if(lv>=6||n>40)return P.tower;return [P.walkup,P.block,P.glass].reduce((a,b)=>Math.abs(b.lv-lv)*100+Math.abs(b.n-n)<Math.abs(a.lv-lv)*100+Math.abs(a.n-n)?b:a);}
  return n>=3?P.villa:lv>=2?P.townhouse:P.duplex;}
function ypuNormalise(rec,n,lv,fixed){
  n=Math.max(1,n|0);lv=Math.max(1,lv|0);rec.fixed=!!fixed;rec.plan=null;
  if(rec.t!=='U'){rec.n=n;rec.lv=lv;rec.per=0;return rec;}
  if(fixed){if(lv<=2)lv=Math.min(lv,n);else{lv=Math.min(lv,40,Math.max(3,n));n=Math.max(n,lv);}rec.n=n;rec.lv=lv;rec.per=Math.ceil(n/lv);return rec;}
  const P=ypuProfileFor(lv,n);rec.n=P.n;rec.lv=P.lv;rec.per=P.per;return rec;}
/* The units of one building as {li,k}: level and place on the level. Fixed buildings spread evenly over their levels; low photo buildings keep every home on the ground. */
function ypuPlan(rec){
  if(rec.plan)return rec.plan;const lv=rec.lv,n=rec.n,items=[];
  if(rec.fixed){for(let li=0;li<lv;li++){const c=Math.floor(n/lv)+(li<n%lv?1:0);for(let k=0;k<c;k++)items.push({li,k});}}
  else if(lv<=2){for(let k=0;k<n;k++)items.push({li:0,k});}
  else for(let li=0;li<lv;li++)for(let k=0;k<rec.per;k++)items.push({li,k});
  rec.plan=items;return items;}
function ypuUnitLabel(li,k,num,multi){return !multi&&!li?'G'+String(k+1).padStart(2,'0'):num;}
function ypuMakeUnit(rec,gid,id,num,label,li){
  const rb=ypuRnd(id+'|b');const u={id,num,label,li,level:ypuLevelName(li),beds:ypuFixBeds(id)||(rb<0.2?1:rb<0.75?2:3),block:gid,rec};
  u.code='V';return u;}
function ypuNumOf(rec,it,i,off,multi){return multi?String(off+i+1):String(it.li?it.li*100+it.k+1:it.k+1);}
function ypuUnitsOf(rec,gid){
  const ck=rec.key+'|'+gid;if(YPU.units.has(ck))return YPU.units.get(ck);
  const l=ypuComplex(rec);const multi=l.length>1;let off=0;for(const r of l){if(r===rec)break;off+=r.n;}
  const out=ypuPlan(rec).map((it,i)=>{const num=ypuNumOf(rec,it,i,off,multi);const id=gid+(rec.split?'~'+rec.split:'')+'-u'+num;
    const u=ypuMakeUnit(rec,gid,id,num,ypuUnitLabel(it.li,it.k,num,multi),it.li);YPU.byId.set(id,u);return u;});
  YPU.units.set(ck,out);return out;}
/* A saved unit id the building no longer has (its building changed size): the player keeps that home, set in the same place as a unit that exists now. Its id, bedrooms and status stay its own. */
function ypuLegacyUnit(rec,gid,id,num){
  const us=ypuUnitsOf(rec,gid);if(!us.length)return null;const t=us[((parseInt(num,10)||1)-1)%us.length];
  const u=ypuMakeUnit(rec,gid,id,t.num,t.label,t.li);YPU.byId.set(id,u);return u;}
function ypuAptTarget(rec){return rec.n;}
function ypuParse(id){const m=/^(ypb-[0-9a-f]+)(?:~([A-Z]+))?-u(\d+)$/.exec(String(id||''));return m?{gid:m[1],split:m[2]||'',num:m[3]}:null;}
function ypUnitOf(id){
  if(!id)return null;id=String(id);const hit=YPU.byId.get(id);if(hit)return hit;
  const p=ypuParse(id);if(!p||!YPU.ready)return null;const rec=YPU.blocks.get(p.gid.slice(4,16)+(p.split?'#'+p.split:''));
  if(!rec||rec.t!=='U')return null;ypuUnitsOf(rec,p.gid);return YPU.byId.get(id)||ypuLegacyUnit(rec,p.gid,id,p.num);}
function ypUnitBlockId(id){const u=ypUnitOf(id);return u?u.block:'';}
function ypuBlockGeometry(rec,gid){if(rec.split&&YPU.sp[rec.key])return {type:'Polygon',coordinates:[YPU.sp[rec.key]]};try{const f=(window.__ygParts&&window.__ygParts.adopted.features||[]).find(x=>x.properties&&String(x.properties.gameId)===gid);if(f)return f.geometry;}catch(e){}return null;}
function ypUnitBlockGeometry(id){const u=ypUnitOf(id);return u?ypuBlockGeometry(u.rec,u.block):null;}
/* Price factor against a house in the same suburb: units sell and rent for less, higher floors a little more. */
function ypUnitFactor(id,kind){
  const u=ypUnitOf(id);if(u)return kind==='rent'?0.88*(1+0.01*u.li):0.8*(1+0.015*u.li);
  const s=String(id||'');if(s.startsWith('ypb-')&&YPU.ready){const r=YPU.blocks.get(s.slice(4,16));if(r&&r.t==='T')return kind==='rent'?0.95:0.9;}
  return 1;}
function ypuMoney(n){return '$'+Math.round(+n||0).toLocaleString('en-AU');}
function ypuK(n){return '$'+Math.round((+n||0)/1000)+'k';}
const YPU_STATUS={S:'For Sale',L:'For Rent',M:'Room Share',V:'Vacant',R:'Rented',O:'Owner Occupied'};
const YPU_CLS={S:'sale',L:'rent',M:'share',V:'vacant',R:'rented',O:'owner'};
function ypuState(u){
  let rec=null;try{rec=typeof ypBuyFor==='function'?ypBuyFor(u.id):null;}catch(e){}
  const st=rec&&rec.status||'';const yours=st==='owned'||st==='contract';
  const value=ypHomeSalePrice(u.id);const rent=ypHomeWeeklyRent(u.id);
  let ask=value;try{if(typeof ypListingSalePrice==='function')ask=ypListingSalePrice(u.id,null,rec);}catch(e){}
  const share=Math.round(rent*0.45/5)*5;
  const code=yours?'Y':u.code;
  let status=YPU_STATUS[u.code];if(yours){try{status=st==='owned'&&typeof ypOwnOccupancy==='function'?(ypOwnOccupancy(rec)||'Owned'):'Awaiting Settlement';}catch(e){status='Owned';}}
  return {rec,st,yours,value,rent,ask,share,code,status,offer:!!rec&&['negotiating','finance-choice','finance-pending','approved','declined'].includes(st)};}
function ypuPrice(u,s){return s.yours?ypuMoney(s.rec&&+s.rec.agreed||s.value):u.code==='S'?ypuMoney(s.ask):u.code==='L'||u.code==='R'?ypuMoney(s.rent)+' a week':u.code==='M'?ypuMoney(s.share)+' a week':ypuMoney(s.value);}
function ypuEsc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
function ypuPill(u,s){return s.yours?'<span class="ub-pill ub-p-yours">Yours</span>':'<span class="ub-pill ub-p-'+YPU_CLS[u.code]+'">'+YPU_STATUS[u.code]+'</span>'+(s.offer?'<span class="ub-pill ub-p-yours">Your Offer</span>':'');}
function ypuCode(u){let c='';try{c=ypPublicCode(u.id);}catch(e){}return /^[A-Z]{3}-\d{4}/.test(c)?c:'Loading…';}
const YPU_MARK='<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><rect x="9" y="5.5" width="22" height="37" rx="2.4" fill="#1557c0"/><rect x="9" y="5.5" width="22" height="6" rx="2.4" fill="#0b2545"/><g fill="#fff"><rect x="13" y="15" width="5" height="5" rx=".8"/><rect x="22" y="15" width="5" height="5" rx=".8"/><rect x="13" y="23" width="5" height="5" rx=".8"/><rect x="22" y="23" width="5" height="5" rx=".8"/><rect x="13" y="31" width="5" height="5" rx=".8"/><rect x="18.6" y="34" width="5" height="8.5" rx="1"/></g><circle cx="37" cy="31.4" r="6.4" fill="#ff6a00"/><circle cx="37" cy="31.4" r="2.2" fill="#fff"/><path d="M37 37.8v7.4M37 41.6h3.4M37 44.6h2.4" fill="none" stroke="#b8410a" stroke-width="2.6" stroke-linecap="round"/></svg>';
function ypuCss(){if(document.getElementById('ub-css'))return;const s=document.createElement('style');s.id='ub-css';s.textContent=YPU_CSS;document.head.appendChild(s);}
const YPU_CSS=`
.ub{text-align:left;font-family:Inter,system-ui,sans-serif;color:#14213d}
.ub *{box-sizing:border-box}
.ub-ov{position:fixed;top:0;left:0;right:0;height:100dvh;z-index:48;display:flex;justify-content:center;font-family:Inter,system-ui,sans-serif}
.ub-ov .card{background:#fff;border-radius:24px;width:min(440px,100%);padding:0 22px 22px;box-shadow:0 20px 50px rgba(0,0,0,.35);display:flex;flex-direction:column;overflow:hidden;margin:0;pointer-events:auto}
.ub-a{align-items:flex-end;padding:0 16px 108px;pointer-events:none}
.ub-a.dim{background:rgba(11,37,69,.28)}
.ub-a.tall .card{height:calc(100dvh - 232px)}
.ub-b{align-items:flex-end;padding:0 16px 108px;pointer-events:none;background:rgba(11,37,69,.10)}
.ub-ov .yp-card-head{min-height:48px;height:48px;flex:none}
.ub-ov .yp-step-body{flex:1 1 auto;min-height:0;overflow:hidden}
.ub-ov .yp-step-foot,#ub-b-card .yp-step-foot{flex:none;display:flex;flex-direction:column;background:#fff;padding-top:6px}
.ub-ov .yp-step-foot .hwb,.ub-ov .yp-step-foot .hwx,#ub-b-card .yp-step-foot .hwx{appearance:none;display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;height:48px;margin-top:8px;border-radius:999px;font:700 16px Inter,system-ui,sans-serif;padding:0 16px}
.ub-ov .yp-step-foot .hwb{border:0;background:radial-gradient(120% 160% at 85% 0%,#1a6fff 0%,#0a3fb0 55%,#0b2545 100%);color:#fff}
.ub-ov .yp-step-foot .hwb.or{background:#b8410a}
.ub-ov .yp-step-foot .hwx,#ub-b-card .yp-step-foot .hwx{border:2px solid #0a3a8c;background:#fff;color:#0a3a8c}
.ub-back{grid-column:1;grid-row:1;justify-self:start;z-index:2;width:36px;height:36px;border:0;background:transparent;color:#fff;font:700 26px/1 Inter,system-ui,sans-serif;padding:0;display:flex;align-items:center;justify-content:center}
.ub-ov .yp-own-head-label{margin:6px 0 6px}
.ub-ov .yp-own-card{padding:8px 12px 8px}
.ub-ov .yp-own-card + .yp-own-head-label{margin-top:12px}
.ub-pill{display:inline-flex;align-items:center;white-space:nowrap;padding:3px 9px;border-radius:999px;font:700 11px/1.2 Inter,system-ui,sans-serif;border:1px solid transparent}
.ub-p-sale{background:#b8410a;color:#fff}
.ub-p-rent{background:#1e40af;color:#fff}
.ub-p-share{background:#e8eef7;color:#0a3a8c;border-color:rgba(10,58,140,.28)}
.ub-p-rented{background:#fff;color:#0b2545;border-color:#0b2545}
.ub-p-owner{background:#e3e8f0;color:#3d4a63}
.ub-p-vacant{background:#fff;color:#b8410a;border-color:#ff8a33}
.ub-p-yours{background:#0b2545;color:#fff}
.ub-chips{display:flex;gap:6px;margin:0 0 10px}
.ub-chip{appearance:none;display:inline-flex;align-items:center;gap:4px;height:36px;padding:0 9px;border-radius:999px;border:1.5px solid rgba(20,33,61,.16);background:#fff;color:#0b2545;font:600 12.5px Inter,system-ui,sans-serif;white-space:nowrap}
.ub-chip i{font-style:normal;font-weight:700;font-size:11px;min-width:19px;height:19px;padding:0 4px;border-radius:999px;background:#e8eef7;color:#0a3a8c;display:inline-flex;align-items:center;justify-content:center}
.ub-chip.on{background:#1e40af;border-color:#1e40af;color:#fff}
.ub-chip.on i{background:rgba(255,255,255,.22);color:#fff}
.ub-sorthead{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:2px 0 6px}
.ub-sorthead .yp-own-head-label{margin:0}
.ub-sorthead a{font:600 12.5px/1.3 Inter,system-ui,sans-serif;color:#1a5fd6;text-decoration:underline}
.ub-hint{margin:0 0 8px;font:500 12px/1.3 Inter,system-ui,sans-serif;color:#5a6780}
.ub-rows{display:flex;flex-direction:column}
.ub-row{position:relative;display:flex;align-items:center;gap:8px;min-height:56px;padding:7px 0;border-top:1px solid rgba(20,33,61,.08)}
.ub-row:first-child{border-top:0}
.ub-l{flex:1;min-width:0}
.ub-id{font:700 14px/1.3 Inter,system-ui,sans-serif;color:#14213d;white-space:nowrap}
.ub-id span{font-weight:600;color:#3d4a63}
.ub-meta{margin-top:1px;font:500 12px/1.3 Inter,system-ui,sans-serif;color:#5a6780;white-space:nowrap}
.ub-r{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:3px}
.ub-amt{font:700 14.5px/1.2 Inter,system-ui,sans-serif;color:#14213d;font-variant-numeric:tabular-nums;white-space:nowrap}
.ub-pl{display:flex;gap:4px}
.ub-go{flex:none;width:12px;font:500 24px/1 Inter,system-ui,sans-serif;color:#14213d;text-align:right}
.ub-more{display:inline-block;margin:10px 0 0;font:700 14px/1.3 Inter,system-ui,sans-serif;color:#1a5fd6;text-decoration:underline}
.ub-chip i{background:transparent!important;min-width:0!important;height:auto!important;padding:0!important;font-size:12.5px!important;color:#1e40af!important}
.ub-chip.on i{color:#fff!important;opacity:.9}
.ub-chip{padding:0 10px;gap:5px}
.ub-chips{gap:5px}.ub-chip{padding:0 8px!important}

.ub-row{cursor:pointer}
.ub-blocks{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}
.ub-blocks button{appearance:none;height:32px;padding:0 12px;border-radius:999px;border:1.5px solid rgba(20,33,61,.16);background:#fff;color:#0b2545;font:600 12.5px Inter,system-ui,sans-serif}
.ub-blocks button.on{background:#0b2545;border-color:#0b2545;color:#fff}
.ub-empty{margin:8px 0;font:500 14px/1.4 Inter,system-ui,sans-serif;color:#5a6780}
#ub-b-card .ub-cta{display:flex;flex-direction:column;margin:14px 0 2px}
#ub-b-card .ub-cta .hwb{appearance:none;display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;height:48px;border-radius:999px;border:0;font:700 16px Inter,system-ui,sans-serif;padding:0 16px;background:radial-gradient(120% 160% at 85% 0%,#1a6fff 0%,#0a3fb0 55%,#0b2545 100%);color:#fff;cursor:pointer}
#ub-b-card .ub-cta .hwb[disabled]{opacity:.5}
#ub-b-card .ub-cta .ub-note{margin:8px 0 0;font:500 12.5px/1.4 Inter,system-ui,sans-serif;color:#5a6780}
#ub-b-card .ub-src{margin:12px 0 0;font:500 11px/1.4 Inter,system-ui,sans-serif;color:#8a97ad}
/* Drawn building picture as the card header: fades into white, with a small pill tag and the card's own close button. */
.yp-bldg-head{position:relative;display:block;overflow:hidden;background:#dcebf8;aspect-ratio:16/9;flex:none}
.yp-bldg-head img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 50%}
.yp-bldg-head::after{content:"";position:absolute;left:0;right:0;bottom:0;height:46%;background:linear-gradient(to bottom,rgba(255,255,255,0) 0%,rgba(255,255,255,.72) 58%,#fff 100%);pointer-events:none;z-index:1}
.yp-bldg-tag{position:absolute;top:14px;left:14px;z-index:2;display:inline-flex;align-items:center;padding:6px 12px;border-radius:999px;background:#fff;color:#1e40af;font:700 11px/1.2 Inter,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;box-shadow:0 2px 8px rgba(11,37,69,.14)}
.yp-bldg-head .yp-x{appearance:none;-webkit-appearance:none;position:absolute;top:12px;right:12px;z-index:3;width:36px;height:36px;padding:0;margin:0;border:0;border-radius:50%;background:#fff;color:#1e40af;box-shadow:0 2px 8px rgba(11,37,69,.18);display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:0;line-height:0;overflow:hidden}
.yp-bldg-head .yp-x::before,.yp-bldg-head .yp-x::after{content:"";position:absolute;width:15px;height:2.4px;border-radius:2px;background:currentColor}
.yp-bldg-head .yp-x::before{transform:rotate(45deg)}
.yp-bldg-head .yp-x::after{transform:rotate(-45deg)}
/* Unit block summary card (map popup) */
#yp-unit-pop .card>.yp-bldg-head{margin:0 -22px}
#yp-unit-pop .yp-bldg-head+.yp-card-head{background:none;color:#1e40af;height:auto;min-height:0;margin:2px 0 6px;padding:0}
#yp-unit-pop .yp-bldg-head+.yp-card-head .yp-card-titles{padding:0;text-align:left}
#yp-unit-pop .yp-bldg-head+.yp-card-head h2{color:#1e40af;font:700 24px/1.2 Inter,system-ui,sans-serif;white-space:normal;text-align:left;text-wrap:balance}
/* Building popup: Buy and Rent rows */
.ub-bp-row{appearance:none;-webkit-appearance:none;display:flex;align-items:center;gap:10px;width:100%;margin:0;padding:12px 0;border:0;border-top:1px solid #e3e8f0;background:none;text-align:left;font-family:Inter,system-ui,sans-serif;color:#14213d}
.ub-bp-l{flex:1;display:flex;flex-direction:column;gap:2px}
.ub-bp-l b{font:700 20px/1.2 Inter,system-ui,sans-serif;color:#1e40af}
.ub-bp-l .yp-feed-sub{font-size:15px}
.ub-bp-r{display:flex;flex-direction:column;align-items:flex-end;gap:1px}
.ub-bp-r b{font:700 20px/1.2 Inter,system-ui,sans-serif;color:#14213d;font-variant-numeric:tabular-nums}
.ub-bp-row em{font:500 26px/1 Inter,system-ui,sans-serif;font-style:normal;color:#1e40af}
.ub-bp-row.off .ub-bp-l b{color:#5a6780}
.ub-bp-note{padding:12px 0 4px;border-top:1px solid #e3e8f0}
/* Unit card (feed) */
#ub-b-card>.yp-bldg-head{margin:-16px -16px 10px;border-radius:24px 24px 0 0}
/* Building list card: the building name is the heading, same style as the house sale card title under its picture. */
#ub-b-card.ub-list>.yp-feed-head .yp-week-title{font:700 24px/1.2 Inter,system-ui,sans-serif;color:#1e40af}
/* Map house/property card */
#yp-sale-detail .card>.yp-bldg-head{margin:0 -22px}
#yp-sale-detail .yp-bldg-head+.yp-card-head{background:none;color:#1e40af;height:auto;min-height:0;margin:0 -22px 4px;padding:0 22px;display:block;text-align:left}
#yp-sale-detail .yp-bldg-head+.yp-card-head .yp-card-titles{padding:0;text-align:left}
#yp-sale-detail .yp-bldg-head+.yp-card-head h2{color:#1e40af;font:700 24px/1.2 Inter,system-ui,sans-serif;text-align:left}
#yp-sale-detail .yp-bldg-head+.yp-card-head .yp-plink{color:#1a5fd6}
`;
/* ---------- Map: colour, split blocks, taps ---------- */
/* One colour per property type, read by the building fill (overture-layer.js) and the rental and listing pins (map-preview.js). Townhouse and Villa share one colour. */
const YP_TYPE_COLOURS={House:'#e07a2f',Unit:'#d6285c',Apartment:'#8e5bd1',Townhouse:'#2a9fd6',Villa:'#2a9fd6',Commercial:'#1f7a6b',Land:'#b8c0cc'};
/* Darker shade of each type colour, used for the building outline. */
const YP_TYPE_OUTLINE_COLOURS={House:'#9c511b',Unit:'#931a3e',Apartment:'#5f3a8c',Townhouse:'#1c6a90',Villa:'#1c6a90',Commercial:'#145247',Land:'#7d8694'};
function ypTypeColourExpr(prop,map){map=map||YP_TYPE_COLOURS;const e=['match',['get',prop]];Object.keys(map).forEach(k=>{if(k!=='Land')e.push(k,map[k]);});e.push(map.Land);return e;}
/* Source tones with no unit-block record that are Land (grey). Change to ['other'] to keep 'trade' as Commercial. */
const YP_LAND_TONES=['other','trade'];
/* The type name of one building, from its unit-block record (no record = House when it is a home, Land for the tones above, otherwise Commercial). */
function ypuTypeKey(rec,tone,id){const ov=id&&typeof ypTypeOverride==='function'?ypTypeOverride(id):'';if(ov)return ov;if(!rec)return tone==='home'?'House':(!tone||YP_LAND_TONES.includes(tone))?'Land':'Commercial';if(rec.t==='U')return ypuKindLabel(rec);if(rec.t==='C')return 'Commercial';return ypuIsVilla(rec)?'Villa':'Townhouse';}
/* Tiny Land parcels (under 200 m², the Footprint the cards show) are left off the map. Only Land, and not parcels an admin set to another type (yt already includes that). */
function ypTinyLand(f){
  const p=f&&f.properties;if(!p||p.yt!=='Land'||typeof ypOuterRings!=='function'||typeof ypRingAreaM2!=='function')return false;
  const a=ypOuterRings(f.geometry).reduce((t,r)=>t+ypRingAreaM2(r),0);return a>0&&Math.round(a)<200;}
function ypUnitsDecorate(features){
  if(!YPU.ready)return features;const out=[];
  for(const f of features){const p=f&&f.properties;if(!p||!p.adopted||!p.gameId){out.push(f);continue;}
    const k=String(p.gameId).slice(4,16);const parts=YPU.blocks.get(k+'#');
    if(parts&&parts.length){for(const r of parts)if(YPU.sp[r.key])out.push({type:'Feature',properties:Object.assign({},p,{ub:'U',ubKey:r.key,yt:ypuTypeKey(r,null,p.gameId)}),geometry:{type:'Polygon',coordinates:[YPU.sp[r.key]]}});continue;}
    const r=YPU.blocks.get(k);if(r)f.properties=Object.assign({},p,{ub:r.t,ubKey:r.key,yt:ypuTypeKey(r,null,p.gameId)});else{const q=Object.assign({},p,{yt:ypuTypeKey(null,p.tone,p.gameId)});delete q.ub;delete q.ubKey;f.properties=q;}if(ypTinyLand(f))continue;out.push(f);}
  return out;}
/* After an admin type is published: work out each building's type again and redraw the buildings, so the colour changes straight away. */
function ypRefreshBuildingTypes(){
  const parts=window.__ygParts;if(!parts||!YPU.ready)return;
  for(const f of parts.adopted.features||[]){const p=f&&f.properties;if(!p||!p.gameId)continue;
    const r=p.ubKey?YPU.blocks.get(p.ubKey):null;p.yt=ypuTypeKey(r&&!Array.isArray(r)?r:null,p.tone,p.gameId);}
  try{const m=window.ypMap||window.__ypMap;const src=m&&m.getSource&&m.getSource('ypb-buildings');if(src)src.setData(parts.adopted);}catch(e){console.warn('building types',e);}}
/* Called first by the map's openPopup. true = handled here; a feature = open the normal card with it. */
function ypUnitsTap(feature){
  document.getElementById('yp-unit-pop')?.remove();
  const p=feature&&feature.properties;if(!p||!p.ubKey||!YPU.ready)return null;const rec=YPU.blocks.get(p.ubKey);if(!rec)return null;
  if(rec.t==='U'){ypuOpenPopup(rec,String(p.gameId));return true;}
  if(rec.t==='T'||rec.t==='C')return Object.assign({},feature,{properties:Object.assign({},p,{tone:rec.t==='C'?'commercial':ypuIsVilla(rec)?'villa':'townhouse'})});
  return null;}
/* Counts and the lowest price in each list, from the same figures the list and unit cards show (asking price for sale, weekly rent for rent, room share price for room share). Units you own are left out, as in the list. */
function ypuStats(rec,gid){const us=ypuUnitsOf(rec,gid);let sale=0,rent=0,share=0,ask=Infinity,wk=Infinity,sh=Infinity;us.forEach(u=>{if(u.code!=='S'&&u.code!=='L'&&u.code!=='M')return;const s=ypuState(u);if(s.yours)return;if(u.code==='S'){sale++;if(s.ask<ask)ask=s.ask;}else if(u.code==='L'){rent++;if(s.rent<wk)wk=s.rent;}else{share++;if(s.share<sh)sh=s.share;}});return {total:us.length,sale,rent,share,ask,wk,sh};}
/* Shared rule: a U building with 3 or more levels is an Apartment; one with 2 levels or fewer is a Unit. */
function ypuIsApartment(rec){return !!rec&&rec.t==='U'&&(rec.lv|0)>=3;}
function ypuKindLabel(rec){return ypuIsApartment(rec)?'Apartment':'Unit';}
function ypuKindWord(rec,n){const k=ypuKindLabel(rec);return n===1?k:k+'s';}
function ypuLevelsText(rec){return rec.lv+(rec.lv===1?' Level':' Levels');}
/* Shared villa check: accepts a block record, a feature, or an id. */
function ypuIsVilla(x){if(!x||!YPU.villas.size)return false;let key='';
  if(typeof x==='string')key=x;else if(x.key&&x.t)key=x.key;else{const p=x.properties||x;key=String(p.ubKey||p.gameId||p.id||p.footprintId||'');}
  key=key.replace(/^ypb-/,'');return YPU.villas.has(key.slice(0,12));}
/* The player's current search mode on the listings map: 'sale' (buying), 'rent' (renting) or 'room' (room sharing). Anything else counts as buying. */
function ypuSearchMode(){const k=window.__ypListKind;return k==='rent'||k==='room'?k:'sale';}
/* The popup heading is the building's suburb, the same official suburb the house cards use. Falls back to the building name. */
function ypuSuburb(rec,gid){let s='';try{s=typeof ypOfficialSuburb==='function'?ypOfficialSuburb(gid):'';}catch(e){}return s||ypuTitle(rec);}
/* Building popup under the picture: suburb, then one row for the player's search mode, then the note and the button. */
function ypuOpenPopup(rec,gid){
  ypuCss();const S=ypuStats(rec,gid);const mode=ypuSearchMode();const head=ypuSuburb(rec,gid);
  const M={sale:['sale','Buy',S.sale,ypuK(S.ask)],rent:['rent','Rent',S.rent,ypuMoney(S.wk)+'/wk'],room:['room','Room Share',S.share,ypuMoney(S.sh)+'/wk']}[mode];
  const row=M[2]>0?'<button type="button" class="ub-bp-row" data-list="'+M[0]+'"><span class="ub-bp-l"><b>'+M[1]+'</b><span class="yp-feed-sub">'+M[2]+' Available</span></span><span class="ub-bp-r"><span class="yp-feed-sub">From</span><b>'+M[3]+'</b></span><em aria-hidden="true">›</em></button>':'<div class="ub-bp-row off"><span class="ub-bp-l"><b>'+M[1]+'</b><span class="yp-feed-sub">None Available</span></span></div>';
  const d=document.createElement('div');d.id='yp-unit-pop';d.className='ub-ov ub ub-b';d.setAttribute('role','dialog');d.setAttribute('aria-label',head);
  d.innerHTML='<div class="card"><div class="yp-card-head"><div class="yp-card-titles"><h2>'+ypuEsc(head)+'</h2></div><button type="button" class="yp-x" aria-label="Close">✕</button></div><div class="yp-step-body">'+
   row+
   '<div class="ub-bp-note yp-feed-sub">Prices Are Estimates</div>'+
   '</div><div class="yp-step-foot"><button type="button" class="hwb or" id="yp-unit-see">See All '+ypuKindWord(rec,2)+'</button></div></div>';
  d.querySelector('.yp-x').addEventListener('click',()=>{d.remove();try{window.__ygSelect&&window.__ygSelect(null);}catch(e){}});
  d.querySelector('#yp-unit-see').addEventListener('click',()=>{d.remove();ypuOpenList(rec,gid,false,mode);});
  d.querySelectorAll('.ub-bp-row[data-list]').forEach(b=>b.addEventListener('click',()=>{d.remove();ypuOpenList(rec,gid,false,b.dataset.list);}));
  ypBuildingHeadOn(d.querySelector('.card'),rec);
  document.body.appendChild(d);}
/* ---------- Feed: unit list and unit card (Option B) ---------- */
const V=YPU.view;
function ypuOpenList(rec,gid,keep,kind){
  if(!V.on&&typeof ypPropRememberFrom==='function')ypPropRememberFrom(++ypOpenPropertySeq);
  if(kind)V.listKind=kind;else if(!keep)V.listKind='sale';
  Object.assign(V,{on:true,rec,gid,unit:null,mode:'list'});ypuShowFeed();}
function ypuOpenUnit(u,opts){opts=opts||{};if(!V.on&&!opts.viewOnMap&&typeof ypFeedIsShowing==='function'&&ypFeedIsShowing()){ypuOpenUnitOverFeed(u,opts);return;}if(!V.on&&typeof ypPropRememberFrom==='function')ypPropRememberFrom(++ypOpenPropertySeq);Object.assign(V,{on:true,rec:u.rec,gid:u.block,unit:u,mode:'unit'});ypuShowFeed();}

/* Unit / apartment card over the feed: same idea as the house property card over the feed. */
function ypuOpenUnitOverFeed(u,opts){ypuCss();const f=document.getElementById('yp-feed');
  V.overFeed={id:String(u.id),scroll:f?f.scrollTop:0,section:typeof ypFeedSectionName==='function'?ypFeedSectionName():'sim',opts:Object.assign({},opts||{})};
  if(typeof ypPropRememberFrom==='function')ypPropRememberFrom(++ypOpenPropertySeq);
  document.documentElement.classList.add('yp-over-feed');
  Object.assign(V,{on:true,rec:u.rec,gid:u.block,unit:u,mode:'unit'});ypuMount();}
function ypuOverFeedButtons(sec){const foot=sec.querySelector('.yp-step-foot')||sec;if(foot.querySelector('#yp-unit-view-map'))return;const b=document.createElement('button');b.type='button';b.id='yp-unit-view-map';b.className='hwx yp-view-on-map';b.textContent='View On Map';
  const close=[...foot.querySelectorAll(':scope > button')].find(x=>x.classList.contains('ub-close'));if(close)foot.insertBefore(b,close);else foot.appendChild(b);}
async function ypuOverFeedViewOnMap(){const o=V.overFeed;if(!o)return;const u=V.unit;const rec=u.rec,gid=u.block;let pt=null;
  try{const g=ypuBlockGeometry(rec,gid);const ring=g&&ypOuterRings(g)[0];pt=ring&&ypFootprintPoint(ring);}catch(e){}
  if(!pt&&typeof ypFindPropertyFeature==='function'){try{const f=await ypFindPropertyFeature(gid);pt=f&&ypFeaturePoint(f);}catch(e){}}
  if(V.overFeed!==o)return;
  ypuClose();V.overFeed=null;document.documentElement.classList.remove('yp-over-feed');
  ypuClose();
  if(pt&&Number.isFinite(+pt.lon))window.__ypMapView={lon:+pt.lon,lat:+pt.lat,zoom:18};
  V.rec=rec;V.gid=gid;
  ypPropReturn={section:o.section,scroll:o.scroll,seq:typeof ypOpenPropertySeq==='number'?ypOpenPropertySeq:0};
  ypuBackToMap(()=>{document.getElementById('yp-unit-pop')?.remove();ypuOpenPopup(rec,gid);
    if(pt&&Number.isFinite(+pt.lon)){const put=()=>{try{window.__ypMapView={lon:+pt.lon,lat:+pt.lat,zoom:18};if(typeof ypMap!=='undefined'&&ypMap){ypMap.jumpTo({center:[+pt.lon,+pt.lat],zoom:18});if(ypMap.resize)ypMap.resize();}}catch(e){}};put();[300,900,1800].forEach(ms=>setTimeout(put,ms));}});}
/* dates343: View On Map from an owned apartment's Open Property screen (opened over the feed): go to the map at the block and open the block popup, same as the unit card's View On Map. */
async function ypuShowUnitOnMap(id,back){const u=ypUnitOf(id);if(!u)return false;const rec=u.rec,gid=u.block;let pt=null;
  try{const g=ypuBlockGeometry(rec,gid);const ring=g&&ypOuterRings(g)[0];pt=ring&&ypFootprintPoint(ring);}catch(e){}
  if(!pt&&typeof ypFindPropertyFeature==='function'){try{const f=await ypFindPropertyFeature(gid);pt=f&&ypFeaturePoint(f);}catch(e){}}
  ypuClose();
  if(pt&&Number.isFinite(+pt.lon))window.__ypMapView={lon:+pt.lon,lat:+pt.lat,zoom:18};
  V.rec=rec;V.gid=gid;
  if(back)ypPropReturn={section:back.section,scroll:back.scroll,seq:typeof ypOpenPropertySeq==='number'?ypOpenPropertySeq:0};
  ypuBackToMap(()=>{document.getElementById('yp-unit-pop')?.remove();ypuOpenPopup(rec,gid);
    if(pt&&Number.isFinite(+pt.lon)){const put=()=>{try{window.__ypMapView={lon:+pt.lon,lat:+pt.lat,zoom:18};if(typeof ypMap!=='undefined'&&ypMap){ypMap.jumpTo({center:[+pt.lon,+pt.lat],zoom:18});if(ypMap.resize)ypMap.resize();}}catch(e){}};put();[300,900,1800].forEach(ms=>setTimeout(put,ms));}});
  return true;}
function ypuShowFeed(){ypuCss();V.internal=true;try{if(typeof ypExclusive==='function')ypExclusive(null);}catch(e){}try{ypShowFeed(typeof ypFeedSectionName==='function'?ypFeedSectionName():'home');}finally{V.internal=false;}ypuMount();const f=document.getElementById('yp-feed');if(f)f.scrollTop=0;}
function ypuClose(){V.on=false;document.getElementById('ub-b-card')?.remove();document.getElementById('yp-unit-over')?.remove();if(V.overFeed){V.overFeed=null;document.documentElement.classList.remove('yp-over-feed');}document.querySelectorAll('#yp-feed > [data-ub-hid]').forEach(s=>{s.style.display='';s.removeAttribute('data-ub-hid');});}
function ypuSection(title,sum,body,list){return '<section class="yp-week-card yp-feed-sec yp-open ub'+(list?' ub-list':'')+'" id="ub-b-card" aria-label="'+ypuEsc(title)+'"><h2 class="yp-week-title yp-feed-head"><button type="button" class="yp-money-toggle ub-close" aria-label="Back To Map"><span class="yp-money-lab"><span class="yp-week-title">'+ypuEsc(title)+'</span></span><span class="yp-money-chev" aria-hidden="true">▴</span></button></h2><div class="yp-feed-sum">'+sum+'</div><div class="yp-money-body yp-feed-fold">'+body+'</div></section>';}
function ypuMount(){
  if(!V.on)return;const feed=document.getElementById('yp-feed');if(!feed)return;
  const ov=!!V.overFeed&&V.mode==='unit';
  if(!ov)feed.querySelectorAll(':scope > *').forEach(s=>{if(s.id!=='ub-b-card'&&s.style.display!=='none'){s.style.display='none';s.setAttribute('data-ub-hid','1');}});
  document.getElementById('ub-b-card')?.remove();document.getElementById('yp-unit-over')?.remove();
  const t=document.createElement('div');t.innerHTML=V.mode==='unit'?ypuUnitHtml():ypuListHtml();const sec=t.firstElementChild;
  if(ov){const host=document.createElement('div');host.id='yp-unit-over';host.addEventListener('click',e=>{if(e.target===host){const x=sec.querySelector('.yp-x.ub-close');if(x)x.click();}});host.appendChild(sec);document.body.appendChild(host);}else{feed.insertBefore(sec,feed.firstChild);feed.hidden=false;}
  if(V.mode==='unit'){ypBuildingHeadOn(sec,V.unit);ypuCloseX(sec);if(ov)ypuOverFeedButtons(sec);}
  if(V.mode==='list'){ypuCss();const p=ypBuildingPic(V.rec)||{name:'',src:''};const h=document.createElement('div');h.className='yp-bldg-head';h.dataset.pic=p.name;
    const img=document.createElement('img');img.src=p.src;img.alt='';img.decoding='async';img.width=800;img.height=450;h.appendChild(img);sec.insertBefore(h,sec.firstChild);ypuCloseX(sec);}
  ypuWire(sec);}
/* Close cross on the picture, same button as the map unit popup and the house sale card. */
function ypuCloseX(sec){const h=sec.querySelector(':scope > .yp-bldg-head');if(h&&!h.querySelector('.yp-x'))h.insertAdjacentHTML('beforeend','<button type="button" class="yp-x ub-close" aria-label="Close">✕</button>');}
/* The building list shows the units for sale in the block, or the units for rent in rent mode. */
function ypuListRent(){return V.listKind==='rent';}
function ypuListShare(){return V.listKind==='room';}
function ypuRows(){const us=ypuUnitsOf(V.rec,V.gid);const code=ypuListShare()?'M':ypuListRent()?'L':'S';return us.map(u=>({u,s:ypuState(u)})).filter(r=>r.u.code===code&&!r.s.yours);}
function ypuListHtml(){
  const rec=V.rec,rows=ypuRows();const sibs=ypuComplex(rec);
  const L=ypuBlockLetter(rec);
  const blocks=sibs.length>1?'<div class="ub-blocks" role="group" aria-label="Blocks In This Complex">'+sibs.map((r,i)=>'<button type="button" data-blk="'+ypuEsc(r.key)+'" class="'+(r===rec?'on':'')+'">Block '+ypuLetter(i)+' · '+ypuAptTarget(r)+' '+ypuKindWord(r,ypuAptTarget(r))+'</button>').join('')+'</div>':'';
  const sum='<div class="yp-feed-top"><span class="yp-feed-mark" aria-hidden="true">'+YPU_MARK+'</span><div class="yp-feed-copy"><span class="yp-feed-sub">'+ypuKindLabel(rec)+', <b>'+ypuLevelsText(rec)+'</b>'+(L?', Block '+L+' Of '+sibs.length:'')+'</span></div></div>';
  const body=blocks+
   '<div id="ub-lvs">'+ypuLevelsHtml(rows)+'</div>'+
   '<div class="yp-step-foot"><button type="button" class="hwx ub-close">Close</button></div>';
  return ypuSection(ypuTitle(rec),sum,body,true);}
function ypuLevelsHtml(rows){
  const shown=rows.slice().sort((a,b)=>a.u.li-b.u.li);const rent=ypuListRent();const share=ypuListShare();
  let html='<h3 class="yp-own-head-label">'+rows.length+(share?' Room Share':rent?' For Rent':' For Sale')+'</h3>';
  if(!shown.length)return html+'<p class="ub-empty">'+'No units here right now.'+'</p>';
  const view='<span class="ub-pill '+(share?'ub-p-share':rent?'ub-p-rent':'ub-p-sale')+'">View</span>';
  return html+'<article class="yp-own-card" style="cursor:default"><div class="ub-rows">'+shown.map(r=>'<div class="ub-row" role="button" tabindex="0" data-u="'+ypuEsc(r.u.id)+'"><div class="ub-l"><div class="ub-id"><span>Property ID:</span> '+ypuCode(r.u)+'</div><div class="ub-meta">'+ypuKindLabel(r.u.rec)+' '+r.u.label+' · '+r.u.beds+' Bed · '+(r.u.li?r.u.level:'Ground')+'</div></div><div class="ub-r"><div class="ub-amt">'+ypuPrice(r.u,r.s)+'</div><div class="ub-pl">'+view+'</div></div><span class="ub-go">›</span></div>').join('')+'</div></article>';}
/* Status pill text for the home the player lives in: renting, boarding, room share, or owned and lived in (including joint owners). Empty for every other unit. */
function ypuHomeStatus(id){
  try{
    const home=typeof ypPlayerHome==='function'?ypPlayerHome():null;
    if(!home||!home.id||!id)return '';
    const same=String(home.id)===String(id)||(typeof ypIdsSameProperty==='function'&&ypIdsSameProperty(id,home.id));
    if(!same)return '';
    return {rent:'You Rent Here',board:'You Board Here',share:'You Room-Share Here',own:'Owner-Occupier'}[home.kind]||'';
  }catch(e){return '';}}
function ypuBox(rows){return '<article class="yp-own-card" style="cursor:default"><dl class="yp-own-figs">'+rows.map(r=>'<div class="yp-own-fig"><dt>'+r[0]+'</dt><dd>'+r[1]+'</dd></div>').join('')+'</dl></article>';}
function ypuUnitHtml(){
  const u=V.unit,s=ypuState(u),name=ypuTitle(u.rec);const sale=u.code==='S'&&!s.yours;
  const big=s.yours?ypuMoney(s.rec&&+s.rec.agreed||s.value):sale?ypuMoney(s.ask):ypuMoney(s.value);
  const sum='<div class="yp-feed-top"><div class="yp-feed-copy"><span class="yp-feed-lab">'+(s.yours?(s.st==='contract'?'Agreed Price':'Price Paid'):sale?'Asking Price':'Estimated Price')+'</span><b class="yp-feed-big">'+big+'</b><span class="yp-feed-sub">'+ypuKindLabel(u.rec)+' '+u.label+', <b>'+u.level+'</b>, '+ypuEsc(name)+'</span></div></div>';
  const money=[[sale?'Asking Price':'Estimated Price',ypuMoney(sale?s.ask:s.value)]];if(u.code==='L'||u.code==='R')money.push(['Weekly Rent',ypuMoney(s.rent)]);if(u.code==='M')money.push(['Room Share',ypuMoney(s.share)+' a week']);
  const seller=s.yours?'':'<h3 class="yp-own-head-label">'+(sale?'Seller':'Owner')+'</h3><div class="yp-own-list">'+ypuBox(sale?[['Listed By',YPU_AGENTS[ypuHash(u.id)%YPU_AGENTS.length]],['Weeks Listed',String(1+ypuHash(u.id+'w')%9)]]:[['Owner','Private Owner']])+'</div>';
  let label='Make An Offer',note='',dis=false;
  if(s.yours)label='View Your '+ypuKindLabel(u.rec);else if(s.offer)label='Continue Offer';
  else{let ok=true;try{ok=typeof ypCanOffer!=='function'||ypCanOffer(s.rec,ypReadClock());}catch(e){}if(!ok){dis=true;note='The seller ended talks. You can make a new offer later.';}
    else if(!sale)note='This unit is not listed. The owner may still take an offer.';}
  const body='<a href="#" class="yp-link yp-feed-open ub-tolevel" style="margin:0 0 6px">Back To List</a>'+
   '<h3 class="yp-own-head-label"><span class="yp-property-id"><span class="yp-pid-label">Property ID: </span><span>'+ypuCode(u)+'</span></span></h3><div class="yp-own-list">'+ypuBox(money)+
   ypuBox([['Type',ypuTypeOf(u.rec,u.id)],['Status',(function(){const home=ypuHomeStatus(u.id)||(!s.yours&&(u.code==='R'||u.code==='O')?'Not Available':'');return home?'<span class="ub-pill '+(home==='Not Available'?'ub-p-owner':s.yours?'ub-p-yours':'ub-p-rent')+'">'+ypuEsc(home)+'</span>':ypuPill(u,s).replace('>Yours<','>'+ypuEsc(s.yours?s.status:'Yours')+'<');})()],['Bedrooms',String(u.beds)],['Bathrooms',String(typeof ypHomeBaths==='function'?ypHomeBaths(u.id,u.beds):1)]].concat(ypuPlan(u.rec).some(it=>it.li)?[['Level',u.level]]:[]))+'</div>'+seller+
   '<div class="ub-cta"><button type="button" class="hwb" id="yp-unit-offer"'+(dis?' disabled':'')+'>'+label+'</button>'+(note?'<p class="ub-note">'+note+'</p>':'')+'</div><div class="yp-step-foot"><button type="button" class="hwx ub-close">Close</button></div>';
  return ypuSection(ypuKindLabel(u.rec)+' '+u.label,sum,body);}
function ypuUnitFeature(u){return {type:'Feature',properties:{gameId:u.id,adopted:true,eligible:true,estimate:ypHomeSalePrice(u.id),tone:'unit'},geometry:ypuBlockGeometry(u.rec,u.block)};}
function ypuOffer(u){
  const s=ypuState(u);const feature=ypuUnitFeature(u);
  if(s.yours){ypuBackToMap(()=>ypOpenSaleDetail(feature));return;}
  if(s.offer){ypResumeBuy(u.id);return;}
  try{ypOpenBuyStep(u.id,'offer',feature);if(!document.getElementById('yp-apply-review')&&!document.getElementById('yp-buy-halt')&&typeof ypBuyOpenFailed==='function')ypBuyOpenFailed('The buy step could not be opened.');}
  catch(e){console.warn('unit offer',e);if(typeof ypBuyOpenFailed==='function')ypBuyOpenFailed('The buy step could not be opened.');}}
function ypuBackToMap(then){const rec=V.rec,gid=V.gid;ypuClose();const go=()=>{try{const f=(window.__ygParts&&window.__ygParts.adopted.features||[]).find(x=>x.properties&&x.properties.ubKey===rec.key);if(f&&window.__ygSelect)window.__ygSelect(f);}catch(e){}if(then)then();else ypuOpenPopup(rec,gid);};
  try{const r=typeof ypUseMap==='function'?ypUseMap():null;if(r&&typeof r.then==='function')r.then(go,go);else go();}catch(e){go();}}
function ypuWire(sec){
  sec.addEventListener('click',e=>{const t=e.target.closest('button,a,.ub-row');if(!t)return;
    if(t.id==='yp-unit-view-map'){e.preventDefault();ypuOverFeedViewOnMap();return;}
    if(t.classList.contains('ub-close')){e.preventDefault();if(V.overFeed){const o=V.overFeed;ypuClose();V.overFeed=null;document.documentElement.classList.remove('yp-over-feed');if(typeof ypPropTakeReturn==='function')ypPropTakeReturn();const put=()=>{const f=document.getElementById('yp-feed');if(f&&Math.abs(f.scrollTop-o.scroll)>1)f.scrollTop=o.scroll;};put();requestAnimationFrame(put);setTimeout(put,120);return;}const back=typeof ypPropTakeReturn==='function'?ypPropTakeReturn():null;if(back){ypuClose();ypPropGoBack(back);return;}ypuBackToMap(()=>{document.getElementById('yp-unit-pop')?.remove();try{window.__ygSelect&&window.__ygSelect(null);}catch(e){}});return;}
    if(t.classList.contains('ub-tolevel')){e.preventDefault();ypuOpenList(V.rec,V.gid,true);return;}
    if(t.dataset.blk){const r=YPU.blocks.get(t.dataset.blk);if(r)ypuOpenList(r,ypuFullGid(r,r.gid12===V.rec.gid12?V.gid:''),false,V.listKind||'sale');return;}
    if(t.dataset.u){const u=YPU.byId.get(t.dataset.u);if(u&&typeof ypSearchIdMisses==='function'&&ypSearchIdMisses(u.id))return;if(u){if(u.code==='L'&&ypuListRent()&&typeof ypOpenUnitRent==='function'){ypuClose();ypOpenUnitRent(u);}else if(u.code==='S'&&!ypuListRent()&&!ypuListShare()&&typeof ypOpenUnitSale==='function'){ypuClose();ypOpenUnitSale(u);}else ypuOpenUnit(u);}return;}
    if(t.id==='yp-unit-offer'){ypuOffer(V.unit);}});
  sec.addEventListener('keydown',e=>{const t=e.target.closest('.ub-row');if(t&&(e.key==='Enter'||e.key===' ')){e.preventDefault();t.click();}});}
/* Keep the unit view on top when the feed re-renders; any other feed or map navigation closes it. */
(function hook(){
  if(typeof ypRenderFeed!=='function'||typeof ypShowFeed!=='function'){setTimeout(hook,50);return;}
  const render=ypRenderFeed;ypRenderFeed=function(){const r=render.apply(this,arguments);if(V.on&&!document.getElementById('ub-b-card'))ypuMount();return r;};
  const show=ypShowFeed;ypShowFeed=function(){if(!V.internal&&V.on)ypuClose();return show.apply(this,arguments);};
  if(typeof ypUseMap==='function'){const use=ypUseMap;ypUseMap=function(){if(V.on)ypuClose();return use.apply(this,arguments);};}
  if(typeof ypOpenProperty==='function'){const open=ypOpenProperty;ypOpenProperty=function(id,opts){const u=ypUnitOf(id);if(u){/* A rented apartment the player lives in (fixed lease or Week By Week) opens the full rental sheet, like a rented house. */try{const cur=typeof ypCurrentPlayerLease==='function'?ypCurrentPlayerLease():(typeof ypActivePlayerLease==='function'?ypActivePlayerLease():null);const r=cur&&cur.rental;if(r&&typeof ypOpenRentalDetail==='function'){const rid=String(r.footprintId||''),rr=String(r.id||''),lid=String((cur.lease&&cur.lease.id)||''),uid=String(u.id);const same=x=>!!x&&(x===uid||(typeof ypIdsSameProperty==='function'&&ypIdsSameProperty(x,uid)));if(same(rid)||(!rid&&same(rr))||same(lid)){if(V.on)ypuClose();ypOpenRentalDetail(r.id);return true;}}}catch(e){console.warn('rented unit',e);}ypuOpenUnit(u,opts);return true;}return open.apply(this,arguments);};}
  if(typeof YP_FEED_TYPES==='object'&&YP_FEED_TYPES&&!YP_FEED_TYPES.commercial)YP_FEED_TYPES.commercial='Commercial';
})();
/* Map house/property card: drawn picture header in place of the old house photo. */
(function saleHook(){
  if(typeof ypOpenSaleDetail!=='function'){setTimeout(saleHook,50);return;}
  const open=ypOpenSaleDetail;ypOpenSaleDetail=function(feature){const r=open.apply(this,arguments);
    try{const card=document.querySelector('#yp-sale-detail > .card');if(card){card.querySelectorAll('.yp-listing-media').forEach(m=>m.remove());ypBuildingHeadOn(card,feature);ypLandCardWording(card,feature);}}catch(e){console.warn('building picture',e);}
    return r;};
})();
/* ---------- Drawn building pictures (card headers) ----------
   One place that picks the picture, so it can later change when a player renovates or rebuilds. */
function ypBuildingRecOf(x){
  if(!x||!YPU.ready)return null;
  if(typeof x==='object'&&x.rec&&x.rec.t)return x.rec;
  if(typeof x==='object'&&x.t&&x.key&&!Array.isArray(x))return x;
  let key='';
  if(typeof x==='string')key=x;else{const p=x.properties||x;key=String(p.ubKey||p.gameId||p.id||'');}
  if(!key)return null;
  const direct=YPU.blocks.get(key);if(direct&&!Array.isArray(direct))return direct;
  const u=ypuParse(key);if(u){const r=YPU.blocks.get(u.gid.slice(4,16)+(u.split?'#'+u.split:''));if(r&&!Array.isArray(r))return r;}
  const m=/ypb-([0-9a-f]{12})(?:~([A-Z]+))?/.exec(key);if(!m)return null;
  if(m[2]){const r=YPU.blocks.get(m[1]+'#'+m[2]);if(r&&!Array.isArray(r))return r;}
  const r=YPU.blocks.get(m[1]);if(r&&!Array.isArray(r))return r;
  const parts=YPU.blocks.get(m[1]+'#');return parts&&parts.length?parts[0]:null;}
/* The property id a picture is asked for, so an admin type can be looked up. */
function ypBuildingPicId(x){
  if(!x)return '';
  if(typeof x==='string')return x;
  if(typeof x==='object'){if(x.id&&x.rec)return String(x.id);const p=x.properties||x;const v=p.gameId||p.footprintId||p.id||x.id||(x.rec&&x.rec.key)||p.key||'';return String(v);}
  return '';}
/* The source tone of a property (home, other or trade), from the feature or the loaded map buildings. */
function ypBuildingTone(x,id){
  if(x&&typeof x==='object'){const p=x.properties||x;if(p.tone)return String(p.tone);}
  const fs=window.__ygParts&&window.__ygParts.adopted&&window.__ygParts.adopted.features||[];const f=id&&fs.find(g=>g&&g.properties&&String(g.properties.gameId)===id);return f?String(f.properties.tone||''):'';}
/* Land pictures follow the map around each Land parcel (data/land-variants.json, keyed by gameId):
   inland = land, near the sea/river/bay = land-water or land-water-houses (houses on the far shore),
   near a lake = land-lake (houses across) or land-lake-open. Unknown parcels use land. */
const YP_LAND_VAR={};let ypLandVarLoaded=false;
fetch('data/land-variants.json').then(r=>r.ok?r.json():{}).then(j=>{Object.assign(YP_LAND_VAR,j||{});ypLandVarLoaded=true;}).catch(()=>{});
function ypLandPicFile(x,id){
  const v=YP_LAND_VAR[String(id||'')];
  if(!v||v==='land')return 'land';
  return v;}
/* Building picture pools (images/buildings): each building kind keeps its original photo plus the new day-b2 photos.
   One building keeps one stable photo everywhere, picked by hashing its building id.
   Coastal glass photos are only used for buildings near the water; inland buildings on the glass profile use inland apartment photos. */
const YPU_PIC_POOLS={
  'walkup-3-level':['walkup-3-level','apt-walkup-01','apt-walkup-02','apt-walkup-03','apt-walkup-04'],
  'apartment-block-5-level':['apartment-block-5-level','apt-midrise-01','apt-midrise-02','apt-midrise-03','apt-midrise-04'],
  'coastal-glass-apartments':['coastal-glass-apartments','apt-coastal-01','apt-coastal-02','apt-coastal-03','apt-coastal-04'],
  'high-rise-tower':['high-rise-tower','apt-highrise-01','apt-highrise-02','apt-highrise-03'],
  'old-brick-duplex':['old-brick-duplex','new-duplex-townhouse','duplex-01','duplex-02','duplex-03','duplex-04','duplex-05'],
  'new-duplex-townhouse':['new-duplex-townhouse','townhouse-01','townhouse-02','townhouse-03','townhouse-04','townhouse-05'],
  'villa-row':['villa-row','villa-01','villa-02','villa-03','villa-04','villa-05']};
function ypuNearWater(x,id){
  try{if(typeof ypWaterInfo!=='function')return false;const w=ypWaterInfo(id,x&&typeof x==='object'?x:null)||{};return w.band==='beachfront'||w.band==='near';}catch(e){return false;}}
function ypuPicKey(x,id,rec){
  let k=String(id||'');
  try{const u=typeof ypuParse==='function'?ypuParse(k):null;if(u&&u.gid)k=String(u.gid);}catch(e){}
  if(rec&&rec.gid12)return rec.gid12;
  const m=/(?:ypb-)?([0-9a-f]{12})/.exec(k);if(m)return m[1];
  return k;}
function ypuVaryPic(file,x,id,rec){
  if(!YPU_PIC_POOLS[file])return file;
  const key=ypuPicKey(x,id,rec);let pool=YPU_PIC_POOLS[file];
  if(file==='coastal-glass-apartments'&&!ypuNearWater(x,key))pool=YPU_PIC_POOLS['apartment-block-5-level'].concat(YPU_PIC_POOLS['walkup-3-level']);
  if(file==='high-rise-tower'){const ix=ypuHighriseIndex(key);if(ix>=0)return pool[ix%pool.length];}
  return pool[ypuHash('pic:'+key)%pool.length];}
/* High-rise towers are few, so each tower takes its place in the sorted list of towers and gets the next high-rise picture in turn. Every high-rise picture is used once there are at least as many towers as pictures. */
function ypuHighriseIndex(key){
  try{const keys=new Set();for(const r of YPU.blocks.values()){if(!r||Array.isArray(r)||r.t!=='U')continue;if(ypuProfileFor(r.lv,r.n).pic==='high-rise-tower')keys.add(r.gid12);}
    if(rec0Highrise(key))keys.add(key);
    return [...keys].sort().indexOf(key);}catch(e){return -1;}}
function rec0Highrise(key){const r=YPU.blocks.get(key);return !!(r&&!Array.isArray(r)&&r.t==='U'&&ypuProfileFor(r.lv,r.n).pic==='high-rise-tower');}
/* The building picture and type tag. Plain houses return null, so the card and the feed rows use the varied house photos (ypFeedHouseSrc). */
function ypBuildingPic(x){
  const rec=ypBuildingRecOf(x);const id=ypBuildingPicId(x);let file='',tag='';
  const ov=typeof ypTypeOverride==='function'?ypTypeOverride(id):'';
  if(ov){const lv=rec?rec.lv|0:0;
    if(ov==='House')return null;
    if(ov==='Unit')file=ypuProfileFor(Math.min(lv||1,2),rec?rec.n|0:1).pic;
    else if(ov==='Apartment')file=ypuProfileFor(Math.max(3,lv),rec?rec.n|0:0).pic;
    else if(ov==='Villa')file='villa-row';
    else if(ov==='Townhouse')file=rec&&(rec.n|0)>2?'villa-row':'new-duplex-townhouse';
    else if(ov==='Commercial')file='walkup-3-level';
    else if(ov==='Land')file=ypLandPicFile(x,id);
    else return null;
    file=ypuVaryPic(file,x,id,rec);
    return {src:'images/buildings/'+file+'.webp',tag:ov,type:rec?rec.t:'H',name:file};}
  if(rec&&rec.t==='U'){file=ypuProfileFor(rec.lv,rec.n).pic;tag=ypuKindLabel(rec);}
  else if(rec&&ypuIsVilla(rec)){file='villa-row';tag='Villa';}
  else if(rec&&rec.t==='T'){file=(rec.n|0)<=2?'new-duplex-townhouse':'villa-row';tag='Townhouse';}
  else if(rec&&rec.t==='C'){file='walkup-3-level';tag='Commercial';}
  else if(rec){return null;}
  else if(YP_LAND_TONES.includes(ypBuildingTone(x,id))&&ypuTypeKey(null,ypBuildingTone(x,id),id)==='Land'){file=ypLandPicFile(x,id);tag='Land';}
  else return null;
  file=ypuVaryPic(file,x,id,rec);
  return {src:'images/buildings/'+file+'.webp',tag,type:rec?rec.t:'H',name:file};}
function ypBuildingHead(x){
  ypuCss();const p=ypBuildingPic(x);const h=document.createElement('div');h.className='yp-bldg-head';
  let img;if(p){h.dataset.pic=p.name;img=document.createElement('img');img.src=p.src;}
  else{const id=ypBuildingPicId(x);const src=typeof ypFeedHouseSrc==='function'?ypFeedHouseSrc({id,footprintId:id,feature:x&&typeof x==='object'&&x.type==='Feature'?x:undefined,geometry:x&&x.geometry}):'';h.dataset.pic=src;img=typeof ypHouseImg==='function'?ypHouseImg(src,id):Object.assign(document.createElement('img'),{src});}
  img.alt='';img.decoding='async';img.width=800;img.height=450;h.appendChild(img);
  const tag=document.createElement('span');tag.className='yp-bldg-tag';tag.textContent=p?p.tag:'House';h.appendChild(tag);return h;}
/* A Land card reads as Land: the Type row says Land, and the bedroom lines are hidden. */
function ypLandCardWording(card,feature){
  const p=ypBuildingPic(feature);if(!p||p.tag!=='Land')return;
  card.querySelectorAll('.yp-beds').forEach(e=>e.remove());
  card.querySelectorAll('.yp-facts > div').forEach(row=>{const lab=row.dataset.fact||'';if(lab==='Type'){const dd=row.querySelector('dd');if(dd)dd.textContent='Land';}else if(lab==='Bedrooms'||lab==='Bathrooms')row.remove();});}
/* Puts the picture above the card's header and moves the header's own close button onto the picture. */
function ypBuildingHeadOn(card,x){
  if(!card||card.querySelector(':scope > .yp-bldg-head'))return;
  const h=ypBuildingHead(x);const head=card.querySelector(':scope > .yp-card-head, :scope > .hwh, :scope > .yp-week-title');
  card.insertBefore(h,head||card.firstChild);
  const x0=head&&head.querySelector(':scope > .yp-x');if(x0)h.appendChild(x0);}
window.ypUnits={types:YPU_TYPES,typeOf:ypuTypeOf,fixes:ypuFixes,nextFixes:ypuNextFixes,localFixes:ypuFixesLocal,clearLocalFixes:ypuClearLocalFixes,fixBeds:ypuFixBeds,isVilla:ypuIsVilla,isApartment:ypuIsApartment,kindLabel:ypuKindLabel,pic:ypBuildingPic,ready:YPU.readyP,decorate:ypUnitsDecorate,tap:ypUnitsTap,openList:ypuOpenList,openUnit:ypuOpenUnit,showOnMap:ypuShowUnitOnMap,data:YPU};
