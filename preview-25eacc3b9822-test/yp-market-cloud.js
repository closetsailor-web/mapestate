/* Shared market. When signed in, ownership and listings sit in one shared market: real players' sale, rent and room share adverts show on Home and in Listings,
   and only real players apply or make offers. Signed out or offline, the player's own listings simply wait. Only parcel ids, prices and pass or fail
   results are sent, never income, bills or the save. */
(function(){
'use strict';
var KEY='yp.marketCloud.v1';
var CAPS={rent:20000,room:2000,sale:50000000};
var SYNC_MS=45000;

function fresh(){return {v:1,heldOther:{},conflicts:[],migrated:{},gates:{},cloudApps:{},heldAt:0};}
function st(){try{var o=JSON.parse(localStorage.getItem(KEY)||'null');if(o&&o.v===1)return Object.assign(fresh(),o);}catch(e){}return fresh();}
function save(o){try{localStorage.setItem(KEY,JSON.stringify(o));}catch(e){}}
function cloud(){return window.ypCloud||null;}
function sb(){var C=cloud();return C&&C.sb&&C.user?C.sb:null;}
function me(){var C=cloud();return C&&C.user?C.user.id:null;}
function online(){return typeof navigator==='undefined'||navigator.onLine!==false;}
function live(){return !!(sb()&&online());}
function money(n){return typeof ypMoneySafe==='function'?ypMoneySafe(n):('$'+Math.round(+n||0).toLocaleString());}
function toast(msg){try{if(typeof ypMarketNotify==='function')ypMarketNotify(msg);else if(typeof notify==='function')notify('info',msg);}catch(e){}}
function hash(str){var h=2166136261;str=String(str||'');for(var i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function unit(str){return (hash(str)%100000)/100000;}

/* ---------- server calls ---------- */
// A server "no" comes back as {ok:false,why}. A network failure falls back to the phone ({ok:true,local:true,retry:true}) so play is never blocked.
function rpc(fn,args){var c=sb();if(!c||!online())return Promise.resolve({ok:true,local:true});
  return c.rpc('market_'+fn,args||{}).then(function(r){if(r.error)return {ok:true,local:true,retry:true};return r.data||{ok:true,local:true,retry:true};},function(){return {ok:true,local:true,retry:true};});}
function rows(q){return q.then(function(r){return r.error?null:(r.data||[]);},function(){return null;});}

/* ---------- caps and idle text ---------- */
function capOk(kind,amount){var cap=CAPS[kind];if(cap&&+amount>cap){toast('The most you can ask is '+money(cap)+(kind==='sale'?'.':' a week.'));return false;}return true;}
function heldByOther(id){return !!st().heldOther[String(id)];}
// What a player's own listing says while nobody has applied or offered. Signed out or offline, no players can reach it.
function idleText(def){return live()?def:'Waiting For Players';}

/* ---------- ownership ---------- */
function ownedIds(){try{var b=typeof ypReadBuys==='function'?ypReadBuys().buys||{}:{};return Object.keys(b).filter(function(k){var r=b[k];return r&&r.status==='owned';}).map(function(k){return {id:String(b[k].id||k),price:Math.round(+b[k].price||0)};});}catch(e){return [];}}
function claim(id,price,via){return rpc('claim_parcel',{p_parcel:String(id),p_price:Math.max(0,Math.round(+price||0))||null,p_via:via||'claim'}).then(function(r){
  var o=st();if(r.ok&&!r.local){o.migrated[id]=1;delete o.heldOther[id];}else if(r.ok===false&&r.mine){o.migrated[id]=1;r={ok:true,already:true};}
  else if(r.ok===false&&/Another Player/.test(r.why||'')){o.migrated[id]='conflict';o.heldOther[id]=r.owner_name||'Another Player';
    if(!o.conflicts.some(function(c){return c.id===id;}))o.conflicts.push({id:id,owner:r.owner_name||'Another Player',at:Date.now()});}
  save(o);return r;});}
function release(id){return rpc('release_parcel',{p_parcel:String(id)}).then(function(r){var o=st();delete o.migrated[id];save(o);return r;});}
// First come, first served: claim every home this phone owns. Homes another player already holds are listed in conflicts().
function migrate(){if(!live())return Promise.resolve(0);var o=st();var todo=ownedIds().filter(function(x){return !o.migrated[x.id];});
  return todo.reduce(function(p,x){return p.then(function(){return claim(x.id,x.price,'migrate');});},Promise.resolve()).then(function(){return todo.length;});}
function refreshHeld(){var c=sb(),uid=me();if(!c||!uid)return Promise.resolve(null);
  return rows(c.from('parcel_holdings').select('parcel_id,owner_name').neq('owner_id',uid).limit(10000)).then(function(d){if(!d)return null;var o=st(),m={};
    d.forEach(function(r){m[r.parcel_id]=r.owner_name||'Another Player';});o.heldOther=m;o.heldAt=Date.now();save(o);return m;});}

/* ---------- rent-out and room share listings ---------- */
// What the phone currently has listed: whole-home rent (s.rents status 'listed') and room share adverts (s.board status 'advertised').
function localWanted(){var s=typeof ypEnsureMarket==='function'?ypEnsureMarket():null,want={};if(!s)return want;
  Object.values(s.rents||{}).forEach(function(L){if(L&&L.status==='listed'&&+L.rent>0)want['rent|'+L.id]={id:String(L.id),kind:'rent',price:Math.round(+L.rent),bond:Math.round(+L.bond||0),slot:0};});
  Object.values(s.board||{}).forEach(function(L){if(L&&L.status==='advertised'&&+L.boardWk>0)want['room|'+L.id]={id:String(L.id),kind:'room',price:Math.round(+L.boardWk),bond:0,slot:1};});
  return want;}
function reconcile(){var c=sb(),uid=me();if(!c||!uid||!online())return Promise.resolve(null);
  return rows(c.from('market_listings').select('id,parcel_id,kind,slot,price,status').eq('owner_id',uid).in('kind',['rent','room']).in('status',['pending_owners','open','under_offer'])).then(function(mine){
    if(!mine)return null;var want=localWanted(),have={},jobs=[];
    mine.forEach(function(l){var k=l.kind+'|'+l.parcel_id,w=want[k];if(!w||w.price!==l.price)jobs.push(function(){return rpc('cancel_listing',{p_listing:l.id});});else have[k]=1;});
    Object.keys(want).forEach(function(k){if(have[k])return;var w=want[k];jobs.push(function(){return claim(w.id,0,'migrate').then(function(r){if(r.ok===false||r.local)return r;
      return rpc('list',{p_parcel:w.id,p_kind:w.kind,p_price:w.price,p_bond:w.bond,p_slot:w.slot,p_min_weeks:0});});});});
    return jobs.reduce(function(p,j){return p.then(j);},Promise.resolve()).then(function(){return jobs.length;});});}

/* ---------- real applicants on my listings ---------- */
function realName(s,uid,name){s.realPlayers=s.realPlayers||[];var id='u:'+uid;if(!s.realPlayers.some(function(p){return p.id===id;}))s.realPlayers.push({id:id,name:name||'A player',real:1});return id;}
function pullApplications(){var c=sb(),uid=me();if(!c||!uid||!online()||typeof ypEnsureMarket!=='function')return Promise.resolve(0);
  return rows(c.from('market_applications').select('id,listing_id,applicant_id,applicant_name,check_passed,months,status,market_listings(parcel_id,kind,price)').eq('owner_id',uid).eq('status','pending')).then(function(d){
    if(!d||!d.length)return 0;var s=ypEnsureMarket(),o=st(),added=0,week=typeof ypWeekNow==='function'?ypWeekNow():0;
    d.forEach(function(a){if(o.cloudApps[a.id])return;var l=a.market_listings||{};var from=realName(s,a.applicant_id,a.applicant_name);
      if(l.kind==='rent'){var L=s.rents&&s.rents[l.parcel_id];if(!L||L.status!=='listed')return;L.apps=L.apps||[];
        L.apps.push({id:'c'+a.id,cloudApp:a.id,from:from,week:week,months:a.months||12,status:'pending',checked:1,checkOk:a.check_passed?1:0,readyNotif:0,popupShown:0});
        if(a.check_passed&&typeof ypNotifyRentApplicationReady==='function')try{ypNotifyRentApplicationReady(L,L.apps[L.apps.length-1]);}catch(e){}}
      else if(l.kind==='room'){var B=s.board&&s.board[l.parcel_id];if(!B||B.status!=='advertised')return;B.requests=B.requests||[];
        B.requests.push({id:'c'+a.id,cloudApp:a.id,from:from,week:week,status:'pending',amount:Math.round(+l.price||0)});
        if(typeof ypMarketNotify==='function')ypMarketNotify((a.applicant_name||'A player')+' has asked to share a room at '+(typeof ypCodeLabel==='function'?ypCodeLabel(l.parcel_id):'your home')+'. Tap to review.',l.parcel_id,'board','c'+a.id);}
      else return;o.cloudApps[a.id]='pending';added++;});
    if(added){ypWriteMarket(s);save(o);if(typeof ypSyncFeed==='function')try{ypSyncFeed();}catch(e){}}return added;});}
// When I accept or decline a real applicant on the phone, tell the server. If the server says someone already has it, the phone is told.
function pushDecisions(){if(!live()||typeof ypEnsureMarket!=='function')return Promise.resolve(0);var s=ypEnsureMarket(),o=st(),jobs=[];
  function look(list){(list||[]).forEach(function(a){if(!a||!a.cloudApp||o.cloudApps[a.cloudApp]!=='pending')return;var yes=a.status==='approved'||a.status==='accepted';var no=a.status==='declined'||a.status==='rejected';
    if(!yes&&!no)return;jobs.push(function(){return rpc('decide_application',{p_app:a.cloudApp,p_accept:yes}).then(function(r){if(r.local)return;o.cloudApps[a.cloudApp]=yes?(r.ok?'accepted':'refused'):'declined';
      if(yes&&r.ok===false)toast(r.why||'That application is no longer open.');});});});}
  Object.values(s.rents||{}).forEach(function(L){look(L&&L.apps);});Object.values(s.board||{}).forEach(function(L){look(L&&L.requests);});
  return jobs.reduce(function(p,j){return p.then(j);},Promise.resolve()).then(function(){save(o);return jobs.length;});}

/* ---------- living arrangement ---------- */
// The server's view of where I live. The phone's own (pretend) homes aren't on the server, so "Homeless" from the server only counts
// once the server had me housed and that place has gone (for example a room share ending when the home sold).
function pullLiving(){var c=sb();if(!c||!online())return Promise.resolve(null);
  return c.rpc('market_my_living').then(function(r){if(r.error||typeof r.data!=='string')return null;var o=st();var was=o.living||'';
    o.living=r.data;if(r.data!=='homeless')o.housed=1;else if(was&&was!=='homeless')o.lost=1;if(r.data!=='homeless')o.lost=0;save(o);return r.data;},function(){return null;});}
function serverHomeless(){if(!live())return false;var o=st();return o.living==='homeless'&&!!o.lost;}

/* ---------- other players' adverts (Home and Listings) ---------- */
var ADS=[],MY_APPS={},ADS_KEY='';
var KIND_TITLE={sale:'For Sale',rent:'For Rent',room:'Room Share'};
function refreshAdverts(){var c=sb(),uid=me();if(!c||!uid||!online()){if(ADS.length){ADS=[];adsChanged();}return Promise.resolve(null);}
  return Promise.all([rows(c.from('market_listings').select('id,parcel_id,kind,slot,price,bond,owner_id,owner_name,created_at').eq('status','open').order('created_at',{ascending:false}).limit(60)),
    rows(c.from('market_applications').select('listing_id').eq('applicant_id',uid).eq('status','pending')),
    rows(c.from('market_offers').select('listing_id').eq('buyer_id',uid).in('status',['pending','accepted']))]).then(function(r){if(!r[0])return null;
    ADS=r[0];MY_APPS={};(r[1]||[]).concat(r[2]||[]).forEach(function(a){MY_APPS[a.listing_id]=1;});adsChanged();return ADS;});}
function adsChanged(){var key=JSON.stringify([ADS.map(function(a){return a.id+':'+a.price;}),Object.keys(MY_APPS)]);if(key===ADS_KEY)return;ADS_KEY=key;
  var feed=document.getElementById('yp-feed');if(feed)delete feed.dataset.key;if(typeof ypSyncFeed==='function')try{ypSyncFeed();}catch(e){}
  if(document.getElementById('yp-listings')&&typeof ypRenderListingsScreen==='function')try{ypRenderListingsScreen();}catch(e){}}
function priceText(l){return money(l.price)+(l.kind==='sale'?'':' a week');}
// Each advert is the same picture card as the top of the Simulation tab and the Listings results.
function advertCard(l){var id=String(l.parcel_id);var mine=!!l.owner_id&&l.owner_id===me();var beds=typeof ypHomeBeds==='function'?ypHomeBeds(id,{}):0;
  var item={tone:'deal',kind:l.kind==='sale'?'sale':'rental',tag:(l.kind==='room'?'Room Share Available':KIND_TITLE[l.kind])||'Player Advert',id:id,
    suburb:typeof ypPropPlace==='function'?ypPropPlace(id):'',bedsText:typeof ypHomeBedsText==='function'?ypHomeBedsText(beds):'',
    priceText:priceText(l),useText:mine?'Your Advert':'From '+(l.owner_name||'A player'),weekText:!mine&&MY_APPS[l.id]?(l.kind==='sale'?'Offer Sent':'Applied'):'',
    open:function(){if(mine){if(typeof ypOpenProperty==='function')ypOpenProperty(id,{});}else openAdvert(l);}};
  var card=ypActivityCard(item);card.id='yp-advert-'+l.id;card.classList.add('yp-player-advert');var tg=card.querySelector('.yp-activity-tag');if(tg)tg.classList.add('yp-ad-'+l.kind);return card;}
function advertCards(list){var frag=document.createDocumentFragment();['sale','rent','room'].forEach(function(k){list.filter(function(l){return l.kind===k;}).forEach(function(l){frag.appendChild(advertCard(l));});});return frag;}
function advertsCard(){if(live()&&ADS.length&&typeof ypActivityCard==='function')return advertCards(ADS);
  var card=typeof ypFeedCardShell==='function'?ypFeedCardShell('yp-home-adverts','Player Adverts'):document.createElement('section');
  var p=document.createElement('p');p.className='yp-feed-note';p.id='yp-home-adverts-note';p.textContent=!live()?'Sign in to see homes other players are advertising.':'No player adverts yet.';card.appendChild(p);
  if(!live()&&typeof ypFeedLink==='function'&&typeof ypCloudOpen==='function')card.appendChild(ypFeedLink('Sign In','yp-home-adverts-signin',function(){if(typeof ypOpenRelogin==='function')ypOpenRelogin();else ypCloudOpen();}));return card;}
// Listings: the same advert cards for the open tab, under the tabs. They replace the empty note.
function listingsAdverts(){var panel=document.getElementById('yp-listings');if(!panel||!live()||typeof ypListingsState!=='function'||typeof ypActivityCard!=='function')return;var kind=ypListingsState().tab;
  var list=ADS.filter(function(l){return l.kind===kind;});if(!list.length)return;var empty=document.getElementById('yp-listings-empty');if(empty)empty.remove();
  var frag=advertCards(list);var seg=panel.querySelector('.yp-listings-seg');var after=seg&&seg.closest('section');if(after&&after.nextSibling)panel.insertBefore(frag,after.nextSibling);else panel.appendChild(frag);}
// Room Share adverts: how many rooms are free and who lives in the house now, in the same orange heading and grey box style as the feed.
function advertLiving(card,l){var id=String(l.parcel_id);var beds=typeof ypHomeBeds==='function'?(+ypHomeBeds(id,{})||0):0;
  var box=document.createElement('div');box.id='yp-advert-living';card.appendChild(box);
  var section=function(title,rows){var h=document.createElement('h3');h.className='yp-own-head-label';h.textContent=title;
    var list=document.createElement('div');list.className='yp-own-list';var art=document.createElement('article');art.className='yp-own-card';art.style.cursor='default';
    var dl=document.createElement('dl');dl.className='yp-own-figs';rows.forEach(function(r){var f=document.createElement('div');f.className='yp-own-fig';var dt=document.createElement('dt');dt.textContent=r[0];var dd=document.createElement('dd');dd.textContent=r[1];f.append(dt,dd);dl.appendChild(f);});
    art.appendChild(dl);list.appendChild(art);box.append(h,list);};
  rpc('advert_living',{p_parcel:id}).then(function(d){var people=d&&Array.isArray(d.people)?d.people:null;if(!people)return;
    if(beds>0)section('Rooms',[['Bedrooms',String(beds)],['Rooms Taken',String(Math.min(beds,people.length))],['Rooms Available',String(Math.max(0,beds-people.length))]]);
    section('Current Living Arrangements',people.length?people.map(function(p){return [p.role||'Living Here',p.name||'A player'];}):[['No one lives here yet','']]);});}
function openAdvert(l){if(typeof ypMarketPanel!=='function')return;var ui=ypMarketPanel('yp-player-advert',KIND_TITLE[l.kind],'Player Advert');
  if(typeof ypPropertyLink==='function'){var pl=document.createElement('p');pl.className='yp-status';pl.appendChild(ypPropertyLink(l.parcel_id));ui.card.appendChild(pl);}
  ypMarketFlow(ui.card,[{label:l.kind==='sale'?'Price':'Weekly Rent',value:priceText(l)},l.bond?{label:'Bond',value:money(l.bond)}:null]);
  if(l.kind==='room')advertLiving(ui.card,l);
  var status=ypMarketText(ui.card,'','yp-status');status.id='yp-player-advert-status';
  var done=function(r,okText){status.textContent=r.ok?okText:(r.why||'That did not go through.');if(r.ok){MY_APPS[l.id]=1;ADS_KEY='';adsChanged();}};
  if(MY_APPS[l.id]){status.textContent=l.kind==='sale'?'Your offer has been sent.':'Your application has been sent.';}
  else if(l.kind==='sale'){var input=document.createElement('input');input.type='text';input.inputMode='numeric';input.id='yp-player-offer-amount';input.setAttribute('aria-label','Your offer in dollars');input.value=String(l.price);ui.card.appendChild(input);
    var amount=typeof ypBindDollarInput==='function'?ypBindDollarInput(input):function(){return Math.round(+input.value.replace(/[^0-9]/g,'')||0);};
    ypMarketBtn(ui.card,'hwb','Make Offer',function(){var a=amount();if(!(a>0))return;var F=typeof ypRealLifeFigures==='function'?ypRealLifeFigures():{power:0};
      if(!(a<=+F.power)){status.textContent='This offer is more than your borrowing power.';return;}
      rpc('make_offer',{p_listing:l.id,p_amount:a,p_finance_passed:true}).then(function(r){done(r,'Offer sent. The owner will reply.');});},'yp-player-offer-go');}
  else ypMarketBtn(ui.card,'hwb','Apply',function(){var c=typeof ypRentCheck==='function'?ypRentCheck(l.price):{ok:true};
      if(c&&c.ok===false){status.textContent=(c.why&&c.why.join?c.why.join(' '):c.why)||'You did not pass the rent check.';return;}
      rpc('apply',{p_listing:l.id,p_check_passed:true,p_months:12}).then(function(r){done(r,'Application sent. The owner will reply.');});},'yp-player-apply-go');
  ypMarketBtn(ui.card,'hwx','Back',function(){ui.panel.remove();});ypMarketMount(ui.panel,ui.card);}
(function hookListings(){if(typeof window.ypRenderListingsScreen!=='function'||window.ypRenderListingsScreen.__ypAds)return;var base=window.ypRenderListingsScreen;
  var wrapped=function(){var r=base.apply(this,arguments);try{listingsAdverts();}catch(e){}return r;};wrapped.__ypAds=1;window.ypRenderListingsScreen=wrapped;})();

/* ---------- loop ---------- */
// One sync at a time; a call made while one runs waits for it, then runs once more so new changes go up straight away.
var busy=null,again=null;
function runSync(){return migrate().then(refreshHeld).then(pushDecisions).then(reconcile).then(pullApplications).then(pullLiving).then(refreshAdverts).then(function(){return true;},function(){return false;});}
function sync(){if(!live())return Promise.resolve(false);if(busy){if(!again)again=busy.then(function(){again=null;return sync();});return again;}
  busy=runSync().then(function(r){busy=null;return r;});return busy;}
setInterval(sync,SYNC_MS);
setTimeout(sync,4000);
/* Run straight away when the saved sign-in comes back, so the feed never shows the signed-out note to a signed-in player. */
window.ypMcSyncNow=function(){var feed=document.getElementById('yp-feed');if(feed)delete feed.dataset.key;if(typeof ypSyncFeed==='function')try{ypSyncFeed();}catch(e){}return sync();};
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')sync();});
window.addEventListener('online',sync);

window.YPMarketCloud={live:live,sync:sync,claim:claim,release:release,migrate:migrate,refreshHeld:refreshHeld,reconcile:reconcile,
  conflicts:function(){return st().conflicts.slice();},adverts:refreshAdverts,openAdvert:openAdvert,living:pullLiving,
  // the new owner chose to live in a home they hold on the server: tenants get the notice window, the owner moves in when it ends
  occupy:function(id){return rpc('owner_occupy',{p_parcel:String(id)});},rpc:rpc,caps:CAPS,
  // invites, households and co-owners are on the server already; their screens come in phase 2
  findPlayer:function(name){return rpc('find_player',{p_name:name});},
  invite:function(kind,id,to,opts){opts=opts||{};return rpc('invite',{p_kind:kind,p_parcel:String(id),p_to:to,p_amount:opts.amount==null?null:opts.amount,p_slot:opts.slot==null?null:opts.slot,p_role:opts.role||null,p_pct:opts.pct==null?null:opts.pct});},
  answerInvite:function(inviteId,yes){return rpc('answer_invite',{p_invite:inviteId,p_accept:!!yes});},
  decideApproval:function(approvalId,yes){return rpc('decide_approval',{p_approval:approvalId,p_yes:!!yes});}};
window.ypMcIdleText=idleText;
window.ypPlayerAdvertsCard=advertsCard;
window.ypMcCapOk=capOk;
window.ypMcHeldByOther=heldByOther;
window.ypMcServerHomeless=serverHomeless;
})();
