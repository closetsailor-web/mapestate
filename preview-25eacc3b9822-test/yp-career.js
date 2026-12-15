/* Your Plot — Reality > Career > Occupation.
 * Occupation list is a bundled file (data/career/occupations.json), fetched once like the
 * suburb list. Search is over the bundled occupation names only. Nothing is sent anywhere.
 * Industry is no longer in the game. An older G.career.industry value is left in the save and is not shown or edited.
 * Save fields (in G, persisted by save()):
 *   G.career.occupation  {kind:'list',code,name,chain:[{level,code,name} x5]} or {kind:'suggestion',name}
 *   G.career.tickets     [{id,name,at,expires,remind,leads,lead}]  player-typed only
 *   G.career.licenses    [{id,name,at,expires,remind,leads,lead}]  player-typed only
 *     expires  'YYYY-MM-DD' or null (no expiry date set)
 *     remind   true when Remind Me is on; leads is any mix of EXP_LEADS keys (w3, w2, w1), lead is the first one.
 *     Older saves with bill keys: 'week' becomes 'w1'; '3days' and 'day' are dropped; nothing left gives ['w1'].
 *     Items saved before expiry dates have only {id,name,at} and still work.
 *     renewals optional [{on:'YYYY-MM-DD',exp:'YYYY-MM-DD'|null}], oldest first. One is added on Save after Renew
 *              on the list row opens Edit with Date Renewed, with the date picked in Date Renewed (on) and the Expiry Date saved with
 *              it (exp). expires stays the next due date and the reminders count from it.
 *              Renew shows only once the first chosen reminder (or the missed-expiry notice) has fired for
 *              the current expires, and not again for an expires a renewal was already saved with (expCanRenew).
 *              Edit shows Last Renewed (latest on) and Renewal History (every one). A renewal Save stays on Edit.
 * Expiry reminders use the 'expiryDue' notify type. yp-notify.js calls ypCareerExpirySync / ypCareerExpiryFire;
 * a career save runs the sync too. Nothing here is added to Budget and Bills.
 * A typed occupation is kept as a suggestion on this device only. It is never added to the list.
 * Career feed Tickets And Licences rows use the same Edit form as this pop-up, dropped in under the row. */
(function(){
'use strict';
var OCC=null,OCC_LOADING=null;
var ui={screen:'occ',occOpen:null,path:[],ticketEdit:null,licenceEdit:null,renewFrom:null};

function career(){
  if(typeof G==='undefined'||!G)return {occupation:null,industry:null,tickets:[],licenses:[]};
  if(!G.career||typeof G.career!=='object')G.career={occupation:null,industry:null,tickets:[],licenses:[]};
  if(!Array.isArray(G.career.tickets))G.career.tickets=[];
  if(!Array.isArray(G.career.licenses))G.career.licenses=[];
  if(!('occupation' in G.career))G.career.occupation=null;
  if(!('industry' in G.career))G.career.industry=null;
  G.career.tickets.concat(G.career.licenses).forEach(expMigrate);
  return G.career;
}
function store(){try{ypCareerExpirySync();}catch(e){}try{if(typeof save==='function')save();}catch(e){}}

/* ---------- Expiry dates and reminders (same engine as bill reminders in yp-notify.js) ---------- */
var EXP_TYPE='expiryDue';
var BELL_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg>';
var E_DAYS=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
var E_MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function expParse(iso){var m=String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!m)return null;var d=new Date(+m[1],+m[2]-1,+m[3],12);return (d.getMonth()===+m[2]-1&&d.getDate()===+m[3])?d:null;}
function expToday(){
  try{if(typeof ypBrisbaneYmd==='function')return ypBrisbaneYmd(Date.now());}catch(e){}
  var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
}
/* Tickets and Licences have their own lead times (not the Budget and Bills ones) */
var EXP_LEADS={w3:{label:'21 Days Prior',ms:21*86400000},w2:{label:'14 Days Prior',ms:14*86400000},w1:{label:'7 Days Prior',ms:7*86400000}};
var EXP_OLD_LEADS=['week','3days','day'];
function expLeadDefs(){return EXP_LEADS;}
function expLeads(t){
  var raw=(t&&Array.isArray(t.leads)?t.leads:[]).map(function(k){return k==='week'?'w1':k;});
  var out=Object.keys(EXP_LEADS).filter(function(k){return raw.indexOf(k)>=0;});return out.length?out:['w1'];
}
/* Older items saved with bill lead keys get the new keys on load, sync and save */
function expMigrate(t){
  if(!t||!(Array.isArray(t.leads)||t.lead))return;
  var ls=expLeads(t);
  if(!Array.isArray(t.leads)||t.leads.join()!==ls.join()||t.lead!==ls[0]){t.leads=ls;t.lead=ls[0];}
}
/* Row and Career Profile wording, like bDueText in yp-budget.js */
function expText(iso){
  var d=expParse(iso),t=expParse(expToday());if(!d||!t)return '';
  var days=Math.round((d-t)/86400000),yr=d.getFullYear()!==t.getFullYear()?' '+d.getFullYear():'';
  if(days===0)return 'Expires Today';
  if(days>0&&days<7)return 'Expires '+E_DAYS[d.getDay()];
  if(days>0)return 'Expires '+d.getDate()+' '+E_MONTHS[d.getMonth()]+yr;
  return 'Expired '+d.getDate()+' '+E_MONTHS[d.getMonth()]+yr;
}
function expSub(t){
  if(!t||!expParse(t.expires))return null;
  var sm=el('small','yp-b-due');
  if(t.remind)sm.insertAdjacentHTML('beforeend',BELL_SVG);
  sm.appendChild(el('span',null,expText(t.expires)));
  return sm;
}
/* Notification line, like ypBillsRemindText: 'White Card Expires Tue 12 Jan' */
function expMsg(t,past){
  var label=(typeof ypBillDateLabel==='function'&&ypBillDateLabel(t.expires))||t.expires;
  var when=String(label||'').replace(/,?\s*\d{4}\s*$/,'').trim();
  var name=(typeof ypTitleCase==='function'?ypTitleCase(t.name):String(t.name||''))||'Licence';
  return name+(past?' Expired ':' Expires ')+when;
}
function expItems(){var c=career();return c.tickets.concat(c.licenses).filter(function(t){return t&&t.id;});}
/* Renewed / Renew: only after the first chosen reminder (or the missed-expiry notice) fired for this expires */
function expCanRenew(t){
  if(!t||!t.id||!t.remind||!expParse(t.expires))return false;
  var rs=Array.isArray(t.renewals)?t.renewals:[];
  if(rs.length&&rs[rs.length-1]&&rs[rs.length-1].exp===t.expires)return false;
  var n=typeof ypNotifyState==='function'?ypNotifyState():null,fired=(n&&n.fired)||{};
  var base=EXP_TYPE+':'+t.id+':'+t.expires,first=expLeads(t)[0];
  return !!(fired[base]||fired[base+'@'+first]||(first==='w1'&&fired[base+'@week']));
}
function expFmt(d){return d.getDate()+' '+E_MONTHS[d.getMonth()]+' '+d.getFullYear();}
function expCancel(id){
  if(typeof ypNotifyCancel!=='function'||!id)return;
  ypNotifyCancel(EXP_TYPE,id);
  Object.keys(expLeadDefs()).concat(EXP_OLD_LEADS).forEach(function(k){ypNotifyCancel(EXP_TYPE,id+'@'+k);});
}
/* In-app notice when a chosen lead time has come, or one notice for a missed expiry (like ypBillsFireOccurrence) */
function ypCareerExpiryFire(){
  if(typeof G==='undefined'||!G||typeof ypNotifyEvent!=='function'||typeof ypBillDueWall!=='function')return;
  if(typeof ypNotifyTypeOn==='function'&&!ypNotifyTypeOn(EXP_TYPE))return;
  var n=typeof ypNotifyState==='function'?ypNotifyState():null,fired=(n&&n.fired)||{},defs=expLeadDefs(),today=expToday();
  expItems().forEach(function(t){
    if(!t.remind||!expParse(t.expires))return;
    var wall=ypBillDueWall(t.expires);if(!Number.isFinite(wall))return;
    var base=EXP_TYPE+':'+t.id+':'+t.expires,leads=expLeads(t);
    var keyOf=function(k){return base+'@'+k;},sent=function(k){return !!fired[keyOf(k)]||(k==='w1'&&!!fired[base+'@week']);};
    if(t.expires<today){
      if(fired[base]||leads.some(sent))return;
      ypNotifyEvent(EXP_TYPE,expMsg(t,true),t.id,{key:base});return;
    }
    var now=Date.now(),due=leads.filter(function(k){return now>=wall-defs[k].ms;});
    if(!due.length)return;
    var pick=due.reduce(function(a,k){return defs[k].ms<defs[a].ms?k:a;},due[0]),changed=false;
    due.forEach(function(k){if(k!==pick&&!fired[keyOf(k)]&&n){n.fired[keyOf(k)]=1;changed=true;}});
    if(sent(pick)){if(changed&&typeof save==='function')save();return;}
    ypNotifyEvent(EXP_TYPE,expMsg(t,false),t.id,{key:keyOf(pick)});
  });
}
/* Device notifications, like ypBillsScheduleAll: one per chosen lead still ahead, else at the expiry date */
function ypCareerExpirySync(){
  if(typeof G==='undefined'||!G||typeof ypNotifySchedule!=='function'||typeof ypBillDueWall!=='function')return;
  try{ypCareerExpiryFire();}catch(e){}
  var items=expItems(),ids={},defs=expLeadDefs();
  items.forEach(function(t){ids[t.id]=1;});
  var n=typeof ypNotifyState==='function'?ypNotifyState():null;
  if(n&&n.schedules)Object.keys(n.schedules).forEach(function(k){var s=n.schedules[k];if(s&&s.type===EXP_TYPE&&!ids[s.id])ypNotifyCancel(EXP_TYPE,s.key);});
  items.forEach(function(t){
    expCancel(t.id);
    if(!t.remind||!expParse(t.expires)||(typeof ypNotifyTypeOn==='function'&&!ypNotifyTypeOn(EXP_TYPE)))return;
    try{
      var wall=ypBillDueWall(t.expires);if(!Number.isFinite(wall))return;
      var msg=expMsg(t,false),label=(typeof YP_NOTIFY_TYPES!=='undefined'&&YP_NOTIFY_TYPES[EXP_TYPE]&&YP_NOTIFY_TYPES[EXP_TYPE].label)||'Expiry Due',any=false,now=Date.now();
      expLeads(t).forEach(function(k){var at=wall-defs[k].ms;if(at>now+1000){any=true;ypNotifySchedule(EXP_TYPE,t.id+'@'+k,at,label,msg,t.id);}});
      if(!any&&wall>now+1000)ypNotifySchedule(EXP_TYPE,t.id,wall,label,msg,t.id);
    }catch(e){}
  });
}

function loadOcc(){
  if(OCC)return Promise.resolve(OCC);if(OCC_LOADING)return OCC_LOADING;
  OCC_LOADING=Promise.all([
    fetch('data/career/occupations.json').then(function(r){return r.ok?r.json():null;}),
    fetch('data/career/occupation-descriptions.json').then(function(r){return r.ok?r.json():null;}).catch(function(){return null;})
  ]).then(function(res){
    var o=res[0],desc=res[1]&&res[1].o;
    if(!o||!Array.isArray(o.n))throw new Error('no list');
    var by={},kids={},leaves=[];
    o.n.forEach(function(row){
      var n={code:row[0],name:row[1],parent:row[2]||''};
      by[n.code]=n;(kids[n.parent]=kids[n.parent]||[]).push(n);
      if(n.code.length===6){
        n.key=key(n.name);leaves.push(n);
        var d=desc&&desc[n.code];
        if(Array.isArray(d)&&d.length>=2){n.overview=d[0];n.involves=d[1];}
      }
    });
    OCC={levels:o.levels||[],by:by,kids:kids,leaves:leaves};return OCC;
  }).catch(function(){OCC_LOADING=null;return null;});
  return OCC_LOADING;
}
function key(s){return String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();}

/* Same ranking as suburb search: exact, starts with, a word starts with. Occupations only. */
function occMatches(text){
  var q=key(text);if(q.length<2||!OCC)return [];
  var out=[];
  OCC.leaves.forEach(function(n){var r=-1;if(n.key===q)r=0;else if(n.key.indexOf(q)===0)r=1;else if(n.key.split(' ').some(function(w){return w.indexOf(q)===0;}))r=2;if(r>=0)out.push({n:n,r:r});});
  out.sort(function(a,b){return a.r-b.r||a.n.name.localeCompare(b.n.name);});
  return out.slice(0,8).map(function(x){return x.n;});
}
function occChain(code){
  var chain=[],n=OCC&&OCC.by[code];
  while(n){chain.unshift(n);n=n.parent?OCC.by[n.parent]:null;}
  return chain.map(function(c,i){return {level:OCC.levels[i]||'',code:c.code,name:c.name};});
}
function pickOcc(code){
  var n=OCC&&OCC.by[code];if(!n||code.length!==6)return;
  career().occupation={kind:'list',code:n.code,name:n.name,chain:occChain(code),at:Date.now()};
  store();ui.occOpen=false;ui.path=[];render();
}
function suggestOcc(text){
  var name=String(text||'').replace(/\s+/g,' ').trim().slice(0,100);if(name.length<2)return;
  career().occupation={kind:'suggestion',name:name,at:Date.now()};
  store();ui.occOpen=false;ui.path=[];render();
}
/* ---------- DOM helpers ---------- */
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
var CHEV='<svg class="yp-b-chev yp-cr-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
var PLUS='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
function row(label,opts){
  opts=opts||{};var b=el('button','yp-b-item yp-b-row yp-cr-row'+(opts.on?' yp-cr-on':''));b.type='button';if(opts.id)b.id=opts.id;
  var copy=el('span','yp-b-copy');copy.appendChild(el('strong',null,label));b.appendChild(copy);
  if(opts.more)b.insertAdjacentHTML('beforeend',CHEV);
  if(opts.on)b.setAttribute('aria-current','true');
  b.addEventListener('click',function(e){e.preventDefault();opts.run&&opts.run();});return b;
}
function chosenBox(label,value,notes,changeId,onChange){
  var box=el('div','banswer yp-cr-chosen');box.appendChild(el('div',null,label));box.appendChild(el('b',null,value));
  (notes||[]).forEach(function(t){box.appendChild(el('div','bnote',t));});
  if(typeof onChange==='function'){var g=el('a','yp-link','Change');g.href='#';g.id='yp-cr-'+changeId;g.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();onChange();});box.appendChild(g);}
  else if(onChange){var a=el('a','yp-link',ui[changeId]?'Hide':'Change');a.href='#';a.id='yp-cr-'+changeId;a.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();ui[changeId]=!ui[changeId];render();});box.appendChild(a);}
  return box;
}

/* Shared occupation search: the bundled list, the same ranking as suburb search, and the yp-cr-search / yp-cr-sugg classes.
 * ypOccSearchField(host, opts) builds the field. opts.id, placeholder, ariaLabel, value, enterKeyHint,
 * own (default true: the Save-as-your-own action when nothing matches),
 * onPick(n) when a suggestion is tapped, onInput(text) after every change, onOwn(text) for the Save-own button.
 * Returns {root,input,box,get,set,refresh}. Suggestion labels are set with textContent. */
function occSearchField(host, opts){
  opts=opts||{};
  css();
  var idp=opts.id||'yp-occ-search';
  var suggId=opts.suggId||(idp+'-suggestions');
  var statusId=opts.statusId||(idp+'-status');
  var ownId=opts.ownId||(idp+'-own');
  var optId=opts.optId||function(i){return idp+'-opt-'+i;};
  var saveOwnId=opts.saveOwnId||(idp+'-save-own');
  var wrap=el('div','yp-cr-searchwrap');
  var input=el('input','yp-cr-search');input.id=idp;input.type='text';input.maxLength=100;input.autocomplete='off';input.setAttribute('autocorrect','off');input.setAttribute('autocapitalize','words');input.spellcheck=false;input.enterKeyHint=opts.enterKeyHint||'search';
  input.placeholder=opts.placeholder||'Search your occupation';input.setAttribute('aria-label',opts.ariaLabel||opts.placeholder||'Search your occupation');input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');input.setAttribute('aria-controls',suggId);input.setAttribute('aria-expanded','false');
  if(opts.value)input.value=opts.value;
  var box=el('div','yp-cr-sugg');box.id=suggId;box.setAttribute('role','listbox');box.setAttribute('aria-label','Occupation suggestions');
  var status=el('p','yp-cr-status');status.id=statusId;status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  var showOwn=opts.own!==false;
  var own=el('div','yp-cr-own');own.id=ownId;own.hidden=true;
  var items=[],active=-1;
  function paint(){[].forEach.call(box.children,function(b,i){b.classList.toggle('on',i===active);b.setAttribute('aria-selected',i===active?'true':'false');});}
  function clearList(){active=-1;items=[];box.replaceChildren();own.hidden=true;own.replaceChildren();input.setAttribute('aria-expanded','false');if(!input.value.trim())status.textContent='';}
  function pick(n){
    input.value=n.name;
    clearList();
    if(typeof opts.onInput==='function')opts.onInput(n.name);
    if(typeof opts.onPick==='function')opts.onPick(n);
  }
  function run(){
    var text=input.value.trim();active=-1;items=occMatches(text);box.replaceChildren();own.hidden=true;own.replaceChildren();
    items.forEach(function(n,i){var b=el('button',null,n.name);b.type='button';b.id=optId(i);b.setAttribute('role','option');b.dataset.code=n.code;b.addEventListener('click',function(){pick(n);});box.appendChild(b);});
    input.setAttribute('aria-expanded',items.length?'true':'false');
    if(typeof opts.onInput==='function')opts.onInput(input.value);
    if(text.length<2){status.textContent=text?'Keep typing…':'';return;}
    if(!OCC){status.textContent='Loading…';return;}
    if(items.length){status.textContent='';return;}
    if(!showOwn){
      /* Work Experience only: a clear no-match hint, with the typed title set via textContent. */
      var shown=text.slice(0,100);
      status.textContent='No Match Found. “'+shown+'” Will Be Saved As Your Job Title.';
      var use=el('button',null,'Use “'+shown+'”');use.type='button';use.id=(opts.useId||(idp+'-use'));
      use.setAttribute('role','option');
      use.addEventListener('click',function(){clearList();status.textContent='';if(typeof opts.onInput==='function')opts.onInput(input.value);});
      box.appendChild(use);
      input.setAttribute('aria-expanded','true');
      return;
    }
    status.textContent='No matching occupation.';
    var hint=el('p','yp-cr-hint','Can\u2019t find it? Save what you typed as your own occupation.');
    var b=el('button',null,'Save \u201c'+text.slice(0,100)+'\u201d');b.type='button';b.id=saveOwnId;b.addEventListener('click',function(){
      if(typeof opts.onOwn==='function')opts.onOwn(input.value);
      else suggestOcc(input.value);
    });
    own.append(hint,b);own.hidden=false;
  }
  input.addEventListener('input',run);
  input.addEventListener('keydown',function(e){
    if((e.key==='ArrowDown'||e.key==='ArrowUp')&&items.length){e.preventDefault();active=e.key==='ArrowDown'?(active+1)%items.length:(active-1+items.length)%items.length;paint();return;}
    if(e.key==='Enter'&&items.length){e.preventDefault();pick(items[active>=0?active:0]);}
  });
  wrap.append(input,box,status);if(showOwn)wrap.appendChild(own);host.appendChild(wrap);
  if(!OCC)loadOcc().then(function(){if(input.isConnected&&input.value.trim().length>=2)run();});
  return {root:wrap,input:input,box:box,get:function(){return input.value;},set:function(v){input.value=v||'';clearList();},refresh:run};
}
function occSearch(host){
  occSearchField(host,{id:'yp-occ-search',suggId:'yp-occ-suggestions',statusId:'yp-occ-status',ownId:'yp-occ-own',optId:function(i){return 'yp-occ-opt-'+i;},saveOwnId:'yp-occ-save-own',placeholder:'Search your occupation',ariaLabel:'Search your occupation',own:true,onPick:function(n){pickOcc(n.code);}});
}
function occBrowse(host){
  var list=el('div','yp-cr-tree');list.id='yp-occ-tree';
  if(!OCC){list.appendChild(el('p','yp-cr-status','Loading…'));host.appendChild(list);return;}
  var parent=ui.path.length?ui.path[ui.path.length-1]:'';
  if(parent){
    var back=row('Back',{id:'yp-occ-back',run:function(){ui.path.pop();render();}});back.classList.add('yp-cr-back');list.appendChild(back);
    list.appendChild(el('h4','yp-cr-sub',OCC.by[parent].name));
  }else list.appendChild(el('h4','yp-cr-sub','Browse'));
  var cur=career().occupation;
  (OCC.kids[parent]||[]).forEach(function(n){
    var leaf=n.code.length===6;
    var b=row(n.name,{more:!leaf,on:leaf&&cur&&cur.kind==='list'&&cur.code===n.code,run:function(){if(leaf)pickOcc(n.code);else{ui.path.push(n.code);render();var t=document.getElementById('yp-occ-tree');if(t&&t.scrollIntoView)t.scrollIntoView({block:'start'});}}});
    b.dataset.code=n.code;list.appendChild(b);
  });
  host.appendChild(list);
}

function occNotes(o){
  var notes=o.kind==='list'?(o.chain||[]).slice(0,-1).map(function(x){return x.name;}):['Your own entry'];
  var n=o.kind==='list'&&OCC&&OCC.by[o.code];
  if(n&&n.overview) notes=[n.overview].concat(notes);
  return notes;
}
function occBox(o,onChange){
  return chosenBox('Your Occupation',o.name,occNotes(o),'occOpen',onChange);
}
function occSection(sec){
  var c=career(),o=c.occupation;
  var head=el('div','yp-cr-occ-head');
  head.appendChild(el('h3','yp-cr-h','What do you do?'));
  var open=o?!!ui.occOpen:true;
  if(o&&!open){
    var a=el('a','yp-link','Change');a.href='#';a.id='yp-cr-occOpen';a.setAttribute('aria-label','Change your occupation');
    a.addEventListener('click',function(e){
      e.preventDefault();e.stopPropagation();
      ui.occOpen=true;render();
      var body=document.getElementById('yp-cr-body');
      var t=(body&&body.querySelector('#yp-cr-occ h3.yp-cr-h'))||document.getElementById('yp-occ-search')||document.getElementById('yp-cr-occ');
      if(body&&t){
        var br=body.getBoundingClientRect(),tr=t.getBoundingClientRect();
        body.scrollTop=Math.max(0,body.scrollTop+(tr.top-br.top)-8);
      }else if(t&&t.scrollIntoView)t.scrollIntoView({block:'start'});
    });
    head.appendChild(a);
  }
  sec.appendChild(head);
  if(o && o.kind==='list' && !OCC) loadOcc().then(function(){render();});
  if(o&&!open) sec.appendChild(occBox(o,false));
  if(open){
    occSearch(sec);occBrowse(sec);
  }
}

var LISTS={
  tickets:{key:'tickets',edit:'ticketEdit',idp:'yp-ticket',title:'Tickets',one:'Ticket',noun:'ticket',plural:'tickets',pre:'t'},
  licenses:{key:'licenses',edit:'licenceEdit',idp:'yp-licence',title:'Licences',one:'Licence',noun:'licence',plural:'licences',pre:'l'}
};
/* Shared Ticket / Licence Edit form: the Career pop-up and the Career feed drop-down both use this. */
var feedEdit=null;
function heldEditForm(L,editing,opts){
  opts=opts||{};
  var c=career();
  var idp=opts.idp||L.idp;
  var f=el('div','yp-cr-edit');
  if(opts.id)f.id=opts.id;
  var lab=el('label','yp-cr-sub',(editing?'Edit ':'Add ')+L.one);lab.htmlFor=idp+'-name';
  var input=el('input','yp-cr-search');input.id=idp+'-name';input.type='text';input.maxLength=80;input.autocomplete='off';input.setAttribute('autocapitalize','words');input.placeholder=L.one+' name';input.value=editing?editing.name:'';
  var err=el('p','yp-cr-status');err.id=idp+'-err';
  /* Expiry Date: the Budget and Bills date button and calendar */
  var dLab=el('label','yp-cr-sub','Expiry Date');dLab.htmlFor=idp+'-date-btn';
  var dHead=el('div','yp-cr-occ-head');dHead.appendChild(dLab);
  /* Date Renewed shows only when the item was opened with Renew on the list */
  var renewedTap=false,rWrap=null,rIn=null,rdLab=null,fromRenew=!!opts.fromRenew||(!!editing&&ui.renewFrom===editing.id);
  if(editing&&ui.renewFrom===editing.id)ui.renewFrom=null;
  var dWrap=el('div','yp-bill-date-wrap yp-b-date');
  var dIn=el('input');dIn.type='hidden';dIn.id=idp+'-date';dIn.value=editing&&expParse(editing.expires)?editing.expires:'';
  var dBtn=el('button','yp-b-date-btn');dBtn.type='button';dBtn.id=idp+'-date-btn';dBtn.setAttribute('aria-haspopup','dialog');dBtn.setAttribute('aria-label','Expiry Date');
  dBtn.appendChild(el('span','yp-b-date-txt','Not Set'));
  dWrap.append(dIn,dBtn);
  var host=opts.host||document.getElementById('yp-living')||document.body;
  if(typeof ypBindDateField==='function')ypBindDateField({dateIn:dIn,dateWrap:dWrap,dateBtn:dBtn,errEl:err,host:host});
  dBtn.addEventListener('click',function(){var cal=document.querySelector('#yp-cal-scrim .yp-cal');if(cal)cal.setAttribute('aria-label','Choose Expiry Date');});
  /* Date Renewed: same date button and calendar as Expiry Date */
  if(fromRenew){
    rdLab=el('label','yp-cr-sub','Date Renewed');rdLab.htmlFor=idp+'-renewed-date-btn';
    rWrap=el('div','yp-bill-date-wrap yp-b-date');
    rIn=el('input');rIn.type='hidden';rIn.id=idp+'-renewed-date';rIn.value='';
    var rBtn=el('button','yp-b-date-btn');rBtn.type='button';rBtn.id=idp+'-renewed-date-btn';rBtn.setAttribute('aria-haspopup','dialog');rBtn.setAttribute('aria-label','Date Renewed');
    rBtn.appendChild(el('span','yp-b-date-txt','Not Set'));
    rWrap.append(rIn,rBtn);
    if(typeof ypBindDateField==='function')ypBindDateField({dateIn:rIn,dateWrap:rWrap,dateBtn:rBtn,errEl:err,host:host});
    rBtn.addEventListener('click',function(){var cal=document.querySelector('#yp-cal-scrim .yp-cal');if(cal)cal.setAttribute('aria-label','Choose Date Renewed');});
  }
  if(fromRenew&&rWrap)renewedTap=true;
  /* Remind Me: the Budget and Bills switch and lead chips */
  var remind=!!(editing&&editing.remind),leadSet=expLeads(editing||{}),defs=expLeadDefs();
  var rRow=el('div','yp-b-remind');
  var rLab=el('span','yp-b-remind-lab','Remind Me');rLab.id=idp+'-remind-lab';
  var sw=el('button','switch'+(remind?' on':''));sw.type='button';sw.id=idp+'-remind';sw.setAttribute('aria-labelledby',rLab.id);sw.setAttribute('aria-pressed',remind?'true':'false');
  rRow.append(rLab,sw);
  var chips=el('div','yp-b-chips yp-b-leads');chips.id=idp+'-leads';chips.setAttribute('role','group');chips.setAttribute('aria-label','Remind Me When');chips.hidden=!remind;
  Object.keys(defs).forEach(function(k){
    var cb=el('button','yp-b-chip',defs[k].label);cb.type='button';cb.dataset.lead=k;cb.setAttribute('aria-pressed',leadSet.indexOf(k)>=0?'true':'false');
    cb.addEventListener('click',function(){var i=leadSet.indexOf(k);if(i>=0)leadSet.splice(i,1);else leadSet.push(k);cb.setAttribute('aria-pressed',String(i<0));err.textContent='';});
    chips.appendChild(cb);
  });
  sw.addEventListener('click',function(){remind=!remind;sw.classList.toggle('on',remind);sw.setAttribute('aria-pressed',String(remind));chips.hidden=!remind;err.textContent='';});
  function finish(kind){
    if(typeof opts.onDone==='function'){opts.onDone(kind);return;}
    if(kind!=='renew')ui[L.edit]=null;
    render();
  }
  var saveB=el('button','yp-b-cta','Save');saveB.type='button';saveB.id=idp+'-save';
  saveB.addEventListener('click',function(){
    var name=input.value.replace(/\s+/g,' ').trim().slice(0,80);
    if(name.length<2){err.textContent='Type a name first.';return;}
    var selfId=editing?editing.id:ui[L.edit];
    if(c[L.key].some(function(t){return t.id!==selfId&&key(t.name)===key(name);})){err.textContent='That one is already on your list.';return;}
    var expires=expParse(dIn.value)?dIn.value:null;
    if(remind&&!expires){err.textContent='Set an expiry date to get a reminder.';dBtn.focus();return;}
    var renOn=editing&&renewedTap&&rIn&&expParse(rIn.value)?rIn.value:null;
    if(editing&&renewedTap&&!renOn){err.textContent='Pick the date you renewed it.';var rb=document.getElementById(idp+'-renewed-date-btn');if(rb)rb.focus();return;}
    var leadKeys=Object.keys(defs).filter(function(k){return leadSet.indexOf(k)>=0;});
    if(remind&&!leadKeys.length){err.textContent='Pick at least one time to be reminded.';return;}
    if(!leadKeys.length)leadKeys=['w1'];
    var it=editing;
    if(!it){it={id:L.pre+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36),name:name,at:Date.now()};c[L.key].push(it);}
    it.name=name;it.expires=expires;it.remind=remind;it.leads=leadKeys;it.lead=leadKeys[0];
    if(renOn){if(!Array.isArray(it.renewals))it.renewals=[];it.renewals.push({on:renOn,exp:expires});}
    store();finish((renOn&&!opts.closeOnSave)?'renew':'saved');
  });
  input.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();saveB.click();}});
  var other=el('button','yp-b-btn-delete',editing?'Remove':'Cancel');other.type='button';other.id=idp+(editing?'-remove':'-cancel');
  other.addEventListener('click',function(){if(editing){try{expCancel(editing.id);}catch(e){}c[L.key]=c[L.key].filter(function(t){return t.id!==editing.id;});store();}finish(editing?'removed':'cancel');});
  f.append(lab,input,dHead,dWrap);if(renewedTap)f.append(rdLab,rWrap);f.append(rRow,chips,err,saveB,other);
  if(editing&&Array.isArray(editing.renewals)&&editing.renewals.length){
    /* Last Renewed (latest only), then Renewal History (every one, oldest first); dates as on the date button (d Mon yyyy) */
    var ons=editing.renewals.map(function(r){return expParse(r&&r.on);}).filter(Boolean);
    if(ons.length){
      var last=el('div');last.id=idp+'-last-renewed';
      last.append(el('h4','yp-cr-sub','Last Renewed'),el('p','yp-cr-status',expFmt(ons[ons.length-1])));
      var hist=el('div');hist.id=idp+'-history';
      hist.appendChild(el('h4','yp-cr-sub','Renewal History'));
      ons.forEach(function(d){hist.appendChild(el('p','yp-cr-status','Last Renewed '+expFmt(d)));});
      f.append(last,hist);
    }
  }
  return f;
}
function refreshHeldFeed(){
  var feed=document.getElementById('yp-feed');
  if(feed)feed.dataset.key='';
  if(typeof ypRenderFeed==='function')ypRenderFeed();
  else if(typeof ypSyncFeed==='function')ypSyncFeed();
}
/* Career feed Tickets And Licences: tap a row to drop the shared Edit form under it. One row open at a time. */
function ypCareerHeldFeedRows(list,plural,id,kind){
  css();
  var L=LISTS[kind];
  var wrap=el('div');wrap.id=id;
  if(feedEdit&&!feedEdit.add&&(!L||!career()[feedEdit.key]||!career()[feedEdit.key].some(function(t){return t.id===feedEdit.id;})))feedEdit=null;
  /* Add A Ticket / Add A Licence: a blue link under the rows drops the same shared form, empty. */
  function addLink(){
    if(!L)return;
    var adding=!!(feedEdit&&feedEdit.add&&feedEdit.key===L.key);
    if(adding){var af=heldEditForm(L,null,{idp:L.idp+'-feed-add',id:L.idp+'-feed-add-form',host:document.body,closeOnSave:true,onDone:function(){feedEdit=null;refreshHeldFeed();}});wrap.appendChild(af);
      setTimeout(function(){if(af.isConnected&&af.scrollIntoView)af.scrollIntoView({block:'nearest'});},0);return;}
    var go=function(){feedEdit={add:true,key:L.key};refreshHeldFeed();};
    wrap.appendChild(typeof ypFeedLink==='function'?ypFeedLink('Add A '+L.one,L.idp+'-feed-add',go):(function(){var a=el('a','yp-link','Add A '+L.one);a.href='#';a.id=L.idp+'-feed-add';a.addEventListener('click',function(e){e.preventDefault();go();});return a;})());
  }
  if(!list.length){
    if(typeof ypCareerNote==='function')wrap.appendChild(ypCareerNote('No '+plural+' added yet.'));
    else wrap.appendChild(el('p','yp-feed-note','No '+plural+' added yet.'));
    addLink();
    return wrap;
  }
  list.forEach(function(t){
    var open=!!(feedEdit&&feedEdit.id===t.id);
    var row=typeof ypFeedRow==='function'?ypFeedRow({icon:'doc',tone:t.expired?'out':'in',k:t.name,sub:t.exp?(t.exp+(t.remind?', Remind Me On':'')):'No Expiry Date'}):el('div');
    row.setAttribute('role','button');row.tabIndex=0;row.dataset.tid=t.id;
    row.setAttribute('aria-expanded',open?'true':'false');
    row.setAttribute('aria-label','Edit '+t.name);
    function toggle(){feedEdit=open?null:{id:t.id,key:L.key};refreshHeldFeed();}
    row.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();toggle();});
    row.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle();}});
    wrap.appendChild(row);
    if(open){
      var raw=career()[L.key].find(function(x){return x.id===t.id;});
      var formId=L.idp+'-feed-edit';
      row.setAttribute('aria-controls',formId);
      var f=heldEditForm(L,raw,{idp:L.idp+'-feed',id:formId,host:document.body,closeOnSave:true,onDone:function(){feedEdit=null;refreshHeldFeed();}});
      wrap.appendChild(f);
      setTimeout(function(){if(f.isConnected&&f.scrollIntoView)f.scrollIntoView({block:'nearest'});},0);
    }
  });
  addLink();
  return wrap;
}
function heldSection(sec,L){
  var c=career(),items=c[L.key];
  sec.appendChild(el('h3','yp-cr-h',L.title));
  var list=el('div','yp-cr-tree');list.id=L.idp+'-list';
  if(!items.length&&ui[L.edit]==null)list.appendChild(el('p','yp-cr-hint','Add any '+L.plural+' you hold.'));
  items.forEach(function(t){
    if(ui[L.edit]===t.id)return;
    var b=row(t.name,{run:function(){ui.renewFrom=null;ui[L.edit]=t.id;render();}});b.dataset.tid=t.id;b.setAttribute('aria-label','Edit '+t.name);var sub=expSub(t);if(sub)b.querySelector('.yp-b-copy').appendChild(sub);
    if(!expCanRenew(t)){list.appendChild(b);return;}
    /* Renew on the right: the row becomes a div holding the Edit button and the Renew chip */
    var wrap=el('div','yp-b-item yp-b-row yp-cr-row yp-cr-row-renew');b.className='yp-cr-row-main';
    var rn=el('button','yp-b-chip','Renew');rn.type='button';rn.id=L.idp+'-row-renew-'+t.id;rn.setAttribute('aria-label','Renew '+t.name);
    rn.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();ui.renewFrom=t.id;ui[L.edit]=t.id;render();});
    wrap.append(b,rn);list.appendChild(wrap);
  });
  if(ui[L.edit]!=null){
    var editing=items.find(function(t){return t.id===ui[L.edit];});
    var f=heldEditForm(L,editing,{host:document.getElementById('yp-living')||document.body});
    list.appendChild(f);
    var input=f.querySelector('#'+L.idp+'-name');
    setTimeout(function(){if(!input||!input.isConnected)return;input.focus();if(f.scrollIntoView)f.scrollIntoView({block:'center'});},0);
  }else{
    var add=el('button','yp-b-add-in');add.type='button';add.id=L.idp+'-add';add.innerHTML='<span class="yp-b-plus">'+PLUS+'</span>Add Item';
    add.addEventListener('click',function(){ui[L.edit]='';render();});
    list.appendChild(add);
  }
  sec.appendChild(list);
}
function ticketSection(sec){heldSection(sec,LISTS.tickets);}
function licenceSection(sec){heldSection(sec,LISTS.licenses);}

/* Career Profile: a readout of what is saved, nothing more. */
function profNames(sec,L){
  var items=career()[L.key];
  sec.appendChild(el('h3','yp-cr-h',L.title));
  if(!items.length){sec.appendChild(el('p','yp-cr-hint','No '+L.plural+' added yet.'));return;}
  var list=el('div','yp-cr-tree');list.id='yp-prof-'+L.key;
  items.forEach(function(t){var b=row(t.name,{run:ypOpenTicketsLicences});b.dataset.tid=t.id;var sub=expSub(t);if(sub)b.querySelector('.yp-b-copy').appendChild(sub);list.appendChild(b);});
  sec.appendChild(list);
}
function profOcc(sec){
  var o=career().occupation;
  sec.appendChild(el('h3','yp-cr-h','Occupation'));
  if(o && o.kind==='list' && !OCC) loadOcc().then(function(){render();});
  if(o)sec.appendChild(occBox(o,ypOpenOccupation));
  else sec.appendChild(el('p','yp-cr-hint','No occupation saved yet.'));
}
function profTickets(sec){profNames(sec,LISTS.tickets);}
function profLicences(sec){profNames(sec,LISTS.licenses);}

var SCREENS={
  occ:{title:'Occupation',parts:[['yp-cr-occ',occSection]]},
  held:{title:'Tickets and Licences',parts:[['yp-cr-tickets',ticketSection],['yp-cr-licences',licenceSection]]},
  profile:{title:'Career Profile',parts:[['yp-prof-occ',profOcc],['yp-prof-tickets',profTickets],['yp-prof-licences',profLicences]]}
};

function render(){
  var body=document.getElementById('yp-cr-body');if(!body)return;
  var keep=body.scrollTop;
  var focusId=document.activeElement&&document.activeElement.id;
  body.replaceChildren();
  (SCREENS[ui.screen]||SCREENS.occ).parts.forEach(function(p){var s=el('section','yp-cr-sec');s.id=p[0];p[1](s);body.appendChild(s);});
  body.scrollTop=keep;
  if(focusId==='yp-occ-search'){var i=document.getElementById(focusId);if(i)i.focus();}
}

function css(){
  if(typeof ypBudgetInjectCss==='function'){try{ypBudgetInjectCss();}catch(e){}}
  if(document.getElementById('yp-career-css'))return;
  var s=document.createElement('style');s.id='yp-career-css';
  var P='#yp-living[data-yp-fin=career] ',F='#yp-feed ',W='.yp-wx ';
  var PF=function(){return [].slice.call(arguments).map(function(x){return P+x+','+F+x+','+W+x;}).join(',');};
  var PE=function(){return [].slice.call(arguments).map(function(x){return P+x+','+F+x;}).join(',');};
  s.textContent=[
    P+'.card{text-align:left}',
    P+'.card.yp-listing>.yp-card-head{flex:none}',
    P+'.yp-cr-sec{margin:0 0 6px}',
    P+'h3.yp-cr-h{margin:14px 0 8px;font:700 18px/1.25 Inter,system-ui,sans-serif;color:#14213d;letter-spacing:0}',
    P+'.yp-cr-sec:first-child h3.yp-cr-h{margin-top:4px}',
    PE('.yp-cr-sub')+'{display:block;margin:12px 0 4px;font:600 15px/1.3 Inter,system-ui,sans-serif;color:#14213d}',
    PF('p.yp-cr-hint')+'{margin:0 0 8px;font:500 14px/1.4 Inter,system-ui,sans-serif;color:#b8410a;text-align:left}',
    PF('p.yp-cr-status')+'{margin:6px 0 0;font-size:14.5px;line-height:1.35;color:#5a6780;text-align:left;min-height:0}',
    PF('p.yp-cr-status:empty')+'{display:none}',
    /* Same look as the suburb search field and its suggestions */
    PF('input.yp-cr-search')+'{display:block;width:100%;box-sizing:border-box;border-radius:14px;border:1px solid rgba(20,33,61,.12);background:#fff;padding:11px 14px;font:500 16px Inter,system-ui,sans-serif;color:#14213d;margin:0;-webkit-appearance:none;appearance:none}',
    PF('input.yp-cr-search:focus','input.yp-cr-search:focus-visible')+'{outline:none;border-color:#0a3a8c;box-shadow:0 0 0 4px rgba(10,58,140,.15)}',
    PF('.yp-cr-sugg')+'{text-align:left;margin-top:6px}',
    PF('.yp-cr-sugg:empty')+'{display:none}',
    PF('.yp-cr-sugg button','.yp-cr-own button')+'{display:block;width:100%;min-height:44px;margin:4px 0;text-align:left;border:0;border-radius:12px;background:#e7f0ff;color:#0a3a8c;font:600 15px Inter,system-ui,sans-serif;padding:8px 12px;cursor:pointer;touch-action:manipulation}',
    PF('.yp-cr-sugg button:hover','.yp-cr-sugg button.on')+'{background:#d4e4ff;color:#0a3a8c}',
    PF('.yp-cr-sugg button:active','.yp-cr-own button:active')+'{background:#c5d9fb;transform:scale(.98)}',
    PF('.yp-cr-own')+'{margin-top:8px}',
    PF('.yp-cr-own p.yp-cr-hint')+'{margin:0 0 4px}',
    P+'.yp-cr-tree{margin-top:4px}',
    P+'.yp-cr-row{align-items:center}',
    P+'.yp-cr-row .yp-b-copy strong{font-size:15px}',
    P+'.yp-cr-row .yp-cr-chev{transform:rotate(-90deg)}',
    P+'.yp-cr-back .yp-b-copy strong{font-weight:600;color:#0a3a8c}',
    P+'.yp-cr-row.yp-cr-on .yp-b-copy strong{font-weight:600;color:#0a3a8c}',
    P+'.yp-cr-tree>.yp-cr-row:first-child{border-top:0}',
    P+'.yp-cr-tree>div.yp-cr-row-renew{width:100%;box-sizing:border-box;min-height:48px;padding:8px 10px}',
    P+'.yp-cr-row-renew>.yp-cr-row-main{flex:1;min-width:0;display:flex;align-items:center;border:0;background:transparent;padding:0;margin:0;font-family:inherit;text-align:left;color:inherit;cursor:pointer;min-height:32px}',
    P+'.yp-cr-row-renew>.yp-b-chip{flex:none}',
    PE('.yp-cr-occ-head')+'{display:flex;align-items:baseline;justify-content:space-between;gap:12px}',
    P+'.yp-cr-occ-head h3.yp-cr-h{margin:14px 0 8px}',
    P+'.yp-cr-sec:first-child .yp-cr-occ-head h3.yp-cr-h{margin-top:4px}',
    P+'.yp-cr-occ-head .yp-link{flex:none;font-size:15px;font-weight:700;line-height:1.25;padding:8px 0 8px 12px}',
    P+'.yp-cr-chosen{position:relative;margin:0 0 8px;padding:10px 12px 22px}',
    P+'.yp-cr-chosen>b{white-space:normal;font-size:20px;line-height:1.2;margin:2px 0 4px}',
    P+'.yp-cr-chosen .bnote{font-size:12px;line-height:1.35}',
    P+'.yp-cr-chosen .yp-link{position:absolute;right:12px;bottom:8px;margin:0;font-size:12px;font-weight:700;line-height:1;text-decoration:underline}',
    PE('.yp-cr-edit')+'{padding:8px 0 0}',
    PE('.yp-cr-edit .yp-b-cta')+'{margin-top:10px}',
    /* Same 22px under the reminder buttons as Budget and Bills, only while they are showing */
    PE('.yp-cr-edit .yp-b-leads')+'{margin-bottom:22px}',
    /* Expiry Date button and Remind Me switch: same rule bodies as #sheet.yp-budget-sheet in yp-budget.js */
    PE('.yp-cr-edit .yp-b-date-btn')+'{-webkit-appearance:none;appearance:none;display:flex!important;align-items:center!important;justify-content:flex-start!important;width:100%;box-sizing:border-box;height:48px!important;min-height:48px!important;max-height:48px;margin:0!important;padding:0 14px!important;background:#f4f7fb!important;border:1px solid #dfe5ef!important;border-radius:16px!important;font:400 15px/1.2 Inter,system-ui,sans-serif!important;font-weight:400!important;color:#14213d;text-align:left;cursor:pointer;gap:0}',
    PE('.yp-cr-edit .yp-b-date-btn:focus','.yp-cr-edit .yp-b-date-btn:focus-visible')+'{outline:none;border-color:#0a3a8c!important}',
    PE('.yp-cr-edit .yp-b-date-txt')+'{display:block;line-height:1.2}',
    PE('.yp-cr-edit .yp-bill-date-empty .yp-b-date-txt')+'{color:#5a6780}',
    PE('.yp-cr-edit .yp-b-date input[type=hidden]')+'{display:none}',
    PE('.yp-cr-edit .yp-b-remind .switch')+'{position:relative;width:50px;height:30px;border-radius:15px;background:#d5dbe6;border:0;cursor:pointer;flex:none}',
    PE('.yp-cr-edit .yp-b-remind .switch::after')+'{content:"";position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 3px #0004;transition:left .2s}',
    PE('.yp-cr-edit .yp-b-remind .switch.on')+'{background:#0a3a8c}',
    PE('.yp-cr-edit .yp-b-remind .switch.on::after')+'{left:23px}',
    PE('.yp-cr-edit .yp-b-remind')+'{margin:10px 0 8px}',
    F+'.yp-career-held .yp-feed-lrow[role=button]{cursor:pointer}',
  ].join('\n');
  document.head.appendChild(s);
}

function shut(){var p=document.getElementById('yp-living');if(p&&p.dataset.ypFin==='career')p.remove();ui.ticketEdit=null;ui.licenceEdit=null;ui.renewFrom=null;if(typeof ypUseHome==='function')ypUseHome();}

function openCareer(screen){
  css();
  if(typeof ypExclusive==='function')ypExclusive('yp-living');
  if(typeof ypUseHome==='function')ypUseHome();
  ['yp-living','yp-property-menu','yp-section-menu','yp-soon'].forEach(function(id){var e=document.getElementById(id);if(e)e.remove();});
  document.documentElement.classList.remove('yp-menu-open');
  ui.screen=SCREENS[screen]?screen:'occ';ui.occOpen=null;ui.path=[];ui.ticketEdit=null;ui.licenceEdit=null;ui.renewFrom=null;career();
  var panel=el('div');panel.id='yp-living';panel.dataset.ypFin='career';panel.setAttribute('role','dialog');panel.setAttribute('aria-labelledby','yp-cr-title');
  var card=el('div','card yp-listing');card.addEventListener('click',function(e){e.stopPropagation();});
  card.appendChild(ypCardHeader({title:SCREENS[ui.screen].title,titleId:'yp-cr-title',id:'yp-cr-x',onClose:shut}));
  var body=el('div','yp-snap-body');body.id='yp-cr-body';card.appendChild(body);
  var close=el('button','yp-close','Close');close.type='button';close.id='yp-cr-close';close.addEventListener('click',function(e){e.preventDefault();shut();});card.appendChild(close);
  panel.appendChild(card);
  panel.addEventListener('click',function(e){if(e.target===panel)shut();});
  panel.addEventListener('keydown',function(e){if(e.key==='Escape'){e.preventDefault();shut();}});
  document.body.appendChild(panel);
  if(typeof ypFitWhereToScreen==='function')ypFitWhereToScreen(panel);
  render();
  loadOcc().then(function(){if(body.isConnected)render();});
  return panel;
}
function ypOpenOccupation(){return openCareer('occ');}
function ypOpenTicketsLicences(){return openCareer('held');}
function ypOpenCareerProfile(){return openCareer('profile');}

function ypOpenCareerMenu(anchor){
  var a=anchor||document.getElementById('menubtn');
  ypOpenNavMenu('Career',[
    {label:'Occupation',id:'yp-career-occupation',run:ypOpenOccupation},
    {label:'Tickets and Licences',id:'yp-career-held',run:ypOpenTicketsLicences},
    {label:'Career Profile',id:'yp-career-profile',run:ypOpenCareerProfile}
  ],a);
}


/* Career and Personal feed cards: the same occupation, tickets and licences the Career screens show */
function ypCareerFeedView(){
  var c=career(),o=c.occupation;
  if(o&&o.kind==='list'&&!OCC){
    loadOcc().then(function(){var f=document.getElementById('yp-feed');if(f)f.dataset.key='';if(typeof ypSyncFeed==='function')ypSyncFeed();});
  }
  function item(t){var x=expText(t.expires);return {id:t.id,name:t.name,exp:x,remind:!!(t.remind&&x),expired:/^Expired/.test(x)};}
  return {occ:o?{name:o.name||'',notes:occNotes(o)}:null,tickets:c.tickets.map(item),licences:c.licenses.map(item)};
}

window.ypOpenCareerMenu=ypOpenCareerMenu;
window.ypOpenOccupation=ypOpenOccupation;
window.ypOpenTicketsLicences=ypOpenTicketsLicences;
window.ypOpenCareerProfile=ypOpenCareerProfile;
window.ypCareerStore=career;
window.ypCareerFeedView=ypCareerFeedView;
window.ypCareerInjectCss=css;
window.ypCareerExpirySync=ypCareerExpirySync;
window.ypCareerExpiryFire=ypCareerExpiryFire;
window.ypCareerHeldFeedRows=ypCareerHeldFeedRows;
window.ypOccLoad=loadOcc;
window.ypOccMatches=occMatches;
window.ypOccSearchField=occSearchField;
})();
