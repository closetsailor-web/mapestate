/* Your Plot — Reality > Career > Occupation.
 * Occupation list and industry divisions are bundled files (data/career/*.json), fetched once like the
 * suburb list. Search is over the bundled occupation names only. Nothing is sent anywhere.
 * Save fields (in G, persisted by save()):
 *   G.career.occupation  {kind:'list',code,name,chain:[{level,code,name} x5]} or {kind:'suggestion',name}
 *   G.career.industry    {kind:'list',code,name,chain:[{level:'Division',code,name}]}
 *                        or {kind:'suggestion',name}  (typed own industry, this device only)
 *   G.career.tickets     [{id,name,at}]  player-typed only
 *   G.career.licenses    [{id,name,at}]  player-typed only
 * A typed occupation is kept as a suggestion on this device only. It is never added to the list. */
(function(){
'use strict';
var OCC=null,OCC_LOADING=null,IND=null,IND_LOADING=null;
var ui={screen:'occ',occOpen:null,indOpen:null,path:[],ticketEdit:null,licenceEdit:null};

function career(){
  if(typeof G==='undefined'||!G)return {occupation:null,industry:null,tickets:[],licenses:[]};
  if(!G.career||typeof G.career!=='object')G.career={occupation:null,industry:null,tickets:[],licenses:[]};
  if(!Array.isArray(G.career.tickets))G.career.tickets=[];
  if(!Array.isArray(G.career.licenses))G.career.licenses=[];
  if(!('occupation' in G.career))G.career.occupation=null;
  if(!('industry' in G.career))G.career.industry=null;
  return G.career;
}
function store(){try{if(typeof save==='function')save();}catch(e){}}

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
function loadInd(){
  if(IND)return Promise.resolve(IND);if(IND_LOADING)return IND_LOADING;
  IND_LOADING=fetch('data/career/industries.json').then(function(r){return r.ok?r.json():null;}).then(function(o){
    if(!o||!Array.isArray(o.d))throw new Error('no list');
    var by={};o.d.forEach(function(d){by[d[0]]={code:d[0],name:d[1]};});
    IND={list:o.d.map(function(d){return by[d[0]];}),by:by,shares:o.s||{}};return IND;
  }).catch(function(){IND_LOADING=null;return null;});
  return IND_LOADING;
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
function pickInd(code){
  var d=IND&&IND.by[code];if(!d)return;
  career().industry={kind:'list',code:d.code,name:d.name,chain:[{level:'Division',code:d.code,name:d.name}],at:Date.now()};
  store();ui.indOpen=false;render();
}
function suggestInd(text){
  var name=String(text||'').replace(/\s+/g,' ').trim().slice(0,100);if(name.length<2)return;
  career().industry={kind:'suggestion',name:name,at:Date.now()};
  store();ui.indOpen=false;render();
}
function indMatches(text){
  var q=key(text);if(q.length<2||!IND)return [];
  var out=[];
  IND.list.forEach(function(d){var k=key(d.name),r=-1;if(k===q)r=0;else if(k.indexOf(q)===0)r=1;else if(k.split(' ').some(function(w){return w.indexOf(q)===0;}))r=2;if(r>=0)out.push({d:d,r:r});});
  out.sort(function(a,b){return a.r-b.r||a.d.name.localeCompare(b.d.name);});
  return out.slice(0,8).map(function(x){return x.d;});
}
function indSuggestions(){
  var o=career().occupation;if(!IND||!o||o.kind!=='list')return [];
  var s=IND.shares[o.code]||[];
  return s.slice(0,8).map(function(x){return IND.by[x[0]];}).filter(Boolean);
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

function occSearch(host){
  var wrap=el('div','yp-cr-searchwrap');
  var input=el('input','yp-cr-search');input.id='yp-occ-search';input.type='text';input.maxLength=100;input.autocomplete='off';input.setAttribute('autocorrect','off');input.setAttribute('autocapitalize','words');input.spellcheck=false;input.enterKeyHint='search';
  input.placeholder='Search your occupation';input.setAttribute('aria-label','Search your occupation');input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');input.setAttribute('aria-controls','yp-occ-suggestions');input.setAttribute('aria-expanded','false');
  var box=el('div','yp-cr-sugg');box.id='yp-occ-suggestions';box.setAttribute('role','listbox');box.setAttribute('aria-label','Occupation suggestions');
  var status=el('p','yp-cr-status');status.id='yp-occ-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  var own=el('div','yp-cr-own');own.id='yp-occ-own';own.hidden=true;
  var items=[],active=-1;
  function paint(){[].forEach.call(box.children,function(b,i){b.classList.toggle('on',i===active);b.setAttribute('aria-selected',i===active?'true':'false');});}
  function run(){
    var text=input.value.trim();active=-1;items=occMatches(text);box.replaceChildren();own.hidden=true;own.replaceChildren();
    items.forEach(function(n,i){var b=el('button',null,n.name);b.type='button';b.id='yp-occ-opt-'+i;b.setAttribute('role','option');b.dataset.code=n.code;b.addEventListener('click',function(){pickOcc(n.code);});box.appendChild(b);});
    input.setAttribute('aria-expanded',items.length?'true':'false');
    if(text.length<2){status.textContent=text?'Keep typing…':'';return;}
    if(!OCC){status.textContent='Loading…';return;}
    if(items.length){status.textContent='';return;}
    status.textContent='No matching occupation.';
    var hint=el('p','yp-cr-hint','Can\u2019t find it? Save what you typed as your own occupation.');
    var b=el('button',null,'Save \u201c'+text.slice(0,100)+'\u201d');b.type='button';b.id='yp-occ-save-own';b.addEventListener('click',function(){suggestOcc(input.value);});
    own.append(hint,b);own.hidden=false;
  }
  input.addEventListener('input',run);
  input.addEventListener('keydown',function(e){
    if((e.key==='ArrowDown'||e.key==='ArrowUp')&&items.length){e.preventDefault();active=e.key==='ArrowDown'?(active+1)%items.length:(active-1+items.length)%items.length;paint();return;}
    if(e.key==='Enter'&&items.length){e.preventDefault();pickOcc(items[active>=0?active:0].code);}
  });
  wrap.append(input,box,status,own);host.appendChild(wrap);
  if(!OCC)loadOcc().then(function(){if(input.isConnected&&input.value.trim())run();});
}

/* Same field and no-match own entry as the occupation search, over the industry list only. */
function indSearch(host){
  var wrap=el('div','yp-cr-searchwrap');
  var input=el('input','yp-cr-search');input.id='yp-ind-search';input.type='text';input.maxLength=100;input.autocomplete='off';input.setAttribute('autocorrect','off');input.setAttribute('autocapitalize','words');input.spellcheck=false;input.enterKeyHint='search';
  input.placeholder='Search your industry';input.setAttribute('aria-label','Search your industry');input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');input.setAttribute('aria-controls','yp-ind-matches');input.setAttribute('aria-expanded','false');
  var box=el('div','yp-cr-sugg');box.id='yp-ind-matches';box.setAttribute('role','listbox');box.setAttribute('aria-label','Industry suggestions');
  var status=el('p','yp-cr-status');status.id='yp-ind-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  var own=el('div','yp-cr-own');own.id='yp-ind-own';own.hidden=true;
  var items=[],active=-1;
  function paint(){[].forEach.call(box.children,function(b,i){b.classList.toggle('on',i===active);b.setAttribute('aria-selected',i===active?'true':'false');});}
  function run(){
    var text=input.value.trim();active=-1;items=indMatches(text);box.replaceChildren();own.hidden=true;own.replaceChildren();
    items.forEach(function(d,i){var b=el('button',null,d.name);b.type='button';b.id='yp-ind-opt-'+i;b.setAttribute('role','option');b.dataset.code=d.code;b.addEventListener('click',function(){pickInd(d.code);});box.appendChild(b);});
    input.setAttribute('aria-expanded',items.length?'true':'false');
    if(text.length<2){status.textContent=text?'Keep typing\u2026':'';return;}
    if(!IND){status.textContent='Loading\u2026';return;}
    if(items.length){status.textContent='';return;}
    status.textContent='No matching industry.';
    var hint=el('p','yp-cr-hint','Can\u2019t find it? Save what you typed as your own industry.');
    var b=el('button',null,'Save \u201c'+text.slice(0,100)+'\u201d');b.type='button';b.id='yp-ind-save-own';b.addEventListener('click',function(){suggestInd(input.value);});
    own.append(hint,b);own.hidden=false;
  }
  input.addEventListener('input',run);
  input.addEventListener('keydown',function(e){
    if((e.key==='ArrowDown'||e.key==='ArrowUp')&&items.length){e.preventDefault();active=e.key==='ArrowDown'?(active+1)%items.length:(active-1+items.length)%items.length;paint();return;}
    if(e.key==='Enter'&&items.length){e.preventDefault();pickInd(items[active>=0?active:0].code);}
  });
  wrap.append(input,box,status,own);host.appendChild(wrap);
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

function occBox(o,onChange){
  var notes=o.kind==='list'?(o.chain||[]).slice(0,-1).map(function(x){return x.name;}):['Your own entry'];
  var n=o.kind==='list'&&OCC&&OCC.by[o.code];
  if(n&&n.overview) notes=[n.overview].concat(notes);
  return chosenBox('Your Occupation',o.name,notes,'occOpen',onChange);
}
function indBox(d,onChange){
  return chosenBox('Your Industry',d.name,d.kind==='suggestion'?['Your own entry']:null,'indOpen',onChange);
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

function indSection(sec){
  var c=career(),d=c.industry;
  sec.appendChild(el('h3','yp-cr-h','Industry'));
  if(d)sec.appendChild(indBox(d,true));
  var open=d?!!ui.indOpen:true;if(!open)return;
  if(!IND){sec.appendChild(el('p','yp-cr-status','Loading…'));return;}
  indSearch(sec);
  var sug=indSuggestions();
  if(sug.length){
    sec.appendChild(el('h4','yp-cr-sub','Suggested for Your Occupation'));
    var s=el('div','yp-cr-sugg yp-cr-indsugg');s.id='yp-ind-suggestions';
    sug.forEach(function(x){var b=el('button',d&&d.code===x.code?'on':null,x.name);b.type='button';b.dataset.code=x.code;b.addEventListener('click',function(){pickInd(x.code);});s.appendChild(b);});
    sec.appendChild(s);
  }
  sec.appendChild(el('h4','yp-cr-sub','All Industries'));
  var list=el('div','yp-cr-tree');list.id='yp-ind-list';
  IND.list.forEach(function(x){var b=row(x.name,{on:d&&d.code===x.code,run:function(){pickInd(x.code);}});b.dataset.code=x.code;list.appendChild(b);});
  sec.appendChild(list);
}

var LISTS={
  tickets:{key:'tickets',edit:'ticketEdit',idp:'yp-ticket',title:'Tickets',one:'Ticket',noun:'ticket',plural:'tickets',pre:'t'},
  licenses:{key:'licenses',edit:'licenceEdit',idp:'yp-licence',title:'Licences',one:'Licence',noun:'licence',plural:'licences',pre:'l'}
};
function heldSection(sec,L){
  var c=career(),items=c[L.key];
  sec.appendChild(el('h3','yp-cr-h',L.title));
  var list=el('div','yp-cr-tree');list.id=L.idp+'-list';
  if(!items.length&&ui[L.edit]==null)list.appendChild(el('p','yp-cr-hint','Add any '+L.plural+' you hold.'));
  items.forEach(function(t){if(ui[L.edit]===t.id)return;var b=row(t.name,{run:function(){ui[L.edit]=t.id;render();}});b.dataset.tid=t.id;b.setAttribute('aria-label','Edit '+t.name);list.appendChild(b);});
  if(ui[L.edit]!=null){
    var editing=items.find(function(t){return t.id===ui[L.edit];});
    var f=el('div','yp-cr-edit');
    var lab=el('label','yp-cr-sub',(editing?'Edit ':'Add ')+L.one);lab.htmlFor=L.idp+'-name';
    var input=el('input','yp-cr-search');input.id=L.idp+'-name';input.type='text';input.maxLength=80;input.autocomplete='off';input.setAttribute('autocapitalize','words');input.placeholder=L.one+' name';input.value=editing?editing.name:'';
    var err=el('p','yp-cr-status');err.id=L.idp+'-err';
    var saveB=el('button','yp-b-cta','Save');saveB.type='button';saveB.id=L.idp+'-save';
    saveB.addEventListener('click',function(){
      var name=input.value.replace(/\s+/g,' ').trim().slice(0,80);
      if(name.length<2){err.textContent='Type a name first.';return;}
      if(c[L.key].some(function(t){return t.id!==ui[L.edit]&&key(t.name)===key(name);})){err.textContent='That one is already on your list.';return;}
      if(editing)editing.name=name;else c[L.key].push({id:L.pre+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36),name:name,at:Date.now()});
      store();ui[L.edit]=null;render();
    });
    input.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();saveB.click();}});
    var other=el('button','yp-b-btn-delete',editing?'Remove':'Cancel');other.type='button';other.id=L.idp+(editing?'-remove':'-cancel');
    other.addEventListener('click',function(){if(editing){c[L.key]=c[L.key].filter(function(t){return t.id!==editing.id;});store();}ui[L.edit]=null;render();});
    f.append(lab,input,err,saveB,other);list.appendChild(f);
    setTimeout(function(){if(!input.isConnected)return;input.focus();if(f.scrollIntoView)f.scrollIntoView({block:'center'});},0);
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
  items.forEach(function(t){var b=row(t.name,{run:ypOpenTicketsLicences});b.dataset.tid=t.id;list.appendChild(b);});
  sec.appendChild(list);
}
function profOcc(sec){
  var o=career().occupation;
  sec.appendChild(el('h3','yp-cr-h','Occupation'));
  if(o && o.kind==='list' && !OCC) loadOcc().then(function(){render();});
  if(o)sec.appendChild(occBox(o,ypOpenOccupation));
  else sec.appendChild(el('p','yp-cr-hint','No occupation saved yet.'));
}
function profInd(sec){
  var d=career().industry;
  sec.appendChild(el('h3','yp-cr-h','Industry'));
  if(d)sec.appendChild(indBox(d,ypOpenOccupation));
  else sec.appendChild(el('p','yp-cr-hint','No industry saved yet.'));
}
function profTickets(sec){profNames(sec,LISTS.tickets);}
function profLicences(sec){profNames(sec,LISTS.licenses);}

var SCREENS={
  occ:{title:'Current Occupation',parts:[['yp-cr-occ',occSection],['yp-cr-ind',indSection]]},
  held:{title:'Tickets and Licences',parts:[['yp-cr-tickets',ticketSection],['yp-cr-licences',licenceSection]]},
  profile:{title:'Career Profile',parts:[['yp-prof-occ',profOcc],['yp-prof-ind',profInd],['yp-prof-tickets',profTickets],['yp-prof-licences',profLicences]]}
};

function render(){
  var body=document.getElementById('yp-cr-body');if(!body)return;
  var keep=body.scrollTop;
  var focusId=document.activeElement&&document.activeElement.id;
  body.replaceChildren();
  (SCREENS[ui.screen]||SCREENS.occ).parts.forEach(function(p){var s=el('section','yp-cr-sec');s.id=p[0];p[1](s);body.appendChild(s);});
  body.scrollTop=keep;
  if(focusId==='yp-occ-search'||focusId==='yp-ind-search'){var i=document.getElementById(focusId);if(i)i.focus();}
}

function css(){
  if(typeof ypBudgetInjectCss==='function'){try{ypBudgetInjectCss();}catch(e){}}
  if(document.getElementById('yp-career-css'))return;
  var s=document.createElement('style');s.id='yp-career-css';
  var P='#yp-living[data-yp-fin=career] ';
  s.textContent=[
    P+'.card{text-align:left}',
    P+'.card.yp-listing>.yp-card-head{flex:none}',
    P+'.yp-cr-sec{margin:0 0 6px}',
    P+'h3.yp-cr-h{margin:14px 0 8px;font:700 18px/1.25 Inter,system-ui,sans-serif;color:#14213d;letter-spacing:0}',
    P+'.yp-cr-sec:first-child h3.yp-cr-h{margin-top:4px}',
    P+'.yp-cr-sub{display:block;margin:12px 0 4px;font:600 15px/1.3 Inter,system-ui,sans-serif;color:#14213d}',
    P+'p.yp-cr-hint{margin:0 0 8px;font:500 14px/1.4 Inter,system-ui,sans-serif;color:#b8410a;text-align:left}',
    P+'p.yp-cr-status{margin:6px 0 0;font-size:14.5px;line-height:1.35;color:#5a6780;text-align:left;min-height:0}',
    P+'p.yp-cr-status:empty{display:none}',
    /* Same look as the suburb search field and its suggestions */
    P+'input.yp-cr-search{display:block;width:100%;box-sizing:border-box;border-radius:14px;border:1px solid rgba(20,33,61,.12);background:#fff;padding:11px 14px;font:500 16px Inter,system-ui,sans-serif;color:#14213d;margin:0;-webkit-appearance:none;appearance:none}',
    P+'input.yp-cr-search:focus,'+P+'input.yp-cr-search:focus-visible{outline:none;border-color:#0a3a8c;box-shadow:0 0 0 4px rgba(10,58,140,.15)}',
    P+'.yp-cr-sugg{text-align:left;margin-top:6px}',
    P+'.yp-cr-sugg:empty{display:none}',
    P+'.yp-cr-sugg button,'+P+'.yp-cr-own button{display:block;width:100%;min-height:44px;margin:4px 0;text-align:left;border:0;border-radius:12px;background:#e7f0ff;color:#0a3a8c;font:600 15px Inter,system-ui,sans-serif;padding:8px 12px;cursor:pointer;touch-action:manipulation}',
    P+'.yp-cr-sugg button:hover,'+P+'.yp-cr-sugg button.on{background:#d4e4ff;color:#0a3a8c}',
    P+'.yp-cr-sugg button:active,'+P+'.yp-cr-own button:active{background:#c5d9fb;transform:scale(.98)}',
    P+'.yp-cr-own{margin-top:8px}',
    P+'.yp-cr-own p.yp-cr-hint{margin:0 0 4px}',
    P+'.yp-cr-tree{margin-top:4px}',
    P+'.yp-cr-row{align-items:center}',
    P+'.yp-cr-row .yp-b-copy strong{font-size:15px}',
    P+'.yp-cr-row .yp-cr-chev{transform:rotate(-90deg)}',
    P+'.yp-cr-back .yp-b-copy strong{font-weight:600;color:#0a3a8c}',
    P+'.yp-cr-row.yp-cr-on .yp-b-copy strong{font-weight:600;color:#0a3a8c}',
    P+'.yp-cr-tree>.yp-cr-row:first-child{border-top:0}',
    P+'.yp-cr-occ-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px}',
    P+'.yp-cr-occ-head h3.yp-cr-h{margin:14px 0 8px}',
    P+'.yp-cr-sec:first-child .yp-cr-occ-head h3.yp-cr-h{margin-top:4px}',
    P+'.yp-cr-occ-head .yp-link{flex:none;font-size:15px;font-weight:700;line-height:1.25;padding:8px 0 8px 12px}',
    P+'.yp-cr-chosen{position:relative;margin:0 0 8px;padding:10px 12px 22px}',
    P+'.yp-cr-chosen>b{white-space:normal;font-size:20px;line-height:1.2;margin:2px 0 4px}',
    P+'.yp-cr-chosen .bnote{font-size:12px;line-height:1.35}',
    P+'.yp-cr-chosen .yp-link{position:absolute;right:12px;bottom:8px;margin:0;font-size:12px;font-weight:700;line-height:1;text-decoration:underline}',
    P+'.yp-cr-edit{padding:8px 0 0}',
    P+'.yp-cr-edit .yp-b-cta{margin-top:10px}',
  ].join('\n');
  document.head.appendChild(s);
}

function shut(){var p=document.getElementById('yp-living');if(p&&p.dataset.ypFin==='career')p.remove();ui.ticketEdit=null;ui.licenceEdit=null;if(typeof ypUseHome==='function')ypUseHome();}

function openCareer(screen){
  css();
  if(typeof ypExclusive==='function')ypExclusive('yp-living');
  if(typeof ypUseHome==='function')ypUseHome();
  ['yp-living','yp-property-menu','yp-section-menu','yp-soon'].forEach(function(id){var e=document.getElementById(id);if(e)e.remove();});
  document.documentElement.classList.remove('yp-menu-open');
  ui.screen=SCREENS[screen]?screen:'occ';ui.occOpen=null;ui.indOpen=null;ui.path=[];ui.ticketEdit=null;ui.licenceEdit=null;career();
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
  Promise.all([loadOcc(),loadInd()]).then(function(){if(body.isConnected)render();});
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

window.ypOpenCareerMenu=ypOpenCareerMenu;
window.ypOpenOccupation=ypOpenOccupation;
window.ypOpenTicketsLicences=ypOpenTicketsLicences;
window.ypOpenCareerProfile=ypOpenCareerProfile;
window.ypCareerStore=career;
})();
