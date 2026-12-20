/* Home Loan Calculator, shown inline at the bottom of the Money feed's Borrowing Power card.
   Self-contained: adds itself to the card after the feed draws it, and changes no other file's logic.
   Standard loan maths (principal and interest), interest worked out each repayment period. */
(function(){
'use strict';
if(window.__ypHomeLoanCalc)return;window.__ypHomeLoanCalc=1;

/* Reference average rates for new home loans, November 2026 (from the saved MoneySmart mortgage calculator page, rateData). */
var REF={owner_pi:6.38,owner_io:7.23,invest_pi:6.53,invest_io:6.73,when:'November 2026'};
var FREQS=[[1,'Yearly'],[4,'Quarterly'],[12,'Monthly'],[26,'Fortnightly'],[52,'Weekly']];
var PER={1:'year',4:'quarter',12:'month',26:'fortnight',52:'week'};
var PERLY={1:'yearly',4:'quarterly',12:'monthly',26:'fortnightly',52:'weekly'};

/* ---------- maths ---------- */
function pmt(i,n,pv){if(n<=0)return 0;if(i===0)return pv/n;return pv*i/(1-Math.pow(1+i,-n));}
function pvOf(i,n,p){if(i===0)return p*n;return p*(1-Math.pow(1+i,-n))/i;}
function nper(i,p,pv){if(p<=0)return Infinity;if(i===0)return pv/p;if(p<=pv*i)return Infinity;return -Math.log(1-i*pv/p)/Math.log(1+i);}
function feeEach(fee,feeFreq,per){return (fee*feeFreq)/per;}
function loanRepay(amount,rate,per,years,fee,feeFreq){var n=years*per;return pmt(rate/100/per,n,amount)+feeEach(fee,feeFreq,per);}
function borrowable(pay,rate,per,years,fee,feeFreq){var net=pay-feeEach(fee,feeFreq,per);if(net<=0)return 0;return Math.max(0,pvOf(rate/100/per,years*per,net));}
function periodsToPay(owing,pay,rate,per,fee,feeFreq){var net=pay-feeEach(fee,feeFreq,per);return nper(rate/100/per,net,owing);}
function timeText(n,per){if(!isFinite(n))return 'Not Paid Off';var months=Math.ceil(n/per*12-1e-9);if(months<1)months=n>0?1:0;var y=Math.floor(months/12),m=months%12;var out=[];if(y>0)out.push(y+(y===1?' Year':' Years'));if(m>0)out.push(m+(m===1?' Month':' Months'));return out.join(' ')||'0 Months';}
function monthsOf(n,per){return isFinite(n)?Math.ceil(n/per*12-1e-9):Infinity;}
function money(n){n=Math.round(+n||0);return (n<0?'-$':'$')+Math.abs(n).toLocaleString('en-AU');}
function pct(n){return (Math.round(n*100)/100).toFixed(2).replace(/\.00$/,'')+'%';}
function num(v){var s=String(v==null?'':v).replace(/[^0-9.]/g,'');var x=parseFloat(s);return isFinite(x)?x:NaN;}

/* ---------- player figures ---------- */
function figures(){
 var P=null,T=null;try{P=typeof ypBorrowParts==='function'?ypBorrowParts():null;}catch(e){}
 try{T=typeof ypAssessTerms==='function'?ypAssessTerms():null;}catch(e){}
 var f={ok:!!P,salaryYr:0,takeWk:0,spendWk:0,leftWk:0,power:0,need:0,saved:0,loanRate:6.72,testRate:9.72,term:30,homeLoan:0};
 if(P){f.salaryYr=+P.salaryYr||0;f.takeWk=+P.takeWk||0;f.spendWk=(+P.takeWk||0)-(+P.leftWk||0);f.leftWk=Math.max(0,+P.leftWk||0);f.power=+P.power||0;f.need=+P.need||0;f.saved=+P.savings||0;f.term=+P.termY||30;if(P.home)f.homeLoan=+P.home.loan||0;}
 if(T){f.loanRate=Math.round((+T.base||0)*10000)/100;f.testRate=Math.round((+T.rate||0)*10000)/100;f.term=+T.termY||f.term;}
 else if(P){f.testRate=Math.round((+P.rate||0)*10000)/100;f.loanRate=Math.round((f.testRate-(+P.buffer||0)*100)*100)/100;}
 return f;
}

/* ---------- state (kept while the feed redraws) ---------- */
var S=null;
function fresh(){
 var f=figures();
 var amount=f.power>0?Math.round(f.power):0;
 var leftMo=Math.round(f.leftWk*52/12);
 return {f:f,key:figKey(f),
  ref:{loan:'owner',repay:'pi'},
  rateChoice:'loan',customRate:f.loanRate,
  a:{amount:amount,freq:12,years:f.term,fee:0,feeFreq:12,shift:2,mode:'rate',altAmount:amount,altRate:f.testRate,altFreq:12,altYears:Math.max(1,f.term-5)},
  b:{pay:leftMo,freq:12,years:f.term,fee:0,feeFreq:12,shift:2,mode:'rate',altPay:leftMo,altRate:f.testRate,altFreq:12,altYears:f.term},
  c:{owing:amount,pay:leftMo,freq:12,fee:0,feeFreq:12,extra:0,shift:2,mode:'extra',altPay:leftMo,altRate:f.testRate,altFreq:12}
 };
}
function figKey(f){return [f.salaryYr,f.takeWk,f.leftWk,f.power,f.need,f.loanRate,f.testRate,f.term].join('|');}
function state(){var f=figures();if(!S||S.key!==figKey(f))S=fresh();else S.f=f;return S;}
function rateOptions(s){var f=s.f;return [
 ['loan','Your Loan Rate',f.loanRate],
 ['test','Test Rate',f.testRate],
 ['owner_pi','Owner Occupier, Principal And Interest',REF.owner_pi],
 ['owner_io','Owner Occupier, Interest Only',REF.owner_io],
 ['invest_pi','Investment, Principal And Interest',REF.invest_pi],
 ['invest_io','Investment, Interest Only',REF.invest_io],
 ['custom','Type My Own Rate',s.customRate]];}
function curRate(s){var o=rateOptions(s).filter(function(x){return x[0]===s.rateChoice;})[0];return o?+o[2]||0:+s.f.loanRate;}

/* ---------- DOM helpers ---------- */
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
function head(text){var h=el('h3','yp-own-head-label',text);return h;}
function box(){var list=el('div','yp-own-list');var card=el('article','yp-own-card');card.style.cursor='default';var dl=el('dl','yp-own-figs');card.appendChild(dl);list.appendChild(card);return {list:list,dl:dl};}
function labelCell(label,hint){var dt=el('dt');dt.appendChild(document.createTextNode(label));if(hint)dt.appendChild(el('div','yp-hint',hint));return dt;}
function readRow(dl,label,value,hint,id){var row=el('div','yp-own-fig');row.appendChild(labelCell(label,hint));var dd=el('dd',null,value);if(id)dd.id=id;row.appendChild(dd);return row&&dl.appendChild(row),dd;}
function ctlRow(dl,label,hint,ctl){var row=el('div','yp-own-fig yp-hlc-row');row.appendChild(labelCell(label,hint));var dd=el('dd','yp-hlc-dd');dd.appendChild(ctl);row.appendChild(dd);dl.appendChild(row);return row;}
function wideRow(dl,label,hint,ctl){var row=el('div','yp-own-fig yp-hlc-wide');row.appendChild(labelCell(label,hint));var dd=el('dd','yp-hlc-dd');dd.appendChild(ctl);row.appendChild(dd);dl.appendChild(row);return row;}
function input(id,value,kind,prefix,suffix){var w=el('span','yp-hlc-in');if(prefix)w.appendChild(el('span','yp-hlc-fix',prefix));var i=document.createElement('input');i.type='text';i.inputMode=kind==='dec'?'decimal':'numeric';i.id=id;i.autocomplete='off';i.value=value;i.dataset.kind=kind||'int';w.appendChild(i);if(suffix)w.appendChild(el('span','yp-hlc-fix',suffix));return w;}
function fmtIn(v,kind){if(v===''||v==null||!isFinite(+v))return '';return kind==='money'?Math.round(+v).toLocaleString('en-AU'):String(Math.round(+v*100)/100);}
function select(id,opts,value){var s=document.createElement('select');s.id=id;opts.forEach(function(o){var op=document.createElement('option');op.value=String(o[0]);op.textContent=o[1];if(String(o[0])===String(value))op.selected=true;s.appendChild(op);});return s;}
function freqSel(id,v){return select(id,FREQS,v);}
function yearOpts(){var o=[];for(var y=1;y<=30;y++)o.push([y,y+(y===1?' Year':' Years')]);return o;}
function seg(id,opts,value){var w=el('div','yp-hlc-seg');w.id=id;w.setAttribute('role','tablist');opts.forEach(function(o){var b=el('button',String(o[0])===String(value)?'on':null,o[1]);b.type='button';b.dataset.v=o[0];w.appendChild(b);});return w;}
function stepRow(dl,id,shift){var w=el('span','yp-hlc-step');var m=el('button',null,'\u2212');m.type='button';m.dataset.step='-0.25';m.setAttribute('aria-label','Lower');var v=el('b',null,(shift>0?'+':shift<0?'\u2212':'')+Math.abs(shift).toFixed(2)+'%');v.id=id+'-shift';var p=el('button',null,'+');p.type='button';p.dataset.step='0.25';p.setAttribute('aria-label','Higher');w.append(m,v,p);w.dataset.for=id;ctlRow(dl,'Move The Rate','Each tap changes it by 0.25%.',w);}

/* ---------- collapsible scenarios (same arrow as the feed cards: down when closed, up when open) ---------- */
var OPEN=null;
function isOpen(id){if(!OPEN)OPEN={s1:true};return !!OPEN[id];}
function scnHead(id,title){
 var h=el('h3','yp-own-head-label yp-hlc-scnhead');var btn=el('button','yp-hlc-toggle');btn.type='button';btn.dataset.scn=id;btn.id='yp-hlc-tg-'+id;
 var t=el('span','yp-hlc-scntitle',title);var chev=el('span','yp-money-chev');chev.setAttribute('aria-hidden','true');
 btn.append(t,chev);h.appendChild(btn);return h;}
function setScn(box,open){box.classList.toggle('yp-hlc-open',open);var btn=box.querySelector('.yp-hlc-toggle');btn.setAttribute('aria-expanded',String(open));btn.querySelector('.yp-money-chev').textContent=open?'\u25B4':'\u25BE';box.querySelector('.yp-hlc-scnbody').hidden=!open;}

/* ---------- build ---------- */
function build(){
 var s=state(),f=s.f;var wrap=el('div','yp-hlc');wrap.id='yp-hlc';var cur=wrap;
 function scn(id,title){var box=el('div','yp-hlc-scn');box.dataset.scn=id;box.appendChild(scnHead(id,title));var body=el('div','yp-hlc-scnbody');body.id='yp-hlc-body-'+id;box.appendChild(body);wrap.appendChild(box);cur=body;setScn(box,isOpen(id));}
 var title=head('Home Loan Calculator');title.classList.add('yp-hlc-title');wrap.appendChild(title);
 var intro=el('p','yp-hlc-note','Scenarios filled in from your figures above, so you can see where you stand. Tap a scenario to open or close it. Change any amount, or pick from a dropdown, and the results update straight away.');wrap.appendChild(intro);

 /* Your figures */
 wrap.appendChild(head('Your Figures'));var b=box();
 readRow(b.dl,'Salary Before Tax',money(f.salaryYr),'A year, from Your Income.');
 readRow(b.dl,'Take-Home Pay',money(f.takeWk),'Each week, from Your Income.');
 readRow(b.dl,'Your Spending',money(f.spendWk),'Each week. Budget, bills and other debts.');
 readRow(b.dl,'Left Each Week',money(f.leftWk),'Take-home pay minus your spending.','yp-hlc-left');
 readRow(b.dl,'Personal Borrowing Power',money(f.power),'The loan amount used below.');
 readRow(b.dl,'Deposit And Costs',money(f.need),'Cash needed before a bank lends the rest.');
 readRow(b.dl,'Saved So Far',money(f.saved),'Your savings toward the deposit and costs.');
 readRow(b.dl,'Your Loan Rate',pct(f.loanRate),'The loan rate behind the Test Rate.');
 readRow(b.dl,'Test Rate',pct(f.testRate),'Your loan rate plus the safety buffer.');
 readRow(b.dl,'Loan Term',f.term+' Years','The length used below.');
 wrap.appendChild(b.list);

 /* Reference rates */
 wrap.appendChild(head('Reference Rates'));b=box();
 wideRow(b.dl,'Loan Type',null,select('yp-hlc-ref-loan',[['owner','Owner Occupier'],['invest','Investment']],s.ref.loan));
 wideRow(b.dl,'Repayment Type',null,select('yp-hlc-ref-repay',[['pi','Principal And Interest'],['io','Interest Only']],s.ref.repay));
 readRow(b.dl,'Average Rate',pct(REF[s.ref.loan+'_'+s.ref.repay]),'Average for new home loans, '+REF.when+'.','yp-hlc-ref-rate');
 wrap.appendChild(b.list);
 wrap.appendChild(el('p','yp-hlc-note','Interest only averages are shown for reference. The estimates below assume each repayment covers interest and pays down the loan.'));

 /* Shared rate choice */
 wrap.appendChild(head('Interest Rate Used'));b=box();
 wideRow(b.dl,'Interest Rate','Used in every scenario below.',select('yp-hlc-rate',rateOptions(s).map(function(o){return [o[0],o[1]+(o[0]==='custom'?'':' ('+pct(o[2])+')')];}),s.rateChoice));
 var cr=ctlRow(b.dl,'My Own Rate',null,input('yp-hlc-custom',fmtIn(s.customRate,'dec'),'dec',null,'%'));cr.id='yp-hlc-custom-row';if(s.rateChoice!=='custom')cr.hidden=true;
 wrap.appendChild(b.list);

 /* 1 Repayment Estimate */
 scn('s1','Scenario 1: Repayment Estimate');b=box();
 ctlRow(b.dl,'Amount Borrowed','Starts from your Personal Borrowing Power.',input('yp-hlc-a-amount',fmtIn(s.a.amount,'money'),'money','$'));
 ctlRow(b.dl,'Repayment Frequency',null,freqSel('yp-hlc-a-freq',s.a.freq));
 ctlRow(b.dl,'Length Of Loan',null,select('yp-hlc-a-years',yearOpts(),s.a.years));
 ctlRow(b.dl,'Loan Fees','Optional ongoing fee.',input('yp-hlc-a-fee',fmtIn(s.a.fee,'money'),'money','$'));
 ctlRow(b.dl,'Fee Frequency',null,freqSel('yp-hlc-a-feefreq',s.a.feeFreq));
 cur.appendChild(b.list);
 b=box();b.list.classList.add('yp-hlc-results');
 readRow(b.dl,'Each Repayment','','Including fees.','yp-hlc-a-pmt');
 readRow(b.dl,'Total Paid Over The Loan','','Every repayment added together.','yp-hlc-a-total');
 readRow(b.dl,'Interest And Fees','','Total paid minus the amount borrowed.','yp-hlc-a-int');
 cur.appendChild(b.list);
 scn('s2','Scenario 2: If Interest Rates Change');b=box();
 var r1=el('div','yp-hlc-part');r1.dataset.part='rate';b.dl.appendChild(r1);
 stepRow(r1,'yp-hlc-a',s.a.shift);
 readRow(r1,'New Interest Rate','',null,'yp-hlc-a-newrate');
 readRow(r1,'Repayment At New Rate','',null,'yp-hlc-a-newpmt');
 readRow(r1,'Difference Each Repayment','',null,'yp-hlc-a-diff');
 cur.appendChild(b.list);
 scn('s3','Scenario 3: Compare Another Loan');b=box();
 var a1=el('div','yp-hlc-part');a1.dataset.part='alt';b.dl.appendChild(a1);
 ctlRow(a1,'Amount Borrowed','Starts the same as Scenario 1.',input('yp-hlc-a-altamount',fmtIn(s.a.altAmount,'money'),'money','$'));
 ctlRow(a1,'Interest Rate','Starts at your Test Rate.',input('yp-hlc-a-altrate',fmtIn(s.a.altRate,'dec'),'dec',null,'%'));
 ctlRow(a1,'Repayment Frequency',null,freqSel('yp-hlc-a-altfreq',s.a.altFreq));
 ctlRow(a1,'Length Of Loan',null,select('yp-hlc-a-altyears',yearOpts(),s.a.altYears));
 readRow(a1,'This Loan','',null,'yp-hlc-a-thispmt');
 readRow(a1,'Other Loan','',null,'yp-hlc-a-altpmt');
 readRow(a1,'Other Loan Total Paid','',null,'yp-hlc-a-alttotal');
 readRow(a1,'Difference In Total Paid','',null,'yp-hlc-a-altdiff');
 cur.appendChild(b.list);

 /* 2 Amount You Could Borrow */
 scn('s4','Scenario 4: Amount You Could Borrow');b=box();
 ctlRow(b.dl,'Repayment You Can Afford','Starts from your Left Each Week.',input('yp-hlc-b-pay',fmtIn(s.b.pay,'money'),'money','$'));
 ctlRow(b.dl,'Repayment Frequency',null,freqSel('yp-hlc-b-freq',s.b.freq));
 ctlRow(b.dl,'Length Of Loan',null,select('yp-hlc-b-years',yearOpts(),s.b.years));
 ctlRow(b.dl,'Loan Fees','Taken out of each repayment.',input('yp-hlc-b-fee',fmtIn(s.b.fee,'money'),'money','$'));
 ctlRow(b.dl,'Fee Frequency',null,freqSel('yp-hlc-b-feefreq',s.b.feeFreq));
 cur.appendChild(b.list);
 b=box();b.list.classList.add('yp-hlc-results');
 readRow(b.dl,'You Could Borrow','','Based on the repayment above.','yp-hlc-b-amt');
 readRow(b.dl,'Total Paid Over The Loan','','Every repayment added together.','yp-hlc-b-total');
 readRow(b.dl,'Interest And Fees','',null,'yp-hlc-b-int');
 cur.appendChild(b.list);
 scn('s5','Scenario 5: Borrowing If Interest Rates Change');b=box();
 r1=el('div','yp-hlc-part');r1.dataset.part='rate';b.dl.appendChild(r1);
 stepRow(r1,'yp-hlc-b',s.b.shift);
 readRow(r1,'New Interest Rate','',null,'yp-hlc-b-newrate');
 readRow(r1,'You Could Borrow Then','',null,'yp-hlc-b-newamt');
 readRow(r1,'Difference','',null,'yp-hlc-b-diff');
 cur.appendChild(b.list);
 scn('s6','Scenario 6: Borrowing With Another Loan');b=box();
 a1=el('div','yp-hlc-part');a1.dataset.part='alt';b.dl.appendChild(a1);
 ctlRow(a1,'Repayment You Can Afford','Starts from your Left Each Week.',input('yp-hlc-b-altpay',fmtIn(s.b.altPay,'money'),'money','$'));
 ctlRow(a1,'Interest Rate','Starts at your Test Rate.',input('yp-hlc-b-altrate',fmtIn(s.b.altRate,'dec'),'dec',null,'%'));
 ctlRow(a1,'Repayment Frequency',null,freqSel('yp-hlc-b-altfreq',s.b.altFreq));
 ctlRow(a1,'Length Of Loan',null,select('yp-hlc-b-altyears',yearOpts(),s.b.altYears));
 readRow(a1,'Other Loan','',null,'yp-hlc-b-altamt');
 readRow(a1,'Difference','',null,'yp-hlc-b-altdiff');
 cur.appendChild(b.list);

 /* 3 Paying It Off Sooner */
 scn('s7','Scenario 7: Time To Repay Your Loan');b=box();
 ctlRow(b.dl,'Amount Owing','Starts from your Personal Borrowing Power.',input('yp-hlc-c-owing',fmtIn(s.c.owing,'money'),'money','$'));
 ctlRow(b.dl,'Repayment','Starts from your Left Each Week.',input('yp-hlc-c-pay',fmtIn(s.c.pay,'money'),'money','$'));
 ctlRow(b.dl,'Repayment Frequency',null,freqSel('yp-hlc-c-freq',s.c.freq));
 ctlRow(b.dl,'Loan Fees','Taken out of each repayment.',input('yp-hlc-c-fee',fmtIn(s.c.fee,'money'),'money','$'));
 ctlRow(b.dl,'Fee Frequency',null,freqSel('yp-hlc-c-feefreq',s.c.feeFreq));
 cur.appendChild(b.list);
 b=box();b.list.classList.add('yp-hlc-results');
 readRow(b.dl,'Time To Repay','',null,'yp-hlc-c-time');
 readRow(b.dl,'Total Paid','','Repayments until the loan is cleared.','yp-hlc-c-total');
 readRow(b.dl,'Interest And Fees','',null,'yp-hlc-c-int');
 cur.appendChild(b.list);
 scn('s8','Scenario 8: Paying Extra');b=box();
 var e1=el('div','yp-hlc-part');e1.dataset.part='extra';b.dl.appendChild(e1);
 ctlRow(e1,'Extra Each Repayment','Added on top of your repayment.',input('yp-hlc-c-extra',fmtIn(s.c.extra,'money'),'money','$'));
 readRow(e1,'Time With Extra','',null,'yp-hlc-c-extratime');
 readRow(e1,'Time Saved','',null,'yp-hlc-c-saved');
 readRow(e1,'Interest And Fees Saved','',null,'yp-hlc-c-intsaved');
 cur.appendChild(b.list);
 scn('s9','Scenario 9: Paying It Off At A Different Rate');b=box();
 r1=el('div','yp-hlc-part');r1.dataset.part='rate';b.dl.appendChild(r1);
 stepRow(r1,'yp-hlc-c',s.c.shift);
 readRow(r1,'New Interest Rate','',null,'yp-hlc-c-newrate');
 readRow(r1,'Time At New Rate','',null,'yp-hlc-c-newtime');
 readRow(r1,'Difference','',null,'yp-hlc-c-diff');
 cur.appendChild(b.list);
 scn('s10','Scenario 10: A Different Repayment');b=box();
 a1=el('div','yp-hlc-part');a1.dataset.part='alt';b.dl.appendChild(a1);
 ctlRow(a1,'Repayment','Starts from your Left Each Week.',input('yp-hlc-c-altpay',fmtIn(s.c.altPay,'money'),'money','$'));
 ctlRow(a1,'Interest Rate','Starts at your Test Rate.',input('yp-hlc-c-altrate',fmtIn(s.c.altRate,'dec'),'dec',null,'%'));
 ctlRow(a1,'Repayment Frequency',null,freqSel('yp-hlc-c-altfreq',s.c.altFreq));
 readRow(a1,'Time With Other Repayment','',null,'yp-hlc-c-alttime');
 readRow(a1,'Difference','',null,'yp-hlc-c-altdiff');
 cur.appendChild(b.list);
 wrap.appendChild(el('p','yp-hlc-note yp-hlc-end','These results are estimates. They assume the interest rate stays the same and leave out upfront costs.'));

 wrap.addEventListener('click',function(e){e.stopPropagation();});
 wrap.addEventListener('input',onEdit);
 wrap.addEventListener('change',onEdit);
 wrap.addEventListener('focusout',onBlur);
 wrap.addEventListener('click',onClick);
 calc(wrap);
 return wrap;
}

/* ---------- read inputs into state ---------- */
function val(w,id){var i=w.querySelector('#'+id);return i?i.value:'';}
function onEdit(e){var t=e.target;if(!t||!t.id)return;var w=t.closest('#yp-hlc');if(!w)return;var s=state();var id=t.id;var n=num(t.value);
 if(id==='yp-hlc-ref-loan')s.ref.loan=t.value;else if(id==='yp-hlc-ref-repay')s.ref.repay=t.value;
 else if(id==='yp-hlc-rate'){s.rateChoice=t.value;var cr=w.querySelector('#yp-hlc-custom-row');if(cr)cr.hidden=t.value!=='custom';}
 else if(id==='yp-hlc-custom'){if(isFinite(n))s.customRate=Math.min(50,n);}
 else{
  var map={'yp-hlc-a-amount':['a','amount'],'yp-hlc-a-freq':['a','freq'],'yp-hlc-a-years':['a','years'],'yp-hlc-a-fee':['a','fee'],'yp-hlc-a-feefreq':['a','feeFreq'],'yp-hlc-a-altamount':['a','altAmount'],'yp-hlc-a-altrate':['a','altRate'],'yp-hlc-a-altfreq':['a','altFreq'],'yp-hlc-a-altyears':['a','altYears'],
   'yp-hlc-b-pay':['b','pay'],'yp-hlc-b-freq':['b','freq'],'yp-hlc-b-years':['b','years'],'yp-hlc-b-fee':['b','fee'],'yp-hlc-b-feefreq':['b','feeFreq'],'yp-hlc-b-altpay':['b','altPay'],'yp-hlc-b-altrate':['b','altRate'],'yp-hlc-b-altfreq':['b','altFreq'],'yp-hlc-b-altyears':['b','altYears'],
   'yp-hlc-c-owing':['c','owing'],'yp-hlc-c-pay':['c','pay'],'yp-hlc-c-freq':['c','freq'],'yp-hlc-c-fee':['c','fee'],'yp-hlc-c-feefreq':['c','feeFreq'],'yp-hlc-c-extra':['c','extra'],'yp-hlc-c-altpay':['c','altPay'],'yp-hlc-c-altrate':['c','altRate'],'yp-hlc-c-altfreq':['c','altFreq']};
  var m=map[id];if(!m)return;
  var k=m[1];
  if(t.tagName==='SELECT'){
   var nv=+t.value;
   if(k==='freq'||k==='altFreq'){ /* keep the same yearly amount when the frequency changes */
    var old=+s[m[0]][k]||12;var pk=m[0]==='b'?'pay':m[0]==='c'?(k==='altFreq'?'altPay':'pay'):null;
    if(pk&&!s[m[0]][pk+'Edited'])s[m[0]][pk]=Math.round(s[m[0]][pk]*old/nv);
    else if(pk)s[m[0]][pk]=Math.round(s[m[0]][pk]*old/nv);
    if(pk){var inp=w.querySelector('#yp-hlc-'+m[0]+'-'+(pk==='altPay'?'altpay':'pay'));if(inp)inp.value=fmtIn(s[m[0]][pk],'money');}
   }
   s[m[0]][k]=nv;
  } else {
   if(k==='pay'||k==='altPay')s[m[0]][k+'Edited']=1;
   s[m[0]][k]=isFinite(n)?n:0;
   if(/Rate$/.test(k))s[m[0]][k]=Math.min(50,s[m[0]][k]);
   if(k==='years'||k==='altYears')s[m[0]][k]=Math.min(30,Math.max(1,Math.round(s[m[0]][k])));
  }
 }
 calc(w);
}
function onBlur(e){var t=e.target;if(!t||t.tagName!=='INPUT')return;var kind=t.dataset.kind;var n=num(t.value);t.value=fmtIn(isFinite(n)?n:0,kind==='money'?'money':'dec');}
function onClick(e){
 var t=e.target.closest('button');if(!t)return;var w=t.closest('#yp-hlc');if(!w)return;var s=state();
 e.preventDefault();
 var tg=t.closest('.yp-hlc-toggle');
 if(tg){var sb=tg.closest('.yp-hlc-scn');var op=!sb.classList.contains('yp-hlc-open');if(!OPEN)OPEN={s1:true};OPEN[tg.dataset.scn]=op;setScn(sb,op);return;}
 var sg=t.closest('.yp-hlc-seg');
 if(sg){var k=sg.id.replace('yp-hlc-','').replace('-mode','');s[k].mode=t.dataset.v;[].forEach.call(sg.children,function(b){b.classList.toggle('on',b===t);});calc(w);return;}
 var st=t.closest('.yp-hlc-step');
 if(st&&t.dataset.step){var kk=st.dataset.for.replace('yp-hlc-','');var d=+t.dataset.step;var rate=curRate(s);var nx=Math.round((s[kk].shift+d)*100)/100;if(rate+nx>=0&&nx<=20&&nx>=-20)s[kk].shift=nx;calc(w);}
}

/* ---------- results ---------- */
function set(w,id,text){var d=w.querySelector('#'+id);if(d)d.textContent=text;}
function signed(n,unit){n=Math.round(n);return (n>0?'+':n<0?'\u2212':'')+money(Math.abs(n)).replace('-','')+(unit||'');}
function calc(w){
 var s=state(),rate=curRate(s),a=s.a,b=s.b,c=s.c;
 var rr=w.querySelector('#yp-hlc-ref-rate');if(rr)rr.textContent=pct(REF[s.ref.loan+'_'+s.ref.repay]);
 [].forEach.call(w.querySelectorAll('.yp-hlc-part'),function(p){var box=p.parentNode;var mode=p.closest('#yp-hlc')&&null;});
 function showParts(prefix,mode){var seg=w.querySelector('#yp-hlc-'+prefix+'-mode');if(!seg)return;var box=seg.closest('dl');[].forEach.call(box.querySelectorAll(':scope > .yp-hlc-part'),function(p){p.hidden=p.dataset.part!==mode;});}
 showParts('a',a.mode);showParts('b',b.mode);showParts('c',c.mode);
 /* 1 */
 var A=+a.amount||0,P1=loanRepay(A,rate,a.freq,a.years,a.fee,a.feeFreq),T1=P1*a.freq*a.years;
 if(A>0){set(w,'yp-hlc-a-pmt',money(P1)+' A '+cap(PER[a.freq]));set(w,'yp-hlc-a-total',money(T1));set(w,'yp-hlc-a-int',money(T1-A));}else{['yp-hlc-a-pmt','yp-hlc-a-total','yp-hlc-a-int'].forEach(function(i){set(w,i,'\u2013');});}
 var nr=Math.max(0,rate+a.shift);var NP=loanRepay(A,nr,a.freq,a.years,a.fee,a.feeFreq);
 set(w,'yp-hlc-a-shift',shiftText(a.shift));
 set(w,'yp-hlc-a-newrate',pct(nr));set(w,'yp-hlc-a-newpmt',A>0?money(NP)+' A '+cap(PER[a.freq]):'\u2013');
 var dd=NP-P1;set(w,'yp-hlc-a-diff',A>0?(Math.abs(dd)<0.5?'No Change':money(Math.abs(dd))+(dd>0?' More':' Less')):'\u2013');
 var AA=+a.altAmount||0,AP=loanRepay(AA,a.altRate,a.altFreq,a.altYears,a.fee,a.feeFreq),AT=AP*a.altFreq*a.altYears;
 var thisSame=loanRepay(A,rate,a.altFreq,a.years,a.fee,a.feeFreq);
 set(w,'yp-hlc-a-thispmt',A>0?money(thisSame)+' A '+cap(PER[a.altFreq])+', '+money(T1)+' In Total':'\u2013');
 set(w,'yp-hlc-a-altpmt',AA>0?money(AP)+' A '+cap(PER[a.altFreq]):'\u2013');
 set(w,'yp-hlc-a-alttotal',AA>0?money(AT):'\u2013');
 set(w,'yp-hlc-a-altdiff',A>0&&AA>0?(Math.abs(AT-T1)<0.5?'No Change':money(Math.abs(AT-T1))+(AT>T1?' More':' Less')):'\u2013');
 /* 2 */
 var BP=borrowable(b.pay,rate,b.freq,b.years,b.fee,b.feeFreq);var BT=(+b.pay||0)*b.freq*b.years;
 var feesB=(+b.fee||0)*b.feeFreq*b.years;
 if(BP>0){set(w,'yp-hlc-b-amt',money(BP));set(w,'yp-hlc-b-total',money(BT));set(w,'yp-hlc-b-int',money(BT-BP));}
 else{set(w,'yp-hlc-b-amt','Repayment Too Low');set(w,'yp-hlc-b-total','\u2013');set(w,'yp-hlc-b-int','\u2013');}
 var bnr=Math.max(0,rate+b.shift),BNP=borrowable(b.pay,bnr,b.freq,b.years,b.fee,b.feeFreq);
 set(w,'yp-hlc-b-shift',shiftText(b.shift));
 set(w,'yp-hlc-b-newrate',pct(bnr));set(w,'yp-hlc-b-newamt',BNP>0?money(BNP):'Repayment Too Low');
 set(w,'yp-hlc-b-diff',BP>0&&BNP>0?(Math.abs(BNP-BP)<0.5?'No Change':money(Math.abs(BNP-BP))+(BNP>BP?' More':' Less')):'\u2013');
 var BAP=borrowable(b.altPay,b.altRate,b.altFreq,b.altYears,b.fee,b.feeFreq);
 set(w,'yp-hlc-b-altamt',BAP>0?money(BAP):'Repayment Too Low');
 set(w,'yp-hlc-b-altdiff',BP>0&&BAP>0?(Math.abs(BAP-BP)<0.5?'No Change':money(Math.abs(BAP-BP))+(BAP>BP?' More':' Less')):'\u2013');
 /* 3 */
 var CO=+c.owing||0,CP=+c.pay||0;var CN=CO>0?periodsToPay(CO,CP,rate,c.freq,c.fee,c.feeFreq):NaN;
 var cfee=feeEach(c.fee,c.feeFreq,c.freq);
 function totalFor(n,pay){return isFinite(n)?pay*n:NaN;}
 if(CO>0&&isFinite(CN)){set(w,'yp-hlc-c-time',timeText(CN,c.freq));var CT=totalFor(CN,CP);set(w,'yp-hlc-c-total',money(CT));set(w,'yp-hlc-c-int',money(CT-CO));}
 else if(CO>0){set(w,'yp-hlc-c-time','Repayment Too Low');set(w,'yp-hlc-c-total','\u2013');set(w,'yp-hlc-c-int','\u2013');}
 else{['yp-hlc-c-time','yp-hlc-c-total','yp-hlc-c-int'].forEach(function(i){set(w,i,'\u2013');});}
 var EX=+c.extra||0;var EN=CO>0?periodsToPay(CO,CP+EX,rate,c.freq,c.fee,c.feeFreq):NaN;
 if(CO>0&&isFinite(EN)){set(w,'yp-hlc-c-extratime',timeText(EN,c.freq));
  var sv=monthsOf(CN,c.freq)-monthsOf(EN,c.freq);set(w,'yp-hlc-c-saved',isFinite(CN)?(sv>0?timeText(sv,12):'None'):'\u2013');
  var baseInt=totalFor(CN,CP)-CO,exInt=(CP+EX)*EN-CO;set(w,'yp-hlc-c-intsaved',isFinite(CN)?money(Math.max(0,baseInt-exInt)):'\u2013');}
 else{set(w,'yp-hlc-c-extratime',CO>0?'Repayment Too Low':'\u2013');set(w,'yp-hlc-c-saved','\u2013');set(w,'yp-hlc-c-intsaved','\u2013');}
 var cnr=Math.max(0,rate+c.shift),CNN=CO>0?periodsToPay(CO,CP,cnr,c.freq,c.fee,c.feeFreq):NaN;
 set(w,'yp-hlc-c-shift',shiftText(c.shift));
 set(w,'yp-hlc-c-newrate',pct(cnr));set(w,'yp-hlc-c-newtime',CO>0?timeText(CNN,c.freq):'\u2013');
 set(w,'yp-hlc-c-diff',CO>0&&isFinite(CNN)&&isFinite(CN)?diffMonths(monthsOf(CNN,c.freq)-monthsOf(CN,c.freq)):'\u2013');
 var CAN=CO>0?periodsToPay(CO,c.altPay,c.altRate,c.altFreq,c.fee,c.feeFreq):NaN;
 set(w,'yp-hlc-c-alttime',CO>0?timeText(CAN,c.altFreq):'\u2013');
 set(w,'yp-hlc-c-altdiff',CO>0&&isFinite(CAN)&&isFinite(CN)?diffMonths(monthsOf(CAN,c.altFreq)-monthsOf(CN,c.freq)):'\u2013');
}
function diffMonths(d){if(d===0)return 'No Change';var t=timeText(Math.abs(d)/12,1);return t+(d<0?' Sooner':' Longer');}
function shiftText(x){return (x>0?'+':x<0?'\u2212':'')+Math.abs(x).toFixed(2)+'%';}
function cap(s){return s.charAt(0).toUpperCase()+s.slice(1);}

/* ---------- styles ---------- */
function css(){
 if(document.getElementById('yp-hlc-css'))return;var st=document.createElement('style');st.id='yp-hlc-css';
 st.textContent=[
 '#yp-hlc{margin:0;color:#14213d}',
 '#yp-hlc .yp-hlc-title{margin-top:18px;padding-top:14px;border-top:1px solid #e3e8f0;font-size:18px}',
 '#yp-hlc .yp-hlc-note{margin:-4px 2px 12px;font:500 12.5px/1.4 Inter,system-ui,sans-serif;color:#3d4a63}',
 '#yp-hlc .yp-hlc-end{margin-top:-6px}',
 '#yp-hlc .yp-own-fig{align-items:center;min-height:34px;padding:7px 0}',
 '#yp-hlc .yp-own-fig dt{white-space:normal;min-width:0;flex:1 1 auto}',
 '#yp-hlc .yp-hlc-dd{flex:0 0 auto;max-width:58%}',
 '#yp-hlc .yp-hlc-in{display:inline-flex;align-items:center;gap:2px;min-height:38px;padding:0 10px;border:1.5px solid #d5ddea;border-radius:12px;background:#fff;box-sizing:border-box;width:150px;max-width:100%}',
 '#yp-hlc .yp-hlc-in:focus-within{border-color:#1e40af;box-shadow:0 0 0 3px rgba(30,64,175,.14)}',
 '#yp-hlc .yp-hlc-fix{color:#5a6780;font:600 14px Inter,system-ui,sans-serif;flex:none}',
 '#yp-hlc .yp-hlc-in input{flex:1;min-width:0;width:100%;border:0;background:transparent;padding:0;margin:0;text-align:right;font:700 16px/1.2 Inter,system-ui,sans-serif;color:#14213d}',
 '#yp-hlc .yp-hlc-in input:focus{outline:none}',
 '#yp-hlc select{width:176px;max-width:100%;min-height:38px;margin:0;padding:0 26px 0 10px;border:1.5px solid #d5ddea;border-radius:12px;background:#fff url("data:image/svg+xml;utf8,<svg xmlns=%27http://www.w3.org/2000/svg%27 width=%2712%27 height=%278%27 viewBox=%270 0 12 8%27><path d=%27M1 1l5 5 5-5%27 fill=%27none%27 stroke=%27%233d4a63%27 stroke-width=%272%27/></svg>") no-repeat right 10px center;color:#14213d;font:650 14px/1.2 Inter,system-ui,sans-serif;-webkit-appearance:none;appearance:none;box-sizing:border-box;text-overflow:ellipsis}',
 '#yp-hlc select:focus{outline:none;border-color:#1e40af}',
 '#yp-hlc .yp-hlc-results .yp-own-fig dd{color:#0b2545;font-weight:800}',
 '#yp-hlc .yp-hlc-results article{background:#eef3fb;border-color:#d9e2f1}',
 '#yp-hlc .yp-hlc-segrow{display:block;padding:8px 0 10px}',
 '#yp-hlc .yp-hlc-seg{display:flex;gap:4px;padding:4px;background:#e6ebf3;border-radius:14px}',
 '#yp-hlc .yp-hlc-seg button{flex:1;min-height:36px;margin:0;padding:0 6px;border:0;border-radius:11px;background:transparent;color:#3d4a63;font:700 13px/1.2 Inter,system-ui,sans-serif;cursor:pointer}',
 '#yp-hlc .yp-hlc-seg button.on{background:#1e40af;color:#fff;box-shadow:0 2px 6px rgba(11,37,69,.18)}',
 '#yp-hlc .yp-hlc-part{display:block}',
 '#yp-hlc .yp-hlc-part[hidden]{display:none}',
 '#yp-hlc .yp-hlc-step{display:inline-flex;align-items:center;gap:8px}',
 '#yp-hlc .yp-hlc-step button{width:38px;height:38px;margin:0;padding:0;border:1.5px solid #f26b1d;border-radius:12px;background:#fff;color:#14213d;font:700 20px/1 Inter,system-ui,sans-serif;cursor:pointer}',
 '#yp-hlc .yp-hlc-step b{min-width:64px;text-align:center;font:800 15px Inter,system-ui,sans-serif;color:#14213d}',
 '#yp-hlc .yp-own-fig dd{white-space:normal}',
 '#yp-hlc [hidden]{display:none!important}',
 '#yp-hlc .yp-hlc-wide{display:block;padding:9px 0 10px}',
 '#yp-hlc .yp-hlc-wide dd{display:block;max-width:none;margin-top:8px}',
 '#yp-hlc .yp-hlc-wide select{width:100%;font-size:15px}',
 '#yp-hlc .yp-hlc-scn{margin:0}',
 '#yp-hlc .yp-hlc-scnhead{margin:6px 0 6px}',
 '#yp-hlc .yp-hlc-toggle{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:40px;margin:0;padding:4px 0;border:0;background:transparent;color:#ff8a33;font:inherit;text-align:left;cursor:pointer;border-radius:8px}',
 '#yp-hlc .yp-hlc-toggle:focus-visible{outline:3px solid #1e40af;outline-offset:2px}',
 '#yp-hlc .yp-hlc-scntitle{flex:1;min-width:0}',
 '#yp-hlc .yp-hlc-scn:not(.yp-hlc-open){border-bottom:1px solid #e3e8f0}',
 '#yp-hlc .yp-hlc-scnbody[hidden]{display:none!important}',
 '#yp-hlc .yp-hlc-scnbody > .yp-hlc-note{margin-top:0}'
 ].join('\n');
 document.head.appendChild(st);
}

/* ---------- place it in the Borrowing Power card ---------- */
function place(){
 var sheet=document.getElementById('yp-money-borrow-sheet');if(!sheet)return;
 var have=sheet.querySelector(':scope > #yp-hlc');if(have)return;
 css();
 var act=document.activeElement;var keepId=act&&act.id&&/^yp-hlc-/.test(act.id)?act.id:null;
 sheet.appendChild(build());
 if(keepId){var n=document.getElementById(keepId);if(n)try{n.focus();}catch(e){}}
}
var queued=false;
function queue(){if(queued)return;queued=true;setTimeout(function(){queued=false;try{place();}catch(e){console.warn('home loan calculator',e);}},30);}
function start(){new MutationObserver(queue).observe(document.body,{childList:true,subtree:true});queue();}
if(document.body)start();else document.addEventListener('DOMContentLoaded',start);
window.ypHomeLoanCalc={math:{pmt:pmt,pvOf:pvOf,nper:nper,loanRepay:loanRepay,borrowable:borrowable,periodsToPay:periodsToPay,timeText:timeText},ref:REF,reset:function(){S=null;var h=document.getElementById('yp-hlc');if(h)h.remove();place();}};
})();
