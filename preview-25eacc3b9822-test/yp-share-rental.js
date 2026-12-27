/* Your Plot Share Rental (Step 2).
   Lets players split a For Rent property with Connections. Household limit depends on the home: apartments/units bedrooms + 1, houses 2 per bedroom up to 6 (window.ypMaxHouseholdFor).
   Backed by test Supabase tables share_rental_deals / share_rental_members and yp_*_share_rental* RPCs.
   yp-cloud.js is untouched: this file only reads window.ypCloud.sb / window.ypCloud.user. */
(function(){
'use strict';
if(window.ypShareRentalLoaded)return;
window.ypShareRentalLoaded=1;

var S={deals:null,loaded:false,loading:null,uid:null,lastLoad:0,msg:'',busy:{},applying:{}};
var PREVIEW=null; /* test-only preview state set by window.ypShareRentalPreview (never writes to server) */

function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function fmt(n){var v=Math.round(+n||0);return (v<0?'-':'')+'$'+Math.abs(v).toLocaleString('en-AU');}
function fmtPct(n){var v=Math.round((+n||0)*100)/100;return (v%1===0?String(v):v.toFixed(2).replace(/0$/,''))+'%';}
function cloud(){return window.ypCloud||null;}
function user(){var c=cloud();return c&&c.user?c.user:null;}
function myUid(){if(PREVIEW&&PREVIEW.uid)return PREVIEW.uid;var u=user();return u?u.id:null;}
function signedIn(){return !!PREVIEW||!!user();}
function sbReady(){var c=cloud();if(c&&c.sb)return Promise.resolve(c.sb);return Promise.reject(new Error('Could not reach the server. Try again.'));}
function niceErr(e){
  var m=String(e&&e.message||e||'');
  if(/sign in|not reach/i.test(m))return 'Could not reach the server. Try again.';
  if(/fetch|network|load failed/i.test(m))return 'Could not reach the server. Check your connection and try again.';
  return m||'That did not go through. Try again.';
}
function rpc(name,args){
  if(PREVIEW&&PREVIEW.rpc)return Promise.resolve(PREVIEW.rpc(name,args||{}));
  return sbReady().then(function(sb){return sb.rpc(name,args||{});}).then(function(r){
    if(r.error)throw new Error(niceErr(r.error));
    return r.data;
  });
}

function readMyMoney(){
  if(PREVIEW&&PREVIEW.money)return Object.assign({},PREVIEW.money);
  try{
    if(typeof ypReadPlayerMoney==='function'){
      var m=ypReadPlayerMoney();
      if(m&&(m.bank!=null||m.incomeWk!=null)){
        return {
          cash:m.bank!=null?Math.round(+m.bank):0,
          incomeWk:m.incomeWk!=null?Math.round(+m.incomeWk):0,
          expenseWk:m.expenseWk!=null?Math.round(+m.expenseWk):0
        };
      }
    }
  }catch(e){}
  var cash=(typeof G!=='undefined'&&G&&Number.isFinite(+G.cash))?Math.round(+G.cash):0;
  return {cash:cash,incomeWk:0,expenseWk:0};
}

/* ---------- styles (matches Your Plot Home feed cards & Connections) ---------- */
var CSS=''+
'#yp-sim-conn-share-rentals{color:#14213d}'+
'#yp-sim-conn-share-rentals .yp-sr-sub,#yp-share-rental-sheet .yp-sr-sub{margin:16px 0 8px;color:#ff8a33;font:800 16px/1.2 Inter,system-ui,sans-serif;text-align:left}'+
'#yp-sim-conn-share-rentals .yp-sr-sub:first-child,#yp-share-rental-sheet .yp-sr-sub:first-child{margin-top:4px}'+
'#yp-sim-conn-share-rentals .yp-sr-list,#yp-share-rental-sheet .yp-sr-list{display:flex;flex-direction:column;gap:10px;margin:0 0 4px}'+
'#yp-sim-conn-share-rentals .yp-sr-box,#yp-share-rental-sheet .yp-sr-box{display:block;width:100%;box-sizing:border-box;margin:0;padding:12px 14px;border:1px solid rgba(20,33,61,.08);border-radius:16px;background:#f6f8fb;color:#14213d;text-align:left;box-shadow:0 6px 16px rgba(11,37,69,.05)}'+
'#yp-sim-conn-share-rentals .yp-sr-text,#yp-share-rental-sheet .yp-sr-text{margin:0;font:500 15px/1.4 Inter,system-ui,sans-serif;color:#14213d;overflow-wrap:anywhere}'+
'#yp-sim-conn-share-rentals .yp-sr-text b,#yp-share-rental-sheet .yp-sr-text b{font-weight:700}'+
'#yp-sim-conn-share-rentals .yp-sr-note,#yp-share-rental-sheet .yp-sr-note{margin:4px 0 0;font:400 14px/1.45 Inter,system-ui,sans-serif;color:#3d4a63}'+
'#yp-sim-conn-share-rentals .yp-sr-row,#yp-share-rental-sheet .yp-sr-row{display:flex;align-items:center;justify-content:space-between;gap:10px}'+
'#yp-sim-conn-share-rentals .yp-sr-actions,#yp-share-rental-sheet .yp-sr-actions{display:flex;gap:10px;margin:12px 0 0}'+
'.yp-sr-btn{appearance:none;-webkit-appearance:none;flex:1;min-height:44px;margin:0;padding:0 16px;border:0;border-radius:999px;font:700 15px/1.2 Inter,system-ui,sans-serif;cursor:pointer;white-space:nowrap}'+
'.yp-sr-btn-primary{background:#b8410a;color:#fff;box-shadow:0 6px 14px rgba(196,71,11,.25)}'+
'.yp-sr-btn-soft{background:#e6ebf3;color:#14213d}'+
'.yp-sr-btn-small{flex:0 0 auto;min-height:38px;padding:0 16px;font-size:14px}'+
'.yp-sr-btn[disabled]{opacity:.52;cursor:default}'+
'.yp-sr-pill{flex:0 0 auto;padding:6px 12px;border-radius:999px;background:#e6ebf3;color:#3d4a63;font:700 13px/1.2 Inter,system-ui,sans-serif;white-space:nowrap}'+
'.yp-sr-pill-on{background:#e3f4e8;color:#1d6b36}'+
'.yp-sr-pill-wait{background:#fff1e4;color:#b8410a}'+
'.yp-sr-msg{margin:10px 2px 0;min-height:0;font:500 13.5px/1.4 Inter,system-ui,sans-serif;color:#3d4a63;text-align:left}'+
'.yp-sr-msg:empty{display:none}'+
'.yp-sr-err{color:#b91c1c}'+
'.yp-sr-ok{color:#1d6b36}'+
'#yp-rent-share-btn{margin-top:8px;background:#e6ebf3;color:#14213d;box-shadow:none}'+
'#yp-share-rental-sheet{position:fixed;inset:0;z-index:10040;display:flex;align-items:flex-end;justify-content:center;padding:12px;background:rgba(11,22,42,.52);box-sizing:border-box}'+
'#yp-share-rental-sheet .yp-sr-dialog{width:100%;max-width:430px;max-height:90vh;overflow:auto;padding:18px 18px calc(20px + env(safe-area-inset-bottom,0px));border-radius:24px;background:#fff;color:#14213d;font-family:Inter,system-ui,sans-serif;box-shadow:0 24px 60px rgba(11,22,42,.35);box-sizing:border-box}'+
'#yp-share-rental-sheet .yp-sr-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 12px}'+
'#yp-share-rental-sheet .yp-sr-head h2{margin:0;font:700 20px/1.2 Inter,system-ui,sans-serif;color:#1e40af}'+
'#yp-share-rental-sheet .yp-sr-close{appearance:none;width:36px;height:36px;border:0;border-radius:999px;background:#e6ebf3;color:#14213d;font:700 20px/1 Inter,system-ui,sans-serif;cursor:pointer}'+
'#yp-share-rental-sheet .yp-sr-presets{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px}'+
'#yp-share-rental-sheet .yp-sr-preset{appearance:none;padding:7px 13px;border:1px solid rgba(20,33,61,.12);border-radius:999px;background:#fff;color:#14213d;font:700 13px/1.2 Inter,system-ui,sans-serif;cursor:pointer}'+
'#yp-share-rental-sheet .yp-sr-preset.on{background:#fff1e4;border-color:#ff8a33;color:#b8410a}'+
'#yp-share-rental-sheet .yp-sr-pct-wrap{display:flex;align-items:center;gap:6px;flex:0 0 auto}'+
'#yp-share-rental-sheet .yp-sr-pct{width:76px;height:36px;padding:0 10px;border:1px solid rgba(20,33,61,.18);border-radius:10px;background:#fff;color:#14213d;font:700 16px/1 Inter,system-ui,sans-serif;text-align:right;box-sizing:border-box;-moz-appearance:textfield;appearance:textfield}'+
'#yp-share-rental-sheet .yp-sr-pct::-webkit-outer-spin-button,#yp-share-rental-sheet .yp-sr-pct::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}'+
'#yp-share-rental-sheet .yp-sr-sticky{position:sticky;bottom:-20px;margin:14px -18px -20px;padding:12px 18px calc(16px + env(safe-area-inset-bottom,0px));background:#fff;border-top:1px solid rgba(20,33,61,.08)}'+
'#yp-share-rental-sheet .yp-sr-kv{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin:6px 0 0;font:500 14px/1.45 Inter,system-ui,sans-serif;color:#14213d}'+
'#yp-share-rental-sheet .yp-sr-kv:first-child{margin-top:0}'+
'#yp-share-rental-sheet .yp-sr-kv span{color:#3d4a63}'+
'#yp-share-rental-sheet .yp-sr-kv b{font-weight:700;text-align:right}';

function addCss(){
  if(document.getElementById('yp-share-rental-css'))return;
  var el=document.createElement('style');
  el.id='yp-share-rental-css';
  el.textContent=CSS;
  document.head.appendChild(el);
}

function mk(tag,cls,html){
  var el=document.createElement(tag);
  if(cls)el.className=cls;
  if(html!=null)el.innerHTML=html;
  return el;
}
function btn(cls,label,fn,id,dis){
  var b=document.createElement('button');
  b.type='button';
  b.className='yp-sr-btn '+cls;
  b.textContent=label;
  if(id)b.id=id;
  if(dis)b.disabled=true;
  if(fn)b.addEventListener('click',fn);
  return b;
}

/* ---------- shared household capacity (Dec 22 2026 rules) ----------
   Apartments & Units: bedrooms + 1 (1 bed = 2, 2 bed = 3, 3 bed = 4).
   Houses (and Townhouses / Villas): 2 per bedroom, capped at 6 (2 bed = 4, 3 to 5 bed = 6).
   Everyone living there (owners, fellow renters, housemates, boarders, room sharers) shares this one cap.
   Beds unknown: 3. Max 3 owners on any property is enforced separately in yp-co-ownership.js. */
function ypHouseholdIds(id,prop){
  var ids=[],add=function(v){v=String(v==null?'':v).trim();if(v&&ids.indexOf(v)<0)ids.push(v);};
  add(id);
  if(prop&&typeof prop==='object'){add(prop.footprintId);add(prop.id);add(prop.gameId);}
  ids.slice().forEach(function(x){try{var r=typeof ypRentByAny==='function'?ypRentByAny(x):null;if(r){add(r.footprintId);add(r.id);}}catch(e){}});
  return ids;
}
function ypHouseholdTypeOf(id,prop){
  var ids=ypHouseholdIds(id,prop),t='';
  if(prop&&typeof prop==='object'&&prop.type)t=String(prop.type);
  if(!t){for(var i=0;i<ids.length&&!t;i++){try{if(typeof ypTypeOverride==='function')t=String(ypTypeOverride(ids[i])||'');}catch(e){}}}
  if(!t){for(var j=0;j<ids.length&&!t;j++){try{var u=typeof ypUnitOf==='function'?ypUnitOf(ids[j]):null;if(u&&typeof ypuTypeOf==='function')t=String(ypuTypeOf(u.rec,u.id)||'');else if(u)t='Unit';}catch(e){}}}
  if(!t){for(var k=0;k<ids.length;k++){if(/-u\d+$/.test(ids[k])||/^[A-Z]{3}-\d{3,4}-\d{1,4}$/.test(ids[k])){t='Unit';break;}}}
  return t||'House';
}
function ypHouseholdPicBeds(id,prop){
  if(typeof ypHousePicRoomBeds!=='function'||typeof ypHousePicAnyBeds==='undefined'||!ypHousePicAnyBeds)return 0;
  var ids=ypHouseholdIds(id,prop);
  for(var i=0;i<ids.length;i++){
    try{var n=ypHousePicRoomBeds(ids[i],prop);if(n>0)return n;}catch(e){}
  }
  return 0;
}
function ypHouseholdBedsOf(id,prop){
  var picBeds=ypHouseholdPicBeds(id,prop);if(picBeds>0)return picBeds;
  if(prop&&typeof prop==='object'&&prop.beds!=null&&+prop.beds>0)return +prop.beds|0;
  var ids=ypHouseholdIds(id,prop);
  for(var i=0;i<ids.length;i++){
    var bid=ids[i],item=null;
    try{var r=typeof ypRentByAny==='function'?ypRentByAny(bid):null;if(r)item=r;}catch(e){}
    if(!item){try{item=(typeof ypBuyFor==='function'?ypBuyFor(bid):null)||{};}catch(e){item={};}}
    /* ypHomeBeds answers 3 when the building outline is unknown, so only trust it when the outline is known (or the id is a unit / has a bedroom fix). */
    try{
      if(typeof ypHomeBeds==='function'){
        var known=false;
        try{known=!!(typeof ypUnitOf==='function'&&ypUnitOf(bid));}catch(e){}
        try{if(!known&&typeof ypuFixBeds==='function'&&ypuFixBeds(bid)>0)known=true;}catch(e){}
        try{if(!known&&typeof ypFeedHouseGeometry==='function'&&typeof ypFeedHouseArea==='function')known=ypFeedHouseArea(ypFeedHouseGeometry(bid,item))>0;}catch(e){}
        if(known){var h=ypHomeBeds(bid,item)|0;if(h>0)return h;}
      }
    }catch(e){}
  }
  return 0;
}
function ypMaxHouseholdFor(id,prop){
  var beds=ypHouseholdBedsOf(id,prop);
  if(!(beds>0))return 3;
  var t=ypHouseholdTypeOf(id,prop);
  if(t==='Apartment'||t==='Unit')return beds+1;
  return Math.min(6,Math.max(2,beds*2));
}
window.ypMaxHouseholdFor=ypMaxHouseholdFor;
window.ypHouseholdTypeOf=ypHouseholdTypeOf;
/* Other people already living in this home besides the renters on the lease: connection boarders (active or invited) and room share boarders. */
function ypHouseholdBoardersAt(id,prop){
  var ids=ypHouseholdIds(id,prop),n=0,seen={};
  var match=function(pid){pid=String(pid||'');if(!pid)return false;if(ids.indexOf(pid)>=0)return true;for(var i=0;i<ids.length;i++){try{if(sameRentalId(ids[i],pid))return true;}catch(e){}}return false;};
  try{
    var rows=(window.ypBoardingNotifySource&&window.ypBoardingNotifySource().rows)||[];
    rows.forEach(function(r){if(!r||r.my_role!=='host'||(r.status!=='active'&&r.status!=='pending'))return;if(!match(r.property_id))return;var k='c:'+r.id;if(!seen[k]){seen[k]=1;n++;}});
  }catch(e){}
  try{
    if(typeof G!=='undefined'&&G&&G.ypConnBoarding){Object.keys(G.ypConnBoarding).forEach(function(k){var x=G.ypConnBoarding[k];if(!x||x.role!=='host'||(x.status!=='active'&&x.status!=='pending'))return;if(!match(x.propertyId))return;var kk='c:'+k;if(!seen[kk]){seen[kk]=1;n++;}});}
  }catch(e){}
  ids.forEach(function(x){
    try{var L=typeof ypBoardListing==='function'?ypBoardListing(x):null;(L&&L.boarders||[]).forEach(function(b,i){if(!b||b.endedWeek)return;var kk='m:'+x+':'+(b.id||b.who||i);if(!seen[kk]){seen[kk]=1;n++;}});}catch(e){}
  });
  return n;
}

/* ---------- split math ---------- */
function equalPcts(n){
  n=Math.max(1,Math.round(+n||1));
  if(n<=1)return [100];
  /* Split 100.00 into n shares of 2 decimals; the first share takes the rounding difference so the total is exactly 100.00. */
  var each=Math.floor(10000/n)/100,out=[],rest=0;
  for(var i=1;i<n;i++){out.push(each);rest+=each;}
  out.unshift(Math.round((100-rest)*100)/100);
  return out;
}
/* Rent split presets for 2 to 6 people. */
function splitPresets(n){
  if(n===2)return [{k:'equal',label:'50 / 50',v:[50,50]},{k:'6040',label:'60 / 40',v:[60,40]},{k:'7030',label:'70 / 30',v:[70,30]}];
  if(n===3)return [{k:'equal',label:'Equal',v:[33.34,33.33,33.33]},{k:'5025',label:'50 / 25 / 25',v:[50,25,25]},{k:'4030',label:'40 / 30 / 30',v:[40,30,30]}];
  var out=[{k:'equal',label:'Equal',v:equalPcts(n)}];
  if(n>3){
    /* You pay 40%, everyone else shares the other 60% equally. */
    var each=Math.floor(6000/(n-1))/100,v=[40],sum=40;
    for(var i=1;i<n-1;i++){v.push(each);sum+=each;}
    v.push(Math.round((100-sum)*100)/100);
    out.push({k:'you40',label:'You 40 / Others Equal',v:v});
  }
  return out;
}
function computeShares(pcts,weeklyRent,bondAmount){
  var rentTotal=Math.round(+weeklyRent||0);
  var bondTotal=Math.round(+bondAmount||0);
  var out=[],rSum=0,bSum=0;
  for(var i=0;i<pcts.length;i++){
    var p=Math.round((+pcts[i]||0)*100)/100;
    var r=Math.round(rentTotal*(p/100));
    var b=Math.round(bondTotal*(p/100));
    out.push({pct:p,rent:r,bond:b});
    rSum+=r;bSum+=b;
  }
  if(out.length){
    out[0].rent+=(rentTotal-rSum);
    out[0].bond+=(bondTotal-bSum);
  }
  return out;
}

/* ---------- apply active Share Rental to player simulation save (idempotent) ---------- */
function applyActiveDeals(deals){
  if(PREVIEW||!Array.isArray(deals)||typeof G==='undefined'||!G)return;
  deals.forEach(function(d){
    if(!d||d.status!=='active'||d.my_applied_to_save||S.applying[d.id])return;
    G.ypShareRentalsApplied=G.ypShareRentalsApplied||{};
    var alreadyLocal=!!G.ypShareRentalsApplied[d.id];
    S.applying[d.id]=true;
    try{
      if(!alreadyLocal){
        var bondShare=Math.round(+d.my_bond_share||0);
        var rentShare=Math.round(+d.my_weekly_rent_share||0);
        var leaseWks=Math.max(4,Math.round(+d.lease_weeks||52));
        var months=Math.max(3,Math.round(leaseWks/4.33));
        var week=G.week|0;
        var starting=!G.homeChosen&&!G.clockOn;
        if(isExistingRentalShare(d)&&d.my_role==='initiator'&&livesInRental(d)){
          /* Already renting this home: keep the lease, just move to the new rent share. */
          G.lease.rent=rentShare;
          G.lease.shared=true;
          G.lease.shareDealId=d.id;
          G.lease.totalRent=Math.round(+d.weekly_rent||0);
          G.lease.sharePct=+d.my_share_pct||0;
          G.ypShareRentalsApplied[d.id]={at:Date.now(),bondDeducted:0,weeklyRentShare:rentShare,existingRental:true};
          if(typeof save==='function')save();
          if(typeof hud==='function')hud();
          rpc('yp_mark_share_rental_applied',{p_deal_id:d.id}).then(function(){d.my_applied_to_save=true;delete S.applying[d.id];},function(){delete S.applying[d.id];});
          return;
        }
        G.cash=(+G.cash||0)-bondShare;
        G.housing='rent';
        G.homeChosen=1;
        G.clockOn=1;
        if(starting)G.acc=0;
        if(d.property_suburb)G.placeName=d.property_suburb;
        G.lease={
          id:d.property_id,
          addr:d.property_suburb||d.property_title||'Shared rental',
          rent:rentShare,
          months:months,
          start:week,
          end:week+leaseWks,
          m2m:0,
          shared:true,
          shareDealId:d.id,
          totalRent:Math.round(+d.weekly_rent||0),
          sharePct:+d.my_share_pct||0
        };
        if(G.tut){G.tut.home=1;G.tut.done=1;}
        G.ypShareRentalsApplied[d.id]={at:Date.now(),bondDeducted:bondShare,weeklyRentShare:rentShare};
        if(typeof log==='function')log('Share Rental active at '+(d.property_title||d.property_id)+': bond share '+fmt(bondShare)+', rent share '+fmt(rentShare)+'/wk',-bondShare);
        if(typeof save==='function')save();
        if(typeof hud==='function')hud();
        if(typeof ypSyncHeader==='function')ypSyncHeader();
        if(typeof ypSyncRentChoice==='function')ypSyncRentChoice();
      }
      rpc('yp_mark_share_rental_applied',{p_deal_id:d.id}).then(function(){
        d.my_applied_to_save=true;
        delete S.applying[d.id];
      },function(){
        delete S.applying[d.id];
      });
    }catch(e){
      delete S.applying[d.id];
    }
  });
}

/* ---------- load & data ---------- */
function load(force){
  if(!signedIn()){S.deals=[];S.loaded=true;S.uid=null;return Promise.resolve();}
  var id=myUid();
  if(S.uid!==id){S.uid=id;S.deals=null;S.loaded=false;S.msg='';}
  if(S.loading&&!force)return S.loading;
  if(!force&&S.loaded&&Date.now()-S.lastLoad<12000)return Promise.resolve();
  S.loading=rpc('yp_list_my_share_rentals',{}).then(function(data){
    S.deals=Array.isArray(data)?data:[];
    S.loaded=true;
    S.lastLoad=Date.now();
    S.loading=null;
    applyActiveDeals(S.deals);
    renderFeedCard();
  },function(){
    S.loading=null;
    S.loaded=true;
    renderFeedCard();
  });
  return S.loading;
}

/* Keep this sheet above the iPhone keyboard. iPhone Safari draws the keyboard OVER the page: the layout
   stays full height and only window.visualViewport shrinks, so a position:fixed;inset:0 overlay keeps its
   bottom half (and the box being typed in) hidden under the keyboard. While the keyboard is up, fit the
   overlay to the visible area and scroll the focused box into the middle of the dialog. */
function ypSheetFitKeyboard(wrap,dlg){
  var vv=window.visualViewport;
  if(!vv||!wrap||!dlg)return function(){};
  var timers=[],off=false,kbWas=false;
  var savedPad=dlg.style.paddingBottom;
  function isField(el){return !!el&&/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)&&!/^(checkbox|radio|button|submit|range|hidden)$/.test(el.type||'');}
  function kbUp(){return (window.innerHeight-(vv.offsetTop+vv.height))>100||(vv.height<window.innerHeight-100);}
  function place(){
    if(off)return;
    if(!wrap.isConnected){stop();return;}
    var kb=kbUp();
    if(kb){
      wrap.style.top=vv.offsetTop+'px';
      wrap.style.height=vv.height+'px';
      wrap.style.bottom='auto';
      wrap.style.alignItems='flex-start';
      dlg.style.maxHeight=Math.max(200,Math.floor(vv.height-24))+'px';
      dlg.style.paddingBottom='48px';
      kbWas=true;
    }else if(kbWas){
      wrap.style.top='';wrap.style.height='';wrap.style.bottom='';wrap.style.alignItems='';
      dlg.style.maxHeight='';dlg.style.paddingBottom=savedPad;
      kbWas=false;
    }
  }
  function reveal(el){
    if(off||!el||!dlg.contains(el)||!wrap.isConnected)return;
    place();
    if(!kbUp())return;
    var dr=dlg.getBoundingClientRect(),er=el.getBoundingClientRect();
    var visTop=Math.max(dr.top,vv.offsetTop)+12,visBottom=Math.min(dr.bottom,vv.offsetTop+vv.height)-12;
    /* a sticky button bar pinned to the bottom of the dialog covers anything behind it */
    var sticky=dlg.querySelector('.yp-sr-sticky,.yp-bd-sticky,.yp-co-sticky');
    if(sticky){var stk=sticky.getBoundingClientRect();if(stk.height>0&&stk.top<visBottom&&stk.bottom>visTop)visBottom=Math.max(visTop+60,stk.top-8);}
    if(er.top>=visTop&&er.bottom<=visBottom)return; /* already in view: leave the dialog where it is */
    /* scroll just enough to bring the box fully into the visible part of the dialog */
    var delta=er.bottom>visBottom?Math.ceil(er.bottom-visBottom):Math.floor(er.top-visTop);
    var before=dlg.scrollTop;
    dlg.scrollTop=before+delta;
    if(delta>0&&dlg.scrollTop<before+delta-2){
      /* not enough room below yet: add padding so the box can move up */
      dlg.style.paddingBottom=(parseFloat(getComputedStyle(dlg).paddingBottom)||0)+(before+delta-dlg.scrollTop)+24+'px';
      dlg.scrollTop=before+delta;
    }
  }
  function onVv(){
    place();
    var a=document.activeElement;
    if(isField(a)&&dlg.contains(a))reveal(a);
  }
  function onFocus(e){
    var el=e.target;
    if(!isField(el))return;
    [60,300,600].forEach(function(ms){timers.push(setTimeout(function(){if(document.activeElement===el)reveal(el);},ms));});
  }
  function onBlur(){timers.push(setTimeout(place,150));timers.push(setTimeout(place,450));}
  function stop(){
    if(off)return;off=true;
    vv.removeEventListener('resize',onVv);vv.removeEventListener('scroll',onVv);
    dlg.removeEventListener('focusin',onFocus);dlg.removeEventListener('focusout',onBlur);
    timers.forEach(clearTimeout);timers=[];
  }
  vv.addEventListener('resize',onVv);vv.addEventListener('scroll',onVv);
  dlg.addEventListener('focusin',onFocus);dlg.addEventListener('focusout',onBlur);
  return stop;
}
/* Percent boxes: decimal keypad, select the current number on tap so it is easy to replace,
   and never redraw while the player is still typing. */
function ypPctField(inp){
  inp.type='text';
  inp.setAttribute('inputmode','decimal');
  inp.setAttribute('autocomplete','off');
  inp.setAttribute('enterkeyhint','done');
  inp.addEventListener('focus',function(){setTimeout(function(){try{if(document.activeElement===inp)inp.select();}catch(e){}},0);});
  inp.addEventListener('input',function(){
    var v=inp.value.replace(/[^0-9.]/g,'').replace(/(\..*)\./g,'$1');
    if(v!==inp.value)inp.value=v;
  });
  inp.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();inp.blur();}});
}

/* ---------- Share Rental Setup Sheet ---------- */
function openShareRentalSheet(prop,initHousemates){
  addCss();
  var old=document.getElementById('yp-share-rental-sheet');
  if(old)old.remove();

  var weeklyRent=Math.round(+prop.weeklyRent||0);
  var bondAmount=Math.round(prop.bond!=null?+prop.bond:(weeklyRent*4));
  var leaseWeeks=Math.max(4,Math.round(+prop.leaseWeeks||52));
  var myMoney=readMyMoney();
  var beds=ypHouseholdBedsOf(prop.id,prop);
  var maxTotal=ypMaxHouseholdFor(prop.id,prop);
  var maxPick=Math.max(1,maxTotal-1);

  var st={
    housemates:Array.isArray(initHousemates)?initHousemates.slice(0,maxPick):[],
    pcts:[],
    preset:'equal',
    busy:false,
    err:'',
    okMsg:''
  };

  function resetPcts(){
    st.pcts=equalPcts(1+st.housemates.length);
    st.preset='equal';
  }
  resetPcts();

  var wrap=document.createElement('div');
  wrap.id='yp-share-rental-sheet';
  wrap.setAttribute('role','dialog');
  wrap.setAttribute('aria-modal','true');
  wrap.setAttribute('aria-label','Share Rental');
  var dlg=mk('div','yp-sr-dialog');
  wrap.appendChild(dlg);

  var kbOff=function(){};
  function close(){kbOff();wrap.remove();}
  wrap.addEventListener('click',function(e){if(e.target===wrap)close();});

  function draw(){
    dlg.innerHTML='';
    var head=mk('div','yp-sr-head');
    head.appendChild(mk('h2','', 'Share Rental'));
    var x=mk('button','yp-sr-close','&times;');
    x.type='button';x.setAttribute('aria-label','Close');
    x.addEventListener('click',close);
    head.appendChild(x);
    dlg.appendChild(head);

    /* Property summary */
    dlg.appendChild(mk('h3','yp-sr-sub','Property'));
    var pbox=mk('div','yp-sr-box');
    pbox.appendChild(mk('p','yp-sr-text','<b>'+esc(prop.title||prop.id)+'</b>'+(prop.suburb?' &middot; '+esc(prop.suburb):'')));
    var kv1=mk('div','yp-sr-kv','<span>Total weekly rent</span><b>'+fmt(weeklyRent)+' / wk</b>');
    var kv2=mk('div','yp-sr-kv','<span>Total bond (4 weeks)</span><b>'+fmt(bondAmount)+'</b>');
    var kv3=mk('div','yp-sr-kv','<span>Lease term</span><b>'+leaseWeeks+' simulation weeks</b>');
    pbox.append(kv1,kv2,kv3);
    dlg.appendChild(pbox);
    if(beds===1){
      var nbox=mk('div','yp-sr-box yp-sr-share-room');nbox.style.marginTop='10px';
      nbox.appendChild(mk('p','yp-sr-note',"This is a 1-bedroom home, so you'll be sharing a room."));
      dlg.appendChild(nbox);
    }

    /* Housemates */
    dlg.appendChild(mk('h3','yp-sr-sub',maxTotal===2?'Housemate (max 2 total)':('Housemates (max '+maxTotal+' total)')));
    var chooseWrap=mk('div','yp-sr-actions');
    chooseWrap.style.marginTop='0';
    chooseWrap.style.marginBottom='10px';
    chooseWrap.appendChild(btn('yp-sr-btn-soft',st.housemates.length?('Change '+(maxPick===1?'Housemate':'Housemates')+' ('+(1+st.housemates.length)+' of '+maxTotal+')'):('Choose '+(maxPick===1?'Housemate':'Housemates')),function(){
      if(typeof window.ypOpenConnectionPicker!=='function'){
        st.err='Connections picker is not ready yet.';draw();return;
      }
      window.ypOpenConnectionPicker({
        title:maxPick===1?'Choose Housemate (1)':('Choose Housemates (up to '+maxPick+')'),
        maxPick:maxPick,
        onSelect:function(picked){
          if(!Array.isArray(picked))return;
          st.housemates=picked.slice(0,maxPick);
          st.err='';st.okMsg='';
          resetPcts();
          draw();
        }
      });
    },'yp-sr-choose-btn',st.busy));
    dlg.appendChild(chooseWrap);

    var people=[{user_id:myUid()||'me',name:'You',isMe:true}].concat(
      st.housemates.map(function(h){return {user_id:h.user_id,name:h.name,isMe:false};})
    );

    if(st.housemates.length===0){
      var empty=mk('div','yp-sr-box');
      empty.appendChild(mk('p','yp-sr-note',(maxPick===1?'Pick 1 player from your Connections to split the rent and bond.':'Pick 1 to '+maxPick+' players from your Connections to split the rent and bond.')+' If someone is not connected yet, you can search and send a connection request inside the picker.'));
      dlg.appendChild(empty);
    }else{
      /* Presets */
      var presets=splitPresets(people.length);
      var prow=mk('div','yp-sr-presets');
      presets.forEach(function(pr){
        var pb=mk('button','yp-sr-preset'+(st.preset===pr.k?' on':''),esc(pr.label));
        pb.type='button';
        pb.addEventListener('click',function(){st.pcts=pr.v.slice();st.preset=pr.k;st.err='';draw();});
        prow.appendChild(pb);
      });
      dlg.appendChild(prow);

      var shares=computeShares(st.pcts,weeklyRent,bondAmount);
      var sumPct=Math.round(st.pcts.reduce(function(a,b){return a+(+b||0);},0)*100)/100;
      var pctOk=Math.abs(sumPct-100)<=0.01&&st.pcts.every(function(p){return +p>0&&+p<=100;});

      var list=mk('div','yp-sr-list');
      people.forEach(function(person,idx){
        var sh=shares[idx]||{pct:0,rent:0,bond:0};
        var b=mk('div','yp-sr-box');
        var row=mk('div','yp-sr-row');
        row.appendChild(mk('p','yp-sr-text','<b>'+esc(person.name)+'</b>'+(person.isMe?' <span class="yp-sr-pill yp-sr-pill-on">Initiator</span>':'')));
        var pw=mk('div','yp-sr-pct-wrap');
        var inp=document.createElement('input');
        ypPctField(inp);
        inp.className='yp-sr-pct';
        inp.id='yp-sr-pct-'+idx;
        inp.setAttribute('aria-label',person.name+' percentage share');
        inp.value=String(st.pcts[idx]);
        inp.addEventListener('change',function(){
          var v=Math.round((+inp.value||0)*100)/100;
          st.pcts[idx]=v;st.preset='custom';st.err='';draw();
        });
        pw.append(inp,mk('span','yp-sr-text','%'));
        row.appendChild(pw);
        b.appendChild(row);
        b.appendChild(mk('p','yp-sr-note','Weekly rent: <b>'+fmt(sh.rent)+'/wk</b> &middot; Bond share: <b>'+fmt(sh.bond)+'</b>'));
        list.appendChild(b);
      });
      dlg.appendChild(list);

      if(!pctOk){
        dlg.appendChild(mk('p','yp-sr-msg yp-sr-err','Shares currently total '+fmtPct(sumPct)+'. Adjust them to total 100%.'));
      }

      /* Affordability summary */
      var mySh=shares[0]||{pct:0,rent:0,bond:0};
      var cashOk=myMoney.cash>=mySh.bond;
      var rentRatio=myMoney.incomeWk>0?Math.round((mySh.rent/myMoney.incomeWk)*100):null;
      var ratioOk=rentRatio!=null&&rentRatio<=30;
      var leftWk=myMoney.incomeWk-myMoney.expenseWk-mySh.rent;
      var leftOk=myMoney.incomeWk>0&&Math.round(leftWk)>=0;
      var canAfford=cashOk&&ratioOk&&leftOk;

      dlg.appendChild(mk('h3','yp-sr-sub','Affordability Check'));
      var abox=mk('div','yp-sr-box');
      abox.appendChild(mk('div','yp-sr-kv','<span>Your cash vs bond share</span><b class="'+(cashOk?'yp-sr-ok':'yp-sr-err')+'">'+fmt(myMoney.cash)+' / '+fmt(mySh.bond)+'</b>'));
      abox.appendChild(mk('div','yp-sr-kv','<span>Your weekly rent share</span><b class="'+(ratioOk?'yp-sr-ok':'yp-sr-err')+'">'+fmt(mySh.rent)+'/wk'+(rentRatio!=null?' ('+rentRatio+'% of pay)':'')+'</b>'));
      abox.appendChild(mk('div','yp-sr-kv','<span>Weekly leftover after costs</span><b class="'+(leftOk?'yp-sr-ok':'yp-sr-err')+'">'+fmt(leftWk)+'/wk</b>'));
      abox.appendChild(mk('p','yp-sr-note',canAfford
        ?'Your share passes the 30% rent and bond check. Combined rent ('+fmt(weeklyRent)+'/wk) is split across '+people.length+' housemates, and each invitee is checked on the server when they accept.'
        :'Your current share does not pass the affordability check yet. Try adjusting the split or choosing a lower rent.'));
      dlg.appendChild(abox);

      if(st.err)dlg.appendChild(mk('p','yp-sr-msg yp-sr-err',esc(st.err)));
      if(st.okMsg)dlg.appendChild(mk('p','yp-sr-msg yp-sr-ok',esc(st.okMsg)));

      var acts=mk('div','yp-sr-actions yp-sr-sticky');
      acts.appendChild(btn('yp-sr-btn-soft yp-sr-btn-small','Cancel',close,'yp-sr-cancel-sheet',st.busy));
      acts.appendChild(btn('yp-sr-btn-primary',st.busy?'Sending...':'Send Share Rental Request',function(){
        if(!signedIn()){st.err='Session not ready. Try again.';draw();return;}
        st.busy=true;st.err='';st.okMsg='';draw();
        var payloadMembers=people.map(function(p,i){
          return {
            user_id:p.user_id,
            share_pct:shares[i].pct,
            weekly_rent_share:shares[i].rent,
            bond_share:shares[i].bond
          };
        });
        rpc('yp_create_share_rental',{
          p_property_id:String(prop.id||''),
          p_property_title:String(prop.title||prop.id||''),
          p_property_suburb:String(prop.suburb||''),
          p_weekly_rent:weeklyRent,
          p_bond_amount:bondAmount,
          p_lease_weeks:leaseWeeks,
          p_members:payloadMembers,
          p_initiator_cash:myMoney.cash,
          p_initiator_income_wk:myMoney.incomeWk,
          p_initiator_expense_wk:myMoney.expenseWk
        }).then(function(res){
          st.busy=false;
          if(res&&res.ok===false){st.err=res.why||'Could not create Share Rental.';draw();return;}
          var names=st.housemates.map(function(h){return h.name;}).join(' and ');
          st.okMsg='Request sent! Waiting on '+names+' to accept.';
          draw();
          load(true);
          setTimeout(function(){if(document.getElementById('yp-share-rental-sheet'))close();},1400);
        },function(err){
          st.busy=false;st.err=niceErr(err);draw();
        });
      },'yp-sr-send-btn',st.busy||!pctOk||!canAfford||!!st.okMsg));
      dlg.appendChild(acts);
    }

    if(st.housemates.length===0){
      var acts0=mk('div','yp-sr-actions');
      acts0.appendChild(btn('yp-sr-btn-soft','Close',close,'yp-sr-close-sheet'));
      dlg.appendChild(acts0);
    }
  }

  document.body.appendChild(wrap);
  kbOff=ypSheetFitKeyboard(wrap,dlg);
  draw();
}

/* ---------- Hook for map-preview.js For Rent sheet ---------- */
window.ypMountShareRentalBtn=function(card,rental,detail){
  if(!card||!rental)return;
  addCss();
  if(card.querySelector('#yp-rent-share-btn'))return;
  var weeklyRent=Math.round((detail&&+detail.weeklyRent)||(+rental.weeklyRent)||0);
  var bond=Math.round((detail&&+detail.bond)||(weeklyRent*4));
  var title=(detail&&detail.title)||('Property ID: '+(rental.footprintId||rental.id));
  var suburb=(detail&&detail.place)||rental.locality||rental.placeLabel||'';
  var b=document.createElement('button');
  b.type='button';
  b.className='hwb';
  b.id='yp-rent-share-btn';
  b.textContent='Share Rental';
  b.addEventListener('click',function(){
    openShareRentalSheet({
      id:String(rental.footprintId||rental.id||''),
      title:title,
      suburb:suburb,
      weeklyRent:weeklyRent,
      bond:bond,
      beds:rentalBeds(rental),
      footprintId:rental.footprintId||'',
      leaseWeeks:52
    });
  });
  card.appendChild(b);
};

/* ---------- Home Feed Card (#yp-share-rentals) ---------- */
/* Multiplayer cards live in the Simulation feed only (not Home). */
function isSimFeed(feed){return !!feed&&feed.dataset.section==='sim';}

function dealGroups(deals){
  var incoming=[],active=[],waiting=[];
  (deals||[]).forEach(function(d){
    if(!d)return;
    if(d.status==='pending'&&d.my_status==='pending')incoming.push(d);
    else if(d.status==='active')active.push(d);
    else if(d.status==='pending')waiting.push(d);
  });
  return {incoming:incoming,active:active,waiting:waiting};
}

function memberLine(d){
  return (d.members||[]).map(function(m){
    return esc(m.display_name)+' ('+fmtPct(m.share_pct)+')';
  }).join(', ');
}

function buildFeedCard(){
  addCss();
  var g=dealGroups(S.deals);
  if(!g.incoming.length&&!g.active.length&&!g.waiting.length)return null;

  /* Rendered inside the Sim Connections card (#yp-sim-conn-share-rentals): no white card shell or blue title of its own. */
  var card=mk('div','yp-sr-sections');card.id='yp-share-rentals';

  var body=mk('div','yp-sr-body');
  body.appendChild(mk('h3','yp-sr-sub yp-own-head-label','Share Rentals'));

  if(g.incoming.length){
    body.appendChild(mk('h3','yp-sr-sub yp-own-head-label','Incoming Requests'));
    var li=mk('div','yp-sr-list');
    g.incoming.forEach(function(d){
      var b=mk('div','yp-sr-box');
      b.dataset.dealId=d.id;
      var top=mk('div','yp-sr-row');
      top.appendChild(mk('p','yp-sr-text','<b>'+esc(d.property_title)+'</b>'+(d.property_suburb?' &middot; '+esc(d.property_suburb):'')));
      top.appendChild(mk('span','yp-sr-pill yp-sr-pill-wait','Invited'));
      b.appendChild(top);
      b.appendChild(mk('p','yp-sr-note','Invited by <b>'+esc(d.initiator_name)+'</b> &middot; Housemates: '+memberLine(d)));
      b.appendChild(mk('p','yp-sr-note','Your share: <b>'+fmt(d.my_weekly_rent_share)+'/wk</b> ('+fmtPct(d.my_share_pct)+') &middot; Bond: <b>'+fmt(d.my_bond_share)+'</b>'));
      var ac=mk('div','yp-sr-actions');
      var busy=!!S.busy[d.id];
      ac.appendChild(btn('yp-sr-btn-primary','Accept',function(){respondDeal(d,'accept');},'yp-sr-accept-'+d.id,busy));
      ac.appendChild(btn('yp-sr-btn-soft','Decline',function(){respondDeal(d,'decline');},'yp-sr-decline-'+d.id,busy));
      b.appendChild(ac);
      li.appendChild(b);
    });
    body.appendChild(li);
  }

  if(g.active.length){
    body.appendChild(mk('h3','yp-sr-sub yp-own-head-label','Active Shared Rental'));
    var la=mk('div','yp-sr-list');
    g.active.forEach(function(d){
      var b=mk('div','yp-sr-box');
      b.dataset.dealId=d.id;
      var top=mk('div','yp-sr-row');
      top.appendChild(mk('p','yp-sr-text','<b>'+esc(d.property_title)+'</b>'+(d.property_suburb?' &middot; '+esc(d.property_suburb):'')));
      top.appendChild(mk('span','yp-sr-pill yp-sr-pill-on','Active'));
      b.appendChild(top);
      b.appendChild(mk('p','yp-sr-note','Housemates: '+memberLine(d)));
      b.appendChild(mk('p','yp-sr-note','Your rent share: <b>'+fmt(d.my_weekly_rent_share)+'/wk</b> of '+fmt(d.weekly_rent)+'/wk total &middot; Bond paid: <b>'+fmt(d.my_bond_share)+'</b>'));
      la.appendChild(b);
    });
    body.appendChild(la);
  }

  if(g.waiting.length){
    body.appendChild(mk('h3','yp-sr-sub yp-own-head-label','Waiting on Housemates'));
    var lw=mk('div','yp-sr-list');
    g.waiting.forEach(function(d){
      var pendingNames=(d.members||[]).filter(function(m){return m.status==='pending';}).map(function(m){return m.display_name;});
      var b=mk('div','yp-sr-box');
      b.dataset.dealId=d.id;
      var top=mk('div','yp-sr-row');
      top.appendChild(mk('p','yp-sr-text','<b>'+esc(d.property_title)+'</b>'+(d.property_suburb?' &middot; '+esc(d.property_suburb):'')));
      top.appendChild(mk('span','yp-sr-pill yp-sr-pill-wait','Pending'));
      b.appendChild(top);
      b.appendChild(mk('p','yp-sr-note','Waiting on: <b>'+esc(pendingNames.join(', ')||'housemates')+'</b>'));
      b.appendChild(mk('p','yp-sr-note','Your share: <b>'+fmt(d.my_weekly_rent_share)+'/wk</b> &middot; Total: '+fmt(d.weekly_rent)+'/wk'));
      if(d.my_role==='initiator'){
        var ac=mk('div','yp-sr-actions');
        ac.appendChild(btn('yp-sr-btn-soft yp-sr-btn-small','Cancel Request',function(){cancelDeal(d);},'yp-sr-cancel-'+d.id,!!S.busy[d.id]));
        b.appendChild(ac);
      }
      lw.appendChild(b);
    });
    body.appendChild(lw);
  }

  if(S.msg){
    var m=mk('p','yp-sr-msg',esc(S.msg));
    m.id='yp-share-rentals-msg';
    m.setAttribute('role','status');
    body.appendChild(m);
  }

  card.appendChild(body);
  return card;
}

function respondDeal(d,action){
  S.busy[d.id]=true;S.msg='';renderFeedCard();
  var money=action==='accept'?readMyMoney():{};
  rpc('yp_respond_share_rental',{
    p_deal_id:d.id,
    p_action:action,
    p_cash:action==='accept'?money.cash:null,
    p_income_wk:action==='accept'?money.incomeWk:null,
    p_expense_wk:action==='accept'?money.expenseWk:null
  }).then(function(res){
    delete S.busy[d.id];
    if(res&&res.ok===false){S.msg=res.why||'Could not update Share Rental.';renderFeedCard();return;}
    if(action==='decline')S.msg='You declined the Share Rental for '+d.property_title+'.';
    else if(res&&res.status==='active')S.msg='Everyone accepted! Your Share Rental at '+d.property_title+' is now active.';
    else S.msg='Accepted! Waiting on the remaining housemate to accept.';
    return load(true);
  },function(err){
    delete S.busy[d.id];S.msg=niceErr(err);renderFeedCard();
  });
}

function cancelDeal(d){
  S.busy[d.id]=true;S.msg='';renderFeedCard();
  rpc('yp_cancel_share_rental',{p_deal_id:d.id}).then(function(res){
    delete S.busy[d.id];
    if(res&&res.ok===false){S.msg=res.why||'Could not cancel request.';renderFeedCard();return;}
    S.msg='Share Rental request for '+d.property_title+' cancelled.';
    return load(true);
  },function(err){
    delete S.busy[d.id];S.msg=niceErr(err);renderFeedCard();
  });
}

/* Slot inside the Sim Connections card on the Simulation tab. Created here if yp-connections.js has not added it. */
function simConnSlot(){
  var conn=document.getElementById('yp-connections');
  if(!conn)return null;
  var slot=document.getElementById('yp-sim-conn-share-rentals');
  if(slot&&conn.contains(slot))return slot;
  if(slot)slot.remove();
  slot=document.createElement('div');
  slot.id='yp-sim-conn-share-rentals';
  var bd=document.getElementById('yp-sim-conn-boarding');
  if(bd&&conn.contains(bd))bd.parentNode.insertBefore(slot,bd);
  else{var body=conn.querySelector('.yp-conn-body');(body||conn).appendChild(slot);}
  return slot;
}

function renderFeedCard(){
  var feed=document.getElementById('yp-feed');
  var old=document.getElementById('yp-share-rentals');
  if(old&&old.parentNode===feed){old.remove();old=null;}
  if(!feed||!isSimFeed(feed)){if(old)old.remove();return;}
  var slot=simConnSlot();
  if(!slot){if(old)old.remove();return;}
  var card=buildFeedCard();
  if(!card){if(old)old.remove();return;}
  if(old&&old.parentNode===slot){slot.replaceChild(card,old);return;}
  if(old)old.remove();
  slot.appendChild(card);
}

/* ---------- mount watcher ---------- */
function watchFeed(){
  var feed=document.getElementById('yp-feed');
  if(feed&&isSimFeed(feed)){
    if(signedIn()&&(!S.loaded||Date.now()-(S.lastLoad||0)>15000))load(false);
    else renderFeedCard();
  }else{
    var stray=document.getElementById('yp-share-rentals');if(stray)stray.remove();
  }
}

var mo=new MutationObserver(function(){
  try{mountFellowRenterButton();}catch(e){}
  var feed=document.getElementById('yp-feed');
  if(!feed)return;
  var sr=document.getElementById('yp-share-rentals');
  var slot=document.getElementById('yp-sim-conn-share-rentals');
  if(!isSimFeed(feed)){if(sr)watchFeed();return;}
  if(sr&&sr.parentNode===feed){watchFeed();return;}
  if(slot&&(!sr||sr.parentNode!==slot)&&signedIn())watchFeed();
});
function init(){
  try{mo.observe(document.body,{childList:true,subtree:true});}catch(e){}
  setInterval(function(){
    var id=myUid();
    if(id!==S.uid){S.uid=id;S.loaded=false;S.deals=null;watchFeed();}
    try{mountFellowRenterButton();}catch(e){}
  },1500);
  watchFeed();
  try{mountFellowRenterButton();}catch(e){}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
else init();

/* ---------- non-mutating test/screenshot preview hook ---------- */
window.ypShareRentalNotifySource=function(){return {preview:!!PREVIEW,deals:S.deals,loaded:!!S.loaded};};
/* Refresh hooks for notifications (fresh rows pushed in, or force reload on tap). */
window.ypShareRental={
  reload:function(){return load(true);},
  syncFromNotify:function(rows){
    if(!Array.isArray(rows)||PREVIEW)return;
    S.deals=rows;S.loaded=true;S.lastLoad=Date.now();
    try{applyActiveDeals(S.deals);}catch(e){}
    renderFeedCard();
  }
};
window.ypShareRentalPreview={
  setDeals:function(deals,opts){
    opts=opts||{};
    PREVIEW={uid:opts.uid||'preview-me',money:opts.money||{cash:6200,incomeWk:1150,expenseWk:380},rpc:function(){return Promise.resolve({ok:true});}};
    S.deals=Array.isArray(deals)?deals:[];
    S.loaded=true;S.uid=PREVIEW.uid;S.msg='';
    renderFeedCard();
  },
  openSetup:function(prop,housemates,money){
    PREVIEW=PREVIEW||{uid:'preview-me',rpc:function(){return Promise.resolve({ok:true});}};
    if(money)PREVIEW.money=money;
    openShareRentalSheet(prop,housemates||[]);
  },
  clear:function(){
    PREVIEW=null;S.deals=null;S.loaded=false;S.uid=null;S.msg='';
    var sh=document.getElementById('yp-share-rental-sheet');if(sh)sh.remove();
    renderFeedCard();
  }
};
/* ---------- Request-review property card (opened from a Property ID link in Sim Connections) ---------- */
window.ypShareRentalRequestInfo=function(dealId){
  var d=(S.deals||[]).filter(function(x){return x&&String(x.id)===String(dealId);})[0];
  if(!d)return null;
  var incoming=d.status==='pending'&&d.my_status==='pending';
  var weekly=Math.round(+d.weekly_rent||0);
  var bond=Math.round(+d.bond_amount||0)||(d.members||[]).reduce(function(s,m){return s+Math.round(+m.bond_share||0);},0)||Math.round(+d.my_bond_share||0);
  var rentRows=[{label:'Weekly Rent',value:fmt(weekly)+'/wk'}];
  var moveRows=[{label:'Bond (4 weeks)',value:bond?fmt(bond):fmt(Math.round(+d.my_bond_share||0))},{label:'Your Bond Share',value:fmt(d.my_bond_share)}];
  if(+d.advance_amount>0)moveRows.push({label:'Rent In Advance',value:fmt(d.advance_amount)});
  var mates=(d.members||[]).map(function(m){
    var st=m.status==='accepted'?'Accepted':m.status==='declined'?'Declined':'Pending';
    var rs=m.weekly_rent_share!=null?Math.round(+m.weekly_rent_share):Math.round(weekly*(+m.share_pct||0)/100);
    return {label:(m.display_name||'Housemate')+(m.user_id&&m.user_id===myUid()?' (You)':''),hint:fmtPct(m.share_pct)+' share · '+st,value:fmt(rs)+'/wk'};
  });
  var status=incoming?'Waiting for your answer':d.status==='active'?'Active':d.my_status==='accepted'?'You accepted · waiting on housemates':String(d.status||'');
  return {kind:'share',heading:'Share Rental',status:status,canAct:incoming&&!S.busy[d.id],approveLabel:'Accept',
    sections:[{heading:'Weekly Rent',rows:rentRows},{heading:'Move-in Bond',rows:moveRows},{heading:'Housemates',rows:mates}],
    act:function(decision){respondDeal(d,decision==='approve'?'accept':'decline');}};
};

/* ---------- Invite Fellow Renter on a rental you already live in (active rentals) ----------
   Connections only, up to the home's household limit (ypMaxHouseholdFor). Reuses yp_create_share_rental with the current weekly rent and bond 0
   (the bond was already paid when the lease started). Bond 0 marks the deal as an existing-rental invite, so when it
   becomes active the renter who invited keeps their lease and simply pays their new rent share. */
var PID_RE_SR=/^[A-Z]{3}-\d{3,4}(?:-\d{1,4})?$/;
function publicCodeSr(id){
  id=String(id||'').trim();if(!id)return '';
  try{if(typeof ypPropertyIdCode==='function'){var c=String(ypPropertyIdCode(id)||'');if(PID_RE_SR.test(c))return c;}}catch(e){}
  return PID_RE_SR.test(id)?id:'';
}
function sameRentalId(a,b){
  a=String(a||'');b=String(b||'');
  if(!a||!b)return false;
  if(a===b)return true;
  var ca=publicCodeSr(a),cb=publicCodeSr(b);
  if(ca&&cb&&ca===cb)return true;
  try{
    var ra=typeof ypRentByAny==='function'?ypRentByAny(a):null,rb=typeof ypRentByAny==='function'?ypRentByAny(b):null;
    if(ra&&rb&&String(ra.id)===String(rb.id))return true;
    if(ra&&(String(ra.footprintId||'')===b))return true;
    if(rb&&(String(rb.footprintId||'')===a))return true;
  }catch(e){}
  return false;
}
function isExistingRentalShare(d){return !!d&&Math.round(+d.bond_amount||0)===0;}
function livesInRental(d){
  try{
    if(typeof G==='undefined'||!G||!G.homeChosen||!G.lease||G.lease.broken||!G.lease.id)return false;
    if(typeof housing==='function'&&housing()!=='rent')return false;
    return sameRentalId(G.lease.id,d.property_id);
  }catch(e){return false;}
}
function rentalBeds(rental){
  try{if(typeof ypHomeBeds==='function')return ypHomeBeds(rental.footprintId||rental.id,rental)|0;}catch(e){}
  return 0;
}
function housemateCountFor(rental){
  var n=1;
  (S.deals||[]).forEach(function(d){
    if(!d||(d.status!=='pending'&&d.status!=='active'))return;
    if(!(sameRentalId(d.property_id,rental.id)||sameRentalId(d.property_id,rental.footprintId)))return;
    var c=(d.members||[]).length;
    if(c>n)n=c;
  });
  return n;
}

function openFellowRenterSheet(prop){
  addCss();
  var old=document.getElementById('yp-share-rental-sheet');if(old)old.remove();
  var weeklyRent=Math.round(+prop.weeklyRent||0);
  var beds=ypHouseholdPicBeds(prop.id,prop)||(prop.beds!=null&&+prop.beds>0?(+prop.beds||0):ypHouseholdBedsOf(prop.id,prop));
  var maxTotal=ypMaxHouseholdFor(prop.id,Object.assign({},prop,{beds:beds}));
  var already=Math.max(1,+prop.housemates||1)+ypHouseholdBoardersAt(prop.id,prop);
  var maxPick=Math.max(0,maxTotal-already);
  var leaseWeeks=Math.max(4,Math.min(260,Math.round(+prop.leaseWeeks||52)));
  var myMoney=readMyMoney();
  var st={housemates:[],pcts:[100],preset:'equal',busy:false,err:'',okMsg:''};
  function resetPcts(){st.pcts=equalPcts(1+st.housemates.length);st.preset='equal';}

  var wrap=document.createElement('div');
  wrap.id='yp-share-rental-sheet';
  wrap.dataset.ypExistingRental='1';
  wrap.setAttribute('role','dialog');wrap.setAttribute('aria-modal','true');wrap.setAttribute('aria-label','Invite Fellow Renter');
  var dlg=mk('div','yp-sr-dialog');wrap.appendChild(dlg);
  var kbOff=function(){};
  function close(){kbOff();wrap.remove();}
  wrap.addEventListener('click',function(e){if(e.target===wrap&&!st.busy)close();});

  function draw(){
    dlg.innerHTML='';
    var head=mk('div','yp-sr-head');
    head.appendChild(mk('h2','','Invite Fellow Renter'));
    var x=mk('button','yp-sr-close','&times;');x.type='button';x.setAttribute('aria-label','Close');x.addEventListener('click',close);
    head.appendChild(x);dlg.appendChild(head);

    dlg.appendChild(mk('h3','yp-sr-sub','Your Rental'));
    var pbox=mk('div','yp-sr-box');
    pbox.appendChild(mk('p','yp-sr-text','<b>'+esc(prop.title||prop.id)+'</b>'+(prop.suburb?' &middot; '+esc(prop.suburb):'')));
    pbox.appendChild(mk('div','yp-sr-kv','<span>Total weekly rent</span><b>'+fmt(weeklyRent)+' / wk</b>'));
    pbox.appendChild(mk('p','yp-sr-note','Invite a Connection to move in and share the lease and weekly rent with you. Up to '+maxTotal+' people total, Connections only.'));
    dlg.appendChild(pbox);

    if(beds===1){
      var nbox=mk('div','yp-sr-box yp-sr-share-room');nbox.style.marginTop='10px';
      nbox.appendChild(mk('p','yp-sr-note',"This is a 1-bedroom home, so you'll be sharing a room."));
      dlg.appendChild(nbox);
    }

    dlg.appendChild(mk('h3','yp-sr-sub',maxTotal===2?'Fellow Renter (max 2 total)':('Fellow Renters (max '+maxTotal+' total)')));
    if(maxPick<1){
      var full=mk('div','yp-sr-box');
      full.appendChild(mk('p','yp-sr-note','This rental already has '+maxTotal+' housemates, which is the most allowed.'));
      dlg.appendChild(full);
    }else{
      var chooseWrap=mk('div','yp-sr-actions');chooseWrap.style.marginTop='0';chooseWrap.style.marginBottom='10px';
      var fellowWord=maxPick===1?'Fellow Renter':'Fellow Renters';
      chooseWrap.appendChild(btn('yp-sr-btn-soft',st.housemates.length?('Change '+fellowWord+' ('+(already+st.housemates.length)+' of '+maxTotal+')'):('Choose '+fellowWord+' (Connections Only)'),function(){
        if(typeof window.ypOpenConnectionPicker!=='function'){st.err='Connections picker is not ready yet.';draw();return;}
        window.ypOpenConnectionPicker({
          title:maxPick===1?'Choose Fellow Renter (1)':('Choose Fellow Renters (up to '+maxPick+')'),
          maxPick:maxPick,
          onSelect:function(picked){
            if(!Array.isArray(picked))return;
            st.housemates=picked.slice(0,maxPick);
            st.err='';st.okMsg='';resetPcts();draw();
          }
        });
      },'yp-sr-choose-fellow-btn',st.busy));
      dlg.appendChild(chooseWrap);
    }

    var people=[{user_id:myUid()||'me',name:'You',isMe:true}].concat(st.housemates.map(function(h){return {user_id:h.user_id,name:h.name||h.display_name||'Connection',isMe:false};}));

    if(st.housemates.length===0){
      if(maxPick>=1){
        var empty=mk('div','yp-sr-box');
        empty.appendChild(mk('p','yp-sr-note',maxPick===1?'Pick 1 player from your Connections to share the rent. They get the invite in Sim Connections to accept.':'Pick 1 to '+maxPick+' players from your Connections to share the rent. Each one gets the invite in Sim Connections to accept.'));
        dlg.appendChild(empty);
      }
      if(st.err)dlg.appendChild(mk('p','yp-sr-msg yp-sr-err',esc(st.err)));
      var acts0=mk('div','yp-sr-actions');
      acts0.appendChild(btn('yp-sr-btn-soft','Close',close,'yp-sr-close-sheet'));
      dlg.appendChild(acts0);
      return;
    }

    var presets=splitPresets(people.length);
    var prow=mk('div','yp-sr-presets');
    presets.forEach(function(pr){
      var pb=mk('button','yp-sr-preset'+(st.preset===pr.k?' on':''),esc(pr.label));pb.type='button';
      pb.addEventListener('click',function(){st.pcts=pr.v.slice();st.preset=pr.k;st.err='';draw();});
      prow.appendChild(pb);
    });
    dlg.appendChild(prow);

    var shares=computeShares(st.pcts,weeklyRent,0);
    var sumPct=Math.round(st.pcts.reduce(function(a,b){return a+(+b||0);},0)*100)/100;
    var pctOk=Math.abs(sumPct-100)<=0.01&&st.pcts.every(function(p){return +p>0&&+p<=100;});
    var list=mk('div','yp-sr-list');
    people.forEach(function(person,idx){
      var sh=shares[idx]||{pct:0,rent:0};
      var b=mk('div','yp-sr-box');
      var row=mk('div','yp-sr-row');
      row.appendChild(mk('p','yp-sr-text','<b>'+esc(person.name)+'</b>'+(person.isMe?' <span class="yp-sr-pill yp-sr-pill-on">You</span>':'')));
      if(!person.isMe){
        var pw=mk('div','yp-sr-pct-wrap');
        var inp=document.createElement('input');
        ypPctField(inp);inp.className='yp-sr-pct';
        inp.setAttribute('aria-label',person.name+' percentage share');
        inp.value=String(st.pcts[idx]);
        inp.addEventListener('change',function(){st.pcts[idx]=Math.round((+inp.value||0)*100)/100;st.preset='custom';st.err='';draw();});
        pw.append(inp,mk('span','yp-sr-text','%'));
        row.appendChild(pw);
      }else{
        row.appendChild(mk('span','yp-sr-pill',fmtPct(st.pcts[idx])));
      }
      b.appendChild(row);
      b.appendChild(mk('p','yp-sr-note','Weekly rent share: <b>'+fmt(sh.rent)+'/wk</b>'));
      list.appendChild(b);
    });
    dlg.appendChild(list);
    if(!pctOk)dlg.appendChild(mk('p','yp-sr-msg yp-sr-err','Shares currently total '+fmtPct(sumPct)+'. Adjust them to total 100%.'));

    var mySh=shares[0]||{rent:0};
    var rentRatio=myMoney.incomeWk>0?Math.round((mySh.rent/myMoney.incomeWk)*100):null;
    var ratioOk=rentRatio==null||rentRatio<=30;
    var leftWk=myMoney.incomeWk-myMoney.expenseWk-mySh.rent;
    var leftOk=!(myMoney.incomeWk>0)||Math.round(leftWk)>=0;
    var canAfford=ratioOk&&leftOk;
    dlg.appendChild(mk('h3','yp-sr-sub','Your New Rent Share'));
    var abox=mk('div','yp-sr-box');
    abox.appendChild(mk('div','yp-sr-kv','<span>Your weekly rent now</span><b>'+fmt(weeklyRent)+'/wk</b>'));
    abox.appendChild(mk('div','yp-sr-kv','<span>Your weekly rent share after</span><b>'+fmt(mySh.rent)+'/wk'+(rentRatio!=null?' ('+rentRatio+'% of pay)':'')+'</b>'));
    abox.appendChild(mk('p','yp-sr-note','Each fellow renter is checked on the server when they accept.'));
    dlg.appendChild(abox);

    if(st.err)dlg.appendChild(mk('p','yp-sr-msg yp-sr-err',esc(st.err)));
    if(st.okMsg)dlg.appendChild(mk('p','yp-sr-msg yp-sr-ok',esc(st.okMsg)));

    var acts=mk('div','yp-sr-actions yp-sr-sticky');
    acts.appendChild(btn('yp-sr-btn-soft yp-sr-btn-small','Cancel',close,'yp-sr-cancel-sheet',st.busy));
    acts.appendChild(btn('yp-sr-btn-primary',st.busy?'Sending...':'Send Fellow Renter Invite',function(){
      if(!signedIn()){st.err='Session not ready. Try again.';draw();return;}
      st.busy=true;st.err='';st.okMsg='';draw();
      var members=people.map(function(p,i){return {user_id:p.user_id,share_pct:shares[i].pct,weekly_rent_share:shares[i].rent,bond_share:0};});
      rpc('yp_create_share_rental',{
        p_property_id:String(prop.id||''),
        p_property_title:String(prop.title||prop.id||''),
        p_property_suburb:String(prop.suburb||''),
        p_weekly_rent:weeklyRent,
        p_bond_amount:0,
        p_lease_weeks:leaseWeeks,
        p_members:members,
        p_initiator_cash:myMoney.cash,
        p_initiator_income_wk:myMoney.incomeWk,
        p_initiator_expense_wk:myMoney.expenseWk
      }).then(function(res){
        st.busy=false;
        if(res&&res.ok===false){st.err=res.why||'Could not send the fellow renter invite.';draw();return;}
        st.okMsg='Invite sent! Waiting on '+st.housemates.map(function(h){return h.name||h.display_name||'your Connection';}).join(' and ')+' to accept.';
        draw();load(true);
        setTimeout(function(){if(document.getElementById('yp-share-rental-sheet')===wrap)close();},1800);
      },function(err){st.busy=false;st.err=niceErr(err);draw();});
    },'yp-sr-send-fellow-btn',st.busy||!pctOk||!canAfford||!!st.okMsg));
    dlg.appendChild(acts);
  }
  document.body.appendChild(wrap);
  kbOff=ypSheetFitKeyboard(wrap,dlg);
  draw();
}
window.ypOpenFellowRenterSheet=openFellowRenterSheet;

/* Button on the active rental sheet, placed like Invite Boarder (just before Show On Map). */
function mountFellowRenterButton(){
  var rent=document.getElementById('yp-rent-detail');
  if(!rent)return;
  var existing=rent.querySelector('#yp-rent-fellow-invite-btn');
  if(!signedIn()){if(existing)existing.remove();return;}
  var show=rent.querySelector('#yp-rent-showmap');
  var rid=rent.dataset.ypId;
  if(!show||!rid){if(existing)existing.remove();return;}
  var rental=null;
  try{rental=(typeof ypRentByAny==='function'?ypRentByAny(rid):null)||(ypReadStock().rentals||[]).find(function(r){return r&&r.id===rid;})||null;}catch(e){}
  var mine=false;
  try{mine=!!rental&&typeof ypIsCurrentTenancy==='function'&&ypIsCurrentTenancy(rental);}catch(e){}
  var fellowFull=false;
  if(rental){var fid=String(rental.footprintId||rental.id||rid);fellowFull=housemateCountFor(rental)+ypHouseholdBoardersAt(fid,rental)>=ypMaxHouseholdFor(fid,rental);}
  if(!rental||!mine||fellowFull){if(existing)existing.remove();return;}
  if(existing)return;
  addCss();
  var rb=document.createElement('button');
  rb.type='button';rb.className='hwx yp-bd-prop-btn';rb.id='yp-rent-fellow-invite-btn';rb.textContent='Invite Fellow Renter';
  rb.style.marginTop='8px';
  rb.addEventListener('click',function(e){
    e.preventDefault();e.stopPropagation();
    var total=Math.round(+rental.weeklyRent||0);
    var sameLease=false;
    try{sameLease=!!(G&&G.lease&&sameRentalId(G.lease.id,rental.footprintId||rental.id));}catch(x){}
    try{if(sameLease&&!G.lease.shared&&+G.lease.rent>0)total=Math.round(+G.lease.rent);}catch(x){}
    try{if(sameLease&&G.lease.shared&&+G.lease.totalRent>0)total=Math.round(+G.lease.totalRent);}catch(x){}
    var left=52;
    try{if(sameLease&&Number.isFinite(+G.lease.end))left=Math.max(4,(+G.lease.end)-(G.week|0));}catch(x){}
    var code=publicCodeSr(rental.footprintId||rental.id);
    var suburb='';try{suburb=typeof ypDisplaySuburb==='function'?ypDisplaySuburb(rental):(rental.locality||rental.placeLabel||'');}catch(x){}
    if(suburb==='Unknown suburb')suburb='';
    openFellowRenterSheet({
      id:String(rental.footprintId||rental.id||rid),
      title:code?('Property ID: '+code):'Your Rental',
      suburb:suburb,
      weeklyRent:total,
      beds:rentalBeds(rental),
      housemates:housemateCountFor(rental),
      leaseWeeks:left
    });
  });
  var board=rent.querySelector('#yp-rent-board-invite-btn');
  if(board&&board.parentNode===show.parentNode)show.parentNode.insertBefore(rb,board);
  else show.parentNode.insertBefore(rb,show);
}

})();
