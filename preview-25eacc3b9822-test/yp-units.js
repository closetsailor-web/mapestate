/* Unit blocks: property types from open address data (Bundaberg Regional).
   Units in a block are separate properties: id = <block gameId>[~<block letter>]-u<unit number>.
   Data: data/unit-blocks.json, built from QLD address points and cadastre (CC BY 4.0). */
const YPU={blocks:new Map(),cx:new Map(),sp:{},ready:false,units:new Map(),byId:new Map(),view:{on:false}};
YPU.readyP=fetch('data/unit-blocks.json?v=units2').then(r=>r.json()).then(j=>{
  const b=j.b||{};YPU.sp=j.sp||{};
  for(const key in b){const v=b[key];const hash=key.indexOf('#');const rec={key,gid12:key.slice(0,12),split:hash>0?key.slice(hash+1):'',t:v[0],n:v[1]|0,lv:Math.max(1,v[2]|0),fl:v[3]|0,cx:v[4]|0,blk:v[5]|0};
    YPU.blocks.set(key,rec);
    if(!rec.split){YPU.blocks.set(rec.gid12,rec);}else{const l=YPU.blocks.get(rec.gid12+'#')||[];l.push(rec);YPU.blocks.set(rec.gid12+'#',l);}
    if(rec.t==='U'){const l=YPU.cx.get(rec.cx)||[];l.push(rec);YPU.cx.set(rec.cx,l);}}
  YPU.cx.forEach(l=>l.sort((a,b)=>(a.blk-b.blk)||(a.split<b.split?-1:1)));
}).catch(e=>console.warn('unit-blocks',e)).finally(()=>{YPU.ready=true;});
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
function ypuUnitsOf(rec,gid){
  const ck=rec.key+'|'+gid;if(YPU.units.has(ck))return YPU.units.get(ck);
  const l=ypuComplex(rec);const multi=l.length>1;let off=0;for(const r of l){if(r===rec)break;off+=r.n;}
  const per=Math.ceil(rec.n/rec.lv);const out=[];
  for(let i=0;i<rec.n;i++){const li=Math.floor(i/per),k=i%per;const num=multi?String(off+i+1):String(li?li*100+k+1:k+1);
    const id=gid+(rec.split?'~'+rec.split:'')+'-u'+num;const rb=ypuRnd(id+'|b');
    const u={id,num,li,level:ypuLevelName(li),beds:rb<0.2?1:rb<0.75?2:3,block:gid,rec};
    const rs=ypuRnd(id+'|s');u.code=rs<0.14?'S':rs<0.23?'L':rs<0.27?'M':rs<0.30?'V':rs<0.62?'R':'O';
    out.push(u);YPU.byId.set(id,u);}
  YPU.units.set(ck,out);return out;}
function ypuParse(id){const m=/^(ypb-[0-9a-f]+)(?:~([A-Z]+))?-u(\d+)$/.exec(String(id||''));return m?{gid:m[1],split:m[2]||'',num:m[3]}:null;}
function ypUnitOf(id){
  if(!id)return null;id=String(id);const hit=YPU.byId.get(id);if(hit)return hit;
  const p=ypuParse(id);if(!p||!YPU.ready)return null;const rec=YPU.blocks.get(p.gid.slice(4,16)+(p.split?'#'+p.split:''));
  if(!rec||rec.t!=='U')return null;ypuUnitsOf(rec,p.gid);return YPU.byId.get(id)||null;}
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
const YPU_MAG='<svg viewBox="0 0 24 24" fill="none" stroke="#1e40af" stroke-width="2.2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>';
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
.ub-ov .yp-step-foot{flex:none;display:flex;flex-direction:column;background:#fff;padding-top:6px}
.ub-ov .yp-step-foot .hwb,.ub-ov .yp-step-foot .hwx{appearance:none;display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;height:48px;margin-top:8px;border-radius:999px;font:700 16px Inter,system-ui,sans-serif;padding:0 16px}
.ub-ov .yp-step-foot .hwb{border:0;background:radial-gradient(120% 160% at 85% 0%,#1a6fff 0%,#0a3fb0 55%,#0b2545 100%);color:#fff}
.ub-ov .yp-step-foot .hwb.or{background:#b8410a}
.ub-ov .yp-step-foot .hwx{border:2px solid #0a3a8c;background:#fff;color:#0a3a8c}
.ub-back{grid-column:1;grid-row:1;justify-self:start;z-index:2;width:36px;height:36px;border:0;background:transparent;color:#fff;font:700 26px/1 Inter,system-ui,sans-serif;padding:0;display:flex;align-items:center;justify-content:center}
.ub-top{margin:6px 0 10px}
.ub-top .yp-feed-mark{width:72px;height:72px}.ub-top .yp-feed-mark svg{width:64px;height:64px}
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
.ub-search{display:flex;align-items:center;gap:8px;height:40px;padding:0 12px;margin:2px 0 10px;border-radius:12px;background:#f6f8fb;border:1px solid rgba(20,33,61,.12);color:#5a6780;font:500 14px Inter,system-ui,sans-serif}
.ub-search svg{flex:none;width:17px;height:17px}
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
.ub-tiles{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:2px 0 8px}
.ub-tile{padding:10px 12px;border-radius:16px;background:#f6f8fb;border:1px solid rgba(20,33,61,.08);box-shadow:0 6px 16px rgba(11,37,69,.05)}
.ub-tile.w{grid-column:1/-1}
.ub-tile .l{font:500 11px/1.2 Inter,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#5a6780}
.ub-tile .n{margin-top:3px;font:700 24px/1.1 Inter,system-ui,sans-serif;color:#1e40af;font-variant-numeric:tabular-nums}
.ub-tile .n.or{color:#b8410a}
.ub-tile .s{margin-top:2px;font:500 12px/1.3 Inter,system-ui,sans-serif;color:#5a6780}
.ub-lv{border-top:1px solid #e3e8f0}
.ub-lvh{display:flex;align-items:center;gap:8px;min-height:46px;padding:4px 0;width:100%}
.ub-lvh .t{flex:1;min-width:0}
.ub-lvh .n{font:600 16px/1.25 Inter,system-ui,sans-serif;color:#0b2545}
.ub-lvh .c{font:500 12px/1.3 Inter,system-ui,sans-serif;color:#5a6780}
.ub-lvh .ub-pill{font-size:11px}
.ub-lvh .ch{width:24px;text-align:center;color:#8a97ad;font-size:15px}
.ub-lv .yp-own-card{margin:2px 0 4px}
.ub-lv.shut .yp-own-card{display:none}
.ub-lvh{appearance:none;-webkit-appearance:none;background:transparent;border:0;text-align:left;font:inherit;cursor:pointer;margin:0}
.ub-lvh .t>div{text-align:left}
.ub-chip i{background:transparent!important;min-width:0!important;height:auto!important;padding:0!important;font-size:12.5px!important;color:#1e40af!important}
.ub-chip.on i{color:#fff!important;opacity:.9}
.ub-chip{padding:0 10px;gap:5px}
.ub-chips{gap:5px}.ub-chip{padding:0 8px!important}

.ub-search input{flex:1;min-width:0;border:0;background:transparent;font:500 14px Inter,system-ui,sans-serif;color:#14213d;outline:none;padding:0;height:38px}
.ub-search input::placeholder{color:#5a6780}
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
.yp-bldg-head .yp-x{position:absolute;top:12px;right:12px;z-index:3;width:36px;height:36px;border-radius:50%;background:#fff;color:#1e40af;box-shadow:0 2px 8px rgba(11,37,69,.18)}
/* Unit block summary card (map popup) */
#yp-unit-pop .card>.yp-bldg-head{margin:0 -22px}
#yp-unit-pop .yp-bldg-head+.yp-card-head{background:none;color:#1e40af;height:auto;min-height:0;margin:2px 0 6px;padding:0}
#yp-unit-pop .yp-bldg-head+.yp-card-head .yp-card-titles{padding:0}
#yp-unit-pop .yp-bldg-head+.yp-card-head h2{color:#1e40af;font:700 22px/1.2 Inter,system-ui,sans-serif;white-space:normal;text-wrap:balance}
/* Unit card (feed) */
#ub-b-card>.yp-bldg-head{margin:-16px -16px 10px;border-radius:24px 24px 0 0}
/* Map house/property card */
#yp-sale-detail .card>.yp-bldg-head{margin:0 -22px}
#yp-sale-detail .yp-bldg-head+.yp-card-head{background:none;color:#1e40af;height:auto;min-height:0;margin:0 -22px 4px;padding:0 22px;display:block;text-align:left}
#yp-sale-detail .yp-bldg-head+.yp-card-head .yp-card-titles{padding:0;text-align:left}
#yp-sale-detail .yp-bldg-head+.yp-card-head h2{color:#1e40af;font:700 24px/1.2 Inter,system-ui,sans-serif;text-align:left}
#yp-sale-detail .yp-bldg-head+.yp-card-head .yp-plink{color:#1a5fd6}
`;
/* ---------- Map: colour, split blocks, taps ---------- */
function ypUnitsDecorate(features){
  if(!YPU.ready)return features;const out=[];
  for(const f of features){const p=f&&f.properties;if(!p||!p.adopted||!p.gameId){out.push(f);continue;}
    const k=String(p.gameId).slice(4,16);const parts=YPU.blocks.get(k+'#');
    if(parts&&parts.length){for(const r of parts)if(YPU.sp[r.key])out.push({type:'Feature',properties:Object.assign({},p,{ub:'U',ubKey:r.key}),geometry:{type:'Polygon',coordinates:[YPU.sp[r.key]]}});continue;}
    const r=YPU.blocks.get(k);if(r)f.properties=Object.assign({},p,{ub:r.t,ubKey:r.key});out.push(f);}
  return out;}
/* Called first by the map's openPopup. true = handled here; a feature = open the normal card with it. */
function ypUnitsTap(feature){
  document.getElementById('yp-unit-pop')?.remove();
  const p=feature&&feature.properties;if(!p||!p.ubKey||!YPU.ready)return null;const rec=YPU.blocks.get(p.ubKey);if(!rec)return null;
  if(rec.t==='U'){ypuOpenPopup(rec,String(p.gameId));return true;}
  if(rec.t==='T'||rec.t==='C')return Object.assign({},feature,{properties:Object.assign({},p,{tone:rec.t==='T'?'townhouse':'commercial'})});
  return null;}
function ypuStats(rec,gid){const us=ypuUnitsOf(rec,gid);let sale=0,rent=0,min=Infinity,max=0;us.forEach(u=>{if(u.code==='S')sale++;if(u.code==='L')rent++;const v=ypHomeSalePrice(u.id);if(v<min)min=v;if(v>max)max=v;});return {total:us.length,sale,rent,min,max};}
function ypuLevelsText(rec){return rec.lv+(rec.lv===1?' Level':' Levels');}
function ypuOpenPopup(rec,gid){
  ypuCss();const S=ypuStats(rec,gid);const L=ypuBlockLetter(rec);const many=ypuComplex(rec).length;
  const d=document.createElement('div');d.id='yp-unit-pop';d.className='ub-ov ub ub-b';d.setAttribute('role','dialog');d.setAttribute('aria-label',ypuTitle(rec));
  d.innerHTML='<div class="card"><div class="yp-card-head"><div class="yp-card-titles"><h2>'+ypuEsc(ypuTitle(rec))+'</h2></div><button type="button" class="yp-x" aria-label="Close">✕</button></div><div class="yp-step-body">'+
   '<div class="yp-feed-top ub-top"><span class="yp-feed-mark" aria-hidden="true">'+YPU_MARK+'</span><div class="yp-feed-copy"><span class="yp-feed-lab">Unit Block</span><b class="yp-feed-big">'+S.total+(S.total===1?' Unit':' Units')+'</b><span class="yp-feed-sub">'+ypuLevelsText(rec)+(L?', Block '+L+' Of '+many:'')+'</span></div></div>'+
   '<div class="ub-tiles"><div class="ub-tile"><div class="l">For Sale</div><div class="n or">'+S.sale+'</div><div class="s">Units</div></div><div class="ub-tile"><div class="l">For Rent</div><div class="n">'+S.rent+'</div><div class="s">Units</div></div>'+
   '<div class="ub-tile w"><div class="l">Price Range</div><div class="n">'+(S.min===S.max?ypuK(S.min):ypuK(S.min)+' – '+ypuK(S.max))+'</div><div class="s">Game Estimates For All '+S.total+' Units</div></div></div>'+
   '</div><div class="yp-step-foot"><button type="button" class="hwb or" id="yp-unit-see">See All Units</button></div></div>';
  d.querySelector('.yp-x').addEventListener('click',()=>{d.remove();try{window.__ygSelect&&window.__ygSelect(null);}catch(e){}});
  d.querySelector('#yp-unit-see').addEventListener('click',()=>{d.remove();ypuOpenList(rec,gid);});
  ypBuildingHeadOn(d.querySelector('.card'),rec);
  document.body.appendChild(d);}
/* ---------- Feed: unit list and unit card (Option B) ---------- */
const V=YPU.view;
function ypuOpenList(rec,gid,keep){
  if(!keep||V.rec!==rec){V.q='';V.open=new Set();}
  Object.assign(V,{on:true,rec,gid,unit:null,mode:'list'});ypuShowFeed();}
function ypuOpenUnit(u){Object.assign(V,{on:true,rec:u.rec,gid:u.block,unit:u,mode:'unit'});if(!V.open)V.open=new Set();ypuShowFeed();}
function ypuShowFeed(){ypuCss();V.internal=true;try{if(typeof ypExclusive==='function')ypExclusive(null);}catch(e){}try{ypShowFeed(typeof ypFeedSectionName==='function'?ypFeedSectionName():'home');}finally{V.internal=false;}ypuMount();const f=document.getElementById('yp-feed');if(f)f.scrollTop=0;}
function ypuClose(){V.on=false;document.getElementById('ub-b-card')?.remove();document.querySelectorAll('#yp-feed > [data-ub-hid]').forEach(s=>{s.style.display='';s.removeAttribute('data-ub-hid');});}
function ypuSection(title,sum,body){return '<section class="yp-week-card yp-feed-sec yp-open ub" id="ub-b-card" aria-label="'+ypuEsc(title)+'"><h2 class="yp-week-title yp-feed-head"><button type="button" class="yp-money-toggle ub-close" aria-label="Back To Map"><span class="yp-money-lab"><span class="yp-week-title">'+ypuEsc(title)+'</span></span><span class="yp-money-chev" aria-hidden="true">▴</span></button></h2><div class="yp-feed-sum">'+sum+'</div><div class="yp-money-body yp-feed-fold">'+body+'</div></section>';}
function ypuMount(){
  if(!V.on)return;const feed=document.getElementById('yp-feed');if(!feed)return;
  feed.querySelectorAll(':scope > *').forEach(s=>{if(s.id!=='ub-b-card'&&s.style.display!=='none'){s.style.display='none';s.setAttribute('data-ub-hid','1');}});
  document.getElementById('ub-b-card')?.remove();
  const t=document.createElement('div');t.innerHTML=V.mode==='unit'?ypuUnitHtml():ypuListHtml();const sec=t.firstElementChild;feed.insertBefore(sec,feed.firstChild);feed.hidden=false;
  if(V.mode==='unit')ypBuildingHeadOn(sec,V.unit);
  if(V.mode==='list'){ypuCss();const p=ypBuildingPic(V.rec);const h=document.createElement('div');h.className='yp-bldg-head';h.dataset.pic=p.name;
    const img=document.createElement('img');img.src=p.src;img.alt='';img.decoding='async';img.width=800;img.height=450;h.appendChild(img);sec.insertBefore(h,sec.firstChild);}
  ypuWire(sec);}
/* The building list shows the units for sale in the block only. */
function ypuRows(){const us=ypuUnitsOf(V.rec,V.gid);return us.map(u=>({u,s:ypuState(u)})).filter(r=>r.u.code==='S'&&!r.s.yours);}
function ypuListHtml(){
  const rec=V.rec,rows=ypuRows();const sibs=ypuComplex(rec);
  const L=ypuBlockLetter(rec);
  const blocks=sibs.length>1?'<div class="ub-blocks" role="group" aria-label="Blocks In This Complex">'+sibs.map((r,i)=>'<button type="button" data-blk="'+ypuEsc(r.key)+'" class="'+(r===rec?'on':'')+'">Block '+ypuLetter(i)+' · '+r.n+' Units</button>').join('')+'</div>':'';
  const sum='<div class="yp-feed-top"><span class="yp-feed-mark" aria-hidden="true">'+YPU_MARK+'</span><div class="yp-feed-copy"><span class="yp-feed-sub">Unit Block, <b>'+ypuLevelsText(rec)+'</b>'+(L?', Block '+L+' Of '+sibs.length:'')+'</span></div></div>';
  const body='<a href="#" class="yp-link yp-feed-open ub-tomap" style="margin:0 0 10px">Back To Map</a>'+blocks+
   '<label class="ub-search">'+YPU_MAG+'<input type="search" id="ub-q" inputmode="search" autocomplete="off" placeholder="Search Unit Number Or Property ID" aria-label="Search Unit Number Or Property ID" value="'+ypuEsc(V.q||'')+'"></label><div id="ub-lvs">'+ypuLevelsHtml(rows)+'</div>'+
   '';
  return ypuSection(ypuTitle(rec),sum,body);}
function ypuMatch(r){
  const q=String(V.q||'').trim().toUpperCase().replace(/^UNIT\s*/,'');if(!q)return true;if(/^\d+$/.test(q))return r.u.num.startsWith(q);const c=ypuCode(r.u);return /^[A-Z]{3}-\d{4}-\d+$/.test(q)?c===q:c.includes(q);}
function ypuLevelsHtml(rows){
  const rec=V.rec;const shown=rows.filter(ypuMatch);
  let html='<h3 class="yp-own-head-label">'+rows.length+(rows.length===1?' Unit':' Units')+' For Sale, By Level</h3>';
  if(!shown.length)return html+'<p class="ub-empty">'+(V.q?'No unit matches that search.':'No units here right now.')+'</p>';
  const per=new Map();ypuUnitsOf(V.rec,V.gid).forEach(u=>per.set(u.li,(per.get(u.li)||0)+1));
  const lis=[...new Set(shown.map(r=>r.u.li))].sort((a,b)=>a-b);
  if(V.q||lis.length===1)lis.forEach(li=>V.open.add(li));else if(![...V.open].some(li=>lis.includes(li)))V.open.add(lis[0]);
  html+=lis.map(li=>{const us=shown.filter(r=>r.u.li===li);const open=V.open.has(li);
    const pill='<span class="ub-pill ub-p-sale">'+us.length+' For Sale</span>';
    return '<div class="ub-lv'+(open?'':' shut')+'"><button type="button" class="ub-lvh" data-li="'+li+'" aria-expanded="'+open+'"><span class="t"><div class="n">'+ypuLevelName(li)+'</div><div class="c">'+us.length+' Of '+per.get(li)+' Units</div></span>'+pill+'<span class="ch">'+(open?'▴':'▾')+'</span></button>'+
     (open?'<article class="yp-own-card" style="cursor:default"><div class="ub-rows">'+us.map(r=>'<div class="ub-row" role="button" tabindex="0" data-u="'+ypuEsc(r.u.id)+'"><div class="ub-l"><div class="ub-id"><span>Property ID:</span> '+ypuCode(r.u)+'</div><div class="ub-meta">Unit '+r.u.num+' · '+r.u.beds+' Bed · '+(r.u.li?r.u.level:'Ground')+'</div></div><div class="ub-r"><div class="ub-amt">'+ypuPrice(r.u,r.s)+'</div><div class="ub-pl">'+ypuPill(r.u,r.s)+'</div></div><span class="ub-go">›</span></div>').join('')+'</div></article>':'')+'</div>';}).join('');
  return html;}
function ypuBox(rows){return '<article class="yp-own-card" style="cursor:default"><dl class="yp-own-figs">'+rows.map(r=>'<div class="yp-own-fig"><dt>'+r[0]+'</dt><dd>'+r[1]+'</dd></div>').join('')+'</dl></article>';}
function ypuUnitHtml(){
  const u=V.unit,s=ypuState(u),name=ypuTitle(u.rec);const sale=u.code==='S'&&!s.yours;
  const big=s.yours?ypuMoney(s.rec&&+s.rec.agreed||s.value):sale?ypuMoney(s.ask):ypuMoney(s.value);
  const sum='<div class="yp-feed-top"><div class="yp-feed-copy"><span class="yp-feed-lab">'+(s.yours?'Price Paid':sale?'Asking Price':'Game Estimate')+'</span><b class="yp-feed-big">'+big+'</b><span class="yp-feed-sub">Unit '+u.num+', <b>'+u.level+'</b>, '+ypuEsc(name)+'</span></div></div>';
  const money=[[sale?'Asking Price':'Game Estimate',ypuMoney(sale?s.ask:s.value)]];if(u.code==='L'||u.code==='R')money.push(['Weekly Rent',ypuMoney(s.rent)]);if(u.code==='M')money.push(['Room Share',ypuMoney(s.share)+' a week']);
  const seller=s.yours?'':'<h3 class="yp-own-head-label">'+(sale?'Seller':'Owner')+'</h3><div class="yp-own-list">'+ypuBox(sale?[['Listed By',YPU_AGENTS[ypuHash(u.id)%YPU_AGENTS.length]],['Weeks Listed',String(1+ypuHash(u.id+'w')%9)]]:[['Owner','Private Owner']])+'</div>';
  let label='Make An Offer',note='',dis=false;
  if(s.yours)label='View Your Unit';else if(s.offer)label='Continue Offer';
  else{let ok=true;try{ok=typeof ypCanOffer!=='function'||ypCanOffer(s.rec,ypReadClock());}catch(e){}if(!ok){dis=true;note='The seller ended talks. You can make a new offer later.';}
    else if(!sale)note='This unit is not listed. The owner may still take an offer.';}
  const body='<a href="#" class="yp-link yp-feed-open ub-tolevel" style="margin:0 0 6px">Back To '+u.level+'</a>'+
   '<h3 class="yp-own-head-label"><span class="yp-property-id"><span class="yp-pid-label">Property ID: </span><span>'+ypuCode(u)+'</span></span></h3><div class="yp-own-list">'+ypuBox(money)+
   ypuBox([['Type','Unit'],['Status',ypuPill(u,s).replace('>Yours<','>'+ypuEsc(s.yours?s.status:'Yours')+'<')],['Bedrooms',String(u.beds)],['Bathrooms',String(u.beds>2?2:1)],['Level',u.level]])+'</div>'+seller+
   '<div class="ub-cta"><button type="button" class="hwb" id="yp-unit-offer"'+(dis?' disabled':'')+'>'+label+'</button>'+(note?'<p class="ub-note">'+note+'</p>':'')+'</div>';
  return ypuSection('Unit '+u.num,sum,body);}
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
    if(t.classList.contains('ub-tomap')||t.classList.contains('ub-close')){e.preventDefault();ypuBackToMap();return;}
    if(t.classList.contains('ub-tolevel')){e.preventDefault();V.open.add(V.unit.li);ypuOpenList(V.rec,V.gid,true);return;}
    if(t.dataset.blk){const r=YPU.blocks.get(t.dataset.blk);if(r)ypuOpenList(r,ypuFullGid(r,r.gid12===V.rec.gid12?V.gid:''));return;}
    if(t.dataset.li!=null){const li=+t.dataset.li;if(V.open.has(li))V.open.delete(li);else V.open.add(li);ypuRelist();return;}
    if(t.dataset.u){const u=YPU.byId.get(t.dataset.u);if(u)ypuOpenUnit(u);return;}
    if(t.id==='yp-unit-offer'){ypuOffer(V.unit);}});
  sec.addEventListener('keydown',e=>{const t=e.target.closest('.ub-row');if(t&&(e.key==='Enter'||e.key===' ')){e.preventDefault();t.click();}});
  const q=sec.querySelector('#ub-q');if(q)q.addEventListener('input',()=>{V.q=q.value;ypuRelist();});}
function ypuRelist(){const box=document.getElementById('ub-lvs');if(box)box.innerHTML=ypuLevelsHtml(ypuRows());}
/* Keep the unit view on top when the feed re-renders; any other feed or map navigation closes it. */
(function hook(){
  if(typeof ypRenderFeed!=='function'||typeof ypShowFeed!=='function'){setTimeout(hook,50);return;}
  const render=ypRenderFeed;ypRenderFeed=function(){const r=render.apply(this,arguments);if(V.on&&!document.getElementById('ub-b-card'))ypuMount();return r;};
  const show=ypShowFeed;ypShowFeed=function(){if(!V.internal&&V.on)ypuClose();return show.apply(this,arguments);};
  if(typeof ypUseMap==='function'){const use=ypUseMap;ypUseMap=function(){if(V.on)ypuClose();return use.apply(this,arguments);};}
  if(typeof ypOpenProperty==='function'){const open=ypOpenProperty;ypOpenProperty=function(id){const u=ypUnitOf(id);if(u){ypuOpenUnit(u);return true;}return open.apply(this,arguments);};}
  if(typeof YP_FEED_TYPES==='object'&&YP_FEED_TYPES&&!YP_FEED_TYPES.commercial)YP_FEED_TYPES.commercial='Commercial';
})();
/* Map house/property card: drawn picture header in place of the old house photo. */
(function saleHook(){
  if(typeof ypOpenSaleDetail!=='function'){setTimeout(saleHook,50);return;}
  const open=ypOpenSaleDetail;ypOpenSaleDetail=function(feature){const r=open.apply(this,arguments);
    try{const card=document.querySelector('#yp-sale-detail > .card');if(card){card.querySelectorAll('.yp-listing-media').forEach(m=>m.remove());ypBuildingHeadOn(card,feature);}}catch(e){console.warn('building picture',e);}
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
function ypBuildingPic(x){
  const rec=ypBuildingRecOf(x);let file='house',tag='House';
  if(rec&&rec.t==='U'){const lv=rec.lv|0;file=lv<=2?'old-brick-duplex':lv===3?'walkup-3-level':lv<=6?'apartment-block-5-level':lv<=9?'coastal-glass-apartments':'high-rise-tower';tag='Unit Block';}
  else if(rec&&rec.t==='T'){file=(rec.n|0)<=2?'new-duplex-townhouse':'villa-row';tag='Townhouse';}
  else if(rec&&rec.t==='C'){file='walkup-3-level';tag='Commercial';}
  else if(ypBuildingHousePrice(x)<1500000)file='house-suburban';
  return {src:'images/buildings/'+file+'.webp',tag,type:rec?rec.t:'H',name:file};}
/* The price the house sale card shows (asking, agreed or the player's listed price), so the picture matches it.
   Houses worth $1,500,000 or more keep the ocean picture; cheaper houses get the suburban picture. */
function ypBuildingHousePrice(x){
  try{
    let id='';
    if(typeof x==='string')id=x;else if(x&&typeof x==='object'){const p=x.properties||x;id=String(p.gameId||p.id||'');}
    if(!id)return 0;
    const rec=typeof ypBuyFor==='function'?ypBuyFor(id):null;const st=rec?rec.status:'open';
    const agreed=['finance-choice','finance-pending','approved','contract','owned'].includes(st);
    const item=(x&&typeof x==='object'&&x.type==='Feature')?x:{feature:x&&x.feature,id,geometry:x&&x.geometry};
    let price=agreed?rec.agreed:(typeof ypListingSalePrice==='function'?ypListingSalePrice(id,item,rec):0);
    const isInvestment=st==='owned'&&typeof ypIsInvestment==='function'&&ypIsInvestment(id);
    const isResidence=st==='owned'&&rec&&rec.intent==='live'&&!isInvestment;
    if(!isResidence&&typeof ypSaleDetailOverrides==='function'){const ov=ypSaleDetailOverrides(id,rec,st,price,[],[]);if(ov&&ov.price>0)price=ov.price;}
    return +price||0;
  }catch(e){return 0;}}
function ypBuildingHead(x){
  ypuCss();const p=ypBuildingPic(x);const h=document.createElement('div');h.className='yp-bldg-head';h.dataset.pic=p.name;
  const img=document.createElement('img');img.src=p.src;img.alt='';img.decoding='async';img.width=800;img.height=450;h.appendChild(img);
  const tag=document.createElement('span');tag.className='yp-bldg-tag';tag.textContent=p.tag;h.appendChild(tag);return h;}
/* Puts the picture above the card's header and moves the header's own close button onto the picture. */
function ypBuildingHeadOn(card,x){
  if(!card||card.querySelector(':scope > .yp-bldg-head'))return;
  const h=ypBuildingHead(x);const head=card.querySelector(':scope > .yp-card-head, :scope > .hwh, :scope > .yp-week-title');
  card.insertBefore(h,head||card.firstChild);
  const x0=head&&head.querySelector(':scope > .yp-x');if(x0)h.appendChild(x0);}
window.ypUnits={pic:ypBuildingPic,ready:YPU.readyP,decorate:ypUnitsDecorate,tap:ypUnitsTap,openList:ypuOpenList,openUnit:ypuOpenUnit,data:YPU};
