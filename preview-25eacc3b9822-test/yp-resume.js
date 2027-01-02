/* Your Plot — Resume feed. Career data is read from the Career feed.
   Resume details and choices are saved in G.resume with save(). */
(function(){
'use strict';
var MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
var OPTIONS=[
 {id:'classic',name:'Classic',desc:'A clear overview of your experience.',order:['summary','skills','work','projects','education','credentials','referees']},
 {id:'skills',name:'Skills First',desc:'Puts your skills and tickets first.',order:['summary','skills','credentials','work','projects','education','referees']},
 {id:'entry',name:'Entry Level',desc:'Puts your education and skills first.',order:['summary','education','skills','credentials','work','projects','referees']},
 {id:'modern',name:'Modern Header',desc:'A navy header with blue headings.',order:['summary','skills','work','projects','education','credentials','referees']}
];
var W=595.28,H=841.89,M=46;
var PRINT_PAGE={w:W,h:H,m:M};
var METRICS={"r": [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584, 761, 556, 761, 222, 556, 333, 1000, 556, 556, 333, 1000, 667, 333, 1000, 761, 611, 761, 761, 222, 222, 333, 333, 350, 556, 1000, 333, 1000, 500, 333, 944, 761, 500, 667, 278, 333, 556, 556, 556, 556, 260, 556, 333, 737, 370, 556, 584, 333, 737, 333, 400, 584, 333, 333, 333, 556, 537, 278, 333, 333, 365, 556, 834, 834, 834, 611, 667, 667, 667, 667, 667, 667, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611, 556, 556, 556, 556, 556, 556, 889, 500, 556, 556, 556, 556, 278, 278, 278, 278, 556, 556, 556, 556, 556, 556, 556, 584, 611, 556, 556, 556, 556, 500, 556, 500], "b": [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584, 761, 556, 761, 278, 556, 500, 1000, 556, 556, 333, 1000, 667, 333, 1000, 761, 611, 761, 761, 278, 278, 500, 500, 350, 556, 1000, 333, 1000, 556, 333, 944, 761, 500, 667, 278, 333, 556, 556, 556, 556, 280, 556, 333, 737, 370, 556, 584, 333, 737, 333, 400, 584, 333, 333, 333, 611, 556, 278, 333, 333, 365, 556, 834, 834, 834, 611, 722, 722, 722, 722, 722, 722, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611, 556, 556, 556, 556, 556, 556, 889, 556, 556, 556, 556, 556, 278, 278, 278, 278, 611, 611, 611, 611, 611, 611, 611, 584, 611, 611, 611, 611, 611, 556, 611, 556]};
var ENC={},DEC={};
(function(){var d=new TextDecoder('windows-1252');for(var i=32;i<256;i++){var c=d.decode(new Uint8Array([i]));if(c!=='\uFFFD'){ENC[c]=i;DEC[i]=c;}}})();
var ui={editDetails:false,draft:null,editExtras:false,large:false,shares:null,shareUser:null,shareLoading:false,shareError:'',shareBusy:false,password:'',qr:null,message:''};

function str(v){return v==null?'':String(v);}
function arr(v){return Array.isArray(v)?v:[];}
function clean(v){return str(v).replace(/\s+/g,' ').trim();}
function join(a,sep){return a.map(clean).filter(Boolean).join(sep==null?' | ':sep);}
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
function button(text,fn,cls,id){var b=el('button','ypr-btn '+(cls||''),text);b.type='button';if(id)b.id=id;if(fn)b.addEventListener('click',fn);return b;}
function para(text,cls){return el('p',cls||'ypr-text',text);}
function option(id){return OPTIONS.filter(function(o){return o.id===id;})[0]||OPTIONS[0];}
function mon(m,y){return m&&y&&MONTHS[m-1]?MONTHS[m-1]+' '+y:y?String(y):'';}
function day(iso){var m=str(iso).match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?mon(+m[2],+m[1]):'';}
function user(){return window.ypCloud&&window.ypCloud.user||null;}
function accountEmail(){
 var u=user();if(u&&u.email)return u.email;
 if(!u){try{var a=JSON.parse(localStorage.getItem('yp.cloud.auth')||'null');if(a&&a.user&&a.user.email)return a.user.email;}catch(e){}}
 return '';
}
function saved(){
 if(typeof G==='undefined'||!G)return {};
 var r=G.resume;return r&&typeof r==='object'&&!Array.isArray(r)?r:{};
}
function persist(change){
 var before=G.resume,next=JSON.parse(JSON.stringify(saved()));
 change(next);G.resume=next;
 try{
  if(window.NOSAVE)throw new Error('save unavailable');
  save();
  var stored=JSON.parse(localStorage.getItem(CFG.saveKey)||'null');
  if(!stored||JSON.stringify(stored.resume)!==JSON.stringify(next))throw new Error('save unavailable');
  return true;
 }catch(e){G.resume=before;if(typeof toast==='function')toast('Your resume could not be saved. Please try again.');return false;}
}
function career(){
 var g=typeof G!=='undefined'&&G?G:{};
 var c=g.career||{};
 function get(api,fn){try{return window[api]&&typeof window[api][fn]==='function'?arr(window[api][fn]()):[];}catch(e){return [];}}
 var jobs=get('ypWorkExp','jobs');
 var featured=jobs[0]||null;
 try{if(window.ypWorkExp&&window.ypWorkExp.featured)featured=window.ypWorkExp.featured();}catch(e){}
 var skills=[],seen={};
 arr(g.keySkills).forEach(function(s){var n=clean(s&&typeof s==='object'?s.name:s),k=n.toLowerCase();if(n&&!seen[k]){seen[k]=1;skills.push(n);}});
 var tickets=arr(c.tickets).concat(arr(c.licenses)).filter(function(t){return t&&clean(t.name);}).map(function(t){return {name:clean(t.name),meta:t.expires&&day(t.expires)?'Expires '+day(t.expires):''};});
 var certs=get('ypCerts','certs').map(function(t){return {name:clean(t.name),meta:join([t.provider,t.doneY?'Completed '+mon(t.doneM,t.doneY):'',!t.noExpiry&&t.expY?'Expires '+mon(t.expM,t.expY):'']),provider:clean(t.provider),dates:join([t.doneY?'Completed '+mon(t.doneM,t.doneY):'',!t.noExpiry&&t.expY?'Expires '+mon(t.expM,t.expY):''])};});
 var education=get('ypEducation','items');
 var occupation=clean(featured?featured.title:c.occupation&&c.occupation.name);
 return {jobs:jobs,featured:featured,skills:skills,tickets:tickets,certs:certs,education:education,occupation:occupation,
  has:!!(jobs.length||skills.length||tickets.length||certs.length||education.length||occupation)};
}
function experience(d){
 var now=new Date(),endNow=now.getFullYear()*12+now.getMonth()+1,ranges=[];
 d.jobs.forEach(function(j){var a=j.startY*12+j.startM,b=j.current?endNow:j.endY*12+(j.endM||1);if(a&&b>=a)ranges.push([a,Math.min(b,endNow)]);});
 ranges=ranges.filter(function(r){return r[1]>=r[0];}).sort(function(a,b){return a[0]-b[0];});
 var total=0,gap=false,cur=null;
 ranges.forEach(function(r){if(!cur){cur=r.slice();return;}if(r[0]<=cur[1]){cur[1]=Math.max(cur[1],r[1]);}else{if(r[0]-cur[1]>6)gap=true;total+=cur[1]-cur[0];cur=r.slice();}});
 if(cur)total+=cur[1]-cur[0];
 return {years:Math.floor(total/12),gap:gap};
}
function suggested(d){
 var e=experience(d);
 if(!d.jobs.length||(d.jobs.length===1&&e.years<2))return 'entry';
 if(e.gap||(d.tickets.length&&d.tickets.length+d.certs.length>=2&&d.skills.length>=2))return 'skills';
 return 'classic';
}
function chosen(d){var r=saved();return OPTIONS.some(function(o){return o.id===r.option;})?r.option:suggested(d);}
function listText(a){if(a.length<2)return a[0]||'';return a.slice(0,-1).join(', ')+' and '+a[a.length-1];}
function summaries(d){
 var e=experience(d),sk=d.skills.slice(0,4),out=[];
 var first;
 if(d.occupation){
  first=d.occupation+(e.years>=1?' with '+e.years+(e.years===1?' year':' years')+' of work experience.':'.');
 }else if(d.education.length){
  first=d.education[0].studying?'Currently studying '+d.education[0].qual+'.':'Completed '+d.education[0].qual+'.';
 }else first='Ready to bring my skills and enthusiasm to a new role.';
 var skill=sk.length?'Skills include '+listText(sk)+'.':'';
 var ach='';
 d.jobs.some(function(j){if(j.ach&&j.ach.length){ach=j.ach[0];return true;}return false;});
 if(ach&&!/[.!?]$/.test(ach))ach+='.';
 var cred=d.tickets.concat(d.certs).slice(0,3).map(function(t){return t.name;});
 out.push(join([first,skill,ach?('Career achievement: '+ach):''],' '));
 out.push(join([sk.length?'I bring skills in '+listText(sk)+'.':first,cred.length?'My training includes '+listText(cred)+'.':'',d.education.length?(d.education[0].studying?'Currently studying ':'Education: ')+d.education[0].qual+'.':''],' '));
 var recent=d.featured;
 out.push(join([recent?(recent.current?'Currently working as ':'Most recently worked as ')+recent.title+' at '+recent.company+'.':first,
  recent&&recent.resp&&recent.resp.length?recent.resp[0]:'',
  sk.length?'I look forward to using my skills in '+listText(sk.slice(0,3))+' in my next role.':'I look forward to contributing to a new team.'],' '));
 return out.filter(function(s,i){return s&&out.indexOf(s)===i;});
}
function summary(d){var r=saved();return typeof r.summary==='string'?r.summary:summaries(d)[0];}
function jobDates(j){return join([mon(j.startM,j.startY),j.current?'Present':mon(j.endM,j.endY)],' – ');}
function eduMeta(e){return join([e.level&&e.level!==e.qual?e.level:'',e.studying?'Still Studying':e.year]);}

function sectionTitle(k,id){
 if(k==='credentials')return id==='skills'?'Tickets, Licences And Certificates':id==='entry'?'Certificates And Tickets':'Licences And Certificates';
 return {summary:'Career Summary',skills:'Key Skills',work:'Work Experience',projects:'Projects',education:'Education',referees:'Referees'}[k];
}
function projectItem(p){
 return {title:clean(p.name),meta:join([p.position,p.employer]),date:clean(p.dates)};
}
/* Previously shared copies stored projects within each job. */
function documentSections(doc){
 var out=[],current=arr(doc.sections),hasProjects=current.some(function(sec){return sec.key==='projects';});
 current.forEach(function(sec){
  if(sec.key!=='work'||!arr(sec.items).some(function(it){return arr(it.projects).length;})){out.push(sec);return;}
  var projects=[];
  var items=arr(sec.items).map(function(it){
   var copy=Object.assign({},it);
   arr(it.projects).forEach(function(p){projects.push(projectItem(p));});
   delete copy.projects;return copy;
  });
  out.push(Object.assign({},sec,{items:items}));
  if(projects.length&&!hasProjects)out.push({key:'projects',title:'Projects',items:projects});
 });
 return out;
}
function hiddenSections(r){
 var h=arr(r.hidden).slice();
 // Earlier resumes hid projects together with Work Experience.
 if(!r.projectsSeparate&&h.indexOf('work')>=0&&h.indexOf('projects')<0)h.push('projects');
 return h;
}

function privacySettings(){
 var c=typeof G!=='undefined'&&G&&G.career&&typeof G.career==='object'?G.career:{};
 var p=c.privacy&&typeof c.privacy==='object'&&!Array.isArray(c.privacy)?c.privacy:{};
 return {
  nameToBusinesses:p.nameToBusinesses===true,
  photoToBusinesses:p.photoToBusinesses===true,
  contactOnShared:p.contactOnShared===true,
  photoOnShared:p.photoOnShared===true
 };
}
/* The server stores the complete copy privately and applies the owner's
   current privacy switches each time a shared link is opened. */
function sharedSnapshot(){
 return snapshot();
}
function snapshot(id){
 var d=career(),r=saved(),p=r.details||{},o=option(id||chosen(d)),sections=[];
 o.order.forEach(function(k){
  if(hiddenSections(r).indexOf(k)>=0)return;
  var items=[];
  if(k==='summary'){if(clean(summary(d)))items.push({text:summary(d).trim()});}
  if(k==='skills'&&d.skills.length)items.push({text:d.skills.join(', ')});
  if(k==='work')d.jobs.forEach(function(j,i){
   var groups=[],resp=arr(j.resp),ach=arr(j.ach);
   if(o.id==='skills'){if(ach.length)groups.push({label:'Achievements',lines:ach.slice(0,2)});else if(resp.length)groups.push({label:'',lines:resp.slice(0,1)});}
   else if(o.id==='entry'){if(resp.length)groups.push({label:'',lines:resp.slice(0,i===0?3:2)});if(ach.length)groups.push({label:'Achievements',lines:ach.slice(0,2)});}
   else{if(resp.length)groups.push({label:'Main Responsibilities',lines:resp});if(ach.length)groups.push({label:'Achievements',lines:ach});}
   var work={title:j.title,meta:join([j.company,j.location]),date:jobDates(j),groups:groups};
   items.push(work);
  });
  if(k==='projects')d.jobs.forEach(function(j){arr(j.projects).forEach(function(p){
   items.push(projectItem({name:clean(p.name),position:clean(p.position),employer:clean(j.company),
    dates:window.ypWorkExp&&window.ypWorkExp.projectDates?window.ypWorkExp.projectDates(p):jobDates(p)}));
  });});
  if(k==='education')d.education.forEach(function(e){items.push({title:e.qual,meta:join([e.place,eduMeta(e)])});});
  if(k==='credentials'){
   var cred=o.id==='entry'?d.certs.concat(d.tickets):d.tickets.concat(d.certs);
   cred.forEach(function(t){items.push({title:t.name,meta:t.meta,compact:true});});
  }
  if(k==='referees')items.push({text:clean(r.referees)?r.referees.trim():'Available On Request'});
  if(items.length)sections.push({key:k,title:sectionTitle(k,o.id),items:items});
 });
 var doc={v:1,option:o.id,name:clean(p.name),occupation:d.occupation,contact:join([p.mobile,p.email,p.suburb]),sections:sections};
 var photo=playerPhoto();
 if(photo)doc.photo=photo;
 return doc;
}

/* ---------- shared layout for previews and PDF ---------- */
function pdfChar(c){
 if(ENC[c]!=null)return c;
 var n=c.normalize('NFKD').replace(/[\u0300-\u036f]/g,'');
 if(n&&Array.from(n).every(function(x){return ENC[x]!=null;}))return n;
 if(c==='\t'||c==='\u00a0')return ' ';
 return '?';
}
function pdfText(s){return Array.from(str(s).normalize('NFC')).map(function(c){return c==='\n'?c:pdfChar(c);}).join('');}
function width(s,size,bold){var a=bold?METRICS.b:METRICS.r,n=0;for(var i=0;i<s.length;i++){var code=ENC[s[i]];n+=code!=null?a[code-32]:556;}return n*size/1000;}
function wrap(text,size,bold,max){
 var out=[];
 pdfText(text).split('\n').forEach(function(p){
  var words=p.split(/\s+/).filter(Boolean),line='';
  words.forEach(function(word){
   var test=line?line+' '+word:word;
   if(width(test,size,bold)<=max){line=test;return;}
   if(line){out.push(line);line='';}
   while(width(word,size,bold)>max&&word.length>1){
    var n=1;while(n<word.length&&width(word.slice(0,n+1),size,bold)<=max)n++;
    out.push(word.slice(0,n));word=word.slice(n);
   }
   line=word;
  });
  out.push(line);
 });
 return out;
}
function layoutAt(doc,scale,screenWidth){
 var W=screenWidth||PRINT_PAGE.w,H=screenWidth?Infinity:PRINT_PAGE.h,M=screenWidth?18:PRINT_PAGE.m;
 var pages=[],page,y=0,modern=doc.option==='modern';
 var dark='#3d4a63',navy='#0b2545',accent=modern?'#1557c0':navy;
 var headerInset=0;
 function newPage(){page=[];pages.push(page);y=screenWidth?24:44;}
 function text(s,x,size,bold,color){page.push({t:'text',x:x,y:y+size,s:s,size:size,bold:!!bold,color:color||dark});}
 function lines(s,size,bold,color,indent){
  indent=indent||0;
  var lh=size*1.32;
  wrap(s,size,bold,W-2*M-indent-headerInset).forEach(function(l){
   if(y+lh>H-42)newPage();
   text(l,M+indent,size,bold,color);y+=lh;
  });
 }
 function ensure(n){if(y+n>H-42)newPage();}
 newPage();
 var hc=modern?'#ffffff':navy,headStart=0;
 if(modern){page.push({t:'rect',x:0,y:0,w:W,h:0,color:navy});y=screenWidth?24:32;}
 var photo=templatePhoto(doc.photo),photoW=0,photoH=0,photoTop=y,firstPage=page;
 if(photo){
  photoW=screenWidth?64:Math.round(76*Math.max(scale,.88));
  photoH=Math.round(photoW*224/190);
  headerInset=photoW+12;
 }
 lines(doc.name||'Your Resume',screenWidth?28:25*Math.max(scale,.88),true,hc);
 y+=3;
 if(doc.occupation){lines(doc.occupation,13*scale,true,modern?'#ffffff':dark);y+=4;}
 if(doc.contact){
  var contactColor=modern?'#ffffff':dark,contactSize=10.5*scale;
  if(screenWidth&&width(pdfText(doc.contact),contactSize,false)>W-2*M-headerInset){
   var contactParts=str(doc.contact).split(/\s*\|\s*/).map(clean).filter(Boolean);
   var longEmail=contactParts.some(function(part){return part.indexOf('@')>=0&&width(pdfText(part),contactSize,false)>W-2*M-headerInset;});
   if(photo&&longEmail&&page===firstPage){
    y=Math.max(y,photoTop+photoH+6);
    headerInset=0;
   }
   contactParts.forEach(function(part){
    var available=W-2*M-headerInset,encoded=pdfText(part),partWidth=width(encoded,contactSize,false);
    if(part.indexOf('@')>=0){
     var fit=partWidth>available?contactSize*available/partWidth:contactSize;
     ensure(fit*1.32);text(encoded,M,fit,false,contactColor);y+=fit*1.32;
    }else lines(part,contactSize,false,contactColor);
   });
  }else lines(doc.contact,contactSize,false,contactColor);
 }
 if(photo){
  firstPage.push({t:'image',x:W-M-photoW,y:photoTop,w:photoW,h:photoH,src:photo});
  if(page===firstPage)y=Math.max(y,photoTop+photoH);
 }
 headerInset=0;
 y+=modern?22:12;
 if(modern)page[0].h=y;
 else page.push({t:'rect',x:M,y:y,w:W-2*M,h:1.5,color:'#ff8a33'});
 y+=16*scale;
 documentSections(doc).forEach(function(sec){
  ensure(65*scale);
  lines(sec.title,13.5*scale,true,accent);
  y+=2;
  page.push({t:'rect',x:M,y:y,w:W-2*M,h:.6,color:'#d4dcea'});
  y+=8*scale;
  arr(sec.items).forEach(function(it){
   ensure((it.compact?30:48)*scale);
   if(it.title)lines(it.title,11.5*scale,true,navy);
   if(it.meta)lines(it.meta,10.5*scale,false,dark);
   if(it.date)lines(it.date,10*scale,false,dark);
   if(it.text)lines(it.text,11*scale,false,dark);
   arr(it.groups).forEach(function(g){
    y+=3*scale;
    ensure(28*scale);
    if(g.label)lines(g.label,10.5*scale,true,dark);
    arr(g.lines).forEach(function(l){
     ensure(11*scale*1.32);
     text('\u2022',M+3,11*scale,false,dark);
     lines(l,11*scale,false,dark,15);
     y+=1.5*scale;
    });
   });
   y+=(it.compact?5:9)*scale;
  });
  y+=5*scale;
 });
 if(pages.length>1)pages.forEach(function(p,i){var s='Page '+(i+1)+' of '+pages.length;p.push({t:'text',x:(W-width(s,9,false))/2,y:H-23,s:s,size:9,bold:false,color:dark});});
 if(screenWidth)pages.screenHeight=Math.ceil(y+16);
 return pages;
}
function layout(doc){
 var p=layoutAt(doc,1);
 if(p.length>1){
  var scales=doc.option==='entry'?[.96,.92,.88,.84,.8,.76]:[.96,.92,.88];
  var best=p;
  for(var i=0;i<scales.length;i++){
   var q=layoutAt(doc,scales[i]);
   if(q.length<best.length)best=q;
   if(best.length===1)break;
  }
  return best;
 }
 return p;
}
/* Template photos: uploaded and fallback profile pictures are converted to
   portable JPEG copies, which can also be embedded in downloaded PDFs. */
var templatePhotoCache=new Map(),templatePhotoPending=new Map();
function templatePhoto(p){
 if(typeof p!=='string')return '';
 if(p.length<=160000&&/^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/i.test(p))return p;
 if(/^https:\/\//i.test(p)||/^(assets|images)\/[A-Za-z0-9_./-]+\.(webp|png|jpe?g|svg)$/i.test(p))return p;
 return '';
}
function prepareTemplatePhoto(src){
 src=templatePhoto(src);
 if(!src)return Promise.resolve('');
 if(templatePhotoCache.has(src))return Promise.resolve(templatePhotoCache.get(src).data);
 if(templatePhotoPending.has(src))return templatePhotoPending.get(src);
 var task=new Promise(function(resolve,reject){
  var img=new Image(),timer=setTimeout(function(){reject(new Error('The photo could not be loaded. Please try again.'));},12000);
  if(/^https:/i.test(src))img.crossOrigin='anonymous';
  img.onload=function(){
   clearTimeout(timer);
   try{
    var w=img.naturalWidth||190,h=img.naturalHeight||224;
    var c=document.createElement('canvas'),targetW=304,targetH=358;
    c.width=targetW;c.height=targetH;
    var g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,targetW,targetH);
    var ratio=targetW/targetH,sw=w,sh=h;
    if(w/h>ratio)sw=h*ratio;else sh=w/ratio;
    g.drawImage(img,(w-sw)/2,(h-sh)/2,sw,sh,0,0,targetW,targetH);
    var data=c.toDataURL('image/jpeg',.82);
    if(templatePhotoCache.size>=8)templatePhotoCache.delete(templatePhotoCache.keys().next().value);
    templatePhotoCache.set(src,{data:data,w:targetW,h:targetH});
    resolve(data);
   }catch(e){reject(new Error('The photo could not be loaded. Please try again.'));}
  };
  img.onerror=function(){clearTimeout(timer);reject(new Error('The photo could not be loaded. Please try again.'));};
  img.src=src;
 });
 templatePhotoPending.set(src,task);
 function done(){templatePhotoPending.delete(src);}
 task.then(done,done);
 return task;
}
function svgPage(commands,label){
 var ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.setAttribute('class','ypr-page');
 if(label){svg.setAttribute('role','img');svg.setAttribute('aria-label',label);}else svg.setAttribute('aria-hidden','true');
 var bg=document.createElementNS(ns,'rect');bg.setAttribute('width',W);bg.setAttribute('height',H);bg.setAttribute('fill','#fff');svg.appendChild(bg);
 commands.forEach(function(c){
  if(c.t==='image'){
   var im=document.createElementNS(ns,'image');
   im.setAttribute('x',c.x);im.setAttribute('y',c.y);im.setAttribute('width',c.w);im.setAttribute('height',c.h);
   im.setAttribute('preserveAspectRatio','xMidYMid slice');im.setAttribute('class','ypr-template-photo');
   im.setAttribute('href',c.src);svg.appendChild(im);
   prepareTemplatePhoto(c.src).catch(function(){});
   return;
  }
  var n=document.createElementNS(ns,c.t==='rect'?'rect':'text');
  n.setAttribute('x',c.x);n.setAttribute('y',c.y);n.setAttribute('fill',c.color);
  if(c.t==='rect'){n.setAttribute('width',c.w);n.setAttribute('height',c.h);}
  else{
   n.setAttribute('font-size',c.size);n.setAttribute('font-family','Arial, Helvetica, sans-serif');
   n.setAttribute('font-weight',c.bold?'700':'400');n.textContent=c.s;
   var tw=width(c.s,c.size,c.bold);if(tw>0){n.setAttribute('textLength',tw.toFixed(2));n.setAttribute('lengthAdjust','spacingAndGlyphs');}
  }
  svg.appendChild(n);
 });
 return svg;
}
function hex(s){return Array.from(pdfText(s)).map(function(c){return ('0'+(ENC[c]||63).toString(16)).slice(-2);}).join('');}
function rgb(c){return [1,3,5].map(function(i){return (parseInt(c.slice(i,i+2),16)/255).toFixed(3);}).join(' ');}
function num(n){return Number(n).toFixed(2);}
function unicodeHex(s){var out='FEFF';s=str(s);for(var i=0;i<s.length;i++)out+=('0000'+s.charCodeAt(i).toString(16)).slice(-4);return out;}
function makePDF(doc){
 var pages=layout(doc),objs=[];
 function add(s){objs.push(s);return objs.length;}
 add('');add('');
 var f1=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
 var f2=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
 var kids=[];
 var pdfImages={};
 pages.forEach(function(p){
  var content=p.map(function(c){
   if(c.t==='image'){
    var cached=templatePhotoCache.get(c.src);
    if(!cached)return '';
    if(!pdfImages[c.src]){
     var binary=atob(cached.data.split(',')[1]);
     var hexData='';for(var j=0;j<binary.length;j++)hexData+=('0'+binary.charCodeAt(j).toString(16)).slice(-2);
     hexData+='>';
     var imageIndex=Object.keys(pdfImages).length+1;
     var imageId=add('<< /Type /XObject /Subtype /Image /Width '+cached.w+' /Height '+cached.h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter [/ASCIIHexDecode /DCTDecode] /Length '+hexData.length+' >>\nstream\n'+hexData+'\nendstream');
     pdfImages[c.src]={name:'Im'+imageIndex,id:imageId};
    }
    return 'q '+num(c.w)+' 0 0 '+num(c.h)+' '+num(c.x)+' '+num(H-c.y-c.h)+' cm /'+pdfImages[c.src].name+' Do Q';
   }
   if(c.t==='rect')return rgb(c.color)+' rg '+num(c.x)+' '+num(H-c.y-c.h)+' '+num(c.w)+' '+num(c.h)+' re f';
   return 'BT /'+(c.bold?'F2':'F1')+' '+num(c.size)+' Tf '+rgb(c.color)+' rg 1 0 0 1 '+num(c.x)+' '+num(H-c.y)+' Tm <'+hex(c.s)+'> Tj ET';
  }).join('\n');
  var stream=add('<< /Length '+content.length+' >>\nstream\n'+content+'\nendstream');
  kids.push(add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources << /Font << /F1 '+f1+' 0 R /F2 '+f2+' 0 R >> '+(Object.keys(pdfImages).length?'/XObject << '+Object.keys(pdfImages).map(function(k){return '/'+pdfImages[k].name+' '+pdfImages[k].id+' 0 R ';}).join('')+'>> ':'')+'>> /Contents '+stream+' 0 R >>'));
 });
 objs[0]='<< /Type /Catalog /Pages 2 0 R /Lang (en-AU) >>';
 objs[1]='<< /Type /Pages /Count '+kids.length+' /Kids ['+kids.map(function(k){return k+' 0 R';}).join(' ')+'] >>';
 var info=add('<< /Title <'+unicodeHex((doc.name||'Your')+' Resume')+'> /Author <'+unicodeHex(doc.name||'')+'> /Creator (Your Plot) >>');
 var out='%PDF-1.4\n',offsets=[0];
 objs.forEach(function(o,i){offsets.push(out.length);out+=(i+1)+' 0 obj\n'+o+'\nendobj\n';});
 var xref=out.length;
 out+='xref\n0 '+(objs.length+1)+'\n0000000000 65535 f \n';
 offsets.slice(1).forEach(function(o){out+=('0000000000'+o).slice(-10)+' 00000 n \n';});
 out+='trailer\n<< /Size '+(objs.length+1)+' /Root 1 0 R /Info '+info+' 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
 var bytes=new Uint8Array(out.length);for(var i=0;i<out.length;i++)bytes[i]=out.charCodeAt(i)&255;
 return new Blob([bytes],{type:'application/pdf'});
}
function filename(doc){
 var n=clean(doc.name).normalize('NFC').replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-+|-+$/g,'');
 return (n||'My')+'-Resume.pdf';
}
function downloadBlob(blob,name){
 var url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=name;a.rel='noopener';a.style.display='none';
 document.body.appendChild(a);a.click();a.remove();
 setTimeout(function(){URL.revokeObjectURL(url);},120000);
}
function iosStandalone(){return navigator.standalone===true||(/iPhone|iPad|iPod/.test(navigator.userAgent)&&window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches);}
function exportPDF(doc,send){
 var exportPhoto=templatePhoto(doc.photo);
 if(exportPhoto&&!templatePhotoCache.has(exportPhoto)){
  return prepareTemplatePhoto(exportPhoto).then(function(){return exportPDF(doc,send);},function(e){
   if(typeof toast==='function')toast(e.message);
  });
 }
 var blob=makePDF(doc),name=filename(doc),file=null;
 try{file=new File([blob],name,{type:'application/pdf'});}catch(e){}
 var can=false;
 try{can=!!(file&&navigator.share&&navigator.canShare&&navigator.canShare({files:[file]}));}catch(e){}
 if(can&&(send||iosStandalone())){
  try{
   return Promise.resolve(navigator.share({files:[file],title:name.replace(/\.pdf$/,'')})).catch(function(e){
    if(e&&e.name==='AbortError')return;
    downloadBlob(blob,name);
   });
  }catch(e){}
 }
 downloadBlob(blob,name);
 return Promise.resolve();
}

/* ---------- Resume feed ---------- */
function redraw(){
 if(typeof ypFeedSectionName==='function'&&ypFeedSectionName()==='career'){
  updateCareerResume(true);return;
 }
 if(typeof ypFeedSectionName==='function'&&ypFeedSectionName()==='resume'){
  var f=document.getElementById('yp-feed');if(f)f.dataset.key='';
  if(typeof ypSyncFeed==='function')ypSyncFeed();
  if(typeof ypSyncNav==='function')ypSyncNav();
 }
}
function scrollToCard(id){
 var f=document.getElementById('yp-feed');
 if(f&&f.dataset.section==='career')id='career-'+id;
 var c=document.getElementById(id);
 if(f&&c)f.scrollTo({top:Math.max(0,f.scrollTop+c.getBoundingClientRect().top-f.getBoundingClientRect().top-8),behavior:'smooth'});
}
function card(id,title){
 var c=el('section','ypr-card');c.id='yp-resume-'+id;c.setAttribute('aria-label',title);
 var head=el('div','ypr-head'),h=el('h2','ypr-heading',title);head.appendChild(h);c.appendChild(head);return c;
}
function finish(c,id){c.dataset.feedSection='resume-'+id;return c;}
function box(parent){var b=el('div','ypr-box');parent.appendChild(b);return b;}
function actions(parent){var a=el('div','ypr-actions');parent.appendChild(a);return a;}
function field(parent,key,label,value,type,auto,max,onInput){
 var id='ypr-'+key,wrap=el('div','ypr-field'),l=el('label','',label);
 l.htmlFor=id;
 var input=el(type==='textarea'?'textarea':'input','ypr-input');input.id=id;input.dataset.yprField=key;
 if(type!=='textarea')input.type=type||'text';else input.rows=key==='summary'?5:4;
 if(auto)input.autocomplete=auto;
 if(max)input.maxLength=max;
 input.value=str(value);
 if(onInput)input.addEventListener('input',function(){onInput(input.value);});
 wrap.append(l,input);parent.appendChild(wrap);return input;
}
function bullets(parent,label,items){
 if(!items||!items.length)return;
 parent.appendChild(el('h4','ypr-label',label));
 var ul=el('ul','ypr-bullets');items.forEach(function(t){ul.appendChild(el('li','',t));});parent.appendChild(ul);
}
function openCareer(id){
 ypShowFeed('career',id||null);
 if(typeof ypSyncNav==='function')ypSyncNav();
}
function openCareerResume(section,focusName){
 openCareer();
 var f=document.getElementById('yp-feed');
 var c=document.getElementById('career-yp-resume-'+section)||document.getElementById('career-yp-resume-details');
 if(c&&c.id==='career-yp-resume-details'){
  var toggle=c.querySelector(':scope > .yp-feed-head .yp-money-toggle');
  if(toggle&&toggle.getAttribute('aria-expanded')!=='true')toggle.click();
 }
 if(f&&c){
  var top=c.id==='career-yp-resume-details'?0:Math.max(0,f.scrollTop+c.getBoundingClientRect().top-f.getBoundingClientRect().top-8);
  f.scrollTo({top:top,behavior:'instant'});
 }
 if(focusName){
  var input=document.getElementById('career-ypr-name');
  if(input)input.focus({preventScroll:true});
 }
}
function safeProfilePhoto(p){return typeof p==='string'&&p.length<=160000&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(p)?p:'';}
function cropAvatar(){
 var f=document.getElementById('yp-feed');
 if(f&&f.dataset.section==='career'){
  var preview=f.querySelector('#career-yp-resume-details .ypr-career-contact-photo')||f.querySelector('#career-yp-resume-details .ypr-photo-preview');
  if(preview)return preview;
 }
 return document.querySelector('#yp-resume-profile .ypr-avatar');
}
function photoRatio(){
 var ratio=190/224,avatar=cropAvatar();
 if(avatar){
  var rect=avatar.getBoundingClientRect();
  if(rect.width>0&&rect.height>0)ratio=rect.width/rect.height;
 }
 return ratio;
}
function encodePhoto(img,sx,sy,sw,sh,max,limit){
 var quality=.78,data='';
 for(var attempt=0;attempt<8;attempt++){
  var scale=Math.min(1,max/Math.max(sw,sh)),c=document.createElement('canvas');
  c.width=Math.max(1,Math.round(sw*scale));c.height=Math.max(1,Math.round(sh*scale));
  var g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
  g.drawImage(img,sx,sy,sw,sh,0,0,c.width,c.height);
  data=c.toDataURL('image/jpeg',quality);
  if(data.length<=limit)break;
  if(quality>.5)quality-=.14;else max=Math.round(max*.75);
 }
 if(!safeProfilePhoto(data))throw new Error('Picture too large');
 return data;
}
function loadProfilePhoto(input){
 return new Promise(function(resolve,reject){
  if(!input){reject(new Error('No picture'));return;}
  var isFile=typeof input!=='string',url=isFile?URL.createObjectURL(input):input,img=new Image();
  function done(){if(isFile)URL.revokeObjectURL(url);}
  img.onload=function(){
   try{
    var w=img.naturalWidth,h=img.naturalHeight;
    if(!w||!h)throw new Error('No picture');
    var source=isFile?encodePhoto(img,0,0,w,h,1200,100000):input;
    done();resolve({img:img,source:source});
   }catch(e){done();reject(e);}
  };
  img.onerror=function(){done();reject(new Error('Picture could not be read'));};
  img.src=url;
 });
}
function openPhotoCrop(loaded,previous,onConfirm,onCancel){
 var img=loaded.img,w=img.naturalWidth,h=img.naturalHeight,ratio=photoRatio();
 var zoom=1,cx=.5,cy=.5,closed=false,pointers=new Map();
 if(previous&&typeof previous.zoom==='number'){
  zoom=Math.max(1,Math.min(4,previous.zoom));
  cx=typeof previous.x==='number'?previous.x:.5;
  cy=typeof previous.y==='number'?previous.y:.5;
 }
 var overlay=el('dialog','ypr-crop-overlay');overlay.id='ypr-crop';
 overlay.setAttribute('aria-labelledby','ypr-crop-title');
 var panel=el('div','ypr-crop-panel'),title=el('h2','ypr-crop-title','Crop Photo');title.id='ypr-crop-title';
 var hint=el('p','ypr-crop-hint','Drag the photo to position it. Pinch or use the slider to zoom.');
 var frame=el('div','ypr-crop-frame');frame.id='ypr-crop-frame';frame.tabIndex=0;
 frame.setAttribute('role','group');frame.setAttribute('aria-label','Photo position. Use arrow keys to move the photo.');
 frame.style.aspectRatio=String(ratio);
 frame.style.setProperty('--ypr-crop-ratio',String(ratio));
 var avatar=cropAvatar();
 if(avatar){
  var ar=avatar.getBoundingClientRect(),radius=getComputedStyle(avatar).borderRadius;
  // Scale the profile card's corner radii to the larger crop frame.
  frame.dataset.radius=radius;frame.dataset.avatarWidth=String(ar.width);
 }
 var canvas=el('canvas','ypr-crop-canvas');canvas.setAttribute('aria-hidden','true');frame.appendChild(canvas);
 var zoomRow=el('div','ypr-crop-zoom'),zoomLabel=el('label','','Zoom'),slider=el('input');
 slider.type='range';slider.id='ypr-crop-zoom';slider.min='1';slider.max='4';slider.step='.01';slider.value=String(zoom);
 zoomLabel.htmlFor=slider.id;
 var reset=button('Reset',function(){zoom=1;cx=.5;cy=.5;draw();},'ypr-soft','ypr-crop-reset');
 zoomRow.append(zoomLabel,slider,reset);
 var error=el('p','ypr-error');error.setAttribute('role','alert');
 var acts=el('div','ypr-actions');
 var cancel=button('Cancel',function(){close();if(onCancel)onCancel();},'ypr-soft','ypr-crop-cancel');
 var confirm=button('Use Photo',function(){
  try{
   var c=area();
   var data=encodePhoto(img,c.x,c.y,c.w,c.h,640,60000);
   var settings={zoom:zoom,x:cx,y:cy};
   close();onConfirm(data,loaded.source,settings);
  }catch(e){error.textContent='This photo could not be saved. Please choose another photo.';}
 },'ypr-primary','ypr-crop-confirm');
 acts.append(cancel,confirm);
 panel.append(title,hint,frame,zoomRow,error,acts);overlay.appendChild(panel);

 function area(){
  var cw,ch;
  if(w/h>ratio){ch=h;cw=h*ratio;}else{cw=w;ch=w/ratio;}
  cw/=zoom;ch/=zoom;
  var hx=cw/w/2,hy=ch/h/2;
  cx=Math.max(hx,Math.min(1-hx,cx));cy=Math.max(hy,Math.min(1-hy,cy));
  return {x:Math.max(0,cx*w-cw/2),y:Math.max(0,cy*h-ch/2),w:cw,h:ch};
 }
 function draw(){
  var c=area(),rect=frame.getBoundingClientRect();
  var dpr=Math.min(2,window.devicePixelRatio||1);
  var width=Math.max(1,Math.round((rect.width||300)*dpr)),height=Math.max(1,Math.round((rect.height||300/ratio)*dpr));
  if(canvas.width!==width)canvas.width=width;
  if(canvas.height!==height)canvas.height=height;
  var g=canvas.getContext('2d');
  g.fillStyle=getComputedStyle(overlay).getPropertyValue('--yp-white').trim()||'#fff';
  g.fillRect(0,0,width,height);g.drawImage(img,c.x,c.y,c.w,c.h,0,0,width,height);
  slider.value=String(zoom);
  var aw=Number(frame.dataset.avatarWidth)||0;
  if(aw&&rect.width&&frame.dataset.radius){
   var factor=rect.width/aw;
   frame.style.borderRadius=frame.dataset.radius.split(' ').map(function(v){return (parseFloat(v)*factor)+'px';}).join(' ');
  }
 }
 function point(x,y){
  var r=frame.getBoundingClientRect();
  return {x:(x-r.left)/r.width,y:(y-r.top)/r.height};
 }
 function gesture(){
  var list=Array.from(pointers.values());
  if(!list.length)return null;
  if(list.length===1)return {mid:point(list[0].x,list[0].y),distance:0,count:1};
  var a=list[0],b=list[1];
  return {mid:point((a.x+b.x)/2,(a.y+b.y)/2),distance:Math.hypot(a.x-b.x,a.y-b.y),count:2};
 }
 function transform(from,to,nextZoom){
  var before=area();
  var ix=cx+(from.x-.5)*before.w/w,iy=cy+(from.y-.5)*before.h/h;
  zoom=Math.max(1,Math.min(4,nextZoom));
  var after=area();
  cx=ix-(to.x-.5)*after.w/w;cy=iy-(to.y-.5)*after.h/h;
  draw();
 }
 frame.addEventListener('pointerdown',function(e){
  e.preventDefault();
  if(pointers.size>=2)return;
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  try{frame.setPointerCapture(e.pointerId);}catch(err){}
 });
 frame.addEventListener('pointermove',function(e){
  if(!pointers.has(e.pointerId))return;
  e.preventDefault();
  var before=gesture();
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  var after=gesture(),next=zoom;
  if(before.count===2&&after.count===2&&before.distance>0)next=zoom*after.distance/before.distance;
  transform(before.mid,after.mid,next);
 });
 function endPointer(e){pointers.delete(e.pointerId);}
 frame.addEventListener('pointerup',endPointer);
 frame.addEventListener('pointercancel',endPointer);
 frame.addEventListener('lostpointercapture',endPointer);
 frame.addEventListener('touchmove',function(e){if(e.cancelable)e.preventDefault();},{passive:false});
 frame.addEventListener('wheel',function(e){
  e.preventDefault();var p=point(e.clientX,e.clientY);
  transform(p,p,zoom*Math.exp(-e.deltaY*.002));
 },{passive:false});
 frame.addEventListener('keydown',function(e){
  var moves={ArrowLeft:[-.05,0],ArrowRight:[.05,0],ArrowUp:[0,-.05],ArrowDown:[0,.05]};
  var m=moves[e.key];if(!m)return;
  e.preventDefault();transform({x:.5,y:.5},{x:.5+m[0],y:.5+m[1]},zoom);
 });
 slider.addEventListener('input',function(){transform({x:.5,y:.5},{x:.5,y:.5},Number(slider.value));});
 function close(){
  if(closed)return;closed=true;
  window.removeEventListener('resize',draw);
  if(overlay.open)overlay.close();
  overlay.remove();
  if(ui.closeCrop===close)ui.closeCrop=null;
 }
 overlay.addEventListener('cancel',function(e){e.preventDefault();close();if(onCancel)onCancel();});
 overlay.addEventListener('keydown',function(e){e.stopPropagation();});
 if(ui.closeCrop)ui.closeCrop();
 ui.closeCrop=close;
 document.body.appendChild(overlay);
 overlay.showModal();
 draw();
 confirm.focus({preventScroll:true});
}
function detailsForm(parent,first){
 var r=saved();
 if(!ui.draft)ui.draft=Object.assign({name:'',mobile:'',email:accountEmail(),suburb:''},r.details||{});
 var b=box(parent),form=el('form','ypr-form');form.noValidate=true;b.appendChild(form);
 if(first){var intro=para('Add your contact details to create your resumes.');intro.classList.add('ypr-wide');form.appendChild(intro);}
 form.classList.add('ypr-details-form');
 if(!ui.draft.email&&!ui.draft._email&&!r.details)ui.draft.email=accountEmail();
 var defs=[['name','Full Name','text','name',100],['mobile','Mobile','tel','tel',40],['suburb','Suburb/City','text','address-level2',80],['email','Email','email','email',150]];
 defs.forEach(function(f){
  var input=field(form,f[0],f[1],ui.draft[f[0]],f[2],f[3],f[4],function(v){ui.draft[f[0]]=v;ui.draft['_'+f[0]]=true;});
  if(f[0]==='name')input.required=true;
  if(f[0]==='name'||f[0]==='email')input.parentNode.classList.add('ypr-wide');
 });
 var pd=ui.photoDraft;
 if(!pd)pd=ui.photoDraft={value:playerPhoto(),source:safeProfilePhoto(r.photoSource),crop:r.photoCrop||null,changed:false,processing:false,token:0,error:'',paint:null};
 var pic=el('div','ypr-photo-upload ypr-wide');
 var picLabel=el('div','ypr-photo-label','Profile Photo (Optional)');
 var picRow=el('div','ypr-photo-row'),preview=el('div','ypr-photo-preview'),controls=el('div','ypr-photo-controls');
 var file=el('input','ypr-photo-file');file.type='file';file.accept='image/*';file.id='ypr-photo';file.setAttribute('aria-label','Profile Photo (Optional)');
 var choose=el('label','ypr-btn ypr-soft ypr-photo-choose','Choose Photo');choose.htmlFor=file.id;choose.id='ypr-photo-choose';
 var removePic=button('Remove Photo',function(){
  if(ui.photoDraft!==pd)return;
  pd.token++;pd.processing=false;pd.error='';pd.value='';pd.source='';pd.crop=null;pd.changed=pd.value!==playerPhoto();
  err.textContent='';if(pd.paint)pd.paint();
 },'ypr-soft','ypr-photo-remove');
 var picStatus=el('p','ypr-photo-status');picStatus.setAttribute('role','status');
 var recrop=button('Crop Photo',function(){
  if(ui.photoDraft!==pd||pd.processing||!pd.value)return;
  var source=pd.source||safeProfilePhoto(pd.value);
  if(source)beginCrop(source,false);
 },'ypr-soft','ypr-photo-crop');
 controls.append(file,choose,recrop,removePic);picRow.append(preview,controls);pic.append(picLabel,picRow,picStatus);form.appendChild(pic);
 var syncPhotoCancel=function(){};
 pd.paint=function(){
  preview.replaceChildren();
  if(pd.value){
   var img=el('img');img.alt='Profile Photo Preview';img.src=pd.value;
   img.addEventListener('error',function(){img.remove();});
   preview.appendChild(img);
  }else{
   var nm=clean(ui.draft&&ui.draft.name)||clean(G.username)||'Your Career';
   var initials=nm.split(/\s+/).filter(Boolean).slice(0,2).map(function(x){return Array.from(x)[0];}).join('').toUpperCase();
   var initial=el('span','',initials||'YP');initial.setAttribute('aria-hidden','true');preview.appendChild(initial);
  }
  choose.textContent=pd.value?'Change Photo':'Choose Photo';
  removePic.hidden=!pd.value&&!pd.processing;
  recrop.hidden=!pd.value||!safeProfilePhoto(pd.source||pd.value);
  recrop.disabled=pd.processing;
  picStatus.textContent=pd.processing?'Preparing Photo…':pd.error;
  picStatus.classList.toggle('ypr-photo-error',!!pd.error);
  syncPhotoCancel();
 };
 function beginCrop(input,isNew){
  var token=++pd.token,owner=G;
  pd.processing=true;pd.error='';err.textContent='';if(pd.paint)pd.paint();
  loadProfilePhoto(input).then(function(loaded){
   if(ui.photoDraft!==pd||pd.token!==token)return;
   if(G!==owner){pd.processing=false;if(pd.paint)pd.paint();return;}
   openPhotoCrop(loaded,isNew?null:pd.crop,function(data,source,settings){
    if(ui.photoDraft!==pd||pd.token!==token)return;
    pd.processing=false;
    if(G===owner){pd.value=data;pd.source=source;pd.crop=settings;pd.changed=true;}
    if(pd.paint)pd.paint();
   },function(){
    if(ui.photoDraft!==pd||pd.token!==token)return;
    pd.processing=false;if(pd.paint)pd.paint();
   });
  },function(){
   if(ui.photoDraft!==pd||pd.token!==token)return;
   pd.processing=false;pd.error='This photo could not be opened. Please choose another photo.';if(pd.paint)pd.paint();
  });
 }
 file.addEventListener('change',function(){
  var f=file.files&&file.files[0];file.value='';if(!f||ui.photoDraft!==pd)return;
  beginCrop(f,true);
 });
 form.insertBefore(pic,form.querySelector('[data-ypr-field="name"]').parentNode);
 var err=el('p','ypr-error');err.setAttribute('role','alert');form.appendChild(err);
 var a=actions(form),submit=el('button','ypr-btn '+(first?'ypr-primary':'ypr-soft'),first?'Create My Resumes':'Save Details');a.classList.add('ypr-wide');submit.type='submit';submit.id='ypr-save-details';a.appendChild(submit);
 if(!first){
  var cancel=button('Cancel',function(){ui.editDetails=false;ui.draft=null;ui.photoDraft=null;redraw();},'ypr-soft','ypr-cancel-details');
  function syncCancel(){
   var changed=defs.some(function(f){return clean(form.querySelector('[data-ypr-field="'+f[0]+'"]').value)!==clean((saved().details||{})[f[0]]);});
   cancel.hidden=!changed&&!pd.changed&&!pd.processing;
  }
  form.addEventListener('input',syncCancel);syncCancel();syncPhotoCancel=syncCancel;a.appendChild(cancel);
 }else{
  // On first creation, Cancel discards an unsaved photo choice.
  var firstCancel=button('Cancel',function(){
   ui.photoDraft=null;
   var f=document.getElementById('yp-feed');if(f)f.dataset.key='';
   redraw();
  },'ypr-soft','ypr-cancel-details');
  syncPhotoCancel=function(){firstCancel.hidden=!pd.changed&&!pd.processing;};
  a.appendChild(firstCancel);
 }
 pd.paint();
 form.addEventListener('submit',function(e){
  e.preventDefault();
  if(pd.processing){err.textContent='Your photo is being prepared. Please save again in a moment.';return;}
  var p={};defs.forEach(function(f){p[f[0]]=clean(form.querySelector('[data-ypr-field="'+f[0]+'"]').value);});
  if(!p.name){err.textContent='Enter your full name.';form.querySelector('[data-ypr-field="name"]').focus();return;}
  if(p.email&&!/^\S+@\S+\.\S+$/.test(p.email)){err.textContent='Enter an email address such as name@example.com.';form.querySelector('[data-ypr-field="email"]').focus();return;}
  if(!p.email&&!p.mobile){err.textContent='Enter your mobile number or email address.';form.querySelector('[data-ypr-field="email"]').focus();return;}
  if(persist(function(n){n.details=p;if(pd.changed){
   n.photo=safeProfilePhoto(pd.value);
   if(n.photo){n.photoSource=safeProfilePhoto(pd.source);n.photoCrop=pd.crop;}
   else{delete n.photoSource;delete n.photoCrop;}
  }if(!n.option)n.option=suggested(career());})){
   ui.editDetails=false;ui.draft=null;ui.photoDraft=null;redraw();
   if(first)scrollToCard('yp-resume-options');
  }
 });
}

var ICONS={
 location:'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
 mobile:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.8 2.1Z"/>',
 email:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
 send:'<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
 project:'<path d="M12 3 3 8v9l9 5 9-5V8Z"/><path d="m3 8 9 5 9-5M12 13v9"/>',
 ticket:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="11" r="2"/><path d="M6 16c.5-2 4.5-2 5 0M14 10h4M14 14h4"/>',
 cert:'<circle cx="12" cy="9" r="6"/><path d="m9 9 2 2 4-4M8.5 14 7 22l5-3 5 3-1.5-8"/>',
 education:'<path d="m2 9 10-5 10 5-10 5Z"/><path d="M6 11v6c4 3 8 3 12 0v-6M22 9v7"/>'
};
function icon(name){
 var s=document.createElementNS('http://www.w3.org/2000/svg','svg');
 s.setAttribute('viewBox','0 0 24 24');s.setAttribute('fill','none');s.setAttribute('stroke','currentColor');
 s.setAttribute('stroke-width','2');s.setAttribute('stroke-linecap','round');s.setAttribute('stroke-linejoin','round');
 s.setAttribute('aria-hidden','true');s.innerHTML=ICONS[name]||'';return s;
}
function headerLink(text,fn,id){return button(text,fn,'ypr-link ypr-head-link',id);}
function addHeader(c,node){c.querySelector('.ypr-head').appendChild(node);return node;}
function playerPhoto(){
 var r=saved();
 if(Object.prototype.hasOwnProperty.call(r,'photo'))return safeProfilePhoto(r.photo);
 var g=typeof G!=='undefined'&&G?G:{},u=user(),meta=u&&u.user_metadata||{};
 var profile=g.profile&&typeof g.profile==='object'?g.profile:{};
 var candidates=[g.avatar,g.avatarUrl,g.profilePhoto,g.profilePicture,g.photo,profile.avatar,profile.photo,profile.picture,meta.avatar_url,meta.picture];
 for(var i=0;i<candidates.length;i++){
  var v=candidates[i];
  if(typeof v!=='string')continue;
  v=v.trim();
  if(/^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/i.test(v)||/^https:\/\//i.test(v)||/^(assets|images)\/[A-Za-z0-9_./-]+\.(webp|png|jpe?g|svg)$/i.test(v))return v;
 }
 return '';
}
function portrait(name){
 var initials=name.split(/\s+/).filter(Boolean).slice(0,2).map(function(x){return Array.from(x)[0];}).join('').toUpperCase();
 var p=el('div','ypr-avatar');
 function fallback(){p.replaceChildren(el('span','',initials||'YP'));p.setAttribute('aria-hidden','true');}
 fallback();
 var src=playerPhoto();
 if(src){
  var img=el('img');img.alt='Profile Picture Of '+name;img.src=src;
  img.addEventListener('error',fallback);p.removeAttribute('aria-hidden');p.replaceChildren(img);
 }
 return p;
}
function exportButtons(parent,top){
 var a=actions(parent);a.classList.add('ypr-export');
 var down=button('Download PDF',function(){exportPDF(snapshot(),false);},'ypr-primary',top?'ypr-top-download':'ypr-download');
 var send=button('Send Resume',function(){exportPDF(snapshot(),true);},'ypr-soft',top?'ypr-top-send':'ypr-send');
 down.prepend(icon('download'));send.prepend(icon('send'));a.append(down,send);return a;
}
function sectionTarget(k){
 var map={about:['yp-resume-about','yp-resume-work-types'],work:['yp-resume-work'],projects:['yp-resume-projects','yp-resume-work'],expertise:['yp-resume-skills','yp-resume-credentials','yp-resume-education'],resumes:['yp-resume-options','yp-resume-details']};
 return (map[k]||[]).filter(function(id){return document.getElementById(id);})[0]||'';
}
function markSection(k){
 ui.section=k;
 document.querySelectorAll('[data-ypr-section]').forEach(function(b){
  var on=b.getAttribute('data-ypr-section')===k;b.classList.toggle('ypr-active',on);
  if(on)b.setAttribute('aria-current','location');else b.removeAttribute('aria-current');
 });
}
function jump(k){
 if(k==='resumes'){openCareerResume('options');return;}
 var id=sectionTarget(k);if(!id)return;
 markSection(k);ui.jumpUntil=Date.now()+900;scrollToCard(id);
}
function watchSections(){
 var f=document.getElementById('yp-feed');
 if(!f||f.dataset.yprWatch)return;
 f.dataset.yprWatch='1';
 f.addEventListener('scroll',function(){
  if(f.dataset.section!=='resume'||Date.now()<(ui.jumpUntil||0))return;
  var current='about',top=f.getBoundingClientRect().top;
  ['about','work','projects','expertise','resumes'].forEach(function(k){
   if(k==='projects'&&!document.getElementById('yp-resume-projects'))return;
   var id=sectionTarget(k),e=id&&document.getElementById(id);
   if(e&&e.getBoundingClientRect().top-top<=40)current=k;
  });
  if(f.scrollTop+f.clientHeight>=f.scrollHeight-4&&f.scrollTop>0&&document.getElementById('yp-resume-options'))current='resumes';
  if(current!==ui.section)markSection(current);
 },{passive:true});
}
function aboutCard(d,out){
 var text=summary(d);
 if(!clean(text))return;
 var c=card('about','About Me'),b=box(c);
 var p=para(text.trim(),'ypr-text ypr-summary-text');
 b.appendChild(p);
 var types=workTypePills();
 if(types)b.appendChild(types);
 b.appendChild(currentStatusRow());
 out.push(finish(c,'about'));
}
function careerSummaryCard(){
 var d=career();
 var c=card('summary','Career Summary'),b=box(c);
 c.id='yp-career-summary';
 addHeader(c,el('span','ypr-meta','Editable Summary'));
 var timer=null,status=el('span','ypr-meta','Auto-Saved');
 var ta=field(b,'summary','Career Summary',summary(d),'textarea','off',1500,function(v){
  var ok=persist(function(n){n.summary=v;});
  status.textContent=ok?'Auto-Saved':'Save Failed';
  clearTimeout(timer);timer=setTimeout(refreshPreview,180);
 });
 function sizeSummary(){
  if(!ta.isConnected)return;
  ta.style.height='auto';
  ta.style.height=(ta.scrollHeight+2)+'px';
 }
 ta.addEventListener('input',sizeSummary);
 requestAnimationFrame(sizeSummary);
 var suggestions=summaries(d),row=el('div','ypr-summary-actions');
 if(suggestions.length>1){
  row.appendChild(button('Use Another Suggested Summary',function(){
   var current=summary(career()),idx=suggestions.indexOf(current);
   var value=suggestions[(idx+1)%suggestions.length];
   if(persist(function(n){n.summary=value;}))redraw();
  },'ypr-link','ypr-next-summary'));
 }
 row.appendChild(status);b.appendChild(row);
 c.dataset.yprCareer='1';
 c.dataset.feedSection='career-summary';
 return finish(c,'summary');
}
function placeCareerSummary(){
 var f=document.getElementById('yp-feed');
 if(!f||f.dataset.section!=='career')return;
 var details=document.getElementById('career-yp-resume-details');
 if(!details)return;
 var existing=document.getElementById('yp-career-summary');
 if(existing&&existing.contains(document.activeElement)){
  if(existing.previousElementSibling!==details)details.insertAdjacentElement('afterend',existing);
  return;
 }
 if(existing)existing.remove();
 details.insertAdjacentElement('afterend',careerSummaryCard());
}
function openProject(j,p,action){
 if(window.ypWorkExp&&window.ypWorkExp.openProject)window.ypWorkExp.openProject(j.id,p?p.id:'',action||'add');
 else openCareer('career-work');
}
function projectsSection(d,out){
 var items=[];
 d.jobs.forEach(function(j){arr(j.projects).forEach(function(p){if(p)items.push({job:j,project:p});});});
 if(!items.length)return;
 var c=card('projects','Projects'),b=box(c);
 b.classList.add('ypr-project-list');
 items.forEach(function(entry){
  var j=entry.job,p=entry.project,item=el('article','ypr-project');
  item.setAttribute('data-ypr-project',p.id);
  var pic=window.ypWorkExp&&window.ypWorkExp.projectPicture?window.ypWorkExp.projectPicture(p,'ypr-project-pic'):null;
  if(pic)item.appendChild(pic);
  var body=el('div','ypr-project-body');
  body.appendChild(el('h3','ypr-project-name',p.name));
  if(p.position)body.appendChild(el('p','ypr-project-role',p.position));
  if(j.company)body.appendChild(el('p','ypr-project-employer',j.company));
  var dates=window.ypWorkExp&&window.ypWorkExp.projectDates?window.ypWorkExp.projectDates(p):jobDates(p);
  if(dates){var when=el('div','ypr-project-when');when.appendChild(el('span','ypr-date',dates));body.appendChild(when);}
  item.appendChild(body);b.appendChild(item);
 });
 out.push(finish(c,'projects'));
}
function credential(parent,kind,title,lines,ico,company){
 var row=el('div','ypr-credential'),i=el('div','ypr-icon'),body=el('div','ypr-credential-body');
 i.appendChild(icon(ico));
 if(kind)body.appendChild(el('div','ypr-kind',kind));
 body.appendChild(el('h3','ypr-title',title));
 if(company)body.appendChild(el('div','ypr-company',company));
 lines.filter(Boolean).forEach(function(t){body.appendChild(el('div','ypr-meta',t));});
 row.append(i,body);parent.appendChild(row);
}
function skillLevel(name){
 var levels={cognitive:'Cognitive',associative:'Associative',autonomous:'Autonomous'};
 var found=arr(G.keySkills).filter(function(s){return clean(s&&typeof s==='object'?s.name:s).toLowerCase()===name.toLowerCase();})[0];
 return found&&typeof found==='object'&&levels[found.level]?levels[found.level]:'';
}
function fitProfileStats(){
 document.querySelectorAll('#yp-feed .ypr-profile-card .ypr-stats').forEach(function(stats){
  if(!stats.isConnected||!stats.clientWidth)return;
  var labels=Array.from(stats.querySelectorAll('.ypr-stat>span'));
  labels.forEach(function(l){l.style.fontSize='11px';});
  var size=11,canvas=fitProfileStats.canvas||(fitProfileStats.canvas=document.createElement('canvas')),ctx=canvas.getContext('2d');
  labels.forEach(function(l){
   var st=getComputedStyle(l),available=l.parentElement.clientWidth;
   if(!available||!ctx)return;
   ctx.font='400 11px '+st.fontFamily;
   var needed=Math.max(ctx.measureText(l.textContent).width,0);
   if(needed>available)size=Math.min(size,Math.floor(11*available/needed*20)/20-.05);
  });
  labels.forEach(function(l){l.style.fontSize=size+'px';});
 });
}
function presentation(d,out){
 var r=saved(),p=r.details||{},c=card('profile','Your Career'),b=box(c);
 c.classList.add('ypr-profile-card');c.querySelector('.ypr-head').remove();
 b.classList.add('ypr-profile');
 var name=p.name||clean(G.username)||'Your Career';
 var top=el('div','ypr-profile-top'),photoSlot=el('div','ypr-avatar-slot');
 photoSlot.appendChild(portrait(name));top.appendChild(photoSlot);
 var who=el('div','ypr-who');who.appendChild(el('div','ypr-eyebrow','My Resume'));
 var longest=Math.max.apply(null,name.split(/[\s-]+/).map(function(w){return w.length;}));
 who.appendChild(el('h1','ypr-name'+(longest>11?' ypr-name-long':longest>9?' ypr-name-medium':''),name));
 if(d.occupation)who.appendChild(el('div','ypr-occupation',d.occupation));
 if(d.featured)who.appendChild(el('div','ypr-meta',d.featured.company+(d.featured.current?'':' | Most Recent Role')));
 top.appendChild(who);b.appendChild(top);
 b.appendChild(profileMenuButton());
 var contact=el('div','ypr-contact ypr-contact-qr');
 var contactMain=el('div','ypr-contact-main'),contactFooter=el('div','ypr-contact-footer');
 contact.append(contactMain,profileShareTile(),contactFooter);
 if(p.name){
  [['suburb','location'],['mobile','mobile'],['email','email']].forEach(function(f){
   if(!p[f[0]])return;
   var value=str(p[f[0]]),text=el('span','',p[f[0]]);
   if(f[0]==='email'){
    var at=value.lastIndexOf('@');
    if(at>=0)text.replaceChildren(document.createTextNode(value.slice(0,at+1)),document.createElement('wbr'),document.createTextNode(value.slice(at+1)));
   }
   var item=el('div','ypr-contact-item ypr-contact-'+f[0]);item.append(icon(f[1]),text);
   (f[0]==='suburb'?contactFooter:contactMain).appendChild(item);
  });
 }
 if(!p.name)contactFooter.appendChild(button('Add Details',function(){
  openCareerResume('details',true);
 },'ypr-link ypr-contact-edit','ypr-start-details'));
 if(!contactFooter.childNodes.length)contactFooter.remove();
 b.appendChild(contact);
 var stats=el('div','ypr-stats');
 [[String(d.jobs.length),d.jobs.length===1?'Job':'Jobs'],[String(d.skills.length),d.skills.length===1?'Skill':'Skills'],[String(d.tickets.length+d.certs.length),'Tickets And Certificates']].forEach(function(s){
  var x=el('div','ypr-stat');x.append(el('b','',s[0]),el('span','',s[1]));stats.appendChild(x);
 });
 b.appendChild(stats);out.push(finish(c,'profile'));
 requestAnimationFrame(fitProfileStats);

 var quick=el('div','ypr-card ypr-quick');quick.id='yp-resume-quick';
 if(p.name)exportButtons(quick,true);
 else{var qa=actions(quick);qa.classList.add('ypr-export');qa.appendChild(button('Create My Resume',function(){openCareerResume('details');},'ypr-primary','ypr-create-resume'));}
 out.push(quick);

 aboutCard(d,out);

 c=card('work','Work History');
  if(d.jobs.length){
  var list=el('div','ypr-list ypr-timeline');c.appendChild(list);
  d.jobs.forEach(function(j){
   var item=el('div','ypr-job'+(j.current?' ypr-current':'')),jb=el('div','ypr-job-body');item.appendChild(jb);
   var dates=jobDates(j);if(dates)jb.appendChild(el('div','ypr-date',dates));
   jb.appendChild(el('h3','ypr-title',j.title));
   jb.appendChild(el('div','ypr-company',j.company));
   if(j.location)jb.appendChild(el('div','ypr-meta',j.location));
   bullets(jb,'Main Responsibilities',j.resp);bullets(jb,'Achievements',j.ach);
   list.appendChild(item);
  });
 }
 if(d.jobs.length)out.push(finish(c,'work'));

 projectsSection(d,out);

 c=card('skills','Expertise');b=box(c);
 if(d.skills.length){
  var chips=el('div','ypr-chips');
  d.skills.forEach(function(s){var chip=el('div','ypr-chip'),level=skillLevel(s);chip.appendChild(el('b','',s));if(level){chip.appendChild(el('span','',level));var rank={Cognitive:1,Associative:2,Autonomous:3}[level]||0;if(rank){var bar=el('div','ypr-skill-bar');bar.setAttribute('aria-hidden','true');var fill=el('i','');fill.style.width=(rank/3*100)+'%';bar.appendChild(fill);chip.appendChild(bar);}}chips.appendChild(chip);});
  b.appendChild(chips);
 }
 if(d.skills.length)out.push(finish(c,'skills'));

 if(d.tickets.length||d.certs.length){
  c=card('credentials','Tickets, Licences And Certificates');b=box(c);
  d.tickets.forEach(function(t){credential(b,'',t.name,[t.meta],'ticket');});
  d.certs.forEach(function(t,i){
   var parts=t.meta.split(' | ');
   var provider=t.provider||'',dates=t.dates!=null?t.dates:t.meta;
   credential(b,'',t.name,t.dates!=null?[provider,dates]:[t.meta],'cert');
  });
  out.push(finish(c,'credentials'));
 }
 if(d.education.length){
  c=card('education','Education');b=box(c);b.classList.add('ypr-list','ypr-timeline','ypr-edu-timeline');
  d.education.forEach(function(e){var item=el('div','ypr-job');b.appendChild(item);credential(item,'',e.qual,[eduMeta(e)],'education',e.place);});
  out.push(finish(c,'education'));
 }

 insertExtrasFeed(d,out);
}

function pagesInto(parent,doc,all){
 parent.replaceChildren();
 var pages=layout(doc);
 (all?pages:pages.slice(0,1)).forEach(function(p,i){parent.appendChild(svgPage(p,all?option(doc.option).name+' resume, page '+(i+1)+' of '+pages.length:null));});
}
function refreshPreview(){
 document.querySelectorAll('#yp-feed .ypr-preview').forEach(function(p){pagesInto(p,snapshot(),true);});
 document.querySelectorAll('[data-ypr-thumb]').forEach(function(t){pagesInto(t,snapshot(t.getAttribute('data-ypr-thumb')),false);});
}
function setChoice(id){
 if(persist(function(n){n.option=id;})){
  redraw();scrollToCard('yp-resume-preview');
 }
}

function builder(d,out,inCareer){
 var r=saved(),id=chosen(d),sug=suggested(d);
 var c=card('options','Resume Options'),grid=el('div','ypr-options');
 c.appendChild(para('Choose a resume made from your career info.'));
 c.appendChild(grid);
 OPTIONS.forEach(function(o){
  var b=el('button','ypr-option'+(o.id===id?' ypr-selected':''));b.type='button';
  b.setAttribute('data-ypr-option',o.id);b.setAttribute('aria-pressed',String(o.id===id));
  var thumb=el('div','ypr-thumb');thumb.setAttribute('data-ypr-thumb',o.id);pagesInto(thumb,snapshot(o.id),false);b.appendChild(thumb);
  b.appendChild(el('span','ypr-option-name',o.name));
  b.appendChild(el('span','ypr-option-desc',o.desc));
  var badges=el('span','ypr-badges');
  if(o.id===id)badges.appendChild(el('span','ypr-chosen','Selected'));
  if(o.id===sug)badges.appendChild(el('span','ypr-suggested','Suggested'));
  if(badges.childNodes.length)b.appendChild(badges);
  b.addEventListener('click',function(){setChoice(o.id);});
  grid.appendChild(b);
 });
 out.push(finish(c,'options'));

 c=card('preview','Resume Preview');
 var b=box(c);
 b.appendChild(el('h3','ypr-title',option(id).name));
 var timer=null;
 var extras=el('div','ypr-extras');
 extras.appendChild(el('h3','ypr-title','Sections And Referees'));
 var checks=el('div','ypr-checks');
 ['summary','skills','work','projects','education','credentials','referees'].forEach(function(k){
  var lab=el('label','ypr-check'),input=el('input');input.type='checkbox';input.id='ypr-show-'+k;
  input.checked=hiddenSections(r).indexOf(k)<0;
  input.addEventListener('change',function(){persist(function(n){var h=hiddenSections(n).filter(function(x){return x!==k;});if(!input.checked)h.push(k);n.hidden=h;n.projectsSeparate=true;});refreshPreview();});
  lab.append(input,el('span','',sectionTitle(k,id)));checks.appendChild(lab);
 });
 extras.appendChild(checks);
 field(extras,'referees','Referees',typeof r.referees==='string'?r.referees:'Available On Request','textarea','off',800,function(v){
  persist(function(n){n.referees=v;});clearTimeout(timer);timer=setTimeout(refreshPreview,180);
 });
 b.appendChild(extras);

 var preview=el('div','ypr-preview'+(ui.large?' ypr-large':''));preview.id='ypr-preview-pages';
 var zoom=headerLink(ui.large?'Fit To Screen':'Enlarge Preview',function(){
  ui.large=!ui.large;preview.classList.toggle('ypr-large',ui.large);zoom.textContent=ui.large?'Fit To Screen':'Enlarge Preview';
 },'ypr-zoom');
 addHeader(c,zoom);
 pagesInto(preview,snapshot(),true);b.appendChild(preview);
 exportButtons(b,false);
 b.appendChild(extras);
 out.push(finish(c,'preview'));
 if(user()&&!inCareer)out.push(shareCard());
}

/* The same three sections in the Career feed, using the same saved resume. */
var careerResumeState=null;
function careerContactCard(){
 var r=saved(),p=r.details||{};
 var top=ypFeedCardShell('yp-resume-details','Contact Details');
 top.classList.add('ypr-card','ypr-career-contact');
 detailsForm(top,!(p.name));finish(top,'details');

 var summary=el('div','yp-feed-sum ypr-career-contact-summary');
 var row=el('div','yp-feed-top'),photo=el('div','ypr-career-contact-photo'),copy=el('div','yp-feed-copy');
 var name=clean(p.name)||clean(G.username)||'Your Career';
 copy.appendChild(el('b','yp-week-title ypr-career-contact-name',name));
 if(p.name){
  var firstLine=join([p.mobile,p.suburb]);
  if(firstLine)copy.appendChild(el('span','yp-feed-sub',firstLine));
  if(clean(p.email))copy.appendChild(el('span','yp-feed-sub',clean(p.email)));
 }else{
  copy.appendChild(el('span','yp-feed-sub','Add your contact details to create your resumes.'));
  var intro=top.querySelector('.ypr-details-form>.ypr-text');
  if(intro)intro.remove();
 }
 row.append(photo,copy);summary.appendChild(row);

 var pd=ui.photoDraft,paint=pd.paint;
 function paintSummary(){
  photo.replaceChildren();
  var initials=name.split(/\s+/).filter(Boolean).slice(0,2).map(function(x){return Array.from(x)[0];}).join('').toUpperCase();
  function fallback(){photo.replaceChildren(el('span','',initials||'YP'));}
  if(pd.value){
   var img=el('img');img.alt='Profile Picture Of '+name;img.src=pd.value;
   img.addEventListener('error',fallback);photo.appendChild(img);
  }else fallback();
 }
 pd.paint=function(){paint();paintSummary();};
 paintSummary();

 // The summary shows the profile photo once; keep the existing photo controls in the editor.
 top.querySelector('.ypr-photo-preview').hidden=true;
 top._careerContactSummary=summary;
 return top;
}
function careerResume(){
 addCSS();
 var d=career(),r=saved(),bottom=[];
 var top=careerContactCard();
 if(d.has&&r.details&&r.details.name)builder(d,bottom,true);
 [top].concat(bottom).forEach(function(c){
  c.dataset.yprCareer='1';
  c.dataset.feedSection='career-'+c.dataset.feedSection;
  var nodes=[c].concat(Array.from(c.querySelectorAll('[id]')));
  nodes.forEach(function(n){if(n.id)n.id='career-'+n.id;});
  c.querySelectorAll('label[for]').forEach(function(l){l.htmlFor='career-'+l.htmlFor;});
 });
 ypFeedSection(top,'career-resume-details',{sum:top._careerContactSummary});
 delete top._careerContactSummary;
 careerResumeState={owner:G,key:key(),career:JSON.stringify(d),details:JSON.stringify([r.details||null,r.photo||null,playerPhoto()])};
 bottom.unshift(careerExtrasCard());
 bottom.push(careerCurrentStatusCard());
 setTimeout(placeCareerSummary,0);
 return {top:top,bottom:bottom};
}
function updateCareerResume(force){
 var f=document.getElementById('yp-feed');
 if(!f||f.dataset.section!=='career'||typeof G==='undefined'||!G)return;
 var old=Array.from(f.querySelectorAll(':scope > [data-ypr-career]'));
 if(!old.length)return;
 var current=key(),state=careerResumeState;
 if(!force&&state&&state.owner===G&&state.key===current)return;
 var focus=capture(),y=f.scrollTop;
 var oldPreview=f.querySelector('[data-ypr-career] .ypr-preview');
 var previewX=oldPreview?oldPreview.scrollLeft:0;
 var r=saved();
 var details=JSON.stringify([r.details||null,r.photo||null,playerPhoto()]);
 var keepTop=!force&&state&&state.owner===G&&state.details===details;
 var previousTop=old[0],previousPhoto=ui.photoDraft,previousPaint=previousPhoto&&previousPhoto.paint;
 var next=careerResume();
 if(keepTop){
  if(previousPhoto&&ui.photoDraft===previousPhoto)previousPhoto.paint=previousPaint;
 }else previousTop.replaceWith(next.top);
 old.slice(1).forEach(function(c){c.remove();});
 f.append.apply(f,next.bottom);
 var nextPreview=f.querySelector('[data-ypr-career] .ypr-preview');
 if(nextPreview)nextPreview.scrollLeft=previewX;
 if(focus&&document.activeElement!==document.getElementById(focus.id))restore(focus);
 setTimeout(placeCareerSummary,0);
 f.scrollTop=y;
}
function rememberCareerResumeInput(e){
 var c=e.target&&e.target.closest&&e.target.closest('[data-ypr-career]');
 if(!c||!careerResumeState)return;
 // Preview controls save and refresh their own content while the player types.
 if(c.id==='career-yp-resume-preview'){
  var current=key(),d=JSON.stringify(career());
  if(careerResumeState.owner===G&&careerResumeState.career===d)careerResumeState.key=current;
 }
}
function watchCareerResume(){
 if(document.getElementById('ypr-public'))return;
 var timer=null;
 function schedule(){
  if(timer)return;
  timer=setTimeout(function(){timer=null;try{updateCareerResume(false);}catch(e){console.error(e);}},0);
 }
 document.addEventListener('input',rememberCareerResumeInput);
 document.addEventListener('change',rememberCareerResumeInput);
 ['click','change','submit','input'].forEach(function(type){document.addEventListener(type,schedule);});
 window.addEventListener('storage',schedule);
 setInterval(function(){
  var f=document.getElementById('yp-feed');
  if(!document.hidden&&f&&!f.hidden&&f.dataset.section==='career')schedule();
 },1000);
}

/* ---------- Password and QR code sharing ---------- */
var qrLoading=null;
function loadQR(){
 if(typeof window.qrcode==='function')return Promise.resolve();
 if(qrLoading)return qrLoading;
 qrLoading=new Promise(function(resolve,reject){
  var s=document.createElement('script');
  s.src='vendor/qrcode-generator-2.0.4.js?v='+encodeURIComponent(window.YP_BUILD||'');
  s.onload=resolve;
  s.onerror=function(){s.remove();qrLoading=null;reject(new Error('QR code could not load.'));};
  document.head.appendChild(s);
 });
 return qrLoading;
}
function qrSVG(link){
 var q=window.qrcode(0,'M');q.addData(link);q.make();
 var n=q.getModuleCount(),ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 '+(n+8)+' '+(n+8));
 svg.setAttribute('class','ypr-qr');svg.setAttribute('role','img');svg.setAttribute('aria-label','QR code for shared resume');
 svg.setAttribute('shape-rendering','crispEdges');
 var bg=document.createElementNS(ns,'rect');bg.setAttribute('width',n+8);bg.setAttribute('height',n+8);bg.setAttribute('fill','#fff');svg.appendChild(bg);
 var path='';
 for(var y=0;y<n;y++)for(var x=0;x<n;x++)if(q.isDark(y,x))path+='M'+(x+4)+' '+(y+4)+'h1v1h-1z';
 var p=document.createElementNS(ns,'path');p.setAttribute('d',path);p.setAttribute('fill','#000');svg.appendChild(p);
 return svg;
}
function shareLink(token){
 var u=new URL('resume-view.html',location.href);u.search='';u.hash=token;return u.href;
}
function ownerRPC(name,args){
 var c=window.ypCloud;
 if(!c||!c.user||!c.sb)return Promise.reject(new Error('Sharing could not connect. Please try again later.'));
 return Promise.resolve(c.sb.rpc(name,args||{})).then(function(r){
  if(r.error){
   var m=str(r.error.message);
   if(/^(Use a password|You have 10 active shares|This resume cannot|Choose a resume)/.test(m))throw new Error(m);
   throw new Error('Sharing could not connect. Please try again later.');
  }
  return r.data;
 });
}
function profileShare(){
 var u=user();
 if(!u||ui.shareUser!==u.id)return null;
 var list=arr(ui.shares).filter(function(s){return s&&s.token;});
 // The existing list puts the newest share first.
 return list.filter(function(s){return !s.locked;})[0]||list[0]||null;
}
var sharedDetailSync={queue:Promise.resolve(),last:'',checked:'',checking:'',hasShares:false,failedAt:0};
function syncSharedDetails(force){
 var u=user();
 if(!u||document.getElementById('ypr-public'))return Promise.resolve();
 var uid=u.id;
 var task=sharedDetailSync.queue.catch(function(){}).then(function(){
  if(!user()||user().id!==uid)return;
  var details=saved().details||{},mobile=clean(details.mobile),email=clean(details.email),photo=playerPhoto();
  if(!details.name&&!mobile&&!email&&!photo)return;
  var current=JSON.stringify([uid,mobile,email,photo]);
  if(!force&&sharedDetailSync.last===current)return;
  if(!force&&sharedDetailSync.failedAt&&Date.now()-sharedDetailSync.failedAt<15000)return;
  var prepared=prepareTemplatePhoto(photo).catch(function(e){
   var original=safeProfilePhoto(photo);
   if(original)return original;
   throw e;
  });
  return prepared.then(function(data){
   if(!user()||user().id!==uid)throw new Error('Sharing could not connect. Please try again later.');
   return ownerRPC('yp_resume_share_details_set',{p_mobile:mobile,p_email:email,p_photo:data||''});
  }).then(function(){
   sharedDetailSync.last=current;sharedDetailSync.failedAt=0;sharedDetailSync.hasShares=true;
  },function(e){sharedDetailSync.failedAt=Date.now();throw e;});
 });
 sharedDetailSync.queue=task;
 return task;
}
function checkSharedDetails(){
 var u=user(),c=window.ypCloud;
 if(!u||!c||!c.sb||document.getElementById('ypr-public'))return;
 var uid=u.id,details=saved().details||{};
 if(!details.name&&!details.mobile&&!details.email&&!playerPhoto())return;
 if(sharedDetailSync.checked!==uid){
  if(sharedDetailSync.checking===uid)return;
  sharedDetailSync.checking=uid;
  ownerRPC('yp_resume_share_list').then(function(data){
   sharedDetailSync.checking='';
   if(!user()||user().id!==uid)return;
   sharedDetailSync.checked=uid;
   sharedDetailSync.hasShares=arr(data).length>0;
   if(sharedDetailSync.hasShares)syncSharedDetails(false).catch(function(){});
  },function(){
   setTimeout(function(){if(sharedDetailSync.checking===uid)sharedDetailSync.checking='';},15000);
  });
  return;
 }
 if(sharedDetailSync.hasShares)syncSharedDetails(false).catch(function(){});
}

function paintProfileQR(t){
 var share=profileShare(),link=share?shareLink(share.token):'';
 var u=user(),pending=!!(u&&(ui.shareUser!==u.id||ui.shares===null));
 var state=(pending?'pending:':'')+(link?'qr:'+link:'setup');
 if(t._yprState===state)return;
 t._yprState=state;
 t.style.visibility=pending||share?'hidden':'';
 function placeholder(){
  var ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg');
  s.setAttribute('viewBox','0 0 24 24');s.setAttribute('fill','none');s.setAttribute('stroke','currentColor');
  s.setAttribute('stroke-width','1.7');s.setAttribute('stroke-linecap','round');s.setAttribute('stroke-linejoin','round');
  s.setAttribute('aria-hidden','true');s.setAttribute('class','ypr-profile-qr-icon');
  s.innerHTML='<rect x="3" y="3" width="6" height="6" rx="1"/><rect x="15" y="3" width="6" height="6" rx="1"/><rect x="3" y="15" width="6" height="6" rx="1"/><path d="M12 3v4M3 12h5M11 11h2v3M16 12h5M21 15v1M15 16v5M18 18h3v3M12 18v3M8 12v0"/>';
  t.replaceChildren(s,el('span','ypr-profile-qr-label',share?'View QR Code':'Share'));
 }
 t.setAttribute('aria-label',share?'View shared resume QR code':'Share resume');
 t.setAttribute('aria-controls','yp-resume-share');
 placeholder();
 if(share){
  function showQR(){
   var svg=qrSVG(link);
   svg.querySelector('path').setAttribute('fill','#102544');
   t.replaceChildren(svg);
   t.style.visibility='';
  }
  if(typeof window.qrcode==='function'){showQR();return;}
  loadQR().then(function(){
   if(t._yprState!==state)return;
   var current=profileShare();
   if(!current||shareLink(current.token)!==link){paintProfileQR(t);return;}
   showQR();
  },function(){if(t._yprState===state)t.style.visibility='';});
 }
}
function updateProfileQR(){
 document.querySelectorAll('.ypr-profile-qr').forEach(paintProfileQR);
}
function openProfileShare(){
 var panel=document.getElementById('yp-resume-share'),share=profileShare();
 if(!user()){
  if(typeof toast==='function')toast('Sharing a resume requires an account.');
  return;
 }
 if(!panel){
  var f=document.getElementById('yp-feed');
  if(f&&f.dataset.section==='resume'){
   panel=shareCard();
   if(panel)f.appendChild(panel);
  }
 }
 if(!panel)return;
 if(share&&ui.qr!==share.id){
  ui.qr=share.id;paintShare();
  panel=document.getElementById('yp-resume-share')||panel;
 }
 panel.setAttribute('tabindex','-1');
 panel.focus({preventScroll:true});
 scrollToCard('yp-resume-share');
}

function profileMenuButton(){
 var btn=el('button','ypr-profile-menu');btn.type='button';btn.id='ypr-profile-menu';
 btn.setAttribute('aria-label','Resume Sections');
 btn.setAttribute('aria-haspopup','true');
 btn.setAttribute('aria-expanded','false');
 btn.setAttribute('aria-controls','ypr-profile-menu-list');
 var bars=el('span','ypr-profile-menu-bars');bars.setAttribute('aria-hidden','true');
 bars.append(el('i',''),el('i',''),el('i',''));
 btn.appendChild(bars);
 btn.addEventListener('click',function(e){e.stopPropagation();toggleProfileMenu(btn);});
 return btn;
}
function profileMenuItems(){
 var items=[
  ['yp-resume-about','About'],
  ['yp-resume-work-types','Searching For'],
  ['yp-resume-services','My Services'],
  ['yp-resume-facts','Fun Facts'],
  ['yp-resume-testimonials','Testimonials'],
  ['yp-resume-work','Work History'],
  ['yp-resume-projects','Projects'],
  ['yp-resume-skills','Expertise'],
  ['yp-resume-credentials','Tickets, Licences And Certificates'],
  ['yp-resume-education','Education'],
  ['yp-resume-languages','Languages'],
  ['yp-resume-share','Share Resume']
 ];
 return items.filter(function(it){
  var e=document.getElementById(it[0]);
  return e&&e.getClientRects().length;
 }).map(function(it){
  if(it[0]==='yp-resume-work-types'&&document.getElementById('yp-resume-about'))return null;
  var h=document.getElementById(it[0]).querySelector('.ypr-heading');
  var label=it[1];
  if(it[0]==='yp-resume-about')label='About';
  else if(h&&clean(h.textContent)&&it[0]!=='yp-resume-work-types')label=clean(h.textContent);
  return {id:it[0],label:label};
 }).filter(Boolean);
}
function closeProfileMenu(){
 var list=document.getElementById('ypr-profile-menu-list');
 if(list)list.remove();
 var btn=document.getElementById('ypr-profile-menu');
 if(btn)btn.setAttribute('aria-expanded','false');
}
function scrollResumeSection(id){
 var f=document.getElementById('yp-feed'),c=document.getElementById(id);
 if(!f||!c)return;
 var gap=8;
 var header=document.getElementById('yp-top');
 if(header){
  var hr=header.getBoundingClientRect(),fr=f.getBoundingClientRect();
  if(hr.bottom>fr.top)gap=Math.max(gap,hr.bottom-fr.top+8);
 }
 f.scrollTo({top:Math.max(0,f.scrollTop+c.getBoundingClientRect().top-f.getBoundingClientRect().top-gap),behavior:'smooth'});
}
function toggleProfileMenu(btn){
 if(document.getElementById('ypr-profile-menu-list')){closeProfileMenu();return;}
 var cardEl=btn.closest('.ypr-profile-card');
 if(!cardEl)return;
 var list=el('div','ypr-profile-menu-list');list.id='ypr-profile-menu-list';
 list.setAttribute('role','menu');list.setAttribute('aria-label','Resume Sections');
 profileMenuItems().forEach(function(it){
  var item=el('button','ypr-profile-menu-item',it.label);item.type='button';
  item.setAttribute('role','menuitem');
  item.addEventListener('click',function(e){
   e.stopPropagation();
   closeProfileMenu();
   scrollResumeSection(it.id);
  });
  list.appendChild(item);
 });
 cardEl.appendChild(list);
 btn.setAttribute('aria-expanded','true');
 var first=list.querySelector('button');
 if(first)first.focus({preventScroll:true});
}
if(!window.__ypResumeMenuKeys){
 window.__ypResumeMenuKeys=1;
 document.addEventListener('click',function(e){
  var list=document.getElementById('ypr-profile-menu-list');
  if(!list)return;
  if(list.contains(e.target)||(e.target.closest&&e.target.closest('#ypr-profile-menu')))return;
  closeProfileMenu();
 });
 document.addEventListener('keydown',function(e){
  if(e.key==='Escape')closeProfileMenu();
 });
}

function profileShareTile(){
 var t=el('button','ypr-profile-qr');t.type='button';t.id='ypr-profile-qr';
 t.addEventListener('click',openProfileShare);
 paintProfileQR(t);
 var u=user();
 if(u&&(ui.shareUser!==u.id||ui.shares===null)&&!ui.shareLoading)setTimeout(function(){loadShares(false);},0);
 return t;
}

function paintShare(){
 updateProfileQR();
 var old=document.getElementById('yp-resume-share');
 if(!old){
  if(document.getElementById('yp-resume-empty')&&ui.shares&&ui.shares.length)redraw();
  return;
 }
 var active=document.activeElement,focus=active&&old.contains(active)?active.id:null;
 var pos=focus&&typeof active.selectionStart==='number'?active.selectionStart:null;
 var next=shareCard();if(!next){old.remove();return;}rrShare(next);old.replaceWith(next);
 if(focus){var f=document.getElementById(focus);if(f){f.focus({preventScroll:true});try{if(pos!=null)f.setSelectionRange(pos,pos);}catch(e){}}}
}
function loadShares(force){
 var u=user();if(!u||ui.shareLoading)return;
 if(!force&&ui.shareUser===u.id&&ui.shares!==null)return;
 ui.shareLoading=true;ui.shareUser=u.id;
 ownerRPC('yp_resume_share_list').then(function(data){
  if(!user()||user().id!==u.id)return;
  ui.shares=arr(data);ui.shareError='';
  sharedDetailSync.checked=u.id;sharedDetailSync.hasShares=ui.shares.length>0;
  if(sharedDetailSync.hasShares)syncSharedDetails(false).catch(function(){});
 },function(e){
  if(!user()||user().id!==u.id)return;
  ui.shares=[];ui.shareError=e.message;
 }).then(function(){ui.shareLoading=false;paintShare();});
}
function shareCard(){
 var c=card('share','Share Resume'),b=box(c),u=user(),d=career(),id=chosen(d);
 b.appendChild(para('Create a link and QR code for your '+option(id).name+' resume. The person opening it enters the password you choose.'));
 if(!u)return null;
 if(ui.shareUser!==u.id){ui.shares=null;ui.shareUser=u.id;ui.qr=null;ui.password='';ui.shareError='';}
 if(ui.shares===null&&!ui.shareLoading)setTimeout(function(){loadShares(false);},0);

 var form=el('form','ypr-form');form.noValidate=true;b.appendChild(form);
 var pw=field(form,'share-password','Resume Password',ui.password,'password','new-password',72,function(v){ui.password=v;});
 pw.minLength=8;pw.placeholder='Enter A Password';
 form.appendChild(para('Use at least 8 characters. Give the password to the person separately.','ypr-meta'));
 form.appendChild(para('The link shares a copy of this resume as it is now. Phone and email are hidden on shared links while Show Phone And Email is off, and your photo is hidden while Show My Photo On My Shared Resume is off.','ypr-meta'));
 var err=el('p','ypr-error');err.setAttribute('role','alert');form.appendChild(err);
 var a=actions(form),create=el('button','ypr-btn ypr-primary',ui.shareBusy?'Please Wait…':'Create Link And QR Code');
 create.type='submit';create.id='ypr-create-share';create.disabled=ui.shareBusy;a.appendChild(create);
 form.addEventListener('submit',function(e){
  e.preventDefault();if(ui.shareBusy)return;
  var password=pw.value;
  if(password.length<8||new TextEncoder().encode(password).length>72){err.textContent='Use a password with at least 8 characters and at most 72 bytes.';pw.focus();return;}
  ui.shareBusy=true;create.disabled=true;create.textContent='Please Wait…';
  var uid=u.id;
  var priv=privacySettings();
  var doc=sharedSnapshot();
  ownerRPC('yp_resume_share_privacy_set',{p_contact:priv.contactOnShared,p_photo:priv.photoOnShared}).catch(function(){}).then(function(){
   return prepareTemplatePhoto(doc.photo).catch(function(e){
    var original=safeProfilePhoto(doc.photo);
    if(original)return original;
    throw e;
   });
  }).then(function(photo){
   if(photo)doc.photo=photo;else delete doc.photo;
   return syncSharedDetails(true);
  }).then(function(){
   if(!user()||user().id!==uid)throw new Error('Sharing could not connect. Please try again later.');
   return ownerRPC('yp_resume_share_create',{p_resume:doc,p_password:password});
  }).then(function(s){
   if(!user()||user().id!==uid)return;
   ui.shares=[s].concat(arr(ui.shares).filter(function(x){return x.id!==s.id;}));
   sharedDetailSync.checked=uid;sharedDetailSync.hasShares=true;
   ui.qr=s.id;ui.password='';ui.shareError='';ui.message='Your shared resume link is ready.';
  }).catch(function(e){ui.shareError=e.message;ui.message='';}).then(function(){
   ui.shareBusy=false;paintShare();
   if(ui.qr){var q=document.getElementById('ypr-active-qr');if(q)q.scrollIntoView({block:'center',behavior:'smooth'});}
  });
 });
 if(ui.shareError){
  var se=el('p','ypr-error',ui.shareError);se.setAttribute('role','alert');b.appendChild(se);
  b.appendChild(button('Refresh Shared Links',function(){loadShares(true);},'ypr-link'));
 }
 if(ui.message){var msg=para(ui.message,'ypr-meta ypr-status');msg.setAttribute('role','status');b.appendChild(msg);}

 if(ui.shares&&ui.shares.length){
  c.appendChild(el('h3','ypr-subtitle','Active Shared Links'));
  var list=el('div','ypr-list');c.appendChild(list);
  ui.shares.forEach(function(s){
   var sb=box(list);sb.setAttribute('data-ypr-share',s.id);sb.classList.add('ypr-shared');
   var sharedTop=el('div','ypr-shared-top'),sharedInfo=el('div','ypr-shared-info');
   sharedTop.appendChild(sharedInfo);sb.appendChild(sharedTop);
   sharedInfo.appendChild(el('h3','ypr-title',option(s.design).name));
   var date=new Date(s.created_at);
   if(!isNaN(date))sharedInfo.appendChild(el('div','ypr-meta','Shared '+date.getDate()+' '+MONTHS[date.getMonth()]+' '+date.getFullYear()));
   if(s.locked)sharedInfo.appendChild(para('This link was locked after too many password attempts. Turn it off and create a new link.','ypr-meta'));
   else sharedInfo.appendChild(el('div','ypr-meta','Password Protected'));
   var link=shareLink(s.token);
   if(ui.qr===s.id){
    var q=el('div','ypr-qr-wrap');q.id='ypr-active-qr';sharedTop.prepend(q);
    loadQR().then(function(){q.replaceChildren(qrSVG(link));},function(){q.textContent='The QR code could not load. You can still copy the link.';});
    var li=el('input','ypr-input ypr-share-link');li.type='text';li.readOnly=true;li.value=link;li.setAttribute('aria-label','Shared resume link');sb.appendChild(li);
   }
   var sa=actions(sb);
   sa.appendChild(button(ui.qr===s.id?'Hide QR Code':'Show QR Code',function(){ui.qr=ui.qr===s.id?null:s.id;paintShare();},'ypr-soft'));
   sa.appendChild(button('Copy Link',function(e){
    var btn=e.currentTarget;
    function fallback(){ui.qr=s.id;paintShare();var input=document.querySelector('#yp-resume-share .ypr-share-link');if(input){input.focus();input.select();}}
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(link).then(function(){btn.textContent='Link Copied';},fallback);
    else fallback();
   },'ypr-soft'));
   var off=button('Turn Off Sharing',function(){
    if(ui.shareBusy)return;
    ui.shareBusy=true;off.disabled=true;
    ownerRPC('yp_resume_share_revoke',{p_id:s.id}).then(function(){
     ui.shares=arr(ui.shares).filter(function(x){return x.id!==s.id;});
     if(ui.qr===s.id)ui.qr=null;
     ui.shareError='';ui.message='Sharing is turned off for this link.';
    }).catch(function(e){ui.shareError=e.message;ui.message='';}).then(function(){ui.shareBusy=false;paintShare();});
   },'ypr-soft');
   off.setAttribute('data-ypr-revoke',s.id);off.disabled=ui.shareBusy;
   sa.appendChild(off);
  });
 }
 return finish(c,'share');
}


/* Ryan-style Resume body. Only the sections below the profile card and Download PDF / Send Resume are restyled. */
function rrSvg(inner,width){
 var s=document.createElementNS('http://www.w3.org/2000/svg','svg');
 s.setAttribute('viewBox','0 0 24 24');s.setAttribute('fill','none');s.setAttribute('stroke','currentColor');
 s.setAttribute('stroke-width',width||'1.8');s.setAttribute('stroke-linecap','round');s.setAttribute('stroke-linejoin','round');
 s.setAttribute('aria-hidden','true');s.innerHTML=inner;return s;
}
var RR_CLOCK='<circle cx="12" cy="12" r="8"></circle><path d="M12 8v4l3 2"></path>';
var RR_BRIEFCASE='<rect x="3" y="7" width="18" height="13" rx="2"></rect><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>';
var RR_CHECK='<path d="m5 12 5 5 9-10"></path>';
var RR_STAR='<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"></path>';
var RR_BADGE='<circle cx="12" cy="9" r="6"></circle><path d="m9 9 2 2 4-4M8.5 14 7 22l5-3 5 3-1.5-8"></path>';
var RR_FOLDER='<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>';
function rrFactIcon(label){
 if(label==='Years Of Experience')return RR_CLOCK;
 if(label==='Jobs Held')return RR_BRIEFCASE;
 if(label==='Skills')return RR_STAR;
 if(label==='Tickets And Certificates')return RR_BADGE;
 if(label==='Projects')return RR_FOLDER;
 return RR_STAR;
}
function rrTitle(head){
 var h=head&&head.querySelector('.ypr-heading');
 if(!h||h.querySelector('.rr-mark'))return;
 h.classList.add('rr-title');
 var mark=el('span','rr-mark');mark.setAttribute('aria-hidden','true');
 var text=el('span','rr-title-text');
 while(h.firstChild)text.appendChild(h.firstChild);
 h.append(mark,text);
 head.classList.add('rr-head');
}
function rrSection(c){
 if(!c||c.classList.contains('rr-sec'))return;
 c.classList.add('rr-sec');
 rrTitle(c.querySelector(':scope > .ypr-head'));
}
function rrAbout(c){
 rrSection(c);
 var b=c.querySelector(':scope > .ypr-box');
 if(b)b.classList.add('rr-body');
 c.querySelectorAll('.ypr-summary-text').forEach(function(p){p.classList.add('rr-text');});
 c.querySelectorAll('.ypx-worktypes').forEach(function(row){
  row.classList.add('rr-pills');
  var label=row.querySelector('.ypx-worktypes-label');if(label)label.classList.add('rr-pill-label');
  row.querySelectorAll('.ypx-worktype').forEach(function(p){p.classList.add('rr-pill');});
 });
}
function rrServices(c){
 rrSection(c);
 var b=c.querySelector(':scope > .ypr-box');
 if(!b)return;
 Array.from(b.querySelectorAll(':scope > .ypx-service')).forEach(function(row){
  row.classList.add('rr-service');
  var i=row.querySelector('.ypr-icon');if(i)i.classList.add('rr-svc-icon');
  var body=row.querySelector('.ypr-credential-body');
  if(body){while(body.firstChild)row.appendChild(body.firstChild);body.remove();}
  var line=row.querySelector('.ypr-meta');
  if(line){var p=el('p','',line.textContent);line.replaceWith(p);}
 });
}
function rrFacts(c){
 rrSection(c);
 var grid=c.querySelector('.ypx-facts');
 if(!grid)return;
 grid.classList.add('rr-facts');
 Array.from(grid.children).forEach(function(item){
  item.classList.add('rr-fact');
  if(!item.querySelector('svg')){
   var label=item.querySelector('span');
   item.insertBefore(rrSvg(rrFactIcon(label?clean(label.textContent):'')),item.firstChild);
  }
 });
}
function rrTestimonials(c){
 rrSection(c);
 c.querySelectorAll('figure.ypx-quote').forEach(function(fig){
  fig.classList.add('rr-quote');
  var mark=fig.querySelector('.ypx-quote-mark');if(mark)mark.remove();
  var q=fig.querySelector('blockquote');
  if(q&&!q.querySelector('.rr-q')){
   var open=el('span','rr-q rr-q-open','\u201c');open.setAttribute('aria-hidden','true');
   var close=el('span','rr-q rr-q-close','\u201d');close.setAttribute('aria-hidden','true');
   q.insertBefore(open,q.firstChild);q.appendChild(close);
  }
 });
}
function rrWork(c){
 rrSection(c);
 var list=c.querySelector(':scope > .ypr-list');
 if(!list||list.tagName==='OL')return;
 var ol=el('ol','rr-time');
 if(!c.querySelector(':scope > .rr-sub')){
  var sub=el('div','rr-sub');
  sub.appendChild(rrSvg(RR_BRIEFCASE));
  sub.appendChild(el('h3','','Experience'));
  list.before(sub);
 }
 Array.from(list.children).forEach(function(job){
  var li=el('li',job.classList.contains('ypr-current')?'rr-now':'');
  var body=job.querySelector('.ypr-job-body')||job;
  Array.from(body.childNodes).forEach(function(n){
   if(n.nodeType===1&&n.classList.contains('ypr-date'))n.classList.add('rr-chip');
   if(n.nodeType===1&&n.classList.contains('ypr-company'))n.classList.add('rr-org');
   if(n.nodeType===1&&n.classList.contains('ypr-meta'))n.classList.add('rr-place');
   li.appendChild(n);
  });
  ol.appendChild(li);
 });
 list.replaceWith(ol);
}
function rrProjects(c){
 rrSection(c);
 var list=c.querySelector(':scope > .ypr-project-list');
 if(!list)return;
 var ol=el('ol','rr-time rr-projects');
 Array.from(list.querySelectorAll(':scope > .ypr-project')).forEach(function(item){
  var li=el('li','');
  li.setAttribute('data-ypr-project',item.getAttribute('data-ypr-project')||'');
  var when=item.querySelector('.ypr-project-when');
  var date=when&&when.querySelector('.ypr-date');
  if(date){date.classList.add('rr-chip');li.appendChild(date);}
  var pic=item.querySelector('.ypr-project-pic, img');
  if(pic)li.appendChild(pic);
  var body=item.querySelector('.ypr-project-body')||item;
  Array.from(body.children).forEach(function(n){
   if(n.classList.contains('ypr-project-when'))return;
   if(n.classList.contains('ypr-project-role'))n.classList.add('rr-org');
   if(n.classList.contains('ypr-project-employer'))n.classList.add('rr-place');
   li.appendChild(n);
  });
  if(date&&/Present/.test(date.textContent))li.classList.add('rr-now');
  ol.appendChild(li);
 });
 list.replaceWith(ol);
}
function rrSkills(c){
 rrSection(c);
 var b=c.querySelector(':scope > .ypr-box');
 if(b)b.classList.add('rr-body','rr-skills');
 c.querySelectorAll('.ypr-chip').forEach(function(chip){
  chip.classList.add('rr-skill');
  var bar=chip.querySelector('.ypr-skill-bar');
  if(!bar){chip.classList.add('rr-skill-plain');return;}
  var top=el('div','rr-skill-top');
  var name=chip.querySelector('b'),level=chip.querySelector('span');
  if(name)top.appendChild(name);
  if(level)top.appendChild(level);
  chip.insertBefore(top,bar);
  bar.classList.add('rr-bar');
 });
}
function rrCredentials(c){
 rrSection(c);
 var b=c.querySelector(':scope > .ypr-box');
 if(!b)return;
 var ul=el('ul','rr-list');
 Array.from(b.querySelectorAll(':scope > .ypr-credential')).forEach(function(row){
  var li=el('li','');
  li.appendChild(rrSvg(RR_CHECK,'2.2'));
  var body=row.querySelector('.ypr-credential-body');
  var wrap=el('div','');
  if(body)Array.from(body.childNodes).forEach(function(n){
   if(n.nodeType===1&&n.tagName==='H3'){var strong=el('b','',n.textContent);wrap.appendChild(strong);}
   else if(n.nodeType===1&&n.classList.contains('ypr-meta'))wrap.appendChild(el('span','',n.textContent));
   else wrap.appendChild(n);
  });
  li.appendChild(wrap);ul.appendChild(li);
 });
 b.replaceWith(ul);
}
function rrEducation(c){
 rrSection(c);
 var b=c.querySelector(':scope > .ypr-box');
 if(!b||b.tagName==='OL')return;
 var ol=el('ol','rr-time');
 Array.from(b.querySelectorAll(':scope > .ypr-job')).forEach(function(job){
  var li=el('li','');
  var body=job.querySelector('.ypr-credential-body')||job;
  var title=body.querySelector('.ypr-title');
  var place=body.querySelector('.ypr-company');
  var metas=Array.from(body.querySelectorAll('.ypr-meta'));
  var parts=[];
  metas.forEach(function(m){clean(m.textContent).split(' | ').forEach(function(x){if(x)parts.push(x);});});
  var chipText='';
  var rest=[];
  parts.forEach(function(x){
   if(!chipText&&(/^\d{4}$/.test(x)||x==='Still Studying'))chipText=x;
   else rest.push(x);
  });
  if(chipText)li.appendChild(el('span','rr-chip',chipText));
  if(title)li.appendChild(el('h3','',title.textContent));
  if(place)li.appendChild(el('p','rr-org',place.textContent));
  if(rest.length)li.appendChild(el('p','rr-place',rest.join(' | ')));
  ol.appendChild(li);
 });
 b.replaceWith(ol);
}
function rrLanguages(c){
 rrSection(c);
 var b=c.querySelector(':scope > .ypr-box');
 if(b)b.classList.add('rr-body','rr-langs');
 c.querySelectorAll('.ypr-chip').forEach(function(chip){
  chip.classList.add('rr-lang');
  var dots=chip.querySelector('.ypx-dots');
  if(!dots)return;
  var on=dots.querySelectorAll('.ypx-dot-on').length;
  var filled=Math.round(on/4*10);
  var row=el('div','rr-dots');row.setAttribute('aria-hidden','true');
  for(var i=1;i<=10;i++)row.appendChild(el('i',i<=filled?'on':''));
  dots.replaceWith(row);
 });
}
function rrShare(c){
 if(!c)return;
 rrSection(c);
 var b=c.querySelector(':scope > .ypr-box');
 if(b){
  b.classList.add('rr-body','rr-share');
  b.querySelectorAll(':scope > .ypr-text').forEach(function(p){p.classList.add('rr-text');});
  b.querySelectorAll('.ypr-meta').forEach(function(p){p.classList.add('rr-meta');});
 }
}
function ryanizeResume(nodes){
 var page=null;
 nodes.forEach(function(n){
  if(!n||!n.id)return;
  if(n.id==='yp-resume-about'||n.id==='yp-resume-work-types'||n.id==='yp-resume-current-status')rrAbout(n);
  else if(n.id==='yp-resume-services')rrServices(n);
  else if(n.id==='yp-resume-facts')rrFacts(n);
  else if(n.id==='yp-resume-testimonials')rrTestimonials(n);
  else if(n.id==='yp-resume-work')rrWork(n);
  else if(n.id==='yp-resume-projects')rrProjects(n);
  else if(n.id==='yp-resume-skills')rrSkills(n);
  else if(n.id==='yp-resume-credentials')rrCredentials(n);
  else if(n.id==='yp-resume-education')rrEducation(n);
  else if(n.id==='yp-resume-languages')rrLanguages(n);
  else if(n.id==='yp-resume-share')rrShare(n);
 });
 var body=nodes.filter(function(n){return n&&n.classList&&n.classList.contains('rr-sec');});
 if(!body.length)return nodes;
 page=el('div','rr-page');page.id='rr-page';
 var at=nodes.indexOf(body[0]);
 body.forEach(function(n){page.appendChild(n);});
 nodes.splice(at,0,page);
 return nodes.filter(function(n){return !(n&&n.classList&&n.classList.contains('rr-sec'));});
}

function render(){
 addCSS();
 var out=[],d=career(),r=saved();
 if(!d.has){
  var c=card('empty','Resume'),b=box(c);
  var emptyTop=el('div','ypr-empty-profile');
  emptyTop.appendChild(portrait(clean(G.username)||'Your Career'));
  var emptyText=el('div','ypr-who');
  emptyText.appendChild(el('div','ypr-eyebrow','My Resume'));
  emptyText.appendChild(el('h3','ypr-title','Add Your Career Info'));
  emptyTop.appendChild(emptyText);b.appendChild(emptyTop);
  b.appendChild(para('Add your work history, skills or education on the Career feed to create your resume.'));
  var a=actions(b);a.appendChild(button('Go To Career',function(){openCareer('career-work');},'ypr-primary','ypr-go-career'));
  out.push(finish(c,'empty'));
  // Existing shares remain manageable if career info is later cleared.
  if(user()){
   if(ui.shareUser!==user().id||ui.shares===null)setTimeout(function(){loadShares(false);},0);
   if(ui.shareUser===user().id&&ui.shares&&ui.shares.length)out.push(shareCard());
  }
  return out;
 }
 presentation(d,out);
 if(r.details&&r.details.name){
  if(user())out.push(shareCard());
 }else if(user()){
  // Keep active shares accessible while the owner edits their details.
  if(ui.shares&&ui.shares.length)out.push(shareCard());
 }
 return ryanizeResume(out);
}
function key(){
 var u=user();
 return JSON.stringify([career(),saved(),u?u.id:'',u?'':accountEmail(),playerPhoto()]);
}
function capture(){
 var f=document.getElementById('yp-feed'),a=document.activeElement;
 if(!f||!a||!f.contains(a)||!a.id)return null;
 if(f.dataset.section!=='resume'&&!(f.dataset.section==='career'&&a.closest('[data-ypr-career]')))return null;
 var o={id:a.id};
 try{o.start=a.selectionStart;o.end=a.selectionEnd;}catch(e){}
 return o;
}
function restore(o){
 if(!o)return;
 var a=document.getElementById(o.id);if(!a)return;
 try{a.focus({preventScroll:true});if(o.start!=null)a.setSelectionRange(o.start,o.end);}catch(e){}
}

/* ---------- Public resume viewer ---------- */
function publicViewer(){
 addCSS();
 var root=document.getElementById('ypr-public');if(!root)return;
 var token=location.hash.replace(/^#/,'');
 function start(){
  clearPreview();
  root.replaceChildren();
  var c=el('section','ypr-public-card');root.appendChild(c);
  c.appendChild(el('h1','ypr-public-title','Shared Resume'));
  var b=box(c);
  if(!/^[a-f0-9]{64}$/.test(token)){b.appendChild(para('Open the full link or scan the QR code to view this resume.'));return;}
  b.appendChild(para('Enter the password from the person who shared this resume.'));
  var form=el('form','ypr-form');b.appendChild(form);
  var pw=field(form,'open-password','Resume Password','','password','current-password',72);
  pw.required=true;
  var err=el('p','ypr-error');err.setAttribute('role','alert');form.appendChild(err);
  var a=actions(form),submit=el('button','ypr-btn ypr-primary','View Resume');submit.type='submit';submit.id='ypr-open-share';a.appendChild(submit);
  form.addEventListener('submit',function(e){
   e.preventDefault();if(submit.disabled)return;
   if(!pw.value){err.textContent='Enter the resume password.';return;}
   submit.disabled=true;err.textContent='';
   fetch('yp-cloud.js',{cache:'no-store'}).then(function(r){if(!r.ok)throw new Error();return r.text();}).then(function(src){
    var url=src.match(/var SB_URL\s*=\s*['"]([^'"]+)['"]/),key=src.match(/var SB_KEY\s*=\s*['"]([^'"]+)['"]/);
    if(!url||!key)throw new Error();
    return fetch(url[1]+'/rest/v1/rpc/yp_resume_share_open',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json','apikey':key[1]},body:JSON.stringify({p_token:token,p_password:pw.value})});
   }).then(function(r){if(!r.ok)throw new Error();return r.json();}).then(function(data){
    if(data&&data.status==='ok'&&data.resume){
     pw.value='';show(data.resume);return;
    }
    var status=data&&data.status;
    err.textContent=status==='password'?'That password does not match. Please try again.':
      status==='limited'?'Too many password attempts. Please try again in 15 minutes.':
      status==='locked'?'This link is locked after too many password attempts. Ask the sender for a new link.':
      'This shared resume is unavailable. Ask the sender for a new link.';
   }).catch(function(){err.textContent='The resume could not load. Please try again.';}).then(function(){submit.disabled=false;});
  });
 }
 var stopPreview=null;
 function clearPreview(){if(stopPreview){stopPreview();stopPreview=null;}}
 function show(doc){
  clearPreview();
  root.replaceChildren();
  var c=el('section','ypr-public-card ypr-public-resume');root.appendChild(c);
  c.appendChild(el('h1','ypr-public-title',doc.name||'Shared Resume'));
  var a=actions(c);
  a.appendChild(button('Download PDF',function(){exportPDF(doc,false);},'ypr-primary','ypr-public-download'));
  var preview=el('div','ypr-preview');c.appendChild(preview);
  var mobile=window.matchMedia('(max-width:700px)'),last='';
  function draw(){
   if(!preview.isConnected)return;
   var st=getComputedStyle(preview);
   var available=Math.floor(preview.clientWidth-parseFloat(st.paddingLeft||0)-parseFloat(st.paddingRight||0));
   var key=mobile.matches?'phone:'+available:'desktop';
   if(key===last)return;
   last=key;
   if(mobile.matches&&available>0){
    var pages=layoutAt(doc,1.4,available),height=pages.screenHeight;
    var svg=svgPage(pages[0],(doc.name||'Shared')+' resume');
    svg.classList.add('ypr-public-phone');
    svg.setAttribute('viewBox','0 0 '+available+' '+height);
    svg.firstChild.setAttribute('width',available);
    svg.firstChild.setAttribute('height',height);
    svg.setAttribute('role','document');svg.removeAttribute('aria-label');
    preview.replaceChildren(svg);
   }else pagesInto(preview,doc,true);
  }
  draw();
  var observer=null;
  if(typeof ResizeObserver==='function'){
   observer=new ResizeObserver(draw);observer.observe(preview);
  }
  window.addEventListener('resize',draw);
  stopPreview=function(){if(observer)observer.disconnect();window.removeEventListener('resize',draw);};
  document.title=(doc.name||'Shared')+' | Resume';
 }
 start();
 window.addEventListener('hashchange',function(){token=location.hash.replace(/^#/,'');start();});
}

function addCSS(){
 if(document.getElementById('yp-resume-css'))return;
 var s=document.createElement('style');s.id='yp-resume-css';
 s.textContent=[
 '.ypr-card,.ypr-public-card{color:#3d4a63;text-align:left;font-family:Inter,system-ui,sans-serif}',
 '.ypr-card *, .ypr-public-card *{box-sizing:border-box}',
 '.ypr-box{display:block;width:100%;margin:0 0 10px;padding:14px;border:1px solid rgba(20,33,61,.08);border-radius:16px;background:#f6f8fb;color:#3d4a63;text-align:left;box-shadow:0 6px 16px rgba(11,37,69,.05);overflow-wrap:anywhere}',
 '.ypr-list{display:flex;flex-direction:column;gap:10px;margin:4px 0 12px}.ypr-list>.ypr-box,.ypr-job>.ypr-box{margin:0}',
 '.ypr-text{margin:0 0 12px;font:400 14px/1.5 Inter,system-ui,sans-serif;color:#3d4a63}',
 '.ypr-title{margin:0 0 5px;font:700 16px/1.35 Inter,system-ui,sans-serif;color:#3d4a63}',
 '.ypr-company{margin:0 0 4px;font:600 14px/1.4 Inter,system-ui,sans-serif;color:#3d4a63}',
 '.ypr-meta{margin:0 0 4px;font:400 13px/1.45 Inter,system-ui,sans-serif;color:#3d4a63}',
 '.ypr-label{margin:12px 0 5px;font:700 13px/1.35 Inter,system-ui,sans-serif;color:#3d4a63}',
 '.ypr-bullets{margin:0;padding:0 0 0 19px;font:400 14px/1.5 Inter,system-ui,sans-serif;color:#3d4a63}.ypr-bullets li+li{margin-top:4px}',
 '.ypr-profile{padding:18px 16px 16px;border-top:4px solid #0b2545}',
 '.ypr-profile-top{display:flex;align-items:center;gap:14px}',
 '.ypr-avatar{display:grid;place-items:center;flex:0 0 60px;width:60px;height:60px;border-radius:18px;background:#0b2545;color:#fff;font:700 22px/1 Inter,system-ui,sans-serif}',
 '.ypr-who{min-width:0}.ypr-name{font:800 23px/1.2 Inter,system-ui,sans-serif;color:#0b2545;margin:0 0 5px;overflow-wrap:anywhere}',
 '.ypr-occupation{font:600 16px/1.35 Inter,system-ui,sans-serif;color:#3d4a63;margin:0 0 3px}',
 '.ypr-contact{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:16px;font:400 13px/1.4 Inter,system-ui,sans-serif;color:#3d4a63}',
 '.ypr-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:16px;padding-top:14px;border-top:1px solid #dce2ec}',
 '.ypr-stat{text-align:center}.ypr-stat b{display:block;font:700 20px/1.2 Inter,system-ui,sans-serif;color:#0b2545;margin-bottom:3px}.ypr-stat span{display:block;font:500 11.5px/1.3 Inter,system-ui,sans-serif;color:#3d4a63}',
 '.ypr-timeline{padding-left:20px}.ypr-job{position:relative}',
 '.ypr-job::before{content:"";position:absolute;left:-17px;top:20px;width:10px;height:10px;border-radius:50%;background:#0a3a8c;z-index:1}',
 '.ypr-job::after{content:"";position:absolute;left:-13px;top:30px;bottom:-30px;width:2px;background:#d4dcea}',
 '.ypr-job:last-child::after{display:none}.ypr-current::before{background:#ff8a33}',
 '.ypr-chips{display:flex;flex-wrap:wrap;gap:8px}.ypr-chip{padding:8px 12px;border:1px solid #dce2ec;border-radius:999px;background:#fff;color:#3d4a63;font:600 13px/1.3 Inter,system-ui,sans-serif;max-width:100%}',
 '.ypr-actions{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0 6px}',
 '.ypr-btn{appearance:none;-webkit-appearance:none;display:flex;align-items:center;justify-content:center;flex:1 1 auto;min-height:44px;margin:0;padding:10px 14px;border:0;border-radius:999px;font:700 14px/1.3 Inter,system-ui,sans-serif;cursor:pointer;touch-action:manipulation;text-align:center}',
 '.ypr-primary{background:#b8410a;color:#fff}.ypr-soft{background:#e6ebf3;color:#3d4a63}',
 '.ypr-link{background:transparent;color:#1e40af;padding:8px 0;margin-top:8px;justify-content:flex-start;min-height:40px}',
 '.ypr-btn:disabled{opacity:.55;cursor:default}.ypr-card button:focus-visible,.ypr-public-card button:focus-visible{outline:3px solid #1557c0;outline-offset:2px}',
 '.ypr-field{margin:14px 0 0}.ypr-field label{display:block;margin:0 0 6px;font:600 13px/1.35 Inter,system-ui,sans-serif;color:#3d4a63}',
 '.ypr-input{display:block;width:100%;min-height:46px;margin:0;padding:11px 12px;border:1px solid #d5ddea;border-radius:12px;background:#fff;color:#3d4a63;font:400 16px/1.4 Inter,system-ui,sans-serif}',
 'textarea.ypr-input{resize:vertical;min-height:100px}.ypr-input:focus{outline:2px solid #1557c0;outline-offset:0;border-color:#1557c0}',
 '.ypr-form>.ypr-meta{margin-top:10px}',
 '.ypr-error{margin:10px 0 0;font:500 13px/1.45 Inter,system-ui,sans-serif;color:#b42318}.ypr-error:empty{display:none}',
 '.ypr-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:14px 0 6px}',
 '.ypr-option{appearance:none;-webkit-appearance:none;display:flex;flex-direction:column;align-items:stretch;gap:6px;min-width:0;margin:0;padding:10px;border:2px solid transparent;border-radius:16px;background:#f6f8fb;color:#3d4a63;text-align:left;cursor:pointer;font-family:Inter,system-ui,sans-serif}',
 '.ypr-option.ypr-selected{border-color:#1557c0;background:#f0f5ff}',
 '.ypr-thumb{width:100%;height:150px;overflow:hidden;border:1px solid #dce2ec;border-radius:6px;background:#fff;margin-bottom:4px}',
 '.ypr-page{display:block;width:100%;height:auto;background:#fff}',
 '.ypr-option-name{font:700 15px/1.3 Inter,system-ui,sans-serif;color:#3d4a63}',
 '.ypr-option-desc{font:400 12px/1.4 Inter,system-ui,sans-serif;color:#3d4a63}',
 '.ypr-suggested,.ypr-chosen{align-self:flex-start;border-radius:999px;padding:3px 9px;font:700 11px/1.4 Inter,system-ui,sans-serif}',
 '.ypr-suggested{background:#fff0e5;color:#3d4a63}.ypr-chosen{background:#dce8fc;color:#0b2545}',
 '.ypr-preview{display:flex;flex-direction:column;gap:12px;margin:6px 0 10px;overflow-x:auto;padding:2px}',
 '.ypr-preview .ypr-page{border:1px solid #dce2ec;border-radius:4px;box-shadow:0 4px 14px rgba(11,37,69,.08);flex:none}',
 '.ypr-preview.ypr-large .ypr-page{width:160%;max-width:none}',
 '.ypr-extras{margin-top:8px;border-top:1px solid #dce2ec;padding-top:12px}.ypr-extras summary{cursor:pointer;font:600 14px/1.4 Inter,system-ui,sans-serif;color:#3d4a63;padding:4px 0}',
 '.ypr-checks{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0}.ypr-check{display:flex;align-items:center;gap:8px;min-height:32px;font:400 13px/1.3 Inter,system-ui,sans-serif;color:#3d4a63}.ypr-check input{width:18px;height:18px;accent-color:#1557c0;flex:none}',
 '.ypr-subtitle{margin:20px 0 10px;font:800 16px/1.3 Inter,system-ui,sans-serif;color:#ff8a33}',
 '.ypr-status{margin-top:12px}',
 '.ypr-qr-wrap{display:flex;justify-content:center;margin:16px 0 12px}.ypr-qr{display:block;width:220px;max-width:100%;height:auto;background:#fff;border-radius:8px}',
 '.ypr-share-link{font-size:13px}'
 ].join('\n')+"\n/* Resume theme colours. Change these values to swap the theme. */\n:root{\n --yp-orange:#b8410a;\n --yp-orange-soft:#fff1e8;\n --yp-blue:#1e40af;\n --yp-blue-soft:#eaf0fc;\n --yp-navy:#102544;\n --yp-navy-soft:#1d365c;\n --yp-on-navy-muted:#d6e0f0;\n --yp-white:#ffffff;\n --yp-background:#e9eef7;\n --yp-surface-soft:#f4f6fb;\n --yp-text:#3d4a63;\n --yp-muted:#3d4a63;\n --yp-border:#d6deeb;\n --yp-on-button:#ffffff;\n --yp-shadow:rgba(16,37,68,.08);\n --yp-transparent:transparent;\n --yp-warning:#b42318;\n}\n#yp-feed[data-section=\"resume\"]{background:var(--yp-background);padding-left:12px;padding-right:12px}\n#yp-feed .ypr-card{display:block;width:100%;max-width:440px;margin:0 auto 12px;padding:18px 16px;border:0;border-radius:18px;background:var(--yp-white);box-shadow:0 2px 8px var(--yp-shadow);color:var(--yp-text);font-family:Inter,system-ui,sans-serif;text-align:left;overflow-wrap:anywhere}\n#yp-feed .ypr-card *{box-sizing:border-box}\n#yp-feed .ypr-card .ypr-head{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:0 0 14px}\n#yp-feed .ypr-card .ypr-heading{margin:0;padding:0;font:750 20px/1.2 Inter,system-ui,sans-serif;letter-spacing:-.02em;color:var(--yp-blue)}\n#yp-feed .ypr-card .ypr-box{margin:0;padding:0;border:0;border-radius:0;background:var(--yp-transparent);box-shadow:none;color:var(--yp-text)}\n#yp-feed .ypr-card .ypr-text{margin:0 0 12px;font:400 13.5px/1.55 Inter,system-ui,sans-serif;color:var(--yp-text)}\n#yp-feed .ypr-card .ypr-title{margin:0 0 3px;font:700 16px/1.3 Inter,system-ui,sans-serif;color:var(--yp-navy)}\n#yp-feed .ypr-card .ypr-company{margin:3px 0 2px;font:600 13px/1.4 Inter,system-ui,sans-serif;color:var(--yp-text)}\n#yp-feed .ypr-card .ypr-meta{margin:0;font:400 12px/1.45 Inter,system-ui,sans-serif;color:var(--yp-muted)}\n#yp-feed .ypr-card .ypr-label{margin:12px 0 5px;font:700 12px/1.3 Inter,system-ui,sans-serif;color:var(--yp-navy)}\n#yp-feed .ypr-card .ypr-bullets{margin:0;padding:0 0 0 17px;list-style:disc;font:400 13px/1.5 Inter,system-ui,sans-serif;color:var(--yp-text)}\n#yp-feed .ypr-card .ypr-bullets li{margin:0;color:var(--yp-text)}\n#yp-feed .ypr-card .ypr-bullets li+li{margin-top:2px}\n\n#yp-feed .ypr-card.ypr-profile-card{padding:16px;border-radius:22px;background:var(--yp-navy);color:var(--yp-white)}\n#yp-feed .ypr-card .ypr-profile{padding:0;border:0;color:var(--yp-white)}\n#yp-feed .ypr-card .ypr-profile-top{display:grid;grid-template-columns:minmax(0,190fr) minmax(0,168fr);gap:16px;align-items:center}\n#yp-feed .ypr-card .ypr-avatar{display:flex;align-items:center;justify-content:center;width:100%;height:224px;border-radius:16px 16px 48px 16px;overflow:hidden;background:var(--yp-navy-soft);color:var(--yp-white);font:800 52px/1 Inter,system-ui,sans-serif;letter-spacing:-.03em}\n#yp-feed .ypr-card .ypr-avatar img{display:block;width:100%;height:100%;object-fit:cover}\n#yp-feed .ypr-card .ypr-eyebrow{display:block;margin:0 0 12px;font:700 11px/1.3 Inter,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--yp-on-navy-muted)}\n#yp-feed .ypr-card .ypr-name{margin:0 0 12px;padding:0;font:800 32px/1.04 Inter,system-ui,sans-serif;letter-spacing:-.035em;color:var(--yp-white);overflow-wrap:break-word}\n#yp-feed .ypr-card .ypr-occupation{margin:0 0 6px;font:650 16px/1.3 Inter,system-ui,sans-serif;color:var(--yp-white)}\n#yp-feed .ypr-card .ypr-profile .ypr-meta{font-size:13px;color:var(--yp-on-navy-muted)}\n#yp-feed .ypr-card .ypr-contact{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px 12px;align-items:center;margin-top:13px;padding-top:13px;border-top:1px solid var(--yp-navy-soft);font:400 12.5px/1.4 Inter,system-ui,sans-serif;color:var(--yp-white)}\n#yp-feed .ypr-card .ypr-contact-item{display:flex;align-items:center;gap:7px;min-width:0}\n#yp-feed .ypr-card .ypr-contact-item svg{width:15px;height:15px;flex:none;color:var(--yp-on-navy-muted)}\n#yp-feed .ypr-card .ypr-contact-edit{grid-column:2;justify-content:flex-end;min-height:24px;margin:0;padding:0;font:650 12.5px/1.4 Inter,system-ui,sans-serif;background:var(--yp-transparent);color:var(--yp-white);text-decoration:underline;text-underline-offset:3px}\n#yp-feed .ypr-card .ypr-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:16px;padding-top:13px;border-top:1px solid var(--yp-navy-soft);text-align:center}\n#yp-feed .ypr-card .ypr-stat b{display:block;margin:0;font:700 18px/1.1 Inter,system-ui,sans-serif;color:var(--yp-white)}\n#yp-feed .ypr-card .ypr-stat span{display:block;margin-top:3px;font:400 11px/1.3 Inter,system-ui,sans-serif;color:var(--yp-on-navy-muted)}\n\n#yp-feed .ypr-card .ypr-btn{appearance:none;-webkit-appearance:none;display:flex;align-items:center;justify-content:center;gap:7px;min-height:44px;margin:0;padding:10px 12px;border:0;border-radius:12px;box-shadow:none;font:700 13px/1.2 Inter,system-ui,sans-serif;cursor:pointer;text-align:center}\n#yp-feed .ypr-card .ypr-primary{background:var(--yp-orange);color:var(--yp-on-button)}\n#yp-feed .ypr-card .ypr-soft{background:var(--yp-blue-soft);color:var(--yp-blue)}\n#yp-feed .ypr-card .ypr-btn svg{width:16px;height:16px;flex:none}\n#yp-feed .ypr-card .ypr-link{flex:0 0 auto;min-height:28px;margin:0;padding:4px 0;border:0;border-radius:4px;background:var(--yp-transparent);color:var(--yp-blue);font:650 12px/1.3 Inter,system-ui,sans-serif;text-align:left;justify-content:flex-start;white-space:normal}\n#yp-feed .ypr-card .ypr-contact-edit.ypr-link{color:var(--yp-white);justify-content:flex-end;font-size:12.5px}\n#yp-feed .ypr-card .ypr-head-links{display:flex;flex-direction:column;align-items:flex-end;gap:0;flex:none}\n#yp-feed .ypr-card .ypr-actions{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 0}\n#yp-feed .ypr-card .ypr-actions>.ypr-btn{flex:1 1 0}\n#yp-feed .ypr-card.ypr-quick{padding:0;background:var(--yp-transparent);box-shadow:none;border-radius:0}\n#yp-feed .ypr-card .ypr-export{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:14px 0 0}\n#yp-feed .ypr-quick .ypr-export{margin:0}\n#yp-feed .ypr-quick #ypr-create-resume{grid-column:1/-1}\n\n#yp-feed nav.ypr-card.ypr-sections{position:static;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding:5px;border-radius:14px;height:auto;min-height:0;inset:auto;z-index:auto;transform:none;backdrop-filter:none;-webkit-backdrop-filter:none}\n#yp-feed .ypr-card .ypr-section-link{min-height:38px;padding:11px 2px;border-radius:10px;background:var(--yp-transparent);color:var(--yp-muted);font:650 12px/1.3 Inter,system-ui,sans-serif}\n#yp-feed .ypr-card .ypr-section-link.ypr-active{background:var(--yp-navy);color:var(--yp-white)}\n\n#yp-feed .ypr-card .ypr-field{min-width:0;margin:14px 0 0}\n#yp-feed .ypr-card .ypr-field label{display:block;margin:0 0 6px;font:650 12px/1.3 Inter,system-ui,sans-serif;color:var(--yp-text)}\n#yp-feed .ypr-card .ypr-input{display:block;width:100%;min-height:42px;margin:0;padding:10px 11px;border:1px solid var(--yp-border);border-radius:10px;background:var(--yp-surface-soft);color:var(--yp-text);font:400 14px/1.45 Inter,system-ui,sans-serif;box-shadow:none}\n#yp-feed .ypr-card textarea.ypr-input{resize:vertical;min-height:84px}\n#yp-feed .ypr-card .ypr-input:focus{outline:2px solid var(--yp-blue);outline-offset:0;border-color:var(--yp-blue)}\n#yp-feed .ypr-card .ypr-input::placeholder{color:var(--yp-muted);opacity:.8}\n#yp-feed #yp-resume-about .ypr-field,#yp-feed .ypr-details-form .ypr-field{margin-top:0}\n#yp-feed .ypr-card .ypr-summary-actions{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:10px}\n#yp-feed .ypr-card .ypr-details-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px 9px}\n#yp-feed .ypr-card .ypr-wide{grid-column:1/-1}\n#yp-feed .ypr-card .ypr-details-form>.ypr-text,#yp-feed .ypr-card .ypr-details-form>.ypr-error{grid-column:1/-1;margin:0}\n#yp-feed .ypr-card .ypr-details-form>.ypr-actions{margin-top:1px}\n#yp-feed .ypr-card .ypr-error{color:var(--yp-warning)}\n\n#yp-feed .ypr-card .ypr-timeline{display:block;margin:0 0 0 5px;padding:0 0 0 18px;border-left:2px solid var(--yp-border)}\n#yp-feed .ypr-card .ypr-job{position:relative;padding:0 0 22px;margin:0}\n#yp-feed .ypr-card .ypr-job:last-child{padding-bottom:0}\n#yp-feed .ypr-card .ypr-job::before{content:\"\";position:absolute;left:-25px;top:3px;width:12px;height:12px;border-radius:50%;background:var(--yp-white);border:3px solid var(--yp-blue);z-index:1}\n#yp-feed .ypr-card .ypr-job::after{display:none}\n#yp-feed .ypr-card .ypr-current::before{background:var(--yp-orange);border-color:var(--yp-orange)}\n#yp-feed .ypr-card .ypr-date{display:inline-block;margin:0 0 8px;padding:4px 8px;border-radius:6px;background:var(--yp-blue-soft);color:var(--yp-blue);font:650 11px/1.3 Inter,system-ui,sans-serif}\n#yp-feed .ypr-card .ypr-projects{margin-top:14px;padding-top:2px}\n#yp-feed .ypr-card .ypr-subhead{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:13px 0 8px}\n#yp-feed .ypr-card .ypr-subhead .ypr-label{margin:0;font-size:13px}\n#yp-feed .ypr-card .ypr-gallery{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}\n#yp-feed .ypr-card .ypr-project{display:flex;flex-direction:column;min-width:0;border:1px solid var(--yp-border);border-radius:12px;overflow:hidden;background:var(--yp-white)}\n#yp-feed .ypr-card .ypr-project-pic{display:block;width:100%;height:112px;margin:0;object-fit:cover;background:var(--yp-surface-soft)}\n#yp-feed .ypr-card .ypr-no-pic{height:112px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background:var(--yp-navy-soft);color:var(--yp-white);font:400 11px/1.3 Inter,system-ui,sans-serif}\n#yp-feed .ypr-card .ypr-no-pic svg{width:30px;height:30px}\n#yp-feed .ypr-card .ypr-project-body{display:flex;flex:1;flex-direction:column;padding:10px}\n#yp-feed .ypr-card .ypr-project h5{margin:0 0 7px;font:700 13px/1.3 Inter,system-ui,sans-serif;color:var(--yp-navy)}\n#yp-feed .ypr-card .ypr-project p{margin:0;font:400 11.5px/1.45 Inter,system-ui,sans-serif;color:var(--yp-muted)}\n#yp-feed .ypr-card .ypr-project .ypr-project-role{color:var(--yp-text);font-weight:600}\n#yp-feed .ypr-card .ypr-project-actions{display:flex;justify-content:space-between;gap:8px;margin-top:auto;padding-top:8px}\n#yp-feed .ypr-card .ypr-project-actions .ypr-btn{padding:5px 0 0;min-height:28px}\n#yp-feed .ypr-card .ypr-project-note{margin-top:8px}\n#yp-feed .ypr-card .ypr-add-project{display:inline-flex;margin-top:0}\n\n#yp-feed .ypr-card .ypr-chips{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}\n#yp-feed .ypr-card .ypr-chip{min-width:0;max-width:100%;padding:12px 11px;border:1px solid var(--yp-border);border-radius:12px;background:var(--yp-surface-soft);color:var(--yp-text)}\n#yp-feed .ypr-card .ypr-chip b{display:block;margin:0 0 5px;font:700 13px/1.3 Inter,system-ui,sans-serif;color:var(--yp-navy)}\n#yp-feed .ypr-card .ypr-chip span{display:block;font:400 11.5px/1.4 Inter,system-ui,sans-serif;color:var(--yp-muted)}\n#yp-feed .ypr-card .ypr-credential{display:flex;gap:11px;align-items:flex-start;padding:12px 0;border-top:1px solid var(--yp-border)}\n#yp-feed .ypr-card .ypr-credential:first-child{padding-top:0;border-top:0}\n#yp-feed .ypr-card .ypr-credential:last-child{padding-bottom:0}\n#yp-feed .ypr-card .ypr-icon{display:flex;align-items:center;justify-content:center;width:38px;height:38px;flex:none;border-radius:11px;background:var(--yp-blue-soft);color:var(--yp-blue)}\n#yp-feed .ypr-card .ypr-icon svg{width:19px;height:19px}\n#yp-feed .ypr-card .ypr-credential-body{min-width:0}\n#yp-feed .ypr-card .ypr-credential .ypr-title{font-size:14px}\n#yp-feed .ypr-card .ypr-kind{margin:0 0 3px;font:650 11px/1.3 Inter,system-ui,sans-serif;color:var(--yp-blue)}\n\n#yp-feed #yp-resume-options .ypr-head{margin-bottom:6px}\n#yp-feed #yp-resume-options>.ypr-text{margin:0;font-size:12px;color:var(--yp-muted)}\n#yp-feed .ypr-card .ypr-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin:13px 0 0}\n#yp-feed .ypr-card .ypr-option{display:flex;flex-direction:column;align-items:stretch;gap:0;min-width:0;margin:0;padding:8px;border:1.5px solid var(--yp-border);border-radius:13px;background:var(--yp-white);color:var(--yp-text);box-shadow:none;text-align:left}\n#yp-feed .ypr-card .ypr-option.ypr-selected{border-color:var(--yp-blue);background:var(--yp-blue-soft)}\n#yp-feed .ypr-card .ypr-thumb{display:flex;justify-content:center;width:100%;height:126px;margin:0 0 9px;padding:8px;overflow:hidden;border:0;border-radius:8px;background:var(--yp-surface-soft)}\n#yp-feed .ypr-card .ypr-thumb .ypr-page{width:auto;max-width:100%;height:110px;background:var(--yp-white);box-shadow:0 1px 5px var(--yp-shadow)}\n#yp-feed .ypr-card .ypr-option-name{margin:0 2px 4px;font:700 14px/1.3 Inter,system-ui,sans-serif;color:var(--yp-navy)}\n#yp-feed .ypr-card .ypr-option-desc{margin:0 2px 2px;font:400 11.5px/1.4 Inter,system-ui,sans-serif;color:var(--yp-muted)}\n#yp-feed .ypr-card .ypr-badges{display:flex;gap:4px;flex-wrap:wrap;margin:7px 2px 1px}\n#yp-feed .ypr-card .ypr-suggested,#yp-feed .ypr-card .ypr-chosen{align-self:flex-start;padding:3px 6px;border-radius:5px;background:var(--yp-white);color:var(--yp-blue);font:700 10.5px/1.4 Inter,system-ui,sans-serif}\n#yp-feed .ypr-card .ypr-chosen{background:var(--yp-blue);color:var(--yp-white)}\n#yp-feed .ypr-card .ypr-preview{display:flex;flex-direction:column;align-items:center;gap:12px;margin:14px 0;padding:14px;border-radius:12px;background:var(--yp-surface-soft);overflow-x:auto}\n#yp-feed .ypr-card .ypr-preview .ypr-page{width:270px;max-width:100%;border:0;border-radius:0;background:var(--yp-white);box-shadow:0 3px 12px var(--yp-shadow);flex:none}\n#yp-feed .ypr-card .ypr-preview.ypr-large{align-items:flex-start}\n#yp-feed .ypr-card .ypr-preview.ypr-large .ypr-page{width:160%;max-width:none}\n#yp-feed .ypr-card .ypr-extras{margin-top:16px;padding-top:16px;border-top:1px solid var(--yp-border)}\n#yp-feed .ypr-card .ypr-checks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px 8px;margin:10px 0 14px}\n#yp-feed .ypr-card .ypr-check{display:flex;align-items:center;gap:7px;min-height:28px;margin:0;font:500 12px/1.3 Inter,system-ui,sans-serif;color:var(--yp-text)}\n#yp-feed .ypr-card .ypr-check input{width:16px;height:16px;margin:0;accent-color:var(--yp-blue);flex:none}\n\n#yp-feed #yp-resume-share .ypr-head{margin-bottom:8px}\n#yp-feed #yp-resume-share>.ypr-box>.ypr-text{margin-bottom:14px}\n#yp-feed #yp-resume-share .ypr-form>.ypr-field{margin-top:0}\n#yp-feed #yp-resume-share .ypr-form>.ypr-meta{margin-top:7px}\n#yp-feed .ypr-card .ypr-subtitle{margin:16px 0 10px;padding-top:16px;border-top:1px solid var(--yp-border);font:700 16px/1.3 Inter,system-ui,sans-serif;color:var(--yp-navy)}\n#yp-feed .ypr-card .ypr-status{margin-top:12px}\n#yp-feed #yp-resume-share .ypr-list{display:flex;flex-direction:column;gap:10px;margin:10px 0 0}\n#yp-feed #yp-resume-share .ypr-shared{margin:0;padding:13px;border:1px solid var(--yp-border);border-radius:13px;background:var(--yp-surface-soft)}\n#yp-feed .ypr-card .ypr-shared-top{display:flex;align-items:center;gap:13px}\n#yp-feed .ypr-card .ypr-shared-info{min-width:0;flex:1}\n#yp-feed .ypr-card .ypr-shared-info .ypr-title{margin-bottom:4px;font-size:14px}\n#yp-feed .ypr-card .ypr-shared-info .ypr-meta+.ypr-meta{margin-top:6px}\n#yp-feed .ypr-card .ypr-qr-wrap{display:block;flex:none;width:112px;margin:0}\n#yp-feed .ypr-card .ypr-qr{display:block;width:112px;height:112px;background:var(--yp-white);border-radius:6px}\n#yp-feed .ypr-card .ypr-share-link{margin:12px 0 8px;background:var(--yp-white);font-size:14px}\n#yp-feed .ypr-card .ypr-shared>.ypr-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin-top:10px}\n#yp-feed .ypr-card .ypr-shared>.ypr-actions .ypr-btn{min-height:38px;padding:8px;border:1px solid var(--yp-border);background:var(--yp-white);color:var(--yp-blue);font-size:12px}\n#yp-feed .ypr-card .ypr-shared [data-ypr-revoke]{grid-column:1/-1;color:var(--yp-orange)}\n\n#yp-feed .ypr-card .ypr-empty-profile{display:flex;align-items:center;gap:16px;margin:0 0 16px;padding:16px;border-radius:16px;background:var(--yp-navy)}\n#yp-feed .ypr-card .ypr-empty-profile .ypr-avatar{flex:0 0 88px;width:88px;height:104px;font-size:30px}\n#yp-feed .ypr-card .ypr-empty-profile .ypr-title{margin:0;color:var(--yp-white);font-size:20px}\n#yp-feed .ypr-card button:focus-visible{outline:3px solid var(--yp-blue);outline-offset:2px}\n@media(max-width:370px){\n #yp-feed .ypr-card .ypr-name{font-size:26px}\n #yp-feed .ypr-card .ypr-avatar{height:180px}\n #yp-feed .ypr-card .ypr-profile-top{gap:10px}\n}\n\n#yp-feed .ypr-card [hidden]{display:none!important}\n#yp-feed .ypr-card .ypr-row-edit{margin-left:auto;align-self:flex-start;min-height:20px;padding-top:0}\n#yp-feed #ypr-referees{min-height:64px;height:64px}\n#yp-feed .ypr-card .ypr-thumb .ypr-page{width:78px;height:110px;flex:none}\n\n#yp-feed .ypr-card .ypr-name.ypr-name-medium{font-size:27px}\n#yp-feed .ypr-card .ypr-name.ypr-name-long{font-size:23px;overflow-wrap:anywhere}\n#yp-feed .ypr-card .ypr-contact-long{grid-column:1/-1}\n@media(max-width:370px){\n #yp-feed .ypr-card .ypr-name.ypr-name-medium,#yp-feed .ypr-card .ypr-name.ypr-name-long{font-size:20px}\n}\n" + "\n#yp-feed .ypr-card .ypr-photo-upload{margin:5px 0 3px;padding:14px;border:1px solid var(--yp-border);border-radius:12px;background:var(--yp-surface-soft);color:var(--yp-text);position:relative}\n#yp-feed .ypr-card .ypr-photo-label{margin:0 0 12px;font:650 12px/1.3 Inter,system-ui,sans-serif;color:var(--yp-text)}\n#yp-feed .ypr-card .ypr-photo-row{display:flex;align-items:center;gap:14px}\n#yp-feed .ypr-card .ypr-photo-preview{display:flex;align-items:center;justify-content:center;flex:0 0 88px;width:88px;height:104px;border-radius:12px 12px 28px 12px;overflow:hidden;background:var(--yp-navy-soft);color:var(--yp-white);font:800 28px/1 Inter,system-ui,sans-serif}\n#yp-feed .ypr-card .ypr-photo-preview img{display:block;width:100%;height:100%;object-fit:cover}\n#yp-feed .ypr-card .ypr-photo-controls{display:flex;flex-direction:column;gap:10px;flex:1;min-width:0}\n#yp-feed .ypr-card .ypr-photo-file{position:absolute!important;width:1px!important;height:1px!important;min-height:0!important;opacity:0;overflow:hidden;pointer-events:none}\n#yp-feed .ypr-card .ypr-photo-file:focus-visible+.ypr-photo-choose{outline:3px solid var(--yp-blue);outline-offset:2px}\n#yp-feed .ypr-card #ypr-photo-remove{background:var(--yp-white);color:var(--yp-text);border:1px solid var(--yp-border)}\n#yp-feed .ypr-card .ypr-photo-status{margin:10px 0 0;font:400 13px/1.45 Inter,system-ui,sans-serif;color:var(--yp-text)}\n#yp-feed .ypr-card .ypr-photo-status:empty{display:none}\n#yp-feed .ypr-card .ypr-photo-status.ypr-photo-error{color:var(--yp-warning)}\n" + "\n#yp-feed .ypr-card .ypr-photo-preview{flex-basis:126px;width:126px;height:auto;align-self:center;aspect-ratio:190/224}\n#yp-feed .ypr-card .ypr-photo-controls{gap:8px}\n#yp-feed .ypr-card #ypr-photo-crop{background:var(--yp-white);color:var(--yp-text);border:1px solid var(--yp-border)}\ndialog.ypr-crop-overlay{position:fixed;inset:0;width:100%;max-width:none;height:100%;max-height:none;margin:0;padding:calc(16px + env(safe-area-inset-top,0px)) 16px calc(16px + env(safe-area-inset-bottom,0px));border:0;background:var(--yp-transparent);overflow:auto;color:var(--yp-text);font-family:Inter,system-ui,sans-serif;box-sizing:border-box}\ndialog.ypr-crop-overlay[open]{display:flex;align-items:center;justify-content:center}\ndialog.ypr-crop-overlay::backdrop{background:color-mix(in srgb,var(--yp-navy) 72%,var(--yp-transparent))}\ndialog.ypr-crop-overlay *{box-sizing:border-box}\n.ypr-crop-panel{width:100%;max-width:406px;margin:auto;padding:20px 16px 18px;border-radius:18px;background:var(--yp-white);box-shadow:0 8px 30px var(--yp-shadow);text-align:left}\n.ypr-crop-title{margin:0 0 10px;font:750 20px/1.2 Inter,system-ui,sans-serif;letter-spacing:-.02em;color:var(--yp-blue)}\n.ypr-crop-hint{margin:0 0 18px;font:400 13.5px/1.55 Inter,system-ui,sans-serif;color:var(--yp-text)}\n.ypr-crop-frame{position:relative;width:min(100%,340px,calc((100dvh - 310px) * var(--ypr-crop-ratio)));min-height:160px;margin:0 auto;overflow:hidden;border-radius:16px 16px 48px 16px;background:var(--yp-navy-soft);touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;cursor:grab}\n.ypr-crop-frame:active{cursor:grabbing}.ypr-crop-frame:focus-visible{outline:3px solid var(--yp-blue);outline-offset:2px}\n.ypr-crop-canvas{display:block;width:100%;height:100%;pointer-events:none}\n.ypr-crop-zoom{display:flex;align-items:center;gap:12px;margin:20px 0 18px}\n.ypr-crop-zoom label{font:650 13px/1.3 Inter,system-ui,sans-serif;color:var(--yp-text)}\n.ypr-crop-zoom input{flex:1;min-width:0;width:100%;height:44px;margin:0;accent-color:var(--yp-blue);touch-action:pan-y}\n.ypr-crop-panel .ypr-btn{flex:1 1 0;min-height:44px;margin:0;padding:10px 12px;border:0;border-radius:12px;box-shadow:none;font:700 13px/1.2 Inter,system-ui,sans-serif}\n.ypr-crop-panel .ypr-primary{background:var(--yp-orange);color:var(--yp-on-button)}\n.ypr-crop-panel .ypr-soft{background:var(--yp-blue-soft);color:var(--yp-blue)}\n.ypr-crop-panel #ypr-crop-reset{flex:0 0 auto}\n.ypr-crop-panel .ypr-actions{margin:0}\n.ypr-crop-panel .ypr-error{color:var(--yp-warning);margin:0 0 12px}\n";
 s.textContent+="\n#yp-feed #career-yp-resume-options .ypr-head{margin-bottom:6px}\n#yp-feed #career-yp-resume-options>.ypr-text{margin:0;font-size:12px;color:var(--yp-muted)}\n#yp-feed #career-ypr-referees{min-height:64px;height:64px}\n#yp-feed .ypr-card #career-ypr-photo-remove,#yp-feed .ypr-card #career-ypr-photo-crop{background:var(--yp-white);color:var(--yp-text);border:1px solid var(--yp-border)}\n";
 s.textContent+="\n#yp-feed #career-yp-resume-details.ypr-card{padding:16px 16px 12px;border:0;border-radius:24px;background:#fff;box-shadow:var(--shadow);color:#14213d}\n#yp-feed #career-yp-resume-details .ypr-career-contact-summary{margin:0}\n#yp-feed #career-yp-resume-details .ypr-career-contact-photo{display:flex;align-items:center;justify-content:center;flex:0 0 76px;width:76px;aspect-ratio:190/224;border-radius:12px 12px 28px 12px;overflow:hidden;background:var(--yp-navy-soft);color:var(--yp-white);font:800 26px/1 Inter,system-ui,sans-serif}\n#yp-feed #career-yp-resume-details .ypr-career-contact-photo img{display:block;width:100%;height:100%;object-fit:cover}\n#yp-feed #career-yp-resume-details .ypr-career-contact-name{display:block;margin:0 0 2px;overflow-wrap:anywhere}\n#yp-feed #career-yp-resume-details .ypr-career-contact-summary .yp-feed-sub{color:var(--yp-text);overflow-wrap:anywhere}\n#yp-feed #career-yp-resume-details>.yp-feed-fold{margin-top:0;padding-top:14px;border-top:1px solid #e3e8f0}\n#yp-feed #career-yp-resume-details:not(.yp-open)>.yp-feed-sum>.yp-feed-top{margin-bottom:4px}\n#yp-feed #career-yp-resume-details .ypr-photo-upload{margin:0;padding:0;border:0;background:transparent}\n#yp-feed #career-yp-resume-details .ypr-photo-label{margin:0 0 8px;font:600 13px/1.3 Inter,system-ui,sans-serif}\n#yp-feed #career-yp-resume-details .ypr-photo-controls{display:flex;flex-direction:row;flex-wrap:wrap;gap:8px}\n#yp-feed #career-yp-resume-details .ypr-photo-controls .ypr-btn{flex:1 1 auto;padding:8px 10px;font-size:13px;min-height:42px}\n";
 s.textContent+="\n#yp-feed .ypr-card .ypr-stats-row{display:flex;align-items:center;gap:12px;margin-top:16px;padding-top:13px;border-top:1px solid var(--yp-navy-soft)}\n#yp-feed .ypr-card .ypr-stats-row .ypr-stats{display:flex;flex:1 1 auto;min-width:0;align-items:center;justify-content:space-between;gap:8px;margin:0;padding:0;border:0}\n#yp-feed .ypr-card .ypr-stats-row .ypr-stat{flex:1 0 auto;min-width:max-content;text-align:center}\n#yp-feed .ypr-card .ypr-stats-row .ypr-stat span{white-space:nowrap}\n#yp-feed .ypr-card .ypr-profile-qr{appearance:none;-webkit-appearance:none;display:flex;flex:0 0 80px;flex-direction:column;align-items:center;justify-content:center;gap:5px;box-sizing:border-box;width:80px;height:80px;min-height:0;margin:0;padding:0;border:0;border-radius:12px;overflow:hidden;background:var(--yp-white);color:var(--yp-blue);cursor:pointer;touch-action:manipulation;text-align:center}\n#yp-feed .ypr-card .ypr-profile-qr .ypr-qr{display:block;width:100%;height:100%;max-width:100%;border-radius:0}\n#yp-feed .ypr-card .ypr-profile-qr .ypr-profile-qr-icon{display:block;width:38px;height:38px;color:var(--yp-blue)}\n#yp-feed .ypr-card .ypr-profile-qr .ypr-profile-qr-label{display:block;margin:0;font:600 12px/1.2 Inter,system-ui,sans-serif;color:#3d4a63;white-space:nowrap}\n#yp-feed .ypr-card button.ypr-profile-qr:focus-visible{outline:3px solid var(--yp-white);outline-offset:2px}\n#yp-feed #yp-resume-share:focus{outline:none}\n@media(max-width:390px){\n#yp-feed .ypr-card .ypr-stats-row{gap:8px}\n#yp-feed .ypr-card .ypr-stats-row .ypr-stats{gap:5px}\n#yp-feed .ypr-card .ypr-stats-row .ypr-stat span{font-size:10px}\n#yp-feed .ypr-card .ypr-profile-qr{flex-basis:72px;width:72px;height:72px}\n}\n@media(max-width:330px){\n#yp-feed .ypr-card .ypr-stats-row{gap:6px}\n#yp-feed .ypr-card .ypr-stats-row .ypr-stats{gap:4px}\n#yp-feed .ypr-card .ypr-stats-row .ypr-stat span{font-size:9px}\n#yp-feed .ypr-card .ypr-profile-qr{flex-basis:64px;width:64px;height:64px}\n}\n";
 s.textContent+="\n#yp-feed .ypr-card.ypr-profile-card .ypr-profile-top{grid-template-columns:calc((100% - 16px) * 0.4511173184) minmax(0,1fr);align-items:center}\n#yp-feed .ypr-card.ypr-profile-card .ypr-profile-top>.ypr-avatar-slot{width:100%;height:190.4px;align-self:start}\n#yp-feed .ypr-card.ypr-profile-card .ypr-profile-top>.ypr-who{min-width:0;align-self:center;overflow-wrap:break-word}\n#yp-feed .ypr-card.ypr-profile-card .ypr-profile-top .ypr-avatar-slot>.ypr-avatar{width:100%;height:100%;font-size:44px}\n#yp-feed .ypr-card.ypr-profile-card .ypr-contact.ypr-contact-qr{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:8px 12px}\n#yp-feed .ypr-card.ypr-profile-card .ypr-contact-main{grid-column:1;grid-row:1;display:flex;flex-direction:column;justify-content:center;gap:8px;min-width:0}\n#yp-feed .ypr-card.ypr-profile-card .ypr-contact-qr>.ypr-profile-qr{grid-column:2;grid-row:1;justify-self:end;align-self:center}\n#yp-feed .ypr-card.ypr-profile-card .ypr-contact-footer{grid-column:1/-1;grid-row:2;display:flex;align-items:center;justify-content:space-between;gap:8px 12px;min-width:0}\n#yp-feed .ypr-card.ypr-profile-card .ypr-contact-qr .ypr-contact-item{grid-column:auto;align-items:flex-start;min-width:0;max-width:100%}\n#yp-feed .ypr-card.ypr-profile-card .ypr-contact-qr .ypr-contact-item>svg{margin-top:1px}\n#yp-feed .ypr-card.ypr-profile-card .ypr-contact-qr .ypr-contact-item>span{display:block;min-width:0;max-width:100%;white-space:normal;overflow-wrap:anywhere;word-break:normal}\n#yp-feed .ypr-card.ypr-profile-card .ypr-contact-footer>.ypr-contact-edit{flex:0 0 auto;margin-left:auto;white-space:nowrap}\n#yp-feed .ypr-card.ypr-profile-card .ypr-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;width:100%;text-align:center}\n#yp-feed .ypr-card.ypr-profile-card .ypr-stats>.ypr-stat{min-width:0;text-align:center}\n#yp-feed .ypr-card.ypr-profile-card .ypr-stats>.ypr-stat>span{white-space:nowrap}\n@media(max-width:370px){\n#yp-feed .ypr-card.ypr-profile-card .ypr-profile-top{grid-template-columns:calc((100% - 10px) * 0.4511173184) minmax(0,1fr)}\n#yp-feed .ypr-card.ypr-profile-card .ypr-profile-top>.ypr-avatar-slot{height:153px}\n#yp-feed .ypr-card.ypr-profile-card .ypr-contact.ypr-contact-qr{column-gap:8px}\n#yp-feed .ypr-card.ypr-profile-card .ypr-contact-qr .ypr-contact-item{gap:5px}\n#yp-feed .ypr-card.ypr-profile-card .ypr-stats{gap:2px}\n}\n";
 s.textContent+="\n#yp-feed[data-section='resume'] .ypr-card{margin-bottom:12px;border-radius:18px}\n#yp-feed[data-section='resume'] .ypr-card > .ypr-head{margin:0 0 14px;min-height:24px;align-items:center}\n#yp-feed[data-section='resume'] .ypr-card > .ypr-head .ypr-heading{color:#1e40af}\n#yp-feed[data-section='resume'] .ypr-card.ypr-profile-card .ypr-contact-footer{justify-content:flex-start;min-height:0}\n#yp-feed[data-section='resume'] .ypr-card.ypr-profile-card .ypr-contact.ypr-contact-qr{margin-top:14px;padding-top:14px;gap:10px 12px}\n#yp-feed[data-section='resume'] .ypr-card.ypr-profile-card .ypr-stats{margin-top:14px;padding-top:14px}\n#yp-feed[data-section='resume'] .ypr-card .ypr-section-link{width:100%;min-width:0;display:flex;align-items:center;justify-content:center;text-align:center;font-size:13px;padding:8px 2px}\n#yp-feed[data-section='resume'] #yp-resume-work .ypr-job{padding:0 0 18px}\n#yp-feed[data-section='resume'] #yp-resume-work .ypr-job + .ypr-job{padding-top:0;border-top:0}\n#yp-feed[data-section='resume'] #yp-resume-work .ypr-job + .ypr-job::before{top:3px}\n#yp-feed[data-section='resume'] #yp-resume-work .ypr-label{color:#1e40af}#yp-feed[data-section='resume'] .ypr-subtitle{color:#1e40af}#yp-feed[data-section='resume'] .ypr-card .ypr-shared [data-ypr-revoke]{color:#1e40af}\n#yp-feed[data-section='resume'] #yp-resume-work .ypr-bullets li+li{margin-top:4px}\n#yp-feed[data-section='resume'] #yp-resume-work .ypr-projects{margin-top:16px;padding:14px 0 0;border-top:1px solid var(--yp-border)}\n#yp-feed[data-section='resume'] #yp-resume-work .ypr-subhead{margin:0 0 10px;min-height:28px}\n#yp-feed[data-section='resume'] #yp-resume-work .ypr-gallery{gap:10px}\n#yp-feed[data-section='resume'] #yp-resume-work .ypr-project{border-radius:14px}\n#yp-feed[data-section='resume'] #yp-resume-work .ypr-project-body{padding:12px;gap:3px}\n#yp-feed[data-section='resume'] #yp-resume-work .ypr-project h5{margin:0 0 4px}\n#yp-feed[data-section='resume'] #yp-resume-work .ypr-project-actions{justify-content:flex-end}\n#yp-feed[data-section='resume'] #yp-resume-work .ypr-project:only-child{grid-column:1/-1;flex-direction:row}\n#yp-feed[data-section='resume'] #yp-resume-work .ypr-project:only-child > .ypr-project-pic,#yp-feed[data-section='resume'] #yp-resume-work .ypr-project:only-child > .ypr-no-pic{flex:0 0 36%;width:36%;height:auto;min-height:112px}\n#yp-feed[data-section='resume'] #yp-resume-work .ypr-no-pic{padding:8px;text-align:center}\n#yp-feed[data-section='resume'] #yp-resume-work .ypr-project-note{margin:10px 0 0}\n#yp-feed[data-section='resume'] #yp-resume-skills .ypr-chips{gap:10px}\n#yp-feed[data-section='resume'] #yp-resume-skills .ypr-chip:last-child:nth-child(odd){grid-column:1/-1}\n#yp-feed[data-section='resume'] #yp-resume-credentials .ypr-credential{padding:12px;border:1px solid var(--yp-border);border-radius:14px;align-items:center}\n#yp-feed[data-section='resume'] #yp-resume-credentials .ypr-credential + .ypr-credential{margin-top:10px}\n#yp-feed[data-section='resume'] #yp-resume-education .ypr-credential{padding:12px;border:1px solid var(--yp-border);border-radius:14px;align-items:center}\n#yp-feed[data-section='resume'] #yp-resume-education .ypr-credential + .ypr-credential{margin-top:10px}";
s.textContent+="\n#yp-feed[data-section='resume'] .ypx-list{display:flex;flex-direction:column;gap:10px}\n#yp-feed[data-section='resume'] .ypx-service{padding:12px;border:1px solid var(--yp-border);border-radius:14px;align-items:center}\n#yp-feed[data-section='resume'] .ypx-service .ypr-title{font-size:14px}\n#yp-feed[data-section='resume'] .ypx-service .ypr-meta{margin:2px 0 0}\n#yp-feed .ypx-facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}\n#yp-feed .ypx-fact{padding:12px 10px;border:1px solid var(--yp-border);border-radius:14px;background:#fff;text-align:center}\n#yp-feed .ypx-fact b{display:block;font:700 22px/1.2 Inter,system-ui,sans-serif;color:#0b2545;margin-bottom:3px}\n#yp-feed .ypx-fact span{display:block;font:500 12.5px/1.3 Inter,system-ui,sans-serif;color:#3d4a63}\n#yp-feed .ypx-quote{margin:0;padding:12px;border:1px solid var(--yp-border);border-radius:14px;background:#fff}\n#yp-feed .ypx-quote-mark{color:#ff8a33;margin-bottom:4px}\n#yp-feed .ypx-quote-mark svg{width:20px;height:20px;display:block}\n#yp-feed .ypx-quote blockquote{margin:0 0 8px;font:400 14px/1.5 Inter,system-ui,sans-serif;color:#3d4a63}\n#yp-feed .ypx-quote figcaption{display:flex;flex-wrap:wrap;align-items:center;gap:2px 8px}\n#yp-feed .ypx-quote figcaption b{font:700 14px/1.35 Inter,system-ui,sans-serif;color:#3d4a63}\n#yp-feed .ypx-quote figcaption span{font:400 13px/1.4 Inter,system-ui,sans-serif;color:#3d4a63}\n#yp-feed .ypx-ref{font:650 11px/1.3 Inter,system-ui,sans-serif;font-style:normal;color:#1e40af;background:#eaf0fc;border-radius:999px;padding:2px 8px}\n#yp-feed .ypx-langs .ypr-chip{display:flex;flex-direction:column;gap:2px;border-radius:14px;padding:8px 14px}\n#yp-feed .ypx-langs .ypr-chip span{font:400 12px/1.3 Inter,system-ui,sans-serif;color:#3d4a63}\n#yp-feed .ypx-career .yp-own-head-label{margin-top:22px;color:#b8410a}\n#yp-feed .ypx-career .yp-own-head-label:first-child{margin-top:4px}\n#yp-feed .ypx-career .yp-wx-add{margin-top:12px}\n#yp-feed .ypx-note{margin:0 0 10px;font:400 13px/1.4 Inter,system-ui,sans-serif;color:#3d4a63}\n#yp-feed .ypx-facts-edit{display:flex;flex-direction:column;gap:8px}\n#yp-feed .ypx-factrow{display:flex;align-items:center;gap:10px;min-height:48px;padding:8px 12px;border:1px solid rgba(20,33,61,.10);border-radius:14px;background:#fff;color:#3d4a63}\n#yp-feed .ypx-factrow input{width:20px;height:20px;accent-color:#1557c0;flex:none;margin:0}\n#yp-feed .ypx-factrow b{font:700 17px/1.2 Inter,system-ui,sans-serif;color:#0b2545;min-width:22px;text-align:center}\n#yp-feed .ypx-factrow span{flex:1;min-width:0;font:600 14px/1.3 Inter,system-ui,sans-serif;color:#3d4a63}\n#yp-feed .ypx-factrow em{font:650 11px/1.3 Inter,system-ui,sans-serif;font-style:normal;color:#1e40af;background:#eaf0fc;border-radius:999px;padding:3px 8px;flex:none}\n#yp-feed .ypx-custom{display:flex;align-items:flex-end;gap:8px;margin-top:12px}\n#yp-feed .ypx-custom-num{flex:0 0 84px}\n#yp-feed .ypx-custom-lab{flex:1;min-width:0}\n#yp-feed .ypx-langs-edit{display:flex;flex-direction:column;gap:8px}\n#yp-feed .ypx-lang{display:grid;grid-template-columns:minmax(0,1fr) minmax(112px,150px) 36px;align-items:center;gap:8px}\n#yp-feed .ypx-lang-name{display:flex;align-items:center;min-height:44px;padding:0 12px;border:1px solid rgba(20,33,61,.10);border-radius:12px;background:#f6f8fb;font:600 15px/1.3 Inter,system-ui,sans-serif;color:#14213d;min-width:0}\n#yp-feed .ypx-lang .yp-wx-x{width:36px}\n#yp-feed .ypx-level{width:100%;min-height:44px}\n#yp-feed .ypx-searchwrap{min-width:0}\n#yp-feed .ypx-searchwrap .yp-cr-search{min-height:44px;border-radius:12px;padding:0 12px}\n#yp-feed .ypx-sugg{max-height:220px;overflow:auto}\n#yp-feed .ypx-icons{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 10px}\n#yp-feed .ypx-icon{width:44px;height:44px;border:1px solid rgba(20,33,61,.14);border-radius:12px;background:#fff;color:#1e40af;display:flex;align-items:center;justify-content:center;padding:0}\n#yp-feed .ypx-icon svg{width:22px;height:22px}\n#yp-feed .ypx-icon-on{border-color:#1e40af;background:#eaf0fc}\n#yp-feed .ypx-career textarea.yp-wx-in{min-height:88px;resize:vertical}\n@media (max-width:360px){#yp-feed .ypx-lang{grid-template-columns:minmax(0,1fr) minmax(96px,120px) 32px;gap:6px}}\n";


s.textContent+="\n/* yp-ryan-style: viewer resume polish, original CSS */\n"
+"#yp-feed[data-section='resume'] .ypr-card > .ypr-head .ypr-heading{position:relative;padding-left:14px}\n"
+"#yp-feed[data-section='resume'] .ypr-card > .ypr-head .ypr-heading::before{content:'';position:absolute;left:0;top:.18em;width:6px;height:6px;border-radius:50%;background:var(--yp-orange);box-shadow:0 0 0 4px var(--yp-orange-soft)}\n"
+"#yp-feed[data-section='resume'] .ypr-skill-bar{display:block;height:6px;margin-top:8px;border-radius:999px;background:#e4eaf4;overflow:hidden}\n"
+"#yp-feed[data-section='resume'] .ypr-skill-bar i{display:block;height:100%;border-radius:999px;background:var(--yp-blue)}\n"
+"#yp-feed[data-section='resume'] .ypx-dots{display:flex;gap:5px;margin-top:7px}\n"
+"#yp-feed[data-section='resume'] .ypx-dot{width:8px;height:8px;border-radius:50%;background:#d6deeb}\n"
+"#yp-feed[data-section='resume'] .ypx-dot-on{background:var(--yp-blue)}\n"
+"#yp-feed[data-section='resume'] .ypx-service .ypr-icon{width:46px;height:46px;border-radius:50%;background:var(--yp-blue-soft);color:var(--yp-blue)}\n"
+"#yp-feed[data-section='resume'] .ypx-fact b{font-size:28px;letter-spacing:-.03em;color:var(--yp-navy)}\n"
+"#yp-feed[data-section='resume'] .ypx-quote{background:var(--yp-surface-soft)}\n"
+"#yp-feed[data-section='resume'] .ypx-quote-mark svg{width:26px;height:26px}\n"
+"#yp-feed[data-section='resume'] .ypr-edu-timeline .ypr-credential{margin:0}\n"
+"#yp-feed[data-section='resume'] .ypr-timeline .ypr-job::before{background:#fff;border:3px solid var(--yp-blue);width:12px;height:12px;left:-18px;box-sizing:border-box}\n"
+"#yp-feed[data-section='resume'] .ypr-timeline .ypr-current::before{border-color:#ff8a33;background:#fff}\n"
+"@media (max-width:340px){#yp-feed[data-section='resume'] .ypx-fact b{font-size:24px}}\n";
s.textContent+="\n#yp-feed[data-section='resume'] #yp-resume-projects .ypr-project-list{display:flex;flex-direction:column;gap:14px}\n#yp-feed[data-section='resume'] #yp-resume-projects .ypr-project{display:flex;flex-direction:column;min-width:0;border:1px solid var(--yp-border);border-radius:14px;overflow:hidden;background:var(--yp-white);box-shadow:0 2px 8px var(--yp-shadow)}\n#yp-feed[data-section='resume'] #yp-resume-projects .ypr-project:only-child{flex-direction:column}\n#yp-feed[data-section='resume'] #yp-resume-projects .ypr-project-pic,#yp-feed[data-section='resume'] #yp-resume-projects .ypr-project:only-child > .ypr-project-pic{display:block;flex:none;width:100%;height:auto;min-height:0;aspect-ratio:16/10;margin:0;object-fit:cover}\n#yp-feed[data-section='resume'] #yp-resume-projects .ypr-project-body{display:flex;flex-direction:column;gap:3px;padding:14px;min-width:0}\n#yp-feed[data-section='resume'] #yp-resume-projects .ypr-project-name{margin:0 0 5px;padding:0;font:700 17px/1.3 Inter,system-ui,sans-serif;color:var(--yp-navy)}\n#yp-feed[data-section='resume'] #yp-resume-projects .ypr-project p{margin:0;font:400 13.5px/1.45 Inter,system-ui,sans-serif;color:var(--yp-text);overflow-wrap:anywhere}\n#yp-feed[data-section='resume'] #yp-resume-projects .ypr-project .ypr-project-role{font-weight:600;color:var(--yp-blue)}\n#yp-feed[data-section='resume'] #yp-resume-projects .ypr-project-when{margin-top:8px}\n#yp-feed[data-section='resume'] #yp-resume-projects .ypr-project-when .ypr-date{margin:0;border:1px solid var(--yp-border)}\n";
s.textContent+="\n#yp-feed[data-section='resume'] .ypx-worktypes{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:14px;padding-top:12px;border-top:1px solid var(--yp-border)}\n#yp-feed[data-section='resume'] .ypx-worktypes-solo{margin-top:0;padding-top:0;border-top:0}\n#yp-feed[data-section='resume'] .ypx-worktypes-solo .ypx-worktypes-label{display:none}\n#yp-feed[data-section='resume'] .ypx-worktypes-label{font:600 12.5px/1.4 Inter,system-ui,sans-serif;color:var(--yp-text);margin-right:2px}\n#yp-feed[data-section='resume'] .ypx-worktype{display:inline-block;padding:4px 10px;border-radius:999px;background:var(--yp-blue-soft);color:var(--yp-blue);font:600 12px/1.3 Inter,system-ui,sans-serif}\n#yp-feed[data-section='resume'] .ypx-worktype-neutral{background:#f4f6fb;color:#3d4a63;border:1px solid #d6deeb;padding:3px 10px}\n#yp-feed[data-section='resume'] .ypx-status-row{margin-top:10px}\n#yp-feed .ypx-status-edit{grid-template-columns:1fr}\n#yp-feed .ypx-worktype-edit{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}\n#yp-feed .ypx-worktype-option{display:flex;align-items:center;gap:8px;min-width:0;min-height:48px;box-sizing:border-box;padding:8px 10px;border:1px solid rgba(20,33,61,.10);border-radius:14px;background:#fff;color:#3d4a63;font:600 14px/1.3 Inter,system-ui,sans-serif;cursor:pointer}\n#yp-feed .ypx-worktype-option input{width:20px;height:20px;accent-color:#1e40af;flex:none;margin:0}\n#yp-feed .ypx-worktype-option:has(input:checked){border-color:#1e40af;background:#eaf0fc}\n@media (max-width:340px){#yp-feed .ypx-worktype-edit{gap:6px}#yp-feed .ypx-worktype-option{padding:8px 6px;gap:6px;font-size:13px}}\n";
s.textContent+="\n#yp-feed .ypr-profile-card{position:relative}\n#yp-feed .ypr-profile-menu{position:absolute;top:6px;right:6px;z-index:3;display:flex;align-items:center;justify-content:center;width:44px;height:44px;margin:0;padding:0;border:0;border-radius:12px;background:transparent;color:#fff;cursor:pointer}\n#yp-feed .ypr-profile-menu-bars{display:flex;flex-direction:column;justify-content:center;gap:4px;width:18px}\n#yp-feed .ypr-profile-menu-bars i{display:block;height:2px;border-radius:2px;background:#fff}\n#yp-feed .ypr-profile-menu:focus-visible{outline:2px solid #fff;outline-offset:1px}\n#yp-feed .ypr-profile-menu-list{position:absolute;top:52px;right:8px;z-index:6;display:flex;flex-direction:column;min-width:210px;max-width:calc(100% - 16px);max-height:min(560px,calc(100dvh - 200px));overflow:auto;padding:6px;border:1px solid #d6deeb;border-radius:14px;background:#fff;box-shadow:0 8px 24px rgba(16,37,68,.18)}\n#yp-feed .ypr-profile-menu-item{display:block;width:100%;min-height:44px;margin:0;padding:10px 12px;border:0;border-radius:10px;background:transparent;color:#3d4a63;font:600 14px/1.3 Inter,system-ui,sans-serif;text-align:left;cursor:pointer}\n#yp-feed .ypr-profile-menu-item:hover,#yp-feed .ypr-profile-menu-item:focus-visible{background:#eaf0fc;color:#1e40af;outline:none}\n\n";
s.textContent+="\n#yp-feed .ypr-summary-text{white-space:pre-wrap}\n#yp-feed #yp-career-summary{margin-top:12px}\n";
 document.head.appendChild(s);
 var refined=document.createElement('style');refined.id='yp-resume-refined-css';
 refined.textContent="/* Resume viewer refinement: original Your Plot styles */\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick){margin-bottom:16px;padding:20px;border:1px solid rgba(30,64,175,.07);border-radius:22px;background:#fff;box-shadow:0 2px 4px rgba(11,37,69,.035),0 10px 28px rgba(11,37,69,.08);box-sizing:border-box;min-width:0;overflow-wrap:anywhere}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick)> .ypr-head{margin:0 0 18px;padding:0 0 14px;min-height:0;border-bottom:1px solid #e5eaf3}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick)> .ypr-head .ypr-heading{font-size:22px;font-weight:750;line-height:1.25;letter-spacing:-.025em;color:#1e40af;padding-left:17px}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick)> .ypr-head .ypr-heading::before{top:.38em;width:7px;height:7px;background:#ff8a33;box-shadow:0 0 0 3px rgba(255,138,51,.13)}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-title{margin:0 0 4px;font-size:17px;font-weight:700;line-height:1.35;letter-spacing:-.012em;color:#14213d}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-company{margin:3px 0 2px;font-size:14px;font-weight:600;line-height:1.5;color:#3d4a63}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-meta{font-size:12.5px;line-height:1.55;color:#3d4a63}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-text{margin-bottom:12px;font-size:14px;line-height:1.65;color:#3d4a63}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-label{margin:14px 0 6px;font-size:13px;font-weight:700;line-height:1.4;color:#1e40af}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-bullets{padding-left:18px;font-size:14px;line-height:1.6;color:#3d4a63}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-bullets li::marker{color:#8fa5cf}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-bullets li+li{margin-top:4px}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-timeline{position:relative;margin:0 0 0 7px;padding:0 0 0 24px;border-left:0;background:linear-gradient(#d5deef,#d5deef) left top/1px 100% no-repeat}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-timeline .ypr-job{position:relative;padding:0 0 22px;margin:0;border:0}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-timeline .ypr-job + .ypr-job{padding-top:22px;border-top:1px solid #e5eaf3}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-timeline .ypr-job:last-child{padding-bottom:0}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-timeline .ypr-job::before{content:\"\";position:absolute;left:-31px;top:5px;width:15px;height:15px;border:2px solid #1e40af;border-radius:50%;background:#fff;box-shadow:0 0 0 4px #fff;box-sizing:border-box;z-index:1}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-timeline .ypr-job + .ypr-job::before{top:27px}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-timeline .ypr-job::after{content:\"\";display:block;position:absolute;left:-25.5px;top:10.5px;width:4px;height:4px;border-radius:50%;background:#1e40af;z-index:2}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-timeline .ypr-job + .ypr-job::after{top:32.5px}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-timeline .ypr-job.ypr-current::before{border-color:#ff8a33;background:#fff}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-timeline .ypr-job.ypr-current::after{background:#ff8a33}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-date{display:inline-block;max-width:100%;margin:0 0 10px;padding:4px 10px;border:1px solid #dce5f6;border-radius:999px;background:#f0f4fc;color:#1e40af;font-size:11.5px;font-weight:650;line-height:1.4;box-sizing:border-box}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypx-list{gap:12px}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypx-service,#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-project,#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypx-quote{padding:14px;border:1px solid #e5eaf3;border-radius:14px;background:#fff;box-shadow:0 2px 8px rgba(11,37,69,.045);box-sizing:border-box;min-width:0;overflow-wrap:anywhere}\n#yp-feed[data-section='resume'] .ypr-card#yp-resume-credentials .ypr-credential{padding:14px;border:1px solid #e5eaf3;border-radius:14px;background:#fff;box-shadow:0 2px 8px rgba(11,37,69,.045);box-sizing:border-box;min-width:0;overflow-wrap:anywhere}\n#yp-feed[data-section='resume'] .ypr-card#yp-resume-credentials .ypr-credential + .ypr-credential{margin-top:12px}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypx-service .ypr-title{font-size:16px;font-weight:700;line-height:1.35}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypx-service .ypr-meta{margin:4px 0 0;font-size:14px;line-height:1.6}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypx-service{gap:12px}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypx-service .ypr-icon{width:42px;height:42px;border-radius:14px;background:#eef2fc;flex:none}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypx-facts{gap:12px}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypx-fact,#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-chip{padding:14px 12px;border:1px solid #e5eaf3;border-radius:14px;background:#f7f9fd;box-shadow:none;box-sizing:border-box;min-width:0}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypx-fact b{font-size:28px;font-weight:750;line-height:1.2;margin-bottom:5px;color:#1e40af}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypx-fact span{font-size:12.5px;line-height:1.5;color:#3d4a63}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-chips{gap:12px}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-chip b{font-size:14px;line-height:1.4;color:#14213d}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-chip span,#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypx-langs .ypr-chip span{font-size:12.5px;line-height:1.5;color:#3d4a63}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-skill-bar{height:5px;margin-top:10px;background:#e3e9f5}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-skill-bar i{background:#1e40af}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypx-quote blockquote{margin:0 0 12px;font-size:14px;line-height:1.7;color:#3d4a63}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypx-quote figcaption{padding-top:10px;margin-top:0;border-top:1px solid #e5eaf3;gap:2px 8px}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypx-quote figcaption b{color:#14213d;font-size:14px;line-height:1.4}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypx-quote figcaption span{line-height:1.5}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-project-body{padding:16px;gap:4px}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-project-name{font-size:17px;font-weight:700;line-height:1.35;color:#14213d;margin-bottom:6px}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-project p{line-height:1.6}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-project-when{margin-top:10px}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-project-when .ypr-date{margin:0}\n#yp-feed[data-section='resume'] .ypr-card#yp-resume-education .ypr-edu-timeline .ypr-job .ypr-credential{margin:0;padding:0;border:0;border-radius:0;background:transparent;box-shadow:none;align-items:flex-start}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypx-worktypes{margin-top:16px;padding-top:14px;border-top:1px solid #e5eaf3;gap:7px}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypx-worktypes-solo{margin-top:0;padding-top:0;border-top:0}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypx-worktypes-label{font-size:13px;font-weight:650;color:#3d4a63}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypx-worktype{padding:5px 11px;font-size:12px;line-height:1.4}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypx-worktype-neutral{background:#f4f6fb;color:#3d4a63;border:1px solid #d6deeb;padding:4px 10px}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypx-status-row{margin-top:12px;padding-top:12px}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) #yp-resume-work .ypr-projects{margin-top:20px;padding-top:18px;border-top:1px solid #e5eaf3}\n#yp-feed[data-section='resume'] #yp-resume-quick{margin-bottom:16px}\n@media (max-width:375px){#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick){padding:16px;border-radius:20px}#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) > .ypr-head .ypr-heading{font-size:20px}#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-timeline{padding-left:24px}}\n@media (max-width:340px){#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick){padding:14px;border-radius:18px}#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) > .ypr-head .ypr-heading{font-size:19px}#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-chips,#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypx-facts{gap:8px}#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypx-fact b{font-size:24px}#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypx-fact,#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-chip{padding:10px 8px}#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-project-body{padding:12px}}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card#yp-resume-share>.ypr-box>.ypr-text{margin-bottom:14px}\n#yp-feed#yp-feed[data-section='career'] .ypx-career .yp-own-head-label{color:#1e40af}\n#yp-feed#yp-feed[data-section='resume'] .ypr-card[id^='yp-resume-']:not(.ypr-profile-card):not(.ypr-quick) .ypr-project{padding:0}";
 document.head.appendChild(refined);
 var ryan=document.createElement('style');ryan.id='yp-resume-ryan-css';ryan.textContent="#yp-feed#yp-feed[data-section='resume'] .rr-page{\n  display:block;\n  width:calc(100% + 24px);\n  max-width:none;\n  margin:0 -12px 0;\n  background:#fff;\n  color:#3d4a63;\n  font-family:Inter,system-ui,sans-serif;\n}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-sec{margin:0;padding:0;background:#fff;border:0;box-shadow:none;border-radius:0}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-head{\n  position:relative;\n  padding:22px 22px 16px;\n  border-bottom:1px solid #e6ebf3;\n}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-title{\n  position:relative;\n  display:inline-block;\n  margin:0;\n  padding:0;\n  color:#1e40af;\n  font:700 26px/1.15 Inter,system-ui,sans-serif;\n  letter-spacing:-0.02em;\n}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-mark{\n  position:absolute;\n  left:-12px;\n  top:-9px;\n  width:36px;\n  height:36px;\n  border-radius:50%;\n  background:#f0f4fc;\n  z-index:0;\n  pointer-events:none;\n}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-title{position:relative;isolation:isolate}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-title-text{\n  position:relative;\n  z-index:1;\n  display:inline;\n  margin:0;\n  padding:0;\n  letter-spacing:inherit;\n  word-spacing:inherit;\n  font-kerning:normal;\n}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-body{padding:22px 24px 28px}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-text{margin:0;color:#3d4a63;font:400 16px/1.65 Inter,system-ui,sans-serif}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-pills{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:16px;padding-top:14px;border-top:1px solid #e6ebf3}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-pill-label{color:#3d4a63;font:700 14px/1.3 Inter,system-ui,sans-serif}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-pill{display:inline-flex;align-items:center;min-height:28px;padding:4px 12px;border-radius:999px;background:#eaf0fc;color:#1e40af;font:600 13px/1.2 Inter,system-ui,sans-serif}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-service{padding:28px 28px 30px;text-align:center;border-bottom:1px solid #e6ebf3}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-service:last-child{border-bottom:0}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-svc-icon{width:72px;height:72px;margin:0 auto 16px;border-radius:50%;background:#1e40af;color:#fff;display:flex;align-items:center;justify-content:center}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-svc-icon svg{width:34px;height:34px}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-service h3{margin:0 0 8px;color:#102544;font:700 18px/1.3 Inter,system-ui,sans-serif}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-service p{margin:0 auto;max-width:320px;color:#3d4a63;font:400 15px/1.55 Inter,system-ui,sans-serif}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-facts{display:grid;grid-template-columns:1fr 1fr}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-fact{padding:28px 12px 30px;text-align:center;border-bottom:1px solid #e6ebf3}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-fact:nth-child(odd){border-right:1px solid #e6ebf3}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-fact svg{width:36px;height:36px;color:#b8410a;margin:0 auto 10px;display:block}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-fact b{display:block;color:#102544;font:800 42px/1 Inter,system-ui,sans-serif;letter-spacing:-0.03em}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-fact span{display:block;margin-top:8px;color:#3d4a63;font:500 14px/1.35 Inter,system-ui,sans-serif}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-quote{margin:0;padding:28px 28px 32px;text-align:center}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-quote blockquote{position:relative;margin:0;padding:8px 18px 0;color:#3d4a63;font:italic 400 18px/1.6 Inter,system-ui,sans-serif}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-q{color:#b8410a;font:700 42px/0.6 Georgia,serif;font-style:normal}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-q-open{margin-right:6px}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-q-close{margin-left:6px}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-quote figcaption{margin-top:18px}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-quote figcaption b{display:block;color:#102544;font:700 16px/1.3 Inter,system-ui,sans-serif}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-quote figcaption span{display:block;margin-top:3px;color:#3d4a63;font:400 14px/1.3 Inter,system-ui,sans-serif}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-quote figcaption em{display:inline-block;margin-top:8px;color:#1e40af;font:600 12px/1 Inter,system-ui,sans-serif;font-style:normal}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-sub{display:flex;align-items:center;gap:10px;padding:22px 24px 8px}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-sub svg{width:26px;height:26px;color:#b8410a;flex:0 0 auto}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-sub h3{margin:0;color:#102544;font:800 16px/1.2 Inter,system-ui,sans-serif;letter-spacing:0.04em;text-transform:uppercase}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-time{list-style:none;margin:8px 0 0;padding:0 22px 8px 28px}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-time li{position:relative;margin:0;padding:8px 0 26px 28px;border-left:1px solid #d6deeb}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-time li:last-child{border-left-color:transparent;padding-bottom:22px}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-time li::before{content:\"\";position:absolute;left:-7px;top:14px;width:12px;height:12px;border-radius:50%;background:#fff;border:2px solid #c5d0e2;box-sizing:border-box}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-time li.rr-now::before{border-color:#b8410a;background:#fff;box-shadow:inset 0 0 0 3px #b8410a}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-chip{display:inline-block;margin:0 0 10px;padding:3px 10px;border:1px solid #c9d7f5;border-radius:6px;color:#1e40af;font:600 13px/1.3 Inter,system-ui,sans-serif;background:#fff}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-time h3{margin:0 0 4px;color:#102544;font:700 18px/1.3 Inter,system-ui,sans-serif}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-org{margin:0;color:#3d4a63;font:500 14px/1.4 Inter,system-ui,sans-serif}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-place{margin:2px 0 0;color:#3d4a63;font:400 14px/1.4 Inter,system-ui,sans-serif}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-time h4{margin:14px 0 6px;color:#1e40af;font:700 14px/1.3 Inter,system-ui,sans-serif}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-time ul{margin:0;padding:0 0 0 18px;color:#3d4a63;font:400 14px/1.5 Inter,system-ui,sans-serif}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-time li + li{border-top:0}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-skills{padding-top:8px;padding-bottom:12px}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-skill{padding:14px 0}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-skill-top{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin-bottom:8px}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-skill b{color:#3d4a63;font:500 16px/1.3 Inter,system-ui,sans-serif}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-skill span{color:#1e40af;font:600 13px/1.3 Inter,system-ui,sans-serif}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-bar{height:6px;border-radius:99px;background:#e6ebf3;overflow:hidden}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-bar i{display:block;height:100%;background:#1e40af;border-radius:99px}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-skill-plain{padding:10px 0}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-list{list-style:none;margin:0;padding:10px 24px 18px}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-list li{display:flex;gap:12px;align-items:flex-start;padding:12px 0;border-bottom:1px solid #eef2f7}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-list li:last-child{border-bottom:0}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-list svg{width:18px;height:18px;margin-top:3px;color:#1e40af;flex:0 0 auto}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-list b{display:block;color:#102544;font:700 16px/1.3 Inter,system-ui,sans-serif}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-list span{display:block;margin-top:2px;color:#3d4a63;font:400 14px/1.4 Inter,system-ui,sans-serif}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-langs{padding-top:18px}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-lang b{display:block;color:#3d4a63;font:500 16px/1.3 Inter,system-ui,sans-serif}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-lang span{display:block;margin-top:2px;color:#1e40af;font:600 13px/1.3 Inter,system-ui,sans-serif}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-dots{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-dots i{width:12px;height:12px;border-radius:50%;background:#e4e9f2;display:block}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-dots i.on{background:#1e40af}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-share .ypr-field{margin-top:16px}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-share label{display:block;margin-bottom:6px;color:#3d4a63;font:700 13px/1.3 Inter,system-ui,sans-serif}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-share .ypr-input{width:100%;min-height:46px;padding:10px 12px;border:1px solid #d6deeb;border-radius:12px;background:#f7f9fc;color:#3d4a63;font:400 15px Inter,system-ui,sans-serif;box-sizing:border-box}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-meta{margin:8px 0 0;color:#3d4a63;font:400 13px/1.45 Inter,system-ui,sans-serif}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-share .ypr-actions{margin-top:16px}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-share .ypr-btn{width:100%;min-height:46px;border:0;border-radius:12px;font:700 15px Inter,system-ui,sans-serif}\n#yp-feed#yp-feed .ypr-profile-card{position:relative}\n\n#yp-feed#yp-feed #yp-resume-quick.ypr-quick{margin-bottom:0 !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-time ul{list-style:disc;padding-left:18px}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-time ul li{position:static;margin:0;padding:0;border:0;list-style:disc}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-time ul li::before{content:none;display:none}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-time ul li + li{margin-top:4px}\n\n#yp-feed[data-section='resume'] .rr-page{margin-bottom:-16px;padding-bottom:16px}\n#yp-feed[data-section='resume'] .rr-sub h3{color:#1e40af}\n#yp-feed[data-section='resume'] .rr-page .rr-pill.ypx-worktype-neutral{background:#f4f6fb;color:#3d4a63;border:1px solid #d6deeb;padding:3px 10px}\n#yp-feed[data-section='resume'] .rr-projects img{display:block;width:100%;max-width:320px;height:auto;margin:0 0 10px;border-radius:12px}\n#yp-feed[data-section='resume'] .rr-facts .rr-fact:last-child:nth-child(odd){grid-column:1/-1;border-right:0}\n#yp-feed[data-section='resume'] .rr-share .ypr-subtitle,\n#yp-feed[data-section='resume'] .rr-page .ypr-subtitle{color:#1e40af}\n#yp-feed[data-section='resume'] .rr-share .ypr-shared{margin-top:12px}\n#yp-feed[data-section='resume'] .rr-quote + .rr-quote{border-top:1px solid #e6ebf3}\n#yp-feed[data-section='resume'] .rr-lang + .rr-lang{margin-top:18px}\n\n#yp-feed#yp-feed[data-section='resume'] .rr-page > .rr-sec.ypr-card{\n  margin:0;padding:0;border:0;border-radius:0;box-shadow:none;background:#fff;max-width:none;width:100%;\n}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-head{margin:0}\n\n#yp-feed#yp-feed[data-section='resume'] .rr-page > .rr-sec.ypr-card[id^='yp-resume-']{\n  margin:0 !important;padding:0 !important;border:0 !important;border-radius:0 !important;box-shadow:none !important;background:#fff !important;max-width:none !important;width:100% !important;\n}\n#yp-feed#yp-feed[data-section='resume'] .rr-page > .rr-sec.ypr-card[id^='yp-resume-'] > .rr-head{\n  margin:0 !important;padding:22px 22px 16px !important;border-bottom:1px solid #e6ebf3 !important;\n}\n\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-title.ypr-heading{padding:0 !important;margin:0 !important;display:inline-block !important;background:none !important;border:0 !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-service.ypr-credential{\n  display:block !important;padding:28px 28px 30px !important;text-align:center !important;border:0 !important;border-bottom:1px solid #e6ebf3 !important;border-radius:0 !important;background:#fff !important;box-shadow:none !important;gap:0 !important;\n}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-service:last-child{border-bottom:0 !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-svc-icon.ypr-icon{\n  width:72px !important;height:72px !important;margin:0 auto 16px !important;border-radius:50% !important;background:#1e40af !important;color:#fff !important;display:flex !important;align-items:center !important;justify-content:center !important;\n}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-svc-icon svg{width:34px !important;height:34px !important;stroke-width:1.8}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-fact.ypx-fact{\n  padding:28px 12px 30px !important;text-align:center !important;border:0 !important;border-bottom:1px solid #e6ebf3 !important;border-radius:0 !important;background:#fff !important;box-shadow:none !important;\n}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-fact:nth-child(odd){border-right:1px solid #e6ebf3 !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-quote.ypx-quote{\n  margin:0 !important;padding:28px 28px 32px !important;text-align:center !important;border:0 !important;border-radius:0 !important;background:#fff !important;box-shadow:none !important;\n}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .ypr-chips{display:block !important;grid-template-columns:none !important;gap:0 !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-skill.ypr-chip{\n  display:block !important;padding:14px 0 !important;border:0 !important;border-radius:0 !important;background:transparent !important;box-shadow:none !important;width:auto !important;\n}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-skill-plain{padding:10px 0 !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-sub h3{color:#1e40af !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-lang.ypr-chip{\n  display:block !important;padding:0 !important;border:0 !important;border-radius:0 !important;background:transparent !important;box-shadow:none !important;\n}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .ypx-list{display:block !important;gap:0 !important;padding:0 !important;border:0 !important;background:transparent !important}\n\n/* font-lock */\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-page{color:#3d4a63 !important;font-family:Inter,system-ui,sans-serif !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-title{color:#1e40af !important;font:700 26px/1.15 Inter,system-ui,sans-serif !important;letter-spacing:-0.02em !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-title-text{letter-spacing:inherit !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-text{color:#3d4a63 !important;font:400 16px/1.65 Inter,system-ui,sans-serif !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-pill-label{color:#3d4a63 !important;font:700 14px/1.3 Inter,system-ui,sans-serif !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-pill{color:#1e40af !important;font:600 13px/1.2 Inter,system-ui,sans-serif !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-svc-icon{color:#fff !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-service h3{color:#102544 !important;font:700 18px/1.3 Inter,system-ui,sans-serif !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-service p{color:#3d4a63 !important;font:400 15px/1.55 Inter,system-ui,sans-serif !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-fact svg{color:#b8410a !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-fact b{color:#102544 !important;font:800 42px/1 Inter,system-ui,sans-serif !important;letter-spacing:-0.03em !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-fact span{color:#3d4a63 !important;font:500 14px/1.35 Inter,system-ui,sans-serif !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-quote blockquote{color:#3d4a63 !important;font:italic 400 18px/1.6 Inter,system-ui,sans-serif !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-q{color:#b8410a !important;font:700 42px/0.6 Georgia,serif !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-quote figcaption b{color:#102544 !important;font:700 16px/1.3 Inter,system-ui,sans-serif !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-quote figcaption span{color:#3d4a63 !important;font:400 14px/1.3 Inter,system-ui,sans-serif !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-quote figcaption em{color:#1e40af !important;font:600 12px/1 Inter,system-ui,sans-serif !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-sub svg{color:#b8410a !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-sub h3{color:#102544 !important;font:800 16px/1.2 Inter,system-ui,sans-serif !important;letter-spacing:0.04em !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-chip{color:#1e40af !important;font:600 13px/1.3 Inter,system-ui,sans-serif !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-time h3{color:#102544 !important;font:700 18px/1.3 Inter,system-ui,sans-serif !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-org{color:#3d4a63 !important;font:500 14px/1.4 Inter,system-ui,sans-serif !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-place{color:#3d4a63 !important;font:400 14px/1.4 Inter,system-ui,sans-serif !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-time h4{color:#1e40af !important;font:700 14px/1.3 Inter,system-ui,sans-serif !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-time ul{color:#3d4a63 !important;font:400 14px/1.5 Inter,system-ui,sans-serif !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-skill b{color:#3d4a63 !important;font:500 16px/1.3 Inter,system-ui,sans-serif !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-skill span{color:#1e40af !important;font:600 13px/1.3 Inter,system-ui,sans-serif !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-list svg{color:#1e40af !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-list b{color:#102544 !important;font:700 16px/1.3 Inter,system-ui,sans-serif !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-list span{color:#3d4a63 !important;font:400 14px/1.4 Inter,system-ui,sans-serif !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-lang b{color:#3d4a63 !important;font:500 16px/1.3 Inter,system-ui,sans-serif !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-lang span{color:#1e40af !important;font:600 13px/1.3 Inter,system-ui,sans-serif !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-share label{color:#3d4a63 !important;font:700 13px/1.3 Inter,system-ui,sans-serif !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-share .ypr-input{color:#3d4a63 !important;font:400 15px Inter,system-ui,sans-serif !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-meta{color:#3d4a63 !important;font:400 13px/1.45 Inter,system-ui,sans-serif !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-share .ypr-btn{font:700 15px Inter,system-ui,sans-serif !important}\n\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-sub h3{color:#1e40af !important}\n\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-quote figcaption{display:block !important;margin:18px 0 0 !important;padding:0 !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-quote figcaption b{display:block !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-quote figcaption span{display:block !important;margin-top:3px !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-quote figcaption em{display:inline-block !important;margin-top:8px !important;padding:0 !important;background:transparent !important;border-radius:0 !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-bar.ypr-skill-bar{height:6px !important;margin:0 !important;border-radius:99px !important;background:#e6ebf3 !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-skill.rr-skill-plain{padding:10px 0 !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-skill-top{margin-bottom:8px !important}\n\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-skill b{margin:0 !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-text{margin:0 !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-pill{padding:4px 12px !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-chip{padding:3px 10px !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-lang b{margin:0 !important}\n\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-pills.ypx-status-row{margin-top:16px !important;padding-top:14px !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-service h3{margin:0 0 8px !important}\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-projects h3{margin:0 0 4px !important}\n\n#yp-feed#yp-feed[data-section='resume'] .rr-page .rr-pill.ypx-worktype-neutral{background:#f4f6fb !important;color:#3d4a63 !important;border:1px solid #d6deeb !important;padding:3px 10px !important}\n";document.head.appendChild(ryan);
 var anchor=document.createElement('style');anchor.id='yp-resume-anchor-css';anchor.textContent="#yp-feed[data-section='resume']{overflow-anchor:none}";document.head.appendChild(anchor);
}
window.addEventListener('resize',function(){requestAnimationFrame(fitProfileStats);});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fitProfileStats);

/* ---------- Resume Extras: My Services, Fun Facts, Testimonials, Languages ---------- */
var EXTRA_ICONS=[
 {id:'demo',label:'Presentation'},
 {id:'advice',label:'Advice'},
 {id:'train',label:'Training'},
 {id:'project',label:'Project'},
 {id:'education',label:'Education'},
 {id:'ticket',label:'Ticket'},
 {id:'cert',label:'Certificate'},
 {id:'send',label:'Send'}
];
var EXTRA_LEVELS=['Native','Fluent','Conversational','Basic'];
var AUTO_FACTS=[
 {key:'experience',label:'Years Of Experience'},
 {key:'jobs',label:'Jobs Held'},
 {key:'skills',label:'Skills'},
 {key:'credentials',label:'Tickets And Certificates'},
 {key:'projects',label:'Projects'}
];
var extrasUI={serviceForm:null,serviceOpen:'',serviceConfirm:'',testiForm:null,testiOpen:'',testiConfirm:'',langNew:null,langQuery:'',langList:null,langLoading:null,langError:'',customDraft:null};
var EXTRA_ICON_PATHS={
 demo:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/><path d="m10 8 4 2-4 2Z"/>',
 advice:'<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z"/><path d="M9 11h6M9 14h4"/>',
 train:'<circle cx="9" cy="8" r="3"/><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14.2c2.4 0.2 4 1.9 4.5 4.8"/>',
 quote:'<path d="M7 7h4v5c0 3-1.5 4.5-4 5M15 7h4v5c0 3-1.5 4.5-4 5"/>'
};
function extraIcon(name){
 if(EXTRA_ICON_PATHS[name]){
  var s=document.createElementNS('http://www.w3.org/2000/svg','svg');
  s.setAttribute('viewBox','0 0 24 24');s.setAttribute('fill','none');s.setAttribute('stroke','currentColor');
  s.setAttribute('stroke-width','2');s.setAttribute('stroke-linecap','round');s.setAttribute('stroke-linejoin','round');
  s.setAttribute('aria-hidden','true');s.innerHTML=EXTRA_ICON_PATHS[name];return s;
 }
 return icon(ICONS[name]?name:'project');
}
function extraId(){return 'x'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);}
var WORK_TYPES=[['full_time','Full-time'],['part_time','Part-time'],['casual','Casual'],['contract','Contract']];
function selectedWorkTypes(){
 var e=saved().extras,list=e&&typeof e==='object'&&!Array.isArray(e)?arr(e.workTypes):[];
 return WORK_TYPES.filter(function(t){return list.indexOf(t[0])>=0;});
}
var CURRENT_STATUS=[['actively_looking','Actively Looking'],['open_to_offers','Open To Offers'],['not_looking','Not Looking']];
function currentStatusValue(){
 var c=typeof G!=='undefined'&&G&&G.career&&typeof G.career==='object'?G.career.currentStatus:'';
 return CURRENT_STATUS.some(function(x){return x[0]===c;})?c:'not_looking';
}
function currentStatusLabel(){
 var v=currentStatusValue();
 return CURRENT_STATUS.filter(function(x){return x[0]===v;})[0][1];
}
function currentStatusRow(){
 var row=el('div','ypx-worktypes ypx-status-row');
 row.appendChild(el('span','ypx-worktypes-label','Current Status:'));
 var pill=el('span','ypx-worktype'+(currentStatusValue()==='not_looking'?' ypx-worktype-neutral':''),currentStatusLabel());
 pill.setAttribute('data-current-status',currentStatusValue());
 row.appendChild(pill);
 return row;
}
function workTypePills(){
 var types=selectedWorkTypes();
 if(!types.length)return null;
 var row=el('div','ypx-worktypes');
 row.appendChild(el('span','ypx-worktypes-label','Searching For:'));
 types.forEach(function(t){
  var pill=el('span','ypx-worktype',t[1]);pill.setAttribute('data-work-type',t[0]);row.appendChild(pill);
 });
 return row;
}
function extrasData(){
 var r=saved(),e=r.extras&&typeof r.extras==='object'&&!Array.isArray(r.extras)?r.extras:{};
 function list(v){return Array.isArray(v)?v.filter(function(x){return x&&typeof x==='object';}):[];}
 var facts=e.facts&&typeof e.facts==='object'&&!Array.isArray(e.facts)?e.facts:{};
 return {
  services:list(e.services),
  facts:{auto:Array.isArray(facts.auto)?facts.auto.filter(function(k){return AUTO_FACTS.some(function(f){return f.key===k;});}):[],custom:list(facts.custom)},
  testimonials:list(e.testimonials),
  languages:list(e.languages)
 };
}
function saveExtras(change){
 return persist(function(n){
  var e=n.extras&&typeof n.extras==='object'&&!Array.isArray(n.extras)?n.extras:{};
  e.services=Array.isArray(e.services)?e.services:[];
  e.testimonials=Array.isArray(e.testimonials)?e.testimonials:[];
  e.languages=Array.isArray(e.languages)?e.languages:[];
  if(!e.facts||typeof e.facts!=='object'||Array.isArray(e.facts))e.facts={auto:[],custom:[]};
  e.facts.auto=Array.isArray(e.facts.auto)?e.facts.auto:[];
  e.facts.custom=Array.isArray(e.facts.custom)?e.facts.custom:[];
  n.extras=e;
  change(e);
 });
}
function projectCount(d){
 var n=0;arr(d.jobs).forEach(function(j){n+=arr(j.projects).length;});return n;
}
function autoFactValue(key,d){
 if(key==='experience')return experience(d).years;
 if(key==='jobs')return d.jobs.length;
 if(key==='skills')return d.skills.length;
 if(key==='credentials')return d.tickets.length+d.certs.length;
 if(key==='projects')return projectCount(d);
 return 0;
}
function shownFacts(d){
 var x=extrasData(),out=[];
 AUTO_FACTS.forEach(function(f){
  if(x.facts.auto.indexOf(f.key)>=0)out.push({value:String(autoFactValue(f.key,d)),label:f.label});
 });
 x.facts.custom.forEach(function(f){
  if(clean(f.number)||clean(f.label))out.push({value:clean(f.number),label:clean(f.label)});
 });
 return out.slice(0,4);
}
function factSlotsUsed(){
 var x=extrasData();
 return x.facts.auto.length+x.facts.custom.filter(function(f){return clean(f.number)||clean(f.label);}).length;
}
function shownExtraCount(d){
 var x=extrasData(),n=0;
 if(x.services.length)n++;
 if(shownFacts(d).length)n++;
 if(x.testimonials.length)n++;
 if(x.languages.length)n++;
 if(selectedWorkTypes().length)n++;
 return n;
}
function extrasFeedCards(d){
 var x=extrasData(),about=[],langs=null;
 if(!clean(summary(d))){
  var workTypes=workTypePills();
  if(workTypes){
   var wc=card('work-types','Searching For'),wb=box(wc);
   workTypes.classList.add('ypx-worktypes-solo');wb.appendChild(workTypes);
   wb.appendChild(currentStatusRow());
   about.push(finish(wc,'work-types'));
  }else{
   var sc=card('current-status','Current Status'),sb=box(sc);
   sb.appendChild(currentStatusRow());
   about.push(finish(sc,'current-status'));
  }
 }
 if(x.services.length){
  var c=card('services','My Services'),b=box(c);b.classList.add('ypx-list');
  x.services.forEach(function(s){
   var row=el('div','ypr-credential ypx-service'),i=el('div','ypr-icon'),body=el('div','ypr-credential-body');
   i.appendChild(extraIcon(s.icon));
   body.appendChild(el('h3','ypr-title',clean(s.title)));
   if(clean(s.line))body.appendChild(el('div','ypr-meta',clean(s.line)));
   row.append(i,body);b.appendChild(row);
  });
  about.push(finish(c,'services'));
 }
 var facts=shownFacts(d);
 if(facts.length){
  var fc=card('facts','Fun Facts'),fb=box(fc),grid=el('div','ypx-facts');
  facts.forEach(function(f){
   var item=el('div','ypx-fact');item.append(el('b','',f.value),el('span','',f.label));grid.appendChild(item);
  });
  fb.appendChild(grid);about.push(finish(fc,'facts'));
 }
 if(x.testimonials.length){
  var tc=card('testimonials','Testimonials'),tb=box(tc);tb.classList.add('ypx-list');
  x.testimonials.forEach(function(t){
   var fig=el('figure','ypx-quote'),mark=el('div','ypx-quote-mark');
   mark.appendChild(extraIcon('quote'));fig.appendChild(mark);
   fig.appendChild(el('blockquote','',clean(t.quote)));
   var cap=el('figcaption');
   if(clean(t.name))cap.appendChild(el('b','',clean(t.name)));
   if(clean(t.role))cap.appendChild(el('span','',clean(t.role)));
   if(t.referee)cap.appendChild(el('em','ypx-ref','Referee'));
   fig.appendChild(cap);tb.appendChild(fig);
  });
  about.push(finish(tc,'testimonials'));
 }
 if(x.languages.length){
  var lc=card('languages','Languages'),lb=box(lc),chips=el('div','ypr-chips ypx-langs');
  x.languages.forEach(function(l){
   var chip=el('div','ypr-chip');chip.appendChild(el('b','',clean(l.name)));
   if(clean(l.level))chip.appendChild(el('span','',clean(l.level)));
   var lrank={Basic:1,Conversational:2,Fluent:3,Native:4}[clean(l.level)]||0;
   if(lrank){var dots=el('div','ypx-dots');dots.setAttribute('aria-hidden','true');for(var di=1;di<=4;di++){var dot=el('i',di<=lrank?'ypx-dot ypx-dot-on':'ypx-dot');dots.appendChild(dot);}chip.appendChild(dots);}
   chips.appendChild(chip);
  });
  lb.appendChild(chips);langs=finish(lc,'languages');
 }
 return {about:about,languages:langs};
}
function insertExtrasFeed(d,out){
 var extra=extrasFeedCards(d),i,at=-1;
 for(i=0;i<out.length;i++)if(out[i].id==='yp-resume-about')at=i;
 if(at<0)for(i=0;i<out.length;i++)if(out[i].id==='yp-resume-quick')at=i;
 if(at>=0)extra.about.forEach(function(c,n){out.splice(at+1+n,0,c);});
 if(extra.languages){
  at=-1;
  for(i=0;i<out.length;i++)if(out[i].id==='yp-resume-education')at=i;
  if(at<0)for(i=0;i<out.length;i++)if(out[i].id==='yp-resume-credentials'||out[i].id==='yp-resume-skills')at=i;
  if(at>=0)out.splice(at+1,0,extra.languages);else out.push(extra.languages);
 }
}

function wxBtn(cls,text,fn){var b=el('button',cls,text);b.type='button';if(fn)b.addEventListener('click',fn);return b;}
function refreshExtras(){
 var f=document.getElementById('yp-feed');
 if(f)f.dataset.key='';
 if(typeof ypRenderFeed==='function')ypRenderFeed();
 else redraw();
}
function careerItem(opts){
 var open=!!opts.open;
 var cardEl=el('div','yp-own-card yp-wx-card'+(open?' yp-wx-open':''));cardEl.setAttribute('role','listitem');
 var hd=wxBtn('yp-wx-hd',null,opts.onToggle);hd.setAttribute('aria-expanded',String(open));
 var head=el('div','yp-own-head');head.appendChild(el('span','yp-own-sub',opts.title));
 var go=el('span','yp-own-go','\u203A');go.setAttribute('aria-hidden','true');head.appendChild(go);
 hd.appendChild(head);
 if(opts.sub)hd.appendChild(el('p','yp-own-id',opts.sub));
 if(opts.meta)hd.appendChild(el('p','yp-own-meta',opts.meta));
 cardEl.appendChild(hd);
 var body=el('div','yp-wx-body');
 if(open){
  if(opts.confirm){
   var c=el('div','yp-wx-conf');c.setAttribute('role','alertdialog');
   c.appendChild(el('p','',opts.confirmText));
   var acts=el('div','yp-wx-acts');
   acts.append(wxBtn('yp-wx-b2','Keep',opts.onKeep),wxBtn('yp-wx-b3','Delete',opts.onDelete));
   c.appendChild(acts);body.appendChild(c);
  }else{
   var a2=el('div','yp-wx-acts');
   var ed=wxBtn('yp-wx-b2','Edit',opts.onEdit);ed.dataset.act='edit';
   var del=wxBtn('yp-wx-b3','Delete',opts.onAskDelete);del.dataset.act='delete';
   a2.append(ed,del);body.appendChild(a2);
  }
 }
 cardEl.appendChild(body);
 return cardEl;
}
function extrasField(id,label,value,onInput,area){
 var f=el('div','yp-wx-f'),l=el('label','yp-wx-lab',label);l.htmlFor=id;f.appendChild(l);
 var i=el(area?'textarea':'input','yp-wx-in');i.id=id;if(!area)i.type='text';
 i.value=value||'';i.autocomplete='off';
 i.addEventListener('input',function(){onInput(i.value);});
 f.appendChild(i);return f;
}
function iconPicker(selected,onPick){
 var wrap=el('div','ypx-icons');wrap.setAttribute('role','radiogroup');wrap.setAttribute('aria-label','Icon');
 EXTRA_ICONS.forEach(function(ic){
  var b=wxBtn('ypx-icon'+(selected===ic.id?' ypx-icon-on':''),null,function(){onPick(ic.id);});
  b.setAttribute('role','radio');b.setAttribute('aria-checked',String(selected===ic.id));b.setAttribute('aria-label',ic.label);
  b.appendChild(extraIcon(ic.id));wrap.appendChild(b);
 });
 return wrap;
}
function serviceFormView(){
 var d=extrasUI.serviceForm,wrap=el('form','yp-wx-form');wrap.noValidate=true;
 wrap.addEventListener('submit',function(e){e.preventDefault();});
 wrap.appendChild(el('h3','yp-own-head-label',d.id?'Edit Service':'Add A Service'));
 var lab=el('div','yp-wx-lab','Icon');wrap.appendChild(lab);
 wrap.appendChild(iconPicker(d.icon,function(id){d.icon=id;refreshExtras();}));
 wrap.appendChild(extrasField('ypx-service-title','Title',d.title,function(v){d.title=v;}));
 wrap.appendChild(extrasField('ypx-service-line','One Line',d.line,function(v){d.line=v;}));
 var err=el('p','yp-wx-err',d.error||'');err.id='ypx-service-error';err.setAttribute('role','status');wrap.appendChild(err);
 var foot=el('div','yp-wx-foot');
 foot.append(wxBtn('yp-wx-cancel','Cancel',function(){extrasUI.serviceForm=null;refreshExtras();}),wxBtn('yp-wx-save','Save',function(){
  if(!clean(d.title)){d.error='Add A Title.';refreshExtras();return;}
  saveExtras(function(e){
   var item={id:d.id||extraId(),icon:d.icon||'demo',title:clean(d.title),line:clean(d.line)};
   if(d.id)e.services=e.services.map(function(s){return s.id===d.id?item:s;});
   else e.services.push(item);
  });
  extrasUI.serviceForm=null;extrasUI.serviceOpen='';refreshExtras();
 }));
 wrap.appendChild(foot);return wrap;
}
function testiFormView(){
 var d=extrasUI.testiForm,wrap=el('form','yp-wx-form');wrap.noValidate=true;
 wrap.addEventListener('submit',function(e){e.preventDefault();});
 wrap.appendChild(el('h3','yp-own-head-label',d.id?'Edit Testimonial':'Add A Testimonial'));
 wrap.appendChild(extrasField('ypx-testi-name','Name',d.name,function(v){d.name=v;}));
 wrap.appendChild(extrasField('ypx-testi-role','Role',d.role,function(v){d.role=v;}));
 wrap.appendChild(extrasField('ypx-testi-quote','Quote',d.quote,function(v){d.quote=v;},true));
 var tg=wxBtn('yp-wx-tg',null,function(){d.referee=!d.referee;refreshExtras();});
 tg.id='ypx-testi-referee';tg.setAttribute('role','switch');tg.setAttribute('aria-checked',String(!!d.referee));
 tg.appendChild(el('span',null,'Referee'));tg.appendChild(el('span','yp-wx-sw'));
 wrap.appendChild(tg);
 var err=el('p','yp-wx-err',d.error||'');err.id='ypx-testi-error';err.setAttribute('role','status');wrap.appendChild(err);
 var foot=el('div','yp-wx-foot');
 foot.append(wxBtn('yp-wx-cancel','Cancel',function(){extrasUI.testiForm=null;refreshExtras();}),wxBtn('yp-wx-save','Save',function(){
  if(!clean(d.name)){d.error='Add A Name.';refreshExtras();return;}
  if(!clean(d.quote)){d.error='Add A Quote.';refreshExtras();return;}
  saveExtras(function(e){
   var item={id:d.id||extraId(),name:clean(d.name),role:clean(d.role),quote:clean(d.quote),referee:!!d.referee};
   if(d.id)e.testimonials=e.testimonials.map(function(s){return s.id===d.id?item:s;});
   else e.testimonials.push(item);
  });
  extrasUI.testiForm=null;extrasUI.testiOpen='';refreshExtras();
 }));
 wrap.appendChild(foot);return wrap;
}
function loadLanguages(){
 if(extrasUI.langList)return Promise.resolve(extrasUI.langList);
 if(extrasUI.langLoading)return extrasUI.langLoading;
 extrasUI.langLoading=fetch('data/career/languages.json').then(function(r){return r.ok?r.json():null;}).then(function(data){
  var rows=data&&Array.isArray(data.languages)?data.languages:[];
  extrasUI.langList=rows.map(function(row){return {code:row[0],name:row[1],key:String(row[1]||'').toLowerCase()};});
  extrasUI.langError='';
  return extrasUI.langList;
 }).catch(function(){extrasUI.langLoading=null;extrasUI.langError='The language list could not load.';return [];});
 return extrasUI.langLoading;
}
function languageMatches(q){
 q=clean(q).toLowerCase();
 if(!q||!extrasUI.langList)return [];
 var taken={};extrasData().languages.forEach(function(l){taken[l.code]=1;});
 var out=[];
 extrasUI.langList.forEach(function(n){
  if(taken[n.code])return;
  var r=-1;
  if(n.key===q)r=0;
  else if(n.key.indexOf(q)===0)r=1;
  else if(n.key.split(/\s+/).some(function(w){return w.indexOf(q)===0;}))r=2;
  if(r>=0)out.push({n:n,r:r});
 });
 out.sort(function(a,b){return a.r-b.r||a.n.name.localeCompare(b.n.name);});
 return out.slice(0,8).map(function(x){return x.n;});
}
function levelSelect(value,onChange,id){
 var s=el('select','yp-wx-sel ypx-level');if(id)s.id=id;
 var o0=el('option',null,'Choose Level');o0.value='';s.appendChild(o0);
 EXTRA_LEVELS.forEach(function(n){var o=el('option',null,n);o.value=n;s.appendChild(o);});
 s.value=value||'';
 s.addEventListener('change',function(){onChange(s.value);});
 return s;
}

function careerCurrentStatusCard(){
 var c=el('section','yp-week-card');
 c.id='yp-career-current-status';
 c.setAttribute('aria-label','Current Status');
 c.dataset.yprCareer='1';
 c.appendChild(el('h2','yp-week-title','Current Status'));
 var root=el('div','yp-wx ypx-career');
 root.appendChild(el('p','ypx-note',"Businesses can find you in Match when you're Actively Looking or Open To Offers."));
 var group=el('div','ypx-worktype-edit ypx-status-edit');
 group.setAttribute('role','radiogroup');
 group.setAttribute('aria-label','Current Status');
 var selected=currentStatusValue();
 CURRENT_STATUS.forEach(function(t){
  var lab=el('label','ypx-worktype-option'),inp=el('input');
  inp.type='radio';inp.name='yp-current-status';inp.value=t[0];inp.checked=selected===t[0];
  inp.id='yp-current-status-'+t[0];
  inp.addEventListener('change',function(){
   if(!inp.checked)return;
   if(!G.career||typeof G.career!=='object')G.career={};
   G.career.currentStatus=t[0];
   if(typeof save==='function')save();
   if(typeof updateCareerResume==='function')updateCareerResume(true);
  });
  lab.append(inp,el('span','',t[1]));
  group.appendChild(lab);
 });
 root.appendChild(group);
 c.appendChild(root);
 if(typeof ypFeedSection==='function')ypFeedSection(c,'career-current-status');
 return c;
}
function careerExtrasCard(){
 var d=career(),x=extrasData();
 var c=el('section','yp-week-card');c.id='yp-career-extras';c.setAttribute('aria-label','Resume Extras');
 c.appendChild(el('h2','yp-week-title','Resume Extras'));
 var root=el('div','yp-wx ypx-career');

 root.appendChild(el('h3','yp-own-head-label','My Services'));
 if(extrasUI.serviceForm)root.appendChild(serviceFormView());
 else{
  var sl=el('div','yp-own-list');sl.setAttribute('role','list');
  x.services.forEach(function(s){
   sl.appendChild(careerItem({
    title:clean(s.title),sub:clean(s.line),open:extrasUI.serviceOpen===s.id,
    confirm:extrasUI.serviceConfirm===s.id,confirmText:'Delete This Service?',
    onToggle:function(){extrasUI.serviceOpen=extrasUI.serviceOpen===s.id?'':s.id;extrasUI.serviceConfirm='';refreshExtras();},
    onEdit:function(){extrasUI.serviceForm={id:s.id,icon:s.icon||'demo',title:s.title||'',line:s.line||'',error:''};refreshExtras();},
    onAskDelete:function(){extrasUI.serviceConfirm=s.id;refreshExtras();},
    onKeep:function(){extrasUI.serviceConfirm='';refreshExtras();},
    onDelete:function(){saveExtras(function(e){e.services=e.services.filter(function(v){return v.id!==s.id;});});extrasUI.serviceOpen='';extrasUI.serviceConfirm='';refreshExtras();}
   }));
  });
  root.appendChild(sl);
  var addS=wxBtn('yp-wx-add','Add A Service',function(){extrasUI.serviceForm={id:'',icon:'demo',title:'',line:'',error:''};refreshExtras();});
  addS.id='ypx-add-service';root.appendChild(addS);
 }

 root.appendChild(el('h3','yp-own-head-label','Fun Facts'));
 root.appendChild(el('p','ypx-note','Tick up to 4 to show on your resume.'));
 var used=factSlotsUsed();
 var fl=el('div','ypx-facts-edit');
 AUTO_FACTS.forEach(function(f){
  var on=x.facts.auto.indexOf(f.key)>=0;
  var lab=el('label','ypx-factrow');
  var cb=el('input');cb.type='checkbox';cb.checked=on;cb.id='ypx-fact-'+f.key;
  cb.disabled=!on&&used>=4;
  cb.addEventListener('change',function(){
   if(cb.checked&&factSlotsUsed()>=4){cb.checked=false;return;}
   saveExtras(function(e){
    e.facts.auto=e.facts.auto.filter(function(k){return k!==f.key;});
    if(cb.checked)e.facts.auto.push(f.key);
   });
   refreshExtras();
  });
  lab.append(cb,el('b','',String(autoFactValue(f.key,d))),el('span','',f.label),el('em','','Automatic'));
  fl.appendChild(lab);
 });
 root.appendChild(fl);
 x.facts.custom.forEach(function(f,idx){
  var row=el('div','ypx-custom');
  var num=el('div','ypx-custom-num'),nl=el('label','yp-wx-lab','Number');nl.htmlFor='ypx-custom-num-'+idx;num.appendChild(nl);
  var ni=el('input','yp-wx-in');ni.id='ypx-custom-num-'+idx;ni.value=f.number||'';ni.setAttribute('aria-label','Number');ni.inputMode='decimal';
  ni.addEventListener('change',function(){saveExtras(function(e){if(e.facts.custom[idx])e.facts.custom[idx].number=clean(ni.value);});refreshExtras();});
  num.appendChild(ni);
  var lab=el('div','ypx-custom-lab'),ll=el('label','yp-wx-lab','Label');ll.htmlFor='ypx-custom-lab-'+idx;lab.appendChild(ll);
  var li=el('input','yp-wx-in');li.id='ypx-custom-lab-'+idx;li.value=f.label||'';li.setAttribute('aria-label','Label');
  li.addEventListener('change',function(){saveExtras(function(e){if(e.facts.custom[idx])e.facts.custom[idx].label=clean(li.value);});refreshExtras();});
  lab.appendChild(li);
  var rm=wxBtn('yp-wx-x','\u00D7',function(){saveExtras(function(e){e.facts.custom.splice(idx,1);});refreshExtras();});
  rm.setAttribute('aria-label','Remove Fun Fact');
  row.append(num,lab,rm);root.appendChild(row);
 });
 if(used>=4)root.appendChild(el('p','ypx-note ypx-limit','You can show up to 4 fun facts.'));
 var addF=wxBtn('yp-wx-addline','Add Your Own Fun Fact',function(){
  if(factSlotsUsed()>=4)return;
  saveExtras(function(e){e.facts.custom.push({id:extraId(),number:'',label:''});});
  refreshExtras();
 });
 addF.id='ypx-add-fact';
 if(used>=4)addF.disabled=true;
 root.appendChild(addF);

 root.appendChild(el('h3','yp-own-head-label','Testimonials'));
 if(extrasUI.testiForm)root.appendChild(testiFormView());
 else{
  var tl=el('div','yp-own-list');tl.setAttribute('role','list');
  x.testimonials.forEach(function(t){
   tl.appendChild(careerItem({
    title:clean(t.name),sub:clean(t.role),meta:t.referee?'Referee':'',open:extrasUI.testiOpen===t.id,
    confirm:extrasUI.testiConfirm===t.id,confirmText:'Delete This Testimonial?',
    onToggle:function(){extrasUI.testiOpen=extrasUI.testiOpen===t.id?'':t.id;extrasUI.testiConfirm='';refreshExtras();},
    onEdit:function(){extrasUI.testiForm={id:t.id,name:t.name||'',role:t.role||'',quote:t.quote||'',referee:!!t.referee,error:''};refreshExtras();},
    onAskDelete:function(){extrasUI.testiConfirm=t.id;refreshExtras();},
    onKeep:function(){extrasUI.testiConfirm='';refreshExtras();},
    onDelete:function(){saveExtras(function(e){e.testimonials=e.testimonials.filter(function(v){return v.id!==t.id;});});extrasUI.testiOpen='';extrasUI.testiConfirm='';refreshExtras();}
   }));
  });
  root.appendChild(tl);
  var addT=wxBtn('yp-wx-add','Add A Testimonial',function(){extrasUI.testiForm={id:'',name:'',role:'',quote:'',referee:false,error:''};refreshExtras();});
  addT.id='ypx-add-testimonial';root.appendChild(addT);
 }

 root.appendChild(el('h3','yp-own-head-label','Languages'));
 var ll=el('div','ypx-langs-edit');
 x.languages.forEach(function(l){
  var row=el('div','ypx-lang');
  row.appendChild(el('div','ypx-lang-name',clean(l.name)));
  row.appendChild(levelSelect(l.level,function(v){saveExtras(function(e){e.languages=e.languages.map(function(item){if(item.id===l.id)item.level=v;return item;});});refreshExtras();},'ypx-level-'+l.id));
  var rm=wxBtn('yp-wx-x','\u00D7',function(){saveExtras(function(e){e.languages=e.languages.filter(function(item){return item.id!==l.id;});});refreshExtras();});
  rm.setAttribute('aria-label','Remove '+clean(l.name));
  row.appendChild(rm);ll.appendChild(row);
 });
 if(extrasUI.langNew){
  var nrow=el('div','ypx-lang ypx-lang-new');
  var sw=el('div','ypx-searchwrap');
  var inp=el('input','yp-cr-search');inp.id='ypx-lang-search';inp.type='text';inp.placeholder='Search Languages';inp.value=extrasUI.langQuery||'';
  inp.setAttribute('role','combobox');inp.setAttribute('aria-expanded','true');inp.setAttribute('aria-label','Search Languages');inp.autocomplete='off';
  inp.addEventListener('input',function(){
   extrasUI.langQuery=inp.value;
   var box=document.getElementById('ypx-lang-sugg');
   if(box)paintLangSuggestions(box);
  });
  sw.appendChild(inp);nrow.appendChild(sw);
  nrow.appendChild(levelSelect(extrasUI.langNew.level,function(v){extrasUI.langNew.level=v;},'ypx-level-new'));
  var cancel=wxBtn('yp-wx-x','\u00D7',function(){extrasUI.langNew=null;extrasUI.langQuery='';refreshExtras();});
  cancel.setAttribute('aria-label','Cancel New Language');
  nrow.appendChild(cancel);ll.appendChild(nrow);
  var sugg=el('div','yp-cr-sugg ypx-sugg');sugg.id='ypx-lang-sugg';sugg.setAttribute('role','listbox');sugg.setAttribute('aria-label','Languages');
  ll.appendChild(sugg);
  loadLanguages().then(function(){var box=document.getElementById('ypx-lang-sugg');if(box)paintLangSuggestions(box);});
 }
 root.appendChild(ll);
 if(!extrasUI.langNew){
  var addL=wxBtn('yp-wx-addline ypx-addlang','+ Add Language',function(){
   extrasUI.langNew={level:''};extrasUI.langQuery='';
   loadLanguages().then(function(){refreshExtras();var n=document.getElementById('ypx-lang-search');if(n)n.focus();});
   refreshExtras();
  });
  addL.id='ypx-add-language';root.appendChild(addL);
 }
 root.appendChild(el('h3','yp-own-head-label','Searching For'));
 var wt=el('div','ypx-worktype-edit');wt.setAttribute('role','group');wt.setAttribute('aria-label','Searching For');
 var selected=selectedWorkTypes().map(function(t){return t[0];});
 WORK_TYPES.forEach(function(t){
  var lab=el('label','ypx-worktype-option'),cb=el('input');
  cb.type='checkbox';cb.id='ypx-worktype-'+t[0];cb.value=t[0];cb.checked=selected.indexOf(t[0])>=0;
  cb.addEventListener('change',function(){
   var checked=cb.checked;
   saveExtras(function(e){
    var current=arr(e.workTypes).slice().filter(function(code){return code!==t[0];});
    if(checked)current.push(t[0]);
    e.workTypes=WORK_TYPES.map(function(w){return w[0];}).filter(function(code){return current.indexOf(code)>=0;});
   });
   refreshExtras();
   var again=document.getElementById('ypx-worktype-'+t[0]);
   if(again)again.focus({preventScroll:true});
  });
  lab.append(cb,el('span','',t[1]));wt.appendChild(lab);
 });
 root.appendChild(wt);

 c.appendChild(root);
 c.dataset.yprCareer='1';
 var shown=shownExtraCount(d);
 var sum=typeof ypFeedSummary==='function'?ypFeedSummary({mark:'held',label:'Optional Sections',big:String(shown),sub:(function(){var s=el('span','yp-feed-sub','Shown On Your Resume');return s;})()}):null;
 if(typeof ypFeedSection==='function')ypFeedSection(c,'career-extras',sum?{sum:sum}:undefined);
 return c;
}
function paintLangSuggestions(box){
 box.replaceChildren();
 if(extrasUI.langError){box.appendChild(el('p','ypx-note',extrasUI.langError));return;}
 languageMatches(extrasUI.langQuery).forEach(function(n){
  var b=wxBtn('',n.name,function(){
   saveExtras(function(e){
    if(e.languages.some(function(l){return l.code===n.code;}))return;
    e.languages.push({id:extraId(),code:n.code,name:n.name,level:(extrasUI.langNew&&extrasUI.langNew.level)||''});
   });
   extrasUI.langNew=null;extrasUI.langQuery='';refreshExtras();
  });
  b.setAttribute('role','option');box.appendChild(b);
 });
}

window.ypResume={career:careerResume,render:render,key:key,capture:capture,restore:restore,snapshot:snapshot,makePDF:makePDF,syncSharedDetails:function(){
 if(sharedDetailSync.checked===((user()||{}).id)&&!sharedDetailSync.hasShares)return Promise.resolve();
 return syncSharedDetails(false);
 }};
if(document.getElementById('ypr-public'))publicViewer();
else{
 watchCareerResume();
 setTimeout(checkSharedDetails,2500);
 setInterval(function(){if(!document.hidden)checkSharedDetails();},3000);
}
})();
