/* Education: the player's real-life study history, shown as a vertical timeline under Work Experience.
 *
 * What it does
 *   Each qualification is a folded row (qualification, place of study, level and year). Tap a row to drop down Level,
 *   Place Of Study, Year Finished, Edit and Delete. Add Education is always visible; there is no limit on entries.
 *   Add and Edit share one form (Edit is pre-filled). Delete asks first. Still Studying first, then newest year first;
 *   a Still Studying entry's dot is orange and its row shows Still Studying instead of a year.
 *
 * Data
 *   localStorage key  yp.education.v1   (same "yp.<name>.v1" style as yp.workExp.v1)
 *   value             {"v":1,"items":[{id,qual,level,place,year,studying}]}
 *   level is one of LEVELS, year is a four-digit year (0 when studying is true). A save with no such key loads as an empty list.
 *   Every string is trimmed and length-capped when read and when saved.
 *
 * API (window.ypEducation)
 *   mount(el, opts)   renders the timeline into el and returns {root, refresh, destroy}. opts.onChange(items) runs after every save or delete.
 *   card()            the Career feed section: the shared ypFeedSection fold (blue title, summary row) around mount(). Same as window.ypEducationCard().
 *   items()           the saved entries.   key()   a short string that changes whenever the saved entries change (used in the feed key).
 *
 * Look: the same classes as Work Experience (h3.yp-own-head-label, .yp-own-list, .yp-own-card, .yp-own-head, .yp-own-sub, .yp-own-go,
 * .yp-own-id, .yp-own-meta and the .yp-wx-* rail, form and button classes, which yp-workexp.js adds). This file adds no styles of its own.
 * All text is set with textContent. There is no innerHTML for user text.
 */
(function(){
'use strict';
var KEY='yp.education.v1';
var LEVELS=['High School','Certificate I','Certificate II','Certificate III','Certificate IV','Diploma','Advanced Diploma','Bachelor Degree','Graduate Certificate','Graduate Diploma','Masters Degree','Doctorate'];
var CAP={qual:100,place:80};
var SUBTITLE='Study History';
var STILL='Still Studying';
var uid=0;

/* ---------- data ---------- */
function clean(s,n){return String(s==null?'':s).replace(/\s+/g,' ').trim().slice(0,n);}
function int(v,lo,hi){v=Math.round(+v);return isFinite(v)&&v>=lo&&v<=hi?v:0;}
function norm(j){
  if(!j||typeof j!=='object')return null;
  var o={id:clean(j.id,40)||('ed'+Date.now().toString(36)+(uid++).toString(36)),qual:clean(j.qual,CAP.qual),level:LEVELS.indexOf(j.level)>=0?j.level:'',
    place:clean(j.place,CAP.place),studying:!!j.studying};
  o.year=o.studying?0:int(j.year,1950,2100);
  return o.qual&&o.level&&(o.studying||o.year)?o:null;
}
function sortItems(a){
  return a.slice().sort(function(x,y){
    if(x.studying!==y.studying)return x.studying?-1:1;
    if(x.year!==y.year)return y.year-x.year;
    return LEVELS.indexOf(y.level)-LEVELS.indexOf(x.level);
  });
}
function read(){
  var raw=null;try{raw=JSON.parse(localStorage.getItem(KEY)||'null');}catch(e){}
  var list=raw&&Array.isArray(raw.items)?raw.items:[];
  var seen={},out=[];
  list.forEach(function(j){var n=norm(j);if(n&&!seen[n.id]){seen[n.id]=1;out.push(n);}});
  return sortItems(out);
}
function write(list){
  try{localStorage.setItem(KEY,JSON.stringify({v:1,items:list.map(function(j){return norm(j);}).filter(Boolean)}));return true;}catch(e){return false;}
}
function yearText(j){return j.studying?STILL:String(j.year);}
function items(){return read();}
function dataKey(){return read().map(function(j){return [j.id,j.qual,j.level,j.place,j.studying?1:0,j.year].join('~');}).join('|');}

/* ---------- state kept across feed re-renders (the feed rebuilds its cards when game numbers change) ---------- */
var S={openId:'',mode:'list',editId:'',draft:null,error:'',confirmId:'',justId:''};

/* ---------- DOM helpers (textContent only) ---------- */
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
function btn(cls,text,fn){var b=el('button',cls,text);b.type='button';if(fn)b.addEventListener('click',fn);return b;}

/* the Work Experience styles carry everything this section needs; make sure they are in the page */
function css(){
  try{if(window.ypWorkExp&&typeof window.ypWorkExp.css==='function')window.ypWorkExp.css();}catch(e){}
}

/* a small graduation-cap mark for the section summary, same 48 box and brand colours as the other feed marks */
function addMark(){
  try{
    if(typeof YP_FEED_MARKS==='object'&&YP_FEED_MARKS&&!YP_FEED_MARKS.edu){
      YP_FEED_MARKS.edu='<path d="M24 8 3 19l21 11 21-11Z" fill="#0b2545"/><path d="M12 26v8c0 3.4 5.4 6.5 12 6.5s12-3.1 12-6.5v-8L24 32Z" fill="#1557c0"/><path d="M42 21.5V33" fill="none" stroke="#ff6a00" stroke-width="2.6" stroke-linecap="round"/><circle cx="42" cy="35.5" r="3" fill="#ff6a00"/>';
    }
  }catch(e){}
}

/* ---------- list view ---------- */
function listView(ctx){
  var wrap=el('div','yp-wx-list');
  wrap.appendChild(el('h3','yp-own-head-label',SUBTITLE));
  var all=read();
  if(!all.length){wrap.appendChild(el('p','yp-wx-empty','No education added yet.'));}
  else{
    var list=el('div','yp-own-list yp-wx-timeline');list.setAttribute('role','list');
    all.forEach(function(j){list.appendChild(item(ctx,j));});
    wrap.appendChild(list);
  }
  var add=btn('yp-wx-add','Add Education',function(){S.mode='form';S.editId='';S.draft=blank();S.error='';ctx.render();});
  add.id='yp-edu-add';
  wrap.appendChild(add);
  return wrap;
}
function row(label,value){
  var p=el('p','yp-wx-where');p.appendChild(el('b',null,label));p.appendChild(document.createTextNode(' \u00B7 '+value));return p;
}
function item(ctx,j){
  var open=S.openId===j.id;
  var it=el('div','yp-wx-item'+(j.studying?' yp-wx-current':'')+(open?' yp-wx-open':''));it.setAttribute('role','listitem');it.dataset.id=j.id;
  var rail=el('span','yp-wx-rail');rail.setAttribute('aria-hidden','true');rail.appendChild(el('i','yp-wx-dot'));it.appendChild(rail);
  var card=el('div','yp-own-card yp-wx-card'+(S.justId===j.id?' yp-wx-just':''));
  var hd=btn('yp-wx-hd',null,function(){S.openId=S.openId===j.id?'':j.id;S.confirmId='';S.justId='';ctx.render();});
  hd.setAttribute('aria-expanded',String(open));
  var head=el('div','yp-own-head');head.appendChild(el('span','yp-own-sub',j.qual));
  var go=el('span','yp-own-go','\u203A');go.setAttribute('aria-hidden','true');head.appendChild(go);
  hd.appendChild(head);
  hd.appendChild(el('p','yp-own-id',j.place||j.level));
  hd.appendChild(el('p','yp-own-meta',j.level+' \u00B7 '+yearText(j)));
  card.appendChild(hd);
  var body=el('div','yp-wx-body');
  if(open){
    body.appendChild(row('Level',j.level));
    body.appendChild(row('Place Of Study',j.place||'Not Added'));
    body.appendChild(row(j.studying?'Status':'Year Finished',yearText(j)));
    if(S.confirmId===j.id){
      var c=el('div','yp-wx-conf');c.setAttribute('role','alertdialog');c.setAttribute('aria-label','Delete This Education?');
      c.appendChild(el('p',null,'Delete This Education?'));
      var acts=el('div','yp-wx-acts');
      var yes=btn('yp-wx-b3','Delete',function(){remove(ctx,j.id);});yes.dataset.act='delete-yes';
      var no=btn('yp-wx-b2','Keep',function(){S.confirmId='';ctx.render();});no.dataset.act='delete-no';
      acts.append(no,yes);c.appendChild(acts);body.appendChild(c);
    }else{
      var a2=el('div','yp-wx-acts');
      var ed=btn('yp-wx-b2','Edit',function(){S.mode='form';S.editId=j.id;S.draft=toDraft(j);S.error='';ctx.render();});ed.dataset.act='edit';
      var del=btn('yp-wx-b3','Delete',function(){S.confirmId=j.id;ctx.render();});del.dataset.act='delete';
      a2.append(ed,del);body.appendChild(a2);
    }
  }
  card.appendChild(body);it.appendChild(card);
  return it;
}

/* ---------- form (Add and Edit) ---------- */
function blank(){return {qual:'',level:'',place:'',year:0,studying:false};}
function toDraft(j){return {qual:j.qual,level:j.level,place:j.place,year:j.year,studying:j.studying};}

function field(id,label,key,ph){
  var f=el('div','yp-wx-f');var l=el('label','yp-wx-lab',label);l.htmlFor=id;f.appendChild(l);
  var i=el('input','yp-wx-in');i.id=id;i.type='text';i.maxLength=CAP[key];i.placeholder=ph;i.value=S.draft[key];i.autocomplete='off';i.enterKeyHint='next';
  i.setAttribute('autocapitalize','words');
  i.addEventListener('input',function(){S.draft[key]=i.value;});
  f.appendChild(i);return f;
}
function levelField(){
  var f=el('div','yp-wx-f');var l=el('label','yp-wx-lab','Level');l.htmlFor='yp-edu-level';f.appendChild(l);
  var s=el('select','yp-wx-sel');s.id='yp-edu-level';
  var o0=el('option',null,'Choose Level');o0.value='';s.appendChild(o0);
  LEVELS.forEach(function(n){var o=el('option',null,n);o.value=n;s.appendChild(o);});
  s.value=S.draft.level;
  s.addEventListener('change',function(){S.draft.level=s.value;});
  f.appendChild(s);return f;
}
function yearField(){
  var d=S.draft,now=new Date().getFullYear(),top=Math.max(now,d.year||0);
  var f=el('div','yp-wx-f');var l=el('label','yp-wx-lab','Year Finished');l.htmlFor='yp-edu-year';f.appendChild(l);
  var s=el('select','yp-wx-sel');s.id='yp-edu-year';
  var o0=el('option',null,'Year');o0.value='0';s.appendChild(o0);
  for(var y=top;y>=1950;y--){var o=el('option',null,String(y));o.value=String(y);s.appendChild(o);}
  s.value=String(d.year||0);
  s.addEventListener('change',function(){d.year=+s.value;});
  f.appendChild(s);return f;
}
function formView(ctx){
  var d=S.draft,editing=!!S.editId;
  var wrap=el('form','yp-wx-form');wrap.noValidate=true;wrap.addEventListener('submit',function(e){e.preventDefault();});
  wrap.appendChild(el('h3','yp-own-head-label',editing?'Edit Education':'Add Education'));
  wrap.appendChild(field('yp-edu-qual','Qualification','qual','Name Of Your Course'));
  wrap.appendChild(levelField());
  wrap.appendChild(field('yp-edu-place','Place Of Study','place','School, College Or Training Provider'));
  var tg=btn('yp-wx-tg',null,function(){d.studying=!d.studying;if(d.studying)d.year=0;ctx.render();});
  tg.id='yp-edu-studying';tg.setAttribute('role','switch');tg.setAttribute('aria-checked',String(d.studying));
  tg.appendChild(el('span',null,STILL));tg.appendChild(el('span','yp-wx-sw'));
  wrap.appendChild(tg);
  if(!d.studying)wrap.appendChild(yearField());
  var err=el('p','yp-wx-err',S.error);err.id='yp-edu-error';err.setAttribute('role','status');err.setAttribute('aria-live','polite');wrap.appendChild(err);
  var foot=el('div','yp-wx-foot');
  var cancel=btn('yp-wx-cancel','Cancel',function(){S.mode='list';S.editId='';S.draft=null;S.error='';ctx.render();});cancel.id='yp-edu-cancel';
  var save=btn('yp-wx-save','Save',function(){save1(ctx);});save.id='yp-edu-save';
  foot.append(cancel,save);wrap.appendChild(foot);
  return wrap;
}
function validate(d){
  if(!clean(d.qual,CAP.qual))return 'Add A Qualification.';
  if(!d.level)return 'Choose A Level.';
  if(!d.studying&&!d.year)return 'Choose A Year Finished, Or Turn On Still Studying.';
  return '';
}
function save1(ctx){
  var d=S.draft,msg=validate(d);
  if(msg){S.error=msg;ctx.render(function(){var e=document.getElementById('yp-edu-error');if(e&&e.scrollIntoView)e.scrollIntoView({block:'nearest'});});return;}
  var all=read(),n=norm({id:S.editId||'',qual:d.qual,level:d.level,place:d.place,year:d.year,studying:d.studying});
  if(!n){S.error='Something Is Missing. Check The Form.';ctx.render();return;}
  if(S.editId){all=all.map(function(j){return j.id===S.editId?n:j;});}else{all.push(n);}
  if(!write(all)){S.error='This Could Not Be Saved On This Device.';ctx.render();return;}
  S.mode='list';S.editId='';S.draft=null;S.error='';S.openId='';S.justId=n.id;
  ctx.changed();
}
function remove(ctx,id){
  write(read().filter(function(j){return j.id!==id;}));
  S.openId='';S.confirmId='';S.justId='';
  ctx.changed();
}

/* ---------- mount ---------- */
function mount(host,opts){
  opts=opts||{};css();addMark();
  var root=el('div','yp-wx');root.id=opts.id||'yp-edu';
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

/* ---------- Career feed section, built with the shared ypFeedSection the same way Work Experience is ---------- */
function card(){
  css();addMark();
  var c=el('section','yp-week-card');c.id='yp-career-education';c.setAttribute('aria-label','Education');
  c.appendChild(el('h2','yp-week-title','Education'));
  mount(c,{id:'yp-edu-feed'});
  var all=read(),done=all.filter(function(j){return !j.studying;}),best='None';
  done.forEach(function(j){if(best==='None'||LEVELS.indexOf(j.level)>LEVELS.indexOf(best))best=j.level;});
  var sub=ypFeedSubLine('Highest Level',best);
  return ypFeedSection(c,'career-education',{sum:ypFeedSummary({mark:'edu',label:'Qualifications Listed',big:String(all.length),sub:sub})});
}

window.ypEducation={mount:mount,card:card,items:items,key:dataKey,KEY:KEY,LEVELS:LEVELS};
window.ypEducationCard=card;
window.ypEducationKey=dataKey;
})();
