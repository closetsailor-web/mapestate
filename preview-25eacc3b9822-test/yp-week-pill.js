/* Top bar progress through the player simulation and its details sheet. */
(function(){
 'use strict';
 const n=v=>Number.isFinite(+v)?+v:0;
 const money=v=>{const x=Math.round(n(v));return (x<0?'-$':'$')+Math.abs(x).toLocaleString('en-AU');};
 const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
 const set=(e,text)=>{if(e&&e.textContent!==text)e.textContent=text;};
 const plural=(v,unit)=>v+' '+unit+(v===1?'':'s');

 function countdown(ms){
  const sec=Math.ceil(Math.max(0,n(ms))/1000);
  if(sec<60)return sec+'s';
  const mins=Math.floor(sec/60);
  const h=Math.floor(mins/60),m=mins%60;
  return h>0?h+'h '+m+'m':m+'m';
 }
 function length(ms){
  const sec=Math.round(n(ms)/1000);
  if(sec<60)return plural(sec,'second');
  const exact=sec%60===0;
  const mins=Math.round(sec/60),h=Math.floor(mins/60),m=mins%60;
  const parts=[];
  if(h)parts.push(plural(h,'hour'));
  if(m)parts.push(plural(m,'minute'));
  return (exact?'':'about ')+parts.join(' and ');
 }
 function time(){
  if(typeof G==='undefined'||!G||typeof CFG==='undefined')return null;
  const clock=typeof ypReadClock==='function'?ypReadClock():{week:G.week|0,acc:Math.max(0,n(G.acc)),weekMs:CFG.weekMs};
  const running=!!(G.clockOn||G.homeChosen||G.week>0);
  return {week:clock.week|0,running,weekMs:n(clock.weekMs),left:Math.max(0,n(clock.weekMs)-Math.max(0,n(clock.acc)))};
 }

 const DAY=86400000;
 const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
 const seen=new WeakMap();

 /* Each player's start is saved with their own progress and kept when they move. */
 function recordStart(){
  if(typeof G==='undefined'||!G||typeof CFG==='undefined')return false;
  const running=!!(G.clockOn||G.homeChosen||G.week>0);
  if(!running){seen.set(G,false);return false;}
  if(Number.isFinite(+G.clockStartMs)&&+G.clockStartMs>0){seen.set(G,true);return false;}
  const now=Date.now();
  if(seen.get(G)===false)G.clockStartMs=now;
  else G.clockStartMs=Math.round(now-((G.week|0)*n(CFG.weekMs)+Math.max(0,n(G.acc))));
  seen.set(G,true);
  return true;
 }
 window.ypRecordClockStart=recordStart;

 function season(){
  const t=time(),now=Date.now();
  const total=YP_LIFE_GAME_YEARS*YP_WEEKS_PER_YEAR;
  const week=t&&t.running?Math.max(0,t.week):0;
  const weekMs=t?t.weekMs:n(CFG.weekMs);
  const acc=t&&t.running?Math.max(0,n(G.acc)):0;
  const elapsed=week+(weekMs>0?acc/weekMs:0);
  const ratio=Math.max(0,Math.min(1,elapsed/total));
  const remaining=Math.max(0,(total-week)*weekMs-acc);
  return {running:!!(t&&t.running),start:G&&+G.clockStartMs>0?+G.clockStartMs:null,end:now+remaining,remaining,ratio,percent:Math.floor(ratio*100),now};
 }

 function shortDate(ms){const d=new Date(ms);return MONTHS[d.getMonth()]+' '+d.getDate();}
 function longDate(ms){const d=new Date(ms);return shortDate(ms)+', '+d.getFullYear();}
 function daysLeft(s){
  const left=s.end-s.now;
  if(left<=0)return 'Finished';
  if(left<DAY)return 'Less than 1 day';
  return (Math.ceil(left/DAY).toLocaleString('en-AU')+(Math.ceil(left/DAY)===1?' day':' days'));
 }

 const css=document.createElement('style');
 css.id='yp-week-pill-style';
 css.textContent=
 "html body > header > #yp-week-pill{appearance:none;-webkit-appearance:none;display:inline-flex;flex-direction:column;align-items:stretch;justify-content:center;gap:4px;flex:0 1 auto;min-width:0;min-height:42px;margin:0 0 0 auto;padding:5px 14px;border:0;border-radius:999px;background:rgba(255,255,255,.14)!important;color:#fff!important;font-family:Inter,system-ui,sans-serif;line-height:1.2;white-space:nowrap;font-variant-numeric:tabular-nums;box-shadow:none;cursor:pointer;touch-action:manipulation;box-sizing:border-box}"+
 "html body > header > #yp-week-pill + #bell{margin-left:0}"+
 "html body > header #yp-week-pill *{color:#fff!important;opacity:1!important}"+
 "#yp-week-pill .ypwp-line{display:block;text-align:center;font-size:12px;font-weight:500;line-height:15px;letter-spacing:-.1px}"+
 "#yp-week-pill .ypwp-track[hidden]{display:none}"+
 "#yp-week-pill .ypwp-week{font-weight:700}"+
 "#yp-week-pill .ypwp-track{display:block;height:3px;margin:0 2px;border-radius:999px;background:rgba(255,255,255,.22);overflow:hidden}"+
 "#yp-week-pill .ypwp-fill{display:block;height:100%;border-radius:999px;background:#ff8a33}"+
 "#yp-week-pill:focus-visible,#yp-week-sheet button:focus-visible{outline:2px solid #ff8a33;outline-offset:2px}"+
 "html body > header > #yp-week-pill[hidden]{display:none}"+
"#yp-week-pill .ypwp-reset{white-space:nowrap}"+
"#yp-week-pill.ypwp-stacked{padding-top:5px;padding-bottom:6px;padding-left:14px;padding-right:14px;gap:3px;border-radius:22px}"+
"#yp-week-pill.ypwp-stacked .ypwp-line{white-space:normal;font-size:11.5px;line-height:14px}"+
"#yp-week-pill.ypwp-stacked .ypwp-reset{display:block;white-space:normal}"+
"#yp-week-pill.ypwp-stacked .ypwp-sep{display:none}"+
"@media(max-width:380px){html body > header > #yp-week-pill,html body > header > #yp-week-pill.ypwp-stacked{padding-left:6px;padding-right:6px;border-radius:22px}#yp-week-pill .ypwp-line,#yp-week-pill.ypwp-stacked .ypwp-line{font-size:10px}}"+
 "#yp-week-sheet{position:fixed;inset:0;z-index:1000;display:flex;align-items:flex-end;justify-content:center;background:rgba(11,37,69,.28);overscroll-behavior:contain;font-family:Inter,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}"+
 "#yp-week-sheet .ypwp-panel{box-sizing:border-box;width:min(440px,100%);max-height:calc(100dvh - var(--sat,0px) - 24px);overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;background:#fff;border-radius:24px 24px 0 0;padding:20px 16px calc(var(--sab,0px) + 20px);margin:0;text-align:left;box-shadow:0 -10px 30px rgba(11,37,69,.18);color:#3d4a63}"+
 "#yp-week-sheet .ypwp-panel:focus,#yp-week-pill:focus:not(:focus-visible){outline:none}"+
 "#yp-week-sheet .ypwp-titlebar{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 18px}"+
 "#yp-week-sheet h2{margin:0;padding:0;font:600 20px/24px Inter,system-ui,sans-serif;color:#1e40af}"+
 "#yp-week-sheet .ypwp-x{appearance:none;flex:0 0 40px;width:40px;height:40px;margin:0;padding:0;border:0;border-radius:50%;background:#f1f3f6;color:#3d4a63;font:400 24px/40px Inter,system-ui,sans-serif;cursor:pointer}"+
 "#yp-week-sheet h3{margin:14px 0 8px;padding:0;font:800 16px/1.2 Inter,system-ui,sans-serif;color:#ff8a33}"+
 "#yp-week-sheet .ypwp-body>h3:first-child{margin-top:0}"+
 "#yp-week-sheet .ypwp-box{box-sizing:border-box;background:#f6f8fb;border:1px solid rgba(20,33,61,.08);border-radius:16px;padding:4px 14px;margin:0;color:#3d4a63}"+
 "#yp-week-sheet .ypwp-copy{padding:12px 14px}"+
 "#yp-week-sheet .ypwp-explain{padding:12px 0}"+
 "#yp-week-sheet p{margin:0;font:400 15px/1.5 Inter,system-ui,sans-serif;color:#3d4a63}"+
 "#yp-week-sheet p+p{margin-top:8px}"+
 "#yp-week-sheet .ypwp-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 0;margin:0;color:#3d4a63}"+
 "#yp-week-sheet .ypwp-row+.ypwp-row{border-top:1px solid rgba(20,33,61,.08)}"+
 "#yp-week-sheet .ypwp-label{flex:1;min-width:0;margin:0;font:400 15px/1.35 Inter,system-ui,sans-serif;color:#3d4a63}"+
 "#yp-week-sheet .ypwp-hint{display:block;margin-top:3px;font:400 12px/1.35 Inter,system-ui,sans-serif;color:#3d4a63}"+
 "#yp-week-sheet .ypwp-value{flex:0 0 auto;max-width:60%;margin:0;padding:5px 11px;border-radius:999px;background:#fff;text-align:right;font:500 14px/1.2 Inter,system-ui,sans-serif;color:#3d4a63;font-variant-numeric:tabular-nums}"+
 "#yp-week-sheet .ypwp-total .ypwp-label,#yp-week-sheet .ypwp-total .ypwp-value{font-weight:600}"+
 "#yp-week-sheet .ypwp-done{appearance:none;display:block;width:100%;min-height:46px;margin:16px 0 0;padding:0 16px;border:0;border-radius:999px;background:#f26b1d;color:#fff;font:700 16px Inter,system-ui,sans-serif;cursor:pointer}"+
 "@media(min-width:700px){#yp-week-sheet{align-items:center}#yp-week-sheet .ypwp-panel{border-radius:24px}}";

 let pill,weekEl,nextEl,sepEl,resetEl,trackEl,fillEl,shownWeek=null,shownRunning=null,shownSeason=null;

 function section(parent,title){
  parent.appendChild(el('h3','',title));
  const box=el('div','ypwp-box');
  parent.appendChild(box);
  return box;
 }
 function row(parent,label,value,hint,total,id){
  const r=el('div','ypwp-row'+(total?' ypwp-total':''));
  const l=el('div','ypwp-label',label);
  if(hint)l.appendChild(el('span','ypwp-hint',hint));
  const v=el('div','ypwp-value',value);
  if(id)v.id=id;
  r.append(l,v);parent.appendChild(r);
  return r;
 }

 /* Round grouped amounts so they add up to the same total the weekly clock uses. */
 function rounded(groups,total){
  const out=groups.filter(g=>Math.abs(g.amount)>=.5||g.always).map(g=>Object.assign({},g,{rounded:Math.round(n(g.amount))}));
  const diff=Math.round(total)-out.reduce((s,g)=>s+g.rounded,0);
  if(diff&&out.length){
   const largest=out.reduce((a,b)=>Math.abs(b.rounded)>Math.abs(a.rounded)?b:a);
   largest.rounded+=diff;
  }
  return out;
 }

 function finances(parent,t){
  const B=ypWeekBudget();
  const P=ypMoneyParts(B,'game');
  const M=ypRealLifeMoney();
  const inc=Math.round(n(P.incTot));
  const exp=Math.round(n(P.expTot)-n(P.prepaid));
  const left=Math.round(Number.isFinite(+P.left)?+P.left:inc-Math.round(n(P.expTot)-n(P.prepaid)));

  let salary=0,other=0;
  (M.incomeRows||[]).forEach(r=>{if(r.id==='salary')salary+=n(r.amount);else other+=n(r.amount);});
  const propertyIncome=Math.max(0,inc-Math.round(n(M.income)));
  const incoming=rounded([
   {label:'Take-Home Pay',amount:salary,hint:'After tax'},
   {label:'Other Income',amount:other},
   {label:'Property and Other Simulation Income',amount:propertyIncome}
  ],inc);

  const billGroups={};
  try{
   const ex=typeof ypBudgetEnsureEx==='function'?ypBudgetEnsureEx(G):null;
   if(ex&&typeof ypBudgetActiveItems==='function')ypBudgetActiveItems(ex).forEach(it=>{billGroups['exp:'+it.billKey]=String(it.groupName||'');});
  }catch(e){}
  const isBill=r=>{
   const id=String(r.id||'');
   const name=String(r.label||'');
   return /^exp:(rego|carins|phone|internet|power|gaswater|electricity|water|gas|insurance|health-insurance|streaming)/i.test(id)
    || /\b(bills?|utilities|council rates|electricity|phone|internet|insurance|rego|registration|gas and water)\b/i.test(name+' '+(billGroups[id]||''));
  };
  const isLoan=r=>/\b(mortgage|loan|loans|credit card|repayments?|debts?)\b/i.test(String(r.label||'')+' '+(billGroups[String(r.id||'')]||''));
  let living=0,bills=0,personalLoans=0;
  const include=r=>r&&!(typeof ypIsRealHousingRow==='function'&&ypIsRealHousingRow(r));
  (M.budgetRows||[]).filter(include).forEach(r=>{if(isLoan(r))personalLoans+=n(r.amount);else if(isBill(r))bills+=n(r.amount);else living+=n(r.amount);});
  (M.billRows||[]).filter(include).forEach(r=>{if(isLoan(r))personalLoans+=n(r.amount);else bills+=n(r.amount);});

  const apply=!!B.applyCash;
  const has=(label)=>(P.expenses||[]).some(r=>r&&r.label===label);
  const property=n(B.hold)+n(B.rates)+n(B.build);
  const carRun=n(P.carRun);
  const loans=personalLoans+n(M.debt?Math.round(n(M.debt)):0)+(apply?n(B.homeLoans)+n(B.invLoans)+n(P.carRepay):0);
  const propertyCosts=apply?property:0;
  const rentBoard=B.housing==='family'||(apply&&B.housing!=='home'&&B.housing!=='rent'&&!B.lease);
  const targetRent=(apply?n(B.rent):0)+n(B.extraRent)-(rentBoard?n(B.credit):0);
  const prepaid=n(P.prepaid);
  const rentLabel=has('Board')?'Board':'Rent';
  const outgoing=rounded([
   {label:rentLabel,amount:apply?Math.max(0,targetRent-prepaid):0,always:apply&&prepaid>0,hint:apply&&prepaid>0?money(prepaid)+' of '+money(targetRent)+' already paid in advance':''},
   {label:'Living Costs',amount:living},
   {label:'Bills and Car Running Costs',amount:bills+carRun*(apply?1:0)},
   {label:'Loan Repayments',amount:loans},
   {label:'Property Costs',amount:propertyCosts,hint:'Rates, insurance, upkeep and building'}
  ],exp);
  outgoing.forEach(g=>{if(g.label==='Bills and Car Running Costs'){if(!(apply&&carRun>0))g.label='Bills';else if(bills<=0)g.label='Car Running Costs';}});

  const next=t.week+1;
  const inBox=section(parent,'Money Coming In for Week '+next);
  const inRows=incoming.filter(g=>g.rounded!==0);
  inRows.forEach(g=>row(inBox,g.label,money(g.rounded),g.hint));
  if(inRows.length!==1)row(inBox,'Total Coming In',money(inc),'',true,'ypwp-income');

  const outBox=section(parent,'Money Going Out for Week '+next);
  const outRows=outgoing.filter(g=>g.rounded!==0||g.always);
  outRows.forEach(g=>row(outBox,g.label,money(g.rounded),g.hint));
  if(outRows.length!==1)row(outBox,'Total Going Out',money(exp),'',true,'ypwp-expenses');

  const end=section(parent,'Left Over');
  row(end,left>=0?'Added to Your Bank':'Taken from Your Bank',money(Math.abs(left)),'',true,'ypwp-left');
  const note=el('p','','Monthly and yearly costs are spread evenly across each simulation week.');
  note.style.marginTop='12px';
  note.style.fontSize='13px';
  parent.appendChild(note);
 }

 function safe(fn){try{return fn();}catch(err){console.warn('Simulation details',err);return null;}}
 function resetText(s){return 'resets '+shortDate(s.end)+' '+new Date(s.end).getFullYear();}

 function renderSheet(){
  const sheet=document.getElementById('yp-week-sheet'),t=time();
  if(!sheet||!t)return;
  const body=sheet.querySelector('.ypwp-body'),panel=sheet.querySelector('.ypwp-panel');
  const scroll=panel.scrollTop;
  body.replaceChildren();
  shownWeek=t.week;shownRunning=t.running;
  const s=season();shownSeason=s.start;
  const how=section(body,'How It Works');
  how.classList.add('ypwp-copy');
  how.appendChild(el('p','','Your simulation runs for 65 years, from age 15 to 80, over 2.5 real years from when you moved into your first place.'));
  how.appendChild(el('p','','Each simulation week takes about 6½ real hours. Each week, your pay comes in and your rent, living costs, bills and loan repayments go out.'));
  how.appendChild(el('p','',s.running?'On '+longDate(s.end)+', your simulation starts fresh.':'Your simulation starts when you move in. When your 65 years are up, it starts fresh.'));

  const stats=section(body,'Your Stats');
  row(stats,'Current Simulation Week','Week '+t.week);
  row(stats,'Progress',s.percent+'%',s.running&&s.start?'Started '+longDate(s.start):'Starts when you move in',false,'ypwp-progress');
  if(s.running){
   const resetRow=row(stats,'Days Until Reset',daysLeft(s),longDate(s.end),false,'ypwp-days');
   resetRow.querySelector('.ypwp-hint').id='ypwp-reset-date';
  }else row(stats,'Days Until Reset','Starts when you move in');
  if(t.running){
   const when=typeof ypRealClockLabel==='function'?ypRealClockLabel(Date.now()+t.left):new Date(Date.now()+t.left).toLocaleString();
   const nextRow=row(stats,'Next Week','In '+countdown(t.left),when,false,'ypwp-countdown');
   nextRow.querySelector('.ypwp-hint').id='ypwp-start-time';
  }else{
   row(stats,'Next Week','Ready to start','Starts when you choose a place to live');
  }
  row(stats,'Sim Cash',money(G.cash));
  const net=safe(()=>typeof netWorth==='function'?netWorth():null);
  if(net!=null&&Number.isFinite(+net))row(stats,'Sim Net Worth',money(net));
  const income=safe(()=>{const P=ypWeekMoneyParts();return Math.round(n(P.incTot));});
  if(income!=null)row(stats,'Income A Week',money(income));
  const home=safe(()=>typeof ypSimLiving==='function'?ypSimLiving().label:null);
  if(home)row(stats,'Home',home);
  const owned=safe(()=>typeof ypOwnedPropertyBlocks==='function'?(ypOwnedPropertyBlocks().n|0):null);
  if(owned!=null)row(stats,'Properties Owned',String(owned));

  if(t.running){try{finances(body,t);}catch(err){console.warn('Simulation week details',err);}}
  panel.scrollTop=scroll;
 }

 function close(){
  const sheet=document.getElementById('yp-week-sheet');
  if(!sheet)return;
  sheet.remove();
  if(typeof ypSyncDialogScrollLock==='function')ypSyncDialogScrollLock();
  if(pill)try{pill.focus({preventScroll:true});}catch(e){}
 }
 function open(){
  if(document.getElementById('yp-week-sheet'))return;
  if(typeof ypExclusive==='function')ypExclusive('yp-week-sheet');
  const sheet=el('div');
  sheet.id='yp-week-sheet';
  sheet.setAttribute('role','dialog');
  sheet.setAttribute('aria-modal','true');
  sheet.setAttribute('aria-labelledby','yp-week-sheet-title');
  const panel=el('div','ypwp-panel');panel.tabIndex=-1;
  const bar=el('div','ypwp-titlebar');
  const title=el('h2','','Sim Life');title.id='yp-week-sheet-title';
  const x=el('button','ypwp-x','×');x.type='button';x.setAttribute('aria-label','Close');x.addEventListener('click',close);
  bar.append(title,x);
  const done=el('button','ypwp-done','Done');done.type='button';done.addEventListener('click',close);
  sheet.appendChild(panel);
  panel.append(bar);
  const body=el('div','ypwp-body');
  panel.append(body,done);
  sheet.addEventListener('click',e=>{if(e.target===sheet)close();});
  sheet.addEventListener('keydown',e=>{
   if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}
   if(e.key==='Tab'){
    if(e.shiftKey&&document.activeElement===x){e.preventDefault();done.focus();}
    else if(!e.shiftKey&&document.activeElement===done){e.preventDefault();x.focus();}
   }
  });
  document.body.appendChild(sheet);
  renderSheet();
  if(typeof ypSyncDialogScrollLock==='function')ypSyncDialogScrollLock();
  try{panel.focus({preventScroll:true});}catch(e){}
 }

 function fit(){
  if(!pill||pill.hidden)return;
  const line=pill.querySelector('.ypwp-line');
  line.style.fontSize='';
  pill.classList.remove('ypwp-stacked');
  const fits=()=>{
   const range=document.createRange();range.selectNodeContents(line);
   const text=range.getBoundingClientRect(),box=pill.getBoundingClientRect();
   const pad=parseFloat(getComputedStyle(pill).paddingLeft)||0;
   return text.left>=box.left+pad-0.5&&text.right<=box.right-pad+0.5&&line.scrollWidth<=line.clientWidth+1;
  };
  if(fits()&&(window.innerWidth>=700||trackEl.hidden&&window.innerWidth>=400))return;
  pill.classList.add('ypwp-stacked');
 }

 function update(){
  if(!pill)return;
  const t=time();
  pill.hidden=!t;
  if(!t)return;
  if(recordStart()&&typeof save==='function')save();
  const s=season();
  const ending=s.running?resetText(s):'starts when you move in';
  const rest=s.running?' · '+s.percent+'% in':'';
  const text='Sim Life'+rest+' · '+ending;
  const changed=pill.textContent!==text;
  set(weekEl,'Sim Life');
  set(nextEl,rest);
  set(sepEl,' · ');
  set(resetEl,ending);
  if(changed)fit();
  fillEl.style.width=s.ratio*100+'%';
  trackEl.hidden=!s.running;
  trackEl.setAttribute('aria-valuenow',String(s.percent));
  const aria=text+'. Open simulation details';
  if(pill.getAttribute('aria-label')!==aria)pill.setAttribute('aria-label',aria);
  const sheet=document.getElementById('yp-week-sheet');
  if(sheet){
   if(shownWeek!==t.week||shownRunning!==t.running||shownSeason!==season().start)renderSheet();
   else{
    set(document.getElementById('ypwp-countdown'),'In '+countdown(t.left));
    set(document.getElementById('ypwp-progress'),s.percent+'%');
    set(document.getElementById('ypwp-days'),daysLeft(s));
    if(s.running)set(document.getElementById('ypwp-reset-date'),longDate(s.end));
    if(t.running&&typeof ypRealClockLabel==='function')set(document.getElementById('ypwp-start-time'),ypRealClockLabel(Date.now()+t.left));
   }
  }
 }

 function init(){
  if(document.getElementById('yp-week-pill'))return;
  const header=document.querySelector('body > header');
  const bell=header&&header.querySelector('#bell');
  if(!header||!bell)return;
  document.head.appendChild(css);
  pill=el('button','pill');pill.type='button';pill.id='yp-week-pill';
  pill.setAttribute('aria-haspopup','dialog');
  weekEl=el('span','ypwp-week','');nextEl=el('span','ypwp-next','');sepEl=el('span','ypwp-sep',' · ');resetEl=el('span','ypwp-reset','');
  const line=el('span','ypwp-line');line.append(weekEl,nextEl,sepEl,resetEl);
  trackEl=el('span','ypwp-track');trackEl.setAttribute('aria-hidden','true');
  fillEl=el('span','ypwp-fill');trackEl.appendChild(fillEl);
  pill.append(line,trackEl);
  pill.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();open();});
  header.insertBefore(pill,bell);

  /* Let the app's existing dialog handling close and track this sheet. */
  if(typeof ypDialogNodes==='function'){
   const existing=ypDialogNodes;
   ypDialogNodes=function(){
    const nodes=existing.apply(this,arguments);
    const sheet=document.getElementById('yp-week-sheet');
    if(sheet)nodes.push(sheet);
    return nodes;
   };
  }
  new MutationObserver(changes=>{
   if(!document.getElementById('yp-week-sheet'))return;
   for(const change of changes)for(const node of change.addedNodes){
    if(node.nodeType===1&&node.id!=='yp-week-sheet'&&(node.getAttribute('role')==='dialog'||node.getAttribute('role')==='alertdialog'||node.id==='flow')){
     close();return;
    }
   }
  }).observe(document.body,{childList:true});
  update();
  setInterval(update,1000);
  window.addEventListener('resize',fit);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)update();});
  window.addEventListener('pageshow',update);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
