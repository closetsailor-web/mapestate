/* Your Plot — Resume feed. Career data is read from the Career feed.
   Resume details and choices are saved in G.resume with save(). */
(function(){
'use strict';
var MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
var OPTIONS=[
 {id:'classic',name:'Classic',desc:'A clear overview of your experience.',order:['summary','skills','work','education','credentials','referees']},
 {id:'skills',name:'Skills First',desc:'Puts your skills and tickets first.',order:['summary','skills','credentials','work','education','referees']},
 {id:'entry',name:'Entry Level',desc:'Puts your education and skills first.',order:['summary','education','skills','credentials','work','referees']},
 {id:'modern',name:'Modern Header',desc:'A navy header with blue headings.',order:['summary','skills','work','education','credentials','referees']}
];
var W=595.28,H=841.89,M=46;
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
 var certs=get('ypCerts','certs').map(function(t){return {name:clean(t.name),meta:join([t.provider,t.doneY?'Completed '+mon(t.doneM,t.doneY):'',!t.noExpiry&&t.expY?'Expires '+mon(t.expM,t.expY):''])};});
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
 return {summary:'Career Summary',skills:'Key Skills',work:'Work Experience',education:'Education',referees:'Referees'}[k];
}
function snapshot(id){
 var d=career(),r=saved(),p=r.details||{},o=option(id||chosen(d)),sections=[];
 o.order.forEach(function(k){
  if(arr(r.hidden).indexOf(k)>=0)return;
  var items=[];
  if(k==='summary'){if(clean(summary(d)))items.push({text:summary(d).trim()});}
  if(k==='skills'&&d.skills.length)items.push({text:d.skills.join(', ')});
  if(k==='work')d.jobs.forEach(function(j,i){
   var groups=[],resp=arr(j.resp),ach=arr(j.ach);
   if(o.id==='skills'){if(ach.length)groups.push({label:'Achievements',lines:ach.slice(0,2)});else if(resp.length)groups.push({label:'',lines:resp.slice(0,1)});}
   else if(o.id==='entry'){if(resp.length)groups.push({label:'',lines:resp.slice(0,i===0?3:2)});if(ach.length)groups.push({label:'Achievements',lines:ach.slice(0,2)});}
   else{if(resp.length)groups.push({label:'Main Responsibilities',lines:resp});if(ach.length)groups.push({label:'Achievements',lines:ach});}
   var work={title:j.title,meta:join([j.company,j.location]),date:jobDates(j),groups:groups};
   if(arr(j.projects).length)work.projects=j.projects.map(function(p){
    return {name:clean(p.name),position:clean(p.position),employer:clean(j.company),
      dates:window.ypWorkExp&&window.ypWorkExp.projectDates?window.ypWorkExp.projectDates(p):jobDates(p)};
   });
   items.push(work);
  });
  if(k==='education')d.education.forEach(function(e){items.push({title:e.qual,meta:join([e.place,eduMeta(e)])});});
  if(k==='credentials'){
   var cred=o.id==='entry'?d.certs.concat(d.tickets):d.tickets.concat(d.certs);
   cred.forEach(function(t){items.push({title:t.name,meta:t.meta,compact:true});});
  }
  if(k==='referees')items.push({text:clean(r.referees)?r.referees.trim():'Available On Request'});
  if(items.length)sections.push({key:k,title:sectionTitle(k,o.id),items:items});
 });
 return {v:1,option:o.id,name:clean(p.name),occupation:d.occupation,contact:join([p.mobile,p.email,p.suburb]),sections:sections};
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
function layoutAt(doc,scale){
 var pages=[],page,y=0,modern=doc.option==='modern';
 var dark='#3d4a63',navy='#0b2545',accent=modern?'#1557c0':navy;
 function newPage(){page=[];pages.push(page);y=44;}
 function text(s,x,size,bold,color){page.push({t:'text',x:x,y:y+size,s:s,size:size,bold:!!bold,color:color||dark});}
 function lines(s,size,bold,color,indent){
  indent=indent||0;
  var lh=size*1.32;
  wrap(s,size,bold,W-2*M-indent).forEach(function(l){
   if(y+lh>H-42)newPage();
   text(l,M+indent,size,bold,color);y+=lh;
  });
 }
 function ensure(n){if(y+n>H-42)newPage();}
 newPage();
 var hc=modern?'#ffffff':navy,headStart=0;
 if(modern){page.push({t:'rect',x:0,y:0,w:W,h:0,color:navy});y=32;}
 lines(doc.name||'Your Resume',25*Math.max(scale,.88),true,hc);
 y+=3;
 if(doc.occupation){lines(doc.occupation,13*scale,true,modern?'#ffffff':dark);y+=4;}
 if(doc.contact)lines(doc.contact,10.5*scale,false,modern?'#ffffff':dark);
 y+=modern?22:12;
 if(modern)page[0].h=y;
 else page.push({t:'rect',x:M,y:y,w:W-2*M,h:1.5,color:'#ff8a33'});
 y+=16*scale;
 arr(doc.sections).forEach(function(sec){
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
   if(arr(it.projects).length){
    y+=5*scale;ensure(48*scale);
    lines('Projects',10.5*scale,true,dark);y+=2*scale;
    it.projects.forEach(function(p){
     ensure(42*scale);
     lines(p.name,11*scale,true,navy,10);
     if(p.position)lines(p.position,10.5*scale,false,dark,10);
     lines(join([p.employer,p.dates]),10*scale,false,dark,10);
     y+=5*scale;
    });
   }
   y+=(it.compact?5:9)*scale;
  });
  y+=5*scale;
 });
 if(pages.length>1)pages.forEach(function(p,i){var s='Page '+(i+1)+' of '+pages.length;p.push({t:'text',x:(W-width(s,9,false))/2,y:H-23,s:s,size:9,bold:false,color:dark});});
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
function svgPage(commands,label){
 var ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.setAttribute('class','ypr-page');
 if(label){svg.setAttribute('role','img');svg.setAttribute('aria-label',label);}else svg.setAttribute('aria-hidden','true');
 var bg=document.createElementNS(ns,'rect');bg.setAttribute('width',W);bg.setAttribute('height',H);bg.setAttribute('fill','#fff');svg.appendChild(bg);
 commands.forEach(function(c){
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
 pages.forEach(function(p){
  var content=p.map(function(c){
   if(c.t==='rect')return rgb(c.color)+' rg '+num(c.x)+' '+num(H-c.y-c.h)+' '+num(c.w)+' '+num(c.h)+' re f';
   return 'BT /'+(c.bold?'F2':'F1')+' '+num(c.size)+' Tf '+rgb(c.color)+' rg 1 0 0 1 '+num(c.x)+' '+num(H-c.y)+' Tm <'+hex(c.s)+'> Tj ET';
  }).join('\n');
  var stream=add('<< /Length '+content.length+' >>\nstream\n'+content+'\nendstream');
  kids.push(add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources << /Font << /F1 '+f1+' 0 R /F2 '+f2+' 0 R >> >> /Contents '+stream+' 0 R >>'));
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
 if(typeof ypFeedSectionName==='function'&&ypFeedSectionName()==='resume'){
  var f=document.getElementById('yp-feed');if(f)f.dataset.key='';
  if(typeof ypSyncFeed==='function')ypSyncFeed();
  if(typeof ypSyncNav==='function')ypSyncNav();
 }
}
function scrollToCard(id){
 var f=document.getElementById('yp-feed'),c=document.getElementById(id);
 if(f&&c)f.scrollTo({top:Math.max(0,f.scrollTop+c.getBoundingClientRect().top-f.getBoundingClientRect().top-8),behavior:'smooth'});
}
function card(id,title){
 var c=el('section','yp-week-card ypr-card');c.id='yp-resume-'+id;c.setAttribute('aria-label',title);
 var h=el('h2','yp-week-title',title);c.appendChild(h);return c;
}
function finish(c,id){return ypFeedSection(c,'resume-'+id);}
function box(parent){var b=el('div','ypr-box');parent.appendChild(b);return b;}
function actions(parent){var a=el('div','ypr-actions');parent.appendChild(a);return a;}
function field(parent,key,label,value,type,auto,max,onInput){
 var id='ypr-'+key,wrap=el('div','ypr-field'),l=el('label','',label);
 l.htmlFor=id;
 var input=el(type==='textarea'?'textarea':'input','ypr-input');input.id=id;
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
function detailsForm(parent,first){
 var r=saved();
 if(!ui.draft)ui.draft=Object.assign({name:'',mobile:'',email:accountEmail(),suburb:''},r.details||{});
 var b=box(parent),form=el('form','ypr-form');form.noValidate=true;b.appendChild(form);
 form.appendChild(para(first?'Add your contact details to create your resumes.':'Update the contact details shown on your resumes.'));
 if(!ui.draft.email&&!ui.draft._email&&!r.details)ui.draft.email=accountEmail();
 var defs=[['name','Full Name','text','name',100],['mobile','Mobile','tel','tel',40],['email','Email','email','email',150],['suburb','Suburb/City','text','address-level2',80]];
 defs.forEach(function(f){
  var input=field(form,f[0],f[1],ui.draft[f[0]],f[2],f[3],f[4],function(v){ui.draft[f[0]]=v;ui.draft['_'+f[0]]=true;});
  if(f[0]==='name')input.required=true;
 });
 var err=el('p','ypr-error');err.setAttribute('role','alert');form.appendChild(err);
 var a=actions(form),submit=el('button','ypr-btn ypr-primary',first?'Create My Resumes':'Save Details');submit.type='submit';submit.id='ypr-save-details';a.appendChild(submit);
 if(!first)a.appendChild(button('Cancel',function(){ui.editDetails=false;ui.draft=null;redraw();},'ypr-soft'));
 form.addEventListener('submit',function(e){
  e.preventDefault();
  var p={};defs.forEach(function(f){p[f[0]]=clean(form.querySelector('#ypr-'+f[0]).value);});
  if(!p.name){err.textContent='Enter your full name.';form.querySelector('#ypr-name').focus();return;}
  if(p.email&&!/^\S+@\S+\.\S+$/.test(p.email)){err.textContent='Enter an email address such as name@example.com.';form.querySelector('#ypr-email').focus();return;}
  if(!p.email&&!p.mobile){err.textContent='Enter your mobile number or email address.';form.querySelector('#ypr-email').focus();return;}
  if(persist(function(n){n.details=p;if(!n.option)n.option=suggested(career());})){
   ui.editDetails=false;ui.draft=null;redraw();
   if(first)scrollToCard('yp-resume-options');
  }
 });
}

function presentation(d,out){
 var r=saved(),p=r.details||{},c=card('profile','Your Career'),b=box(c);
 b.classList.add('ypr-profile');
 var name=p.name||clean(G.username)||'Your Career';
 var top=el('div','ypr-profile-top');
 var initials=name.split(/\s+/).filter(Boolean).slice(0,2).map(function(x){return Array.from(x)[0];}).join('').toUpperCase();
 var avatar=el('span','ypr-avatar',initials);avatar.setAttribute('aria-hidden','true');top.appendChild(avatar);
 var who=el('div','ypr-who');who.appendChild(el('div','ypr-name',name));
 if(d.occupation)who.appendChild(el('div','ypr-occupation',d.occupation));
 if(d.featured)who.appendChild(el('div','ypr-meta',d.featured.company+(d.featured.current?'':' | Most Recent Role')));
 top.appendChild(who);b.appendChild(top);
 if(p.name){
  var contact=el('div','ypr-contact');
  [p.suburb,p.mobile,p.email].filter(Boolean).forEach(function(v){contact.appendChild(el('span','',v));});
  if(contact.childNodes.length)b.appendChild(contact);
 }
 var stats=el('div','ypr-stats'),years=experience(d).years;
 [[String(d.jobs.length),d.jobs.length===1?'Job':'Jobs'],[String(d.skills.length),d.skills.length===1?'Skill':'Skills'],[String(d.tickets.length+d.certs.length),'Tickets And Certificates']].forEach(function(s){
  var x=el('div','ypr-stat');x.append(el('b','',s[0]),el('span','',s[1]));stats.appendChild(x);
 });
 b.appendChild(stats);
 var a=actions(c);
 a.appendChild(button('Edit Career Info',function(){openCareer();},'ypr-soft','ypr-edit-career'));
 if(p.name)a.appendChild(button('Edit Your Details',function(){ui.editDetails=true;ui.draft=null;redraw();scrollToCard('yp-resume-details');},'ypr-soft','ypr-edit-details'));
 else a.appendChild(button('Create My Resume',function(){scrollToCard('yp-resume-details');},'ypr-primary','ypr-start-details'));
 out.push(finish(c,'profile'));

 if(d.jobs.length){
  c=card('work','Work History');var list=el('div','ypr-list ypr-timeline');c.appendChild(list);
  d.jobs.forEach(function(j){
   var item=el('div','ypr-job'+(j.current?' ypr-current':'')),jb=box(item);
   jb.appendChild(el('h3','ypr-title',j.title));
   jb.appendChild(el('div','ypr-company',j.company));
   jb.appendChild(el('div','ypr-meta',join([jobDates(j),j.location])));
   bullets(jb,'Main Responsibilities',j.resp);bullets(jb,'Achievements',j.ach);
   if(arr(j.projects).length&&window.ypWorkExp&&window.ypWorkExp.projectList)jb.appendChild(window.ypWorkExp.projectList(j));
   list.appendChild(item);
  });
  out.push(finish(c,'work'));
 }
 if(d.skills.length){
  c=card('skills','Skills');b=box(c);var chips=el('div','ypr-chips');
  d.skills.forEach(function(s){chips.appendChild(el('span','ypr-chip',s));});b.appendChild(chips);
  out.push(finish(c,'skills'));
 }
 if(d.education.length){
  c=card('education','Education');var elist=el('div','ypr-list');c.appendChild(elist);
  d.education.forEach(function(e){var eb=box(elist);eb.appendChild(el('h3','ypr-title',e.qual));if(e.place)eb.appendChild(el('div','ypr-company',e.place));eb.appendChild(el('div','ypr-meta',eduMeta(e)));});
  out.push(finish(c,'education'));
 }
 if(d.tickets.length||d.certs.length){
  c=card('credentials','Tickets And Certificates');var cl=el('div','ypr-list');c.appendChild(cl);
  d.tickets.concat(d.certs).forEach(function(t){var tb=box(cl);tb.appendChild(el('h3','ypr-title',t.name));if(t.meta)tb.appendChild(el('div','ypr-meta',t.meta));});
  out.push(finish(c,'credentials'));
 }
}

function pagesInto(parent,doc,all){
 parent.replaceChildren();
 var pages=layout(doc);
 (all?pages:pages.slice(0,1)).forEach(function(p,i){parent.appendChild(svgPage(p,all?option(doc.option).name+' resume, page '+(i+1)+' of '+pages.length:null));});
}
function refreshPreview(){
 var p=document.getElementById('ypr-preview-pages');
 if(p)pagesInto(p,snapshot(),true);
 document.querySelectorAll('[data-ypr-thumb]').forEach(function(t){pagesInto(t,snapshot(t.getAttribute('data-ypr-thumb')),false);});
}
function setChoice(id){
 if(persist(function(n){n.option=id;})){
  redraw();scrollToCard('yp-resume-preview');
 }
}

function builder(d,out){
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
  if(o.id===sug)b.appendChild(el('span','ypr-suggested','Suggested'));
  if(o.id===id)b.appendChild(el('span','ypr-chosen','Selected'));
  b.addEventListener('click',function(){setChoice(o.id);});
  grid.appendChild(b);
 });
 out.push(finish(c,'options'));

 c=card('preview','Resume Preview');
 var b=box(c);
 b.appendChild(el('h3','ypr-title',option(id).name));
 var timer=null;
 var ta=field(b,'summary','Career Summary',summary(d),'textarea','off',1500,function(v){
  persist(function(n){n.summary=v;});
  clearTimeout(timer);timer=setTimeout(refreshPreview,180);
 });
 function sizeSummary(){
  if(!ta.isConnected)return;
  ta.style.height='auto';
  ta.style.height=(ta.scrollHeight+2)+'px';
 }
 ta.addEventListener('input',sizeSummary);
 requestAnimationFrame(sizeSummary);
 var suggestions=summaries(d);
 if(suggestions.length>1){
  var next=button('Use Another Suggested Summary',function(){
   var current=summary(career()),idx=suggestions.indexOf(current);
   var value=suggestions[(idx+1)%suggestions.length];
   if(persist(function(n){n.summary=value;}))redraw();
  },'ypr-link','ypr-next-summary');
  b.appendChild(next);
 }
 var extras=el('details','ypr-extras');extras.open=!!ui.editExtras;
 extras.appendChild(el('summary','','Sections And Referees'));
 extras.addEventListener('toggle',function(){ui.editExtras=extras.open;});
 var checks=el('div','ypr-checks');
 ['summary','skills','work','education','credentials','referees'].forEach(function(k){
  var lab=el('label','ypr-check'),input=el('input');input.type='checkbox';input.id='ypr-show-'+k;
  input.checked=arr(r.hidden).indexOf(k)<0;
  input.addEventListener('change',function(){persist(function(n){var h=arr(n.hidden).filter(function(x){return x!==k;});if(!input.checked)h.push(k);n.hidden=h;});refreshPreview();});
  lab.append(input,el('span','',sectionTitle(k,id)));checks.appendChild(lab);
 });
 extras.appendChild(checks);
 field(extras,'referees','Referees',typeof r.referees==='string'?r.referees:'Available On Request','textarea','off',800,function(v){
  persist(function(n){n.referees=v;});clearTimeout(timer);timer=setTimeout(refreshPreview,180);
 });
 b.appendChild(extras);

 var a=actions(c);
 a.appendChild(button('Download PDF',function(){exportPDF(snapshot(),false);},'ypr-primary','ypr-download'));
 a.appendChild(button('Send Resume',function(){exportPDF(snapshot(),true);},'ypr-soft','ypr-send'));
 var preview=el('div','ypr-preview'+(ui.large?' ypr-large':''));preview.id='ypr-preview-pages';
 var zoom=button(ui.large?'Fit To Screen':'Enlarge Preview',function(){
  ui.large=!ui.large;preview.classList.toggle('ypr-large',ui.large);zoom.textContent=ui.large?'Fit To Screen':'Enlarge Preview';
 },'ypr-link','ypr-zoom');
 c.appendChild(zoom);
 pagesInto(preview,snapshot(),true);c.appendChild(preview);
 out.push(finish(c,'preview'));
 if(user())out.push(shareCard());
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
function paintShare(){
 var old=document.getElementById('yp-resume-share');
 if(!old){
  if(document.getElementById('yp-resume-empty')&&ui.shares&&ui.shares.length)redraw();
  return;
 }
 var active=document.activeElement,focus=active&&old.contains(active)?active.id:null;
 var pos=focus&&typeof active.selectionStart==='number'?active.selectionStart:null;
 var next=shareCard();if(!next){old.remove();return;}old.replaceWith(next);
 if(focus){var f=document.getElementById(focus);if(f){f.focus({preventScroll:true});try{if(pos!=null)f.setSelectionRange(pos,pos);}catch(e){}}}
}
function loadShares(force){
 var u=user();if(!u||ui.shareLoading)return;
 if(!force&&ui.shareUser===u.id&&ui.shares!==null)return;
 ui.shareLoading=true;ui.shareUser=u.id;
 ownerRPC('yp_resume_share_list').then(function(data){
  if(!user()||user().id!==u.id)return;
  ui.shares=arr(data);ui.shareError='';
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
 pw.minLength=8;
 form.appendChild(para('Use at least 8 characters. Give the password to the person separately.','ypr-meta'));
 form.appendChild(para('The link shares a copy of this resume as it is now, including the contact details shown on it.','ypr-meta'));
 var err=el('p','ypr-error');err.setAttribute('role','alert');form.appendChild(err);
 var a=actions(form),create=el('button','ypr-btn ypr-primary',ui.shareBusy?'Please Wait…':'Create Link And QR Code');
 create.type='submit';create.id='ypr-create-share';create.disabled=ui.shareBusy;a.appendChild(create);
 form.addEventListener('submit',function(e){
  e.preventDefault();if(ui.shareBusy)return;
  var password=pw.value;
  if(password.length<8||new TextEncoder().encode(password).length>72){err.textContent='Use a password with at least 8 characters and at most 72 bytes.';pw.focus();return;}
  ui.shareBusy=true;create.disabled=true;create.textContent='Please Wait…';
  var uid=u.id;
  ownerRPC('yp_resume_share_create',{p_resume:snapshot(),p_password:password}).then(function(s){
   if(!user()||user().id!==uid)return;
   ui.shares=[s].concat(arr(ui.shares).filter(function(x){return x.id!==s.id;}));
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
   var sb=box(list);sb.setAttribute('data-ypr-share',s.id);
   sb.appendChild(el('h3','ypr-title',option(s.design).name));
   var date=new Date(s.created_at);
   if(!isNaN(date))sb.appendChild(el('div','ypr-meta','Shared '+date.getDate()+' '+MONTHS[date.getMonth()]+' '+date.getFullYear()));
   if(s.locked)sb.appendChild(para('This link was locked after too many password attempts. Turn it off and create a new link.','ypr-meta'));
   var link=shareLink(s.token);
   if(ui.qr===s.id){
    var q=el('div','ypr-qr-wrap');q.id='ypr-active-qr';sb.appendChild(q);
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

function render(){
 addCSS();
 var out=[],d=career(),r=saved();
 if(!d.has){
  var c=card('empty','Resume'),b=box(c);
  b.appendChild(el('h3','ypr-title','Add Your Career Info'));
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
 if(!r.details||!r.details.name||ui.editDetails){
  var dc=card('details','Your Details');detailsForm(dc,!(r.details&&r.details.name));out.push(finish(dc,'details'));
 }
 if(r.details&&r.details.name)builder(d,out);
 else if(user()){
  // Keep active shares accessible while the owner edits their details.
  if(ui.shares&&ui.shares.length)out.push(shareCard());
 }
 return out;
}
function key(){
 var u=user();
 return JSON.stringify([career(),saved(),u?u.id:'',u?'':accountEmail()]);
}
function capture(){
 var f=document.getElementById('yp-feed'),a=document.activeElement;
 if(!f||f.dataset.section!=='resume'||!a||!f.contains(a)||!a.id)return null;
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
 function show(doc){
  root.replaceChildren();
  var c=el('section','ypr-public-card ypr-public-resume');root.appendChild(c);
  c.appendChild(el('h1','ypr-public-title',doc.name||'Shared Resume'));
  var a=actions(c);
  a.appendChild(button('Download PDF',function(){exportPDF(doc,false);},'ypr-primary','ypr-public-download'));
  var preview=el('div','ypr-preview');c.appendChild(preview);pagesInto(preview,doc,true);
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
 ].join('\n');
 document.head.appendChild(s);
}
window.ypResume={render:render,key:key,capture:capture,restore:restore,snapshot:snapshot,makePDF:makePDF};
if(document.getElementById('ypr-public'))publicViewer();
})();
