/* Your Plot bills, due dates and notifications (dates125).
   Budget items are copied onto the real-life Bills list and stay in sync with what
   the player entered. Custom bills can be added too. Game costs are not shown in Bills.
   Real-life reminders follow a next due date and how often it repeats. */

const YP_NOTIFY_TYPES={
  billDue:{label:'Bill Due',icon:'bell',col:'#b8410a'},
  regoDue:{label:'Rego Due',icon:'car',col:'#b8410a'},
  expiryDue:{label:'Expiry Due',icon:'bell',col:'#b8410a'},
  incomeDue:{label:'Payment Coming In',icon:'dollar',col:'#164ea3'},
  houseSettling:{label:'House Settling',icon:'key',col:'#0b2545'},
  houseSettled:{label:'House Settled',icon:'key',col:'#f47b20'},
  rentalApproved:{label:'Rental Approved',icon:'dollar',col:'#164ea3'},
  financeApproved:{label:'Finance Approved',icon:'bank',col:'#0b2545'}
};
const YP_NOTIFY_LEADS={
  week:{label:'7 Days Prior',ms:7*86400000},
  '3days':{label:'3 Days Prior',ms:3*86400000},
  day:{label:'1 Day Prior',ms:86400000}
};
/* dates146a: a bill can remind at any mix of lead times. Stored as it.leads (array); it.lead stays the first one. */
function ypBillLeads(it){
  const keys=Object.keys(YP_NOTIFY_LEADS);
  const raw=it&&Array.isArray(it.leads)?it.leads:[it&&YP_NOTIFY_LEADS[it.lead]?it.lead:'week'];
  const out=keys.filter(k=>raw.indexOf(k)>=0);
  return out.length?out:['week'];
}
function ypBillsMigrateLeads(it){
  if(!it||Array.isArray(it.leads))return false;
  const one=YP_NOTIFY_LEADS[it.lead]?it.lead:'week';
  it.leads=[one];
  it.lead=one;
  it.legacyLead=one; /* reminders fired before dates146a used a key without the lead; this lead already counts as sent */
  return true;
}
const YP_BILL_FREQ={
  week:{label:'Weekly',every:'Every Week',weeks:1,unit:'a week'},
  fortnight:{label:'Fortnightly',every:'Every Fortnight',weeks:2,unit:'a fortnight'},
  month:{label:'Monthly',every:'Every Month',weeks:4,unit:'a month'},
  sixmonths:{label:'Every 6 Months',every:'Every 6 Months',weeks:26,unit:'every 6 months'},
  quarter:{label:'Quarterly',every:'Every Quarter',weeks:13,unit:'a quarter'},
  year:{label:'Yearly',every:'Every Year',weeks:52,unit:'a year'}
};
const YP_BILL_FREQ_CHOICES=['week','fortnight','month','sixmonths','year'];
const YP_BILL_EXP_NAMES={
  transport:'Transport and Fuel',rego:'Car Registration (Rego)',carins:'Car Insurance',
  phone:'Phone',internet:'Internet',power:'Electricity',gaswater:'Gas and Water',
  food:'Groceries and Food',fun:'Eating Out and Fun',health:'Health and Medical',
  clothes:'Clothes and Personal',childsupport:'Child Support',
  subs:'Subscriptions',other:'Other'
};

function ypNotifyMoney(n){
  if(typeof ypMoneyText==='function')return ypMoneyText(Math.round(+n||0));
  if(typeof fmt==='function')return fmt(Math.round(+n||0));
  return '$'+Math.round(+n||0).toLocaleString();
}
function ypNotifyEsc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

function ypNotifyState(){
  if(typeof G==='undefined'||!G)return null;
  if(!G.notify||typeof G.notify!=='object')G.notify={};
  const n=G.notify;
  if(!n.prefs||typeof n.prefs!=='object')n.prefs={};
  Object.keys(YP_NOTIFY_TYPES).forEach(k=>{if(typeof n.prefs[k]!=='boolean')n.prefs[k]=true;});
  if(!n.fired||typeof n.fired!=='object')n.fired={};
  if(!n.schedules||typeof n.schedules!=='object')n.schedules={};
  return n;
}
function ypNotifyPrefs(){const n=ypNotifyState();return n?Object.assign({},n.prefs):Object.fromEntries(Object.keys(YP_NOTIFY_TYPES).map(k=>[k,true]));}
function ypNotifyPrefOn(type){const p=ypNotifyPrefs();return p[type]!==false;}
function ypNotifySetPref(type,on){
  const n=ypNotifyState();if(!n||!YP_NOTIFY_TYPES[type])return;
  n.prefs[type]=!!on;
  if(typeof save==='function')save();
  ypNotifySync();
}
function ypNotifyTypeOn(type){return ypNotifyPrefOn(type);}

function ypNotifyPermission(){
  try{
    if(ypNotifyAdapter.kind()==='capacitor')return (ypNotifyState()||{}).native||'default';
    if(typeof Notification==='undefined')return 'unsupported';
    return Notification.permission;
  }catch(e){return 'unsupported';}
}
function ypNotifyWanted(){const n=ypNotifyState();return !!(n&&n.wanted);}
function ypNotifyCanPush(){const p=ypNotifyPermission();return p==='granted'&&ypNotifyWanted();}

/* ----- adapter: web Notification + service worker, or Capacitor when present ----- */
const ypNotifyTimers={};
const ypNotifyAdapter={
  kind(){
    try{
      const C=window.Capacitor;
      if(C&&C.Plugins&&(C.Plugins.LocalNotifications||C.Plugins.PushNotifications))return 'capacitor';
    }catch(e){}
    return 'web';
  },
  async requestPermission(){
    if(this.kind()==='capacitor'){
      const C=window.Capacitor.Plugins;
      const Local=C.LocalNotifications,Push=C.PushNotifications;
      let ok=false;
      try{if(Local&&Local.requestPermissions){const r=await Local.requestPermissions();ok=ok||(r&&(r.display==='granted'||r.receive==='granted'));}}catch(e){}
      try{if(Push&&Push.requestPermissions){const r=await Push.requestPermissions();ok=ok||(r&&r.receive==='granted');}}catch(e){}
      const n=ypNotifyState();if(n)n.native=ok?'granted':'denied';
      return ok?'granted':'denied';
    }
    if(typeof Notification==='undefined')return 'unsupported';
    try{return await Notification.requestPermission();}catch(e){return 'denied';}
  },
  async schedule(id,at,title,body,data){
    const when=+at;
    if(!id||!Number.isFinite(when))return;
    this.cancel(id);
    if(this.kind()==='capacitor'){
      const Local=window.Capacitor.Plugins.LocalNotifications;
      if(!Local||!Local.schedule)return;
      const nid=ypNotifyNativeId(id);
      const atDate=new Date(Math.max(Date.now()+500,when));
      try{
        await Local.schedule({notifications:[{id:nid,title:title||'Your Plot',body:body||'',schedule:{at:atDate,allowWhileIdle:true},extra:Object.assign({ypId:id},data||{})}]});
      }catch(e){}
      return;
    }
    const delay=when-Date.now();
    const fire=()=>ypNotifyShowWeb(title,body,id,data);
    if(delay<=0){fire();return;}
    ypNotifyTimers[id]=setTimeout(fire,Math.min(delay,2147483646));
  },
  cancel(id){
    if(!id)return;
    if(ypNotifyTimers[id]){clearTimeout(ypNotifyTimers[id]);delete ypNotifyTimers[id];}
    if(this.kind()==='capacitor'){
      const Local=window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.LocalNotifications;
      if(Local&&Local.cancel){try{Local.cancel({notifications:[{id:ypNotifyNativeId(id)}]});}catch(e){}}
    }
  }
};
function ypNotifyNativeId(id){
  let h=2166136261;
  const s=String(id);
  for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}
  return (h>>>0)%2147483646+1;
}
async function ypNotifyShowWeb(title,body,tag,data){
  if(!ypNotifyCanPush())return;
  const opts={body:body||'',tag:String(tag||'yp'),data:data||{},icon:undefined};
  try{
    const reg=navigator.serviceWorker&&await navigator.serviceWorker.ready;
    if(reg&&reg.showNotification){await reg.showNotification(title||'Your Plot',opts);return;}
  }catch(e){}
  try{new Notification(title||'Your Plot',opts);}catch(e){}
}
function ypNotifyRegisterWorker(){
  try{
    if(!('serviceWorker' in navigator))return;
    const src=(document.currentScript&&document.currentScript.src)||'';
    const url=src?new URL('yp-sw.js',src).href:'yp-sw.js';
    navigator.serviceWorker.register(url,{scope:new URL('.',url).href}).catch(()=>{});
  }catch(e){}
}

function ypNotifyInApp(type,msg,id,quiet){
  if(!YP_NOTIFY_TYPES[type])type='info';
  if(typeof notify==='function'){
    if(typeof NOTIF_TYPES==='object'&&NOTIF_TYPES&&!NOTIF_TYPES[type]&&YP_NOTIFY_TYPES[type]){
      NOTIF_TYPES[type]={icon:YP_NOTIFY_TYPES[type].icon,col:YP_NOTIFY_TYPES[type].col,label:YP_NOTIFY_TYPES[type].label};
    }
    notify(type,msg,id,quiet);
    return;
  }
  if(typeof toast==='function'&&!quiet)toast(msg);
}
function ypNotifyEvent(type,msg,id,opts){
  opts=opts||{};
  const n=ypNotifyState();
  const key=opts.key||(type+':'+String(id||msg||''));
  if(n&&n.fired[key]&&!opts.repeat)return false;
  if(!ypNotifyTypeOn(type)){if(n&&!opts.repeat)n.fired[key]=1;return false;}
  if(n&&!opts.repeat)n.fired[key]=1;
  ypNotifyInApp(type,msg,id,opts.quiet);
  if(opts.scheduleAt&&ypNotifyCanPush()&&ypNotifyTypeOn(type)){
    ypNotifyAdapter.schedule(type+':'+key,opts.scheduleAt,YP_NOTIFY_TYPES[type].label,msg,{type,id});
  }
  if(typeof save==='function')save();
  return true;
}
function ypNotifySchedule(type,key,at,title,body,id){
  if(!ypNotifyTypeOn(type)||!ypNotifyCanPush())return;
  const when=+at;
  if(!Number.isFinite(when)||when<Date.now()-60000)return;
  const n=ypNotifyState();
  if(n)n.schedules[type+':'+key]={type,key,at:when,title,body,id:id||null};
  ypNotifyAdapter.schedule(type+':'+key,when,title||YP_NOTIFY_TYPES[type].label,body,{type,id});
}
function ypNotifyCancel(type,key){
  const id=type+':'+key;
  ypNotifyAdapter.cancel(id);
  const n=ypNotifyState();
  if(n&&n.schedules)delete n.schedules[id];
}

/* ----- Bills data ----- */
function ypBillsIsGame(it){
  return !!(it&&(it.source==='game'||String(it.id||'').indexOf('game:')===0));
}
/* dates158: money coming in (Oz Gov Payments, Child Support, Other Income) uses the same reminder records and engine as bills, with its own wording. These records stay out of the bill lists (see ypBillsRealList). */
function ypBillsIsIncome(it){
  return !!(it&&(it.source==='income'||String(it.id||'').indexOf('inc:')===0));
}
function ypBillsRemindText(it,label){
  const name=(typeof ypTitleCase==='function'?ypTitleCase(it&&it.name):String((it&&it.name)||''))||'Payment';
  const when=String(label||'').replace(/,?\s*\d{4}\s*$/,'').trim();
  return ypBillsIsIncome(it)?(name+' Comes In '+when):(name+' Is Due '+when);
}
function ypBillParseDate(iso){
  const m=String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if(!m)return null;
  const d=new Date(+m[1],+m[2]-1,+m[3],12,0,0,0);
  if(d.getFullYear()!==+m[1]||d.getMonth()!==(+m[2]-1)||d.getDate()!==+m[3])return null;
  return d;
}
function ypBillFormatDate(d){
  if(!d||!Number.isFinite(+d))return '';
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
}
function ypBillDateLabel(iso){
  const d=ypBillParseDate(iso);
  if(!d)return '';
  if(typeof ypRealDateLabel==='function')return ypRealDateLabel(+d);
  return d.toLocaleDateString('en-AU',{weekday:'short',day:'numeric',month:'short',year:'numeric'});
}
function ypBillOrdinalDay(n){
  n=n|0;
  const v=n%100;
  const suf=(v>=11&&v<=13)?'th':(n%10===1?'st':n%10===2?'nd':n%10===3?'rd':'th');
  return n+suf;
}
function ypBillWeekDateText(iso){
  const d=typeof ypBillParseDate==='function'?ypBillParseDate(iso):null;
  if(!d)return '';
  const days=(typeof YP_DAYS!=='undefined'&&YP_DAYS)||['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const months=(typeof YP_MONTHS!=='undefined'&&YP_MONTHS)||['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return days[d.getDay()]+' '+ypBillOrdinalDay(d.getDate())+' '+months[d.getMonth()];
}
function ypBillHasAmount(it){
  return !!(it&&it.amount!=null&&it.amount!==''&&+it.amount>0);
}
function ypBillWeekAmountText(it){
  if(!ypBillHasAmount(it))return 'Not Set';
  return typeof ypNotifyMoney==='function'?ypNotifyMoney(it.amount):(typeof ypMoneyText==='function'?ypMoneyText(Math.round(+it.amount)):('$'+Math.round(+it.amount)));
}
function ypBillWeekWhenText(it){
  it=it||{};
  const iso=it.showDate||it.thisWeekDate||it.dueDate;
  const when=ypBillWeekDateText(iso);
  const bits=[];
  if(it.overdue)bits.push('Overdue');
  if(when)bits.push(when);
  return bits.join(' ');
}
function ypBillWeekRightText(it){
  it=it||{};
  const when=ypBillWeekWhenText(it);
  const amt=ypBillWeekAmountText(it);
  return (when?(when+' '):'')+amt;
}

function ypBillLastDay(year,month){
  return new Date(+year, +month+1, 0).getDate();
}
function ypBillDueDay(iso,dueDay){
  const d=ypBillParseDate(iso);
  const n=+dueDay;
  if(n>=1&&n<=31)return n|0;
  return d?d.getDate():0;
}
function ypBillAddPeriod(iso,freq,dueDay){return ypBillShiftPeriod(iso,freq,dueDay,1);}
function ypBrisbaneYmd(ms){
  try{
    const s=new Intl.DateTimeFormat('en-CA',{timeZone:'Australia/Brisbane',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(Number.isFinite(+ms)?+ms:Date.now()));
    if(/^\d{4}-\d{2}-\d{2}$/.test(s))return s;
  }catch(e){}
  return ypBillFormatDate(new Date(Number.isFinite(+ms)?+ms:Date.now()));
}
function ypBrisbaneWeekBounds(ms){
  const today=ypBrisbaneYmd(ms);
  const noon=Date.parse(today+'T12:00:00+10:00');
  const wd=Number.isFinite(noon)?new Date(noon).getUTCDay():new Date().getDay();
  const back=wd===0?6:wd-1;
  const mon=noon-back*86400000;
  const sun=mon+6*86400000;
  return {today,start:ypBrisbaneYmd(mon),end:ypBrisbaneYmd(sun)};
}
function ypBillShiftPeriod(iso,freq,dueDay,steps){
  steps=(steps==null?1:steps)|0;
  const d=ypBillParseDate(iso);
  if(!d||!steps)return d?ypBillFormatDate(d):'';
  const day=ypBillDueDay(iso,dueDay);
  if(freq==='week'){d.setDate(d.getDate()+7*steps);return ypBillFormatDate(d);}
  if(freq==='fortnight'){d.setDate(d.getDate()+14*steps);return ypBillFormatDate(d);}
  let months=0;
  if(freq==='month')months=1;
  else if(freq==='sixmonths')months=6;
  else if(freq==='quarter')months=3;
  else if(freq==='year')months=12;
  else {d.setDate(d.getDate()+7*steps);return ypBillFormatDate(d);}
  const total=d.getFullYear()*12+d.getMonth()+months*steps;
  const year=Math.floor(total/12);
  const month=((total%12)+12)%12;
  const dim=ypBillLastDay(year,month);
  const use=day>0?Math.min(day,dim):Math.min(d.getDate(),dim);
  return ypBillFormatDate(new Date(year,month,use,12,0,0,0));
}
function ypBillDueWall(iso){
  const d=ypBillParseDate(iso);
  return d?+d:NaN;
}
function ypBillsStore(){
  if(typeof G==='undefined'||!G)return null;
  if(!G.bills||typeof G.bills!=='object')G.bills={v:4,items:{},seq:0,paid:{}};
  if(!G.bills.items||typeof G.bills.items!=='object')G.bills.items={};
  if(!G.bills.paid||typeof G.bills.paid!=='object')G.bills.paid={};
  if((G.bills.v|0)<3){
    if(ypBillsMigrate(G.bills))G.bills.v=3;
  }
  if((G.bills.v|0)<4)ypBillsMigratePaid(G.bills);
  Object.values(G.bills.items).forEach(it=>{if(it&&!ypBillsIsGame(it))ypBillsMigrateLeads(it);});
  if(!ypBillParseDate(G.bills.trackFrom)){
    const b=typeof ypBrisbaneWeekBounds==='function'?ypBrisbaneWeekBounds(Date.now()):null;
    G.bills.trackFrom=(b&&b.start)||(typeof ypBrisbaneYmd==='function'?ypBrisbaneYmd(Date.now()):'');
  }
  return G.bills;
}
function ypBillsMigratePaid(store){
  if(!store)return;
  if(!store.paid||typeof store.paid!=='object')store.paid={};
  const b=typeof ypBrisbaneWeekBounds==='function'?ypBrisbaneWeekBounds(Date.now()):null;
  if(!ypBillParseDate(store.trackFrom))store.trackFrom=(b&&b.start)||(typeof ypBrisbaneYmd==='function'?ypBrisbaneYmd(Date.now()):'');
  Object.values(store.items||{}).forEach(it=>{
    if(it&&!ypBillParseDate(it.since))it.since=store.trackFrom;
  });
  store.v=4;
}
function ypBillsDefaultFreq(it){
  if(it&&YP_BILL_FREQ[it.freq])return it.freq;
  if(it&&it.source==='expense'){
    const k=String(it.id||'').replace(/^exp:/,'');
    const ex=(typeof G!=='undefined'&&G&&G.income&&G.income.ex)||null;
    if(ex&&ex.v===2&&Array.isArray(ex.groups)){
      for(const g of ex.groups){
        const hit=(g.items||[]).find(x=>x&&(x.billKey===k||x.id===k));
        if(hit)return YP_BILL_FREQ[hit.period]?hit.period:'week';
      }
      return 'week';
    }
    if(ex&&ex.yearly&&ex.yearly[k])return 'year';
    const f=ex&&ex.freq;
    if(f==='week'||f==='weekly')return 'week';
    if(f==='fortnight'||f==='fortnightly')return 'fortnight';
    if(f==='month'||f==='monthly')return 'month';
    if(f==='year'||f==='yearly'||f==='annual')return 'year';
    return 'month';
  }
  if(ypBillsIsGame(it))return 'year';
  return 'month';
}
function ypBillsMigrate(store){
  if(!store||!store.items)return true;
  let ready=true;
  const v=store.v|0;
  Object.values(store.items).forEach(it=>{
    if(!it)return;
    if(v<2&&!ypBillsIsGame(it)&&!ypBillParseDate(it.dueDate)&&it.dueWeek!=null&&Number.isFinite(+it.dueWeek)){
      const iso=ypBillDateFromWeek(+it.dueWeek);
      if(iso)it.dueDate=iso;
      else ready=false;
    }
    it.freq=ypBillsDefaultFreq(it);
    const d=ypBillParseDate(it.dueDate);
    const n=+it.dueDay;
    if(d&&!(n>=1&&n<=31))it.dueDay=d.getDate();
  });
  return ready;
}
function ypBillsFreqOfExpense(k,ex){
  if(ex&&ex.yearly&&ex.yearly[k])return 'year';
  const f=ex&&ex.freq;
  if(f==='week'||f==='weekly')return 'week';
  if(f==='fortnight'||f==='fortnightly')return 'fortnight';
  if(f==='month'||f==='monthly')return 'month';
  if(f==='year'||f==='yearly'||f==='annual')return 'year';
  return 'week';
}
function ypBillsExpenseAmount(k,ex,freq){
  if(!ex||!ex.items||ex.items[k]==null)return 0;
  const raw=+ex.items[k]||0;
  const from=ex.yearly&&ex.yearly[k]?'year':ypBillsFreqOfExpense(k,Object.assign({},ex,{yearly:{}}));
  const a=raw,src=YP_BILL_FREQ[from]?from:'week',dst=YP_BILL_FREQ[freq]?freq:src;
  if(src===dst)return Math.round(a);
  return Math.round(a*YP_BILL_FREQ[src].weeks/YP_BILL_FREQ[dst].weeks);
}
function ypBillsUpsert(item,opts){
  const store=ypBillsStore();if(!store||!item||!item.id)return null;
  const prev=store.items[item.id]||{};
  const next=Object.assign({},prev);
  next.id=item.id;
  if(item.source)next.source=item.source;
  if(item.kind)next.kind=item.kind;
  if(item.name)next.name=item.name;
  if(item.amount!=null&&!(opts&&opts.keepAmount))next.amount=Math.max(0,Math.round(+item.amount||0));
  if(item.freq&&YP_BILL_FREQ[item.freq]&&!(opts&&opts.keepFreq&&prev.freq))next.freq=item.freq;
  if(!YP_BILL_FREQ[next.freq])next.freq=item.freq&&YP_BILL_FREQ[item.freq]?item.freq:'month';
  if(item.carId)next.carId=item.carId;
  if(item.notifyType)next.notifyType=item.notifyType;
  if(item.autoDue&&next.dueWeek==null&&Number.isFinite(+item.dueWeek))next.dueWeek=+item.dueWeek|0;
  if('dueDate' in item&&!(opts&&opts.keepDate))next.dueDate=ypBillParseDate(item.dueDate)?item.dueDate:null;
  if(typeof next.remind!=='boolean')next.remind=!!prev.remind;
  if(!YP_NOTIFY_LEADS[next.lead])next.lead=prev.lead&&YP_NOTIFY_LEADS[prev.lead]?prev.lead:'week';
  if(!Array.isArray(next.leads))next.leads=Array.isArray(prev.leads)?prev.leads.slice():[next.lead];
  if(typeof next.asked!=='boolean')next.asked=!!prev.asked;
  if(next.choice!=='yes'&&next.choice!=='no')next.choice=prev.choice==='yes'||prev.choice==='no'?prev.choice:null;
  if(ypBillParseDate(item.since))next.since=item.since;
  if(!ypBillParseDate(next.since)){
    const today=typeof ypBrisbaneYmd==='function'?ypBrisbaneYmd(Date.now()):ypBillFormatDate(new Date());
    const floor=ypBillParseDate(store.trackFrom)?store.trackFrom:today;
    let since=today;
    if(ypBillParseDate(next.dueDate)&&next.dueDate<today)since=next.dueDate;
    if(ypBillParseDate(next.lastDueDate)&&next.lastDueDate<since)since=next.lastDueDate;
    if(since<floor)since=floor;
    next.since=since;
  }
  store.items[item.id]=next;
  return next;
}
function ypBillsSyncFromExpenses(){
  const store=ypBillsStore();if(!store)return;
  const ex=(typeof ypBudgetEnsureEx==='function'&&typeof G!=='undefined'&&G)?ypBudgetEnsureEx(G):((typeof G!=='undefined'&&G&&G.income&&G.income.ex)||null);
  if(ex&&ex.v===2&&Array.isArray(ex.groups)&&typeof ypBudgetActiveItems==='function'){
    const list=ypBudgetActiveItems(ex);
    const liveIds=new Set();
    list.forEach(it=>{
      const id='exp:'+it.billKey;
      liveIds.add(id);
      const prev=store.items[id];
      const raw=Math.max(0,+it.amount||0);
      if(!(raw>0)&&!prev)return;
      /* dates146a: Budget is the one amount source. The bill keeps its own repeat (older saves) unless the Budget
         item now repeats on a longer period; its amount is the Budget weekly figure per that repeat. */
      const per=YP_BILL_FREQ[it.period]?it.period:'week';
      const freq=(per!=='week'&&per!=='year')?per:(prev&&YP_BILL_FREQ[prev.freq]?prev.freq:per);
      const perYear={week:52,fortnight:26,month:12,quarter:4,sixmonths:2,year:1};
      const amt=freq===per?Math.round(raw):Math.round((+it.weekly||0)*52/(perYear[freq]||52));
      const name=it.billName||it.name||it.id;
      const rec=ypBillsUpsert({id,source:'expense',kind:'bill',name,amount:amt,freq,notifyType:'billDue'});
      if(rec){delete rec.amountUser;if(it.isSavings)rec.savings=1;else delete rec.savings;}
    });
    Object.keys(store.items).forEach(id=>{
      if(id.indexOf('exp:')===0&&!liveIds.has(id)){
        try{ypBillsClearNotify(store.items[id]);}catch(e){}
        try{ypBillsClearPaid(id);}catch(e){}
        delete store.items[id];
      }
    });
    return;
  }
  const items=ex&&ex.items||{};
  const cats=(typeof EXP13!=='undefined'&&Array.isArray(EXP13))?EXP13:Object.keys(YP_BILL_EXP_NAMES).map(k=>[k]);
  cats.forEach(row=>{
    const k=row[0];
    const amt=Math.max(0,Math.round(+items[k]||0));
    const id='exp:'+k;
    const prev=store.items[id];
    const freq=ypBillsFreqOfExpense(k,ex);
    const name=YP_BILL_EXP_NAMES[k]||row[2]||k;
    ypBillsUpsert({id,source:'expense',kind:'bill',name,amount:amt,freq,notifyType:'billDue'},{keepFreq:true,keepAmount:!!(prev&&prev.amountUser)});
  });
}
function ypBillsSyncFromCars(){
  const store=ypBillsStore();if(!store)return;
  const cars=(typeof ypCarOwned==='function'?ypCarOwned():((typeof G!=='undefined'&&G&&G.vehicles)||[])).filter(v=>v&&(typeof ypCarIsHandedOver!=='function'||ypCarIsHandedOver(v)||v.handedOver||v.status==='owned'));
  const live=new Set();
  cars.forEach(car=>{
    if(!car||!car.id)return;
    let costs=null;
    try{costs=typeof ypCarRunningCosts==='function'?ypCarRunningCosts(car):null;}catch(e){}
    const title=(typeof ypCarTitle==='function'?ypCarTitle(car):'')||'Your Car';
    const week=Number.isFinite(+car.handedWeek)?+car.handedWeek:(Number.isFinite(+car.boughtWeek)?+car.boughtWeek:(typeof G!=='undefined'&&G?G.week|0:0));
    const regoWk=costs?+costs.rego||0:(typeof YP_CAR_REGO_WK==='number'?YP_CAR_REGO_WK:17);
    const insWk=costs?+costs.insurance||0:0;
    const regoId='game:rego:'+car.id;
    const insId='game:ins:'+car.id;
    const existing=store.items[regoId];
    ypBillsUpsert({
      id:regoId,source:'game',kind:'rego',name:'Car Rego · '+title,
      amount:Math.round(regoWk*52),freq:'year',carId:car.id,notifyType:'regoDue',
      autoDue:true,dueWeek:existing&&existing.dueWeek!=null?existing.dueWeek:(week+52)
    },{keepFreq:!!(existing&&(existing.freq||existing.dueWeek!=null||existing.dueDate||existing.freqUser))});
    live.add(regoId);
    if(insWk>0){
      const prev=store.items[insId];
      ypBillsUpsert({
        id:insId,source:'game',kind:'insurance',name:'Car Insurance · '+title,
        amount:Math.round(insWk*52),freq:'year',carId:car.id,notifyType:'billDue',
        autoDue:true,dueWeek:prev&&prev.dueWeek!=null?prev.dueWeek:(week+52)
      },{keepFreq:!!(prev&&(prev.freq||prev.dueWeek!=null||prev.dueDate||prev.freqUser))});
      live.add(insId);
    }
  });
  Object.keys(store.items).forEach(id=>{
    if(id.indexOf('game:rego:')===0||id.indexOf('game:ins:')===0){
      if(!live.has(id)&&store.items[id].source==='game'&&!store.items[id].remind&&store.items[id].choice!=='yes'){
        /* keep if they already set a date or reminder; drop leftover of a sold/missing car with no setup */
        if(store.items[id].dueWeek==null)delete store.items[id];
      }
    }
  });
}
function ypBillsClearGameReminders(){
  const store=ypBillsStore();if(!store||!store.items)return;
  let changed=false;
  Object.values(store.items).forEach(it=>{
    if(!ypBillsIsGame(it))return;
    const type=it.notifyType&&YP_NOTIFY_TYPES[it.notifyType]?it.notifyType:(it.kind==='rego'?'regoDue':'billDue');
    try{ypNotifyCancel(type,it.id);}catch(e){}
    if(it.remind||it.choice==='yes'||!it.asked){
      it.remind=false;
      it.asked=true;
      if(it.choice==='yes'||it.choice==null)it.choice='no';
      changed=true;
    }
  });
  if(changed&&typeof save==='function')save();
}
function ypBillsEnsure(){
  if(!ypBillsStore())return [];
  ypNotifyState();
  ypBillsSyncFromExpenses();
  ypBillsSyncFromCars();
  ypBillsClearGameReminders();
  ypIncomeRemindersPrune();
  ypBillsRollDues();
  return ypBillsList();
}
/* A reminder for money coming in only lives while that payment is still on Real Life Income. */
function ypIncomeReminderStillOn(it){
  const inc=(typeof G!=='undefined'&&G&&G.income)||{};
  const pid=String((it&&it.id)||'').replace(/^inc:/,'');
  if(!pid)return false;
  if(pid==='child-support')return +inc.childSupport>0;
  const ids=new Set((Array.isArray(inc.payments)?inc.payments:[]).map(p=>p&&String(p.id)));
  if(ids.has(pid))return true;
  const rows=inc.rows;
  if(rows){
    if(rows.pay&&rows.pay[pid])return true;
    const lists=[].concat(rows.own||[],rows.oth||[]);
    if(lists.some(x=>x&&String(x.id)===pid))return true;
    return false;
  }
  try{if(typeof incomePayCat==='function'&&incomePayCat(pid))return false;}catch(e){}
  return true;
}
function ypIncomeRemindersPrune(){
  const store=ypBillsStore();if(!store||!store.items)return;
  let changed=false;
  Object.keys(store.items).forEach(id=>{
    const it=store.items[id];
    if(!ypBillsIsIncome(it))return;
    if(ypIncomeReminderStillOn(it))return;
    try{ypBillsClearNotify(it);}catch(e){}
    delete store.items[id];changed=true;
  });
  if(changed&&typeof save==='function')save();
}
/* Replace the income reminders with the ones chosen on Choose Your Income. rows: [{id,name,amount,freq,dueDate,remind,leads}] */
function ypIncomeRemindersSet(rows){
  const store=ypBillsStore();if(!store)return 0;
  Object.keys(store.items).forEach(id=>{
    const it=store.items[id];
    if(!ypBillsIsIncome(it))return;
    try{ypBillsClearNotify(it);}catch(e){}
    delete store.items[id];
  });
  let on=0;
  (Array.isArray(rows)?rows:[]).forEach(r=>{
    if(!r||!r.id||!r.name)return;
    const dueDate=ypBillParseDate(r.dueDate)?r.dueDate:null;
    if(!dueDate&&!r.remind)return;
    const rec=ypBillsUpsert({id:'inc:'+r.id,source:'income',kind:'income',name:String(r.name),amount:r.amount,freq:r.freq,dueDate,notifyType:'incomeDue'});
    if(!rec)return;
    const d=ypBillParseDate(dueDate);
    rec.dueDay=d?d.getDate():null;
    rec.remind=!!(r.remind&&dueDate);
    rec.asked=true;
    rec.choice=rec.remind?'yes':'no';
    const leads=Array.isArray(r.leads)?r.leads.filter(k=>YP_NOTIFY_LEADS[k]):[];
    rec.leads=leads.length?leads:['week'];
    rec.lead=rec.leads[0];
    if(rec.remind)on++;
  });
  if(typeof save==='function')save();
  if(typeof ypSyncFeed==='function')ypSyncFeed();
  return on;
}
function ypBillsRollDues(){
  const store=ypBillsStore();if(!store)return;
  const week=(typeof G!=='undefined'&&G)?(G.week|0):0;
  const today=typeof ypBrisbaneYmd==='function'?ypBrisbaneYmd(Date.now()):ypBillFormatDate(new Date());
  let changed=false;
  Object.values(store.items).forEach(it=>{
    if(!it)return;
    if(ypBillsIsGame(it)&&it.dueWeek!=null&&Number.isFinite(+it.dueWeek)){
      const step=(YP_BILL_FREQ[it.freq]||YP_BILL_FREQ.year).weeks;
      let w=+it.dueWeek|0;
      if(step>0){
        while(w<week){w+=step;changed=true;}
        if(w!==(+it.dueWeek|0))it.dueWeek=w;
      }
    }
    if(!ypBillParseDate(it.dueDate))return;
    let iso=it.dueDate,guard=0;
    const freq=YP_BILL_FREQ[it.freq]?it.freq:'month';
    const dueDay=ypBillDueDay(iso,it.dueDay);
    if(dueDay&&!(+it.dueDay>=1&&+it.dueDay<=31))it.dueDay=dueDay;
    let last=ypBillParseDate(it.lastDueDate)?it.lastDueDate:'';
    while(iso<today&&guard++<240){
      if(it.remind)ypBillsFireOccurrence(it,iso,true);
      const next=ypBillAddPeriod(iso,freq,dueDay||it.dueDay);
      if(!next||next<=iso)break;
      last=iso;
      iso=next;changed=true;
    }
    if(last&&last!==it.lastDueDate){it.lastDueDate=last;changed=true;}
    if(iso!==it.dueDate)it.dueDate=iso;
  });
  if(changed&&typeof save==='function')save();
}
function ypBillsNextWeek(it,week){
  if(!it||it.dueWeek==null||!Number.isFinite(+it.dueWeek))return NaN;
  const now=Number.isFinite(+week)?+week:(typeof G!=='undefined'&&G?G.week|0:0);
  const step=(YP_BILL_FREQ[it.freq]||YP_BILL_FREQ.year).weeks;
  let w=+it.dueWeek|0;
  if(step>0){while(w<now)w+=step;}
  return w;
}
function ypBillsList(){
  const store=ypBillsStore();if(!store)return [];
  const week=(typeof G!=='undefined'&&G)?(G.week|0):0;
  const list=Object.values(store.items).filter(Boolean).map(it=>{
    const row=Object.assign({},it);
    if(ypBillsIsGame(it))row.nextWeek=ypBillsNextWeek(it,week);
    else row.nextWeek=NaN;
    return row;
  });
  list.sort((a,b)=>{
    const ag=ypBillsIsGame(a),bg=ypBillsIsGame(b);
    if(ag!==bg)return ag?1:-1;
    const an=Number.isFinite(a.nextWeek),bn=Number.isFinite(b.nextWeek);
    if(an&&bn&&a.nextWeek!==b.nextWeek)return a.nextWeek-b.nextWeek;
    if(an&&!bn)return -1;
    if(!an&&bn)return 1;
    const ad=a.dueDate||'',bd=b.dueDate||'';
    if(ad&&bd&&ad!==bd)return ad<bd?-1:1;
    if(ad&&!bd)return -1;
    if(!ad&&bd)return 1;
    return String(a.name||'').localeCompare(String(b.name||''));
  });
  return list;
}
/* Budget Savings lines are not bills: kept for their dates, but never listed, processed or reminded as bills. */
function ypBillsIsSavings(it){return !!(it&&it.savings);}
function ypBillsSavingsList(){return ypBillsList().filter(it=>ypBillsIsSavings(it)&&+it.amount>0);}
function ypBillsRealList(){
  const ex=(typeof G!=='undefined'&&G&&G.income&&G.income.ex)||null;
  const cats=(ex&&ex.v===2&&typeof ypBudgetActiveItems==='function')?ypBudgetActiveItems(ex).map(it=>it.billKey):((typeof EXP13!=='undefined'&&Array.isArray(EXP13))?EXP13.map(r=>r[0]):Object.keys(YP_BILL_EXP_NAMES));
  const order=new Map(cats.map((k,i)=>['exp:'+k,i]));
  const real=ypBillsList().filter(it=>!ypBillsIsGame(it)&&!ypBillsIsIncome(it)&&!ypBillsIsSavings(it));
  real.sort((a,b)=>{
    const ae=a.source==='expense',be=b.source==='expense';
    if(ae&&be){
      const ia=order.has(a.id)?order.get(a.id):999,ib=order.has(b.id)?order.get(b.id):999;
      if(ia!==ib)return ia-ib;
    }
    if(ae!==be)return ae?-1:1;
    const ad=a.dueDate||'',bd=b.dueDate||'';
    if(ad&&bd&&ad!==bd)return ad<bd?-1:1;
    return String(a.name||'').localeCompare(String(b.name||''));
  });
  return real;
}
function ypBillsGameList(){return ypBillsList().filter(ypBillsIsGame);}
function ypBillsGet(id){const s=ypBillsStore();return s&&s.items[id]||null;}
function ypBillsSave(){if(typeof save==='function')save();ypBillsRefreshOpen();ypNotifySync();{const feed=document.getElementById('yp-feed');if(feed)delete feed.dataset.key;}if(typeof ypSyncFeed==='function')ypSyncFeed();if(typeof hud==='function')hud();}

function ypBillsDueLabel(it){
  if(ypBillParseDate(it&&it.dueDate))return 'Next Due Date: '+(ypBillDateLabel(it.dueDate)||it.dueDate);
  if(ypBillsIsGame(it)){
    const w=ypBillsNextWeek(it);
    if(!Number.isFinite(w))return 'Next Due Date: Not Set';
    const weekLab=typeof ypGameWeekLabel==='function'?ypGameWeekLabel(w):('Week '+w);
    let real='';
    try{
      if(typeof ypWallAt==='function'&&typeof CFG!=='undefined'&&CFG){
        const wall=ypWallAt(w*CFG.weekMs);
        if(typeof ypRealDateLabel==='function')real=ypRealDateLabel(wall);
      }
    }catch(e){}
    return real?('Next Due Date: '+weekLab+' · '+real):('Next Due Date: '+weekLab);
  }
  return 'Next Due Date: Not Set';
}
function ypBillsAmountFreq(it){
  if(ypBillsIsGame(it))return 'year';
  return (it&&YP_BILL_FREQ[it.freq])?it.freq:'month';
}
function ypBillsAmountText(it){
  const freq=YP_BILL_FREQ[ypBillsAmountFreq(it)]||YP_BILL_FREQ.month;
  return ypNotifyMoney(it&&it.amount)+' '+freq.unit;
}
function ypBillsWeekLabel(){
  ypBillsEnsure();
  const dated=ypBillsRealList().filter(it=>ypBillParseDate(it.dueDate));
  if(!dated.length)return 'Set Up Bills';
  dated.sort((a,b)=>String(a.dueDate).localeCompare(String(b.dueDate)));
  const next=dated[0];
  const when=ypBillDateLabel(next.dueDate)||next.dueDate;
  const name=String(next.name||'Bill').split(' · ')[0];
  return name+' · '+when;
}
function ypBillLastOccurrence(it,today){
  if(!it)return '';
  const freq=YP_BILL_FREQ[it.freq]?it.freq:'month';
  const next=ypBillParseDate(it.dueDate)?it.dueDate:'';
  if(ypBillParseDate(it.lastDueDate)&&(!next||it.lastDueDate<next))return it.lastDueDate;
  if(!next)return '';
  today=today||((typeof ypBrisbaneYmd==='function'?ypBrisbaneYmd(Date.now()):ypBillFormatDate(new Date())));
  if(next<today)return next;
  const prev=ypBillShiftPeriod(next,freq,it.dueDay,-1);
  return (prev&&prev<next)?prev:'';
}
function ypBillsPaidKey(id,iso){return String(id||'')+'|'+String(iso||'');}
function ypBillsPaidMap(){const s=ypBillsStore();if(!s)return null;if(!s.paid||typeof s.paid!=='object')s.paid={};return s.paid;}
function ypBillsTrackFrom(){const s=ypBillsStore();return s&&ypBillParseDate(s.trackFrom)?s.trackFrom:'';}
function ypBillsIsPaid(id,iso){const paid=ypBillsPaidMap();return !!(paid&&iso&&paid[ypBillsPaidKey(id,iso)]);}
function ypBillsPaidInfo(id,iso){const paid=ypBillsPaidMap();return (paid&&iso&&paid[ypBillsPaidKey(id,iso)])||null;}
function ypBillsOccurrencesInRange(it,from,to){
  if(!it||ypBillsIsGame(it)||!ypBillParseDate(it.dueDate))return [];
  const freq=YP_BILL_FREQ[it.freq]?it.freq:'month';
  const dueDay=ypBillDueDay(it.dueDate,it.dueDay);
  if(ypBillParseDate(it.since)&&(!from||it.since>from))from=it.since;
  const today=typeof ypBrisbaneYmd==='function'?ypBrisbaneYmd(Date.now()):ypBillFormatDate(new Date());
  const out=[];const seen=new Set();
  const add=iso=>{
    if(!ypBillParseDate(iso))return;
    if(from&&iso<from)return;
    if(to&&iso>to)return;
    if(seen.has(iso))return;
    seen.add(iso);out.push(iso);
  };
  add(it.dueDate);
  let iso=it.dueDate,guard=0;
  while(iso&&guard++<240){
    const prev=ypBillShiftPeriod(iso,freq,dueDay,-1);
    if(!prev||prev>=iso)break;
    if(from&&prev<from)break;
    iso=prev;
    if(iso>=today)continue;
    add(iso);
  }
  iso=it.dueDate;guard=0;
  while(iso&&guard++<240){
    if(to&&iso>to)break;
    const next=ypBillAddPeriod(iso,freq,dueDay);
    if(!next||next<=iso)break;
    add(next);
    iso=next;
  }
  out.sort();
  return out;
}
function ypBillsOccRow(it,iso,today){
  const paid=ypBillsIsPaid(it.id,iso);
  return Object.assign({},it,{occDate:iso,showDate:iso,thisWeekDate:iso,paid:paid,overdue:!!(iso&&today&&iso<today&&!paid)});
}
function ypBillsOverdueOccurrences(){
  ypBillsEnsure();
  const today=typeof ypBrisbaneYmd==='function'?ypBrisbaneYmd(Date.now()):ypBillFormatDate(new Date());
  const from=ypBillsTrackFrom()||today;
  const rows=[];
  ypBillsRealList().forEach(it=>{
    ypBillsOccurrencesInRange(it,from,today).forEach(iso=>{
      if(iso<today&&!ypBillsIsPaid(it.id,iso))rows.push(ypBillsOccRow(it,iso,today));
    });
  });
  rows.sort((a,b)=>String(a.occDate||'').localeCompare(String(b.occDate||''))||String(a.name||'').localeCompare(String(b.name||'')));
  return rows;
}
function ypBillsThisWeekOccurrences(){
  ypBillsEnsure();
  const b=typeof ypBrisbaneWeekBounds==='function'?ypBrisbaneWeekBounds(Date.now()):null;
  if(!b)return [];
  const rows=[];
  ypBillsRealList().forEach(it=>{
    ypBillsOccurrencesInRange(it,b.start,b.end).forEach(iso=>{
      if(iso>=b.today)rows.push(ypBillsOccRow(it,iso,b.today));
    });
  });
  /* Bills with no Next Payment date count as due this week (savings stay out, as they are not in ypBillsRealList). */
  ypBillsRealList().forEach(it=>{
    if(ypBillParseDate(it.dueDate)||!(+it.amount>0))return;
    const row=ypBillsOccRow(it,b.end,b.today);
    row.noDue=true;row.overdue=false;
    rows.push(row);
  });
  rows.sort((a,b)=>String(a.occDate||'').localeCompare(String(b.occDate||''))||String(a.name||'').localeCompare(String(b.name||'')));
  return rows;
}
/* "No Due Date" link shown where a bill's due date normally is; opens that bill's Edit Item sheet. */
function ypBillsNoDueLink(it,cls){
  const a=document.createElement('a');
  a.href='#';a.className=cls+' yp-bill-nodate';a.textContent='No due date';
  a.style.color='#1557c0';a.style.textDecoration='none';a.style.cursor='pointer';
  a.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(typeof ypBudgetOpenBill==='function')ypBudgetOpenBill(it&&it.id);});
  return a;
}
function ypBillsIncomeList(){
  const list=ypBillsList().filter(it=>ypBillsIsIncome(it)&&ypBillParseDate(it.dueDate));
  list.sort((a,b)=>{
    const ad=a.dueDate||'',bd=b.dueDate||'';
    if(ad&&bd&&ad!==bd)return ad<bd?-1:1;
    return String(a.name||'').localeCompare(String(b.name||''));
  });
  return list;
}
function ypBillsIncomeThisWeekOccurrences(){
  ypBillsEnsure();
  const b=typeof ypBrisbaneWeekBounds==='function'?ypBrisbaneWeekBounds(Date.now()):null;
  if(!b)return [];
  const rows=[];
  ypBillsIncomeList().forEach(it=>{
    ypBillsOccurrencesInRange(it,b.start,b.end).forEach(iso=>{
      if(iso>=b.today)rows.push(ypBillsOccRow(it,iso,b.today));
    });
  });
  rows.sort((a,b)=>String(a.occDate||'').localeCompare(String(b.occDate||''))||String(a.name||'').localeCompare(String(b.name||'')));
  return rows;
}

function ypBillsWeekRangeLabel(start,end){
  const a=ypBillParseDate(start),c=ypBillParseDate(end);
  if(!a||!c)return '';
  const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const d1=a.getDate(),d2=c.getDate(),m1=months[a.getMonth()],m2=months[c.getMonth()];
  if(m1===m2)return d1+'–'+d2+' '+m1;
  return d1+' '+m1+'–'+d2+' '+m2;
}
function ypBillsHistoryWeeks(){
  ypBillsEnsure();
  const today=typeof ypBrisbaneYmd==='function'?ypBrisbaneYmd(Date.now()):ypBillFormatDate(new Date());
  const from=ypBillsTrackFrom()||today;
  const cur=typeof ypBrisbaneWeekBounds==='function'?ypBrisbaneWeekBounds(Date.now()):null;
  if(!cur)return [];
  const weekOf=iso=>{
    const ms=Date.parse(iso+'T12:00:00+10:00');
    return typeof ypBrisbaneWeekBounds==='function'?ypBrisbaneWeekBounds(ms):null;
  };
  const first=(weekOf(from)||cur).start;
  const weeks=[];
  let start=cur.start,guard=0;
  while(start&&start>=first&&guard++<260){
    const wb=weekOf(start)||{start:start,end:start};
    const items=[];
    ypBillsRealList().forEach(it=>{
      ypBillsOccurrencesInRange(it,wb.start,wb.end).forEach(iso=>{
        items.push(ypBillsOccRow(it,iso,today));
      });
    });
    items.sort((a,b)=>String(a.occDate||'').localeCompare(String(b.occDate||''))||String(a.name||'').localeCompare(String(b.name||'')));
    if(items.length){
      const paid=items.filter(x=>x.paid);
      const total=paid.reduce((s,x)=>s+(+x.amount||0),0);
      weeks.push({start:wb.start,end:wb.end,label:ypBillsWeekRangeLabel(wb.start,wb.end),items,paidCount:paid.length,count:items.length,total});
    }
    const prev=typeof ypBrisbaneYmd==='function'?ypBrisbaneYmd(Date.parse(start+'T12:00:00+10:00')-7*86400000):'';
    if(!prev||prev>=start)break;
    start=prev;
  }
  return weeks;
}
function ypBillsMarkPaid(id,iso,on){
  const store=ypBillsStore();if(!store||!id||!ypBillParseDate(iso))return;
  const paid=ypBillsPaidMap();if(!paid)return;
  const key=ypBillsPaidKey(id,iso);
  const it=store.items[id];
  if(on===false){
    delete paid[key];
  }else{
    const today=typeof ypBrisbaneYmd==='function'?ypBrisbaneYmd(Date.now()):ypBillFormatDate(new Date());
    paid[key]={paidDate:today,amount:it?Math.max(0,Math.round(+it.amount||0)):0,name:(it&&it.name)||''};
    if(it&&it.dueDate===iso){
      const freq=YP_BILL_FREQ[it.freq]?it.freq:'month';
      const next=ypBillAddPeriod(iso,freq,ypBillDueDay(iso,it.dueDay));
      if(next&&next>iso){it.lastDueDate=iso;it.dueDate=next;}
    }
  }
  ypBillsSave();
}
function ypBillsMarkAllOverduePaid(){
  ypBillsOverdueOccurrences().forEach(it=>ypBillsMarkPaid(it.id,it.occDate,true));
}
function ypBillsDueThisWeek(){
  const today=typeof ypBrisbaneYmd==='function'?ypBrisbaneYmd(Date.now()):ypBillFormatDate(new Date());
  const overdue=ypBillsOverdueOccurrences();
  const week=ypBillsThisWeekOccurrences().filter(it=>!it.paid);
  const due=overdue.concat(week).filter(it=>it&&!it.paid);
  due.sort((a,b)=>{
    if(!!a.overdue!==!!b.overdue)return a.overdue?-1:1;
    return String(a.showDate||a.occDate||'').localeCompare(String(b.showDate||b.occDate||''));
  });
  return due;
}


function ypCantPayDueText(it){
  const iso=it&&(it.occDate||it.showDate||it.dueDate)||'';
  if(typeof ypBillWeekDateText==='function'&&iso){
    const t=ypBillWeekDateText(iso);
    if(t)return t;
  }
  if(typeof ypBillsDueLabel==='function'&&it){
    const t=ypBillsDueLabel(it).replace(/^(Next Due Date|Due Date|Reminder Date): /,'');
    if(t&&t!=='Not Set')return t;
  }
  return iso||'';
}
function ypCantPayAmountText(it){
  if(typeof ypBillWeekAmountText==='function')return ypBillWeekAmountText(it)||'';
  const n=it&&it.amount;
  if(!(n>0)&&n!==0)return '';
  return typeof fmt==='function'?fmt(Math.round(+n||0)):('$'+Math.round(+n||0));
}
function ypOpenCantPay(it){
  ypBillsInjectCss();
  const all=!it;
  document.getElementById('yp-cant-pay')?.remove();
  const name=all?'':String(it.name||'Bill').split(' · ')[0];
  const due=all?'':ypCantPayDueText(it);
  const amt=all?'':ypCantPayAmountText(it);
  const title=all?"Can’t Pay My Bills":"I Can't Pay This";
  const panel=document.createElement('div');
  panel.id='yp-cant-pay';
  panel.setAttribute('role','dialog');
  panel.setAttribute('aria-labelledby','yp-cant-pay-title');
  const card=document.createElement('div');
  card.className='card';
  const list=document.createElement('div');
  list.className='yp-listing';
  const shut=()=>{panel.remove();};
  if(typeof ypCardHeader==='function')card.appendChild(ypCardHeader({title:title,titleId:'yp-cant-pay-title',id:'yp-cant-pay-x',onClose:shut}));
  else{const h=document.createElement('h2');h.id='yp-cant-pay-title';h.textContent=title;card.appendChild(h);}
  if(!all){
    const pill=document.createElement('div');
    pill.className='yp-cant-pill';
    pill.id='yp-cant-pay-bill';
    const who=document.createElement('div');
    const h3=document.createElement('h3');h3.textContent=name;
    const small=document.createElement('small');small.textContent=due?(due.toLowerCase().startsWith('due')?due:('Due '+due)):('Due');
    who.append(h3,small);
    const amtEl=document.createElement('div');
    amtEl.className='yp-cant-amt';
    amtEl.textContent=amt||'';
    pill.append(who,amtEl);
    list.appendChild(pill);
  }
  const lead=document.createElement('p');
  lead.className='yp-cant-lead';
  lead.id='yp-cant-pay-lead';
  lead.textContent='Lots of people need help with bills sometimes. Take the option that feels right.';
  list.appendChild(lead);
  const addAct=(id,title,body,svg,more)=>{
    const row=document.createElement('button');
    row.type='button';
    row.className='yp-cant-act';
    row.id=id;
    row.innerHTML='<div class="yp-cant-ic">'+svg+'</div><div><h3>'+title+'</h3><p>'+body+'</p></div><svg class="yp-cant-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>';
    const extra=document.createElement('p');
    extra.className='yp-cant-more';
    extra.hidden=true;
    extra.textContent=more;
    row.addEventListener('click',()=>{
      extra.hidden=!extra.hidden;
      row.setAttribute('aria-expanded',extra.hidden?'false':'true');
    });
    list.append(row,extra);
  };
  addAct('yp-cant-pay-call','Call the Provider',all?'Ask for a payment plan on your bills':(amt?('Ask for a payment plan on this '+amt+' bill.'):'Ask for a payment plan on this bill.'),'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3.5h3.2l1 3.3-2 1.4a11 11 0 0 0 5.6 5.6l1.4-2 3.3 1V16.5A1.5 1.5 0 0 1 19 18 15 15 0 0 1 6 5a1.5 1.5 0 0 1 2-1.5z"/></svg>',all?'Find the number on your bills or their website, then ask for a payment plan.':'Find the number on your bill or their website, then ask for a payment plan.');
  addAct('yp-cant-pay-hardship','Ask About Hardship Help','Your provider may have extra help if money is tight.','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="2.4"/><circle cx="16" cy="9.2" r="2.1"/><path d="M3.8 18.5c.6-3 2.6-4.6 5.2-4.6 2 0 3.5.9 4.5 2.3 1-1.6 2.6-2.6 4.7-2.4 2.3.2 3.8 1.8 4.2 4.7"/></svg>',all?'Ask your provider about hardship help. They may be able to pause or spread out your bills.':'Ask your provider about hardship help. They may be able to pause or spread out this bill.');
  const help=document.createElement('div');
  help.className='yp-help-call';
  help.id='yp-cant-pay-helpline';
  help.innerHTML='<h3>Free Financial Counselling</h3><p class="yp-helpline"><a href="tel:1800007007">1800 007 007</a></p><p>National Debt Helpline. Free and confidential. Weekdays 9:30am to 4:30pm, or visit <a href="https://ndh.org.au" target="_blank" rel="noopener">ndh.org.au</a>.</p>';
  list.appendChild(help);
  card.appendChild(list);
  const ok=document.createElement('button');
  ok.type='button';ok.className='hwb';ok.id='yp-cant-pay-ok';ok.textContent="I'm Okay For Now";
  ok.addEventListener('click',shut);
  card.appendChild(ok);
  panel.appendChild(card);
  document.body.appendChild(panel);
  return panel;
}


/* ----- Bills card and editors ----- */
let ypBillsAddDraft={name:'',amount:'',freq:'month',dueDate:''};
let ypBillsEditId=null;
let ypBillsEditDraft=null;
let ypBillsDeleteId=null;
let ypBillsOpenId=null;
function ypBillsDomId(prefix,id){return prefix+'-'+String(id||'').replace(/[^A-Za-z0-9_-]+/g,'-');}
function ypBillsInjectCss(){
  if(document.getElementById('yp-bills-css'))return;
  const s=document.createElement('style');
  s.id='yp-bills-css';
  s.textContent=`
#yp-bills,#yp-process-bills,#yp-bill-due,#yp-notify-ask,#yp-cant-pay{position:fixed;top:0;left:0;right:0;width:100%;height:100dvh;max-height:100dvh;z-index:48;display:flex;align-items:center;justify-content:center;overflow:hidden;overscroll-behavior:none;touch-action:pan-y;padding:148px 16px 148px;box-sizing:border-box;background:rgba(11,37,69,.28)}
#yp-bill-due,#yp-notify-ask,#yp-cant-pay{z-index:54;padding:148px 16px 148px}
html.yp-home #yp-bills,html.yp-home #yp-process-bills,html.yp-home #yp-bill-due,html.yp-home #yp-notify-ask,html.yp-home #yp-cant-pay{background:rgba(11,37,69,.28)}
#yp-bills .card,#yp-process-bills .card,#yp-bill-due .card,#yp-notify-ask .card,#yp-cant-pay .card{background:#fff;border-radius:24px;width:min(440px,100%);max-width:440px;padding:0 22px 20px;text-align:left;box-shadow:0 20px 50px rgba(0,0,0,.35);color:#14213d}
#yp-bills .yp-listing,#yp-process-bills .yp-listing,#yp-bill-due .yp-listing,#yp-notify-ask .yp-listing,#yp-cant-pay .yp-listing{text-align:left;max-height:calc(100dvh - 256px);overflow-x:hidden;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;touch-action:pan-y}
#yp-bills .hwb,#yp-bill-due .hwb,#yp-notify-ask .hwb,#yp-cant-pay .hwb{appearance:none;-webkit-appearance:none;display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;border:0;border-radius:999px;background:#b8410a;color:#fff;font:700 16px Inter,system-ui,sans-serif;cursor:pointer;touch-action:manipulation}
#yp-bills .hwx,#yp-bill-due .hwx,#yp-notify-ask .hwx,#yp-cant-pay .hwx{appearance:none;-webkit-appearance:none;display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;margin-top:8px;border:2px solid #0a3a8c;border-radius:999px;background:#fff;color:#0a3a8c;font:700 16px Inter,system-ui,sans-serif;cursor:pointer;touch-action:manipulation}
#yp-bills .yp-close,#yp-process-bills .yp-close,#yp-bill-due .yp-close,#yp-notify-ask .yp-close,#yp-cant-pay .yp-close{appearance:none;-webkit-appearance:none;display:flex;align-items:center;justify-content:center;width:100%;min-height:44px;margin-top:8px;border:0;background:none;color:#5a6780;font:600 15px Inter,system-ui,sans-serif;cursor:pointer}
#yp-bills .yp-bills-lead,#yp-bill-due .yp-bills-lead,#yp-notify-ask .yp-bills-lead{margin:0 0 14px;font:500 14px/1.45 Inter,system-ui,sans-serif;color:#3d4a63}
#yp-bills .yp-bills-empty{margin:8px 0 16px;font:500 15px/1.45 Inter,system-ui,sans-serif;color:#5a6780}
#yp-bills .yp-bills-sec{margin:18px 0 8px;font:800 16px/1.3 Inter,system-ui,sans-serif;color:#0b2545}
#yp-bills .yp-bills-note{margin:0 0 12px;font:500 14px/1.45 Inter,system-ui,sans-serif;color:#3d4a63}
.yp-bill-row{display:flex;flex-direction:column;gap:6px;margin:0 0 12px;padding:12px 12px 10px;border:1px solid rgba(20,33,61,.08);border-radius:16px;background:#f6f8fb;color:#14213d}
.yp-bill-toggle{appearance:none;-webkit-appearance:none;display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:44px;margin:0;padding:0;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.yp-bill-toggle:focus-visible{outline:3px solid #0a3a8c;outline-offset:2px;border-radius:8px}
.yp-bill-toggle .yp-bill-name{flex:1;min-width:0;margin:0;font:700 15px/1.25 Inter,system-ui,sans-serif;color:#14213d}
.yp-bill-right{display:flex;align-items:center;gap:6px;flex:none}
.yp-bill-val{font:600 15px/1.2 Inter,system-ui,sans-serif;color:#14213d;white-space:nowrap;text-align:right}
.yp-bill-val.yp-bill-val-empty{font-weight:500;color:#5a6780}
.yp-bill-chev{display:inline-flex;align-items:center;justify-content:center;width:20px;color:#6b7a90;font-size:15px;line-height:1}
.yp-bill-body{display:flex;flex-direction:column;gap:6px;padding-top:4px}.yp-bill-body[hidden],.yp-bill-row:not(.yp-open) .yp-bill-body{display:none}
.yp-bill-blank-hint{margin:0 0 4px;font:500 13px/1.4 Inter,system-ui,sans-serif;color:#b8410a;text-align:left}

.yp-bill-row.yp-bill-add{background:#fff;border:2px solid #0b2545}
.yp-bill-name{margin:0;font:700 15px/1.3 Inter,system-ui,sans-serif;color:#0b2545;text-align:left}
.yp-bill-amt{margin:0;font:600 14px/1.35 Inter,system-ui,sans-serif;color:#3d4a63;text-align:left}
.yp-bill-due{appearance:none;-webkit-appearance:none;margin:4px 0 0;padding:8px 0;border:0;background:transparent;color:#0a3a8c;font:700 14px/1.35 Inter,system-ui,sans-serif;text-align:left;cursor:pointer;min-height:44px}
.yp-bill-due:focus-visible{outline:3px solid #0a3a8c;outline-offset:2px;border-radius:6px}
.yp-bill-due-static{margin:4px 0 0;padding:8px 0;color:#3d4a63;font:700 14px/1.35 Inter,system-ui,sans-serif;text-align:left}
.yp-bill-remind{display:flex;align-items:center;gap:12px;min-height:44px}
.yp-bill-remind>span{flex:1;font:500 14px/1.3 Inter,system-ui,sans-serif;color:#14213d}
.yp-bill-leads{display:flex;flex-wrap:nowrap;align-items:stretch;gap:6px;margin:0 0 2px;width:100%}
.yp-bill-leads button{appearance:none;-webkit-appearance:none;flex:1 1 0;min-width:0;min-height:44px;padding:6px 4px;border:1px solid #e3e8f0;border-radius:999px;background:#fff;color:#14213d;font:500 13px/1.2 Inter,system-ui,sans-serif;cursor:pointer;touch-action:manipulation;white-space:normal;text-align:center}
.yp-bill-leads button[aria-pressed=true]{background:#b8410a;border-color:#b8410a;color:#fff}
.yp-bill-amt-row{display:flex;align-items:stretch;gap:8px;width:100%;margin:0 0 2px}
.yp-bill-amt-field{position:relative;flex:0 1 38%;min-width:96px}
.yp-bill-amt-prefix{position:absolute;left:10px;top:50%;transform:translateY(-50%);font:500 15px Inter,system-ui,sans-serif;color:#5d6b82;pointer-events:none}
.yp-bill-amt-static{flex:0 1 38%;min-width:96px;display:flex;align-items:center;margin:0;padding:0 2px;font:700 14px/1.3 Inter,system-ui,sans-serif;color:#3d4a63}
.yp-bill-freq-select{appearance:none;-webkit-appearance:none;flex:1 1 62%;min-width:0;min-height:44px;box-sizing:border-box;padding:8px 28px 8px 10px;border:1px solid #e3e8f0;border-radius:12px;background-color:#fff;background-image:linear-gradient(45deg,transparent 50%,#5d6b82 50%),linear-gradient(135deg,#5d6b82 50%,transparent 50%);background-position:calc(100% - 18px) 50%,calc(100% - 12px) 50%;background-size:6px 6px,6px 6px;background-repeat:no-repeat;color:#14213d;font:400 16px/1.2 Inter,system-ui,sans-serif;cursor:pointer}
.yp-bill-date-wrap{position:relative;width:100%}
.yp-bill-date-ph{display:none;position:absolute;left:12px;top:50%;transform:translateY(-50%);font:400 16px Inter,system-ui,sans-serif;color:#5a6780;pointer-events:none;z-index:1}
.yp-bill-date-wrap.yp-bill-date-empty .yp-bill-date-ph{display:block}
.yp-bill-date-wrap.yp-bill-date-empty input[type=date]{color:transparent;-webkit-text-fill-color:transparent}
.yp-bill-date-wrap.yp-bill-date-empty input[type=date]::-webkit-datetime-edit,
.yp-bill-date-wrap.yp-bill-date-empty input[type=date]::-webkit-datetime-edit-fields-wrapper,
.yp-bill-date-wrap.yp-bill-date-empty input[type=date]::-webkit-datetime-edit-text,
.yp-bill-date-wrap.yp-bill-date-empty input[type=date]::-webkit-datetime-edit-month-field,
.yp-bill-date-wrap.yp-bill-date-empty input[type=date]::-webkit-datetime-edit-day-field,
.yp-bill-date-wrap.yp-bill-date-empty input[type=date]::-webkit-datetime-edit-year-field{color:transparent;-webkit-text-fill-color:transparent}
#yp-bills label.yp-bill-date-lab,#yp-bill-due label.yp-bill-date-lab{display:block;margin:8px 0 6px;font:500 14px Inter,system-ui,sans-serif;color:#0b2545}
#yp-bills input[type=date],#yp-bills input[type=text],#yp-bills input[type=number],#yp-bill-due input[type=date]{box-sizing:border-box;width:100%;min-height:44px;padding:8px 10px;border:1px solid #e3e8f0;border-radius:12px;font:400 16px Inter,system-ui,sans-serif;color:#14213d;background:#fff}
#yp-bills .yp-bill-amt-field input{width:100%;padding-left:28px}
#yp-bill-due .yp-bill-week-hint{margin:8px 0 16px;font:600 13px/1.4 Inter,system-ui,sans-serif;color:#3d4a63}
#yp-notify-ask .yp-approval{margin:22px 0 32px;font:400 17px/1.4 Inter,system-ui,sans-serif;color:#0b2545;text-align:left}
#yp-notify-ask .yp-step-foot,#yp-bill-due .yp-step-foot{display:flex;flex-direction:column;gap:12px;margin-top:8px}
#yp-notify-ask .yp-step-foot.yp-notify-pair{flex-direction:row}
#yp-notify-ask .yp-notify-pair .hwb,#yp-notify-ask .yp-notify-pair .hwx{flex:1;width:auto;margin-top:0}
#yp-notify-ask .yp-step-foot .hwx{margin-top:0}
#yp-bills .yp-week-pending-btn{color:#0a3a8c}
#yp-bills .switch{position:relative;width:50px;height:30px;border-radius:15px;background:#d5dbe6;border:0;cursor:pointer;flex:none}
#yp-bills .switch::after{content:"";position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 3px #0004}
#yp-bills .switch.on{background:#0a3a8c}
#yp-bills .switch.on::after{left:23px}
.yp-bill-actions{display:flex;gap:8px;margin:4px 0 2px}
.yp-bill-actions button{appearance:none;-webkit-appearance:none;flex:1;min-height:44px;padding:0 12px;border:2px solid #0a3a8c;border-radius:999px;background:#fff;color:#0a3a8c;font:700 14px Inter,system-ui,sans-serif;cursor:pointer;touch-action:manipulation}
.yp-bill-actions button.yp-bill-del{border-color:#b8410a;color:#b8410a}
.yp-bill-confirm{display:flex;flex-direction:column;margin:8px 0 2px}
.yp-bill-del-q{margin:4px 0;font:700 16px/1.3 Inter,system-ui,sans-serif;color:#14213d;text-align:left}
.yp-bill-del-hint{margin:0 0 8px;font:400 15px/1.5 Inter,system-ui,sans-serif;color:#b8410a;text-align:left}
#yp-process-bills .yp-pay-hint{margin:0 0 12px;padding:0;font:500 13px/1.35 Inter,system-ui,sans-serif;color:#5a6780;text-align:left}
#yp-process-bills .yp-process-summary{margin:0 0 14px;padding:12px 4px;display:grid;grid-template-columns:1fr 1fr 1fr;text-align:center;background:#f4f6fb;border:1px solid #e3e8f0;border-radius:16px}
#yp-process-bills .yp-process-sum-cell{padding:0 8px;position:relative;min-width:0}
#yp-process-bills .yp-process-sum-cell + .yp-process-sum-cell::before{content:"";position:absolute;left:0;top:2px;bottom:2px;width:1px;background:#e3e8f0}
#yp-process-bills .yp-process-sum-lab{display:block;margin:0 0 3px;font:600 11px/1.2 Inter,system-ui,sans-serif;color:#5a6780;white-space:nowrap}
#yp-process-bills .yp-process-sum-val{display:block;font:700 18px/1.15 Inter,system-ui,sans-serif;color:#0b2545;letter-spacing:-.3px;font-variant-numeric:tabular-nums;white-space:nowrap}
#yp-process-bills .yp-process-sum-overdue .yp-process-sum-lab,#yp-process-bills .yp-process-sum-overdue .yp-process-sum-val{color:#dc2626}
#yp-process-bills .yp-process-sum-total .yp-process-sum-val{font-size:20px;color:#1e40af}
.yp-process-cols,.yp-pay-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(90px,auto) minmax(54px,auto) 20px;column-gap:8px;width:100%;box-sizing:border-box}
.yp-process-cols{align-items:end;margin:0;padding:0 0 8px;width:auto}
.yp-process-col{margin:0;padding:0;color:#5a6780;font:600 11px/1.2 Inter,system-ui,sans-serif;letter-spacing:-.05px;white-space:nowrap}
.yp-process-col-paid{justify-self:center;text-align:center;width:20px}
.yp-process-col-bill{justify-self:start;text-align:left}
.yp-process-col-due{justify-self:start;text-align:left}
.yp-process-col-amt{justify-self:end;text-align:right}
#yp-process-bills .yp-pay-sec:not(#yp-process-history){margin:0 0 10px;padding:12px 12px 6px;background:#f4f6fb;border-radius:16px}
#yp-process-bills #yp-process-history{margin:14px 0 0}
#yp-process-bills .yp-pay-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 6px}
#yp-process-bills #yp-process-history .yp-pay-head{margin:0 0 8px}
#yp-process-bills .yp-pay-title{margin:0;font:700 16px/1.2 Inter,system-ui,sans-serif;color:#0b2545;letter-spacing:-.2px}
#yp-process-bills #yp-process-overdue .yp-pay-title{color:#dc2626}
#yp-process-bills .hwb{appearance:none;-webkit-appearance:none;display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;border:0;border-radius:999px;background:#b8410a;color:#fff;font:700 16px Inter,system-ui,sans-serif;cursor:pointer;touch-action:manipulation}
#yp-process-bills #yp-process-mark-all{margin:4px 0 0}
.yp-pay-row{align-items:center;min-height:44px;margin:0;padding:8px 0 0;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;touch-action:manipulation}
.yp-pay-row:focus-visible{outline:3px solid #0a3a8c;outline-offset:2px;border-radius:8px}
.yp-pay-tick{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;justify-self:center;width:20px;height:20px;margin:0;border:1.5px solid #aeb8c9;border-radius:6px;background:#fff;color:#fff;font:700 14px/1 Inter,system-ui,sans-serif;pointer-events:none}
:is(.yp-pay-row,.yp-week-bill-row)[aria-pressed="true"] .yp-pay-tick{background:#2e7d32;border-color:#2e7d32}
#yp-feed-week-bills .yp-week-bill-row[aria-pressed="false"] .yp-pay-tick{background:#b8410a;border-color:#b8410a}
#yp-notify-ask .yp-pay-ask-name{margin:0 0 10px;font:600 15px/1.35 Inter,system-ui,sans-serif;color:#3d4a63;text-align:left}
#yp-notify-ask .yp-pay-ask-money{display:flex;align-items:center;margin:0 0 22px;padding:0 14px;min-height:48px;border:1px solid #dfe5ef;border-radius:16px;background:#f4f7fb}
#yp-notify-ask .yp-pay-ask-money .cur{margin-right:6px;flex:none;color:#5a6780;font:400 16px Inter,system-ui,sans-serif}
#yp-notify-ask .yp-pay-ask-money input{flex:1;min-width:0;height:46px;margin:0;padding:0;border:0;background:transparent;color:#14213d;font:600 16px Inter,system-ui,sans-serif;outline:none}
#yp-feed-week-bills .yp-week-bill-amtstack{grid-column:3;grid-row:1/3;display:flex;flex-direction:column;align-items:flex-end;gap:2px}
#yp-feed-week-bills .yp-week-bill-carry{margin:0;font:400 11px/1.3 Inter,system-ui,sans-serif;color:#5a6780;white-space:nowrap}
.yp-pay-name{min-width:0;margin:0;text-align:left;overflow-wrap:anywhere}
.yp-pay-meta{display:contents}
.yp-pay-when{font:500 13.5px/1.35 Inter,system-ui,sans-serif;color:#5a6780;white-space:nowrap}
.yp-pay-amt{font:700 15px/1.35 Inter,system-ui,sans-serif;color:#0b2545;white-space:nowrap;text-align:right}
.yp-pay-empty{margin:4px 0 8px;font:400 15px/1.45 Inter,system-ui,sans-serif;color:#5a6780}
#yp-process-bills .yp-close{color:#1e40af;font:600 16px Inter,system-ui,sans-serif;margin:2px 0 0}
#yp-process-bills .yp-hist-week{margin:0 0 8px;padding:4px 8px 6px;border:1px solid #e3e8f0;border-radius:12px;background:#f4f6fb;color:#0b2545}
#yp-process-bills .yp-hist-toggle{appearance:none;-webkit-appearance:none;display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;min-height:44px;margin:0;padding:6px 8px;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
#yp-process-bills .yp-hist-toggle:focus-visible{outline:3px solid #0a3a8c;outline-offset:2px;border-radius:8px}
#yp-process-bills .yp-hist-range{flex:1;min-width:0;margin:0;font:400 16px/1.35 Inter,system-ui,sans-serif;color:#14213d}
#yp-process-bills .yp-hist-sum{flex:none;font:400 14px/1.35 Inter,system-ui,sans-serif;color:#5a6780;text-align:right;white-space:nowrap}
#yp-process-bills .yp-hist-sum b{font-weight:700;color:#14213d}
#yp-process-bills .yp-hist-chev{display:inline-flex;align-items:center;width:20px;margin-left:6px;color:#6b7a90;font-size:15px;line-height:1}
#yp-process-bills .yp-hist-body{display:flex;flex-direction:column;padding:0 4px 4px}
#yp-process-bills .yp-hist-body[hidden],#yp-process-bills .yp-hist-week:not(.yp-open) .yp-hist-body{display:none}
#yp-process-bills .yp-hist-item{display:grid;grid-template-columns:minmax(0,1fr) auto 28px;column-gap:10px;align-items:center;min-height:44px;padding:6px 8px;border-top:1px solid #e3e8f0}
#yp-process-bills .yp-hist-name{min-width:0;font:400 15px/1.35 Inter,system-ui,sans-serif;color:#14213d;overflow-wrap:anywhere}
#yp-process-bills .yp-hist-meta{display:flex;flex-direction:column;align-items:flex-end;text-align:right;white-space:nowrap}
#yp-process-bills .yp-hist-when{font:400 13px/1.35 Inter,system-ui,sans-serif;color:#5a6780}
#yp-process-bills .yp-hist-amt{font:700 15px/1.35 Inter,system-ui,sans-serif;color:#14213d}
#yp-process-bills .yp-hist-mark{width:28px;text-align:center;font:700 22px/1 Inter,system-ui,sans-serif}
#yp-process-bills .yp-hist-tick{color:#2e7d32}
#yp-process-bills .yp-hist-dash{color:#8a94a6;font-weight:400}

#yp-process-bills .yp-cant-pay-link{appearance:none;-webkit-appearance:none;display:block;width:auto;max-width:100%;margin:8px 0 0;padding:0;border:0;background:none;color:#1e40af;font:600 13px/1.25 Inter,system-ui,sans-serif;text-align:left;cursor:pointer;min-height:44px;white-space:nowrap}
#yp-cant-pay .yp-cant-pill{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:8px 0 12px;padding:12px 14px;border:1px solid #e3e8f0;border-radius:16px;background:#f6f9ff}
#yp-cant-pay .yp-cant-pill h3{margin:0;font:700 16px/1.3 Inter,system-ui,sans-serif;color:#0b2545}
#yp-cant-pay .yp-cant-pill small{display:block;margin-top:2px;font:400 13px/1.3 Inter,system-ui,sans-serif;color:#5a6780}
#yp-cant-pay .yp-cant-amt{font:750 20px/1.2 Inter,system-ui,sans-serif;color:#0b2545;white-space:nowrap}
#yp-cant-pay .yp-cant-lead{margin:0 0 12px;font:400 15px/1.45 Inter,system-ui,sans-serif;color:#14213d}
#yp-cant-pay .yp-cant-act{appearance:none;-webkit-appearance:none;display:grid;grid-template-columns:40px minmax(0,1fr) 18px;align-items:center;gap:10px;width:100%;margin:0 0 4px;padding:12px 4px;border:0;border-bottom:1px solid #e3e8f0;background:#fff;color:#14213d;text-align:left;cursor:pointer;min-height:64px}
#yp-cant-pay .yp-cant-ic{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:#fff1e6;color:#b8410a}
#yp-cant-pay .yp-cant-ic svg{width:20px;height:20px}
#yp-cant-pay .yp-cant-act h3{margin:0 0 2px;font:700 15px/1.3 Inter,system-ui,sans-serif;color:#0b2545}
#yp-cant-pay .yp-cant-act p{margin:0;font:400 13px/1.4 Inter,system-ui,sans-serif;color:#3d4a63}
#yp-cant-pay .yp-cant-chev{width:18px;height:18px;color:#8a95a8}
#yp-cant-pay .yp-cant-more{margin:0 0 10px 50px;font:400 14px/1.45 Inter,system-ui,sans-serif;color:#3d4a63}
#yp-cant-pay .yp-help-call{margin:12px 0 16px;padding:14px 14px 12px;border:1.5px solid #ffd2b8;border-radius:16px;background:#fff8f3}
#yp-cant-pay .yp-help-call h3{margin:0 0 4px;font:700 15px/1.3 Inter,system-ui,sans-serif;color:#0b2545}
#yp-cant-pay .yp-helpline{margin:0 0 6px;font:750 26px/1.15 Inter,system-ui,sans-serif;color:#b8410a}
#yp-cant-pay .yp-helpline a{color:#b8410a;text-decoration:none}
#yp-cant-pay .yp-help-call p{margin:0;font:400 14px/1.45 Inter,system-ui,sans-serif;color:#14213d}
#yp-cant-pay .yp-help-call a{color:#0a3a8c}
#yp-cant-pay .card{display:flex;flex-direction:column;max-height:calc(100dvh - 256px);overflow:hidden}
#yp-cant-pay .card>.yp-listing{flex:1 1 auto;min-height:0;max-height:none}
#yp-cant-pay .hwb{flex:none;margin-top:8px}


`;
  document.head.appendChild(s);
}

let ypProcessHistOpen=null;
function ypOpenProcessBills(){
  ypBillsInjectCss();
  ypBillsEnsure();
  if(typeof ypExclusive==='function')ypExclusive('yp-process-bills');
  if(typeof ypUseHome==='function')ypUseHome();
  document.getElementById('yp-process-bills')?.remove();
  const panel=document.createElement('div');
  panel.id='yp-process-bills';
  panel.setAttribute('role','dialog');
  panel.setAttribute('aria-labelledby','yp-process-bills-title');
  const card=document.createElement('div');
  card.className='card yp-listing';
  const shut=()=>{panel.remove();if(typeof ypUseHome==='function')ypUseHome();};
  if(typeof ypCardHeader==='function')card.appendChild(ypCardHeader({title:'Process Bills',titleId:'yp-process-bills-title',id:'yp-process-bills-x',onClose:shut}));
  else{const h=document.createElement('h2');h.id='yp-process-bills-title';h.textContent='Process Bills';card.appendChild(h);}
  const hint=document.createElement('p');
  hint.className='yp-pay-hint';
  hint.id='yp-process-bills-hint';
  hint.textContent="Tick each bill once you've paid it.";
  card.appendChild(hint);
  const list=document.createElement('div');
  list.id='yp-process-bills-list';
  card.appendChild(list);
  const close=document.createElement('button');
  close.type='button';
  close.className='yp-close';
  close.id='yp-process-bills-close';
  close.textContent='Close';
  close.addEventListener('click',shut);
  card.appendChild(close);
  panel.appendChild(card);
  document.body.appendChild(panel);
  ypProcessBillsPaint();
  return panel;
}
function ypProcessCols(){
  const row=document.createElement('div');
  row.className='yp-process-cols';
  row.id='yp-process-cols';
  [['Bill','bill'],['Due Date','due'],['Amount','amt'],['Paid','paid']].forEach(([t,k])=>{
    const s=document.createElement('span');
    s.className='yp-process-col yp-process-col-'+k;
    s.textContent=t;
    row.appendChild(s);
  });
  return row;
}
function ypProcessSumUnpaid(list){
  return (list||[]).reduce((s,it)=>s+(it&&!it.paid?(+it.amount||0):0),0);
}
function ypProcessMoney(n){
  return typeof ypNotifyMoney==='function'?ypNotifyMoney(n):('$' + Math.round(+n||0));
}
function ypProcessSummary(overdue,week){
  const od=ypProcessSumUnpaid(overdue),wk=ypProcessSumUnpaid(week);
  const box=document.createElement('div');
  box.className='yp-process-summary';
  box.id='yp-process-summary';
  const cell=(lab,val,cls,id)=>{
    const c=document.createElement('div');
    c.className='yp-process-sum-cell'+(cls?(' '+cls):'');
    const l=document.createElement('span');l.className='yp-process-sum-lab';l.textContent=lab;
    const v=document.createElement('span');v.className='yp-process-sum-val';if(id)v.id=id;v.textContent=ypProcessMoney(val);
    c.append(l,v);return c;
  };
  box.append(
    cell('Overdue',od,'yp-process-sum-overdue','yp-process-sum-overdue'),
    cell('This Week',wk,'','yp-process-sum-week'),
    cell('Total Due',od+wk,'yp-process-sum-total','yp-process-sum-total')
  );
  return box;
}
function ypProcessCantPayLink(items){
  const list=(items||[]).filter(it=>it&&!it.paid);
  if(!list.length)return null;
  const cant=document.createElement('button');
  cant.type='button';
  cant.className='yp-cant-pay-link';
  cant.id='yp-process-cant-pay';
  cant.textContent="Can’t Pay My Bills";
  cant.addEventListener('click',e=>{e.preventDefault();if(typeof ypOpenCantPay==='function')ypOpenCantPay();});
  return cant;
}
function ypProcessMarkAllBtn(){
  const all=document.createElement('button');
  all.type='button';
  all.className='hwb';
  all.id='yp-process-mark-all';
  all.textContent='Mark All Paid';
  all.addEventListener('click',e=>{e.preventDefault();const due=typeof ypBillsOverdueOccurrences==='function'?ypBillsOverdueOccurrences():[];if(!due.length)return;ypProcessBillsAsk(ypProcessPaidQuestion(due),()=>ypBillsMarkAllOverduePaid());});
  return all;
}
/* This Week bill row: the Home row (ypWeekBillRow) with a Paid tick at the end; tapping the row ticks it, same as the Process Bills sheet. */
function ypFeedWeekTickRow(it,i){
  const amt=typeof ypNotifyMoney==='function'?ypNotifyMoney(it.weekAmount):ypBillWeekAmountText(it);
  const row=ypWeekBillRow(it,amt);
  row.id='yp-process-week-'+i;
  row.dataset.id=it.id;
  row.dataset.date=it.occDate||it.showDate||'';
  const on=!!it.paid;
  const name=String(it.name||'Bill').split(' \u00b7 ')[0];
  row.setAttribute('aria-pressed',on?'true':'false');
  row.setAttribute('aria-label',(on?'Paid, ':'Not paid, ')+name);
  const carry=ypBillsCarryText(it);
  if(carry){
    const note=document.createElement('span');
    note.className='yp-week-bill-carry';
    note.textContent=carry;
    const pill=row.querySelector('.yp-week-bill-amt');
    const stack=document.createElement('span');
    stack.className='yp-week-bill-amtstack';
    pill.replaceWith(stack);
    stack.append(pill,note);
  }
  const box=document.createElement('span');
  box.className='yp-pay-tick';
  box.setAttribute('aria-hidden','true');
  box.textContent=on?'\u2713':'\u2715';
  row.appendChild(box);
  row.addEventListener('click',e=>{
    e.preventDefault();
    if(on){ypBillsMarkWeek(it,false);return;}
    ypBillsPayAsk(it);
  });
  return row;
}
/* Week bills with carry-over. Each bill keeps its paid history per occurrence in G.bills.paid (key id|date), as before.
   A bill with no due date gets one entry per week, keyed by that week's Sunday, the same key its This Week tick already used.
   A week counts from Monday to Sunday and rolls over at midnight Sunday night, Brisbane time. */
function ypBillsWeekShift(iso,weeks){
  const ms=Date.parse(iso+'T12:00:00+10:00');
  return Number.isFinite(ms)?ypBrisbaneYmd(ms+weeks*7*86400000):'';
}
function ypBillsWeekStartOf(iso){
  const ms=Date.parse(iso+'T12:00:00+10:00');
  const b=Number.isFinite(ms)?ypBrisbaneWeekBounds(ms):null;
  return b?b.start:'';
}
/* Every date this bill falls due, from its first tracked date up to the end of this week. */
function ypBillsDueDates(it,from,to){
  if(!it||ypBillsIsGame(it)||!ypBillParseDate(it.dueDate))return [];
  const freq=YP_BILL_FREQ[it.freq]?it.freq:'month';
  const dueDay=ypBillDueDay(it.dueDate,it.dueDay);
  const since=ypBillParseDate(it.since)?it.since:'';
  const out=[];const seen=new Set();
  const add=iso=>{if(!ypBillParseDate(iso)||seen.has(iso))return;if(iso<from||(since&&iso<since)||iso>to)return;seen.add(iso);out.push(iso);};
  [it.dueDate,it.lastDueDate].forEach(seed=>{
    if(!ypBillParseDate(seed))return;
    add(seed);
    let iso=seed,guard=0;
    while(iso&&guard++<400){const prev=ypBillShiftPeriod(iso,freq,dueDay,-1);if(!prev||prev>=iso||prev<from||(since&&prev<since))break;add(prev);iso=prev;}
    iso=seed;guard=0;
    while(iso&&guard++<400){const next=ypBillAddPeriod(iso,freq,dueDay);if(!next||next<=iso||next>to)break;add(next);iso=next;}
  });
  return out.sort();
}
/* One row per real-life bill for This Week: paid or not, plus any earlier weeks not paid.
   row.paid is true only when nothing is owed. row.weekAmount is what is owed (or what was paid this week). */
function ypBillsWeekRows(){
  ypBillsEnsure();
  const cur=ypBrisbaneWeekBounds(Date.now());
  if(!cur)return [];
  const track=ypBillsTrackFrom()||cur.start;
  const rows=[];
  ypBillsRealList().forEach(it=>{
    const amt=Math.max(0,Math.round(+it.amount||0));
    const since=ypBillParseDate(it.since)?it.since:track;
    const from=since>track?since:track;
    let slots=[];
    if(ypBillParseDate(it.dueDate)){
      slots=ypBillsDueDates(it,from,cur.end).map(iso=>({iso,week:ypBillsWeekStartOf(iso)}));
    }else{
      if(!(amt>0))return;
      /* No due date: one entry per repeat. Weekly bills get one per week; fortnightly one per fortnight;
         monthly, quarterly, six-monthly and yearly bills get one per calendar period. An entry is keyed by the
         Sunday that ends it (the same key the This Week tick already used), and counts as paid if any week in it was ticked. */
      const freq=YP_BILL_FREQ[it.freq]?it.freq:'week';
      const sunOf=ws=>{const n=ypBillsWeekShift(ws,1);return n?ypBrisbaneYmd(Date.parse(n+'T12:00:00+10:00')-86400000):'';};
      const periodOf=iso=>{
        const y=iso.slice(0,4),m=+iso.slice(5,7);
        if(freq==='month')return y+'-'+iso.slice(5,7);
        if(freq==='quarter')return y+'-Q'+Math.floor((m-1)/3);
        if(freq==='sixmonths')return y+'-H'+(m<=6?1:2);
        if(freq==='year')return y;
        return '';
      };
      const step=freq==='fortnight'?2:1;
      let ws=ypBillsWeekStartOf(from)||cur.start,guard=0;
      if(step===2){const back=Math.round((Date.parse(cur.start+'T12:00:00+10:00')-Date.parse(ws+'T12:00:00+10:00'))/(7*86400000));if(back%2)ws=ypBillsWeekShift(ws,-1);}
      const weeks=[];
      while(ws&&ws<=cur.start&&guard++<400){weeks.push(ws);const n=ypBillsWeekShift(ws,step);if(!n||n<=ws)break;ws=n;}
      if(step===1&&freq!=='week'&&periodOf(cur.start)){
        const groups=[];
        weeks.forEach(w=>{const k=periodOf(w);const g=groups[groups.length-1];if(g&&g.k===k)g.ws.push(w);else groups.push({k,ws:[w]});});
        groups.forEach(g=>{
          const last=g.ws[g.ws.length-1];
          const inThis=g.ws.indexOf(cur.start)>=0;
          slots.push({iso:sunOf(last),week:inThis?cur.start:last,noDue:true,paidIsos:g.ws.map(sunOf),weeks:g.ws.length});
        });
      }else{
        weeks.forEach(w=>{
          const span=[];for(let i=0;i<step;i++)span.push(ypBillsWeekShift(w,i));
          const inThis=span.indexOf(cur.start)>=0;
          slots.push({iso:sunOf(span[span.length-1]),week:inThis?cur.start:w,noDue:true,paidIsos:span.map(sunOf),weeks:step});
        });
      }
      slots=slots.filter(x=>x.iso);
    }
    if(!slots.length)return;
    const thisWeek=slots.filter(x=>x.week===cur.start);
    const earlier=slots.filter(x=>x.week&&x.week<cur.start);
    /* Old ticked entries count as paid in full for their date. New payments are stored as amounts in G.bills.pays. */
    const isPaid=x=>(x.paidIsos||[x.iso]).some(iso=>ypBillsIsPaid(it.id,iso));
    const dueEarlier=amt*earlier.length,dueThis=amt*thisWeek.length;
    const ticked=slots.filter(isPaid).length*amt;
    const pays=ypBillsPaysFor(it.id);
    const paidAll=ticked+pays.reduce((t,p)=>t+(+p.amount||0),0);
    const left=dueEarlier+dueThis-paidAll;
    const paid=left<=0;
    if(!thisWeek.length&&paid)return;
    const paidThisWeek=pays.filter(p=>p.paidDate&&p.paidDate>=cur.start).reduce((t,p)=>t+(+p.amount||0),0)
      +slots.filter(x=>isPaid(x)&&(x.paidIsos||[x.iso]).some(iso=>{const info=ypBillsPaidInfo(it.id,iso);return !!(info&&info.paidDate&&info.paidDate>=cur.start);})).length*amt;
    const last=thisWeek.length?thisWeek[thisWeek.length-1]:slots[slots.length-1];
    const row=Object.assign({},it,{occDate:last.iso,showDate:last.iso,thisWeekDate:last.iso,paid:paid,overdue:false,
      weekDates:slots.reduce((a,x)=>a.concat(x.paidIsos||[x.iso]),[]),owedDates:slots.filter(x=>!isPaid(x)).map(x=>x.iso),
      weekAmount:paid?(paidThisWeek>0?paidThisWeek:dueThis):left,owedNow:Math.max(0,left),
      overdueAmount:paid?0:Math.max(0,dueEarlier-paidAll)});
    if(last.noDue)row.noDue=true;
    rows.push(row);
  });
  rows.sort((a,b)=>String(a.occDate||'').localeCompare(String(b.occDate||''))||String(a.name||'').localeCompare(String(b.name||'')));
  return rows;
}
/* Payments by amount, per bill: G.bills.pays[id] = [{paidDate, amount}]. Owed = everything due up to this week - ticked entries (paid in full) - payments. */
function ypBillsPaysFor(id){
  const st=ypBillsStore();if(!st||!id)return [];
  const all=st.pays&&typeof st.pays==='object'?st.pays[id]:null;
  return Array.isArray(all)?all.filter(p=>p&&+p.amount>0):[];
}
function ypBillsAddPay(row,amount){
  const st=ypBillsStore();if(!st||!row||!row.id)return;
  amount=Math.round((+amount||0)*100)/100;
  if(!(amount>0))return;
  if(!st.pays||typeof st.pays!=='object')st.pays={};
  if(!Array.isArray(st.pays[row.id]))st.pays[row.id]=[];
  st.pays[row.id].push({paidDate:ypBrisbaneYmd(Date.now()),amount});
  const it=st.items[row.id];
  if(it&&ypBillParseDate(it.dueDate)&&amount>=(+row.owedNow||0)&&(row.owedDates||[]).indexOf(it.dueDate)>=0){
    const iso=it.dueDate;
    const freq=YP_BILL_FREQ[it.freq]?it.freq:'month';
    const next=ypBillAddPeriod(iso,freq,ypBillDueDay(iso,it.dueDay));
    if(next&&next>iso){it.lastDueDate=iso;it.dueDate=next;}
  }
  ypBillsSave();
}
/* Untick takes back what was paid this week: this week's payments, this week's ticked dates and any earlier dates ticked this week. */
function ypBillsMarkWeek(row,on){
  const store=ypBillsStore();if(!store||!row||!row.id||on!==false)return;
  const paid=ypBillsPaidMap();if(!paid)return;
  const cur=ypBrisbaneWeekBounds(Date.now());
  (row.weekDates||[]).forEach(iso=>{
    const key=ypBillsPaidKey(row.id,iso);
    const info=paid[key];
    if(!info)return;
    if(ypBillsWeekStartOf(iso)===cur.start||(info.paidDate&&info.paidDate>=cur.start))delete paid[key];
  });
  if(store.pays&&Array.isArray(store.pays[row.id])){
    store.pays[row.id]=store.pays[row.id].filter(p=>!(p&&p.paidDate&&p.paidDate>=cur.start));
    if(!store.pays[row.id].length)delete store.pays[row.id];
  }
  ypBillsSave();
}
function ypBillsCarryText(row){
  const owed=row&&+row.overdueAmount||0;
  if(!(owed>0))return '';
  return 'Overdue '+(typeof ypNotifyMoney==='function'?ypNotifyMoney(owed):'$'+Math.round(owed).toLocaleString());
}
/* This Week bill list for the Money feed's This Week section: orange sub-title over the Home Your Week bill rows, each with a Paid tick (ypFeedWeekTickRow). */
function ypBillsFeedWeekList(){
  ypBillsInjectCss();
  ypBillsEnsure();
  const week=ypBillsWeekRows();
  const wrap=document.createElement('div');
  wrap.id='yp-feed-week-bills';
  const h=document.createElement('div');
  h.className='yp-week-bills-lab';
  h.textContent='Bills';
  const card=document.createElement('div');
  card.className='yp-week-bills-list';
  if(!week.length){
    const empty=document.createElement('p');
    empty.className='yp-pay-empty';
    empty.id='yp-process-week-empty';
    empty.textContent='No bills due this week.';
    card.appendChild(empty);
  }else{
    week.forEach((it,i)=>card.appendChild(ypFeedWeekTickRow(it,i)));
  }
  wrap.append(h,card);
  return wrap;
}
function ypProcessBillsPaint(){
  const list=document.getElementById('yp-process-bills-list');
  if(!list)return;
  const overdue=ypBillsOverdueOccurrences();
  const week=ypBillsThisWeekOccurrences();
  const hist=ypBillsHistoryWeeks();
  list.innerHTML='';
  list.appendChild(ypProcessSummary(overdue,week));
  if(overdue.length){
    const sec=document.createElement('section');
    sec.className='yp-pay-sec';
    sec.id='yp-process-overdue';
    const head=document.createElement('div');
    head.className='yp-pay-head';
    const title=document.createElement('h3');
    title.className='yp-pay-title';
    title.textContent='Overdue';
    head.appendChild(title);
    sec.appendChild(head);
    sec.appendChild(ypProcessCols());
    overdue.forEach((it,i)=>sec.appendChild(ypProcessTickRow(it,'overdue',i)));
    list.appendChild(sec);
  }
  if(overdue.length)list.appendChild(ypProcessMarkAllBtn());
  if(hist.length){
    const sec=document.createElement('section');
    sec.className='yp-pay-sec';
    sec.id='yp-process-history';
    const head=document.createElement('div');
    head.className='yp-pay-head';
    const title=document.createElement('h3');
    title.className='yp-pay-title';
    title.textContent='Bill History';
    head.appendChild(title);
    sec.appendChild(head);
    hist.forEach((wk,i)=>sec.appendChild(ypProcessHistWeek(wk,i)));
    list.appendChild(sec);
  }
  const cant=ypProcessCantPayLink((overdue||[]).concat(week||[]));
  if(cant)list.appendChild(cant);
}
function ypProcessPaidName(it){return String((it&&it.name)||'Bill').split(' · ')[0];}
function ypProcessPaidMoney(it){return typeof ypBillWeekAmountText==='function'?ypBillWeekAmountText(it):(typeof ypNotifyMoney==='function'?ypNotifyMoney(it&&it.amount):('$'+Math.round(+(it&&it.amount)||0)));}
function ypProcessPaidQuestion(items){
  const list=(items||[]).filter(Boolean);
  const n=list.length;
  const total=list.reduce((s,it)=>s+(typeof ypBillHasAmount==='function'&&ypBillHasAmount(it)?(+it.amount||0):(+it.amount||0)),0);
  const money=typeof ypNotifyMoney==='function'?ypNotifyMoney(total):('$'+Math.round(total||0));
  if(n<=1)return 'Have you paid '+ypProcessPaidName(list[0])+', '+ypProcessPaidMoney(list[0])+'?';
  return 'Have you paid all '+n+' bills, '+money+'?';
}
function ypProcessBillsAsk(copy,onYes){
  if(typeof ypBillsInjectCss==='function')ypBillsInjectCss();
  const old=document.getElementById('yp-notify-ask');if(old)old.remove();
  const panel=document.createElement('div');
  panel.id='yp-notify-ask';
  panel.dataset.kind='process-paid';
  panel.setAttribute('role','dialog');
  panel.setAttribute('aria-labelledby','yp-notify-ask-title');
  const card=document.createElement('div');
  card.className='card yp-listing';
  const shut=()=>panel.remove();
  const finish=yes=>{shut();if(yes&&typeof onYes==='function')onYes();};
  if(typeof ypCardHeader==='function')card.appendChild(ypCardHeader({title:'Process Bills',titleId:'yp-notify-ask-title',id:'yp-notify-ask-x',onClose:()=>finish(false)}));
  else{const h=document.createElement('h2');h.id='yp-notify-ask-title';h.textContent='Process Bills';card.appendChild(h);}
  const q=document.createElement('p');
  q.className='yp-approval';
  q.id='yp-notify-ask-copy';
  q.textContent=copy;
  const foot=document.createElement('div');
  foot.className='yp-step-foot';
  const yes=document.createElement('button');
  yes.type='button';yes.className='hwb';yes.id='yp-notify-ask-yes';yes.textContent="Yes, I've Paid It";
  yes.addEventListener('click',()=>finish(true));
  const no=document.createElement('button');
  no.type='button';no.className='hwx';no.id='yp-notify-ask-no';no.textContent='Cancel';
  no.addEventListener('click',()=>finish(false));
  foot.append(yes,no);
  card.append(q,foot);
  panel.appendChild(card);
  document.body.appendChild(panel);
  return panel;
}
/* Pay popup: the Process Bills question sheet with a money field filled with the full amount owed. */
function ypBillsPayAsk(row){
  if(typeof ypBillsInjectCss==='function')ypBillsInjectCss();
  const old=document.getElementById('yp-notify-ask');if(old)old.remove();
  const panel=document.createElement('div');
  panel.id='yp-notify-ask';
  panel.dataset.kind='pay-amount';
  panel.setAttribute('role','dialog');
  panel.setAttribute('aria-labelledby','yp-notify-ask-title');
  const card=document.createElement('div');
  card.className='card yp-listing';
  const shut=()=>panel.remove();
  if(typeof ypCardHeader==='function')card.appendChild(ypCardHeader({title:'Process Bills',titleId:'yp-notify-ask-title',id:'yp-notify-ask-x',onClose:shut}));
  else{const h=document.createElement('h2');h.id='yp-notify-ask-title';h.textContent='Process Bills';card.appendChild(h);}
  const q=document.createElement('p');
  q.className='yp-approval';
  q.id='yp-notify-ask-copy';
  q.textContent='How Much Did You Pay?';
  const name=document.createElement('p');
  name.className='yp-pay-ask-name';
  name.textContent=ypProcessPaidName(row);
  const money=document.createElement('div');
  money.className='yp-pay-ask-money';
  const cur=document.createElement('span');cur.className='cur';cur.textContent='$';
  const input=document.createElement('input');
  input.type='text';input.inputMode='decimal';input.autocomplete='off';input.id='yp-pay-ask-amt';
  input.setAttribute('aria-label','Amount Paid');
  const owed=Math.max(0,+row.owedNow||0);
  input.value=String(Math.round(owed*100)/100);
  money.append(cur,input);
  const foot=document.createElement('div');
  foot.className='yp-step-foot';
  const yes=document.createElement('button');
  yes.type='button';yes.className='hwb';yes.id='yp-notify-ask-yes';yes.textContent='Pay';
  yes.addEventListener('click',()=>{const v=parseFloat(String(input.value).replace(/[^0-9.]/g,''));shut();if(v>0)ypBillsAddPay(row,v);});
  const no=document.createElement('button');
  no.type='button';no.className='hwx';no.id='yp-notify-ask-no';no.textContent='Cancel';
  no.addEventListener('click',shut);
  foot.append(yes,no);
  card.append(q,name,money,foot);
  panel.appendChild(card);
  document.body.appendChild(panel);
  input.focus({preventScroll:true});input.select();
  return panel;
}
function ypProcessTickRow(it,kind,i){
  const row=document.createElement('button');
  row.type='button';
  row.className='yp-pay-row';
  row.dataset.id=it.id;
  row.dataset.date=it.occDate||it.showDate||'';
  row.id='yp-process-'+kind+'-'+i;
  const on=!!it.paid;
  row.setAttribute('aria-pressed',on?'true':'false');
  const name=String(it.name||'Bill').split(' · ')[0];
  row.setAttribute('aria-label',(on?'Paid, ':'Not paid, ')+name);
  const box=document.createElement('span');
  box.className='yp-pay-tick';
  box.setAttribute('aria-hidden','true');
  box.textContent=on?'\u2713':'';
  const lab=document.createElement('span');
  lab.className='yp-pay-name yp-feed-lk';
  lab.textContent=name;
  const meta=document.createElement('span');
  meta.className='yp-pay-meta';
  const when=document.createElement('span');
  when.className='yp-pay-when';
  if(it.noDue)when.appendChild(ypBillsNoDueLink(it,'yp-pay-when'));
  else when.textContent=typeof ypBillWeekDateText==='function'?ypBillWeekDateText(it.occDate||it.showDate): (it.occDate||'');
  const amt=document.createElement('span');
  amt.className='yp-pay-amt';
  amt.textContent=typeof ypBillWeekAmountText==='function'?ypBillWeekAmountText(it):'';
  meta.append(when,amt);
  row.append(lab,meta,box);
  row.addEventListener('click',e=>{
    e.preventDefault();
    if(on){ypBillsMarkPaid(it.id,it.occDate||it.showDate,false);return;}
    ypProcessBillsAsk(ypProcessPaidQuestion([it]),()=>ypBillsMarkPaid(it.id,it.occDate||it.showDate,true));
  });
  return row;
}
function ypProcessHistWeek(wk,i){
  const open=ypProcessHistOpen===wk.start;
  const row=document.createElement('div');
  row.className='yp-hist-week yp-bill-row'+(open?' yp-open':'');
  row.dataset.week=wk.start;
  if(i===0)row.id='yp-process-hist-0';
  const btn=document.createElement('button');
  btn.type='button';
  btn.className='yp-hist-toggle yp-bill-toggle';
  btn.setAttribute('aria-expanded',open?'true':'false');
  const range=document.createElement('span');
  range.className='yp-hist-range';
  range.textContent=wk.label;
  const right=document.createElement('span');
  right.className='yp-bill-right';
  const sum=document.createElement('span');
  sum.className='yp-hist-sum';
  const money=typeof ypNotifyMoney==='function'?ypNotifyMoney(wk.total):('$'+Math.round(+wk.total||0));
  sum.append(document.createTextNode(wk.paidCount+' of '+wk.count+' Paid \u00b7 '),(()=>{const b=document.createElement('b');b.textContent=money;return b;})());
  const chev=document.createElement('span');
  chev.className='yp-hist-chev yp-bill-chev';
  chev.setAttribute('aria-hidden','true');
  chev.textContent=open?'\u25B4':'\u25BE';
  right.append(sum,chev);
  btn.append(range,right);
  btn.addEventListener('click',()=>{
    ypProcessHistOpen=open?null:wk.start;
    ypProcessBillsPaint();
    const el=document.querySelector('#yp-process-history [data-week="'+wk.start+'"]');
    if(el)el.scrollIntoView({block:'nearest'});
  });
  const body=document.createElement('div');
  body.className='yp-hist-body yp-bill-body';
  body.hidden=!open;
  (wk.items||[]).forEach(it=>{
    const item=document.createElement('div');
    item.className='yp-hist-item';
    item.dataset.id=it.id;
    item.dataset.date=it.occDate||'';
    const name=document.createElement('span');
    name.className='yp-hist-name';
    name.textContent=String(it.name||'Bill').split(' \u00b7 ')[0];
    const meta=document.createElement('span');
    meta.className='yp-hist-meta';
    const when=document.createElement('span');
    when.className='yp-hist-when';
    when.textContent=typeof ypBillWeekDateText==='function'?ypBillWeekDateText(it.occDate): (it.occDate||'');
    const amt=document.createElement('span');
    amt.className='yp-hist-amt';
    amt.textContent=typeof ypBillWeekAmountText==='function'?ypBillWeekAmountText(it):'';
    meta.append(when,amt);
    const mark=document.createElement('span');
    mark.className='yp-hist-mark '+(it.paid?'yp-hist-tick':'yp-hist-dash');
    mark.setAttribute('aria-label',it.paid?'Paid':'Not paid');
    mark.textContent=it.paid?'\u2713':'\u2013';
    item.append(name,meta,mark);
    body.appendChild(item);
  });
  row.append(btn,body);
  return row;
}
function ypOpenBills(){
  /* dates146a: Bills setup now lives in Budget and Bills */
  if(typeof ypBudgetOpenBill==='function'&&ypBudgetOpenBill())return document.getElementById('sheet');
  ypBillsInjectCss();
  ypBillsEnsure();
  if(typeof ypExclusive==='function')ypExclusive('yp-bills');
  if(typeof ypUseHome==='function')ypUseHome();
  document.getElementById('yp-bills')?.remove();
  const panel=document.createElement('div');
  panel.id='yp-bills';
  panel.setAttribute('role','dialog');
  panel.setAttribute('aria-labelledby','yp-bills-title');
  const card=document.createElement('div');
  card.className='card yp-listing';
  const shut=()=>{panel.remove();if(typeof ypUseHome==='function')ypUseHome();};
  if(typeof ypCardHeader==='function')card.appendChild(ypCardHeader({title:'Bills',titleId:'yp-bills-title',id:'yp-bills-x',onClose:shut}));
  else{const h=document.createElement('h2');h.id='yp-bills-title';h.textContent='Bills';card.appendChild(h);}
  const lead=document.createElement('p');
  lead.className='yp-bills-lead';
  lead.id='yp-bills-lead';
  lead.textContent='Set the next due date and how often it repeats for each Budget item, or add a bill the simulation does not list.';
  card.appendChild(lead);
  const list=document.createElement('div');
  list.className='yp-bills-list';
  list.id='yp-bills-list';
  card.appendChild(list);
  const close=document.createElement('button');
  close.type='button';
  close.className='yp-close';
  close.id='yp-bills-close';
  close.textContent='Close';
  close.addEventListener('click',shut);
  card.appendChild(close);
  panel.appendChild(card);
  document.body.appendChild(panel);
  ypBillsPaintList();
  return panel;
}
function ypBillsPaintList(){
  const list=document.getElementById('yp-bills-list');
  if(!list)return;
  ypBillsEnsure();
  const real=ypBillsRealList();
  list.innerHTML='';
  const realWrap=document.createElement('div');
  realWrap.id='yp-bills-real';
  if(!real.length){
    const empty=document.createElement('p');
    empty.className='yp-bills-empty';
    empty.id='yp-bills-empty';
    empty.textContent='Your Budget items will show up here once you have entered them.';
    realWrap.appendChild(empty);
  }
  real.forEach(it=>realWrap.appendChild(ypBillsRow(it)));
  realWrap.appendChild(ypBillsAddRow());
  list.appendChild(realWrap);
}
function ypBillsFreqSelect(draft,onPick,id){
  const sel=document.createElement('select');
  sel.className='yp-bill-freq-select';
  if(id)sel.id=id;
  sel.setAttribute('aria-label','How Often');
  const keys=YP_BILL_FREQ_CHOICES.slice();
  if(draft&&draft.freq==='quarter'&&keys.indexOf('quarter')<0)keys.push('quarter');
  keys.forEach(k=>{
    const o=document.createElement('option');
    o.value=k;
    o.textContent=(YP_BILL_FREQ[k]&&YP_BILL_FREQ[k].every)||YP_BILL_FREQ[k].label;
    sel.appendChild(o);
  });
  sel.value=YP_BILL_FREQ[draft&&draft.freq]?draft.freq:'month';
  sel.addEventListener('change',()=>{
    const k=sel.value;
    if(!YP_BILL_FREQ[k])return;
    if(draft)draft.freq=k;
    if(onPick)onPick(k);
  });
  return sel;
}
function ypBillsAmtPeriodRow(opts){
  opts=opts||{};
  const wrap=document.createElement('div');
  wrap.className='yp-bill-amt-row';
  if(opts.editable){
    const field=document.createElement('div');
    field.className='yp-bill-amt-field';
    const prefix=document.createElement('span');
    prefix.className='yp-bill-amt-prefix';
    prefix.textContent='$';
    const input=document.createElement('input');
    input.type='text';
    input.inputMode='decimal';
    input.autocomplete='off';
    input.placeholder='0';
    input.value=opts.amount==null||opts.amount===''?'':String(opts.amount);
    input.setAttribute('aria-label','Amount');
    if(opts.amountId)input.id=opts.amountId;
    const commit=()=>{if(opts.onAmount)opts.onAmount(input.value);};
    input.addEventListener('change',commit);
    input.addEventListener('blur',commit);
    field.append(prefix,input);
    wrap.appendChild(field);
  }else{
    const stat=document.createElement('div');
    stat.className='yp-bill-amt yp-bill-amt-static';
    stat.textContent=opts.amountText||'';
    wrap.appendChild(stat);
  }
  wrap.appendChild(ypBillsFreqSelect({freq:opts.freq},opts.onFreq,opts.freqId));
  return wrap;
}
function ypBillsDateField(labText,value,id,onChange){
  const lab=document.createElement('label');
  lab.className='yp-bill-date-lab';
  lab.textContent=labText;
  const wrap=document.createElement('div');
  wrap.className='yp-bill-date-wrap';
  const ph=document.createElement('span');
  ph.className='yp-bill-date-ph';
  ph.textContent='Not Set';
  const date=document.createElement('input');
  date.type='date';
  /* Next Due Date asks for the next payment, so dates before today can't be chosen. */
  const nextDue=labText==='Next Due Date';
  const todayIso=ypBrisbaneYmd(Date.now());
  if(nextDue)date.min=todayIso;
  let shown=ypBillParseDate(value)?value:'';
  if(nextDue&&shown&&shown<todayIso&&typeof bNextPaymentFrom==='function')shown=bNextPaymentFrom(shown,arguments[4]||'month');
  date.value=shown;
  if(id){lab.setAttribute('for',id);date.id=id;}
  date.setAttribute('aria-label',labText);
  const sync=()=>wrap.classList.toggle('yp-bill-date-empty',!ypBillParseDate(date.value));
  sync();
  date.addEventListener('input',sync);
  date.addEventListener('change',()=>{
    if(nextDue&&ypBillParseDate(date.value)&&date.value<ypBrisbaneYmd(Date.now())){
      date.value=shown>=ypBrisbaneYmd(Date.now())?shown:'';
      sync();
      date.setCustomValidity('Next Due Date can’t be before today.');
      date.reportValidity();
      return;
    }
    date.setCustomValidity('');
    sync();if(onChange)onChange(date.value);
  });
  wrap.append(ph,date);
  return [lab,wrap,date];
}
function ypBillsField(labText,input,id){
  const lab=document.createElement('label');
  lab.className='yp-bill-date-lab';
  lab.textContent=labText;
  if(id){lab.setAttribute('for',id);input.id=id;}
  return [lab,input];
}
function ypBillsAddRow(){
  const row=document.createElement('div');
  row.className='yp-bill-row yp-bill-add';
  row.id='yp-bill-add';
  const title=document.createElement('div');
  title.className='yp-bill-name';
  title.id='yp-bill-add-title';
  title.textContent='Add Your Own Bill';
  const name=document.createElement('input');
  name.type='text';
  name.autocomplete='off';
  name.maxLength=80;
  name.placeholder='Item Name';
  name.value=ypBillsAddDraft.name||'';
  name.addEventListener('input',()=>{ypBillsAddDraft.name=name.value;});
  if(!YP_BILL_FREQ[ypBillsAddDraft.freq])ypBillsAddDraft.freq='month';
  const dateParts=ypBillsDateField('Next Due Date',ypBillsAddDraft.dueDate,'yp-bill-new-date',v=>{ypBillsAddDraft.dueDate=v;},ypBillsAddDraft.freq);
  const date=dateParts[2];
  const saveBtn=document.createElement('button');
  saveBtn.type='button';
  saveBtn.className='hwb';
  saveBtn.id='yp-bill-new-save';
  saveBtn.textContent='Save';
  saveBtn.addEventListener('click',()=>{
    ypBillsAddDraft.name=name.value;
    const liveAmt=document.getElementById('yp-bill-new-amount');
    if(liveAmt)ypBillsAddDraft.amount=liveAmt.value;
    ypBillsAddDraft.dueDate=date.value;
    if(ypBillParseDate(date.value)&&date.value<ypBrisbaneYmd(Date.now())){date.setCustomValidity('Next Due Date can’t be before today.');date.reportValidity();return;}
    const rec=ypBillsAddCustom(ypBillsAddDraft);
    if(!rec){
      name.focus();
      return;
    }
    ypBillsAddDraft={name:'',amount:'',freq:'month',dueDate:''};
    ypBillsSave();
  });
  const alab=document.createElement('label');
  alab.className='yp-bill-date-lab';
  alab.textContent='Amount';
  const amtRow=ypBillsAmtPeriodRow({
    editable:true,
    amount:ypBillsAddDraft.amount,
    freq:ypBillsAddDraft.freq,
    amountId:'yp-bill-new-amount',
    freqId:'yp-bill-new-freq',
    onAmount:v=>{ypBillsAddDraft.amount=v;},
    onFreq:k=>{ypBillsAddDraft.freq=k;}
  });
  row.append(title,...ypBillsField('Item Name',name,'yp-bill-new-name'),alab,amtRow,dateParts[0],dateParts[1],saveBtn);
  return row;
}
function ypBillsEditRow(it){
  const draft=ypBillsEditDraft||{name:it.name||'',amount:String(it.amount??''),freq:YP_BILL_FREQ[it.freq]?it.freq:'month',dueDate:it.dueDate||''};
  ypBillsEditDraft=draft;
  const row=document.createElement('div');
  row.className='yp-bill-row yp-bill-add';
  row.dataset.id=it.id;
  row.id=ypBillsDomId('yp-bill-edit',it.id);
  const title=document.createElement('div');
  title.className='yp-bill-name';
  title.textContent='Edit Bill';
  const name=document.createElement('input');
  name.type='text';
  name.autocomplete='off';
  name.maxLength=80;
  name.placeholder='Item Name';
  name.value=draft.name;
  name.addEventListener('input',()=>{draft.name=name.value;});
  const dateParts=ypBillsDateField('Next Due Date',draft.dueDate,ypBillsDomId('yp-bill-edit-date',it.id),v=>{draft.dueDate=v;},draft.freq||it.freq);
  const date=dateParts[2];
  const saveBtn=document.createElement('button');
  saveBtn.type='button';
  saveBtn.className='hwb';
  saveBtn.textContent='Save';
  saveBtn.id=ypBillsDomId('yp-bill-edit-save',it.id);
  saveBtn.addEventListener('click',()=>{
    draft.name=name.value;
    const liveAmt=document.getElementById(ypBillsDomId('yp-bill-edit-amount',it.id));
    if(liveAmt)draft.amount=liveAmt.value;
    draft.dueDate=date.value;
    if(ypBillParseDate(date.value)&&date.value<ypBrisbaneYmd(Date.now())){date.setCustomValidity('Next Due Date can’t be before today.');date.reportValidity();return;}
    if(!ypBillsUpdateCustom(it.id,draft)){name.focus();return;}
    ypBillsEditId=null;ypBillsEditDraft=null;
    ypBillsSave();
  });
  const cancel=document.createElement('button');
  cancel.type='button';
  cancel.className='hwx';
  cancel.textContent='Cancel';
  cancel.addEventListener('click',()=>{ypBillsEditId=null;ypBillsEditDraft=null;ypBillsPaintList();});
  const alab=document.createElement('label');
  alab.className='yp-bill-date-lab';
  alab.textContent='Amount';
  const amtRow=ypBillsAmtPeriodRow({
    editable:true,
    amount:draft.amount,
    freq:draft.freq,
    amountId:ypBillsDomId('yp-bill-edit-amount',it.id),
    freqId:ypBillsDomId('yp-bill-edit-freq',it.id),
    onAmount:v=>{draft.amount=v;},
    onFreq:k=>{draft.freq=k;}
  });
  row.append(title,...ypBillsField('Item Name',name,ypBillsDomId('yp-bill-edit-name',it.id)),alab,amtRow,dateParts[0],dateParts[1],saveBtn,cancel);
  return row;
}
function ypBillsGameRow(it){
  const row=document.createElement('div');
  row.className='yp-bill-row';
  row.dataset.id=it.id;
  row.dataset.source=it.source||'';
  const name=document.createElement('div');
  name.className='yp-bill-name';
  name.textContent=it.name||'Bill';
  const amt=document.createElement('div');
  amt.className='yp-bill-amt yp-bill-amt-static';
  amt.textContent=ypBillsAmountText(it);
  row.append(name,amt);
  return row;
}
function ypBillsRow(it){
  if(ypBillsIsGame(it))return ypBillsGameRow(it);
  if(it.source==='custom'&&ypBillsEditId===it.id)return ypBillsEditRow(it);
  const row=document.createElement('div');
  row.className='yp-bill-row'+(ypBillsOpenId===it.id?' yp-open':'');
  row.dataset.id=it.id;
  row.dataset.source=it.source||'';
  const open=ypBillsOpenId===it.id;
  const btn=document.createElement('button');
  btn.type='button';
  btn.className='yp-bill-toggle';
  btn.setAttribute('aria-expanded',open?'true':'false');
  const name=document.createElement('span');
  name.className='yp-bill-name';
  name.textContent=it.name||'Bill';
  const right=document.createElement('span');
  right.className='yp-bill-right';
  const val=document.createElement('span');
  const hasAmt=it.amount!=null&&it.amount!==''&&+it.amount>0;
  val.className='yp-bill-val'+(hasAmt?'':' yp-bill-val-empty');
  val.textContent=hasAmt?ypNotifyMoney(it.amount):'Not Set';
  const chev=document.createElement('span');
  chev.className='yp-bill-chev';
  chev.setAttribute('aria-hidden','true');
  chev.textContent=open?'\u25B4':'\u25BE';
  right.append(val,chev);
  btn.append(name,right);
  btn.setAttribute('aria-label',(it.name||'Bill')+(hasAmt?(' '+ypNotifyMoney(it.amount)):'')+', '+(open?'hide':'show')+' details');
  const body=document.createElement('div');
  body.className='yp-bill-body';
  body.hidden=!open;
  const dateParts=ypBillsDateField('Next Due Date',it.dueDate,ypBillsDomId('yp-bill-date',it.id),v=>ypBillsSetDate(it.id,v),it.freq);
  const editable=!ypBillsIsGame(it);
  if(!ypBillParseDate(it.dueDate)){
    const hint=document.createElement('p');
    hint.className='yp-bill-blank-hint';
    hint.textContent='Set the next due date.';
    body.appendChild(hint);
  }
  if(editable){
    const alab=document.createElement('label');
    alab.className='yp-bill-date-lab';
    alab.textContent='Amount';
    body.appendChild(alab);
  }
  body.appendChild(ypBillsAmtPeriodRow({
    editable:editable,
    amount:it.amount,
    amountText:ypBillsAmountText(it),
    freq:YP_BILL_FREQ[it.freq]?it.freq:(editable?'month':'year'),
    amountId:editable?ypBillsDomId('yp-bill-amount',it.id):null,
    freqId:ypBillsDomId('yp-bill-freq',it.id),
    onAmount:editable?(v=>ypBillsSetAmount(it.id,v)):null,
    onFreq:k=>ypBillsSetFreq(it.id,k)
  }));
  body.append(dateParts[0],dateParts[1]);
  const remind=document.createElement('div');
  remind.className='yp-bill-remind';
  const lab=document.createElement('span');
  lab.textContent='Remind Me';
  const sw=document.createElement('button');
  sw.type='button';
  sw.className='switch'+(it.remind?' on':'');
  sw.setAttribute('aria-label','Remind Me');
  sw.setAttribute('aria-pressed',it.remind?'true':'false');
  sw.addEventListener('click',()=>ypBillsToggleRemind(it.id,!it.remind));
  remind.append(lab,sw);
  body.appendChild(remind);
  if(it.remind){
    const leads=document.createElement('div');
    leads.className='yp-bill-leads';
    Object.keys(YP_NOTIFY_LEADS).forEach(k=>{
      const b=document.createElement('button');
      b.type='button';
      b.textContent=YP_NOTIFY_LEADS[k].label;
      b.setAttribute('aria-pressed',(it.lead||'week')===k?'true':'false');
      b.addEventListener('click',()=>ypBillsSetLead(it.id,k));
      leads.appendChild(b);
    });
    body.appendChild(leads);
  }
  if(!ypBillsIsGame(it)&&typeof ypBillsIsSetup==='function'&&ypBillsIsSetup(it)){
    if(ypBillsDeleteId===it.id){
      const confirm=document.createElement('div');
      confirm.className='yp-bill-confirm';
      confirm.id=ypBillsDomId('yp-bill-delete-confirm',it.id);
      const q=document.createElement('p');
      q.className='yp-bill-del-q';
      q.id=ypBillsDomId('yp-bill-delete-title',it.id);
      q.textContent='Delete This Bill?';
      const hint=document.createElement('p');
      hint.className='yp-bill-del-hint';
      hint.id=ypBillsDomId('yp-bill-delete-hint',it.id);
      hint.textContent='This clears the amount and the due date.';
      const actions=document.createElement('div');
      actions.className='yp-bill-actions';
      const yes=document.createElement('button');
      yes.type='button';
      yes.className='yp-bill-del';
      yes.id=ypBillsDomId('yp-bill-delete-yes',it.id);
      yes.textContent='Delete Bill';
      yes.addEventListener('click',()=>{ypBillsDeleteId=null;ypBillsDelete(it.id);});
      const no=document.createElement('button');
      no.type='button';
      no.id=ypBillsDomId('yp-bill-delete-no',it.id);
      no.textContent='Keep';
      no.addEventListener('click',()=>{ypBillsDeleteId=null;ypBillsPaintList();});
      actions.append(yes,no);
      confirm.append(q,hint,actions);
      body.appendChild(confirm);
    }else{
      const actions=document.createElement('div');
      actions.className='yp-bill-actions';
      if(it.source==='custom'){
        const edit=document.createElement('button');
        edit.type='button';
        edit.id=ypBillsDomId('yp-bill-edit-open',it.id);
        edit.textContent='Edit';
        edit.addEventListener('click',()=>{ypBillsEditId=it.id;ypBillsEditDraft=null;ypBillsDeleteId=null;ypBillsPaintList();});
        actions.appendChild(edit);
      }
      const del=document.createElement('button');
      del.type='button';
      del.className='yp-bill-del';
      del.id=ypBillsDomId('yp-bill-delete',it.id);
      del.textContent='Delete Bill';
      del.addEventListener('click',()=>{ypBillsDeleteId=it.id;ypBillsOpenId=it.id;ypBillsPaintList();});
      actions.appendChild(del);
      body.appendChild(actions);
    }
  }
  btn.addEventListener('click',()=>{
    ypBillsOpenId=open?null:it.id;
    ypBillsPaintList();
  });
  row.append(btn,body);
  return row;
}
function ypBillsRefreshOpen(){if(document.getElementById('yp-bills-list'))ypBillsPaintList();if(document.getElementById('yp-process-bills-list'))ypProcessBillsPaint();}
function ypBillsToggleRemind(id,on){
  const it=ypBillsGet(id);if(!it||ypBillsIsGame(it))return;
  it.remind=!!on;
  it.asked=true;
  it.choice=on?'yes':'no';
  if(!YP_NOTIFY_LEADS[it.lead])it.lead='week';
  ypBillsSave();
  if(on)ypNotifyOnFirstYes();
}
function ypBillsSetLead(id,lead){
  const it=ypBillsGet(id);if(!it||ypBillsIsGame(it)||!YP_NOTIFY_LEADS[lead])return;
  it.lead=lead;
  it.leads=[lead];
  ypBillsSave();
}
function ypBillsPersist(){
  if(typeof save==='function')save();
  ypNotifySync();
  if(typeof ypSyncFeed==='function')ypSyncFeed();
  if(typeof hud==='function')hud();
}
function ypBillsSetAmount(id,raw){
  const it=ypBillsGet(id);if(!it||ypBillsIsGame(it))return;
  const amount=ypBillsReadAmount(raw);
  if(it.amount===amount)return;
  it.amount=amount;
  it.amountUser=1;
  ypBillsPersist();
}
function ypBillsSetFreq(id,freq){
  const it=ypBillsGet(id);if(!it||ypBillsIsGame(it)||!YP_BILL_FREQ[freq])return;
  if(it.freq===freq){it.freqUser=1;return;}
  it.freq=freq;
  it.freqUser=1;
  /* Persist without rebuilding the list so an iPhone select stays open on first tap. */
  ypBillsPersist();
}
function ypBillsSetDate(id,iso){
  const it=ypBillsGet(id);if(!it||ypBillsIsGame(it))return;
  const d=ypBillParseDate(iso);
  if(d&&iso<ypBrisbaneYmd(Date.now()))return;
  const next=d?iso:null;
  const day=d?d.getDate():null;
  const prev=ypBillParseDate(it.dueDate)?it.dueDate:null;
  if(prev===next){
    if(next&&day&&it.dueDay!==day)it.dueDay=day;
    return;
  }
  it.dueDate=next;
  it.dueDay=day;
  /* Persist without rebuilding the Bills list. iOS Safari often fires change
     when an empty date input is first opened; a repaint would replace the
     field and close the native picker. */
  ypBillsPersist();
}
function ypBillsNewCustomId(){
  const store=ypBillsStore();if(!store)return 'custom:1';
  store.seq=(store.seq|0)+1;
  return 'custom:'+store.seq;
}
function ypBillsReadAmount(raw){
  const n=parseFloat(String(raw==null?'':raw).replace(/[^0-9.]/g,''));
  return Number.isFinite(n)?Math.max(0,Math.round(n)):0;
}
function ypBillsAddCustom(fields){
  const name=String(fields&&fields.name||'').trim();
  if(!name)return null;
  const amount=ypBillsReadAmount(fields&&fields.amount);
  const freq=YP_BILL_FREQ[fields&&fields.freq]?fields.freq:'month';
  const dueDate=ypBillParseDate(fields&&fields.dueDate)?fields.dueDate:null;
  const dueDay=dueDate?ypBillParseDate(dueDate).getDate():null;
  const id=ypBillsNewCustomId();
  const rec=ypBillsUpsert({
    id,source:'custom',kind:'bill',name,amount,freq,dueDate,notifyType:'billDue'
  });
  if(rec){rec.freqUser=1;rec.amountUser=1;if(dueDay)rec.dueDay=dueDay;}
  if(rec){
    if(dueDate&&typeof rec.remind!=='boolean')rec.remind=true;
    if(dueDate&&!rec.remind&&rec.choice==null)rec.remind=true;
    if(rec.remind&&!YP_NOTIFY_LEADS[rec.lead])rec.lead='week';
  }
  return rec;
}
function ypBillsUpdateCustom(id,fields){
  const it=ypBillsGet(id);if(!it||it.source!=='custom')return null;
  const name=String(fields&&fields.name||'').trim();
  if(!name)return null;
  it.name=name;
  it.amount=ypBillsReadAmount(fields&&fields.amount);
  if(YP_BILL_FREQ[fields&&fields.freq]){it.freq=fields.freq;it.freqUser=1;}it.amountUser=1;
  const d=ypBillParseDate(fields&&fields.dueDate);
  it.dueDate=d?fields.dueDate:null;
  it.dueDay=d?d.getDate():null;
  return it;
}
function ypBillsIsSetup(it){
  if(!it||ypBillsIsGame(it))return false;
  if(it.source==='custom')return true;
  return (+it.amount>0)||!!ypBillParseDate(it.dueDate)||!!it.remind||!!it.amountUser;
}
function ypBillsClearPaid(id){
  const paid=ypBillsPaidMap();
  if(!paid||!id)return;
  const prefix=String(id)+'|';
  Object.keys(paid).forEach(k=>{if(k===String(id)||k.indexOf(prefix)===0)delete paid[k];});
  const st=ypBillsStore();if(st&&st.pays&&typeof st.pays==='object')delete st.pays[id];
}
function ypBillsClearNotify(it){
  if(!it||!it.id)return;
  const type=it.notifyType&&YP_NOTIFY_TYPES[it.notifyType]?it.notifyType:'billDue';
  try{ypNotifyCancel(type,it.id);Object.keys(YP_NOTIFY_LEADS).forEach(k=>ypNotifyCancel(type,it.id+'@'+k));}catch(e){}
  const n=typeof ypNotifyState==='function'?ypNotifyState():null;
  if(n&&n.fired){
    const prefix=type+':'+it.id;
    Object.keys(n.fired).forEach(k=>{if(k===prefix||k.indexOf(prefix+':')===0)delete n.fired[k];});
  }
}
function ypBillsSyncExpenseTotal(){
  const inc=(typeof G!=='undefined'&&G&&G.income)||null;
  if(!inc||!inc.ex)return;
  if(typeof expMonthly==='function'){
    try{inc.exp=Math.round(expMonthly(inc.ex)*100)/100;}catch(e){}
  }
}
function ypBillsClearExpenseBudget(id){
  if(!id||String(id).indexOf('exp:')!==0)return;
  const k=String(id).slice(4);
  const inc=(typeof G!=='undefined'&&G&&G.income)||null;
  if(!inc||!inc.ex)return;
  if(inc.ex.v===2&&Array.isArray(inc.ex.groups)){
    inc.ex.groups.forEach(g=>{
      (g.items||[]).forEach(it=>{
        if(it&&(it.billKey===k||it.id===k))it.amount=0;
      });
    });
  }else if(inc.ex.items){
    delete inc.ex.items[k];
    if(inc.ex.yearly)delete inc.ex.yearly[k];
  }
  ypBillsSyncExpenseTotal();
}
function ypBillsDeleteBudgetItem(billKey){
  if(!billKey)return;
  const store=ypBillsStore();if(!store||!store.items)return;
  const id='exp:'+billKey;
  const it=store.items[id];
  if(it){
    ypBillsClearNotify(it);
    ypBillsClearPaid(id);
    delete store.items[id];
  }
  if(ypBillsEditId===id){ypBillsEditId=null;ypBillsEditDraft=null;}
  if(ypBillsOpenId===id)ypBillsOpenId=null;
  if(ypBillsDeleteId===id)ypBillsDeleteId=null;
}
function ypBillsResetSetup(id){
  const store=ypBillsStore();
  const it=store&&store.items[id];
  if(!it||ypBillsIsGame(it)||it.source==='custom')return;
  ypBillsClearNotify(it);
  ypBillsClearPaid(id);
  ypBillsClearExpenseBudget(id);
  it.amount=0;
  delete it.amountUser;
  delete it.freqUser;
  it.freq=ypBillsDefaultFreq({id:it.id,source:it.source,freq:null});
  it.dueDate=null;
  it.dueDay=null;
  it.lastDueDate=null;
  it.remind=false;
  it.asked=false;
  it.choice=null;
  if(ypBillsEditId===id){ypBillsEditId=null;ypBillsEditDraft=null;}
  if(ypBillsOpenId===id)ypBillsOpenId=null;
  if(ypBillsDeleteId===id)ypBillsDeleteId=null;
  ypBillsSave();
}
function ypBillsDeleteCustom(id){
  const store=ypBillsStore();
  const it=store&&store.items[id];
  if(!it||it.source!=='custom')return;
  ypBillsClearNotify(it);
  ypBillsClearPaid(id);
  delete store.items[id];
  if(ypBillsEditId===id){ypBillsEditId=null;ypBillsEditDraft=null;}
  if(ypBillsOpenId===id)ypBillsOpenId=null;
  if(ypBillsDeleteId===id)ypBillsDeleteId=null;
  ypBillsSave();
}
function ypBillsDelete(id){
  const it=ypBillsGet(id);
  if(!it||ypBillsIsGame(it))return;
  if(it.source==='custom')ypBillsDeleteCustom(id);
  else ypBillsResetSetup(id);
}
function ypBillWeekFromDate(iso){
  if(!iso||typeof ypWallAt!=='function'||typeof CFG==='undefined')return NaN;
  const at=new Date(iso+'T12:00:00');
  if(!Number.isFinite(+at))return NaN;
  const nowGame=(typeof G!=='undefined'&&G)?((G.week|0)*CFG.weekMs+Math.max(0,+G.acc||0)):0;
  const gameMs=nowGame+(+at-Date.now());
  if(typeof ypWeekFromGameMs==='function')return ypWeekFromGameMs(gameMs);
  return Math.floor(gameMs/(CFG.weekMs||1));
}
function ypBillDateFromWeek(week){
  try{
    if(!Number.isFinite(+week)||typeof ypWallAt!=='function'||typeof CFG==='undefined')return '';
    const wall=ypWallAt((+week|0)*CFG.weekMs);
    const d=new Date(wall);
    if(!Number.isFinite(+d))return '';
    const m=String(d.getMonth()+1).padStart(2,'0');
    const day=String(d.getDate()).padStart(2,'0');
    return d.getFullYear()+'-'+m+'-'+day;
  }catch(e){return '';}
}
function ypOpenBillDue(id){
  /* Real-life dates are edited in Budget and Bills. Game costs keep their game-week due date. */
  const it=ypBillsGet(id);if(!it||ypBillsIsGame(it))return;
  if(ypBillsIsIncome(it)){try{if(typeof UI!=='undefined'&&UI&&typeof UI.income==='function')UI.income();}catch(e){}return;}
  if(typeof ypBudgetOpenBill==='function'&&ypBudgetOpenBill(id))return;
  const safe=(typeof CSS!=='undefined'&&CSS.escape)?CSS.escape(id):String(id).replace(/"/g,'');
  const row=document.querySelector('#yp-bills [data-id="'+safe+'"] input[type=date]');
  if(row){try{row.focus();if(typeof row.showPicker==='function')row.showPicker();}catch(e){}}
}

/* ----- One-question reminder prompt ----- */
function ypBillsAskReminder(idOrItem){
  ypBillsInjectCss();
  const id=typeof idOrItem==='string'?idOrItem:(idOrItem&&idOrItem.id);
  ypBillsEnsure();
  const it=ypBillsGet(id);if(!it||ypBillsIsGame(it))return false;
  if(it.asked)return false;
  if(document.getElementById('yp-notify-ask'))return false;
  const due=ypBillsDueLabel(it).replace(/^(Next Due Date|Due Date|Reminder Date): /,'');
  const panel=document.createElement('div');
  panel.id='yp-notify-ask';
  panel.dataset.kind='reminder';
  panel.dataset.id=it.id;
  panel.setAttribute('role','dialog');
  panel.setAttribute('aria-labelledby','yp-notify-ask-title');
  const card=document.createElement('div');
  card.className='card yp-listing';
  const finish=(yes)=>{
    const rec=ypBillsGet(it.id);
    if(rec){rec.asked=true;rec.choice=yes?'yes':'no';rec.remind=!!yes;if(yes&&!YP_NOTIFY_LEADS[rec.lead])rec.lead='week';}
    panel.remove();
    ypBillsSave();
    if(yes)ypNotifyOnFirstYes();
  };
  if(typeof ypCardHeader==='function')card.appendChild(ypCardHeader({title:'Want a Reminder for This?',titleId:'yp-notify-ask-title',id:'yp-notify-ask-x',onClose:()=>finish(false)}));
  const copy=document.createElement('p');
  copy.className='yp-approval';
  copy.id='yp-notify-ask-copy';
  const dueBit=due&&due!=='Not Set'?(' It is due '+due+'.'):'';
  copy.textContent=dueBit?(it.name||'This bill')+' is due '+due+'. Want a reminder for this?':('Want a reminder for '+(it.name||'this bill')+'?');
  const lead=document.createElement('p');
  lead.className='yp-bills-lead';
  lead.textContent='You can change this later in Bills.';
  const foot=document.createElement('div');
  foot.className='yp-step-foot';
  const yes=document.createElement('button');
  yes.type='button';yes.className='hwb';yes.id='yp-notify-ask-yes';yes.textContent='Yes';
  yes.addEventListener('click',()=>finish(true));
  const no=document.createElement('button');
  no.type='button';no.className='hwx';no.id='yp-notify-ask-no';no.textContent='No Thanks';
  no.addEventListener('click',()=>finish(false));
  foot.append(yes,no);
  card.append(copy,lead,foot);
  panel.appendChild(card);
  document.body.appendChild(panel);
  return true;
}
function ypNotifyOpenPermission(){
  ypBillsInjectCss();
  if(document.getElementById('yp-notify-ask'))return;
  const panel=document.createElement('div');
  panel.id='yp-notify-ask';
  panel.dataset.kind='permission';
  panel.setAttribute('role','dialog');
  panel.setAttribute('aria-labelledby','yp-notify-ask-title');
  const card=document.createElement('div');
  card.className='card yp-listing';
  const shut=()=>panel.remove();
  if(typeof ypCardHeader==='function')card.appendChild(ypCardHeader({title:'Allow Notifications?',titleId:'yp-notify-ask-title',id:'yp-notify-perm-x',onClose:shut}));
  const copy=document.createElement('p');
  copy.className='yp-bills-lead';
  copy.id='yp-notify-perm-copy';
  copy.textContent='We need to notify you of your important reminders and tasks?';
  const foot=document.createElement('div');
  foot.className='yp-step-foot';
  const allow=document.createElement('button');
  allow.type='button';allow.className='hwb';allow.id='yp-notify-perm-allow';allow.textContent='Allow';
  allow.addEventListener('click',async()=>{
    const n=ypNotifyState();
    if(n)n.wanted=true;
    shut();
    const perm=await ypNotifyAdapter.requestPermission();
    if(n)n.permission=perm;
    if(typeof save==='function')save();
    ypNotifySync();
  });
  const later=document.createElement('button');
  later.type='button';later.className='hwx';later.id='yp-notify-perm-later';later.textContent='Not Now';
  later.addEventListener('click',()=>{const n=ypNotifyState();if(n)n.wanted=true;if(typeof save==='function')save();shut();});
  foot.className='yp-step-foot yp-notify-pair';
  foot.append(later,allow);
  card.append(copy,foot);
  panel.appendChild(card);
  document.body.appendChild(panel);
}
function ypNotifyOnFirstYes(){
  const n=ypNotifyState();if(!n)return;
  n.wanted=true;
  if(typeof save==='function')save();
  const perm=ypNotifyPermission();
  if(perm==='granted'){ypNotifySync();return;}
  if(perm==='denied'||perm==='unsupported')return;
  if(n.permPrompted)return;
  n.permPrompted=1;
  if(typeof save==='function')save();
  ypNotifyOpenPermission();
}

function ypBillsOnCarOwned(car){
  if(!car||!car.id)return;
  ypBillsEnsure();
  const id='game:rego:'+car.id;
  const it=ypBillsGet(id);
  if(it)it._justAppeared=1;
}
function ypBillsMaybePrompt(){
  if(document.getElementById('yp-notify-ask'))return;
  if(document.getElementById('yp-apply-review'))return;
  if(document.getElementById('flow'))return;
  if(typeof ypOpenDialogs==='function'){
    const open=ypOpenDialogs().filter(id=>id&&id!=='yp-bills'&&id!=='sheet'&&id!=='drawer');
    if(open.length)return;
  }
  /* Game-cost car items no longer use reminders, and this prompt was only used for them. */
}

/* ----- Schedule sync and game-event watch ----- */
function ypBillsScheduleAll(){
  ypBillsList().forEach(it=>{
    const type=it.notifyType&&YP_NOTIFY_TYPES[it.notifyType]?it.notifyType:(it.kind==='rego'?'regoDue':'billDue');
    const key=it.id;
    ypNotifyCancel(type,key);
    Object.keys(YP_NOTIFY_LEADS).forEach(k=>ypNotifyCancel(type,key+'@'+k));
    if(ypBillsIsGame(it)||!it.remind||!ypNotifyTypeOn(type))return;
    try{
      const occ=ypBillsOccurrence(it);
      if(!occ)return;
      const dueWall=occ.dueWall,label=occ.label;
      const msg=ypBillsRemindText(it,label);
      /* one device notification per chosen lead time that is still ahead */
      let any=false;
      ypBillLeads(it).forEach(k=>{
        const at=dueWall-YP_NOTIFY_LEADS[k].ms;
        if(at>Date.now()+1000){any=true;ypNotifySchedule(type,key+'@'+k,at,YP_NOTIFY_TYPES[type].label,msg,it.id);}
      });
      if(!any&&dueWall>Date.now()+1000)ypNotifySchedule(type,key,dueWall,YP_NOTIFY_TYPES[type].label,msg,it.id);
    }catch(e){}
  });
}
function ypBillsOccurrence(it,iso){
  if(!it)return null;
  const type=it.notifyType&&YP_NOTIFY_TYPES[it.notifyType]?it.notifyType:(it.kind==='rego'?'regoDue':'billDue');
  const dateIso=ypBillParseDate(iso)?iso:(ypBillParseDate(it.dueDate)?it.dueDate:'');
  if(dateIso){
    const dueWall=ypBillDueWall(dateIso);
    if(!Number.isFinite(dueWall))return null;
    return {type,dueWall,label:ypBillDateLabel(dateIso)||dateIso,occ:dateIso};
  }
  if(ypBillsIsGame(it)){
    const w=Number.isFinite(+iso)?+iso:(Number.isFinite(it.nextWeek)?it.nextWeek:ypBillsNextWeek(it));
    if(!Number.isFinite(w))return null;
    let dueWall=NaN;
    try{if(typeof ypWallAt==='function'&&typeof CFG!=='undefined')dueWall=ypWallAt(w*CFG.weekMs);}catch(e){}
    if(!Number.isFinite(dueWall))return null;
    const label=typeof ypGameWeekLabel==='function'?ypGameWeekLabel(w):('Week '+w);
    return {type,dueWall,label,occ:'w'+w};
  }
  return null;
}
function ypBillsFireOccurrence(it,iso,past){
  if(!it||ypBillsIsGame(it)||ypBillsIsSavings(it)||!it.remind)return false;
  const rec=ypBillsOccurrence(it,iso);
  if(!rec)return false;
  if(!ypNotifyTypeOn(rec.type))return false;
  const n=ypNotifyState();
  const fired=(n&&n.fired)||{};
  const base=rec.type+':'+it.id+':'+rec.occ;
  const leads=ypBillLeads(it);
  const keyOf=k=>base+'@'+k;
  const sent=k=>!!fired[keyOf(k)]||(k===it.legacyLead&&!!fired[base]);
  const msg=ypBillsRemindText(it,rec.label);
  if(past){
    /* a missed due date gets one notice, unless a lead-time one already went out */
    if(fired[base]||leads.some(sent))return false;
    return ypNotifyEvent(rec.type,msg,it.id,{key:base});
  }
  const now=Date.now();
  const due=leads.filter(k=>now>=rec.dueWall-YP_NOTIFY_LEADS[k].ms);
  if(!due.length)return false;
  /* if several lead times are already past, send only the closest one and mark the others as sent */
  const pick=due.reduce((a,k)=>YP_NOTIFY_LEADS[k].ms<YP_NOTIFY_LEADS[a].ms?k:a,due[0]);
  let changed=false;
  due.forEach(k=>{if(k!==pick&&!fired[keyOf(k)]&&n){n.fired[keyOf(k)]=1;changed=true;}});
  if(sent(pick)){if(changed&&typeof save==='function')save();return false;}
  return ypNotifyEvent(rec.type,msg,it.id,{key:keyOf(pick)});
}
function ypBillsFireDue(){
  ypBillsList().forEach(it=>ypBillsFireOccurrence(it));
}
function ypNotifyWatchSettlements(){
  const week=(typeof G!=='undefined'&&G)?(G.week|0):0;
  const seen=new Map();
  const add=(id,settleWeek,settleGameMs,status)=>{
    if(!id)return;
    const w=Number.isFinite(+settleWeek)?+settleWeek|0:(typeof ypWeekFromGameMs==='function'&&Number.isFinite(+settleGameMs)?ypWeekFromGameMs(settleGameMs):NaN);
    seen.set(String(id),{id,week:w,gameMs:+settleGameMs,status});
  };
  try{
    if(typeof ypBuySettling==='function')ypBuySettling().forEach(b=>{if(b)add(b.id,b.settleWeek,b.settleGameMs,b.status||'contract');});
  }catch(e){}
  try{
    if(typeof ypBuyHeld==='function')ypBuyHeld().forEach(b=>{
      if(!b)return;
      if(b.status==='contract'||b.status==='settling')add(b.id,b.settleWeek,b.settleGameMs,b.status);
    });
  }catch(e){}
  try{
    if(typeof allProps==='function')allProps().forEach(([id,p])=>{if(p&&p.status==='settling')add(id,p.settleWk,null,'settling');});
  }catch(e){}
  const n=ypNotifyState();
  seen.forEach(row=>{
    const settleKey='houseSettled:'+row.id;
    const settlingKey='houseSettling:'+row.id;
    if(Number.isFinite(row.week)&&row.week<=week){
      ypNotifyCancel('houseSettling',row.id);
      if(n&&!n.fired[settleKey]){
        if(n._seenSettling&&n._seenSettling[row.id]){
          ypNotifyEvent('houseSettled','Your house has settled.',row.id,{key:settleKey});
        }else{
          n.fired[settleKey]=1;
        }
      }
      return;
    }
    if(!n._seenSettling)n._seenSettling={};
    n._seenSettling[row.id]=1;
    let wall=NaN;
    try{
      if(Number.isFinite(row.gameMs)&&typeof ypWallAt==='function')wall=ypWallAt(row.gameMs);
      else if(Number.isFinite(row.week)&&typeof ypWallAt==='function'&&typeof CFG!=='undefined')wall=ypWallAt(row.week*CFG.weekMs);
    }catch(e){}
    if(Number.isFinite(wall)&&wall>Date.now()){
      const ahead=wall-86400000;
      const when=ahead>Date.now()+1000?ahead:wall;
      const weekLab=Number.isFinite(row.week)&&(typeof ypGameWeekLabel==='function'?ypGameWeekLabel(row.week):('Week '+row.week));
      ypNotifySchedule('houseSettling',row.id,when,'House Settling','A house settlement is coming up'+(weekLab?(' in '+weekLab):'')+'.',row.id);
    }
  });
}
function ypNotifyWatchRentals(){
  try{
    const store=typeof ypReadStock==='function'?ypReadStock():null;
    (store&&store.rentals||[]).forEach(r=>{
      if(!r||(r.status!=='approved'&&r.status!=='active'))return;
      if(r.owner==='player'&&r.status==='active')return;
      if(r.status==='approved'||(r.notified==='approved')){
        ypNotifyEvent('rentalApproved','Your rental has been approved.',r.id||r.footprintId,{key:'rentalApproved:'+(r.id||'')});
      }
    });
  }catch(e){}
}
function ypNotifySync(){
  if(typeof G==='undefined'||!G)return;
  ypNotifyState();
  ypBillsEnsure();
  ypBillsFireDue();
  ypBillsScheduleAll();
  try{if(typeof ypCareerExpirySync==='function')ypCareerExpirySync();}catch(e){}
  ypNotifyWatchSettlements();
  /* restore any saved web timers after reload */
  const n=ypNotifyState();
  if(n&&n.schedules&&ypNotifyCanPush()){
    Object.keys(n.schedules).forEach(id=>{
      const s=n.schedules[id];
      if(!s||!ypNotifyTypeOn(s.type))return;
      if(!(+s.at>Date.now()-1000))return;
      ypNotifyAdapter.schedule(id,s.at,s.title,s.body,{type:s.type,id:s.id});
    });
  }
}
let ypNotifyTickBusy=0;
function ypNotifyTick(){
  if(ypNotifyTickBusy)return;
  ypNotifyTickBusy=1;
  try{
    ypBillsEnsure();
    ypBillsFireDue();
    try{if(typeof ypCareerExpiryFire==='function')ypCareerExpiryFire();}catch(e){}
    ypNotifyWatchSettlements();
    ypNotifyWatchRentals();
    ypBillsMaybePrompt();
  }catch(e){}
  ypNotifyTickBusy=0;
}

/* ----- Settings block ----- */
function ypNotifySettingsHtml(){
  const prefs=ypNotifyPrefs();
  const rows=Object.keys(YP_NOTIFY_TYPES).map(type=>{
    const T=YP_NOTIFY_TYPES[type];
    const on=prefs[type]!==false?' on':'';
    return `<div class="fin" style="display:flex;align-items:center;gap:12px"><span style="flex:1"><b>${ypNotifyEsc(T.label)}</b></span><button class="switch${on}" id="yp-pref-${type}" onclick="ypNotifySetPref('${type}',!ypNotifyPrefOn('${type}'));UI.settings()" aria-label="${ypNotifyEsc(T.label)}"></button></div>`;
  }).join('');
  const perm=ypNotifyPermission();
  const note=perm==='granted'?'Reminders can appear on this device when Your Plot is open or in the background.'
    :(perm==='denied'?'Notifications are turned off in the browser. You can still use in-app reminders from the bell.'
    :'Turn on Remind Me for a bill to be asked about notifications on this device.');
  return `<div class="pcard" id="yp-notify-settings"><div class="ctitle">Notifications</div>${rows}<div class="sub">${note}</div></div>`;
}

function ypBillsFeedKey(){
  try{
    return ypBillsWeekLabel();
  }catch(e){return '';}
}

/* ----- hooks into existing game functions (expense entry itself is not changed) ----- */
function ypNotifyHook(){
  if(typeof clockStep==='function'&&!clockStep.__ypNotify){
    const orig=clockStep;
    clockStep=function(){const r=orig.apply(this,arguments);try{ypNotifyTick();}catch(e){}return r;};
    clockStep.__ypNotify=1;
  }
  if(typeof expSave==='function'&&!expSave.__ypNotify){
    const orig=expSave;
    expSave=function(){const r=orig.apply(this,arguments);try{if(r!==false){ypBillsSyncFromExpenses();ypBillsSave();}}catch(e){}return r;};
    expSave.__ypNotify=1;
  }
  if(typeof ypFinishCarHandover==='function'&&!ypFinishCarHandover.__ypNotify){
    const orig=ypFinishCarHandover;
    ypFinishCarHandover=function(rec){
      const before=rec&&(rec.handedOver||rec.status==='owned');
      const out=orig.apply(this,arguments);
      try{
        if(out&&!before&&(out.handedOver||out.status==='owned')){
          ypBillsOnCarOwned(out);
          if(out.pay==='finance')ypNotifyEvent('financeApproved','Your car finance is approved and the car has been handed over.',out.id,{key:'financeApproved:'+out.id});
        }
      }catch(e){}
      return out;
    };
    ypFinishCarHandover.__ypNotify=1;
  }
  if(typeof ypOpenCarCongrats==='function'&&!ypOpenCarCongrats.__ypNotify){
    const orig=ypOpenCarCongrats;
    ypOpenCarCongrats=function(car){
      const r=orig.apply(this,arguments);
      try{
        ypBillsOnCarOwned(car);
        const btn=document.getElementById('yp-car-congrats-done');
        if(btn&&!btn.__ypNotify){
          btn.__ypNotify=1;
          btn.addEventListener('click',()=>{setTimeout(()=>{try{ypBillsMaybePrompt();}catch(e){}},400);},{once:true});
        }
      }catch(e){}
      return r;
    };
    ypOpenCarCongrats.__ypNotify=1;
  }
  if(typeof ypWeekCard==='function'&&!ypWeekCard.__ypNotify){
    /* bills due this week still feed the Real Week card via ypBillsDueThisWeek / ypBillsFeedKey */
    ypWeekCard.__ypNotify=1;
  }
  if(typeof ypFeedStateKey==='function'&&!ypFeedStateKey.__ypNotify){
    const orig=ypFeedStateKey;
    ypFeedStateKey=function(){const k=orig.apply(this,arguments);try{return k+'|'+ypBillsFeedKey();}catch(e){return k;}};
    ypFeedStateKey.__ypNotify=1;
  }
  if(typeof UI==='object'&&UI){
    if(typeof UI.settings==='function'&&!UI.settings.__ypNotify){
      const orig=UI.settings.bind(UI);
      UI.settings=function(){
        const r=orig.apply(this,arguments);
        try{
          const sheet=UI.el||document.getElementById('sheet');
          if(sheet&&!sheet.querySelector('#yp-notify-settings')){
            const box=document.createElement('div');
            box.innerHTML=ypNotifySettingsHtml();
            const saves=sheet.querySelector('.yp-settings-rows');
            const node=box.firstElementChild;
            if(node&&saves)saves.parentNode.insertBefore(node,saves);
            else if(node)(sheet.querySelector('.pane')||sheet).appendChild(node);
          }
        }catch(e){}
        return r;
      };
      UI.settings.__ypNotify=1;
    }
  }
}

(function ypNotifyBoot(){
  ypNotifyRegisterWorker();
  const start=()=>{
    try{ypNotifyHook();ypNotifyState();if(typeof G!=='undefined'&&G){ypBillsEnsure();ypNotifySync();}}catch(e){}
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(start,0));
  else setTimeout(start,0);
  let k=0;const t=setInterval(()=>{try{ypNotifyHook();}catch(e){} if(++k>40)clearInterval(t);},250);
})();

/* ===== Multiplayer request notifications (Connections, Share Rental, Co-ownership, Boarding) =====
   Checks the server for incoming requests on every tab while signed in and the app is visible,
   keeps pending requests in the bell list, and pops up a banner once per new request on this device.
   Reads only (list RPCs). yp-cloud.js is not changed. */
(function ypMpNotifyBoot(){
'use strict';
if(window.ypMpNotifyLoaded)return;window.ypMpNotifyLoaded=1;

const MP_TYPES={
  mpConnection:{label:'Connection Request',icon:'user',col:'#f47b20'},
  mpShareRental:{label:'Share Rental Invite',icon:'dollar',col:'#164ea3'},
  mpCoOwnership:{label:'Co-ownership Sign-Off',icon:'handshake',col:'#0b2545'},
  mpBoarding:{label:'Boarding Invite',icon:'door',col:'#b8410a'},
  mpConnAccepted:{label:'Connection Accepted',icon:'user',col:'#1d6b36'},
  mpShareUpdate:{label:'Share Rental Update',icon:'dollar',col:'#164ea3'},
  mpCoUpdate:{label:'Co-ownership Update',icon:'handshake',col:'#0b2545'},
  mpBoardUpdate:{label:'Boarding Update',icon:'door',col:'#b8410a'}
};
const MP_POLL_MS=27000;
const MP_FIRST_MS=2500;
const MP_POP_MS=8000;
let mpMock=null;          /* test-only data set by window.ypMpNotifyPreview */
let mpBusy=false;
let mpTimer=null;
let mpLastCheck=0;
let mpQueue=[];           /* banners waiting to show */
let mpShowing=null;
let mpPopTimer=null;
const mpPending={};       /* uid -> {key: item} from the latest successful checks */

function mpEsc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function mpCloud(){return window.ypCloud||null;}
function mpUser(){const c=mpCloud();return c&&c.user?c.user:null;}
function mpUid(){if(mpMock)return mpMock.uid||'preview-me';const u=mpUser();return u&&u.id?String(u.id):null;}
function mpSignedIn(){return !!mpMock||!!mpUser();}
function mpVisible(){return document.visibilityState==='visible';}
function mpGameReady(){try{return typeof G!=='undefined'&&!!G;}catch(e){return false;}}

function mpRegisterTypes(){
  try{
    if(typeof NOTIF_TYPES==='object'&&NOTIF_TYPES)Object.keys(MP_TYPES).forEach(k=>{if(!NOTIF_TYPES[k])NOTIF_TYPES[k]=Object.assign({},MP_TYPES[k]);});
  }catch(e){}
}

/* ----- localStorage: which requests have already popped up on this device, per player ----- */
function mpRead(key){try{const v=JSON.parse(localStorage.getItem(key)||'null');return v&&typeof v==='object'?v:{};}catch(e){return {};}}
function mpWrite(key,obj){try{localStorage.setItem(key,JSON.stringify(obj));}catch(e){}}
function mpPoppedKey(uid){return 'yp.mpNotify.popped.'+uid;}
function mpKnownKey(uid){return 'yp.mpNotify.pending.'+uid;}
function mpSnapKey(uid){return 'yp.mpNotify.snap.'+uid;}      /* last seen statuses, to spot responses */
function mpRespKey(uid){return 'yp.mpNotify.resp.'+uid;}      /* response notices already shown on this device */

/* ----- fetching (read-only list calls) ----- */
function mpRpc(name){
  const c=mpCloud();
  if(!c||!c.sb||typeof c.sb.rpc!=='function')return Promise.reject(new Error('no server'));
  return Promise.resolve(c.sb.rpc(name,{})).then(r=>{if(r&&r.error)throw new Error('rpc');return Array.isArray(r&&r.data)?r.data:[];});
}
function mpSource(fnName,prop){
  try{const f=window[fnName];if(typeof f==='function'){const s=f();if(s&&s.preview)return Promise.resolve(Array.isArray(s[prop])?(s.loaded===false?null:s[prop]):null);}}catch(e){}
  return null;
}
function mpFetch(kind,rpcName,srcName,prop,mockProp){
  if(mpMock){const v=mpMock[mockProp];return Promise.resolve(Array.isArray(v)?v:[]);}
  const local=mpSource(srcName,prop);
  if(local)return local;
  return mpRpc(rpcName).then(v=>v,()=>null); /* null = could not check, keep what we had */
}

/* ----- turn rows into incoming items ----- */
function mpMoney(n){return '$'+Math.round(+n||0).toLocaleString('en-AU');}
function mpItemsFrom(conn,share,co,board,uid){
  const out=[];
  (conn||[]).forEach(r=>{
    if(!r||r.status!=='pending'||r.direction!=='incoming')return;
    const who=r.other_name||'A player';
    out.push({key:'conn:'+r.id,type:'mpConnection',who,title:'Connection Request',msg:who+' wants to connect with you.',bell:who+' sent you a Connection request. Open Sim Connections to accept or decline.'});
  });
  (share||[]).forEach(d=>{
    if(!d||d.status!=='pending'||d.my_status!=='pending')return;
    const who=d.initiator_name||'A player';
    const where=d.property_title||'a rental';
    out.push({key:'share:'+d.id,type:'mpShareRental',who,title:'Share Rental Invite',msg:who+' invited you to share a rental at '+where+'.',bell:who+' invited you to share a rental at '+where+'. Open Sim Connections to accept or decline.'});
  });
  (co||[]).forEach(d=>{
    if(!d||d.status==='declined'||d.status==='cancelled'||d.status==='settled')return;
    const rounds=Array.isArray(d.rounds)?d.rounds:[];
    const pr=rounds.find(x=>x&&x.status==='pending_approval');
    if(!pr)return;
    const mine=(Array.isArray(pr.approvals)?pr.approvals:[]).find(a=>a&&String(a.user_id)===String(uid));
    if(!mine||mine.decision!=='pending')return;
    const who=pr.proposed_by_name||'A co-owner';
    const where=d.property_title||'a property';
    out.push({key:'co:'+d.id+':'+pr.id,type:'mpCoOwnership',who,title:'Co-ownership Sign-Off',msg:who+' needs your sign-off on a co-ownership offer for '+where+'.',bell:'A co-ownership offer for '+where+' needs your sign-off'+(pr.proposed_by_name?' (proposed by '+pr.proposed_by_name+')':'')+'. Open Sim Property to approve or decline.'});
  });
  (board||[]).forEach(r=>{
    if(!r||r.status!=='pending'||r.my_role!=='boarder')return;
    const who=r.host_name||'A player';
    const where=r.property_title||'their home';
    out.push({key:'board:'+r.id,type:'mpBoarding',who,title:'Boarding Invite',msg:who+' invited you to board at '+where+'.',bell:who+' invited you to board at '+where+'. Open Sim Connections to accept or decline.'});
  });
  return out;
}


/* ----- responses from the other end (sender / other members get told) -----
   Each successful check saves a snapshot of statuses per player. The next check compares against it,
   so only real changes pop up. The first check on a device only saves the snapshot (no old news). */
function mpSnapOf(conn,share,co,board){
  const snap={conn:{},share:{},co:{},board:{}};
  (conn||[]).forEach(r=>{if(r&&r.id!=null)snap.conn[r.id]={s:r.status,d:r.direction,n:r.other_name||'A player'};});
  (share||[]).forEach(d=>{
    if(!d||d.id==null)return;
    const mem={};(d.members||[]).forEach(m=>{if(m)mem[String(m.user_id||m.id||m.display_name||'')]=m.status;});
    snap.share[d.id]={s:d.status,role:d.my_role,my:d.my_status,t:d.property_title||'a rental',mem,names:Object.fromEntries((d.members||[]).filter(Boolean).map(m=>[String(m.user_id||m.id||m.display_name||''),m.display_name||'A housemate']))};
  });
  (co||[]).forEach(d=>{
    if(!d||d.id==null)return;
    const rounds={};
    (Array.isArray(d.rounds)?d.rounds:[]).forEach(r=>{
      if(!r||r.id==null)return;
      const ap={};(Array.isArray(r.approvals)?r.approvals:[]).forEach(a=>{if(a&&a.user_id!=null)ap[String(a.user_id)]={d:a.decision,n:a.display_name||'A co-owner'};});
      rounds[r.id]={s:r.status,by:r.proposed_by_name||'',ap};
    });
    snap.co[d.id]={s:d.status,t:d.property_title||d.property_id||'a property',rounds};
  });
  (board||[]).forEach(r=>{if(r&&r.id!=null)snap.board[r.id]={s:r.status,role:r.my_role,bn:r.boarder_name||r.other_name||'Your boarder',t:r.property_title||'your home'};});
  return snap;
}
function mpRespItem(key,type,title,msg){return {key,type,title,msg,bell:msg,resp:true};}
function mpResponses(uid,prev,now,ok){
  const out=[];
  if(!prev)return out;
  /* Connections: a request I sent is now accepted */
  if(ok[0]&&prev.conn&&now.conn){
    Object.keys(prev.conn).forEach(id=>{
      const a=prev.conn[id],b=now.conn[id];
      if(a&&a.s==='pending'&&a.d==='outgoing'&&b&&b.s==='accepted'){
        const who=b.n||a.n;
        out.push(mpRespItem('resp:conn:'+id+':accepted','mpConnAccepted','Connection Accepted',who+' accepted your connection request.'));
      }
    });
  }
  /* Share Rental: a housemate accepted or declined, or the deal became active */
  if(ok[1]&&prev.share&&now.share){
    Object.keys(prev.share).forEach(id=>{
      const a=prev.share[id],b=now.share[id];
      if(!a)return;
      const where=(b&&b.t)||a.t;
      let someone=false;
      if(b){
        Object.keys(a.mem||{}).forEach(k=>{
          const was=(a.mem||{})[k],is=(b.mem||{})[k];
          const name=(b.names||{})[k]||(a.names||{})[k]||'A housemate';
          if(was==='pending'&&is==='accepted'){someone=true;if(b.s==='active')return;out.push(mpRespItem('resp:share:'+id+':'+k+':accepted','mpShareUpdate','Share Rental Update',name+' accepted the Share Rental at '+where+'.'));}
          else if(was==='pending'&&(is==='declined'||is==='cancelled')){someone=true;out.push(mpRespItem('resp:share:'+id+':'+k+':declined','mpShareUpdate','Share Rental Update',name+' declined the Share Rental at '+where+'.'));}
        });
        if(a.s==='pending'&&b.s==='active')out.push(mpRespItem('resp:share:'+id+':active','mpShareUpdate','Share Rental Active','Everyone accepted! Your Share Rental at '+where+' is now active.'));
        else if(a.s==='pending'&&(b.s==='declined'||b.s==='cancelled')&&!someone&&a.my!=='pending')out.push(mpRespItem('resp:share:'+id+':'+b.s,'mpShareUpdate','Share Rental Update','The Share Rental at '+where+' was '+b.s+'.'));
      }else if(a.s==='pending'&&a.my!=='pending'){
        /* deal no longer listed: nothing reliable to say */
      }
    });
  }
  /* Co-ownership: another co-owner approved or declined a round, or the deal settled / was declined */
  if(ok[2]&&prev.co&&now.co){
    Object.keys(prev.co).forEach(id=>{
      const a=prev.co[id],b=now.co[id];
      if(!a)return;
      const where=(b&&b.t)||a.t;
      if(b){
        Object.keys(a.rounds||{}).forEach(rid=>{
          const ra=a.rounds[rid],rb=(b.rounds||{})[rid];
          if(!ra||!rb)return;
          Object.keys(ra.ap||{}).forEach(u=>{
            if(String(u)===String(uid))return; /* my own decision */
            const was=ra.ap[u]&&ra.ap[u].d,is=rb.ap[u]&&rb.ap[u].d;
            const name=(rb.ap[u]&&rb.ap[u].n)||(ra.ap[u]&&ra.ap[u].n)||'A co-owner';
            const yours='the ';
            if(was==='pending'&&is==='approved')out.push(mpRespItem('resp:co:'+id+':'+rid+':'+u+':approved','mpCoUpdate','Co-ownership Update',name+' approved '+yours+'co-ownership offer on '+where+'.'));
            else if(was==='pending'&&is==='declined')out.push(mpRespItem('resp:co:'+id+':'+rid+':'+u+':declined','mpCoUpdate','Co-ownership Update',name+' declined '+yours+'co-ownership offer on '+where+'.'));
          });
        });
        if(a.s!=='settled'&&b.s==='settled')out.push(mpRespItem('resp:co:'+id+':settled','mpCoUpdate','Co-ownership Settled','All co-owners approved and '+where+' has settled.'));
        else if(a.s!=='declined'&&b.s==='declined')out.push(mpRespItem('resp:co:'+id+':declined','mpCoUpdate','Co-ownership Update','The co-ownership offer on '+where+' was declined.'));
      }
    });
  }
  /* Boarding: the boarder answered my invite */
  if(ok[3]&&prev.board&&now.board){
    Object.keys(prev.board).forEach(id=>{
      const a=prev.board[id],b=now.board[id];
      if(!a||a.role!=='host'||a.s!=='pending'||!b)return;
      if(b.s==='active')out.push(mpRespItem('resp:board:'+id+':accepted','mpBoardUpdate','Boarding Update',b.bn+' accepted your Boarding invite for '+b.t+'.'));
      else if(b.s==='declined')out.push(mpRespItem('resp:board:'+id+':declined','mpBoardUpdate','Boarding Update',b.bn+' declined your Boarding invite for '+b.t+'.'));
    });
  }
  return out;
}
function mpSaveSnap(uid,prev,now,ok){
  const merged=prev?JSON.parse(JSON.stringify(prev)):{conn:{},share:{},co:{},board:{}};
  ['conn','share','co','board'].forEach((k,i)=>{if(ok[i])merged[k]=now[k];});
  mpWrite(mpSnapKey(uid),merged);
}
function mpAddRespBell(uid,items){
  if(!mpGameReady()||!items.length)return;
  mpRegisterTypes();
  G.notifs=Array.isArray(G.notifs)?G.notifs:[];
  const have={};G.notifs.forEach(n=>{if(n&&n.mpResp)have[n.mpResp]=1;});
  const add=items.filter(it=>!have[it.key]).map(it=>({type:it.type,msg:it.bell,id:null,mp:it.key,mpResp:it.key,mpUid:uid,w:G.week,t:Date.now(),read:false}));
  if(!add.length)return;
  G.notifs=add.reverse().concat(G.notifs);
  if(G.notifs.length>150)G.notifs.length=150;
  try{if(typeof badge==='function')badge();}catch(e){}
  try{if(typeof save==='function')save();}catch(e){}
  try{const sh=document.getElementById('sheet');if(sh&&sh.classList.contains('open')&&/Notifications/.test((sh.querySelector('h2')||{}).textContent||'')&&typeof UI==='object'&&UI&&typeof UI.notifs==='function')UI.notifs();}catch(e){}
}
/* ----- bell list sync ----- */
function mpSyncBell(uid,items){
  if(!mpGameReady())return;
  mpRegisterTypes();
  G.notifs=Array.isArray(G.notifs)?G.notifs:[];
  const live={};items.forEach(it=>{live[it.key]=it;});
  const before=G.notifs.length;
  let changed=false;
  G.notifs=G.notifs.filter(n=>{
    if(!n||!n.mp)return true;
    if(n.mpUid&&n.mpUid!==uid){changed=true;return false;}
    if(n.mpResp)return true;
    if(!live[n.mp]){changed=true;return false;}
    return true;
  });
  const have={};G.notifs.forEach(n=>{if(n&&n.mp)have[n.mp]=n;});
  const add=[];
  items.forEach(it=>{
    const ex=have[it.key];
    if(ex){if(ex.msg!==it.bell){ex.msg=it.bell;changed=true;}return;}
    add.push({type:it.type,msg:it.bell,id:null,mp:it.key,mpUid:uid,w:G.week,t:Date.now(),read:false});
  });
  if(add.length){G.notifs=add.reverse().concat(G.notifs);changed=true;}
  if(G.notifs.length>150)G.notifs.length=150;
  if(changed||before!==G.notifs.length){
    try{if(typeof badge==='function')badge();}catch(e){}
    try{if(typeof save==='function')save();}catch(e){}
    try{const sh=document.getElementById('sheet');if(sh&&sh.classList.contains('open')&&/Notifications/.test((sh.querySelector('h2')||{}).textContent||'')&&typeof UI==='object'&&UI&&typeof UI.notifs==='function')UI.notifs();}catch(e){}
  }
}

/* ----- banner ----- */
function mpCss(){
  if(document.getElementById('yp-mp-notify-css'))return;
  const s=document.createElement('style');s.id='yp-mp-notify-css';
  s.textContent=
  '#yp-mp-pop{position:fixed;left:12px;right:12px;z-index:12050;max-width:520px;margin:0 auto;box-sizing:border-box;display:flex;align-items:flex-start;gap:12px;padding:14px 12px 14px 14px;background:#fff;border:1px solid rgba(20,33,61,.08);border-left:6px solid #f47b20;border-radius:18px;box-shadow:0 14px 36px rgba(11,37,69,.28);color:#14213d;font-family:Inter,system-ui,sans-serif;cursor:pointer;opacity:0;transform:translateY(-14px);transition:opacity .22s ease,transform .22s ease}'+
  '#yp-mp-pop.show{opacity:1;transform:translateY(0)}'+
  '#yp-mp-pop .yp-mp-ico{flex:0 0 auto;width:40px;height:40px;border-radius:50%;background:#fff1e2;color:#b8410a;display:flex;align-items:center;justify-content:center}'+
  '#yp-mp-pop .yp-mp-ico svg{width:22px;height:22px}'+
  '#yp-mp-pop .yp-mp-main{flex:1;min-width:0}'+
  '#yp-mp-pop .yp-mp-title{margin:0 0 3px;color:#f47b20;font:800 13px/1.2 Inter,system-ui,sans-serif;letter-spacing:.02em;text-transform:uppercase}'+
  '#yp-mp-pop .yp-mp-msg{margin:0;color:#14213d;font:600 15.5px/1.35 Inter,system-ui,sans-serif;overflow-wrap:anywhere}'+
  '#yp-mp-pop .yp-mp-actions{display:flex;align-items:center;gap:10px;margin-top:10px}'+
  '#yp-mp-pop .yp-mp-view{appearance:none;-webkit-appearance:none;min-height:38px;margin:0;padding:0 18px;border:0;border-radius:999px;background:#b8410a;color:#fff;font:700 14px/1.2 Inter,system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 14px rgba(196,71,11,.25)}'+
  '#yp-mp-pop .yp-mp-more{color:#3d4a63;font:600 13px/1.2 Inter,system-ui,sans-serif}'+
  '#yp-mp-pop .yp-mp-x{appearance:none;-webkit-appearance:none;flex:0 0 auto;width:36px;height:36px;margin:-4px -4px 0 0;border:0;border-radius:50%;background:#eef2f7;color:#14213d;font:700 20px/1 Inter,system-ui,sans-serif;cursor:pointer;display:flex;align-items:center;justify-content:center}';
  document.head.appendChild(s);
}
function mpPlacePop(el){
  let top=0;
  try{const h=document.querySelector('header');if(h){const r=h.getBoundingClientRect();if(r.height>0&&r.bottom>0)top=r.bottom;}}catch(e){}
  if(!top){try{top=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sat'))||0;top+=72;}catch(e){top=72;}}
  el.style.top=Math.round(top+10)+'px';
}
function mpHidePop(then){
  const el=document.getElementById('yp-mp-pop');
  clearTimeout(mpPopTimer);mpPopTimer=null;
  mpShowing=null;
  if(!el){if(then)then();return;}
  el.classList.remove('show');
  setTimeout(()=>{if(el.parentNode&&!el.classList.contains('show'))el.remove();if(then)then();},240);
}
function mpShowNext(){
  if(mpShowing||!mpQueue.length)return;
  if(!mpVisible())return;
  mpCss();
  const it=mpQueue.shift();
  mpShowing=it;
  const old=document.getElementById('yp-mp-pop');if(old)old.remove();
  const el=document.createElement('div');el.id='yp-mp-pop';
  el.setAttribute('role','alert');el.setAttribute('aria-live','assertive');
  el.dataset.mpKey=it.key;
  const more=mpQueue.length?'<span class="yp-mp-more">+'+mpQueue.length+' more</span>':'';
  el.innerHTML='<span class="yp-mp-ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg></span>'+
    '<div class="yp-mp-main"><p class="yp-mp-title">'+mpEsc(it.title)+'</p><p class="yp-mp-msg">'+mpEsc(it.msg)+'</p>'+
    '<div class="yp-mp-actions"><button type="button" class="yp-mp-view">View</button>'+more+'</div></div>'+
    '<button type="button" class="yp-mp-x" aria-label="Dismiss">&times;</button>';
  document.body.appendChild(el);
  mpPlacePop(el);
  requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('show')));
  el.addEventListener('click',e=>{
    if(e.target.closest('.yp-mp-x')){e.stopPropagation();mpHidePop(mpShowNext);return;}
    mpQueue=[];
    mpHidePop();
    mpOpenForNotif(it);
  });
  mpPopTimer=setTimeout(()=>mpHidePop(mpShowNext),MP_POP_MS);
}

/* ----- which feed card a multiplayer notification belongs to ----- */
const MP_MODS={conn:function(){return window.ypConnections;},share:function(){return window.ypShareRental;},co:function(){return window.ypCoOwnership;},board:function(){return window.ypBoarding;}};
function mpSyncModules(res){
  ['conn','share','co','board'].forEach((k,i)=>{
    const rows=res[i];if(!Array.isArray(rows))return;
    const m=MP_MODS[k]();
    if(m&&typeof m.syncFromNotify==='function')m.syncFromNotify(rows);
  });
}
function mpReload(kinds){kinds.forEach(k=>{try{const m=MP_MODS[k]();if(m&&typeof m.reload==='function')m.reload();}catch(e){}});}
function mpIsCoNotif(x){
  if(!x)return false;
  const key=String(x.mp||x.key||'');
  return x.type==='mpCoOwnership'||x.type==='mpCoUpdate'||key.indexOf('co:')===0||key.indexOf('resp:co:')===0;
}
function mpExpandSection(cardId){
  const card=document.getElementById(cardId);if(!card)return false;
  const btn=card.querySelector(':scope > .yp-feed-head .yp-money-toggle, .yp-money-toggle');
  if(btn&&btn.getAttribute('aria-expanded')!=='true')btn.click();
  return true;
}
/* Co-ownership -> Simulation tab, Sim Property (expanded), scrolled to the co-ownership box.
   Everything else -> Simulation tab, Sim Connections (expanded). */
function mpOpenForNotif(x){if(mpIsCoNotif(x))mpOpenSimProperty();else mpOpenSimConnections();}
function mpOpenSimProperty(){
  try{if(typeof UI==='object'&&UI&&UI.el&&UI.el.classList.contains('open')&&typeof UI.close==='function')UI.close();}catch(e){}
  try{['yp-property-menu','yp-section-menu'].forEach(id=>{const m=document.getElementById(id);if(m)m.remove();});}catch(e){}
  try{
    if(typeof ypShowFeed==='function')ypShowFeed('sim');
    else{const b=[...document.querySelectorAll('nav button')].find(x=>(x.getAttribute('aria-label')||x.textContent.trim())==='Simulation');if(b)b.click();}
  }catch(e){}
  mpReload(['co']);
  let tries=0,expanded=false,scrolled=0;
  const go=()=>{
    tries++;
    const feed=document.getElementById('yp-feed');
    const card=document.getElementById('yp-sim-property');
    if(feed&&card&&feed.dataset.section==='sim'&&feed.contains(card)){
      if(!expanded){expanded=true;try{mpExpandSection('yp-sim-property');}catch(e){}}
      const target=document.getElementById('yp-co-ownership')||card;
      if(target===card||scrolled<2){
        try{const top=target.getBoundingClientRect().top-feed.getBoundingClientRect().top+feed.scrollTop-8;feed.scrollTo({top:Math.max(0,top),behavior:'smooth'});}catch(e){try{target.scrollIntoView();}catch(e2){}}
        if(target!==card)scrolled++;
      }
      if(scrolled>=2&&tries>8)return;
    }
    if(tries<30)setTimeout(go,200);
  };
  setTimeout(go,150);
}

/* ----- jump to Simulation tab -> Sim Connections ----- */
function mpOpenSimConnections(){
  mpReload(['conn','share','board']);
  try{if(typeof UI==='object'&&UI&&UI.el&&UI.el.classList.contains('open')&&typeof UI.close==='function')UI.close();}catch(e){}
  try{['yp-property-menu','yp-section-menu'].forEach(id=>{const m=document.getElementById(id);if(m)m.remove();});}catch(e){}
  try{
    if(typeof ypShowFeed==='function')ypShowFeed('sim');
    else{const b=[...document.querySelectorAll('nav button')].find(x=>(x.getAttribute('aria-label')||x.textContent.trim())==='Simulation');if(b)b.click();}
  }catch(e){}
  let tries=0;
  const go=()=>{
    tries++;
    const feed=document.getElementById('yp-feed');
    const card=document.getElementById('yp-connections');
    if(feed&&card&&feed.dataset.section==='sim'&&feed.contains(card)){
      if(tries===1||!card.classList.contains('yp-open')){try{mpExpandSection('yp-connections');}catch(e){}}
      try{const top=card.getBoundingClientRect().top-feed.getBoundingClientRect().top+feed.scrollTop-8;feed.scrollTo({top:Math.max(0,top),behavior:'smooth'});}catch(e){try{card.scrollIntoView();}catch(e2){}}
      if(tries>6)return;
    }
    if(tries<30)setTimeout(go,200);
  };
  setTimeout(go,150);
}

/* tapping a multiplayer item in the bell list opens Sim Connections */
function mpHookBellOpen(){
  try{
    if(typeof openNotif==='function'&&!openNotif.__ypMp){
      const orig=openNotif;
      const wrapped=function(i){
        const n=(typeof G!=='undefined'&&G&&G.notifs)?G.notifs[i]:null;
        if(n&&n.mp){n.read=true;try{save();}catch(e){}try{badge();}catch(e){}mpOpenForNotif(n);return;}
        return orig.apply(this,arguments);
      };
      wrapped.__ypMp=1;openNotif=wrapped;
    }
  }catch(e){}
}

/* ----- the check ----- */
function mpCheck(force){
  if(mpBusy)return Promise.resolve();
  if(!mpSignedIn())return Promise.resolve(); /* saved sign-in may still be loading: leave the bell alone */
  if(!mpVisible()&&!force)return Promise.resolve();
  const uid=mpUid();if(!uid)return Promise.resolve();
  mpBusy=true;mpLastCheck=Date.now();
  const prev=mpPending[uid]||{};
  return Promise.all([
    mpFetch('conn','yp_list_my_connections','ypConnectionsNotifySource','rows','connections'),
    mpFetch('share','yp_list_my_share_rentals','ypShareRentalNotifySource','deals','shareRentals'),
    mpFetch('co','yp_list_my_co_ownership_deals','ypCoOwnershipNotifySource','deals','coOwnership'),
    mpFetch('board','yp_list_my_boarding','ypBoardingNotifySource','rows','boarding')
  ]).then(res=>{
    if(mpUid()!==uid)return;
    const kinds=['conn','share','co','board'];
    const ok=res.map(v=>v!==null);
    /* push freshly fetched rows straight into the feed modules so new requests show without a reload */
    try{mpSyncModules(res);}catch(e){}
    if(!ok.some(Boolean))return;
    const items=mpItemsFrom(res[0],res[1],res[2],res[3],uid);
    /* keep earlier pending items for a source that failed this time */
    const prefix={conn:'conn:',share:'share:',co:'co:',board:'board:'};
    const kept=Object.keys(prev).map(k=>prev[k]).filter(it=>{
      const i=kinds.findIndex(k=>it.key.indexOf(prefix[k])===0);
      return i>=0&&!ok[i];
    });
    const all=items.concat(kept);
    const now={};all.forEach(it=>{now[it.key]=it;});
    mpPending[uid]=now;

    mpSyncBell(uid,all);

    /* responses from the other end */
    try{
      const snapNow=mpSnapOf(res[0],res[1],res[2],res[3]);
      let snapPrev=null;try{const raw=localStorage.getItem(mpSnapKey(uid));snapPrev=raw?JSON.parse(raw):null;}catch(e){snapPrev=null;}
      const resps=mpResponses(uid,snapPrev,snapNow,ok);
      mpSaveSnap(uid,snapPrev,snapNow,ok);
      if(resps.length){
        const seen=mpRead(mpRespKey(uid));
        const freshR=resps.filter(it=>!seen[it.key]);
        if(freshR.length){
          freshR.forEach(it=>{seen[it.key]=Date.now();mpQueue.push(it);});
          const rk=Object.keys(seen);if(rk.length>300){rk.sort((a,b)=>seen[a]-seen[b]).slice(0,rk.length-300).forEach(k=>delete seen[k]);}
          mpWrite(mpRespKey(uid),seen);
          mpAddRespBell(uid,freshR);
          mpShowNext();
        }
      }
    }catch(e){}

    /* pop up each new request once per device */
    const popped=mpRead(mpPoppedKey(uid));
    const fresh=all.filter(it=>!popped[it.key]);
    if(fresh.length){
      fresh.forEach(it=>{popped[it.key]=Date.now();mpQueue.push(it);});
      const keys=Object.keys(popped);if(keys.length>300){keys.sort((a,b)=>popped[a]-popped[b]).slice(0,keys.length-300).forEach(k=>delete popped[k]);}
      mpWrite(mpPoppedKey(uid),popped);
      mpShowNext();
    }
    /* forget popped marks for requests that are no longer pending, so a re-sent request can pop again */
    const p2=mpRead(mpPoppedKey(uid));let pruned=false;
    Object.keys(p2).forEach(k=>{
      const i=kinds.findIndex(kk=>k.indexOf(prefix[kk])===0);
      if(i>=0&&ok[i]&&!now[k]){delete p2[k];pruned=true;}
    });
    if(pruned)mpWrite(mpPoppedKey(uid),p2);
  }).catch(()=>{}).then(()=>{mpBusy=false;});
}
function mpSoon(ms){clearTimeout(mpTimer);mpTimer=setTimeout(()=>{mpCheck(false);},ms==null?400:ms);}

window.ypMpNotify={check:function(){return mpCheck(true);},open:mpOpenSimConnections,openProperty:mpOpenSimProperty,pending:function(){const u=mpUid();return u?Object.keys(mpPending[u]||{}):[];}};
/* test-only preview hook: never writes to the server */
window.ypMpNotifyPreview=function(data){mpMock=data||null;if(!mpMock){mpQueue=[];mpHidePop();}return mpCheck(true);};

/* A Property ID link (e.g. ALG-0006) inside a multiplayer notification row would try to open the property on the map.
   Tapping it should do the same as tapping the row: jump to Sim Property (co-ownership) or Sim Connections. */
document.addEventListener('click',e=>{
  const t=e.target;if(!t||!t.closest)return;
  const link=t.closest('.yp-plink,.yp-notif-pid');if(!link)return;
  const row=link.closest('#sheet .nt');if(!row)return;
  const m=String(row.getAttribute('onclick')||'').match(/openNotif\((\d+)\)/);if(!m)return;
  let n=null;try{n=G.notifs[+m[1]];}catch(err){}
  if(!n||!n.mp)return;
  e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
  n.read=true;try{save();}catch(err){}try{badge();}catch(err){}
  mpOpenForNotif(n);
},true);

function mpStart(){
  mpRegisterTypes();mpHookBellOpen();
  setTimeout(()=>mpCheck(false),MP_FIRST_MS);
  setInterval(()=>{
    mpHookBellOpen();
    if(!mpVisible())return;
    if(!mpSignedIn()){mpCheck(false);return;}
    if(Date.now()-mpLastCheck>=MP_POLL_MS)mpCheck(false);
  },3000);
  document.addEventListener('visibilitychange',()=>{if(mpVisible()){mpSoon(600);setTimeout(mpShowNext,900);}});
  window.addEventListener('focus',()=>mpSoon(800));
  window.addEventListener('resize',()=>{const el=document.getElementById('yp-mp-pop');if(el)mpPlacePop(el);});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mpStart);else mpStart();
})();

