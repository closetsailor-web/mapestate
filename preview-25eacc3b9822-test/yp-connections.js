/* Your Plot player Connections (Step 1). Home feed card: incoming requests, connected players, requests you sent,
   and Find Player. Plus window.ypOpenConnectionPicker for Share Rental / Invite Co-owner later.
   Everything lives on the test server (player_connections + yp_*_connection* RPCs) through the signed-in account in yp-cloud.js.
   yp-cloud.js is not changed: this file only reads window.ypCloud.sb / window.ypCloud.user. */
(function(){
'use strict';
if(window.ypConnectionsLoaded)return;window.ypConnectionsLoaded=1;

var S={rows:null,loaded:false,loading:null,error:'',query:'',results:null,searching:false,searched:false,msg:'',confirmRemove:null,busy:{},uid:null,lastLoad:0};
var PREVIEW=null; /* test-only preview state set by window.ypConnectionsPreview */

function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function cloud(){return window.ypCloud||null;}
function user(){var c=cloud();return c&&c.user?c.user:null;}
function signedIn(){return !!PREVIEW||!!user();}
function sbReady(){var c=cloud();if(c&&c.sb)return Promise.resolve(c.sb);return Promise.reject(new Error('Could not reach the server. Try again.'));}
function rpc(name,args){
  if(PREVIEW&&PREVIEW.rpc)return Promise.resolve(PREVIEW.rpc(name,args||{}));
  return sbReady().then(function(sb){return sb.rpc(name,args||{});}).then(function(r){
    if(r.error)throw new Error(niceErr(r.error));return r.data;});
}
function niceErr(e){var m=String(e&&e.message||e||'');if(/sign in|not reach/i.test(m))return 'Could not reach the server. Try again.';if(/fetch|network|load failed/i.test(m))return 'Could not reach the server. Check your connection and try again.';return 'That did not go through. Try again.';}

/* ---------- styles (same white card, orange sub-titles and grey rounded boxes as the feed) ---------- */
var CSS=''+
'#yp-connections{color:#14213d}'+
'#yp-connections .yp-conn-sub{margin:16px 0 8px;color:#ff8a33;font:800 16px/1.2 Inter,system-ui,sans-serif;text-align:left}'+
'#yp-connections .yp-conn-sub:first-child{margin-top:4px}'+
'#yp-connections .yp-conn-list{display:flex;flex-direction:column;gap:10px;margin:0 0 4px}'+
'#yp-connections .yp-conn-box,#yp-conn-picker .yp-conn-box{display:block;width:100%;box-sizing:border-box;margin:0;padding:12px 14px;border:1px solid rgba(20,33,61,.08);border-radius:16px;background:#f6f8fb;color:#14213d;text-align:left;box-shadow:0 6px 16px rgba(11,37,69,.05)}'+
'#yp-connections .yp-conn-text,#yp-conn-picker .yp-conn-text{margin:0;font:500 15px/1.4 Inter,system-ui,sans-serif;color:#14213d;overflow-wrap:anywhere}'+
'#yp-connections .yp-conn-text b,#yp-conn-picker .yp-conn-text b{font-weight:700}'+
'#yp-connections .yp-conn-note,#yp-conn-picker .yp-conn-note{margin:0;font:400 14px/1.45 Inter,system-ui,sans-serif;color:#3d4a63}'+
'#yp-connections .yp-conn-row,#yp-conn-picker .yp-conn-row{display:flex;align-items:center;gap:12px;min-height:44px}'+
'#yp-connections .yp-conn-row .yp-conn-text,#yp-conn-picker .yp-conn-row .yp-conn-text{flex:1;min-width:0}'+
'#yp-connections .yp-conn-actions,#yp-conn-picker .yp-conn-actions{display:flex;gap:10px;margin:12px 0 0}'+
'.yp-conn-btn{appearance:none;-webkit-appearance:none;flex:1;min-height:44px;margin:0;padding:0 16px;border:0;border-radius:999px;font:700 15px/1.2 Inter,system-ui,sans-serif;cursor:pointer;white-space:nowrap}'+
'.yp-conn-btn-primary{background:#b8410a;color:#fff;box-shadow:0 6px 14px rgba(196,71,11,.25)}'+
'.yp-conn-btn-soft{background:#e6ebf3;color:#14213d}'+
'.yp-conn-btn-small{flex:0 0 auto;min-height:38px;padding:0 16px;font-size:14px}'+
'.yp-conn-btn[disabled]{opacity:.55;cursor:default}'+
'.yp-conn-pill{flex:0 0 auto;padding:6px 12px;border-radius:999px;background:#e6ebf3;color:#3d4a63;font:700 13px/1.2 Inter,system-ui,sans-serif;white-space:nowrap}'+
'.yp-conn-pill-on{background:#e3f4e8;color:#1d6b36}'+
'#yp-connections .yp-conn-search,#yp-conn-picker .yp-conn-search{display:flex;gap:10px;align-items:center;margin:0 0 10px}'+
'.yp-conn-input{flex:1;min-width:0;box-sizing:border-box;min-height:46px;margin:0;padding:0 16px;border:1px solid #d5ddea;border-radius:999px;background:#fff;color:#14213d;font:500 16px/1.2 Inter,system-ui,sans-serif;outline:none}'+
'.yp-conn-input:focus{border-color:#b8410a;box-shadow:0 0 0 3px rgba(184,65,10,.15)}'+
'#yp-connections .yp-conn-msg,#yp-conn-picker .yp-conn-msg{margin:10px 2px 0;font:500 13.5px/1.4 Inter,system-ui,sans-serif;color:#3d4a63;min-height:0}'+
'#yp-connections .yp-conn-msg:empty,#yp-conn-picker .yp-conn-msg:empty{display:none}'+
'#yp-conn-picker{position:fixed;inset:0;z-index:12000;display:flex;align-items:flex-end;justify-content:center;background:rgba(11,37,69,.45)}'+
'#yp-conn-picker .yp-conn-sheet{width:100%;max-width:520px;max-height:88vh;overflow:auto;-webkit-overflow-scrolling:touch;box-sizing:border-box;padding:18px 16px calc(18px + env(safe-area-inset-bottom));background:#fff;border-radius:24px 24px 0 0;color:#14213d;font-family:Inter,system-ui,sans-serif;box-shadow:0 -10px 30px rgba(11,37,69,.2)}'+
'#yp-conn-picker h2{margin:0 0 6px;font:700 20px/1.2 Inter,system-ui,sans-serif;color:#14213d}'+
'#yp-conn-picker .yp-conn-sub{margin:16px 0 8px;color:#ff8a33;font:800 16px/1.2 Inter,system-ui,sans-serif}'+
'#yp-conn-picker .yp-conn-list{display:flex;flex-direction:column;gap:10px}'+
'#yp-conn-picker .yp-conn-pick{cursor:pointer}'+
'#yp-conn-picker .yp-conn-tick{flex:0 0 auto;width:26px;height:26px;border-radius:50%;border:2px solid #c3cede;box-sizing:border-box;display:flex;align-items:center;justify-content:center;color:#fff;font:700 15px/1 Inter,system-ui,sans-serif}'+
'#yp-conn-picker .yp-conn-pick.on .yp-conn-tick{background:#b8410a;border-color:#b8410a}'+
'#yp-conn-picker .yp-conn-pick.on{border-color:#b8410a}';
function addCss(){if(document.getElementById('yp-conn-css'))return;var s=document.createElement('style');s.id='yp-conn-css';s.textContent=CSS;document.head.appendChild(s);}

/* ---------- data ---------- */
function load(force){
  if(!signedIn()){S.rows=null;S.loaded=false;return Promise.resolve([]);}
  if(S.loading)return S.loading;
  if(S.loaded&&!force&&Date.now()-S.lastLoad<15000)return Promise.resolve(S.rows);
  S.loading=rpc('yp_list_my_connections').then(function(d){S.rows=Array.isArray(d)?d:[];S.loaded=true;S.error='';S.lastLoad=Date.now();return S.rows;},
    function(e){S.error=e.message||'Connections could not load.';S.rows=S.rows||[];S.loaded=true;return S.rows;})
    .then(function(r){S.loading=null;return r;});
  return S.loading;
}
function groups(rows){rows=rows||[];return {
  incoming:rows.filter(function(r){return r.status==='pending'&&r.direction==='incoming';}),
  connected:rows.filter(function(r){return r.status==='accepted';}),
  sent:rows.filter(function(r){return r.status==='pending'&&r.direction==='outgoing';})};}
function act(key,p,okMsg){
  if(S.busy[key])return Promise.resolve();S.busy[key]=1;renderAll();
  return p.then(function(d){if(d&&d.ok===false)S.msg=d.why||'That did not go through.';else if(okMsg)S.msg=typeof okMsg==='function'?okMsg(d):okMsg;},
    function(e){S.msg=e.message||'That did not go through. Try again.';})
   .then(function(){delete S.busy[key];S.confirmRemove=null;return load(true);})
   .then(function(){if(S.query&&S.searched)return search(S.query,true);})
   .then(function(){renderAll();notifyPickers();});
}
function search(q,quiet){
  q=String(q||'').trim();S.query=q;
  if(!q){S.results=null;S.searched=false;if(!quiet)renderAll();return Promise.resolve();}
  S.searching=true;if(!quiet)renderAll();
  return rpc('yp_search_players',{p_query:q}).then(function(d){S.results=Array.isArray(d)?d:[];S.searched=true;},
    function(e){S.results=[];S.searched=true;S.msg=e.message;}).then(function(){S.searching=false;if(!quiet)renderAll();});
}

/* ---------- card ---------- */
function btn(cls,label,fn,id,disabled){var b=document.createElement('button');b.type='button';b.className='yp-conn-btn '+cls;b.textContent=label;if(id)b.id=id;if(disabled)b.disabled=true;if(fn)b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();fn();});return b;}
function box(){var d=document.createElement('div');d.className='yp-conn-box';return d;}
function sub(t){var h=document.createElement('h3');h.className='yp-conn-sub yp-own-head-label';h.textContent=t;return h;}
function list(){var d=document.createElement('div');d.className='yp-conn-list';return d;}
function p(cls,html){var e=document.createElement('p');e.className=cls;e.innerHTML=html;return e;}

/* Slots for share rentals and boarding, shown inside this one Sim Connections card (co-ownership lives in Sim Property). Existing slot nodes are moved (not rebuilt) so their content survives a redraw. */
function addSimConnSlots(body){
  var stray=document.getElementById('yp-sim-conn-coownership');if(stray&&!stray.querySelector('#yp-co-ownership'))stray.remove();
  ['yp-sim-conn-share-rentals','yp-sim-conn-boarding'].forEach(function(id){
    var slot=document.getElementById(id);
    if(!slot){slot=document.createElement('div');slot.id=id;}
    body.appendChild(slot);
  });
}
function buildBody(card){
  var body=document.createElement('div');body.className='yp-conn-body';body.id='yp-connections-body';
  if(!signedIn()){
    /* Players are either signed in or on the login screen: never show a Sign In link inside the app. While the saved sign-in is still loading, show a quiet loading note. */
    var b0=box();b0.appendChild(p('yp-conn-note','Loading connections...'));body.appendChild(b0);
    addSimConnSlots(body);
    card.appendChild(body);return;
  }
  if(!S.loaded){var bl=box();bl.appendChild(p('yp-conn-note','Loading your connections...'));body.appendChild(bl);addSimConnSlots(body);card.appendChild(body);return;}
  var g=groups(S.rows);
  if(S.error){var be=box();be.appendChild(p('yp-conn-note',esc(S.error)));body.appendChild(be);}

  if(g.incoming.length){
    body.appendChild(sub('Incoming Requests'));var li=list();
    g.incoming.forEach(function(r){var b=box();b.dataset.connId=r.id;
      b.appendChild(p('yp-conn-text','<b>'+esc(r.other_name)+'</b> wants to know if you\'re open to property deals?'));
      var ac=document.createElement('div');ac.className='yp-conn-actions';
      ac.appendChild(btn('yp-conn-btn-primary','Accept',function(){act('r'+r.id,rpc('yp_respond_connection',{p_id:r.id,p_accept:true}),'You are now connected with '+r.other_name+'.');},'yp-conn-accept-'+r.id,!!S.busy['r'+r.id]));
      ac.appendChild(btn('yp-conn-btn-soft','Decline',function(){act('r'+r.id,rpc('yp_respond_connection',{p_id:r.id,p_accept:false}),'Request declined.');},'yp-conn-decline-'+r.id,!!S.busy['r'+r.id]));
      b.appendChild(ac);li.appendChild(b);});
    body.appendChild(li);
  }

  body.appendChild(sub('Connected Players'));var lc=list();
  if(!g.connected.length){var be2=box();be2.appendChild(p('yp-conn-note','Buy, sell or rent with others. Kids 13+ may board for free so you can help them save. (invite-only) You must connect first before any joint ventures begin.'));lc.appendChild(be2);}
  g.connected.forEach(function(r){var b=box();b.dataset.connId=r.id;
    if(S.confirmRemove===r.id){
      b.appendChild(p('yp-conn-text','Remove <b>'+esc(r.other_name)+'</b> from your connections?'));
      var ac2=document.createElement('div');ac2.className='yp-conn-actions';
      ac2.appendChild(btn('yp-conn-btn-primary','Remove',function(){act('x'+r.id,rpc('yp_remove_connection',{p_id:r.id}),r.other_name+' was removed from your connections.');},'yp-conn-remove-yes-'+r.id,!!S.busy['x'+r.id]));
      ac2.appendChild(btn('yp-conn-btn-soft','Keep',function(){S.confirmRemove=null;renderAll();},'yp-conn-remove-no-'+r.id));
      b.appendChild(ac2);
    }else{
      var row=document.createElement('div');row.className='yp-conn-row';
      row.appendChild(p('yp-conn-text','<b>'+esc(r.other_name)+'</b>'));
      row.appendChild(btn('yp-conn-btn-soft yp-conn-btn-small','Remove',function(){S.confirmRemove=r.id;S.msg='';renderAll();},'yp-conn-remove-'+r.id));
      b.appendChild(row);
    }
    lc.appendChild(b);});
  body.appendChild(lc);

  if(g.sent.length){
    body.appendChild(sub('Requests You Sent'));var ls=list();
    g.sent.forEach(function(r){var b=box();b.dataset.connId=r.id;var row=document.createElement('div');row.className='yp-conn-row';
      row.appendChild(p('yp-conn-text','Waiting on <b>'+esc(r.other_name)+'</b>'));
      row.appendChild(btn('yp-conn-btn-soft yp-conn-btn-small','Cancel',function(){act('x'+r.id,rpc('yp_remove_connection',{p_id:r.id}),'Request to '+r.other_name+' cancelled.');},'yp-conn-cancel-'+r.id,!!S.busy['x'+r.id]));
      b.appendChild(row);ls.appendChild(b);});
    body.appendChild(ls);
  }

  body.appendChild(sub('Find Player'));
  var sf=document.createElement('form');sf.className='yp-conn-search';sf.setAttribute('autocomplete','off');
  var inp=document.createElement('input');inp.type='search';inp.className='yp-conn-input';inp.id='yp-conn-search';inp.placeholder='Player name';inp.setAttribute('aria-label','Search for a player by name');inp.value=S.query;inp.enterKeyHint='search';
  var go=btn('yp-conn-btn-primary yp-conn-btn-small','Search',null,'yp-conn-search-go');go.type='submit';
  sf.append(inp,go);
  var t=0;inp.addEventListener('input',function(){S.query=inp.value;clearTimeout(t);t=setTimeout(function(){search(inp.value);},350);});
  sf.addEventListener('submit',function(e){e.preventDefault();clearTimeout(t);inp.blur();search(inp.value);});
  body.appendChild(sf);
  if(S.searching){var bs=box();bs.appendChild(p('yp-conn-note','Searching...'));body.appendChild(bs);}
  else if(S.searched){
    var lr=list();lr.id='yp-conn-results';
    if(!S.results||!S.results.length){var bn=box();bn.appendChild(p('yp-conn-note','No players found with that name.'));lr.appendChild(bn);}
    (S.results||[]).forEach(function(r){lr.appendChild(resultRow(r));});
    body.appendChild(lr);
  }
  var m=p('yp-conn-msg',esc(S.msg));m.id='yp-connections-msg';m.setAttribute('role','status');body.appendChild(m);
  addSimConnSlots(body);
  card.appendChild(body);
}
function resultRow(r){
  var b=box();b.dataset.userId=r.user_id;var row=document.createElement('div');row.className='yp-conn-row';
  row.appendChild(p('yp-conn-text','<b>'+esc(r.display_name)+'</b>'));
  if(r.connection_status==='accepted'){var s1=document.createElement('span');s1.className='yp-conn-pill yp-conn-pill-on';s1.textContent='Connected';row.appendChild(s1);}
  else if(r.connection_status==='pending'&&r.direction==='outgoing'){var s2=document.createElement('span');s2.className='yp-conn-pill';s2.textContent='Pending';row.appendChild(s2);}
  else if(r.connection_status==='pending'&&r.direction==='incoming'){row.appendChild(btn('yp-conn-btn-primary yp-conn-btn-small','Accept',function(){act('q'+r.user_id,rpc('yp_respond_connection',{p_id:r.connection_id,p_accept:true}),'You are now connected with '+r.display_name+'.');},null,!!S.busy['q'+r.user_id]));}
  else row.appendChild(btn('yp-conn-btn-primary yp-conn-btn-small','Invite',function(){act('q'+r.user_id,rpc('yp_request_connection',{p_recipient_id:r.user_id}),function(d){return d&&d.status==='accepted'?'You are now connected with '+r.display_name+'.':'Request sent to '+r.display_name+'.';});},null,!!S.busy['q'+r.user_id]));
  b.appendChild(row);return b;
}
function buildCard(){
  var card=typeof ypFeedCardShell==='function'?ypFeedCardShell('yp-connections','Sim Connections'):(function(){var c=document.createElement('section');c.className='yp-week-card';c.id='yp-connections';var h=document.createElement('h2');h.className='yp-week-title';h.textContent='Sim Connections';c.appendChild(h);return c;})();
  buildBody(card);
  if(typeof ypFeedSection==='function'){try{card=ypFeedSection(card,'connections');}catch(e){}}
  return card;
}
/* Multiplayer cards live in the Simulation feed only (not Home). */
function isSimFeed(feed){return feed&&feed.dataset.section==='sim';}
function mount(){
  var feed=document.getElementById('yp-feed');if(!feed)return;
  var have=document.getElementById('yp-connections');
  if(!isSimFeed(feed)){if(have)have.remove();return;}
  var u=user(),uid=PREVIEW?'preview':(u&&u.id)||null;
  if(uid!==S.uid){S.uid=uid;S.rows=null;S.loaded=false;S.results=null;S.searched=false;S.query='';S.msg='';S.confirmRemove=null;}
  if(have&&have.parentNode===feed&&have.dataset.uid===String(uid)){
    if(signedIn()&&(!S.loaded||Date.now()-(S.lastLoad||0)>15000)&&document.visibilityState==='visible'){load(false).then(function(){renderAll();});}
    return;
  }
  if(have)have.remove();
  addCss();
  var card=buildCard();card.dataset.uid=String(uid);feed.appendChild(card);
  if(signedIn()&&!S.loaded)load(false).then(function(){renderAll();});
}
function renderAll(){
  var feed=document.getElementById('yp-feed');var old=document.getElementById('yp-connections');
  if(!feed||!isSimFeed(feed)){if(old)old.remove();return;}
  var active=document.activeElement,keepFocus=active&&active.id==='yp-conn-search',pos=keepFocus?active.selectionStart:0;
  var card=buildCard();card.dataset.uid=old?old.dataset.uid:String(S.uid);
  if(old&&old.parentNode===feed)feed.replaceChild(card,old);else feed.appendChild(card);
  if(keepFocus){var i=document.getElementById('yp-conn-search');if(i){try{i.focus({preventScroll:true});i.setSelectionRange(pos,pos);}catch(e){}}}
}

/* ---------- reusable picker for Share Rental / Invite Co-owner ---------- */
var PICKERS=[];
function notifyPickers(){PICKERS.slice().forEach(function(f){try{f();}catch(e){}});}
window.ypOpenConnectionPicker=function(opts){
  opts=opts||{};addCss();
  var maxPick=Math.max(1,Math.min(2,+opts.maxPick||2));
  var old=document.getElementById('yp-conn-picker');if(old)old.remove();
  var st={picked:{},query:'',results:null,searched:false,searching:false,msg:'',showSearch:false,busy:{}};
  var wrap=document.createElement('div');wrap.id='yp-conn-picker';wrap.setAttribute('role','dialog');wrap.setAttribute('aria-modal','true');
  var sheet=document.createElement('div');sheet.className='yp-conn-sheet';wrap.appendChild(sheet);
  function close(result){wrap.remove();var i=PICKERS.indexOf(refresh);if(i>=0)PICKERS.splice(i,1);if(result&&typeof opts.onSelect==='function')opts.onSelect(result);}
  wrap.addEventListener('click',function(e){if(e.target===wrap)close(null);});
  function refresh(){load(true).then(draw);}
  function draw(){
    sheet.innerHTML='';
    var h=document.createElement('h2');h.textContent=opts.title||'Choose Connections';sheet.appendChild(h);
    sheet.appendChild(p('yp-conn-note','Pick up to '+maxPick+' of your connections ('+(maxPick+1)+' people including you).'));
    if(!signedIn()){var b0=box();b0.style.marginTop='12px';b0.appendChild(p('yp-conn-note','Loading connections...'));sheet.appendChild(b0);
      var a0=document.createElement('div');a0.className='yp-conn-actions';a0.appendChild(btn('yp-conn-btn-soft','Close',function(){close(null);}));sheet.appendChild(a0);return;}
    var g=groups(S.rows);
    var hs=document.createElement('h3');hs.className='yp-conn-sub';hs.textContent='Your Connections';sheet.appendChild(hs);
    var lc=list();
    if(!g.connected.length){var be=box();be.appendChild(p('yp-conn-note','No connections yet. Search for a player below and send them a connection request.'));lc.appendChild(be);}
    g.connected.forEach(function(r){var b=box();b.className+=' yp-conn-pick'+(st.picked[r.other_user_id]?' on':'');b.setAttribute('role','checkbox');b.setAttribute('aria-checked',String(!!st.picked[r.other_user_id]));
      var row=document.createElement('div');row.className='yp-conn-row';row.appendChild(p('yp-conn-text','<b>'+esc(r.other_name)+'</b>'));
      var tk=document.createElement('span');tk.className='yp-conn-tick';tk.textContent=st.picked[r.other_user_id]?'\u2713':'';row.appendChild(tk);b.appendChild(row);
      b.addEventListener('click',function(){if(st.picked[r.other_user_id])delete st.picked[r.other_user_id];else{if(Object.keys(st.picked).length>=maxPick){st.msg='You can pick up to '+maxPick+'.';draw();return;}st.picked[r.other_user_id]={user_id:r.other_user_id,name:r.other_name};}st.msg='';draw();});
      lc.appendChild(b);});
    sheet.appendChild(lc);
    if(g.incoming.length){var hi=document.createElement('h3');hi.className='yp-conn-sub';hi.textContent='Incoming Requests';sheet.appendChild(hi);var li=list();
      g.incoming.forEach(function(r){var b=box();b.appendChild(p('yp-conn-text','<b>'+esc(r.other_name)+'</b> wants to know if you\'re open to property deals?'));
        var ac=document.createElement('div');ac.className='yp-conn-actions';
        ac.appendChild(btn('yp-conn-btn-primary','Accept',function(){rpc('yp_respond_connection',{p_id:r.id,p_accept:true}).then(function(){return load(true);}).then(function(){draw();renderAll();});}));
        ac.appendChild(btn('yp-conn-btn-soft','Decline',function(){rpc('yp_respond_connection',{p_id:r.id,p_accept:false}).then(function(){return load(true);}).then(function(){draw();renderAll();});}));
        b.appendChild(ac);li.appendChild(b);});sheet.appendChild(li);}
    var showSearch=st.showSearch||!g.connected.length;
    var hf=document.createElement('h3');hf.className='yp-conn-sub';hf.textContent='Find Player';
    if(showSearch){sheet.appendChild(hf);
      var sf=document.createElement('form');sf.className='yp-conn-search';
      var inp=document.createElement('input');inp.type='search';inp.className='yp-conn-input';inp.id='yp-conn-picker-search';inp.placeholder='Player name';inp.value=st.query;inp.setAttribute('aria-label','Search for a player by name');
      var go=btn('yp-conn-btn-primary yp-conn-btn-small','Search',null);go.type='submit';sf.append(inp,go);sheet.appendChild(sf);
      sf.addEventListener('submit',function(e){e.preventDefault();st.query=inp.value.trim();if(!st.query)return;st.searching=true;draw();
        rpc('yp_search_players',{p_query:st.query}).then(function(d){st.results=Array.isArray(d)?d:[];},function(){st.results=[];}).then(function(){st.searching=false;st.searched=true;draw();});});
      if(st.searching){var bsz=box();bsz.appendChild(p('yp-conn-note','Searching...'));sheet.appendChild(bsz);}
      else if(st.searched){var lr=list();if(!st.results||!st.results.length){var bn=box();bn.appendChild(p('yp-conn-note','No players found with that name.'));lr.appendChild(bn);}
        (st.results||[]).forEach(function(r){var b=box();var row=document.createElement('div');row.className='yp-conn-row';row.appendChild(p('yp-conn-text','<b>'+esc(r.display_name)+'</b>'));
          if(r.connection_status==='accepted'){var s1=document.createElement('span');s1.className='yp-conn-pill yp-conn-pill-on';s1.textContent='Connected';row.appendChild(s1);}
          else if(r.connection_status==='pending'&&r.direction==='outgoing'){var s2=document.createElement('span');s2.className='yp-conn-pill';s2.textContent='Pending';row.appendChild(s2);}
          else if(r.connection_status==='pending'&&r.direction==='incoming'){row.appendChild(btn('yp-conn-btn-primary yp-conn-btn-small','Accept',function(){rpc('yp_respond_connection',{p_id:r.connection_id,p_accept:true}).then(function(){st.msg=r.display_name+' is now connected. Pick them above.';return load(true);}).then(function(){return redo();});}));}
          else row.appendChild(btn('yp-conn-btn-primary yp-conn-btn-small','Invite',function(){rpc('yp_request_connection',{p_recipient_id:r.user_id}).then(function(d){st.msg=d&&d.ok===false?(d.why||'That did not go through.'):(d&&d.status==='accepted'?r.display_name+' is now connected. Pick them above.':'Request sent to '+r.display_name+'. You can pick them once they accept.');return load(true);}).then(function(){return redo();});}));
          b.appendChild(row);lr.appendChild(b);});
        sheet.appendChild(lr);}
    }else{var more=document.createElement('a');more.href='#';more.className='yp-link yp-feed-open';more.id='yp-conn-picker-find';more.textContent='Find Someone New';more.style.display='inline-block';more.style.marginTop='12px';
      more.addEventListener('click',function(e){e.preventDefault();st.showSearch=true;draw();});sheet.appendChild(more);}
    if(g.sent.length&&showSearch){var hw=document.createElement('h3');hw.className='yp-conn-sub';hw.textContent='Requests You Sent';sheet.appendChild(hw);var lw=list();
      g.sent.forEach(function(r){var b=box();var row=document.createElement('div');row.className='yp-conn-row';row.appendChild(p('yp-conn-text','Waiting on <b>'+esc(r.other_name)+'</b>'));var sp=document.createElement('span');sp.className='yp-conn-pill';sp.textContent='Pending';row.appendChild(sp);b.appendChild(row);lw.appendChild(b);});sheet.appendChild(lw);}
    var m=p('yp-conn-msg',esc(st.msg));m.setAttribute('role','status');sheet.appendChild(m);
    var ac=document.createElement('div');ac.className='yp-conn-actions';ac.style.marginTop='16px';
    var n=Object.keys(st.picked).length;
    ac.appendChild(btn('yp-conn-btn-primary',n?'Continue With '+n:'Continue',function(){close(Object.keys(st.picked).map(function(k){return st.picked[k];}));},'yp-conn-picker-done',!n));
    ac.appendChild(btn('yp-conn-btn-soft','Cancel',function(){close(null);},'yp-conn-picker-cancel'));
    sheet.appendChild(ac);
  }
  function redo(){var q=st.query;if(q&&st.searched)return rpc('yp_search_players',{p_query:q}).then(function(d){st.results=Array.isArray(d)?d:[];}).then(draw,draw);draw();}
  document.body.appendChild(wrap);PICKERS.push(refresh);
  draw();load(false).then(draw);
  return {close:function(){close(null);}};
};

/* ---------- preview hook for screenshots (never writes to the server) ---------- */
window.ypConnectionsPreview=function(state){PREVIEW=state||null;S.rows=null;S.loaded=false;S.uid=null;S.results=null;S.searched=false;S.query='';S.msg='';var c=document.getElementById('yp-connections');if(c)c.remove();mount();};

window.ypConnectionsNotifySource=function(){return {preview:!!PREVIEW,rows:S.rows,loaded:!!S.loaded,error:S.error||''};};
window.ypConnections={syncFromNotify:function(rows){if(!Array.isArray(rows)||PREVIEW)return;S.rows=rows;S.loaded=true;S.error='';S.lastLoad=Date.now();renderAll();notifyPickers();},reload:function(){return load(true).then(function(r){renderAll();return r;});},list:function(){return load(false);},mount:mount};

function start(){addCss();mount();setInterval(function(){try{mount();}catch(e){}},1000);
  document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible'&&signedIn()){load(true).then(function(){renderAll();notifyPickers();});}});
  document.addEventListener('click',function(){setTimeout(function(){try{mount();}catch(e){}},120);},true);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
