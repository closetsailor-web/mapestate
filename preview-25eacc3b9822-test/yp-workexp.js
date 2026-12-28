/* Work Experience: the player's real-life employment history, shown as a vertical timeline.
 *
 * What it does
 *   Each job is a folded row (title, company, dates). Tap a row to drop down Location, Main Responsibilities,
 *   Achievements, Edit and Delete. Add Work Experience is always visible; there is no limit on jobs.
 *   Add and Edit share one form (Edit is pre-filled). Delete asks first. Newest job first; the current job's dot is orange.
 *
 * Data
 *   localStorage key  yp.workExp.v1   (same "yp.<name>.v1" style as yp.previewBuys.v1 and yp.listCentre.v1)
 *   value             {"v":1,"jobs":[{id,title,company,location,startM,startY,endM,endY,current,resp:[],ach:[]}]}
 *   startM/endM are 1-12, startY/endY are four-digit years. endM/endY are 0 when current is true.
 *   Every string is trimmed and length-capped when read and when saved.
 *
 * API (window.ypWorkExp)
 *   mount(el, opts)   renders the timeline into el and returns {root, refresh, destroy}. opts.onChange(jobs) runs after every save or delete.
 *   card()            the Career feed section: the shared ypFeedSection fold (blue title, summary row) around mount(). Same as window.ypWorkExpCard().
 *   jobs()            the saved jobs, newest first.   key()   a short string that changes whenever the saved jobs change (used in the feed key).
 *   featured()        the job the Occupation card should show: a current job (latest start if more than one), else the latest end date.
 *   openAdd()         unfolds Work Experience, opens the Add form, scrolls to it and focuses Job Title.
 *   fillOccCard(el)   fills the Career Occupation card: one job box, or an Add Your Occupation prompt when the list is empty.
 *
 * Look: reuses the game's Sim Property classes (h3.yp-own-head-label, .yp-own-list, .yp-own-card, .yp-own-head, .yp-own-sub,
 * .yp-own-go, .yp-own-id, .yp-own-meta). Only the timeline dot and line and the form bits are new, all under .yp-wx-*.
 * All text is set with textContent. There is no innerHTML for user text.
 */
(function(){
'use strict';
var KEY='yp.workExp.v1';
var MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
var CAP={title:100,company:60,location:60,line:160};
var SUBTITLE='Employment History';
var uid=0;

/* ---------- data ---------- */
function clean(s,n){return String(s==null?'':s).replace(/\s+/g,' ').trim().slice(0,n);}
function int(v,lo,hi){v=Math.round(+v);return isFinite(v)&&v>=lo&&v<=hi?v:0;}
function lines(a){return (Array.isArray(a)?a:[]).map(function(x){return clean(x,CAP.line);}).filter(Boolean);}
function norm(j){
  if(!j||typeof j!=='object')return null;
  var o={id:clean(j.id,40)||('wx'+Date.now().toString(36)+(uid++).toString(36)),title:clean(j.title,CAP.title),company:clean(j.company,CAP.company),
    location:clean(j.location,CAP.location),startM:int(j.startM,1,12),startY:int(j.startY,1950,2100),current:!!j.current,resp:lines(j.resp),ach:lines(j.ach)};
  o.endM=o.current?0:int(j.endM,1,12);o.endY=o.current?0:int(j.endY,1950,2100);
  if(Array.isArray(j.projects))o.projects=normProjects(j.projects);
  return o.title&&o.company&&o.startM&&o.startY?o:null;
}
function ord(m,y){return y*12+m;}
function sortJobs(a){
  return a.slice().sort(function(x,y){
    if(x.current!==y.current)return x.current?-1:1;
    var ex=x.current?0:ord(x.endM,x.endY),ey=y.current?0:ord(y.endM,y.endY);
    if(ex!==ey)return ey-ex;
    return ord(y.startM,y.startY)-ord(x.startM,x.startY);
  });
}
function read(){
  var raw=null;try{raw=JSON.parse(localStorage.getItem(KEY)||'null');}catch(e){}
  var list=raw&&Array.isArray(raw.jobs)?raw.jobs:[];
  var seen={},out=[];
  list.forEach(function(j){var n=norm(j);if(n&&!seen[n.id]){seen[n.id]=1;out.push(n);}});
  return sortJobs(out);
}
function write(list){
  try{localStorage.setItem(KEY,JSON.stringify({v:1,jobs:list.map(function(j){return norm(j);}).filter(Boolean)}));return true;}catch(e){return false;}
}
function dateText(j){
  var s=MONTHS[j.startM-1]+' '+j.startY;
  return s+' \u2013 '+(j.current?'Present':MONTHS[j.endM-1]+' '+j.endY);
}
function jobs(){return read();}
function dataKey(){return read().map(function(j){return [j.id,j.title,j.company,j.current?1:0,j.endY,j.endM].join('~');}).join('|');}
/* sortJobs already puts current jobs first (latest start) and, if none are current, the latest end date first (then latest start). */
function featured(){var all=read();return all.length?all[0]:null;}

/* ---------- state kept across feed re-renders (the feed rebuilds its cards when game numbers change) ---------- */
var S={openId:'',mode:'list',editId:'',draft:null,error:'',confirmId:'',justId:'',pendingAdd:false};

/* ---------- DOM helpers (textContent only) ---------- */
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
function btn(cls,text,fn){var b=el('button',cls,text);b.type='button';if(fn)b.addEventListener('click',fn);return b;}

function css(){
  if(document.getElementById('yp-workexp-css'))return;
  var s=document.createElement('style');s.id='yp-workexp-css';
  s.textContent=[
    '.yp-wx{text-align:left;color:#14213d}',
    /* Occupation card: reuse .yp-week-title (20px blue) without its usual 12px lower margin */
    '#yp-career-occ-title.yp-week-title{margin:0}',
    /* Occupation card: employer name in brand orange */
    '#yp-career-occ-job .yp-feed-lab{color:#ff8a33}',
    /* timeline: a 20px rail beside each grey card */
    '.yp-wx .yp-wx-timeline{gap:0;margin:4px 0 12px}',
    '.yp-wx .yp-wx-item{display:grid;grid-template-columns:20px minmax(0,1fr);gap:10px}',
    '.yp-wx .yp-wx-item+.yp-wx-item{margin-top:10px}',
    '.yp-wx .yp-wx-rail{position:relative;width:20px}',
    '.yp-wx .yp-wx-rail::before{content:"";position:absolute;left:8px;top:22px;bottom:-14px;width:2px;border-radius:2px;background:#d4dcea}',
    '.yp-wx .yp-wx-item:last-child .yp-wx-rail::before{display:none}',
    '.yp-wx .yp-wx-dot{position:absolute;left:3px;top:14px;width:12px;height:12px;border-radius:50%;background:#0a3a8c;box-shadow:0 0 0 3px #fff}',
    '.yp-wx .yp-wx-current .yp-wx-dot{background:#b8410a}',
    '.yp-wx .yp-wx-card{cursor:default;min-width:0}',
    '.yp-wx .yp-wx-just{border-color:rgba(10,58,140,.35);box-shadow:0 0 0 2px rgba(10,58,140,.18),0 6px 16px rgba(11,37,69,.05)}',
    '.yp-wx .yp-wx-hd{display:block;width:100%;margin:0;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;touch-action:manipulation}',
    '.yp-wx .yp-wx-hd:focus-visible{outline:3px solid #0a3a8c;outline-offset:4px;border-radius:8px}',
    '.yp-wx .yp-own-go{transition:transform .15s}.yp-wx .yp-wx-open .yp-own-go{transform:rotate(90deg)}',
    '.yp-wx .yp-wx-body{display:none;padding:6px 0 0}.yp-wx .yp-wx-open .yp-wx-body{display:block}',
    '.yp-wx .yp-wx-hd .yp-own-id{margin:0 0 2px}.yp-wx .yp-wx-hd .yp-own-meta{margin:0}',
    '.yp-wx .yp-wx-where{margin:0 0 6px;font:500 13px/1.35 Inter,system-ui,sans-serif;color:#5a6780}',
    '.yp-wx .yp-wx-where b{font-weight:600;color:#3d4a63}',
    '.yp-wx .yp-wx-blk{margin:0 0 6px}',
    '.yp-wx .yp-wx-blk h4{margin:0 0 4px;font:800 13.5px/1.25 Inter,system-ui,sans-serif;color:#1e40af}',
    '.yp-wx .yp-wx-blk ul{margin:0;padding:0 0 0 18px}',
    '.yp-wx .yp-wx-blk li{margin:0 0 2px;font:500 13.5px/1.35 Inter,system-ui,sans-serif;color:#14213d;overflow-wrap:anywhere}',
    '.yp-wx .yp-wx-none{margin:0;font:500 13px/1.35 Inter,system-ui,sans-serif;color:#5a6780}',
    '.yp-wx .yp-wx-acts{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0 0}',
    '.yp-wx .yp-wx-b2,.yp-wx .yp-wx-b3{appearance:none;-webkit-appearance:none;display:flex;align-items:center;justify-content:center;box-sizing:border-box;min-height:40px;margin:0;padding:0 14px;border-radius:999px;background:#fff;font:700 14px Inter,system-ui,sans-serif;cursor:pointer;touch-action:manipulation}',
    '.yp-wx .yp-wx-b2{border:2px solid #0a3a8c;color:#0a3a8c}',
    '.yp-wx .yp-wx-b3{border:1px solid rgba(20,33,61,.16);color:#0b2545}',
    '.yp-wx .yp-wx-conf{margin:8px 0 0;padding:10px 12px;border-radius:12px;background:#fff;border:1px solid rgba(20,33,61,.12)}',
    '.yp-wx .yp-wx-conf p{margin:0 0 8px;font:700 14px/1.3 Inter,system-ui,sans-serif;color:#14213d}',
    '.yp-wx .yp-wx-empty{margin:4px 0 12px;font:500 14px/1.4 Inter,system-ui,sans-serif;color:#5a6780}',
    /* the main orange button, same as .hwb elsewhere */
    '.yp-wx .yp-wx-add,.yp-wx .yp-wx-save{appearance:none;-webkit-appearance:none;display:flex;align-items:center;justify-content:center;width:100%;box-sizing:border-box;min-height:48px;margin:0;padding:0 16px;border:0;border-radius:999px;background:#b8410a;color:#fff;font:700 16px Inter,system-ui,sans-serif;cursor:pointer;touch-action:manipulation}',
    '.yp-wx .yp-wx-cancel{appearance:none;-webkit-appearance:none;display:flex;align-items:center;justify-content:center;width:100%;box-sizing:border-box;min-height:48px;margin:0;padding:0 16px;border:2px solid #0a3a8c;border-radius:999px;background:#fff;color:#0a3a8c;font:700 16px Inter,system-ui,sans-serif;cursor:pointer;touch-action:manipulation}',
    /* form */
    '.yp-wx .yp-wx-form{margin:0}',
    '.yp-wx .yp-wx-f{margin:0 0 10px}',
    '.yp-wx .yp-wx-lab{display:block;margin:0 0 4px;font:700 13px/1.2 Inter,system-ui,sans-serif;color:#3d4a63}',
    '.yp-wx .yp-wx-in,.yp-wx .yp-wx-sel{display:block;width:100%;height:44px;box-sizing:border-box;margin:0;padding:0 12px;border:1px solid rgba(20,33,61,.14);border-radius:12px;background-color:#fff;color:#14213d;font:500 16px/1.3 Inter,system-ui,sans-serif;appearance:none;-webkit-appearance:none}',
    '.yp-wx .yp-wx-sel{padding:0 28px 0 10px;background-image:url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'%230b2545\'><path d=\'M6.6 8.8a1.15 1.15 0 0 1 1.63 0L12 12.57l3.77-3.77a1.15 1.15 0 1 1 1.63 1.63l-4.58 4.58a1.15 1.15 0 0 1-1.64 0L6.6 10.43a1.15 1.15 0 0 1 0-1.63z\'/></svg>");background-repeat:no-repeat;background-position:right 8px center;background-size:16px}',
    '.yp-wx .yp-wx-in:focus,.yp-wx .yp-wx-sel:focus{outline:none;border-color:#0a3a8c;box-shadow:0 0 0 4px rgba(10,58,140,.15)}',
    '.yp-wx .yp-wx-sel:disabled{background-color:#eef1f6;color:#8a94a7}',
    '.yp-wx .yp-wx-dates{display:flex;flex-direction:column;gap:10px;margin:0 0 10px}',
    '.yp-wx .yp-wx-pair{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
    '.yp-wx .yp-wx-tg{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:44px;margin:0 0 8px;padding:0;border:0;background:none;color:#3d4a63;font:700 14px Inter,system-ui,sans-serif;text-align:left;cursor:pointer;touch-action:manipulation}',
    '.yp-wx .yp-wx-sw{flex:none;position:relative;width:48px;height:28px;border-radius:999px;background:#d4dcea;transition:background .15s}',
    '.yp-wx .yp-wx-sw::after{content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(11,37,69,.25);transition:left .15s}',
    '.yp-wx .yp-wx-tg[aria-checked=true] .yp-wx-sw{background:#0a3a8c}.yp-wx .yp-wx-tg[aria-checked=true] .yp-wx-sw::after{left:23px}',
    '.yp-wx .yp-wx-line{display:flex;align-items:center;gap:6px;margin:0 0 6px}.yp-wx .yp-wx-line .yp-wx-in{flex:1;min-width:0}',
    '.yp-wx .yp-wx-x{flex:none;width:44px;height:44px;margin:0;padding:0;border:0;background:none;color:#5a6780;font:500 24px/1 Inter,system-ui,sans-serif;cursor:pointer;touch-action:manipulation}',
    '.yp-wx .yp-wx-addline{display:inline-flex;align-items:center;min-height:44px;margin:0;padding:0;border:0;background:none;color:#0a3a8c;font:700 14px Inter,system-ui,sans-serif;cursor:pointer;touch-action:manipulation}',
    '.yp-wx .yp-wx-err{margin:0 0 10px;font:700 14px/1.35 Inter,system-ui,sans-serif;color:#b8410a}.yp-wx .yp-wx-err:empty{display:none}',
    '.yp-wx .yp-wx-foot{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:14px 0 4px}',
    ".yp-wx .yp-wx-projects{margin:18px 0 12px}",
    ".yp-project-view,.yp-project-editor{box-sizing:border-box;margin:10px 0;padding:12px;border:1px solid rgba(20,33,61,.10);border-radius:12px;background:#fff;color:#3d4a63;text-align:left;overflow-wrap:anywhere}",
    ".yp-project-picture{display:block;width:100%;max-height:220px;object-fit:cover;border-radius:10px;margin:0 0 10px}",
    ".yp-project-name{font:700 15px/1.35 Inter,system-ui,sans-serif;color:#3d4a63;margin:0 0 4px}",
    ".yp-project-position{font:600 14px/1.4 Inter,system-ui,sans-serif;color:#3d4a63;margin:0 0 4px}",
    ".yp-project-meta{font:400 13px/1.45 Inter,system-ui,sans-serif;color:#3d4a63;margin:0}",
    ".yp-wx .yp-projects-view + .yp-wx-acts{margin-top:16px;padding-top:14px;border-top:1px solid #dce2ec}", ".yp-projects-view{margin-top:14px}.yp-projects-heading{margin:0 0 8px;font:700 14px/1.35 Inter,system-ui,sans-serif;color:#3d4a63}",
    ".yp-wx .yp-project-add{width:100%;margin-top:8px}",
    ".yp-project-editor-title{margin:0 0 8px;font:700 16px/1.35 Inter,system-ui,sans-serif;color:#3d4a63}",
    ".yp-project-employer{margin:0 0 14px;font:500 13px/1.4 Inter,system-ui,sans-serif;color:#3d4a63}",
    ".yp-project-file{position:absolute!important;width:1px!important;height:1px!important;opacity:0;overflow:hidden;pointer-events:none}",
    ".yp-project-upload{margin-top:14px}.yp-project-upload-acts{display:flex;gap:8px;margin:8px 0 12px}.yp-project-upload-acts>*{flex:1}",
    ".yp-project-upload-acts [hidden]{display:none!important}",
    ".yp-project-file:focus-visible+.yp-project-upload-acts .yp-project-choose{outline:3px solid #0a3a8c}",
    ".yp-project-upload .yp-project-meta:empty{display:none}"
  ].join('\n');
  document.head.appendChild(s);
}

/* a small briefcase-and-timeline mark for the section summary, same 48 box and brand colours as the other feed marks */
function addMark(){
  try{
    if(typeof YP_FEED_MARKS==='object'&&YP_FEED_MARKS&&!YP_FEED_MARKS.work){
      YP_FEED_MARKS.work='<rect x="4" y="12" width="40" height="29" rx="5" fill="#1557c0"/><path d="M4 22h40v-5a5 5 0 0 0-5-5H9a5 5 0 0 0-5 5Z" fill="#0b2545"/><path d="M17 12v-2.6A3 3 0 0 1 20 6.4h8a3 3 0 0 1 3 3V12" fill="none" stroke="#0b2545" stroke-width="3" stroke-linecap="round"/><rect x="19.5" y="19.5" width="9" height="6.4" rx="1.6" fill="#ff6a00"/><circle cx="12" cy="32.4" r="2.1" fill="#fff"/><rect x="17" y="31.2" width="21" height="2.4" rx="1.2" fill="#fff"/>';
    }
  }catch(e){}
}

/* ---------- list view ---------- */
function listView(ctx){
  var wrap=el('div','yp-wx-list');
  wrap.appendChild(el('h3','yp-own-head-label',SUBTITLE));
  var all=read();
  if(!all.length){wrap.appendChild(el('p','yp-wx-empty','No work experience added yet.'));}
  else{
    var list=el('div','yp-own-list yp-wx-timeline');list.setAttribute('role','list');
    all.forEach(function(j){list.appendChild(item(ctx,j));});
    wrap.appendChild(list);
  }
  var add=btn('yp-wx-add','Add Work Experience',function(){S.returnToResume=false;S.mode='form';S.editId='';S.draft=blank();S.error='';ctx.render();});
  add.id='yp-wx-add';
  wrap.appendChild(add);
  return wrap;
}
function item(ctx,j){
  var open=S.openId===j.id;
  var it=el('div','yp-wx-item'+(j.current?' yp-wx-current':'')+(open?' yp-wx-open':''));it.setAttribute('role','listitem');it.dataset.id=j.id;
  var rail=el('span','yp-wx-rail');rail.setAttribute('aria-hidden','true');rail.appendChild(el('i','yp-wx-dot'));it.appendChild(rail);
  var card=el('div','yp-own-card yp-wx-card'+(S.justId===j.id?' yp-wx-just':''));
  var hd=btn('yp-wx-hd',null,function(){S.openId=S.openId===j.id?'':j.id;S.confirmId='';S.justId='';ctx.render();});
  hd.setAttribute('aria-expanded',String(open));
  var head=el('div','yp-own-head');head.appendChild(el('span','yp-own-sub',j.title));
  var go=el('span','yp-own-go','\u203A');go.setAttribute('aria-hidden','true');head.appendChild(go);
  hd.appendChild(head);
  hd.appendChild(el('p','yp-own-id',j.company));
  hd.appendChild(el('p','yp-own-meta',dateText(j)));
  card.appendChild(hd);
  var body=el('div','yp-wx-body');
  if(open){
    var w=el('p','yp-wx-where');w.appendChild(el('b',null,'Location'));w.appendChild(document.createTextNode(' \u00B7 '+(j.location||'Not Added')));body.appendChild(w);
    var d=el('p','yp-wx-where');d.appendChild(el('b',null,'Dates'));d.appendChild(document.createTextNode(' \u00B7 '+dateText(j)));body.appendChild(d);
    body.appendChild(block('Main Responsibilities',j.resp));
    body.appendChild(block('Achievements',j.ach));
    if(j.projects&&j.projects.length)body.appendChild(projectList(j));
    if(S.confirmId===j.id){
      var c=el('div','yp-wx-conf');c.setAttribute('role','alertdialog');c.setAttribute('aria-label','Delete This Job?');
      c.appendChild(el('p',null,'Delete This Job?'));
      var row=el('div','yp-wx-acts');
      var yes=btn('yp-wx-b3','Delete',function(){remove(ctx,j.id);});yes.dataset.act='delete-yes';
      var no=btn('yp-wx-b2','Keep',function(){S.confirmId='';ctx.render();});no.dataset.act='delete-no';
      row.append(no,yes);c.appendChild(row);body.appendChild(c);
    }else{
      var acts=el('div','yp-wx-acts');
      var ed=btn('yp-wx-b2','Edit',function(){S.returnToResume=false;S.mode='form';S.editId=j.id;S.draft=toDraft(j);S.error='';ctx.render();});ed.dataset.act='edit';
      var del=btn('yp-wx-b3','Delete',function(){S.confirmId=j.id;ctx.render();});del.dataset.act='delete';
      acts.append(ed,del);body.appendChild(acts);
    }
  }
  card.appendChild(body);it.appendChild(card);
  return it;
}
function block(title,arr){
  var b=el('div','yp-wx-blk');b.appendChild(el('h4',null,title));
  if(!arr.length){b.appendChild(el('p','yp-wx-none','Nothing added.'));return b;}
  var ul=el('ul');arr.forEach(function(t){ul.appendChild(el('li',null,t));});b.appendChild(ul);return b;
}


/* ---------- projects within each job; employer always comes from the job ---------- */
var projectSeq=0;
function projectId(){return 'pr'+Date.now().toString(36)+(++projectSeq).toString(36)+Math.random().toString(36).slice(2,6);}
function safePicture(p){return typeof p==='string'&&p.length<=160000&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(p)?p:'';}
function normProjects(list){
  if(!Array.isArray(list))return [];
  return list.map(function(p){
    if(!p||typeof p!=='object')return null;
    var o={id:clean(p.id,60)||projectId(),name:clean(p.name,100),position:clean(p.position,100),
      startM:int(p.startM,1,12),startY:int(p.startY,1950,2100),current:!!p.current,picture:safePicture(p.picture)};
    o.endM=o.current?0:int(p.endM,1,12);o.endY=o.current?0:int(p.endY,1950,2100);
    return o.name?o:null;
  }).filter(Boolean);
}
function projectDates(p){
  var start=p.startM&&p.startY?MONTHS[p.startM-1]+' '+p.startY:'';
  var end=p.current?'Present':p.endM&&p.endY?MONTHS[p.endM-1]+' '+p.endY:'';
  return [start,end].filter(Boolean).join(' \u2013 ');
}
function projectError(p){
  if(!clean(p.name,100))return 'Add A Project Name.';
  if(!clean(p.position,100))return 'Add The Position Held During The Project.';
  if(!p.startM||!p.startY)return 'Choose A Project Start Month And Year.';
  if(!p.current){
    if(!p.endM||!p.endY)return 'Choose A Project Finish Month And Year, Or Turn On This Project Is Ongoing.';
    if(ord(p.endM,p.endY)<ord(p.startM,p.startY))return 'The Project Finish Date Is Before Its Start Date.';
  }
  if(p.processing)return 'Your picture is being prepared. Please save again in a moment.';
  return '';
}
function compressProjectPicture(file){
  return new Promise(function(resolve,reject){
    if(!file){reject(new Error('No picture'));return;}
    var url=URL.createObjectURL(file),img=new Image();
    img.onload=function(){
      try{
        var w=img.naturalWidth,h=img.naturalHeight;
        if(!w||!h)throw new Error('No picture');
        var max=800,quality=.78,data='';
        for(var attempt=0;attempt<8;attempt++){
          var scale=Math.min(1,max/Math.max(w,h)),c=document.createElement('canvas');
          c.width=Math.max(1,Math.round(w*scale));c.height=Math.max(1,Math.round(h*scale));
          var g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);
          data=c.toDataURL('image/jpeg',quality);
          if(data.length<=60000)break;
          if(quality>.5)quality-=.14;else max=Math.round(max*.75);
        }
        if(!safePicture(data))throw new Error('Picture too large');
        resolve(data);
      }catch(e){reject(e);}
      finally{URL.revokeObjectURL(url);}
    };
    img.onerror=function(){URL.revokeObjectURL(url);reject(new Error('Picture could not be read'));};
    img.src=url;
  });
}
function projectPicture(p,cls){
  var src=safePicture(p.picture);if(!src)return null;
  var img=el('img',cls||'yp-project-picture');img.src=src;img.alt=p.name||'Project Picture';img.loading='lazy';return img;
}
function projectView(p,company){
  var b=el('div','yp-project-view');
  var img=projectPicture(p);if(img)b.appendChild(img);
  b.appendChild(el('div','yp-project-name',p.name));
  if(p.position)b.appendChild(el('div','yp-project-position',p.position));
  b.appendChild(el('div','yp-project-meta',[company,projectDates(p)].filter(Boolean).join(' | ')));
  return b;
}
function projectList(j){
  var list=Array.isArray(j.projects)?j.projects:[];
  var b=el('div','yp-projects-view');
  if(!list.length)return b;
  b.appendChild(el('h4','yp-projects-heading','Projects'));
  list.forEach(function(p){b.appendChild(projectView(p,j.company));});
  return b;
}
function scrollProject(id){
  var n=document.getElementById(id),f=document.getElementById('yp-feed');
  if(n&&f&&f.contains(n))f.scrollTop+=n.getBoundingClientRect().top-f.getBoundingClientRect().top-8;
  else if(n)n.scrollIntoView({block:'nearest'});
}
function commitProject(d){
  var p=d.projectDraft;if(!p)return '';
  var msg=projectError(p);if(msg)return msg;
  var n=normProjects([p])[0];
  d.projects=d.projects||[];
  var idx=d.projects.findIndex(function(x){return x.id===n.id;});
  if(idx>=0)d.projects[idx]=n;else d.projects.push(n);
  d.projectDraft=null;
  return '';
}
function projectsEditor(ctx){
  var d=S.draft,wrap=el('div','yp-wx-projects');wrap.id='yp-wx-projects';
  d.projects=d.projects||[];
  wrap.appendChild(el('h3','yp-own-head-label','Projects'));
  d.projects.forEach(function(p,idx){
    if(d.projectDraft&&d.projectDraft.id===p.id)return;
    var b=projectView(p,d.company);b.dataset.project=p.id;
    if(d.removeProject===p.id){
      b.appendChild(el('p','yp-project-meta','Remove This Project?'));
      var confirm=el('div','yp-wx-acts');
      confirm.append(
        btn('yp-wx-b2','Keep',function(){d.removeProject='';ctx.render();}),
        btn('yp-wx-b3','Remove',function(){d.projects.splice(idx,1);d.removeProject='';ctx.render();})
      );
      confirm.lastChild.dataset.act='project-remove-yes';
      b.appendChild(confirm);
    }else if(!d.projectDraft){
      var acts=el('div','yp-wx-acts');
      var ed=btn('yp-wx-b2','Edit',function(){d.projectDraft=Object.assign({},p);d.removeProject='';ctx.render(function(){scrollProject('yp-wx-project-editor');});});
      ed.dataset.act='project-edit';
      var rm=btn('yp-wx-b3','Remove',function(){d.removeProject=p.id;ctx.render();});rm.dataset.act='project-remove';
      acts.append(ed,rm);b.appendChild(acts);
    }
    wrap.appendChild(b);
  });

  var p=d.projectDraft;
  if(!p){
    var add=btn('yp-wx-b2 yp-project-add','Add Project',function(){
      d.removeProject='';
      d.projectDraft={id:projectId(),name:'',position:'',startM:0,startY:0,endM:0,endY:0,current:false,picture:''};
      ctx.render(function(){scrollProject('yp-wx-project-editor');});
    });
    add.id='yp-wx-project-add';wrap.appendChild(add);return wrap;
  }

  var ed=el('div','yp-project-editor');ed.id='yp-wx-project-editor';
  var existing=d.projects.some(function(x){return x.id===p.id;});
  ed.appendChild(el('h4','yp-project-editor-title',existing?'Edit Project':'Add Project'));
  var employer=el('p','yp-project-employer');employer.id='yp-wx-project-employer';
  function showEmployer(){employer.textContent=clean(d.company,CAP.company)?'Employer: '+clean(d.company,CAP.company):'';employer.hidden=!employer.textContent;}
  showEmployer();ed.appendChild(employer);

  var nf=el('div','yp-wx-f'),nl=el('label','yp-wx-lab','Project Name'),ni=el('input','yp-wx-in');
  ni.id='yp-wx-project-name';ni.type='text';ni.maxLength=100;ni.value=p.name;ni.autocomplete='off';ni.setAttribute('autocapitalize','words');
  nl.htmlFor=ni.id;ni.addEventListener('input',function(){p.name=ni.value;});nf.append(nl,ni);ed.appendChild(nf);

  var pf=el('div','yp-wx-f'),pl=el('label','yp-wx-lab','Position Held');pl.htmlFor='yp-wx-project-position';pf.appendChild(pl);
  if(typeof ypOccSearchField==='function'){
    ypOccSearchField(pf,{id:'yp-wx-project-position',placeholder:'Search Your Occupation',ariaLabel:'Position Held',value:p.position,own:false,enterKeyHint:'next',
      onInput:function(text){p.position=text;},onPick:function(n){p.position=n.name;}});
  }else{
    var pi=el('input','yp-wx-in');pi.id='yp-wx-project-position';pi.type='text';pi.maxLength=100;pi.value=p.position;
    pi.addEventListener('input',function(){p.position=pi.value;});pf.appendChild(pi);
  }
  ed.appendChild(pf);

  var now=new Date().getFullYear(),finishSelects=[];
  [['Start','start'],['Finish','end']].forEach(function(pair){
    var f=el('div','yp-wx-f'),grid=el('div','yp-wx-pair'),k=pair[1];
    f.appendChild(el('span','yp-wx-lab',pair[0]));
    var m=selectEl('yp-wx-project-'+k+'-m','Project '+pair[0]+' Month',0,0,p[k+'M'],'m',function(v){p[k+'M']=v;});
    var y=selectEl('yp-wx-project-'+k+'-y','Project '+pair[0]+' Year',now,1970,p[k+'Y'],'y',function(v){p[k+'Y']=v;});
    if(k==='end'){finishSelects=[m,y];m.disabled=y.disabled=!!p.current;}
    grid.append(m,y);f.appendChild(grid);ed.appendChild(f);
  });
  var tg=btn('yp-wx-tg',null,function(){
    p.current=!p.current;
    if(p.current){p.endM=0;p.endY=0;finishSelects.forEach(function(s){s.value='0';});}
    finishSelects.forEach(function(s){s.disabled=p.current;});
    tg.setAttribute('aria-checked',String(p.current));
  });
  tg.id='yp-wx-project-current';tg.setAttribute('role','switch');tg.setAttribute('aria-checked',String(!!p.current));
  tg.append(el('span',null,'This Project Is Ongoing'),el('span','yp-wx-sw'));ed.appendChild(tg);

  var pic=el('div','yp-wx-f yp-project-upload');
  pic.appendChild(el('span','yp-wx-lab','Project Picture (Optional)'));
  var preview=el('div');pic.appendChild(preview);
  var file=el('input');file.type='file';file.accept='image/*';file.id='yp-wx-project-picture';file.className='yp-project-file';
  var choose=el('label','yp-wx-b2 yp-project-choose',p.picture?'Change Picture':'Choose Picture');choose.htmlFor=file.id;
  var removePic=btn('yp-wx-b3','Remove Picture',function(){p.picture='';p.pictureToken=(p.pictureToken||0)+1;p.processing=false;status.textContent='';paint();});
  removePic.id='yp-wx-project-picture-remove';
  var status=el('p','yp-project-meta');status.setAttribute('role','status');
  function paint(){
    preview.replaceChildren();var img=projectPicture(p);if(img)preview.appendChild(img);
    choose.textContent=p.picture?'Change Picture':'Choose Picture';
    removePic.hidden=!p.picture;
  }
  file.addEventListener('change',function(){
    var f=file.files&&file.files[0];file.value='';if(!f)return;
    var token=p.pictureToken=(p.pictureToken||0)+1;
    p.processing=true;status.textContent='Preparing Picture…';
    compressProjectPicture(f).then(function(data){
      if(p.pictureToken!==token)return;
      p.picture=data;p.processing=false;status.textContent='';paint();
    },function(){
      if(p.pictureToken!==token)return;
      p.processing=false;status.textContent='This picture could not be opened. Please choose another picture.';
    });
  });
  var pa=el('div','yp-project-upload-acts');pa.append(choose,removePic);pic.append(file,pa,status);ed.appendChild(pic);paint();

  var err=el('p','yp-wx-err',p.error||'');err.id='yp-wx-project-error';err.setAttribute('role','status');ed.appendChild(err);
  var actions=el('div','yp-wx-acts');
  var cancel=btn('yp-wx-cancel','Cancel Project',function(){p.pictureToken=(p.pictureToken||0)+1;d.projectDraft=null;ctx.render(function(){scrollProject('yp-wx-projects');});});
  cancel.id='yp-wx-project-cancel';
  var saveProject=btn('yp-wx-save','Save Project',function(){
    p.error=commitProject(d);
    if(p.error){err.textContent=p.error;return;}
    ctx.render(function(){scrollProject('yp-wx-projects');});
  });
  saveProject.id='yp-wx-project-save';actions.append(cancel,saveProject);ed.appendChild(actions);
  wrap.appendChild(ed);
  return wrap;
}


/* ---------- form (Add and Edit) ---------- */
function blank(){return {title:'',company:'',location:'',startM:0,startY:0,endM:0,endY:0,current:false,resp:[''],ach:['']};}
function toDraft(j){return {title:j.title,company:j.company,location:j.location,startM:j.startM,startY:j.startY,endM:j.endM,endY:j.endY,current:j.current,resp:j.resp.length?j.resp.slice():[''],ach:j.ach.length?j.ach.slice():[''],projects:normProjects(j.projects)};}

function selectEl(id,label,from,to,val,kind,onPick){
  var s=el('select','yp-wx-sel');s.id=id;s.setAttribute('aria-label',label);
  var o0=el('option',null,kind==='m'?'Month':'Year');o0.value='0';s.appendChild(o0);
  if(kind==='m'){MONTHS.forEach(function(m,i){var o=el('option',null,m);o.value=String(i+1);s.appendChild(o);});}
  else{for(var y=from;y>=to;y--){var o=el('option',null,String(y));o.value=String(y);s.appendChild(o);}}
  s.value=String(val||0);
  s.addEventListener('change',function(){onPick(+s.value);});
  return s;
}
function field(ctx,id,label,key,ph){
  var f=el('div','yp-wx-f');var l=el('label','yp-wx-lab',label);l.htmlFor=id;f.appendChild(l);
  var i=el('input','yp-wx-in');i.id=id;i.type='text';i.maxLength=CAP[key];i.placeholder=ph;i.value=S.draft[key];i.autocomplete='off';i.enterKeyHint='next';
  i.setAttribute('autocapitalize','words');
  i.addEventListener('input',function(){S.draft[key]=i.value;});
  f.appendChild(i);return f;
}
/* Job Title uses the Career Occupation search (list, ranking, yp-cr-search / yp-cr-sugg). A tap fills the field and closes the list; a title that is not on the list is kept as typed. */
function titleField(ctx){
  var f=el('div','yp-wx-f');var l=el('label','yp-wx-lab','Job Title');l.htmlFor='yp-wx-title';f.appendChild(l);
  if(typeof ypOccSearchField==='function'){
    ypOccSearchField(f,{id:'yp-wx-title',placeholder:'Search Your Occupation',ariaLabel:'Job Title',value:S.draft.title,own:false,enterKeyHint:'next',
      onInput:function(text){S.draft.title=text;},onPick:function(n){S.draft.title=n.name;}});
  }else{
    var i=el('input','yp-cr-search');i.id='yp-wx-title';i.type='text';i.maxLength=CAP.title;i.placeholder='Search Your Occupation';i.value=S.draft.title;i.autocomplete='off';
    i.setAttribute('aria-label','Job Title');i.addEventListener('input',function(){S.draft.title=i.value;});f.appendChild(i);
  }
  return f;
}
function linesEditor(ctx,id,label,key){
  var f=el('div','yp-wx-f');f.appendChild(el('span','yp-wx-lab',label));
  var arr=S.draft[key];
  arr.forEach(function(v,idx){
    var row=el('div','yp-wx-line');
    var i=el('input','yp-wx-in');i.id=id+'-'+idx;i.type='text';i.maxLength=CAP.line;i.value=v;i.placeholder='Add A Line';i.setAttribute('aria-label',label+' '+(idx+1));i.enterKeyHint='next';
    i.addEventListener('input',function(){arr[idx]=i.value;});
    var x=btn('yp-wx-x','\u00D7',function(){arr.splice(idx,1);if(!arr.length)arr.push('');ctx.render();});x.setAttribute('aria-label','Remove '+label+' '+(idx+1));
    row.append(i,x);f.appendChild(row);
  });
  var a=btn('yp-wx-addline','Add A Line',function(){arr.push('');ctx.render(function(){var n=document.getElementById(id+'-'+(arr.length-1));if(n)n.focus();});});
  a.id=id+'-add';f.appendChild(a);return f;
}
function formView(ctx){
  var d=S.draft,editing=!!S.editId,now=new Date().getFullYear();
  var wrap=el('form','yp-wx-form');wrap.noValidate=true;wrap.addEventListener('submit',function(e){e.preventDefault();});
  wrap.appendChild(el('h3','yp-own-head-label',editing?'Edit Work Experience':'Add Work Experience'));
  wrap.appendChild(titleField(ctx));
  wrap.appendChild(field(ctx,'yp-wx-company','Company','company','Coastal Freight Co'));
  wrap.appendChild(field(ctx,'yp-wx-location','Location','location','Suburb Or City'));
  var dates=el('div','yp-wx-dates');
  var st=el('div');st.appendChild(el('span','yp-wx-lab','Start'));
  var sp=el('div','yp-wx-pair');
  sp.append(selectEl('yp-wx-start-m','Start Month',0,0,d.startM,'m',function(v){d.startM=v;}),selectEl('yp-wx-start-y','Start Year',now,1970,d.startY,'y',function(v){d.startY=v;}));
  st.appendChild(sp);
  var en=el('div');en.appendChild(el('span','yp-wx-lab','End'));
  var ep=el('div','yp-wx-pair');
  var em=selectEl('yp-wx-end-m','End Month',0,0,d.endM,'m',function(v){d.endM=v;});
  var ey=selectEl('yp-wx-end-y','End Year',now,1970,d.endY,'y',function(v){d.endY=v;});
  em.disabled=ey.disabled=d.current;
  ep.append(em,ey);en.appendChild(ep);
  dates.append(st,en);wrap.appendChild(dates);
  var tg=btn('yp-wx-tg',null,function(){d.current=!d.current;if(d.current){d.endM=0;d.endY=0;}ctx.render();});
  tg.id='yp-wx-current';tg.setAttribute('role','switch');tg.setAttribute('aria-checked',String(d.current));
  tg.appendChild(el('span',null,'I Currently Work Here'));tg.appendChild(el('span','yp-wx-sw'));
  wrap.appendChild(tg);
  wrap.appendChild(linesEditor(ctx,'yp-wx-resp','Main Responsibilities','resp'));
  wrap.appendChild(linesEditor(ctx,'yp-wx-ach','Achievements','ach'));
  wrap.appendChild(projectsEditor(ctx));
  wrap.querySelector('#yp-wx-company').addEventListener('input',function(){
    var e=wrap.querySelector('#yp-wx-project-employer'),company=clean(d.company,CAP.company);
    if(e){e.textContent=company?'Employer: '+company:'';e.hidden=!company;}
    wrap.querySelectorAll('.yp-wx-projects > .yp-project-view').forEach(function(b){
      var p=d.projects.filter(function(x){return x.id===b.dataset.project;})[0];
      if(p)b.querySelector('.yp-project-meta').textContent=[company,projectDates(p)].filter(Boolean).join(' | ');
    });
  });
  var err=el('p','yp-wx-err',S.error);err.id='yp-wx-error';err.setAttribute('role','status');err.setAttribute('aria-live','polite');wrap.appendChild(err);
  var foot=el('div','yp-wx-foot');
  var cancel=btn('yp-wx-cancel','Cancel',function(){S.mode='list';S.editId='';S.draft=null;S.error='';if(backToResume())return;ctx.render();});cancel.id='yp-wx-cancel';
  var save=btn('yp-wx-save','Save',function(){save1(ctx);});save.id='yp-wx-save';
  foot.append(cancel,save);wrap.appendChild(foot);
  return wrap;
}
function validate(d){
  if(!clean(d.title,CAP.title))return 'Add A Job Title.';
  if(!clean(d.company,CAP.company))return 'Add A Company.';
  if(!d.startM||!d.startY)return 'Choose A Start Month And Year.';
  if(!d.current){
    if(!d.endM||!d.endY)return 'Choose An End Month And Year, Or Turn On I Currently Work Here.';
    if(ord(d.endM,d.endY)<ord(d.startM,d.startY))return 'The End Date Is Before The Start Date.';
  }
  return '';
}
function save1(ctx){
  var d=S.draft,msg=validate(d);
  if(!msg&&d.projectDraft)msg=commitProject(d);
  if(msg){S.error=msg;ctx.render(function(){var e=document.getElementById('yp-wx-error');if(e&&e.scrollIntoView)e.scrollIntoView({block:'nearest'});});return;}
  var all=read(),n=norm({id:S.editId||'',title:d.title,company:d.company,location:d.location,startM:d.startM,startY:d.startY,endM:d.endM,endY:d.endY,current:d.current,resp:d.resp,ach:d.ach,projects:d.projects||[]});
  if(!n){S.error='Something Is Missing. Check The Form.';ctx.render();return;}
  if(S.editId){all=all.map(function(j){return j.id===S.editId?n:j;});}else{all.push(n);}
  if(!write(all)){S.error='This Could Not Be Saved On This Device.';ctx.render();return;}
  S.mode='list';S.editId='';S.draft=null;S.error='';S.openId='';S.justId=n.id;
  if(backToResume())return;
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
  var root=el('div','yp-wx');root.id=opts.id||'yp-wx';
  host.appendChild(root);
  var ctx={
    render:function(after){
      root.replaceChildren(S.mode==='form'&&S.draft?formView(ctx):listView(ctx));
      if(typeof after==='function')after();
      consumePending();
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

/* ---------- Occupation card (Career feed) and Add Your Occupation ---------- */
function entryBox(j){
  var box=el('div','yp-own-card yp-wx-card');
  if(j&&j.current)box.classList.add('yp-wx-current');
  box.appendChild((function(){var h=el('div','yp-own-head');h.appendChild(el('span','yp-own-sub',j.title));return h;})());
  box.appendChild(el('p','yp-own-id',j.company));
  box.appendChild(el('p','yp-own-meta',dateText(j)));
  return box;
}
function unfoldWork(){
  try{
    if(typeof G==='undefined'||!G)return;
    if(!G.feedOpen||typeof G.feedOpen!=='object'||Array.isArray(G.feedOpen))G.feedOpen={};
    G.feedOpen['career-work']=true;
    if(typeof save==='function')save();
  }catch(e){}
}
function focusAddForm(){
  var input=document.getElementById('yp-wx-title');
  if(!input||!input.isConnected)return false;
  var feed=document.getElementById('yp-feed');
  var form=input.closest?input.closest('.yp-wx-form'):null;
  var target=form||input;
  if(feed&&target.getBoundingClientRect){
    var fr=feed.getBoundingClientRect(),er=target.getBoundingClientRect();
    feed.scrollTop+=er.top-fr.top-8;
  }else if(target.scrollIntoView){
    target.scrollIntoView({block:'start'});
  }
  try{input.focus();}catch(e){}
  return true;
}
function consumePending(){
  if(!S.pendingAdd)return;
  if(S.mode!=='form'){S.mode='form';if(!S.draft)S.draft=blank();S.editId='';S.error='';}
  if(focusAddForm()){S.pendingAdd=false;return;}
  setTimeout(function(){if(S.pendingAdd&&focusAddForm())S.pendingAdd=false;},0);
  setTimeout(function(){if(S.pendingAdd&&focusAddForm())S.pendingAdd=false;},60);
}
function openProject(jobId,pid,action){
  var j=read().filter(function(x){return x.id===jobId;})[0];
  if(!j)return;
  var target='yp-wx-project-editor';
  if(S.mode==='form'&&S.draft&&S.editId!==jobId){
    if(typeof toast==='function')toast('Save or cancel the work experience you are editing first.');
    target='yp-wx-feed';
  }else{
    if(S.mode!=='form'||!S.draft){S.mode='form';S.editId=j.id;S.draft=toDraft(j);S.error='';S.confirmId='';}
    var d=S.draft;d.projects=d.projects||[];
    S.returnToResume=true;
    var wanted=pid||'';
    if(d.projectDraft&&d.projectDraft.id!==wanted){
      if(typeof toast==='function')toast('Save or cancel the project you are editing first.');
    }else if(action==='remove'){
      d.projectDraft=null;d.removeProject=pid;target='yp-wx-projects';
    }else if(!d.projectDraft){
      d.removeProject='';
      if(pid){
        var found=d.projects.filter(function(x){return x.id===pid;})[0];
        if(found)d.projectDraft=Object.assign({},found);
      }else{
        d.projectDraft={id:projectId(),name:'',position:'',startM:0,startY:0,endM:0,endY:0,current:false,picture:''};
      }
    }
  }
  unfoldWork();
  ypShowFeed('career','career-work');
  if(typeof ypSyncNav==='function')ypSyncNav();
  function go(){
    if(typeof ypFeedSectionName==='function'&&ypFeedSectionName()!=='career')return;
    if(action==='remove'&&pid){
      var rows=document.querySelectorAll('#yp-wx-feed [data-project]');
      for(var i=0;i<rows.length;i++)if(rows[i].dataset.project===pid){
        var f=document.getElementById('yp-feed');
        if(f)f.scrollTop+=rows[i].getBoundingClientRect().top-f.getBoundingClientRect().top-8;
        return;
      }
    }
    scrollProject(target);
  }
  go();setTimeout(go,60);
}
function backToResume(){
  if(!S.returnToResume)return false;
  S.returnToResume=false;
  ypShowFeed('resume');
  if(typeof ypSyncNav==='function')ypSyncNav();
  scrollProject(document.getElementById('yp-resume-projects')?'yp-resume-projects':'yp-resume-work');
  return true;
}
function openAdd(){
  S.returnToResume=false;
  S.pendingAdd=true;
  if(S.mode!=='form'||!S.draft){S.mode='form';S.editId='';S.draft=blank();S.error='';}
  unfoldWork();
  var feed=document.getElementById('yp-feed');
  if(feed&&typeof ypRenderFeed==='function'){
    try{feed.dataset.key='';ypRenderFeed();}catch(e){}
  }
  consumePending();
}
/* Shrink a long job title until it occupies at most two lines (starts at the existing .yp-week-title size, ~20px). */
function fitOccTitle(el){
  if(!el||!el.isConnected)return;
  el.style.fontSize='';
  var size=parseFloat(getComputedStyle(el).fontSize)||20,n=0;
  function maxH(){
    var lh=parseFloat(getComputedStyle(el).lineHeight);
    if(!isFinite(lh)||lh<size)lh=size*1.2;
    return lh*2+0.5;
  }
  while(el.scrollHeight>maxH()&&size>15&&n++<60){size-=0.5;el.style.fontSize=size+'px';}
}
function scheduleFitOccTitle(el){
  var run=function(){fitOccTitle(el);};
  if(typeof requestAnimationFrame==='function')requestAnimationFrame(function(){requestAnimationFrame(run);});
  else setTimeout(run,0);
}
function fillOccCard(card){
  if(!card)return;
  css();
  var row=el('div','yp-feed-top');
  if(typeof ypFeedMark==='function')row.appendChild(ypFeedMark('occ'));
  var copy=el('div','yp-feed-copy');
  var job=featured();
  if(job){
    row.id='yp-career-occ-job';
    var company=job.company&&String(job.company).replace(/\s+/g,' ').trim();
    if(company)copy.appendChild(el('span','yp-feed-lab',company));
    var title=el('b','yp-week-title',job.title);
    title.id='yp-career-occ-title';
    copy.appendChild(title);
    copy.appendChild(el('span','yp-feed-sub',dateText(job)));
  }else{
    row.id='yp-career-occ-empty';
    var a=el('a','yp-link','Add Your Occupation');a.href='#';a.id='yp-career-occ-add';
    a.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();openAdd();});
    copy.appendChild(a);
  }
  row.appendChild(copy);
  card.appendChild(row);
  if(job)scheduleFitOccTitle(copy.querySelector('#yp-career-occ-title'));
}

/* ---------- Career feed section, built with the shared ypFeedSection the same way Sim Property is ---------- */
function card(){
  css();addMark();
  var c=el('section','yp-week-card');c.id='yp-career-work';c.setAttribute('aria-label','Work History');
  c.appendChild(el('h2','yp-week-title','Work History'));
  mount(c,{id:'yp-wx-feed'});
  var all=read(),cur=all.filter(function(j){return j.current;})[0];
  var sub=ypFeedSubLine('Current',cur?cur.title:'None');
  return ypFeedSection(c,'career-work',{sum:ypFeedSummary({mark:'work',label:'Jobs Listed',big:String(all.length),sub:sub})});
}

window.ypWorkExp={openProject:openProject,projectPicture:projectPicture,projectList:projectList,projectDates:projectDates,mount:mount,card:card,jobs:jobs,key:dataKey,KEY:KEY,css:css,featured:featured,entryBox:entryBox,openAdd:openAdd,fillOccCard:fillOccCard};
window.ypWorkExpCard=card;
window.ypWorkExpKey=dataKey;
window.ypFillCareerOccCard=fillOccCard;
})();
