/* Your Plot Boarding (Step 4): invite-only Boarding with Connections.
   A host invites a connected player to board in their home for a weekly board amount. The boarder accepts or declines.
   Backed by the test Supabase table boarding_arrangements and the yp_*_boarding* RPCs.
   yp-cloud.js is untouched: this file only reads window.ypCloud.sb / window.ypCloud.user. */
(function(){
'use strict';
if(window.ypBoardingLoaded)return;
window.ypBoardingLoaded=1;

var S={rows:null,loaded:false,loading:null,uid:null,lastLoad:0,msg:'',msgErr:false,busy:{},applying:{},confirmEnd:null};
var PREVIEW=null; /* test-only preview state set by window.ypBoardingPreview (never writes to the server or the save) */

function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function fmt(n){var v=Math.round(+n||0);return (v<0?'-':'')+'$'+Math.abs(v).toLocaleString('en-AU');}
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
        return {cash:m.bank!=null?Math.round(+m.bank):0,incomeWk:m.incomeWk!=null?Math.round(+m.incomeWk):null,expenseWk:m.expenseWk!=null?Math.round(+m.expenseWk):null};
      }
    }
  }catch(e){}
  return {cash:0,incomeWk:null,expenseWk:null};
}

/* ---------- homes the host can offer ---------- */
function placeOf(id){try{return typeof ypPropPlace==='function'?(ypPropPlace(id)||''):'';}catch(e){return '';}}
function titleOf(id,fallback){try{if(typeof pname==='function'){var t=pname(id);if(t)return String(t);}}catch(e){}return fallback||('Property '+(id||''));}
/* Boarding needs a spare bedroom, the same rule as Room Share: a home with only 1 bedroom (spare rooms = bedrooms - 1) cannot take a boarder. */
function bedsOfHome(id){
  id=String(id||'');if(!id)return 0;
  var bid=id,item=null;
  try{var r=typeof ypRentByAny==='function'?ypRentByAny(id):null;if(r){item=r;bid=String(r.footprintId||r.id||id);}}catch(e){}
  if(!item){try{item=(typeof ypBuyFor==='function'?ypBuyFor(bid):null)||{};}catch(e){item={};}}
  try{if(typeof ypBedsOf==='function')return ypBedsOf(bid,item)|0;}catch(e){}
  try{if(typeof ypHomeBeds==='function')return ypHomeBeds(bid,item)|0;}catch(e){}
  return 0;
}
/* Boarding is only for a home the player actually lives in: their owned residence (intent 'live', not an investment), or their active rental. */
function buyRecOf(id){try{return id&&typeof ypBuyFor==='function'?ypBuyFor(id):null;}catch(e){return null;}}
function isInvestmentHome(id){
  var rec=buyRecOf(id);
  if(rec&&rec.intent==='invest')return true;
  try{if(typeof ypIsInvestment==='function'&&ypIsInvestment(id))return true;}catch(e){}
  try{if(rec&&rec.id&&typeof ypIsInvestment==='function'&&ypIsInvestment(rec.id))return true;}catch(e){}
  return false;
}
function sameHomeId(a,b){
  a=String(a||'');b=String(b||'');
  if(!a||!b)return false;
  if(a===b)return true;
  try{if(typeof ypPropertyIdCode==='function'){var ca=ypPropertyIdCode(a),cb=ypPropertyIdCode(b);if(ca&&cb&&ca===cb)return true;}}catch(e){}
  try{var ra=typeof ypRentByAny==='function'?ypRentByAny(a):null,rb=typeof ypRentByAny==='function'?ypRentByAny(b):null;
    if(ra&&rb&&String(ra.id)===String(rb.id))return true;
    if(ra&&String(ra.footprintId||'')===b)return true;
    if(rb&&String(rb.footprintId||'')===a)return true;}catch(e){}
  try{var ba=buyRecOf(a),bb=buyRecOf(b);if(ba&&bb&&String(ba.id)===String(bb.id))return true;}catch(e){}
  return false;
}
function isMyActiveRental(id){
  try{
    if(typeof G==='undefined'||!G||!G.homeChosen||!G.lease||G.lease.broken||!G.lease.id)return false;
    if(typeof housing==='function'&&housing()!=='rent')return false;
    return sameHomeId(G.lease.id,id);
  }catch(e){return false;}
}
function livesInHome(id){
  if(!id)return false;
  if(isMyActiveRental(id))return true;
  var rec=buyRecOf(id);
  if(!rec||rec.status!=='owned')return false;
  if(rec.intent!=='live')return false;
  return !isInvestmentHome(id);
}
function canBoardAt(id){return bedsOfHome(id)>1&&livesInHome(id);}
/* Household limit (Dec 22 2026): boarders share the home's cap with everyone else living there (ypMaxHouseholdFor in yp-share-rental.js),
   and boarding uses spare bedrooms only (at most bedrooms - 1 boarders). */
function sameBoardHome(a,b){return sameHomeId(a,b);}
function boardersAtHome(id){
  var n=0,seen={};
  (S.rows||[]).forEach(function(r){
    if(!r||r.my_role!=='host'||(r.status!=='active'&&r.status!=='pending'))return;
    if(!sameBoardHome(r.property_id,id))return;
    if(!seen['c'+r.id]){seen['c'+r.id]=1;n++;}
  });
  try{if(typeof G!=='undefined'&&G&&G.ypConnBoarding){Object.keys(G.ypConnBoarding).forEach(function(k){var x=G.ypConnBoarding[k];if(!x||x.role!=='host'||(x.status!=='active'&&x.status!=='pending'))return;if(!sameBoardHome(x.propertyId,id))return;if(!seen['c'+k]){seen['c'+k]=1;n++;}});}}catch(e){}
  try{var L=typeof ypBoardListing==='function'?ypBoardListing(id):null;(L&&L.boarders||[]).forEach(function(b,i){if(b&&!b.endedWeek)n++;});}catch(e){}
  return n;
}
function rentersAtHome(id){
  var n=1;
  try{
    var deals=(window.ypShareRentalNotifySource&&window.ypShareRentalNotifySource().deals)||[];
    deals.forEach(function(d){if(!d||(d.status!=='pending'&&d.status!=='active'))return;if(!sameBoardHome(d.property_id,id))return;var c=(d.members||[]).length;if(c>n)n=c;});
  }catch(e){}
  return n;
}
function maxHouseholdAt(id){
  try{if(typeof window.ypMaxHouseholdFor==='function')return window.ypMaxHouseholdFor(id,{beds:bedsOfHome(id)})|0;}catch(e){}
  return 3;
}
/* Boarders still allowed at this home: spare bedrooms, and room left under the household cap. */
function boarderSpotsLeft(id){
  var beds=bedsOfHome(id);
  if(!(beds>1))return 0;
  var boarders=boardersAtHome(id);
  var bySpare=Math.max(0,(beds-1)-boarders);
  var byCap=Math.max(0,maxHouseholdAt(id)-(rentersAtHome(id)+boarders));
  return Math.min(bySpare,byCap);
}
function canInviteBoarderAt(id){return canBoardAt(id)&&boarderSpotsLeft(id)>0;}
function boardFullWhy(id){
  var beds=bedsOfHome(id),max=maxHouseholdAt(id);
  if(rentersAtHome(id)+boardersAtHome(id)>=max)return 'This home already has '+max+' people living there, which is the most allowed for a '+beds+'-bedroom home.';
  return 'Every spare bedroom in this home already has a boarder.';
}
function hasAnyHome(){
  try{if(typeof ypLiveOwnedId==='function'&&ypLiveOwnedId())return true;}catch(e){}
  try{var buys=(typeof ypReadBuys==='function'?ypReadBuys().buys:null)||{};if(Object.keys(buys).some(function(k){return buys[k]&&buys[k].status==='owned';}))return true;}catch(e){}
  try{if(typeof G!=='undefined'&&G&&G.homeChosen&&G.lease&&G.lease.id&&!G.lease.broken)return true;}catch(e){}
  return false;
}
function saleDetailId(sale){
  var id=sale.dataset.ypId||sale.dataset.id||'';
  if(!id){try{var c=sale.querySelector('[data-yp-code]');id=c?String(c.dataset.ypCode||''):'';}catch(e){}}
  return id;
}
function hostHomes(){
  if(PREVIEW&&PREVIEW.homes)return PREVIEW.homes.slice();
  var out=[],seen={};
  function add(id,kind,title){
    id=String(id||'');if(!id||seen[id])return;seen[id]=1;
    if(!canInviteBoarderAt(id))return; /* 1 bedroom, full home, or not a home the player lives in (e.g. an investment property) */
    out.push({id:id,title:title||titleOf(id),suburb:placeOf(id),kind:kind});
  }
  try{
    var live=typeof ypLiveOwnedId==='function'?ypLiveOwnedId():null;
    if(live)add(live,'live','Your Home');
  }catch(e){}
  try{
    var buys=(typeof ypReadBuys==='function'?ypReadBuys().buys:null)||{};
    Object.keys(buys).forEach(function(k){var b=buys[k];if(b&&b.status==='owned'&&b.intent==='live')add(b.id||k,'owned');}); /* investment properties are left out */
  }catch(e){}
  try{
    if(typeof G!=='undefined'&&G&&G.homeChosen&&G.lease&&G.lease.id&&!G.lease.broken)add(G.lease.id,'rent',G.lease.addr?('Your Rental, '+G.lease.addr):'Your Rental');
  }catch(e){}
  return out;
}

/* ---------- styles (same white card, blue title, orange sub-titles and grey rounded boxes as the feed) ---------- */
var CSS=''+
'#yp-sim-conn-boarding{color:#14213d}'+
'#yp-sim-conn-boarding .yp-bd-sub,#yp-boarding-sheet .yp-bd-sub{margin:16px 0 8px;color:#ff8a33;font:800 16px/1.2 Inter,system-ui,sans-serif;text-align:left}'+
'#yp-sim-conn-boarding .yp-bd-sub:first-child,#yp-boarding-sheet .yp-bd-sub:first-child{margin-top:4px}'+
'#yp-sim-conn-boarding .yp-bd-list,#yp-boarding-sheet .yp-bd-list{display:flex;flex-direction:column;gap:10px;margin:0 0 4px}'+
'#yp-sim-conn-boarding .yp-bd-box,#yp-boarding-sheet .yp-bd-box{display:block;width:100%;box-sizing:border-box;margin:0;padding:12px 14px;border:1px solid rgba(20,33,61,.08);border-radius:16px;background:#f6f8fb;color:#14213d;text-align:left;box-shadow:0 6px 16px rgba(11,37,69,.05)}'+
'#yp-sim-conn-boarding .yp-bd-text,#yp-boarding-sheet .yp-bd-text{margin:0;font:500 15px/1.4 Inter,system-ui,sans-serif;color:#14213d;overflow-wrap:anywhere}'+
'#yp-sim-conn-boarding .yp-bd-text b,#yp-boarding-sheet .yp-bd-text b{font-weight:700}'+
'#yp-sim-conn-boarding .yp-bd-note,#yp-boarding-sheet .yp-bd-note{margin:4px 0 0;font:400 14px/1.45 Inter,system-ui,sans-serif;color:#3d4a63}'+
'#yp-sim-conn-boarding .yp-bd-row,#yp-boarding-sheet .yp-bd-row{display:flex;align-items:center;justify-content:space-between;gap:10px}'+
'#yp-sim-conn-boarding .yp-bd-actions,#yp-boarding-sheet .yp-bd-actions{display:flex;gap:10px;margin:12px 0 0}'+
'.yp-bd-btn{appearance:none;-webkit-appearance:none;flex:1;min-height:44px;margin:0;padding:0 16px;border:0;border-radius:999px;font:700 15px/1.2 Inter,system-ui,sans-serif;cursor:pointer;white-space:nowrap}'+
'.yp-bd-btn-primary{background:#b8410a;color:#fff;box-shadow:0 6px 14px rgba(196,71,11,.25)}'+
'.yp-bd-btn-soft{background:#e6ebf3;color:#14213d}'+
'.yp-bd-btn-small{flex:0 0 auto;min-height:38px;padding:0 16px;font-size:14px}'+
'.yp-bd-btn[disabled]{opacity:.52;cursor:default}'+
'.yp-bd-pill{flex:0 0 auto;padding:6px 12px;border-radius:999px;background:#e6ebf3;color:#3d4a63;font:700 13px/1.2 Inter,system-ui,sans-serif;white-space:nowrap}'+
'.yp-bd-pill-on{background:#e3f4e8;color:#1d6b36}'+
'.yp-bd-pill-wait{background:#fff1e4;color:#b8410a}'+
'.yp-bd-msg{margin:10px 2px 0;min-height:0;font:500 13.5px/1.4 Inter,system-ui,sans-serif;color:#3d4a63;text-align:left}'+
'.yp-bd-msg:empty{display:none}'+
'.yp-bd-err{color:#b91c1c}'+
'.yp-bd-ok{color:#1d6b36}'+
'#yp-boarding-sheet{position:fixed;inset:0;z-index:10040;display:flex;align-items:flex-end;justify-content:center;padding:12px;background:rgba(11,22,42,.52);box-sizing:border-box}'+
'#yp-boarding-sheet .yp-bd-dialog{width:100%;max-width:430px;max-height:90vh;overflow:auto;padding:18px 18px calc(20px + env(safe-area-inset-bottom,0px));border-radius:24px;background:#fff;color:#14213d;font-family:Inter,system-ui,sans-serif;box-shadow:0 24px 60px rgba(11,22,42,.35);box-sizing:border-box}'+
'#yp-boarding-sheet .yp-bd-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 12px}'+
'#yp-boarding-sheet .yp-bd-head h2{margin:0;font:600 20px/1.2 Inter,system-ui,sans-serif;color:#1e40af}'+
'#yp-boarding-sheet .yp-bd-close{appearance:none;width:36px;height:36px;border:0;border-radius:999px;background:#e6ebf3;color:#14213d;font:700 20px/1 Inter,system-ui,sans-serif;cursor:pointer}'+
'#yp-boarding-sheet .yp-bd-input,#yp-boarding-sheet .yp-bd-select{display:block;width:100%;box-sizing:border-box;min-height:44px;margin:8px 0 0;padding:0 12px;border:1px solid rgba(20,33,61,.16);border-radius:12px;background:#fff;color:#14213d;font:600 16px/1.2 Inter,system-ui,sans-serif}'+
'#yp-boarding-sheet .yp-bd-money{display:flex;align-items:center;gap:8px;margin:8px 0 0}'+
'#yp-boarding-sheet .yp-bd-money span{font:700 16px/1 Inter,system-ui,sans-serif;color:#14213d}'+
'#yp-boarding-sheet .yp-bd-money .yp-bd-input{margin:0;flex:1}'+
'#yp-boarding-sheet .yp-bd-money em{font:600 14px/1 Inter,system-ui,sans-serif;font-style:normal;color:#3d4a63}'+
'#yp-boarding-sheet .yp-bd-chosen{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:10px 0 0}'+
'.yp-bd-prop-btn{margin-top:8px}'+
'#yp-rent-board-invite-btn{margin-top:8px}';

function addCss(){
  if(document.getElementById('yp-boarding-css'))return;
  var el=document.createElement('style');el.id='yp-boarding-css';el.textContent=CSS;document.head.appendChild(el);
}
function mk(tag,cls,html){var el=document.createElement(tag);if(cls)el.className=cls;if(html!=null)el.innerHTML=html;return el;}
function btn(cls,label,fn,id,dis){
  var b=document.createElement('button');b.type='button';b.className='yp-bd-btn '+cls;b.textContent=label;
  if(id)b.id=id;if(dis)b.disabled=true;
  if(fn)b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();fn();});
  return b;
}
function propLine(r){return '<b>'+esc(r.property_title||r.property_id||'Home')+'</b>'+(r.property_suburb?' &middot; '+esc(r.property_suburb):'');}

/* ---------- weekly money: host gets board income, boarder pays board (from the saved active list) ---------- */
function activeLocal(){
  try{if(typeof G==='undefined'||!G||!G.ypConnBoarding)return [];return Object.keys(G.ypConnBoarding).map(function(k){return G.ypConnBoarding[k];}).filter(function(x){return x&&x.status==='active';});}catch(e){return [];}
}
function connBoardTotals(){
  var hostIn=0,boarderOut=0;
  activeLocal().forEach(function(x){var wk=Math.max(0,Math.round(+x.weeklyBoard||0));if(x.role==='host')hostIn+=wk;else if(x.role==='boarder')boarderOut+=wk;});
  return {hostIn:hostIn,boarderOut:boarderOut};
}
function boarderPaysNoHomeBoard(B){
  try{return !!(B&&B.applyCash&&typeof G!=='undefined'&&G&&!G.homeChosen&&!(G.lease&&G.lease.id)&&B.housing!=='home'&&B.housing!=='family'&&typeof NOHOME_BOARD==='number'&&Math.round(+B.rent||0)===Math.round(+NOHOME_BOARD||0));}catch(e){return false;}
}
function installMoneyHooks(){
  if(typeof ypMoneyParts==='function'&&!ypMoneyParts.__ypConnBoard){
    var origParts=ypMoneyParts;
    var wrappedParts=function(B,kind){
      var P=origParts.apply(this,arguments);
      try{
        if(kind==='real'||!P)return P;
        var t=connBoardTotals();if(!t.hostIn&&!t.boarderOut)return P;
        if(t.hostIn){
          P.income=P.income||[];
          if(!P.income.some(function(r){return r&&r.heading==='Property Income';}))P.income.push({heading:'Property Income'});
          activeLocal().forEach(function(x){if(x.role==='host')P.income.push({label:'Board From '+esc(x.otherName||'Your Boarder'),hint:'Boarding with a connection'+(x.suburb?', '+esc(x.suburb):''),amount:Math.max(0,Math.round(+x.weeklyBoard||0))});});
          P.incTot=Math.round((+P.incTot||0)+t.hostIn);
        }
        if(t.boarderOut){
          var replace=boarderPaysNoHomeBoard(B);
          var delta=replace?t.boarderOut-Math.round(+NOHOME_BOARD||0):t.boarderOut;
          P.expenses=P.expenses||[];
          var names=activeLocal().filter(function(x){return x.role==='boarder';}).map(function(x){return x.otherName||'your host';}).join(', ');
          if(replace){
            var row=P.expenses.filter(function(r){return r&&r.label==='Board'&&/No home yet/.test(String(r.hint||''));})[0];
            if(row){row.amount=t.boarderOut;row.hint='Boarding with '+esc(names);}
            else P.expenses.push({label:'Board',hint:'Boarding with '+esc(names),amount:t.boarderOut});
          }else{
            P.expenses.push({label:'Board',hint:'Boarding with '+esc(names),amount:t.boarderOut});
          }
          P.expTot=Math.round((+P.expTot||0)+delta);
        }
        P.left=Math.round((+P.incTot||0)-(+P.expTot||0)+(+P.prepaid||0));
      }catch(e){}
      return P;
    };
    wrappedParts.__ypConnBoard=1;ypMoneyParts=wrappedParts;
  }
  if(typeof ypWeekBudget==='function'&&!ypWeekBudget.__ypConnBoard){
    var origB=ypWeekBudget;
    var wrappedB=function(){
      var B=origB.apply(this,arguments);
      try{
        var t=connBoardTotals();if(!B||(!t.hostIn&&!t.boarderOut))return B;
        var delta=t.hostIn;
        if(t.boarderOut)delta-=boarderPaysNoHomeBoard(B)?t.boarderOut-Math.round(+NOHOME_BOARD||0):t.boarderOut;
        B.connBoardIn=t.hostIn;B.connBoardOut=t.boarderOut;
        B.left=Math.round((+B.left||0)+delta);
      }catch(e){}
      return B;
    };
    wrappedB.__ypConnBoard=1;ypWeekBudget=wrappedB;
  }
}
function refreshMoney(){
  try{if(typeof ypGameWeekMoney==='function')ypGameWeekMoney.cache=null;}catch(e){}
  try{if(typeof hud==='function')hud();}catch(e){}
  try{if(typeof ypRefreshFinances==='function')ypRefreshFinances();}catch(e){}
}

/* ---------- save sync (idempotent) ---------- */
function syncSaves(rows){
  if(PREVIEW||!Array.isArray(rows)||typeof G==='undefined'||!G)return;
  var changed=false;
  G.ypConnBoarding=G.ypConnBoarding||{};
  var live={};
  rows.forEach(function(r){
    if(!r||!r.id)return;
    if(r.status==='active'){
      live[r.id]=1;
      var cur=G.ypConnBoarding[r.id];
      if(!cur){
        G.ypConnBoarding[r.id]={role:r.my_role,weeklyBoard:Math.round(+r.weekly_board||0),otherName:r.other_name||'',propertyId:r.property_id||'',title:r.property_title||'',suburb:r.property_suburb||'',status:'active',since:r.activated_at||null};
        changed=true;
        if(typeof log==='function'){try{log(r.my_role==='host'?('Boarding started: '+r.other_name+' boards with you for '+fmt(r.weekly_board)+'/wk'):('Boarding started: you board with '+r.other_name+' for '+fmt(r.weekly_board)+'/wk'),0);}catch(e){}}
      }
      if(!r.my_applied_to_save&&!S.applying[r.id]){
        S.applying[r.id]=true;
        rpc('yp_mark_boarding_applied',{p_arrangement_id:r.id}).then(function(){r.my_applied_to_save=true;delete S.applying[r.id];},function(){delete S.applying[r.id];});
      }
    }
  });
  Object.keys(G.ypConnBoarding).forEach(function(id){
    if(live[id])return;
    var x=G.ypConnBoarding[id];
    delete G.ypConnBoarding[id];changed=true;
    if(x&&typeof log==='function'){try{log('Boarding ended: the '+fmt(x.weeklyBoard)+'/wk '+(x.role==='host'?'board income':'board')+' stops.',0);}catch(e){}}
  });
  if(changed){try{if(typeof save==='function')save();}catch(e){}refreshMoney();}
}

/* ---------- load ---------- */
function load(force){
  if(!signedIn()){S.rows=[];S.loaded=true;S.uid=null;return Promise.resolve();}
  var id=myUid();
  if(S.uid!==id){S.uid=id;S.rows=null;S.loaded=false;S.msg='';}
  if(S.loading&&!force)return S.loading;
  if(!force&&S.loaded&&Date.now()-S.lastLoad<12000)return Promise.resolve();
  S.loading=rpc('yp_list_my_boarding',{}).then(function(data){
    S.rows=Array.isArray(data)?data:[];
    S.loaded=true;S.lastLoad=Date.now();S.loading=null;
    syncSaves(S.rows);
    renderFeedCard();
  },function(){S.loading=null;S.loaded=true;renderFeedCard();});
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

/* ---------- Invite Boarder sheet ---------- */
function openBoardingInviteSheet(prop,preset){
  addCss();
  var old=document.getElementById('yp-boarding-sheet');if(old)old.remove();
  var homes=hostHomes();
  if(prop&&prop.id&&!canInviteBoarderAt(prop.id))prop=null;
  if(prop&&prop.id&&!homes.some(function(h){return String(h.id)===String(prop.id);}))homes.unshift({id:String(prop.id),title:prop.title||titleOf(prop.id),suburb:prop.suburb||placeOf(prop.id),kind:'pick'});
  var st={homeId:prop&&prop.id?String(prop.id):(homes[0]?homes[0].id:''),player:preset||null,amount:'',note:'',busy:false,err:'',okMsg:''};
  var wrap=mk('div','');wrap.id='yp-boarding-sheet';wrap.setAttribute('role','dialog');wrap.setAttribute('aria-modal','true');wrap.setAttribute('aria-labelledby','yp-boarding-sheet-title');
  var dlg=mk('div','yp-bd-dialog');wrap.appendChild(dlg);
  wrap.addEventListener('click',function(e){if(e.target===wrap)close();});
  var kbOff=function(){};
  function close(){kbOff();wrap.remove();}
  function chosenHome(){return homes.filter(function(h){return String(h.id)===String(st.homeId);})[0]||null;}

  function draw(){
    dlg.innerHTML='';
    var head=mk('div','yp-bd-head');
    var h=mk('h2','','Invite Boarder');h.id='yp-boarding-sheet-title';head.appendChild(h);
    var x=mk('button','yp-bd-close','&times;');x.type='button';x.setAttribute('aria-label','Close');x.addEventListener('click',close);head.appendChild(x);
    dlg.appendChild(head);

    /* Property */
    dlg.appendChild(mk('h3','yp-bd-sub','Property'));
    var pbox=mk('div','yp-bd-box');
    if(!homes.length){
      pbox.appendChild(mk('p','yp-bd-note',hasAnyHome()?'Boarding needs a spare bedroom, so a home with only 1 bedroom cannot take a boarder.':'You need a home to live in before you can invite a boarder. Move into a home you own or rent, then come back.'));
    }else if(homes.length===1){
      var h0=homes[0];
      pbox.appendChild(mk('p','yp-bd-text','<b>'+esc(h0.title)+'</b>'+(h0.suburb?' &middot; '+esc(h0.suburb):'')));
      pbox.appendChild(mk('p','yp-bd-note',h0.kind==='rent'?'Your rental':'Your home'));
    }else{
      var ch=chosenHome();
      var sel=document.createElement('select');sel.className='yp-bd-select';sel.id='yp-bd-home-select';sel.setAttribute('aria-label','Choose the home');
      homes.forEach(function(hh){var o=document.createElement('option');o.value=hh.id;o.textContent=hh.title+(hh.suburb?' - '+hh.suburb:'');if(String(hh.id)===String(st.homeId))o.selected=true;sel.appendChild(o);});
      sel.addEventListener('change',function(){st.homeId=sel.value;st.err='';draw();});
      pbox.appendChild(sel);
    }
    dlg.appendChild(pbox);

    /* Connected player */
    dlg.appendChild(mk('h3','yp-bd-sub','Boarder (Connections Only)'));
    var cbox=mk('div','yp-bd-box');
    if(st.player){
      var cr=mk('div','yp-bd-chosen');
      cr.appendChild(mk('p','yp-bd-text','<b>'+esc(st.player.name||'Connected player')+'</b>'));
      cr.appendChild(mk('span','yp-bd-pill yp-bd-pill-on','Connected'));
      cbox.appendChild(cr);
    }else{
      cbox.appendChild(mk('p','yp-bd-note','Only players in your Connections can be invited to board. If you have not connected yet, you can search and send a connection request from the picker.'));
    }
    var cw=mk('div','yp-bd-actions');
    cw.appendChild(btn('yp-bd-btn-soft',st.player?'Change Connected Player':'Choose Connected Player',function(){
      if(typeof window.ypOpenConnectionPicker!=='function'){st.err='Connections is not ready yet. Try again in a moment.';draw();return;}
      window.ypOpenConnectionPicker({title:'Invite Boarder (Connections Only)',maxPick:1,onSelect:function(picked){
        var p=Array.isArray(picked)?picked[0]:picked;
        if(p&&p.user_id){st.player={user_id:p.user_id,name:p.name||p.display_name||'Connected player'};st.err='';st.okMsg='';}
        draw();
      }});
    },'yp-bd-choose-btn',st.busy));
    cbox.appendChild(cw);
    dlg.appendChild(cbox);

    /* Weekly board */
    dlg.appendChild(mk('h3','yp-bd-sub','Weekly Board'));
    var wbox=mk('div','yp-bd-box');
    var money=mk('div','yp-bd-money');
    money.appendChild(mk('span','','$'));
    var inp=document.createElement('input');inp.type='number';inp.inputMode='numeric';inp.min='1';inp.step='5';inp.className='yp-bd-input';inp.id='yp-bd-amount';inp.placeholder='e.g. 180';inp.value=st.amount;inp.setAttribute('aria-label','Weekly board amount');
    inp.addEventListener('input',function(){st.amount=inp.value;});
    money.appendChild(inp);money.appendChild(mk('em','','/wk'));
    wbox.appendChild(money);
    wbox.appendChild(mk('p','yp-bd-note','Your boarder pays you this much each simulation week while the arrangement is active.'));
    dlg.appendChild(wbox);

    /* Note */
    dlg.appendChild(mk('h3','yp-bd-sub','Note (Optional)'));
    var nbox=mk('div','yp-bd-box');
    var note=document.createElement('input');note.type='text';note.maxLength=200;note.className='yp-bd-input';note.id='yp-bd-note';note.placeholder='e.g. Furnished room, bills included';note.value=st.note;note.style.marginTop='0';note.setAttribute('aria-label','Optional note');
    note.addEventListener('input',function(){st.note=note.value;});
    nbox.appendChild(note);
    dlg.appendChild(nbox);

    if(st.err)dlg.appendChild(mk('p','yp-bd-msg yp-bd-err',esc(st.err)));
    if(st.okMsg)dlg.appendChild(mk('p','yp-bd-msg yp-bd-ok',esc(st.okMsg)));

    var acts=mk('div','yp-bd-actions');
    acts.appendChild(btn('yp-bd-btn-soft',st.okMsg?'Done':'Cancel',close,'yp-bd-sheet-cancel',st.busy));
    if(!st.okMsg){
      acts.appendChild(btn('yp-bd-btn-primary',st.busy?'Sending...':'Send Boarding Invite',function(){
        st.amount=inp.value;st.note=note.value;
        if(!signedIn()){st.err='Session not ready. Try again.';draw();return;}
        var home=chosenHome();
        if(!home){st.err='Choose the home the boarder would live in.';draw();return;}
        if(!livesInHome(home.id)){st.err='Boarding is only for a home you live in, so an investment property cannot take a boarder.';draw();return;}
        if(!canBoardAt(home.id)){st.err='This home has only 1 bedroom, so there is no spare room for a boarder.';draw();return;}
        if(boarderSpotsLeft(home.id)<1){st.err=boardFullWhy(home.id);draw();return;}
        if(!st.player){st.err='Choose a connected player to invite.';draw();return;}
        var wk=Math.round(+st.amount||0);
        if(!(wk>0)){st.err='Enter a weekly board amount greater than $0.';draw();return;}
        st.busy=true;st.err='';draw();
        rpc('yp_create_boarding_invite',{p_boarder_id:st.player.user_id,p_property_id:String(home.id),p_property_title:String(home.title||home.id),p_property_suburb:String(home.suburb||''),p_weekly_board:wk,p_note:String(st.note||'').trim()||null}).then(function(res){
          st.busy=false;
          if(res&&res.ok===false){st.err=res.why||'Could not send the boarding invite.';draw();return;}
          st.okMsg='Boarding invite sent to '+st.player.name+'. Waiting on them to accept.';
          draw();load(true);
        },function(err){st.busy=false;st.err=niceErr(err);draw();});
      },'yp-bd-send-btn',st.busy));
    }
    dlg.appendChild(acts);
  }
  document.body.appendChild(wrap);
  kbOff=ypSheetFitKeyboard(wrap,dlg);
  draw();
}
window.ypOpenBoardingInviteSheet=openBoardingInviteSheet;

/* ---------- Home feed Boarding card ---------- */
/* Multiplayer cards live in the Simulation feed only (not Home). */
function isSimFeed(feed){return !!feed&&feed.dataset.section==='sim';}
function groups(rows){
  var incoming=[],active=[],sent=[];
  (rows||[]).forEach(function(r){
    if(!r)return;
    if(r.status==='pending'&&r.my_role==='boarder')incoming.push(r);
    else if(r.status==='active')active.push(r);
    else if(r.status==='pending'&&r.my_role==='host')sent.push(r);
  });
  return {incoming:incoming,active:active,sent:sent};
}
function setMsg(t,err){S.msg=t||'';S.msgErr=!!err;}

function respond(r,action){
  S.busy[r.id]=true;setMsg('');renderFeedCard();
  var m=action==='accept'?readMyMoney():{};
  if(action==='accept'&&m.incomeWk!=null){
    var left=Math.round(m.incomeWk-Math.max(0,m.expenseWk||0));
    if(Math.round(+r.weekly_board||0)>left){
      delete S.busy[r.id];
      setMsg('Board of '+fmt(r.weekly_board)+'/wk does not fit your weekly budget. You have about '+fmt(Math.max(0,left))+'/wk left after your other weekly costs.',true);
      renderFeedCard();return;
    }
  }
  rpc('yp_respond_boarding_invite',{p_arrangement_id:r.id,p_action:action,p_income_wk:action==='accept'?m.incomeWk:null,p_expense_wk:action==='accept'?m.expenseWk:null}).then(function(res){
    delete S.busy[r.id];
    if(res&&res.ok===false){setMsg(res.why||'Could not update the boarding invite.',true);renderFeedCard();return;}
    if(action==='decline')setMsg('You declined the boarding invite from '+r.host_name+'.');
    else setMsg('Accepted! You now board with '+r.host_name+' for '+fmt(r.weekly_board)+'/wk.');
    return load(true);
  },function(err){delete S.busy[r.id];setMsg(niceErr(err),true);renderFeedCard();});
}
function cancel(r){
  S.busy[r.id]=true;setMsg('');renderFeedCard();
  rpc('yp_cancel_boarding_invite',{p_arrangement_id:r.id}).then(function(res){
    delete S.busy[r.id];
    if(res&&res.ok===false){setMsg(res.why||'Could not cancel the boarding invite.',true);renderFeedCard();return;}
    setMsg('Boarding invite to '+r.boarder_name+' cancelled.');
    return load(true);
  },function(err){delete S.busy[r.id];setMsg(niceErr(err),true);renderFeedCard();});
}
function endIt(r){
  S.busy[r.id]=true;setMsg('');S.confirmEnd=null;renderFeedCard();
  rpc('yp_end_boarding',{p_arrangement_id:r.id}).then(function(res){
    delete S.busy[r.id];
    if(res&&res.ok===false){setMsg(res.why||'Could not end the boarding.',true);renderFeedCard();return;}
    setMsg('Boarding with '+r.other_name+' has ended.');
    return load(true);
  },function(err){delete S.busy[r.id];setMsg(niceErr(err),true);renderFeedCard();});
}

function buildFeedCard(){
  addCss();
  if(!signedIn()&&!PREVIEW)return null;
  var g=groups(S.rows);
  if(!g.incoming.length&&!g.active.length&&!g.sent.length&&!S.msg)return null;
  /* Rendered inside the Sim Connections card (#yp-sim-conn-boarding): no white card shell or blue title of its own. */
  var card=mk('div','yp-bd-sections');card.id='yp-boarding';
  var body=mk('div','yp-bd-body');
  body.appendChild(mk('h3','yp-bd-sub yp-own-head-label','Boarding'));

  if(g.incoming.length){
    body.appendChild(mk('h3','yp-bd-sub yp-own-head-label','Incoming Boarding Invites'));
    var li=mk('div','yp-bd-list');
    g.incoming.forEach(function(r){
      var b=mk('div','yp-bd-box');b.dataset.boardingId=r.id;
      var top=mk('div','yp-bd-row');
      top.appendChild(mk('p','yp-bd-text',propLine(r)));
      top.appendChild(mk('span','yp-bd-pill yp-bd-pill-wait','Invited'));
      b.appendChild(top);
      b.appendChild(mk('p','yp-bd-note','Invited by <b>'+esc(r.host_name)+'</b> &middot; Board: <b>'+fmt(r.weekly_board)+'/wk</b>'));
      if(r.note)b.appendChild(mk('p','yp-bd-note','Note: '+esc(r.note)));
      var ac=mk('div','yp-bd-actions');var busy=!!S.busy[r.id];
      ac.appendChild(btn('yp-bd-btn-primary','Accept',function(){respond(r,'accept');},'yp-bd-accept-'+r.id,busy));
      ac.appendChild(btn('yp-bd-btn-soft','Decline',function(){respond(r,'decline');},'yp-bd-decline-'+r.id,busy));
      b.appendChild(ac);
      li.appendChild(b);
    });
    body.appendChild(li);
  }

  if(g.active.length){
    body.appendChild(mk('h3','yp-bd-sub yp-own-head-label','Active Boarding'));
    var la=mk('div','yp-bd-list');
    g.active.forEach(function(r){
      var b=mk('div','yp-bd-box');b.dataset.boardingId=r.id;
      var top=mk('div','yp-bd-row');
      top.appendChild(mk('p','yp-bd-text',propLine(r)));
      top.appendChild(mk('span','yp-bd-pill yp-bd-pill-on','Active'));
      b.appendChild(top);
      if(r.my_role==='host')b.appendChild(mk('p','yp-bd-note','You are hosting <b>'+esc(r.boarder_name)+'</b> &middot; You receive <b>'+fmt(r.weekly_board)+'/wk</b>'));
      else b.appendChild(mk('p','yp-bd-note','You are boarding with <b>'+esc(r.host_name)+'</b> &middot; You pay <b>'+fmt(r.weekly_board)+'/wk</b>'));
      var ac=mk('div','yp-bd-actions');var busy=!!S.busy[r.id];
      if(S.confirmEnd===r.id){
        b.appendChild(mk('p','yp-bd-note','End this boarding? The '+fmt(r.weekly_board)+'/wk '+(r.my_role==='host'?'income':'board')+' stops for both of you.'));
        ac.appendChild(btn('yp-bd-btn-primary yp-bd-btn-small','Yes, End Boarding',function(){endIt(r);},'yp-bd-end-yes-'+r.id,busy));
        ac.appendChild(btn('yp-bd-btn-soft yp-bd-btn-small','Keep Boarding',function(){S.confirmEnd=null;renderFeedCard();},null,busy));
      }else{
        ac.appendChild(btn('yp-bd-btn-soft yp-bd-btn-small','End Boarding',function(){S.confirmEnd=r.id;renderFeedCard();},'yp-bd-end-'+r.id,busy));
      }
      b.appendChild(ac);
      la.appendChild(b);
    });
    body.appendChild(la);
  }

  if(g.sent.length){
    body.appendChild(mk('h3','yp-bd-sub yp-own-head-label','Pending Invites Sent'));
    var ls=mk('div','yp-bd-list');
    g.sent.forEach(function(r){
      var b=mk('div','yp-bd-box');b.dataset.boardingId=r.id;
      var top=mk('div','yp-bd-row');
      top.appendChild(mk('p','yp-bd-text','Waiting on <b>'+esc(r.boarder_name)+'</b>'));
      top.appendChild(mk('span','yp-bd-pill yp-bd-pill-wait','Pending'));
      b.appendChild(top);
      b.appendChild(mk('p','yp-bd-note',propLine(r)+' &middot; Board: <b>'+fmt(r.weekly_board)+'/wk</b>'));
      var ac=mk('div','yp-bd-actions');
      ac.appendChild(btn('yp-bd-btn-soft yp-bd-btn-small','Cancel',function(){cancel(r);},'yp-bd-cancel-'+r.id,!!S.busy[r.id]));
      b.appendChild(ac);
      ls.appendChild(b);
    });
    body.appendChild(ls);
  }


  if(S.msg){var m=mk('p','yp-bd-msg'+(S.msgErr?' yp-bd-err':' yp-bd-ok'),esc(S.msg));m.id='yp-boarding-msg';m.setAttribute('role','status');body.appendChild(m);}

  card.appendChild(body);
  return card;
}

function cardSig(card){return (card.querySelector('.yp-bd-body')||card).innerHTML;}
/* Slot inside the Sim Connections card on the Simulation tab. Created here if yp-connections.js has not added it. */
function simConnSlot(){
  var conn=document.getElementById('yp-connections');
  if(!conn)return null;
  var slot=document.getElementById('yp-sim-conn-boarding');
  if(slot&&conn.contains(slot))return slot;
  if(slot)slot.remove();
  slot=document.createElement('div');
  slot.id='yp-sim-conn-boarding';
  var body=conn.querySelector('.yp-conn-body');
  (body||conn).appendChild(slot);
  return slot;
}
function renderFeedCard(){
  var feed=document.getElementById('yp-feed');
  var old=document.getElementById('yp-boarding');
  if(old&&old.parentNode===feed){old.remove();old=null;}
  if(!feed||!isSimFeed(feed)){if(old)old.remove();return;}
  var slot=simConnSlot();
  if(!slot){if(old)old.remove();return;}
  var card=buildFeedCard();
  if(!card){if(old)old.remove();return;}
  if(old&&old.parentNode===slot){
    /* Only swap when something changed, otherwise the feed watcher would redraw forever. */
    if(old.dataset.bdSig===cardSig(card))return;
    card.dataset.bdSig=cardSig(card);
    slot.replaceChild(card,old);return;
  }
  if(old)old.remove();
  card.dataset.bdSig=cardSig(card);
  slot.appendChild(card);
}

/* ---------- Invite Boarder on owned / lived-in property sheets ---------- */
function mountPropButtons(){
  if(!signedIn())return;
  addCss();
  var sale=document.getElementById('yp-sale-detail');
  if(sale){
    var card=sale.firstElementChild;
    var owned=sale.querySelector('.yp-own-actions,#yp-list-sale,#yp-list-rent,#yp-offer-room-btn');
    var id=sale.dataset.ypId||sale.dataset.id||'';
    if(!id){try{var rec=card&&card.querySelector('[data-yp-prop]');id=rec?rec.dataset.ypProp:'';}catch(e){}}
    var isOwned=false;
    try{var b=id&&typeof ypBuyFor==='function'?ypBuyFor(id):null;isOwned=!!(b&&(b.status==='owned'||b.status==='contract'));}catch(e){}
    var saleId=saleDetailId(sale);
    var saleOk=!saleId||canInviteBoarderAt(saleId);
    if(card&&!saleOk){var stale=sale.querySelector('#yp-owned-board-invite');if(stale)stale.remove();}
    if(card&&owned&&saleOk&&!sale.querySelector('.yp-bd-prop-btn')){
      var bt=document.createElement('button');bt.type='button';bt.className='hwx yp-bd-prop-btn';bt.id='yp-owned-board-invite';bt.textContent='Invite Boarder';
      bt.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();openBoardingInviteSheet(null);});
      var ownBox=card.querySelector('.yp-step-foot .yp-own-actions')||card.querySelector('.yp-own-actions');
      var back=card.querySelector('#yp-sale-back');
      if(ownBox&&ownBox.parentNode)ownBox.parentNode.insertBefore(bt,ownBox.nextSibling);
      else if(back&&back.parentNode)back.parentNode.insertBefore(bt,back);else card.appendChild(bt);
    }
  }
  var rent=document.getElementById('yp-rent-detail');
  if(rent){
    var show=rent.querySelector('#yp-rent-showmap');
    if(show&&rent.dataset.ypId&&!canInviteBoarderAt(rent.dataset.ypId)){
      var staleR=rent.querySelector('#yp-rent-board-invite-btn');if(staleR)staleR.remove();
    }else if(show&&rent.dataset.ypId&&isMyActiveRental(rent.dataset.ypId)&&!rent.querySelector('#yp-rent-board-invite-btn')){
      var rb=document.createElement('button');rb.type='button';rb.className='hwx yp-bd-prop-btn';rb.id='yp-rent-board-invite-btn';rb.textContent='Invite Boarder';
      var rid=rent.dataset.ypId;
      rb.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();openBoardingInviteSheet({id:rid,title:'Your Rental'});});
      show.parentNode.insertBefore(rb,show);
    }
  }
}

/* ---------- watchers ---------- */
function watch(){
  installMoneyHooks();
  var feed=document.getElementById('yp-feed');
  if(feed&&isSimFeed(feed)){
    if(signedIn()&&(!S.loaded||Date.now()-(S.lastLoad||0)>15000))load(false);
    else renderFeedCard();
  }else{
    var stray=document.getElementById('yp-boarding');if(stray)stray.remove();
    if(signedIn()&&!S.loaded)load(false);
  }
  try{mountPropButtons();}catch(e){}
}
var mo=new MutationObserver(function(){try{watch();}catch(e){}});
function init(){
  installMoneyHooks();
  try{mo.observe(document.body,{childList:true,subtree:true});}catch(e){}
  setInterval(function(){
    var id=myUid();
    if(id!==S.uid){S.uid=id;S.loaded=false;S.rows=null;}
    try{watch();}catch(e){}
  },1500);
  document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible'&&signedIn())load(true);});
  watch();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();

/* ---------- non-mutating test/screenshot preview hook ---------- */
window.ypBoardingNotifySource=function(){return {preview:!!PREVIEW,rows:S.rows,loaded:!!S.loaded};};
/* Refresh hooks for notifications (fresh rows pushed in, or force reload on tap). */
window.ypBoarding={
  reload:function(){return load(true);},
  syncFromNotify:function(rows){
    if(!Array.isArray(rows)||PREVIEW)return;
    S.rows=rows;S.loaded=true;S.lastLoad=Date.now();
    try{syncSaves(S.rows);}catch(e){}
    renderFeedCard();
  }
};
window.ypBoardingPreview={
  setRows:function(rows,opts){
    opts=opts||{};
    PREVIEW={uid:opts.uid||'preview-me',money:opts.money||{cash:6200,incomeWk:1150,expenseWk:380},homes:opts.homes||null,rpc:function(){return Promise.resolve({ok:true});}};
    S.rows=Array.isArray(rows)?rows:[];S.loaded=true;S.uid=PREVIEW.uid;setMsg('');S.confirmEnd=null;
    renderFeedCard();
  },
  openInvite:function(prop,player,opts){
    opts=opts||{};
    PREVIEW=PREVIEW||{uid:'preview-me',money:{cash:6200,incomeWk:1150,expenseWk:380},rpc:function(){return Promise.resolve({ok:true});}};
    if(opts.homes)PREVIEW.homes=opts.homes;
    openBoardingInviteSheet(prop||null,player||null);
    if(opts.amount!=null||opts.note!=null){
      var a=document.getElementById('yp-bd-amount');if(a&&opts.amount!=null){a.value=String(opts.amount);a.dispatchEvent(new Event('input'));}
      var n=document.getElementById('yp-bd-note');if(n&&opts.note!=null){n.value=String(opts.note);n.dispatchEvent(new Event('input'));}
    }
  },
  clear:function(){
    PREVIEW=null;S.rows=null;S.loaded=false;S.uid=null;setMsg('');
    var sh=document.getElementById('yp-boarding-sheet');if(sh)sh.remove();
    renderFeedCard();
  }
};
/* ---------- Request-review property card (opened from a Property ID link in Sim Connections) ---------- */
window.ypBoardingRequestInfo=function(id){
  var r=(S.rows||[]).filter(function(x){return x&&String(x.id)===String(id);})[0];
  if(!r)return null;
  var incoming=r.status==='pending'&&r.my_role==='boarder';
  var rows=[{label:'Host',value:r.host_name||'Host'},{label:'Weekly Board',value:fmt(r.weekly_board)+'/wk'}];
  if(r.note)rows.push({label:'Note',value:String(r.note)});
  var status=incoming?'Waiting for your answer':r.status==='active'?'Active':r.status==='pending'?'Waiting on '+(r.boarder_name||'boarder'):String(r.status||'');
  return {kind:'board',heading:'Boarding Invite',status:status,canAct:incoming&&!S.busy[r.id],approveLabel:'Accept',
    sections:[{heading:'Boarding',rows:rows}],
    act:function(decision){respond(r,decision==='approve'?'accept':'decline');}};
};
})();
