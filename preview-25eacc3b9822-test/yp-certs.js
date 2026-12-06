/* Certificates: the player's real-life short courses and training certificates (for example First Aid, RSA),
 * shown as its own foldable section on the Career feed. Separate from Tickets And Licences.
 *
 * What it does
 *   Each certificate is a folded grey row (name, provider, completed, expiry). Tap a row to drop down the details with Edit and Delete.
 *   Add Certificate is always visible; there is no limit. Add and Edit share one form (Edit is pre-filled). Delete asks first.
 *   Newest Date Completed first. Expiry is optional; the No Expiry switch turns the expiry pickers off.
 *
 * Data
 *   localStorage key  yp.certs.v1   (same "yp.<name>.v1" style as yp.workExp.v1)
 *   value             {"v":1,"certs":[{id,name,provider,doneM,doneY,expM,expY,noExpiry}]}
 *   doneM/expM are 1-12, doneY/expY are four-digit years. expM/expY are 0 when there is no expiry date. Every string is trimmed and length-capped.
 *
 * API (window.ypCerts)
 *   mount(el, opts)   renders the list into el and returns {root, refresh, destroy}. opts.onChange(certs) runs after every save or delete.
 *   card()            the Career feed section (shared ypFeedSection fold). Same as window.ypCertsCard().
 *   certs()           the saved certificates, newest first.   key()   a short string that changes whenever they change (used in the feed key).
 *
 * Look: no styles of its own. It reuses the Work Experience classes (.yp-wx root, .yp-wx-* form, buttons and fold) and the Sim Property
 * classes (h3.yp-own-head-label, .yp-own-list, .yp-own-card, .yp-own-head, .yp-own-sub, .yp-own-go, .yp-own-id, .yp-own-meta).
 * Those .yp-wx rules are added to the page by yp-workexp.js; this file calls its exported ypWorkExp.css() (see css()). Only the summary mark is new.
 * All text is set with textContent. There is no innerHTML for user text.
 */
(function(){
'use strict';
var KEY='yp.certs.v1';
var MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
var CAP={name:100,provider:80};
var SUBTITLE='Training Certificates';
var uid=0;

/* ---------- data ---------- */
function clean(s,n){return String(s==null?'':s).replace(/\s+/g,' ').trim().slice(0,n);}
function int(v,lo,hi){v=Math.round(+v);return isFinite(v)&&v>=lo&&v<=hi?v:0;}
function norm(c){
  if(!c||typeof c!=='object')return null;
  var o={id:clean(c.id,40)||('ct'+Date.now().toString(36)+(uid++).toString(36)),name:clean(c.name,CAP.name),provider:clean(c.provider,CAP.provider),
    doneM:int(c.doneM,1,12),doneY:int(c.doneY,1950,2100),noExpiry:!!c.noExpiry};
  o.expM=o.noExpiry?0:int(c.expM,1,12);o.expY=o.noExpiry?0:int(c.expY,1950,2100);
  if(!o.expM||!o.expY){o.expM=0;o.expY=0;}
  return o.name&&o.doneM&&o.doneY?o:null;
}
function ord(m,y){return y*12+m;}
function sortCerts(a){
  return a.slice().sort(function(x,y){
    var d=ord(y.doneM,y.doneY)-ord(x.doneM,x.doneY);
    return d||(x.name<y.name?-1:x.name>y.name?1:0);
  });
}
function read(){
  var raw=null;try{raw=JSON.parse(localStorage.getItem(KEY)||'null');}catch(e){}
  var list=raw&&Array.isArray(raw.certs)?raw.certs:[];
  var seen={},out=[];
  list.forEach(function(c){var n=norm(c);if(n&&!seen[n.id]){seen[n.id]=1;out.push(n);}});
  return sortCerts(out);
}
function write(list){
  try{localStorage.setItem(KEY,JSON.stringify({v:1,certs:list.map(function(c){return norm(c);}).filter(Boolean)}));return true;}catch(e){return false;}
}
function mon(m,y){return MONTHS[m-1]+' '+y;}
function doneText(c){return 'Completed '+mon(c.doneM,c.doneY);}
function expText(c){
  if(c.noExpiry)return 'No Expiry';
  if(!c.expM||!c.expY)return '';
  var n=new Date();
  return (ord(c.expM,c.expY)<ord(n.getMonth()+1,n.getFullYear())?'Expired ':'Expires ')+mon(c.expM,c.expY);
}
function certs(){return read();}
function dataKey(){return read().map(function(c){return [c.id,c.name,c.provider,c.doneM,c.doneY,c.expM,c.expY,c.noExpiry?1:0].join('~');}).join('|');}

/* ---------- state kept across feed re-renders (the feed rebuilds its cards when game numbers change) ---------- */
var S={openId:'',mode:'list',editId:'',draft:null,error:'',confirmId:'',justId:''};

/* ---------- DOM helpers (textContent only) ---------- */
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
function btn(cls,text,fn){var b=el('button',cls,text);b.type='button';if(fn)b.addEventListener('click',fn);return b;}

/* The form, buttons and fold rules live in yp-workexp.js (scoped under .yp-wx); it exports css() for reuse. */
function css(){
  try{if(window.ypWorkExp&&typeof window.ypWorkExp.css==='function')window.ypWorkExp.css();}catch(e){}
}
/* a small certificate-and-ribbon mark for the section summary, same 48 box and brand colours as the other feed marks */
function addMark(){
  try{
    if(typeof YP_FEED_MARKS==='object'&&YP_FEED_MARKS&&!YP_FEED_MARKS.cert){
      YP_FEED_MARKS.cert='<rect x="4" y="7" width="40" height="29" rx="5" fill="#1557c0"/><rect x="9" y="12" width="30" height="3" rx="1.5" fill="#fff"/><rect x="9" y="19" width="19" height="2.4" rx="1.2" fill="#fff" opacity=".85"/><rect x="9" y="25" width="14" height="2.4" rx="1.2" fill="#fff" opacity=".85"/><path d="M30 34 26.5 44 32.5 40.8 38.5 44 35 34Z" fill="#0b2545"/><circle cx="32.5" cy="29" r="7.4" fill="#ff6a00"/><circle cx="32.5" cy="29" r="3.4" fill="#fff"/>';
    }
  }catch(e){}
}

/* ---------- list view ---------- */
function listView(ctx){
  var wrap=el('div','yp-wx-list');
  wrap.appendChild(el('h3','yp-own-head-label',SUBTITLE));
  var all=read();
  if(!all.length){wrap.appendChild(el('p','yp-wx-empty','No certificates added yet.'));}
  else{
    var list=el('div','yp-own-list');list.setAttribute('role','list');
    all.forEach(function(c){list.appendChild(item(ctx,c));});
    wrap.appendChild(list);
  }
  var add=btn('yp-wx-add','Add Certificate',function(){S.mode='form';S.editId='';S.draft=blank();S.error='';ctx.render();});
  add.id='yp-certs-add';
  wrap.appendChild(add);
  return wrap;
}
function item(ctx,c){
  var open=S.openId===c.id;
  var card=el('div','yp-own-card yp-wx-card yp-certs-item'+(open?' yp-wx-open':'')+(S.justId===c.id?' yp-wx-just':''));card.setAttribute('role','listitem');card.dataset.id=c.id;
  var hd=btn('yp-wx-hd',null,function(){S.openId=S.openId===c.id?'':c.id;S.confirmId='';S.justId='';ctx.render();});
  hd.setAttribute('aria-expanded',String(open));
  var head=el('div','yp-own-head');head.appendChild(el('span','yp-own-sub',c.name));
  var go=el('span','yp-own-go','\u203A');go.setAttribute('aria-hidden','true');head.appendChild(go);
  hd.appendChild(head);
  if(c.provider)hd.appendChild(el('p','yp-own-id',c.provider));
  hd.appendChild(el('p','yp-own-meta',doneText(c)));
  var ex=expText(c);if(ex)hd.appendChild(el('p','yp-own-meta',ex));
  card.appendChild(hd);
  var body=el('div','yp-wx-body');
  if(open){
    var p=el('p','yp-wx-where');p.appendChild(el('b',null,'Provider'));p.appendChild(document.createTextNode(' \u00B7 '+(c.provider||'Not Added')));body.appendChild(p);
    var d=el('p','yp-wx-where');d.appendChild(el('b',null,'Completed'));d.appendChild(document.createTextNode(' \u00B7 '+mon(c.doneM,c.doneY)));body.appendChild(d);
    var e=el('p','yp-wx-where');e.appendChild(el('b',null,'Expiry'));e.appendChild(document.createTextNode(' \u00B7 '+(ex?ex.replace(/^Expires /,'').replace(/^Expired /,'')+(/^Expired /.test(ex)?' (Expired)':''):'Not Added')));body.appendChild(e);
    if(S.confirmId===c.id){
      var cf=el('div','yp-wx-conf');cf.setAttribute('role','alertdialog');cf.setAttribute('aria-label','Delete This Certificate?');
      cf.appendChild(el('p',null,'Delete This Certificate?'));
      var row=el('div','yp-wx-acts');
      var yes=btn('yp-wx-b3','Delete',function(){remove(ctx,c.id);});yes.dataset.act='delete-yes';
      var no=btn('yp-wx-b2','Keep',function(){S.confirmId='';ctx.render();});no.dataset.act='delete-no';
      row.append(no,yes);cf.appendChild(row);body.appendChild(cf);
    }else{
      var acts=el('div','yp-wx-acts');
      var ed=btn('yp-wx-b2','Edit',function(){S.mode='form';S.editId=c.id;S.draft=toDraft(c);S.error='';ctx.render();});ed.dataset.act='edit';
      var del=btn('yp-wx-b3','Delete',function(){S.confirmId=c.id;ctx.render();});del.dataset.act='delete';
      acts.append(ed,del);body.appendChild(acts);
    }
  }
  card.appendChild(body);
  return card;
}

/* ---------- form (Add and Edit) ---------- */
function blank(){return {name:'',provider:'',doneM:0,doneY:0,expM:0,expY:0,noExpiry:false};}
function toDraft(c){return {name:c.name,provider:c.provider,doneM:c.doneM,doneY:c.doneY,expM:c.expM,expY:c.expY,noExpiry:c.noExpiry};}

function selectEl(id,label,from,to,val,kind,onPick){
  var s=el('select','yp-wx-sel');s.id=id;s.setAttribute('aria-label',label);
  var o0=el('option',null,kind==='m'?'Month':'Year');o0.value='0';s.appendChild(o0);
  if(kind==='m'){MONTHS.forEach(function(m,i){var o=el('option',null,m);o.value=String(i+1);s.appendChild(o);});}
  else{for(var y=from;y>=to;y--){var o=el('option',null,String(y));o.value=String(y);s.appendChild(o);}}
  s.value=String(val||0);
  s.addEventListener('change',function(){onPick(+s.value);});
  return s;
}
function field(id,label,key,ph){
  var f=el('div','yp-wx-f');var l=el('label','yp-wx-lab',label);l.htmlFor=id;f.appendChild(l);
  var i=el('input','yp-wx-in');i.id=id;i.type='text';i.maxLength=CAP[key];i.placeholder=ph;i.value=S.draft[key];i.autocomplete='off';i.enterKeyHint='next';
  i.setAttribute('autocapitalize','words');
  i.addEventListener('input',function(){S.draft[key]=i.value;});
  f.appendChild(i);return f;
}
function formView(ctx){
  var d=S.draft,editing=!!S.editId,now=new Date().getFullYear();
  var wrap=el('form','yp-wx-form');wrap.noValidate=true;wrap.addEventListener('submit',function(e){e.preventDefault();});
  wrap.appendChild(el('h3','yp-own-head-label',editing?'Edit Certificate':'Add Certificate'));
  wrap.appendChild(field('yp-certs-name','Certificate Name','name','e.g. First Aid'));
  wrap.appendChild(field('yp-certs-provider','Provider','provider','e.g. Training College'));
  var dates=el('div','yp-wx-dates');
  var dn=el('div');dn.appendChild(el('span','yp-wx-lab','Date Completed'));
  var dp=el('div','yp-wx-pair');
  dp.append(selectEl('yp-certs-done-m','Completed Month',0,0,d.doneM,'m',function(v){d.doneM=v;}),selectEl('yp-certs-done-y','Completed Year',now,1970,d.doneY,'y',function(v){d.doneY=v;}));
  dn.appendChild(dp);
  var ex=el('div');ex.appendChild(el('span','yp-wx-lab','Expiry Date (Optional)'));
  var ep=el('div','yp-wx-pair');
  var em=selectEl('yp-certs-exp-m','Expiry Month',0,0,d.expM,'m',function(v){d.expM=v;});
  var ey=selectEl('yp-certs-exp-y','Expiry Year',now+20,1970,d.expY,'y',function(v){d.expY=v;});
  em.disabled=ey.disabled=d.noExpiry;
  ep.append(em,ey);ex.appendChild(ep);
  dates.append(dn,ex);wrap.appendChild(dates);
  var tg=btn('yp-wx-tg',null,function(){d.noExpiry=!d.noExpiry;if(d.noExpiry){d.expM=0;d.expY=0;}ctx.render();});
  tg.id='yp-certs-noexp';tg.setAttribute('role','switch');tg.setAttribute('aria-checked',String(d.noExpiry));
  tg.appendChild(el('span',null,'No Expiry'));tg.appendChild(el('span','yp-wx-sw'));
  wrap.appendChild(tg);
  var err=el('p','yp-wx-err',S.error);err.id='yp-certs-error';err.setAttribute('role','status');err.setAttribute('aria-live','polite');wrap.appendChild(err);
  var foot=el('div','yp-wx-foot');
  var cancel=btn('yp-wx-cancel','Cancel',function(){S.mode='list';S.editId='';S.draft=null;S.error='';ctx.render();});cancel.id='yp-certs-cancel';
  var save=btn('yp-wx-save','Save',function(){save1(ctx);});save.id='yp-certs-save';
  foot.append(cancel,save);wrap.appendChild(foot);
  return wrap;
}
function validate(d){
  if(!clean(d.name,CAP.name))return 'Add A Certificate Name.';
  if(!d.doneM||!d.doneY)return 'Choose A Month And Year Completed.';
  if(!d.noExpiry){
    if(!!d.expM!==!!d.expY)return 'Choose Both An Expiry Month And Year, Or Leave Both Empty.';
    if(d.expM&&ord(d.expM,d.expY)<ord(d.doneM,d.doneY))return 'The Expiry Date Is Before The Date Completed.';
  }
  return '';
}
function save1(ctx){
  var d=S.draft,msg=validate(d);
  if(msg){S.error=msg;ctx.render(function(){var e=document.getElementById('yp-certs-error');if(e&&e.scrollIntoView)e.scrollIntoView({block:'nearest'});});return;}
  var all=read(),n=norm({id:S.editId||'',name:d.name,provider:d.provider,doneM:d.doneM,doneY:d.doneY,expM:d.expM,expY:d.expY,noExpiry:d.noExpiry});
  if(!n){S.error='Something Is Missing. Check The Form.';ctx.render();return;}
  if(S.editId){all=all.map(function(c){return c.id===S.editId?n:c;});}else{all.push(n);}
  if(!write(all)){S.error='This Could Not Be Saved On This Device.';ctx.render();return;}
  S.mode='list';S.editId='';S.draft=null;S.error='';S.openId='';S.justId=n.id;
  ctx.changed();
}
function remove(ctx,id){
  write(read().filter(function(c){return c.id!==id;}));
  S.openId='';S.confirmId='';S.justId='';
  ctx.changed();
}

/* ---------- mount ---------- */
function mount(host,opts){
  opts=opts||{};css();addMark();
  var root=el('div','yp-wx yp-certs');root.id=opts.id||'yp-certs';
  host.appendChild(root);
  var ctx={
    render:function(after){
      root.replaceChildren(S.mode==='form'&&S.draft?formView(ctx):listView(ctx));
      if(typeof after==='function')after();
    },
    changed:function(){
      try{if(typeof opts.onChange==='function')opts.onChange(read());}catch(e){}
      /* inside the Career feed, rebuild the cards so the summary row shows the new count; elsewhere just redraw */
      var feed=root.closest&&root.closest('#yp-feed');
      if(feed&&typeof ypRenderFeed==='function'){try{feed.dataset.key='';ypRenderFeed();return;}catch(e){}}
      ctx.render();
    }
  };
  ctx.render();
  return {root:root,refresh:function(){ctx.render();},destroy:function(){if(root.parentNode)root.parentNode.removeChild(root);}};
}

/* ---------- Career feed section, built with the shared ypFeedSection the same way Sim Property and Work Experience are ---------- */
function card(){
  css();addMark();
  var c=el('section','yp-week-card');c.id='yp-career-certs';c.setAttribute('aria-label','Certificates');
  c.appendChild(el('h2','yp-week-title','Certificates'));
  mount(c,{id:'yp-certs-feed'});
  var all=read();
  var sub=ypFeedSubLine('Latest',all.length?all[0].name:'None');
  return ypFeedSection(c,'career-certs',{sum:ypFeedSummary({mark:'cert',label:'Officially Verified',big:String(all.length),sub:sub})});
}

window.ypCerts={mount:mount,card:card,certs:certs,key:dataKey,KEY:KEY};
window.ypCertsCard=card;
window.ypCertsKey=dataKey;
})();
