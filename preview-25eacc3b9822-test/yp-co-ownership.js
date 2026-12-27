/* Your Plot Co-ownership & Offers (Step 3: Buying & Selling with up to 3 co-owners).
   - Invite Co-owner setup sheet (launched from For Sale property detail sheet).
   - Home feed "Co-ownership & Offers" card (#yp-co-ownership) using ypFeedCardShell + ypFeedSection
     so it matches Connections and Offers And History identically (white rounded card, blue title,
     collapsible chevron, orange sub-headings over grey rounded boxes, dark text).
   - Server-backed via test Supabase RPCs (co_ownership_* + yp_*_co_ownership_*).
   - Never touches yp-cloud.js; reads window.ypCloud.sb / window.ypCloud.user only. */
(function(){
'use strict';
if(window.ypCoOwnershipLoaded)return;window.ypCoOwnershipLoaded=1;

var S={
  deals:null,
  loaded:false,
  loading:null,
  uid:null,
  msg:'',
  error:'',
  busy:{},
  applying:{},
  openForm:null, /* { dealId, mode:'increase'|'counter', price:'' } */
  lastLoad:0
};
var PREVIEW=null;

function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function cloud(){return window.ypCloud||null;}
function user(){var c=cloud();return c&&c.user?c.user:null;}
function myUid(){return PREVIEW?(PREVIEW.uid||'preview-me'):(user()&&user().id)||null;}
function signedIn(){return !!PREVIEW||!!user();}
function sbReady(){var c=cloud();if(c&&c.sb)return Promise.resolve(c.sb);return Promise.reject(new Error('Could not reach the server. Try again.'));}
function rpc(name,args){
  if(PREVIEW&&PREVIEW.rpc)return Promise.resolve(PREVIEW.rpc(name,args||{}));
  return sbReady().then(function(sb){return sb.rpc(name,args||{});}).then(function(r){
    if(r.error)throw new Error(niceErr(r.error));
    return r.data;
  });
}
function niceErr(e){
  var m=String(e&&e.message||e||'');
  if(/sign in|not reach/i.test(m))return 'Could not reach the server. Try again.';
  if(/fetch|network|load failed/i.test(m))return 'Could not reach the server. Check your connection and try again.';
  return 'That did not go through. Try again.';
}
function fmt(n){
  var v=Math.round(+n||0);
  if(typeof ypMoneyText==='function'){try{return ypMoneyText(v);}catch(e){}}
  return (v<0?'-':'')+'$'+Math.abs(v).toLocaleString('en-AU');
}
function fmtPct(p){
  var v=Math.round((+p||0)*100)/100;
  return (v%1===0?v.toFixed(0):v.toFixed(2).replace(/0$/,''))+'%';
}
/* Your Plot names properties by their public Property ID (e.g. "Property ID: BGA-208"), never a street address. */
var PID_RE=/^[A-Z]{3}-\d{3,4}(?:-\d{1,4})?$/;
function publicCode(id){
  id=String(id||'').trim();
  if(!id)return '';
  try{if(typeof ypPropertyIdCode==='function'){var c=String(ypPropertyIdCode(id)||'');if(PID_RE.test(c))return c;}}catch(e){}
  try{if(typeof ypPublicCode==='function'){var p=String(ypPublicCode(id)||'');if(PID_RE.test(p))return p;}}catch(e){}
  return PID_RE.test(id)?id:'';
}
function propIdLabel(id,title){
  var t=String(title||'').trim();
  var m=t.match(/^Property ID:\s*(.+)$/i);
  if(m)return 'Property ID: '+m[1].trim();
  var code=publicCode(id);
  if(code)return 'Property ID: '+code;
  if(PID_RE.test(t))return 'Property ID: '+t;
  return t||'Property';
}
function dealHeadHtml(d){
  return '<b>'+esc(propIdLabel(d.property_id,d.property_title))+'</b>'+(d.property_suburb?' &middot; '+esc(d.property_suburb):'');
}
function headRow(d,pillCls,pillText){
  var top=mk('div','yp-co-row yp-co-head-row');
  top.appendChild(mk('p','yp-co-text yp-co-prop',dealHeadHtml(d)));
  top.appendChild(mk('span','yp-co-pill'+(pillCls?' '+pillCls:''),pillText));
  return top;
}
function kvRow(label,val){
  return mk('div','yp-co-kv','<span>'+esc(label)+'</span><b>'+esc(val)+'</b>');
}

/* ---------- Your Plot financial formulas (reuses live app functions when present) ---------- */
function calcDuty(v){
  if(typeof duty==='function'){try{return Math.round(duty(v));}catch(e){}}
  var per=function(x,r){return Math.ceil(x/100)*r;};
  if(v<=5000)return 0;
  if(v<=75000)return Math.round(per(v-5000,1.5));
  if(v<=540000)return Math.round(1050+per(v-75000,3.5));
  if(v<=1000000)return Math.round(17325+per(v-540000,4.5));
  return Math.round(38025+per(v-1000000,5.75));
}
function calcRepayWk(loan,rate){
  if(loan<=0)return 0;
  var rt=(rate&&rate>0)?rate:(typeof CFG!=='undefined'&&CFG&&CFG.rateIP?CFG.rateIP:0.0672);
  if(typeof repayWk==='function'){try{return Math.round(repayWk(loan,rt));}catch(e){}}
  var r=rt/12,n=360;
  return Math.round(loan*r/(1-Math.pow(1+r,-n))*12/52);
}
function calcPropertyQuote(price,depPct,propId){
  var p=Math.max(0,Math.round(+price||0));
  var pct=Math.max(0.05,Math.min(1,+depPct||0.2));
  var dep=Math.round(p*pct);
  var rate=(typeof CFG!=='undefined'&&CFG&&CFG.rateIP)?CFG.rateIP:0.0672;
  if(typeof quote==='function'){
    try{
      var q=quote(p,0,dep,propId||null);
      var upfront=Math.max(0,Math.round((+q.duty||0)+(+q.lmi||0)+(+q.legal||0)+(+q.ins||0)));
      return {
        price:p,
        deposit:Math.round(+q.dep||dep),
        duty:Math.round(+q.duty||0),
        lmi:Math.round(+q.lmi||0),
        legal:Math.round(+q.legal||0),
        ins:Math.round(+q.ins||0),
        upfront:upfront,
        loan:Math.max(0,Math.round(+q.loan||(p-dep))),
        rate:rate,
        weeklyRepay:Math.round(+q.repay||calcRepayWk(Math.max(0,p-dep),rate))
      };
    }catch(e){}
  }
  var loan=Math.max(0,p-dep);
  var d=calcDuty(p);
  var lvr=p>0?loan/p:0;
  var lmi=lvr>0.8?Math.round(loan*0.018):0;
  var legal=2500;
  var ins=Math.round(p*0.0022);
  var upfront=d+lmi+legal+ins;
  return {
    price:p,
    deposit:dep,
    duty:d,
    lmi:lmi,
    legal:legal,
    ins:ins,
    upfront:upfront,
    loan:loan,
    rate:rate,
    weeklyRepay:calcRepayWk(loan,rate)
  };
}
function myLiveMoney(){
  if(PREVIEW&&PREVIEW.money)return PREVIEW.money;
  var cash=0,incomeWk=0,expenseWk=0,borrowingPower=0;
  try{
    if(typeof ypFreeCash==='function')cash=Math.max(0,Math.round(+ypFreeCash()||0));
    else if(typeof G!=='undefined'&&G)cash=Math.max(0,Math.round(+G.cash||0));
  }catch(e){}
  try{
    if(typeof ypGameWeekMoney==='function'){
      var m=ypGameWeekMoney();
      if(m){incomeWk=Math.round(+m.income||0);expenseWk=Math.round(+m.expenses||0);}
    }
  }catch(e){}
  try{
    if(typeof ypLoanPower==='function'){
      var lp=ypLoanPower({});
      if(lp&&lp.power!=null)borrowingPower=Math.max(0,Math.round(+lp.power||0));
    }else if(typeof ypBorrowView==='function'){
      var bv=ypBorrowView('sim');
      if(bv&&bv.salary!=null)borrowingPower=Math.max(0,Math.round(+bv.salary||0));
    }
  }catch(e){}
  return {cash:cash,incomeWk:incomeWk,expenseWk:expenseWk,borrowingPower:borrowingPower};
}
function equalPcts(n){
  if(n<=1)return [100];
  if(n===2)return [50,50];
  return [33.34,33.33,33.33];
}
function estHoldingWk(price){
  /* Approx weekly rates + insurance + maintenance (~0.9% p.a. / 52) */
  return Math.max(0,Math.round((+price||0)*0.009/52));
}
function estRentWk(price){
  /* Approx gross rental yield (~4.4% p.a. / 52) */
  return Math.max(0,Math.round((+price||0)*0.044/52));
}

/* ---------- Styles (matching Connections / Offers And History feed card & sheet) ---------- */
var CSS=''+
'#yp-co-ownership{color:#14213d}'+
'#yp-co-ownership .yp-co-sub,#yp-co-sheet .yp-co-sub{margin:18px 0 8px;color:#ff8a33;font:800 16px/1.2 Inter,system-ui,sans-serif;text-align:left}'+
'#yp-co-ownership .yp-co-sub:first-child,#yp-co-sheet .yp-co-sub:first-child{margin-top:4px}'+
'#yp-co-ownership .yp-co-list,#yp-co-sheet .yp-co-list{display:flex;flex-direction:column;gap:10px;margin:0 0 4px}'+
'#yp-co-ownership .yp-co-box,#yp-co-sheet .yp-co-box{display:block;width:100%;box-sizing:border-box;margin:0;padding:12px 14px;border:1px solid rgba(20,33,61,.08);border-radius:16px;background:#f6f8fb;color:#14213d;text-align:left;box-shadow:0 6px 16px rgba(11,37,69,.05)}'+
'#yp-co-ownership .yp-co-text,#yp-co-sheet .yp-co-text{margin:0;font:500 15px/1.4 Inter,system-ui,sans-serif;color:#14213d;overflow-wrap:anywhere}'+
'#yp-co-ownership .yp-co-text b,#yp-co-sheet .yp-co-text b{font-weight:700}'+
'#yp-co-ownership .yp-co-note,#yp-co-sheet .yp-co-note{margin:4px 0 0;font:400 14px/1.45 Inter,system-ui,sans-serif;color:#3d4a63;overflow-wrap:anywhere}'+
'#yp-co-ownership .yp-co-note b,#yp-co-sheet .yp-co-note b{color:#14213d;font-weight:700}'+
'#yp-co-ownership .yp-co-row,#yp-co-sheet .yp-co-row{display:flex;align-items:center;justify-content:space-between;gap:10px}'+
'#yp-co-ownership .yp-co-head-row{flex-wrap:wrap;align-items:center;gap:6px 10px}'+
'#yp-co-ownership .yp-co-head-row .yp-co-prop{flex:1 1 auto;min-width:0;white-space:normal;overflow-wrap:anywhere;font-size:13.5px}'+
'#yp-co-ownership .yp-co-head-row .yp-co-pill{padding:5px 10px;margin-left:auto}'+
'#yp-sim-prop-coownership{display:block}'+
'#yp-sim-prop-coownership:empty{display:none}'+
'#yp-sim-prop-coownership #yp-co-ownership{display:block;margin-top:4px}'+
'#yp-co-ownership .yp-co-sections{display:block}'+
'#yp-co-ownership .yp-co-kv{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin:6px 0 0;font:500 14px/1.45 Inter,system-ui,sans-serif;color:#14213d}'+
'#yp-co-ownership .yp-co-kv span{color:#3d4a63}'+
'#yp-co-ownership .yp-co-kv b{font-weight:700;text-align:right;color:#14213d}'+
'#yp-co-sheet .yp-co-kv{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin:6px 0 0;font:500 14px/1.45 Inter,system-ui,sans-serif;color:#14213d}'+
'#yp-co-sheet .yp-co-kv span{color:#3d4a63}'+
'#yp-co-sheet .yp-co-kv b{font-weight:700;text-align:right;color:#14213d}'+
'#yp-co-ownership .yp-money-toggle .yp-week-title{white-space:nowrap}'+
'#yp-co-ownership .yp-co-actions,#yp-co-sheet .yp-co-actions{display:flex;gap:10px;margin:12px 0 0}'+
'.yp-co-btn{appearance:none;-webkit-appearance:none;flex:1;min-height:44px;margin:0;padding:0 16px;border:0;border-radius:999px;font:700 15px/1.2 Inter,system-ui,sans-serif;cursor:pointer;white-space:nowrap}'+
'.yp-co-btn-primary{background:#b8410a;color:#fff;box-shadow:0 6px 14px rgba(196,71,11,.25)}'+
'.yp-co-btn-soft{background:#e6ebf3;color:#14213d}'+
'.yp-co-btn-small{flex:0 0 auto;min-height:36px;padding:0 14px;font-size:13.5px}'+
'.yp-co-btn[disabled]{opacity:.52;cursor:default}'+
'.yp-co-pill{flex:0 0 auto;flex-shrink:0;padding:6px 12px;border-radius:999px;background:#e6ebf3;color:#3d4a63;font:700 13px/1.2 Inter,system-ui,sans-serif;white-space:nowrap}'+
'.yp-co-pill-on{background:#e3f4e8;color:#1d6b36}'+
'.yp-co-pill-warn{background:#fff1e2;color:#b8410a}'+
'.yp-co-pill-bad{background:#fde8e8;color:#a61b1b}'+
'.yp-co-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}'+
'.yp-co-stat{padding:8px 10px;border-radius:12px;background:#fff;border:1px solid rgba(20,33,61,.07)}'+
'.yp-co-stat-l{font:600 11.5px/1.2 Inter,system-ui,sans-serif;color:#5a6780}'+
'.yp-co-stat-v{margin-top:3px;font:800 14.5px/1.2 Inter,system-ui,sans-serif;color:#14213d}'+
'.yp-co-msg{margin:10px 0 0;font:600 13.5px/1.4 Inter,system-ui,sans-serif;color:#14213d;min-height:0}'+
'.yp-co-msg-bad{color:#a61b1b}'+
'.yp-co-msg-ok{color:#1d6b36}'+
'.yp-co-input{width:100%;box-sizing:border-box;min-height:42px;padding:0 12px;border:1px solid rgba(20,33,61,.16);border-radius:12px;background:#fff;color:#14213d;font:700 16px/1.2 Inter,system-ui,sans-serif}'+
'.yp-co-pct-input::-webkit-inner-spin-button,.yp-co-pct-input::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}'+
'.yp-co-pct-input{width:78px !important;flex:0 0 78px !important;box-sizing:border-box;min-height:36px;padding:0 8px;border:1px solid rgba(20,33,61,.16);border-radius:10px;background:#fff;color:#14213d;font:700 16px/1.2 Inter,system-ui,sans-serif;text-align:right}'+
'.yp-co-chips{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}'+
'.yp-co-chip{appearance:none;-webkit-appearance:none;padding:6px 12px;border:1px solid rgba(20,33,61,.12);border-radius:999px;background:#fff;color:#14213d;font:700 13px/1.2 Inter,system-ui,sans-serif;cursor:pointer}'+
'.yp-co-chip-on{background:#14213d;color:#fff;border-color:#14213d}'+
'.yp-co-inline-form{margin-top:10px;padding:10px 12px;border-radius:12px;background:#fff;border:1px solid rgba(20,33,61,.1)}'+
'.yp-co-check{margin-top:8px;padding:9px 11px;border-radius:12px;font:600 13px/1.4 Inter,system-ui,sans-serif}'+
'.yp-co-check-ok{background:#e3f4e8;color:#1d6b36}'+
'.yp-co-check-bad{background:#fde8e8;color:#a61b1b}'+
'.yp-co-check-warn{background:#fff1e2;color:#9a3412}'+
'.yp-co-member-card{padding:10px 12px;border-radius:12px;background:#fff;border:1px solid rgba(20,33,61,.08);margin-top:8px}'+
'#yp-co-sheet{position:fixed;inset:0;z-index:10040;background:rgba(11,37,69,.52);display:flex;align-items:flex-end;justify-content:center;padding:12px;box-sizing:border-box}'+
'#yp-co-sheet .yp-co-dialog{width:100%;max-width:420px;max-height:88vh;overflow-y:auto;background:#fff;border-radius:24px;padding:18px 16px 20px;box-sizing:border-box;box-shadow:0 20px 50px rgba(11,37,69,.28);color:#14213d}'+
'#yp-co-sheet .yp-co-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}'+
'#yp-co-sheet .yp-co-title{margin:0;color:#0b5bd3;font:800 20px/1.2 Inter,system-ui,sans-serif}'+
'#yp-co-sheet .yp-co-close{appearance:none;-webkit-appearance:none;width:36px;height:36px;border:0;border-radius:999px;background:#e6ebf3;color:#14213d;font:700 18px/1 Inter,system-ui,sans-serif;cursor:pointer}';

function addCss(){
  if(document.getElementById('yp-co-ownership-css'))return;
  var st=document.createElement('style');st.id='yp-co-ownership-css';st.textContent=CSS;document.head.appendChild(st);
}
function mk(tag,cls,html){
  var e=document.createElement(tag);
  if(cls)e.className=cls;
  if(html!=null)e.innerHTML=html;
  return e;
}
function btn(cls,label,fn,id,dis){
  var b=document.createElement('button');
  b.type='button';b.className='yp-co-btn '+cls;b.textContent=label;
  if(id)b.id=id;
  if(dis)b.disabled=true;
  b.addEventListener('click',fn);
  return b;
}

/* ---------- Idempotent settlement application to local simulation save ---------- */
function applySettledDeals(deals){
  if(PREVIEW||!Array.isArray(deals)||typeof G==='undefined'||!G)return;
  deals.forEach(function(d){
    if(!d||d.status!=='settled'||d.my_applied_to_save||d.my_side!=='buyer'||S.applying[d.id])return;
    S.applying[d.id]=true;
    try{
      G.ypCoOwnershipApplied=G.ypCoOwnershipApplied||{};
      var alreadyLocal=!!G.ypCoOwnershipApplied[d.id];
      if(!alreadyLocal){
        var existingHome=isExistingHomeCoDeal(d);
        var cashOut=existingHome?0:Math.round((+d.my_deposit_share||0)+(+d.my_upfront_share||0));
        var sharePct=+d.my_share_pct||0;
        var valShare=Math.round((+d.current_offer_price||0)*sharePct/100);
        var loanShare=Math.round(+d.my_loan_share||0);
        var equityShare=Math.max(0,valShare-loanShare);
        G.cash=Math.max(0,(+G.cash||0)-cashOut);
        if(existingHome){
          /* Existing-home co-owner invite: each invited co-owner buys their share of the equity from the owner. */
          var equityTotal=Math.max(0,Math.round(+d.current_offer_price||0)-Math.round(+d.loan_total||0));
          if(d.my_role==='initiator'||iOwnProperty(d.property_id)){
            var paidIn=0;
            (d.members||[]).forEach(function(m){
              if(!m||m.side==='seller'||m.role==='initiator')return;
              paidIn+=Math.round(equityTotal*(+m.share_pct||0)/100);
            });
            G.cash=(+G.cash||0)+paidIn;
          }else{
            G.cash=Math.max(0,(+G.cash||0)-Math.round(equityTotal*sharePct/100));
          }
        }
        G.coOwnedProps=G.coOwnedProps||{};
        G.coOwnedProps[d.id]={
          dealId:d.id,
          propertyId:d.property_id,
          title:d.property_title,
          suburb:d.property_suburb,
          sharePct:sharePct,
          purchasePrice:Math.round(+d.current_offer_price||0),
          valueShare:valShare,
          equityShare:equityShare,
          loanShare:loanShare,
          weeklyRepaymentShare:Math.round(+d.my_weekly_repayment_share||0),
          holdingCostsWkShare:Math.round(estHoldingWk(d.current_offer_price)*sharePct/100),
          rentWkShare:Math.round(estRentWk(d.current_offer_price)*sharePct/100),
          settledAt:d.settled_at||new Date().toISOString()
        };
        G.ypCoOwnershipApplied[d.id]=true;
        if(typeof save==='function')save();
        if(typeof hud==='function')hud();
      }
      rpc('yp_mark_co_ownership_applied',{p_deal_id:d.id}).then(function(){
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

/* ---------- Data loading ---------- */
function load(force){
  if(PREVIEW){S.loaded=true;renderFeedCard();return Promise.resolve(S.deals);}
  if(!signedIn()){S.deals=[];S.loaded=false;renderFeedCard();return Promise.resolve([]);}
  if(S.loading&&!force)return S.loading;
  S.loading=rpc('yp_list_my_co_ownership_deals',{}).then(function(rows){
    S.deals=Array.isArray(rows)?rows:[];
    S.loaded=true;S.error='';S.loading=null;S.lastLoad=Date.now();
    applySettledDeals(S.deals);
    renderFeedCard();
    return S.deals;
  },function(err){
    S.loading=null;S.loaded=true;S.error=niceErr(err);
    renderFeedCard();
    return [];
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

/* ---------- Invite Co-owner Setup Sheet ---------- */
/* Price inputs show thousands separators (e.g. 441,000). Stored/sent values stay plain numbers. */
function priceDigits(v){return String(v==null?'':v).replace(/[^\d]/g,'');}
function priceWithCommas(v){var d=priceDigits(v).replace(/^0+(?=\d)/,'');return d?Number(d).toLocaleString('en-AU'):'';}
function priceNumber(v){var d=priceDigits(v);return d?Math.round(+d):0;}
function bindPriceCommas(inp,onDigits){
  inp.type='text';inp.setAttribute('inputmode','numeric');inp.setAttribute('pattern','[0-9,]*');inp.setAttribute('autocomplete','off');
  inp.value=priceWithCommas(inp.value);
  inp.addEventListener('input',function(){
    var raw=inp.value,caret=inp.selectionStart==null?raw.length:inp.selectionStart;
    var before=priceDigits(raw.slice(0,caret)).length;
    var out=priceWithCommas(raw);
    inp.value=out;
    var pos=0,seen=0;
    while(pos<out.length&&seen<before){if(/\d/.test(out.charAt(pos)))seen++;pos++;}
    try{inp.setSelectionRange(pos,pos);}catch(e){}
    if(onDigits)onDigits(priceDigits(out));
  });
}
function openCoOwnerSheet(prop,preselectedCoOwners,opts){
  addCss();
  opts=opts||{};
  var old=document.getElementById('yp-co-sheet');if(old)old.remove();
  var propId=String(prop&&prop.id||'demo-prop');
  var propTitle=String(prop&&prop.title||'Property');
  var propSuburb=String(prop&&prop.suburb||'');
  var askingPrice=Math.max(50000,Math.round(+(prop&&prop.askingPrice)||550000));
  var sellerType=(prop&&prop.sellerType==='player')?'player':'simulation';
  var sellerDealId=(prop&&prop.sellerDealId)||null;

  var st={
    offerPrice:Math.round(+(opts.offerPrice)||askingPrice),
    depPct:+(opts.depPct)||0.20,
    coOwners:(Array.isArray(preselectedCoOwners)?preselectedCoOwners.slice(0,2):[]).map(function(c){
      return {
        user_id:c.user_id||c.id,
        display_name:c.display_name||c.name||'Connection',
        borrowing_power:c.borrowing_power!=null?+c.borrowing_power:null,
        cash:c.cash!=null?+c.cash:null
      };
    }),
    pcts:[],
    msg:'',
    msgBad:false,
    submitting:false
  };
  function resetEqualPcts(){
    st.pcts=equalPcts(1+st.coOwners.length);
  }
  resetEqualPcts();

  var wrap=document.createElement('div');
  wrap.id='yp-co-sheet';
  wrap.setAttribute('role','dialog');
  wrap.setAttribute('aria-modal','true');
  var dlg=mk('div','yp-co-dialog');
  wrap.appendChild(dlg);

  var kbOff=function(){};
  function close(){kbOff();wrap.remove();}
  wrap.addEventListener('click',function(e){if(e.target===wrap&&!st.submitting)close();});

  function draw(){
    dlg.innerHTML='';
    var money=myLiveMoney();
    var q=calcPropertyQuote(st.offerPrice,st.depPct,propId);
    var totalCount=1+st.coOwners.length;
    if(st.pcts.length!==totalCount)resetEqualPcts();
    var pctSum=st.pcts.reduce(function(a,b){return a+(+b||0);},0);
    var pctValid=Math.abs(pctSum-100)<=0.02&&st.pcts.every(function(x){return (+x||0)>0&&(+x||0)<=100;});

    var head=mk('div','yp-co-head');
    head.appendChild(mk('h2','yp-co-title','Invite Co-owner'));
    var x=mk('button','yp-co-close','&times;');
    x.type='button';x.setAttribute('aria-label','Close');
    x.addEventListener('click',close);
    head.appendChild(x);
    dlg.appendChild(head);

    /* 1. Property & Offer Price */
    var pbox=mk('div','yp-co-box');
    pbox.appendChild(mk('p','yp-co-text','<b>'+esc(propIdLabel(propId,propTitle))+'</b>'+(propSuburb?' &middot; '+esc(propSuburb):'')));
    pbox.appendChild(mk('p','yp-co-note','Asking Price: <b>'+fmt(askingPrice)+'</b> &middot; Up to 3 co-owners total'));

    var priceRow=mk('div','yp-co-row');
    priceRow.style.marginTop='10px';
    var plab=mk('span','yp-co-note','<b>Offer Price ($)</b>');
    plab.style.margin='0';
    var pInput=document.createElement('input');
    pInput.type='text';
    pInput.className='yp-co-input';pInput.id='yp-co-offer-input';
    pInput.style.cssText='width:155px !important;flex:0 0 155px !important;';pInput.value=String(st.offerPrice);
    bindPriceCommas(pInput,function(dg){var n=Math.round(+dg||0);if(n>0)st.offerPrice=n;});
    pInput.addEventListener('change',function(){
      var v=Math.max(1000,priceNumber(pInput.value)||askingPrice);
      st.offerPrice=v;st.msg='';draw();
    });
    priceRow.append(plab,pInput);
    pbox.appendChild(priceRow);

    var depChips=mk('div','yp-co-chips');
    [0.10,0.15,0.20,0.25].forEach(function(dp){
      var c=mk('button','yp-co-chip'+(Math.abs(st.depPct-dp)<0.001?' yp-co-chip-on':''),Math.round(dp*100)+'% Deposit');
      c.type='button';
      c.addEventListener('click',function(){st.depPct=dp;st.msg='';draw();});
      depChips.appendChild(c);
    });
    pbox.appendChild(depChips);
    dlg.appendChild(pbox);

    /* 2. Co-owners & Ownership Split */
    dlg.appendChild(mk('h3','yp-co-sub','Co-owners &amp; Ownership Split'));
    var cbox=mk('div','yp-co-box');
    var topPick=mk('div','yp-co-row');
    topPick.appendChild(mk('p','yp-co-note','<b>'+totalCount+' of 3 co-owners</b> &middot; Connections only'));
    var eqBtn=btn('yp-co-btn-soft yp-co-btn-small','Equal Split',function(){resetEqualPcts();draw();});
    topPick.appendChild(eqBtn);
    cbox.appendChild(topPick);

    var allPeople=[{user_id:myUid()||'me',display_name:'You',isMe:true,borrowing_power:money.borrowingPower,cash:money.cash}].concat(st.coOwners);
    allPeople.forEach(function(person,idx){
      var row=mk('div','yp-co-row');
      row.style.marginTop='8px';
      var left=mk('div','');
      left.style.flex='1';left.style.minWidth='0';
      left.appendChild(mk('p','yp-co-text','<b>'+esc(person.display_name)+'</b>'+(person.isMe?' (Initiator)':'')));
      row.appendChild(left);

      var pctInp=document.createElement('input');
      ypPctField(pctInp);
      pctInp.className='yp-co-pct-input';
      pctInp.value=String(st.pcts[idx]);
      pctInp.setAttribute('aria-label',person.display_name+' share %');
      pctInp.addEventListener('change',function(){
        st.pcts[idx]=Math.max(0.01,Math.min(100,Math.round((+pctInp.value||0)*100)/100));
        st.msg='';draw();
      });
      var pctSpan=mk('span','yp-co-note','%');pctSpan.style.margin='0';
      row.append(pctInp,pctSpan);

      if(!person.isMe){
        var rm=btn('yp-co-btn-soft yp-co-btn-small','Remove',function(){
          st.coOwners.splice(idx-1,1);resetEqualPcts();st.msg='';draw();
        });
        rm.style.padding='0 10px';rm.style.minHeight='32px';rm.style.fontSize='12px';
        row.appendChild(rm);
      }
      cbox.appendChild(row);
    });

    if(!pctValid){
      cbox.appendChild(mk('div','yp-co-check yp-co-check-bad','Shares currently add up to '+fmtPct(pctSum)+'. They must total 100%.'));
    }

    var pickActions=mk('div','yp-co-actions');
    pickActions.appendChild(btn('yp-co-btn-soft','Choose Co-owners (up to 2)',function(){
      if(typeof window.ypOpenConnectionPicker!=='function'){
        st.msg='Connections picker is not ready yet.';st.msgBad=true;draw();return;
      }
      window.ypOpenConnectionPicker({
        title:'Choose Co-owners (up to 2)',
        maxPick:2,
        onSelect:function(picked){
          if(!Array.isArray(picked))return;
          st.coOwners=picked.slice(0,2).map(function(c){
            return {
              user_id:c.user_id||c.id,
              display_name:c.display_name||c.name||'Connection',
              borrowing_power:c.borrowing_power!=null?+c.borrowing_power:null,
              cash:c.cash!=null?+c.cash:null
            };
          });
          resetEqualPcts();st.msg='';draw();
        }
      });
    },'yp-co-pick-btn'));
    cbox.appendChild(pickActions);
    dlg.appendChild(cbox);

    /* 3. Combined Financials Breakdown */
    dlg.appendChild(mk('h3','yp-co-sub','Combined Financials Breakdown'));
    var fbox=mk('div','yp-co-box');
    var grid=mk('div','yp-co-grid');
    grid.append(
      statCell('Offer Price',fmt(q.price)),
      statCell('Total Deposit ('+Math.round(st.depPct*100)+'%)',fmt(q.deposit)),
      statCell('Upfront Costs (Duty/Legal)',fmt(q.upfront)),
      statCell('Total Loan Needed',fmt(q.loan)),
      statCell('Weekly Repayment Total',fmt(q.weeklyRepay)+'/wk'),
      statCell('Interest Rate',(q.rate*100).toFixed(2)+'% p.a.')
    );
    fbox.appendChild(grid);

    var knownBp=0,allBpKnown=true;
    allPeople.forEach(function(person){
      if(person.borrowing_power!=null&&isFinite(+person.borrowing_power))knownBp+=Math.max(0,+person.borrowing_power);
      else allBpKnown=false;
    });
    if(allBpKnown){
      var bpOk=knownBp+0.5>=q.loan;
      fbox.appendChild(mk('div','yp-co-check '+(bpOk?'yp-co-check-ok':'yp-co-check-bad'),
        (bpOk?'Combined Borrowing Power OK: ':'Combined Borrowing Power Short: ')+
        '<b>'+fmt(knownBp)+'</b> vs <b>'+fmt(q.loan)+'</b> loan needed'));
    }else{
      fbox.appendChild(mk('div','yp-co-check yp-co-check-warn',
        'Your Borrowing Power: <b>'+fmt(money.borrowingPower)+'</b> &middot; Co-owners&#39; live borrowing power is checked on the server when they approve.'));
    }

    /* Per-co-owner breakdown */
    var mySharePct=st.pcts[0]||0;
    var myCashNeed=Math.round((q.deposit+q.upfront)*mySharePct/100);
    var myCashOk=money.cash+0.5>=myCashNeed;

    allPeople.forEach(function(person,idx){
      var pct=+st.pcts[idx]||0;
      var depS=Math.round(q.deposit*pct/100);
      var upfS=Math.round(q.upfront*pct/100);
      var loanS=Math.round(q.loan*pct/100);
      var repS=Math.round(q.weeklyRepay*pct/100);
      var mc=mk('div','yp-co-member-card');
      var top=mk('div','yp-co-row');
      top.appendChild(mk('p','yp-co-text','<b>'+esc(person.display_name)+'</b> ('+fmtPct(pct)+')'));
      if(person.isMe){
        top.appendChild(mk('span','yp-co-pill '+(myCashOk?'yp-co-pill-on':'yp-co-pill-bad'),myCashOk?'Cash OK':'Cash Short'));
      }else if(person.borrowing_power!=null){
        top.appendChild(mk('span','yp-co-pill','BP '+fmt(person.borrowing_power)));
      }
      mc.appendChild(top);
      mc.appendChild(mk('p','yp-co-note','Deposit + Upfront: <b>'+fmt(depS+upfS)+'</b> &middot; Loan Share: <b>'+fmt(loanS)+'</b> &middot; Repay: <b>'+fmt(repS)+'/wk</b>'));
      if(person.isMe){
        mc.appendChild(mk('p','yp-co-note','Your Cash Available: <b>'+fmt(money.cash)+'</b> (needs '+fmt(depS+upfS)+')'));
      }
      fbox.appendChild(mc);
    });
    dlg.appendChild(fbox);

    if(st.msg){
      dlg.appendChild(mk('p','yp-co-msg '+(st.msgBad?'yp-co-msg-bad':'yp-co-msg-ok'),esc(st.msg)));
    }

    var canSend=!st.submitting&&st.coOwners.length>=1&&pctValid&&myCashOk&&(!allBpKnown||knownBp+0.5>=q.loan);
    var foot=mk('div','yp-co-actions');
    foot.appendChild(btn('yp-co-btn-primary',st.submitting?'Sending...':'Send Co-owner Offer for Sign-Off',function(){
      if(!signedIn()){st.msg='Session not ready. Try again.';st.msgBad=true;draw();return;}
      st.submitting=true;st.msg='';st.msgBad=false;draw();
      var buyers=[{
        user_id:myUid(),
        share_pct:+st.pcts[0],
        borrowing_power:money.borrowingPower,
        cash:money.cash,
        income_wk:money.incomeWk,
        expense_wk:money.expenseWk
      }].concat(st.coOwners.map(function(c,i){
        return {
          user_id:c.user_id,
          share_pct:+st.pcts[i+1],
          borrowing_power:c.borrowing_power,
          cash:c.cash
        };
      }));
      rpc('yp_create_co_ownership_deal',{
        p_property_id:propId,
        p_property_title:propIdLabel(propId,propTitle),
        p_property_suburb:propSuburb,
        p_asking_price:askingPrice,
        p_offer_price:q.price,
        p_deposit_total:q.deposit,
        p_upfront_costs_total:q.upfront,
        p_loan_total:q.loan,
        p_interest_rate:q.rate,
        p_weekly_repayment_total:q.weeklyRepay,
        p_buyers:buyers,
        p_seller_type:sellerType,
        p_seller_deal_id:sellerDealId,
        p_seller_user_ids:null
      }).then(function(res){
        st.submitting=false;
        if(res&&res.ok===false){st.msg=res.why||'Could not create co-owner offer.';st.msgBad=true;draw();return;}
        S.msg='Co-owner offer sent for '+propTitle+'. Waiting for all co-owners to sign off.';
        close();
        load(true);
      },function(err){
        st.submitting=false;st.msg=niceErr(err);st.msgBad=true;draw();
      });
    },'yp-co-submit-btn',!canSend));
    dlg.appendChild(foot);
  }

  draw();
  document.body.appendChild(wrap);
  kbOff=ypSheetFitKeyboard(wrap,dlg);
}
window.ypOpenCoOwnerSheet=openCoOwnerSheet;

function statCell(label,val){
  var d=mk('div','yp-co-stat');
  d.appendChild(mk('div','yp-co-stat-l',esc(label)));
  d.appendChild(mk('div','yp-co-stat-v',esc(val)));
  return d;
}

/* ---------- Home Feed Card: Co-ownership & Offers (#yp-co-ownership) ---------- */
function activePendingRound(d){
  var rounds=Array.isArray(d.rounds)?d.rounds:[];
  for(var i=0;i<rounds.length;i++){
    if(rounds[i]&&rounds[i].status==='pending_approval')return rounds[i];
  }
  return null;
}
function myApprovalFor(round){
  if(!round||!Array.isArray(round.approvals))return null;
  var uid=myUid();
  for(var i=0;i<round.approvals.length;i++){
    if(round.approvals[i].user_id===uid)return round.approvals[i];
  }
  return null;
}
function approvalSummary(round){
  var list=(round&&Array.isArray(round.approvals))?round.approvals:[];
  var approved=list.filter(function(a){return a.decision==='approved';});
  var pending=list.filter(function(a){return a.decision==='pending';});
  return {
    approvedCount:approved.length,
    totalCount:list.length,
    approvedNames:approved.map(function(a){return a.display_name;}),
    pendingNames:pending.map(function(a){return a.display_name;})
  };
}
function actionBadge(round){
  if(!round)return 'Offer';
  if(round.action_type==='initial_offer')return 'Buying Offer';
  if(round.action_type==='increase_offer')return 'Increased Offer';
  if(round.action_type==='seller_counter'&&round.proposing_side==='buyer')return 'Counter-Offer';
  if(round.action_type==='seller_counter'&&round.proposing_side==='seller')return 'Seller Counter';
  if(round.action_type==='seller_accept')return 'Seller Accept';
  return 'Co-owner Sign-Off';
}
function statusLabel(st){
  return {
    pending_buyer_approval:'Waiting on Buyers',
    submitted_to_seller:'With Seller',
    counter_pending_buyer_approval:'Counter Sign-Off',
    pending_seller_approval:'Waiting on Sellers',
    settled:'Settled'
  }[st]||st;
}
function membersSummary(d,side){
  return (d.members||[]).filter(function(m){return !side||m.side===side;}).map(function(m){
    return esc(m.display_name)+' ('+fmtPct(m.share_pct)+')';
  }).join(', ');
}

function respondRound(d,round,decision){
  S.busy[d.id]=true;S.msg='';renderFeedCard();
  var money=myLiveMoney();
  var isBuyer=d.my_side==='buyer';
  rpc('yp_respond_co_ownership_round',{
    p_round_id:round.id,
    p_decision:decision,
    p_borrowing_power:(decision==='approved'&&isBuyer)?money.borrowingPower:null,
    p_cash:(decision==='approved'&&isBuyer)?money.cash:null,
    p_income_wk:(decision==='approved'&&isBuyer)?money.incomeWk:null,
    p_expense_wk:(decision==='approved'&&isBuyer)?money.expenseWk:null
  }).then(function(res){
    delete S.busy[d.id];
    if(res&&res.ok===false){S.msg=res.why||'Could not record sign-off.';renderFeedCard();return;}
    if(decision==='declined')S.msg='You declined the proposal for '+d.property_title+'.';
    else if(res&&res.status==='settled')S.msg='All co-owners approved! '+d.property_title+' has settled.';
    else if(res&&res.status==='counter_pending_buyer_approval')S.msg='All sellers approved the counter-offer! Sent to buyers for sign-off.';
    else if(res&&res.status==='pending_seller_approval')S.msg='All buyers approved! Offer submitted to the selling co-owners.';
    else if(res&&res.status==='submitted_to_seller')S.msg='All buyers approved! Offer submitted to the seller.';
    else S.msg='Approved! Waiting on remaining co-owners to sign off.';
    return load(true);
  },function(err){
    delete S.busy[d.id];S.msg=niceErr(err);renderFeedCard();
  });
}

function submitProposal(d,actionType,newPrice){
  S.busy[d.id]=true;S.msg='';renderFeedCard();
  var money=myLiveMoney();
  var args={
    p_deal_id:d.id,
    p_action_type:actionType,
    p_proposed_price:newPrice||null
  };
  if(actionType==='increase_offer'){
    var depRatio=d.current_offer_price>0?(+d.deposit_total/+d.current_offer_price):0.2;
    var q=calcPropertyQuote(newPrice,depRatio,d.property_id);
    args.p_deposit_total=q.deposit;
    args.p_upfront_costs_total=q.upfront;
    args.p_loan_total=q.loan;
    args.p_weekly_repayment_total=q.weeklyRepay;
    args.p_borrowing_power=money.borrowingPower;
    args.p_cash=money.cash;
    args.p_income_wk=money.incomeWk;
    args.p_expense_wk=money.expenseWk;
  }
  rpc('yp_propose_co_ownership_round',args).then(function(res){
    delete S.busy[d.id];
    S.openForm=null;
    if(res&&res.ok===false){S.msg=res.why||'Could not submit proposal.';renderFeedCard();return;}
    if(res&&res.status==='settled')S.msg=d.property_title+' has settled!';
    else S.msg='Proposal sent to all co-owners on your side for sign-off.';
    return load(true);
  },function(err){
    delete S.busy[d.id];S.msg=niceErr(err);renderFeedCard();
  });
}

function cancelDeal(d){
  S.busy[d.id]=true;S.msg='';renderFeedCard();
  rpc('yp_cancel_co_ownership_deal',{p_deal_id:d.id}).then(function(res){
    delete S.busy[d.id];
    if(res&&res.ok===false){S.msg=res.why||'Could not cancel offer.';renderFeedCard();return;}
    S.msg='Co-ownership offer for '+d.property_title+' cancelled.';
    return load(true);
  },function(err){
    delete S.busy[d.id];S.msg=niceErr(err);renderFeedCard();
  });
}

function classifyDeals(deals){
  var out={signoff:[],active:[],owned:[]};
  (deals||[]).forEach(function(d){
    if(!d||d.status==='declined'||d.status==='cancelled')return;
    if(d.status==='settled'){
      if(d.my_side==='buyer')out.owned.push(d);
      return;
    }
    var pr=activePendingRound(d);
    var myA=myApprovalFor(pr);
    if(pr&&myA&&myA.decision==='pending'){
      out.signoff.push({deal:d,round:pr});
    }else{
      out.active.push({deal:d,round:pr});
    }
  });
  return out;
}

function buildFeedCard(){
  addCss();
  var g=classifyDeals(S.deals);
  if(!g.signoff.length&&!g.active.length&&!g.owned.length&&!S.msg)return null;

  /* Rendered inside the Sim Property card (#yp-sim-prop-coownership): no white card shell or title of its own. */
  var card=mk('div','yp-co-sections');
  card.id='yp-co-ownership';

  var body=mk('div','yp-co-body');

  /* 1. Needs Your Sign-Off */
  if(g.signoff.length){
    body.appendChild(mk('h3','yp-co-sub','Co-ownership Sign-Off'));
    var ls=mk('div','yp-co-list');
    g.signoff.forEach(function(item){
      var d=item.deal,r=item.round,sum=approvalSummary(r);
      var b=mk('div','yp-co-box');
      b.dataset.dealId=d.id;
      b.appendChild(headRow(d,'yp-co-pill-warn',esc(actionBadge(r))));

      var priceLine=(r.action_type==='seller_counter'?'Counter Price: ':'Offer Price: ')+'<b>'+fmt(r.proposed_price)+'</b>';
      if(r.proposed_by_name)priceLine+=' &middot; Proposed by <b>'+esc(r.proposed_by_name)+'</b>';
      b.appendChild(mk('p','yp-co-note',priceLine));

      var shareTxt;
      if(d.my_side==='buyer'){
        shareTxt='Your share: <b>'+fmt((+d.my_deposit_share||0)+(+d.my_upfront_share||0))+'</b> ('+fmtPct(d.my_share_pct)+')';
      }else{
        var saleShare=Math.round((+r.proposed_price||+d.current_offer_price||0)*(+d.my_share_pct||0)/100);
        shareTxt='Your share: <b>'+fmt(saleShare)+'</b> ('+fmtPct(d.my_share_pct)+')';
      }
      b.appendChild(mk('p','yp-co-note',shareTxt+' &middot; Sign-off: <b>'+sum.approvedCount+' of '+sum.totalCount+' approved</b>'+(sum.approvedNames.length?' ('+esc(sum.approvedNames.join(', '))+')':'')));

      var ac=mk('div','yp-co-actions');
      var busy=!!S.busy[d.id];
      ac.appendChild(btn('yp-co-btn-primary','Approve',function(){respondRound(d,r,'approved');},'yp-co-approve-'+r.id,busy));
      ac.appendChild(btn('yp-co-btn-soft','Decline',function(){respondRound(d,r,'declined');},'yp-co-decline-'+r.id,busy));
      b.appendChild(ac);
      ls.appendChild(b);
    });
    body.appendChild(ls);
  }

  /* 2. Active Negotiations */
  if(g.active.length){
    body.appendChild(mk('h3','yp-co-sub','Active Negotiations'));
    var la=mk('div','yp-co-list');
    g.active.forEach(function(item){
      var d=item.deal,r=item.round;
      var b=mk('div','yp-co-box');
      b.dataset.dealId=d.id;
      b.appendChild(headRow(d,'',esc(statusLabel(d.status))));

      b.appendChild(mk('p','yp-co-note','Current Offer: <b>'+fmt(d.current_offer_price)+'</b> (Asking '+fmt(d.asking_price)+') &middot; Your share: <b>'+fmtPct(d.my_share_pct)+'</b>'));
      if(r){
        var sum=approvalSummary(r);
        b.appendChild(mk('p','yp-co-note','Waiting on: <b>'+esc(sum.pendingNames.join(', ')||'co-owners')+'</b> ('+sum.approvedCount+' of '+sum.totalCount+' approved)'));
      }else if(d.status==='submitted_to_seller'){
        b.appendChild(mk('p','yp-co-note','Co-owners: '+membersSummary(d,'buyer')));
      }else if(d.status==='pending_seller_approval'){
        b.appendChild(mk('p','yp-co-note','Sellers: '+membersSummary(d,'seller')));
      }

      /* Inline proposal form if open */
      if(S.openForm&&S.openForm.dealId===d.id){
        var form=mk('div','yp-co-inline-form');
        var isInc=S.openForm.mode==='increase';
        form.appendChild(mk('p','yp-co-note','<b>'+(isInc?'Propose Increased Offer':'Propose Seller Counter-Offer')+'</b> (all co-owners on your side must approve)'));
        var inp=document.createElement('input');
        inp.type='text';inp.className='yp-co-input';inp.style.marginTop='6px';
        inp.value=String(S.openForm.price||Math.round((+d.current_offer_price||0)+10000));
        bindPriceCommas(inp,function(dg){S.openForm.price=dg;});
        form.appendChild(inp);
        var fa=mk('div','yp-co-actions');
        fa.appendChild(btn('yp-co-btn-primary yp-co-btn-small','Send for Sign-Off',function(){
          var v=priceNumber(inp.value);
          if(v<=0)return;
          submitProposal(d,isInc?'increase_offer':'seller_counter',v);
        },null,!!S.busy[d.id]));
        fa.appendChild(btn('yp-co-btn-soft yp-co-btn-small','Cancel',function(){S.openForm=null;renderFeedCard();}));
        form.appendChild(fa);
        b.appendChild(form);
      }else{
        var ac=mk('div','yp-co-actions');
        var busy=!!S.busy[d.id];
        if(!r&&d.my_side==='buyer'&&(d.status==='submitted_to_seller'||d.status==='pending_seller_approval')){
          ac.appendChild(btn('yp-co-btn-primary yp-co-btn-small','Increase Offer',function(){
            S.openForm={dealId:d.id,mode:'increase',price:String(Math.round((+d.current_offer_price||0)+10000))};
            renderFeedCard();
          },null,busy));
        }
        if(!r&&d.my_side==='seller'&&d.status==='pending_seller_approval'){
          ac.appendChild(btn('yp-co-btn-primary yp-co-btn-small','Accept Offer',function(){
            submitProposal(d,'seller_accept',d.current_offer_price);
          },null,busy));
          ac.appendChild(btn('yp-co-btn-soft yp-co-btn-small','Counter-Offer',function(){
            S.openForm={dealId:d.id,mode:'counter',price:String(Math.round((+d.current_offer_price||0)+15000))};
            renderFeedCard();
          },null,busy));
        }
        if(d.my_side==='buyer'){
          ac.appendChild(btn('yp-co-btn-soft yp-co-btn-small','Cancel Offer',function(){cancelDeal(d);},null,busy));
        }
        if(ac.childNodes.length)b.appendChild(ac);
      }
      la.appendChild(b);
    });
    body.appendChild(la);
  }

  /* 3. Co-owned Properties (Settled) */
  if(g.owned.length){
    body.appendChild(mk('h3','yp-co-sub','Co-owned Properties'));
    var lo=mk('div','yp-co-list');
    g.owned.forEach(function(d){
      var pct=+d.my_share_pct||0;
      var valShare=Math.round((+d.current_offer_price||0)*pct/100);
      var loanShare=Math.round(+d.my_loan_share||0);
      var eqShare=Math.max(0,valShare-loanShare);
      var holdShare=Math.round(estHoldingWk(d.current_offer_price)*pct/100);
      var rentShare=Math.round(estRentWk(d.current_offer_price)*pct/100);

      var b=mk('div','yp-co-box');
      b.dataset.dealId=d.id;
      b.appendChild(headRow(d,'yp-co-pill-on',fmtPct(pct)+' Share'));

      b.appendChild(mk('p','yp-co-note','Co-owners: '+membersSummary(d,'buyer')));

      var kvs=mk('div','yp-co-kvs');
      kvs.style.marginTop='6px';
      kvs.append(
        kvRow('Your Value Share',fmt(valShare)),
        kvRow('Your Equity Share',fmt(eqShare)),
        kvRow('Your Loan Share',fmt(loanShare)),
        kvRow('Weekly Repayments',fmt(d.my_weekly_repayment_share)+'/wk'),
        kvRow('Holding Costs Share',fmt(holdShare)+'/wk'),
        kvRow('Est. Rent Share',fmt(rentShare)+'/wk')
      );
      b.appendChild(kvs);
      lo.appendChild(b);
    });
    body.appendChild(lo);
  }

  if(S.msg){
    body.appendChild(mk('p','yp-co-msg',esc(S.msg)));
  }

  card.appendChild(body);
  return card;
}

/* Multiplayer cards live on the Simulation tab (next to Offers And History), never on Home. */
function isSimFeed(feed){return !!feed&&feed.dataset.section==='sim';}

/* Slot inside the Sim Property card on the Simulation tab, in its collapsible body, right after the properties I own (above Where You Live). */
function simPropSlot(){
  var card=document.getElementById('yp-sim-property');
  if(!card)return null;
  var body=document.getElementById('yp-feed-body-your-property');
  if(!body||!card.contains(body))body=card.querySelector(':scope > .yp-money-body')||card;
  var stray=document.getElementById('yp-sim-conn-coownership');
  if(stray)stray.remove();
  var slot=document.getElementById('yp-sim-prop-coownership');
  if(slot&&slot.parentNode===body)return slot;
  if(slot)slot.remove();
  slot=document.createElement('div');
  slot.id='yp-sim-prop-coownership';
  var owned=document.getElementById('yp-sim-owned-sheet');
  if(owned&&owned.parentNode===body)body.insertBefore(slot,owned.nextSibling);
  else body.appendChild(slot);
  return slot;
}

function renderFeedCard(){
  var feed=document.getElementById('yp-feed');
  var old=document.getElementById('yp-co-ownership');
  if(!feed||!isSimFeed(feed)){if(old)old.remove();return;}
  var slot=simPropSlot();
  if(!slot){if(old)old.remove();return;}
  var card=buildFeedCard();
  if(!card){if(old)old.remove();return;}
  if(old&&old.parentNode===slot){slot.replaceChild(card,old);return;}
  if(old)old.remove();
  slot.appendChild(card);
}

/* ---------- Mount watcher ---------- */
function watchFeed(){
  var feed=document.getElementById('yp-feed');
  if(!feed)return;
  if(!isSimFeed(feed)){var old=document.getElementById('yp-co-ownership');if(old)old.remove();return;}
  if(signedIn()&&(!S.loaded||Date.now()-(S.lastLoad||0)>15000))load(false);
  else renderFeedCard();
}

var mo=new MutationObserver(function(){
  try{mountOwnedCoOwnerButton();}catch(e){}
  var feed=document.getElementById('yp-feed');
  if(!feed)return;
  var co=document.getElementById('yp-co-ownership');
  var slot=document.getElementById('yp-sim-prop-coownership');
  var prop=document.getElementById('yp-sim-property');
  if(prop&&(!slot||!prop.contains(slot)||(co&&co.parentNode!==slot)))watchFeed();
  else if(!prop&&co)watchFeed();
});
function init(){
  try{mo.observe(document.body,{childList:true,subtree:true});}catch(e){}
  setInterval(function(){
    var id=myUid();
    if(id!==S.uid){S.uid=id;S.loaded=false;S.deals=null;watchFeed();}
    try{mountOwnedCoOwnerButton();}catch(e){}
  },1500);
  watchFeed();
  try{mountOwnedCoOwnerButton();}catch(e){}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
else init();

/* ---------- Non-mutating test/screenshot preview hook ---------- */
window.ypCoOwnershipNotifySource=function(){return {preview:!!PREVIEW,deals:S.deals,loaded:!!S.loaded};};
window.ypCoOwnershipPreview={
  setDeals:function(deals,opts){
    opts=opts||{};
    PREVIEW={
      uid:opts.uid||'preview-me',
      money:opts.money||{cash:95000,incomeWk:1650,expenseWk:520,borrowingPower:280000},
      rpc:function(){return Promise.resolve({ok:true});}
    };
    S.deals=Array.isArray(deals)?deals:[];
    S.loaded=true;S.uid=PREVIEW.uid;S.msg='';S.openForm=null;
    renderFeedCard();
  },
  openSetup:function(prop,coOwners,opts){
    opts=opts||{};
    PREVIEW=PREVIEW||{uid:'preview-me',rpc:function(){return Promise.resolve({ok:true});}};
    if(opts.money)PREVIEW.money=opts.money;
    openCoOwnerSheet(prop,coOwners||[],opts);
  },
  clear:function(){
    PREVIEW=null;S.deals=null;S.loaded=false;S.uid=null;S.msg='';S.openForm=null;
    var sh=document.getElementById('yp-co-sheet');if(sh)sh.remove();
    renderFeedCard();
  }
};
/* Refresh hooks: notifications push freshly fetched deals straight in, and notification taps force a reload. */
window.ypCoOwnership={
  reload:function(){return load(true);},
  syncFromNotify:function(rows){
    if(!Array.isArray(rows)||PREVIEW)return;
    S.deals=rows;S.loaded=true;S.error='';S.lastLoad=Date.now();
    try{applySettledDeals(S.deals);}catch(e){}
    renderFeedCard();
  }
};
/* ---------- Request-review property card (opened from a Property ID link in Sim Property) ---------- */
window.ypCoOwnershipRequestInfo=function(dealId){
  var d=(S.deals||[]).filter(function(x){return x&&String(x.id)===String(dealId);})[0];
  if(!d)return null;
  var g=classifyDeals([d]);
  var pr=activePendingRound(d);
  var myA=myApprovalFor(pr);
  var awaiting=g.signoff.length>0;
  var price=Math.round(+(pr&&pr.proposed_price)||+d.current_offer_price||+d.asking_price||0);
  var depRatio=(+d.deposit_total>0&&+d.current_offer_price>0)?(+d.deposit_total/+d.current_offer_price):0.2;
  var q=calcPropertyQuote(price,depRatio,d.property_id);
  var deposit=Math.round(+d.deposit_total>0&&Math.abs(price-(+d.current_offer_price||0))<1?+d.deposit_total:q.deposit);
  var upfront=Math.round(+d.upfront_total>0&&Math.abs(price-(+d.current_offer_price||0))<1?+d.upfront_total:q.upfront);
  var loan=Math.round(+d.loan_total>0&&Math.abs(price-(+d.current_offer_price||0))<1?+d.loan_total:q.loan);
  var repay=Math.round(+d.weekly_repayment_total>0&&Math.abs(price-(+d.current_offer_price||0))<1?+d.weekly_repayment_total:q.weeklyRepay);
  var approvals=(pr&&Array.isArray(pr.approvals))?pr.approvals:[];
  var side=d.my_side==='seller'?'seller':'buyer';
  var members=(d.members||[]).filter(function(m){return !m.side||m.side===side;});
  if(!members.length)members=d.members||[];
  var owners=members.map(function(m){
    var ap=approvals.filter(function(a){return (m.user_id&&a.user_id===m.user_id)||(!m.user_id&&a.display_name===m.display_name);})[0];
    var st=ap?(ap.decision==='approved'?'Approved':ap.decision==='declined'?'Declined':'Pending'):'';
    var pct=+m.share_pct||0;
    return {name:(m.display_name||'Co-owner')+(m.user_id&&m.user_id===myUid()?' (You)':''),pct:fmtPct(pct),amount:fmt(Math.round(price*pct/100)),status:st};
  });
  var status;
  if(d.status==='settled')status='Settled';
  else if(awaiting)status='Waiting for your sign-off';
  else if(myA&&myA.decision==='approved')status='You approved · waiting on others';
  else status=statusLabel(d.status);
  var sections=[
    {heading:pr&&pr.action_type==='seller_counter'?'Counter-Offer':'Offer Price',rows:[
      {label:pr&&pr.action_type==='seller_counter'?'Counter Price':'Offer Price',value:fmt(price),hint:pr&&pr.proposed_by_name?'Proposed by '+pr.proposed_by_name:''},
      {label:'Asking Price',value:fmt(d.asking_price)}
    ]}
  ];
  if(side==='buyer'){
    sections.push({heading:'Deposit & Upfront Costs',rows:[
      {label:'Deposit',value:fmt(deposit),hint:fmtPct(Math.round(depRatio*1000)/10)+' of offer price'},
      {label:'Upfront Costs',value:fmt(upfront),hint:'Duty, LMI, legals, insurance'},
      {label:'Deposit & Upfront Costs',value:fmt(deposit+upfront),total:true}
    ]});
    sections.push({heading:'Loan & Weekly Repayment',rows:[
      {label:'Loan Amount',value:fmt(loan)},
      {label:'Weekly Repayment',value:fmt(repay)+'/wk'}
    ]});
  }
  sections.push({heading:'Ownership Breakdown',rows:owners.map(function(o){
    return {label:o.name,hint:o.pct+' ownership'+(o.status?' · '+o.status:''),value:o.amount};
  })});
  return {
    kind:'co',
    heading:'Co-ownership Sign-Off',
    status:status,
    canAct:awaiting&&!S.busy[d.id],
    approveLabel:'Approve',
    sections:sections,
    act:function(decision){if(pr)respondRound(d,pr,decision==='approve'?'approved':'declined');}
  };
};

/* ---------- Invite Co-owner on a property you already own (Your Residence / owned homes) ----------
   Connections only, up to 3 co-owners total. Reuses yp_create_co_ownership_deal with the property's current value as
   asking and offer price (so it settles once every co-owner signs off), the loan still owing, and deposit 0 / upfront 0.
   Deposit 0 + upfront 0 on a simulation-seller deal marks it as an existing-home co-owner invite, so settling does not
   charge anyone a new purchase deposit. */
function samePropertyId(a,b){
  a=String(a||'');b=String(b||'');
  if(!a||!b)return false;
  if(a===b)return true;
  var ca=publicCode(a),cb=publicCode(b);
  if(ca&&cb&&ca===cb)return true;
  try{var ra=typeof ypBuyFor==='function'?ypBuyFor(a):null;var rb=typeof ypBuyFor==='function'?ypBuyFor(b):null;if(ra&&rb&&String(ra.id)===String(rb.id))return true;}catch(e){}
  return false;
}
function isExistingHomeCoDeal(d){
  return !!d&&d.seller_type!=='player'&&Math.round(+d.deposit_total||0)===0&&Math.round(+d.upfront_costs_total||0)===0;
}
function ownedRecFor(id){
  try{var b=id&&typeof ypBuyFor==='function'?ypBuyFor(id):null;return b&&b.status==='owned'?b:null;}catch(e){return null;}
}
function iOwnProperty(id){return !!ownedRecFor(id);}
function bedsOfProperty(id){
  id=String(id||'');if(!id)return 0;
  var bid=id,item=null;
  try{var r=typeof ypRentByAny==='function'?ypRentByAny(id):null;if(r){item=r;bid=String(r.footprintId||r.id||id);}}catch(e){}
  if(!item){try{item=(typeof ypBuyFor==='function'?ypBuyFor(bid):null)||{};}catch(e){item={};}}
  try{if(typeof ypBedsOf==='function')return ypBedsOf(bid,item)|0;}catch(e){}
  try{if(typeof ypHomeBeds==='function')return ypHomeBeds(bid,item)|0;}catch(e){}
  return 0;
}
function placeOfProperty(id){try{return typeof ypPropPlace==='function'?(ypPropPlace(id)||''):'';}catch(e){return '';}}
/* Current owners already on this property (you count as 1), from open or settled co-ownership deals. */
function coOwnerCountFor(id){
  var n=1;
  (S.deals||[]).forEach(function(d){
    if(!d||d.status==='declined'||d.status==='cancelled')return;
    if(!samePropertyId(d.property_id,id))return;
    var buyers=(d.members||[]).filter(function(m){return m&&(!m.side||m.side==='buyer');}).length;
    if(buyers>n)n=buyers;
  });
  return n;
}
function ownedHomeMoney(rec){
  var value=Math.round(+(rec&&(rec.estimate||rec.price||rec.agreed))||0);
  try{if(typeof ypGuideSale==='function'){var g=Math.round(+ypGuideSale(rec.id,rec)||0);if(g>0)value=g;}}catch(e){}
  if(!(value>0))value=Math.round(+(rec&&(rec.price||rec.agreed))||0);
  var loan=Math.max(0,Math.round(+(rec&&rec.loan)||0));
  var repay=0;
  try{if(typeof ypWeeklyRepay==='function')repay=Math.max(0,Math.round(+ypWeeklyRepay(rec)||0));}catch(e){}
  if(!repay&&loan>0)repay=calcRepayWk(loan,(typeof CFG!=='undefined'&&CFG&&CFG.rateIP)?CFG.rateIP:0.0672);
  return {value:value,loan:loan,repay:repay,equity:Math.max(0,value-loan)};
}

function openOwnedCoOwnerSheet(prop){
  addCss();
  var old=document.getElementById('yp-co-sheet');if(old)old.remove();
  var propId=String(prop&&prop.id||'');
  var rec=ownedRecFor(propId)||{};
  var propTitle=propIdLabel(propId,prop&&prop.title);
  var propSuburb=String((prop&&prop.suburb)||placeOfProperty(propId)||'');
  var beds=(prop&&prop.beds!=null)?(+prop.beds||0):bedsOfProperty(propId);
  try{if(typeof ypHousePicRoomBeds==='function'){var picBeds=ypHousePicRoomBeds(String(rec.id||propId),prop);if(picBeds>0)beds=picBeds;}}catch(e){}
  var hm=ownedHomeMoney(rec.id?rec:{id:propId});
  if(prop&&+prop.value>0)hm.value=Math.round(+prop.value);
  if(prop&&prop.loan!=null)hm.loan=Math.max(0,Math.round(+prop.loan));
  hm.equity=Math.max(0,hm.value-hm.loan);
  var already=Math.max(1,coOwnerCountFor(propId));
  var maxPick=Math.max(0,Math.min(2,3-already));
  var rate=(typeof CFG!=='undefined'&&CFG&&CFG.rateIP)?CFG.rateIP:0.0672;

  var st={coOwners:[],pcts:[100],msg:'',msgBad:false,submitting:false,sent:false};
  function resetEqualPcts(){st.pcts=equalPcts(1+st.coOwners.length);}

  var wrap=document.createElement('div');
  wrap.id='yp-co-sheet';
  wrap.dataset.ypExistingHome='1';
  wrap.setAttribute('role','dialog');
  wrap.setAttribute('aria-modal','true');
  wrap.setAttribute('aria-label','Invite Co-owner');
  var dlg=mk('div','yp-co-dialog');
  wrap.appendChild(dlg);
  var kbOff=function(){};
  function close(){kbOff();wrap.remove();}
  wrap.addEventListener('click',function(e){if(e.target===wrap&&!st.submitting)close();});

  function draw(){
    dlg.innerHTML='';
    var money=myLiveMoney();
    var totalCount=already+st.coOwners.length;
    if(st.pcts.length!==1+st.coOwners.length)resetEqualPcts();
    var pctSum=st.pcts.reduce(function(a,b){return a+(+b||0);},0);
    var pctValid=Math.abs(pctSum-100)<=0.02&&st.pcts.every(function(x){return (+x||0)>0&&(+x||0)<=100;});

    var head=mk('div','yp-co-head');
    head.appendChild(mk('h2','yp-co-title','Invite Co-owner'));
    var x=mk('button','yp-co-close','&times;');x.type='button';x.setAttribute('aria-label','Close');
    x.addEventListener('click',close);head.appendChild(x);
    dlg.appendChild(head);

    dlg.appendChild(mk('h3','yp-co-sub','Your Property'));
    var pbox=mk('div','yp-co-box');
    pbox.appendChild(mk('p','yp-co-text','<b>'+esc(propTitle)+'</b>'+(propSuburb?' &middot; '+esc(propSuburb):'')));
    pbox.appendChild(kvRow('Current Value',fmt(hm.value)));
    pbox.appendChild(kvRow('Loan Still Owing',fmt(hm.loan)));
    pbox.appendChild(kvRow('Your Equity',fmt(hm.equity)));
    pbox.appendChild(mk('p','yp-co-note','Invite a Connection to own a share of this property and its loan with you. Up to 3 co-owners total, Connections only.'));
    dlg.appendChild(pbox);

    if(beds===1){
      var nbox=mk('div','yp-co-box yp-co-share-room');
      nbox.style.marginTop='10px';
      nbox.appendChild(mk('p','yp-co-note','This is a 1-bedroom home, so you\'ll be sharing a room.'));
      dlg.appendChild(nbox);
    }

    dlg.appendChild(mk('h3','yp-co-sub','Co-owners &amp; Ownership Split'));
    var cbox=mk('div','yp-co-box');
    var topPick=mk('div','yp-co-row');
    topPick.appendChild(mk('p','yp-co-note','<b>'+totalCount+' of 3 co-owners</b> &middot; Connections only'));
    if(st.coOwners.length)topPick.appendChild(btn('yp-co-btn-soft yp-co-btn-small','Equal Split',function(){resetEqualPcts();draw();}));
    cbox.appendChild(topPick);

    var allPeople=[{user_id:myUid()||'me',display_name:'You',isMe:true}].concat(st.coOwners);
    allPeople.forEach(function(person,idx){
      var row=mk('div','yp-co-row');row.style.marginTop='8px';
      var left=mk('div','');left.style.flex='1';left.style.minWidth='0';
      left.appendChild(mk('p','yp-co-text','<b>'+esc(person.display_name)+'</b>'+(person.isMe?' (Owner)':'')));
      row.appendChild(left);
      var pctInp=document.createElement('input');
      ypPctField(pctInp);
      pctInp.className='yp-co-pct-input';
      pctInp.value=String(st.pcts[idx]);
      pctInp.setAttribute('aria-label',person.display_name+' share %');
      pctInp.addEventListener('change',function(){
        st.pcts[idx]=Math.max(0.01,Math.min(100,Math.round((+pctInp.value||0)*100)/100));
        st.msg='';draw();
      });
      var pctSpan=mk('span','yp-co-note','%');pctSpan.style.margin='0';
      row.append(pctInp,pctSpan);
      if(!person.isMe){
        var rm=btn('yp-co-btn-soft yp-co-btn-small','Remove',function(){st.coOwners.splice(idx-1,1);resetEqualPcts();st.msg='';draw();});
        rm.style.padding='0 10px';rm.style.minHeight='32px';rm.style.fontSize='12px';
        row.appendChild(rm);
      }
      cbox.appendChild(row);
      var pct=+st.pcts[idx]||0;
      cbox.appendChild(mk('p','yp-co-note','Share Of Value: <b>'+fmt(Math.round(hm.value*pct/100))+'</b> &middot; Loan Share: <b>'+fmt(Math.round(hm.loan*pct/100))+'</b> &middot; Repay: <b>'+fmt(Math.round(hm.repay*pct/100))+'/wk</b>'));
    });
    if(!pctValid)cbox.appendChild(mk('div','yp-co-check yp-co-check-bad','Shares currently add up to '+fmtPct(pctSum)+'. They must total 100%.'));

    if(maxPick<1){
      cbox.appendChild(mk('p','yp-co-note','This property already has 3 co-owners, which is the most allowed.'));
    }else{
      var pickActions=mk('div','yp-co-actions');
      pickActions.appendChild(btn('yp-co-btn-soft',(st.coOwners.length?'Change':'Choose')+' Co-owners (up to '+maxPick+')',function(){
        if(typeof window.ypOpenConnectionPicker!=='function'){st.msg='Connections picker is not ready yet.';st.msgBad=true;draw();return;}
        window.ypOpenConnectionPicker({
          title:'Choose Co-owners (up to '+maxPick+')',
          maxPick:maxPick,
          onSelect:function(picked){
            if(!Array.isArray(picked))return;
            st.coOwners=picked.slice(0,maxPick).map(function(c){
              return {user_id:c.user_id||c.id,display_name:c.display_name||c.name||'Connection',borrowing_power:c.borrowing_power!=null?+c.borrowing_power:null,cash:c.cash!=null?+c.cash:null};
            });
            resetEqualPcts();st.msg='';draw();
          }
        });
      },'yp-co-pick-btn',st.submitting));
      cbox.appendChild(pickActions);
    }
    if(!st.coOwners.length&&maxPick>=1)cbox.appendChild(mk('p','yp-co-note','Pick 1 or '+maxPick+' players from your Connections. Each co-owner gets the invite in Sim Connections to sign off.'));
    dlg.appendChild(cbox);

    if(st.msg)dlg.appendChild(mk('p','yp-co-msg '+(st.msgBad?'yp-co-msg-bad':'yp-co-msg-ok'),esc(st.msg)));

    var foot=mk('div','yp-co-actions');
    foot.appendChild(btn('yp-co-btn-soft yp-co-btn-small','Cancel',close,'yp-co-owned-cancel',st.submitting));
    var canSend=!st.submitting&&!st.sent&&st.coOwners.length>=1&&pctValid&&maxPick>=1&&hm.value>0;
    foot.appendChild(btn('yp-co-btn-primary',st.submitting?'Sending...':'Send Co-owner Invite',function(){
      if(!signedIn()){st.msg='Session not ready. Try again.';st.msgBad=true;draw();return;}
      if(!iOwnProperty(propId)&&!PREVIEW){st.msg='You can only invite a co-owner to a property you own.';st.msgBad=true;draw();return;}
      st.submitting=true;st.msg='';st.msgBad=false;draw();
      var buyers=[{user_id:myUid(),share_pct:+st.pcts[0],borrowing_power:money.borrowingPower,cash:money.cash,income_wk:money.incomeWk,expense_wk:money.expenseWk}]
        .concat(st.coOwners.map(function(c,i){return {user_id:c.user_id,share_pct:+st.pcts[i+1],borrowing_power:c.borrowing_power,cash:c.cash};}));
      rpc('yp_create_co_ownership_deal',{
        p_property_id:propId,
        p_property_title:propTitle,
        p_property_suburb:propSuburb,
        p_asking_price:hm.value,
        p_offer_price:hm.value,
        p_deposit_total:0,
        p_upfront_costs_total:0,
        p_loan_total:hm.loan,
        p_interest_rate:rate,
        p_weekly_repayment_total:hm.repay,
        p_buyers:buyers,
        p_seller_type:'simulation',
        p_seller_deal_id:null,
        p_seller_user_ids:null
      }).then(function(res){
        st.submitting=false;
        if(res&&res.ok===false){st.msg=res.why||'Could not send the co-owner invite.';st.msgBad=true;draw();return;}
        st.sent=true;
        st.msg='Co-owner invite sent for '+propTitle+'. Waiting for '+st.coOwners.map(function(c){return c.display_name;}).join(' and ')+' to sign off.';
        draw();
        load(true);
        setTimeout(function(){if(document.getElementById('yp-co-sheet')===wrap)close();},1800);
      },function(err){st.submitting=false;st.msg=niceErr(err);st.msgBad=true;draw();});
    },'yp-co-owned-submit-btn',!canSend));
    dlg.appendChild(foot);
  }
  draw();
  document.body.appendChild(wrap);
  kbOff=ypSheetFitKeyboard(wrap,dlg);
}
window.ypOpenOwnedCoOwnerSheet=openOwnedCoOwnerSheet;

/* Button on owned property sheets, placed like Invite Boarder (after the owned actions). */
function saleSheetPropertyId(sale){
  var id=sale.dataset.ypId||sale.dataset.id||'';
  if(!id){try{var c=sale.querySelector('[data-yp-code]');id=c?String(c.dataset.ypCode||''):'';}catch(e){}}
  if(!id){try{var r=sale.firstElementChild&&sale.firstElementChild.querySelector('[data-yp-prop]');id=r?String(r.dataset.ypProp||''):'';}catch(e){}}
  return id;
}
function mountOwnedCoOwnerButton(){
  var sale=document.getElementById('yp-sale-detail');
  if(!sale)return;
  var existing=sale.querySelector('#yp-owned-co-owner-invite');
  if(!signedIn()){if(existing)existing.remove();return;}
  var card=sale.firstElementChild;
  if(!card)return;
  var ownedBox=card.querySelector('.yp-own-actions')||card.querySelector('#yp-list-sale,#yp-offer-room-btn');
  var id=saleSheetPropertyId(sale);
  var rec=ownedRecFor(id);
  var ok=!!ownedBox&&!!rec&&coOwnerCountFor(id)<3;
  if(!ok){if(existing)existing.remove();return;}
  if(existing)return;
  addCss();
  var bt=document.createElement('button');
  bt.type='button';bt.className='hwx yp-co-owned-btn';bt.id='yp-owned-co-owner-invite';bt.textContent='Invite Co-owner';
  bt.style.marginTop='8px';
  var pid=(rec&&rec.id)||id;
  bt.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();openOwnedCoOwnerSheet({id:pid});});
  var board=card.querySelector('#yp-owned-board-invite');
  var ownBox=card.querySelector('.yp-step-foot .yp-own-actions')||card.querySelector('.yp-own-actions');
  var back=card.querySelector('#yp-sale-back');
  if(board&&board.parentNode)board.parentNode.insertBefore(bt,board.nextSibling);
  else if(ownBox&&ownBox.parentNode)ownBox.parentNode.insertBefore(bt,ownBox.nextSibling);
  else if(back&&back.parentNode)back.parentNode.insertBefore(bt,back);
  else card.appendChild(bt);
}

})();
