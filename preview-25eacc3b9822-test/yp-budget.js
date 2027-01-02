/* Your Plot — Budget v2 (28 Australian categories, collapsible sections, Edit/Add Item, Add Category, shared calc) */
(function(){
'use strict';

let bRootDoc = null;
let bInFlow = false;
let bTakeHomeOverride = null;
let bStartSaved = false; /* dates-budsave: set by Save Budget on the start-setup expenses step */
let bStartEditing = false;
let bStartClosed = false; /* X closes the start-flow editor and keeps the draft */
const TFN_ID = 'total-for-now';
const TFN_NAME = 'Total For Now';

function bDoc(){ return (bRootDoc && bRootDoc.getElementById) ? bRootDoc : document; }
function bEl(id){ return bDoc().getElementById(id); }


const FREQ_Y = { week:52, weekly:52, fortnight:26, fortnightly:26, month:12, monthly:12, quarter:4, sixmonths:2, year:1, yearly:1, annual:1 };
/* dates146a: an item's amount is per its Repeat period. Weekly figure = amount x times-a-year / 52. */
const B_PERIODS = ['week','fortnight','month','quarter','sixmonths','year'];
const B_PERIOD_LABEL = { week:'Weekly', fortnight:'Fortnightly', month:'Monthly', quarter:'Quarterly', sixmonths:'Every 6 Months', year:'Yearly' };
const B_REPEAT_CHOICES = ['week','fortnight','month','quarter','year'];
function bPeriod(p){ return B_PERIODS.indexOf(p) >= 0 ? p : 'week'; }
const ICON_PATHS = {
  home: '<path d="M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M9 21v-6h6v6"/>',
  doc: '<rect x="6" y="3.5" width="12" height="17" rx="2"/><path d="M9 8.5h6M9 12h6M9 15.5h4"/>',
  shield: '<path d="M12 3.5 19 6.5v5.5c0 4.4-3 7.2-7 8.5-4-1.3-7-4.1-7-8.5V6.5z"/>',
  tool: '<path d="M14 4 6.5 19.5h11L14 4z"/><path d="M9 13h8"/>',
  leaf: '<path d="M5 19.5c8-1 13.5-6 14.5-14.5C11 6 5.5 11.5 5 19.5z"/><path d="M9 15c2-2 4.5-3.5 8-4"/>',
  dots: '<circle cx="6.5" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="17.5" cy="12" r="1.2" fill="currentColor" stroke="none"/>',
  bolt: '<path d="M13 3 6.5 13h5.5L11 21 17.5 11h-5.5z"/>',
  screen: '<rect x="3.5" y="5" width="17" height="11.5" rx="1.8"/><path d="M8 20h8M12 16.5V20"/>',
  car: '<path d="M4 14.5 6 8.5h12l2 6"/><path d="M4 14.5h16v3.5H4z"/><circle cx="7.5" cy="18.5" r="1.4"/><circle cx="16.5" cy="18.5" r="1.4"/>',
  fuel: '<rect x="5" y="4" width="10" height="16" rx="1.5"/><path d="M8 7h4M15 7.5 19 10v7a1.5 1.5 0 0 1-3 0"/>',
  bus: '<rect x="4" y="4.5" width="16" height="12" rx="2"/><path d="M4 11h16M7 19.5v-3M17 19.5v-3"/>',
  card: '<rect x="3.5" y="6" width="17" height="12" rx="2"/><path d="M3.5 10h17"/>',
  park: '<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M9 8h3.5a3 3 0 0 1 0 6H9zM9 8v11"/>',
  toll: '<path d="M4 17V7l8-3 8 3v10"/><path d="M4 17c2 2 5 3 8 3s6-1 8-3"/>',
  cart: '<circle cx="9" cy="20" r="1.2" fill="currentColor" stroke="none"/><circle cx="17" cy="20" r="1.2" fill="currentColor" stroke="none"/><path d="M4 5h2l2.2 11.5h10.2l2-7.5H7"/>',
  smile: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14.5c1 1.4 2.3 2 3.5 2s2.5-.6 3.5-2"/><path d="M9 10h.01M15 10h.01"/>',
  heart: '<path d="M12 19.5 5.2 12.4A4.2 4.2 0 0 1 11.2 6.5L12 7.3l.8-.8a4.2 4.2 0 0 1 6 5.9z"/>',
  plane: '<path d="M10 17.5 4 15.5l1-2 4 1 4.5-7.5L6.5 5 7.5 3.5 21 7.5 14 21l-1.5-1 1.5-6.5z"/>',
  star: '<path d="M12 3.5 14.4 9l6.1.6-4.6 3.9 1.5 5.9L12 16.5 6.6 19.4l1.5-5.9L3.5 9.6 9.6 9z"/>',
  pig: '<circle cx="16.5" cy="9" r="1" fill="currentColor" stroke="none"/><path d="M4 13.5c0-3.2 3.4-5.5 8-5.5 1.4 0 2.7.2 3.8.7L18 7l1.2 2.2c.5.4.8 1 .8 1.8v3.5h-2.2L16 18H8l-1.8-3.5H4z"/>',
  person: '<circle cx="12" cy="8" r="3"/><path d="M5 19.5c.8-3.2 3.4-5 7-5s6.2 1.8 7 5"/>',
  shirt: '<path d="M8 6.5 12 8.5 16 6.5 20 8.5v3l-3-.8V20H7v-9.3l-3 .8v-3z"/>',
  book: '<path d="M5 5.5A3 3 0 0 1 8.5 4H19v15H8.5A3 3 0 0 0 5 20.5z"/><path d="M5 5.5v15"/>',
  kids: '<circle cx="8" cy="8" r="2.2"/><circle cx="16" cy="9" r="1.8"/><path d="M4 19c.5-3 2.2-4.6 4.5-4.6S12.5 16 13 19M13.2 15.2c1.4-1 2.8-1.3 4.4-1 1.8.3 3 1.6 3.4 3.8"/>',
  gift: '<rect x="4" y="11" width="16" height="9" rx="1.5"/><path d="M4 11h16V8.5H4zM12 8.5V20"/><path d="M12 8.5c0-2-1.2-3.5-3-3.5S6.5 7 8.2 8.5H12c0-2 1.2-3.5 3-3.5s2.5 1.6.8 3.5H12z"/>',
  paw: '<circle cx="7" cy="10" r="1.5"/><circle cx="11" cy="7.5" r="1.5"/><circle cx="16" cy="7.5" r="1.5"/><circle cx="19.5" cy="10.5" r="1.5"/><path d="M8 18c0-2.6 1.8-4.2 4-4.2s4 1.6 4 4.2c0 1.4-2 2-4 2s-4-.6-4-2z"/>',
  case: '<rect x="3.5" y="8" width="17" height="11" rx="2"/><path d="M8 8V6.5A2 2 0 0 1 10 4.5h4A2 2 0 0 1 16 6.5V8"/>',
  list: '<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4"/>',
  alert: '<path d="M12 4.5 3.5 19h17z"/><path d="M12 10v4.5M12 16.8h.01"/>',
  scale: '<path d="M12 4v16M6 8h12M7 8 4.5 14M17 8l2.5 6M5 20h14"/>',
  social: '<circle cx="8.5" cy="8.5" r="2.3"/><circle cx="16.2" cy="9.2" r="2"/><path d="M3.8 18.5c.6-3 2.6-4.6 5.2-4.6 2 0 3.5.9 4.5 2.3 1-1.6 2.6-2.6 4.7-2.4 2.3.2 3.8 1.8 4.2 4.7"/>',
  rel: '<path d="M12 3.5v17M8 7h8"/><path d="M5 20h14"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5l3 2"/>'
};

function svgTag(key, cls){
  const body = ICON_PATHS[key] || ICON_PATHS.dots;
  return `<svg${cls?` class="${cls}"`:''} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}
const CHEV_SVG = '<svg class="yp-b-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
const PEN_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 16.5V20h3.5L19 8.5 15.5 5 4 16.5z"/><path d="M13.2 7.3 16.7 10.8"/></svg>';
const PLUS_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
const BACK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';

/* 28 Australian categories from categories.md. Rent is a real-life Housing item; game rent still comes from the home you pick in the game. */
const YP_BUDGET_CATS = [
  { id:'housing', name:'Housing', icon:'home', color:'c-blue', items:[
    { id:'rent', name:'Rent', icon:'home' },
    { id:'room-share', name:'Room Share', icon:'home' },
    { id:'mortgage', name:'Mortgage', icon:'home' },
    { id:'council-rates', name:'Council Rates', icon:'doc', period:'year' },
    { id:'strata-fees', name:'Strata Fees', icon:'doc' },
    { id:'home-insurance', name:'Home Insurance', icon:'shield', period:'year' },
    { id:'repairs', name:'Repairs', icon:'tool' },
    { id:'lawn-care', name:'Lawn Care', icon:'leaf' },
    { id:'pest-control', name:'Pest Control', icon:'dots' }
  ]},
  { id:'utilities', name:'Utilities', icon:'bolt', color:'c-navy', items:[
    { id:'electricity', name:'Electricity', icon:'bolt', billKey:'power' },
    { id:'water', name:'Water', icon:'dots', billKey:'gaswater' },
    { id:'gas', name:'Gas', icon:'dots' },
    { id:'internet', name:'Internet', icon:'screen', billKey:'internet' },
    { id:'phone', name:'Phone', icon:'screen', billKey:'phone' },
    { id:'rubbish', name:'Rubbish', icon:'tool' }
  ]},
  { id:'transport', name:'Transport', icon:'car', color:'c-orange', items:[
    { id:'fuel', name:'Fuel', icon:'fuel', billKey:'transport' },
    { id:'public-transport', name:'Public Transport', icon:'bus' },
    { id:'car-registration', name:'Car Registration', icon:'doc', period:'year', billKey:'rego' },
    { id:'car-loan', name:'Car Loan', icon:'card' },
    { id:'parking', name:'Parking', icon:'park' },
    { id:'tolls', name:'Tolls', icon:'toll' },
    { id:'car-service', name:'Car Service', icon:'car' },
    { id:'rideshare', name:'Rideshare', icon:'car' }
  ]},
  { id:'food', name:'Food', icon:'cart', color:'c-ink', items:[
    { id:'groceries', name:'Groceries', icon:'cart', billKey:'food' },
    { id:'eating-out', name:'Eating Out', icon:'smile', billKey:'fun' },
    { id:'coffee', name:'Coffee', icon:'smile' },
    { id:'school-lunches', name:'School Lunches', icon:'cart' },
    { id:'work-lunches', name:'Work Lunches', icon:'cart' }
  ]},
  { id:'health', name:'Health', icon:'heart', color:'c-mid', items:[
    { id:'doctor', name:'Doctor', icon:'heart', billKey:'health' },
    { id:'dentist', name:'Dentist', icon:'heart' },
    { id:'chemist', name:'Chemist', icon:'heart' },
    { id:'optics', name:'Optics', icon:'heart' },
    { id:'physio', name:'Physio', icon:'heart' },
    { id:'mental-health', name:'Mental Health', icon:'heart' }
  ]},
  { id:'insurance', name:'Insurance', icon:'shield', color:'c-blue', items:[
    { id:'car-insurance', name:'Car Insurance', icon:'shield', period:'year', billKey:'carins' },
    { id:'health-insurance', name:'Health Insurance', icon:'heart', period:'year' },
    { id:'life-insurance', name:'Life Insurance', icon:'shield', period:'year' },
    { id:'income-protection', name:'Income Protection', icon:'shield', period:'year' },
    { id:'contents-insurance', name:'Contents Insurance', icon:'shield', period:'year' },
    { id:'travel-insurance', name:'Travel Insurance', icon:'plane', period:'year' }
  ]},
  { id:'debt-payments', name:'Debt Payments', icon:'card', color:'c-navy', items:[
    { id:'credit-card', name:'Credit Card', icon:'card' },
    { id:'personal-loan', name:'Personal Loan', icon:'card' },
    { id:'student-loan', name:'Student Loan', icon:'card' },
    { id:'buy-now-pay-later', name:'Buy Now Pay Later', icon:'card' }
  ]},
  { id:'savings', name:'Savings', icon:'pig', color:'c-ink', items:[
    { id:'house-deposit', name:'House Deposit', icon:'pig' },
    { id:'car-deposit', name:'Car Deposit', icon:'pig' },
    { id:'emergency-fund', name:'Emergency Fund', icon:'pig' },
    { id:'superannuation', name:'Superannuation', icon:'pig' },
    { id:'holiday-savings', name:'Holiday Savings', icon:'pig' },
    { id:'general-savings', name:'General Savings', icon:'pig' }
  ]},
  { id:'personal-care', name:'Personal Care', icon:'person', color:'c-mid', items:[
    { id:'haircuts', name:'Haircuts', icon:'person' },
    { id:'toiletries', name:'Toiletries', icon:'person' },
    { id:'gym', name:'Gym', icon:'person' },
    { id:'skincare', name:'Skincare', icon:'person' },
    { id:'beauty', name:'Beauty', icon:'person' }
  ]},
  { id:'clothing', name:'Clothing', icon:'shirt', color:'c-blue', items:[
    { id:'clothes', name:'Clothes', icon:'shirt', billKey:'clothes' },
    { id:'shoes', name:'Shoes', icon:'shirt' },
    { id:'school-uniforms', name:'School Uniforms', icon:'shirt' },
    { id:'dry-cleaning', name:'Dry Cleaning', icon:'shirt' }
  ]},
  { id:'entertainment', name:'Entertainment', icon:'smile', color:'c-orange', items:[
    { id:'movies', name:'Movies', icon:'smile' },
    { id:'concerts', name:'Concerts', icon:'star' },
    { id:'games', name:'Games', icon:'smile' },
    { id:'nights-out', name:'Nights Out', icon:'smile' },
    { id:'sports-events', name:'Sports Events', icon:'star' }
  ]},
  { id:'travel', name:'Travel', icon:'plane', color:'c-navy', items:[
    { id:'flights', name:'Flights', icon:'plane' },
    { id:'accommodation', name:'Accommodation', icon:'plane' },
    { id:'holidays', name:'Holidays', icon:'plane' },
    { id:'day-trips', name:'Day Trips', icon:'plane' }
  ]},
  { id:'education', name:'Education', icon:'book', color:'c-ink', items:[
    { id:'school-fees', name:'School Fees', icon:'book' },
    { id:'textbooks', name:'Textbooks', icon:'book' },
    { id:'tutoring', name:'Tutoring', icon:'book' },
    { id:'tafe', name:'TAFE', icon:'book' },
    { id:'university', name:'University', icon:'book' },
    { id:'short-courses', name:'Short Courses', icon:'book' }
  ]},
  { id:'childcare', name:'Childcare', icon:'kids', color:'c-mid', items:[
    { id:'childcare-fees', name:'Childcare Fees', icon:'kids' },
    { id:'after-school-care', name:'After School Care', icon:'kids' },
    { id:'babysitting', name:'Babysitting', icon:'kids' },
    { id:'nappies', name:'Nappies', icon:'kids' },
    { id:'kids-activities', name:'Kids Activities', icon:'kids' }
  ]},
  { id:'gifts-and-donations', name:'Gifts and Donations', icon:'gift', color:'c-blue', items:[
    { id:'birthday-gifts', name:'Birthday Gifts', icon:'gift' },
    { id:'christmas-gifts', name:'Christmas Gifts', icon:'gift' },
    { id:'charity', name:'Charity', icon:'gift' },
    { id:'wedding-gifts', name:'Wedding Gifts', icon:'gift' }
  ]},
  { id:'household', name:'Household', icon:'tool', color:'c-navy', items:[
    { id:'cleaning-products', name:'Cleaning Products', icon:'tool' },
    { id:'furniture', name:'Furniture', icon:'tool' },
    { id:'appliances', name:'Appliances', icon:'tool' },
    { id:'linen', name:'Linen', icon:'tool' },
    { id:'kitchenware', name:'Kitchenware', icon:'tool' }
  ]},
  { id:'pets', name:'Pets', icon:'paw', color:'c-orange', items:[
    { id:'vet', name:'Vet', icon:'paw' },
    { id:'pet-food', name:'Pet Food', icon:'paw' },
    { id:'pet-insurance', name:'Pet Insurance', icon:'paw' },
    { id:'grooming', name:'Grooming', icon:'paw' },
    { id:'boarding', name:'Boarding', icon:'paw' }
  ]},
  { id:'work-and-business', name:'Work and Business', icon:'case', color:'c-ink', items:[
    { id:'tools', name:'Tools', icon:'case' },
    { id:'work-uniform', name:'Work Uniform', icon:'case' },
    { id:'work-travel', name:'Work Travel', icon:'case' },
    { id:'home-office', name:'Home Office', icon:'case' },
    { id:'professional-fees', name:'Professional Fees', icon:'case' }
  ]},
  { id:'technology', name:'Technology', icon:'screen', color:'c-mid', items:[
    { id:'phone-handset', name:'Phone Handset', icon:'screen' },
    { id:'computer', name:'Computer', icon:'screen' },
    { id:'software', name:'Software', icon:'screen' },
    { id:'cloud-storage', name:'Cloud Storage', icon:'screen' },
    { id:'device-repairs', name:'Device Repairs', icon:'screen' }
  ]},
  { id:'subscriptions-and-memberships', name:'Subscriptions and Memberships', icon:'list', color:'c-blue', items:[
    { id:'streaming', name:'Streaming', icon:'list', billKey:'subs' },
    { id:'music', name:'Music', icon:'list' },
    { id:'news', name:'News', icon:'list' },
    { id:'software-subscriptions', name:'Software Subscriptions', icon:'list' },
    { id:'club-memberships', name:'Club Memberships', icon:'list' }
  ]},
  { id:'special-occasions', name:'Special Occasions', icon:'star', color:'c-navy', items:[
    { id:'birthdays', name:'Birthdays', icon:'star' },
    { id:'weddings', name:'Weddings', icon:'star' },
    { id:'anniversaries', name:'Anniversaries', icon:'star' },
    { id:'graduations', name:'Graduations', icon:'star' }
  ]},
  { id:'seasonal', name:'Seasonal', icon:'leaf', color:'c-ink', items:[
    { id:'christmas', name:'Christmas', icon:'leaf' },
    { id:'back-to-school', name:'Back to School', icon:'leaf' },
    { id:'easter', name:'Easter', icon:'leaf' },
    { id:'winter-prep', name:'Winter Prep', icon:'leaf' }
  ]},
  { id:'emergency', name:'Emergency', icon:'alert', color:'c-orange', items:[
    { id:'unexpected-repairs', name:'Unexpected Repairs', icon:'alert' },
    { id:'medical-emergency', name:'Medical Emergency', icon:'alert' },
    { id:'emergency-travel', name:'Emergency Travel', icon:'alert' },
    { id:'rainy-day-fund', name:'Rainy Day Fund', icon:'alert' }
  ]},
  { id:'legal-and-financial', name:'Legal and Financial', icon:'scale', color:'c-mid', items:[
    { id:'accountant', name:'Accountant', icon:'scale' },
    { id:'lawyer', name:'Lawyer', icon:'scale' },
    { id:'bank-fees', name:'Bank Fees', icon:'scale' },
    { id:'tax', name:'Tax', icon:'scale' },
    { id:'will-and-estate', name:'Will and Estate', icon:'scale' },
    { id:'financial-advice', name:'Financial Advice', icon:'scale' }
  ]},
  { id:'social', name:'Social', icon:'social', color:'c-blue', items:[
    { id:'catch-ups', name:'Catch Ups', icon:'social' },
    { id:'parties', name:'Parties', icon:'social' },
    { id:'club-events', name:'Club Events', icon:'social' },
    { id:'drinks', name:'Drinks', icon:'social' }
  ]},
  { id:'religious', name:'Religious', icon:'rel', color:'c-navy', items:[
    { id:'offerings', name:'Offerings', icon:'rel' },
    { id:'religious-events', name:'Religious Events', icon:'rel' },
    { id:'religious-school', name:'Religious School', icon:'rel' }
  ]},
  { id:'outdoor-and-hobbies', name:'Outdoor and Hobbies', icon:'clock', color:'c-ink', items:[
    { id:'sports', name:'Sports', icon:'clock' },
    { id:'camping', name:'Camping', icon:'clock' },
    { id:'fishing', name:'Fishing', icon:'clock' },
    { id:'craft', name:'Craft', icon:'clock' },
    { id:'garden-hobby', name:'Garden Hobby', icon:'clock' }
  ]},
  { id:'other', name:'Other', icon:'dots', color:'c-mid', items:[
    { id:'other', name:'Other', icon:'dots', billKey:'other' },
    { id:'unplanned', name:'Unplanned', icon:'dots' }
  ]}
];

const LEGACY_MAP = {
  transport: { groupId:'transport', itemId:'fuel' },
  rego: { groupId:'transport', itemId:'car-registration' },
  carins: { groupId:'insurance', itemId:'car-insurance' },
  phone: { groupId:'utilities', itemId:'phone' },
  internet: { groupId:'utilities', itemId:'internet' },
  power: { groupId:'utilities', itemId:'electricity' },
  gaswater: { groupId:'utilities', itemId:'water' },
  food: { groupId:'food', itemId:'groceries' },
  fun: { groupId:'food', itemId:'eating-out' },
  health: { groupId:'health', itemId:'doctor' },
  clothes: { groupId:'clothing', itemId:'clothes' },
  childsupport: { groupId:'childcare', itemId:'child-support', insertName:'Child Support' },
  subs: { groupId:'subscriptions-and-memberships', itemId:'streaming' },
  other: { groupId:'other', itemId:'other' }
};

function slug(s){
  return String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'') || 'item';
}
function uid(){
  return Math.random().toString(36).slice(2,7);
}
function cloneDefaults(){
  return {
    v: 2,
    groups: YP_BUDGET_CATS.map(g=>({
      id: g.id,
      name: g.name,
      icon: g.icon,
      color: g.color,
      custom: false,
      items: g.items.map(it=>({
        id: it.id,
        billKey: it.billKey || it.id,
        name: it.name,
        icon: it.icon || g.icon,
        amount: 0,
        period: it.period === 'year' ? 'year' : 'week',
        custom: false
      }))
    })),
    deleted: []
  };
}
function toWeekNum(amount, freq){
  const y = FREQ_Y[freq] || 52;
  const a = +amount || 0;
  if(!(a > 0)) return 0;
  return a * y / 52;
}
function cleanNum(n){
  const a = Math.max(0, +n || 0);
  return Math.round(a * 10000) / 10000;
}
function normalizeV2(ex){
  const out = { v:2, groups:[], deleted: Array.isArray(ex.deleted) ? ex.deleted.map(String) : [] };
  const defById = Object.fromEntries(YP_BUDGET_CATS.map(g=>[g.id, g]));
  (ex.groups || []).forEach(g=>{
    if(!g || !g.id) return;
    const defG = defById[g.id];
    const items = [];
    (g.items || []).forEach(it=>{
      if(!it || !it.id) return;
      const period = bPeriod(it.period);
      items.push({
        id: String(it.id),
        billKey: String(it.billKey || it.id),
        name: String(it.name || 'Item').trim() || 'Item',
        billName: it.billName ? String(it.billName) : undefined,
        icon: String(it.icon || g.icon || (defG && defG.icon) || 'dots'),
        amount: cleanNum(it.amount),
        period,
        custom: !!it.custom
      });
    });
    out.groups.push({
      id: String(g.id),
      name: String(g.name || (defG && defG.name) || 'Category').trim() || 'Category',
      icon: String(g.icon || (defG && defG.icon) || 'dots'),
      color: String(g.color || (defG && defG.color) || 'c-blue'),
      custom: !!g.custom,
      items
    });
  });
  return ensureFixedLines(out);
}


/* Real-life only: keep Rent as the first Housing item at $0 for existing saves, unless the player deleted it. Game rent is separate. */
function ensureHousingRent(ex){
  if(!ex || !Array.isArray(ex.groups)) return ex;
  ex.deleted = (Array.isArray(ex.deleted) ? ex.deleted : []).filter(id=>id !== 'rent' && id !== 'room-share');
  let housing = ex.groups.find(g=>g && g.id==='housing');
  if(!housing){
    const defH = YP_BUDGET_CATS.find(g=>g.id === 'housing');
    housing = { id:'housing', name:defH.name, icon:defH.icon, color:defH.color, custom:false, items:[] };
    ex.groups.unshift(housing);
  }
  housing.items = Array.isArray(housing.items) ? housing.items : [];
  const deleted = Array.isArray(ex.deleted) ? ex.deleted : [];
  const idx = housing.items.findIndex(it=>it && it.id==='rent');
  if(idx === 0) return ex;
  if(idx > 0){
    const [rent] = housing.items.splice(idx, 1);
    housing.items.unshift(rent);
    return ex;
  }
  if(deleted.includes('rent')) return ex;
  housing.items.unshift({
    id: 'rent',
    billKey: 'rent',
    name: 'Rent',
    icon: 'home',
    amount: 0,
    period: 'week',
    custom: false
  });
  return ex;
}

/* Savings always opens with House Deposit (never deleted, brought back if missing), then Car Deposit at $0 unless the player deleted it. Values are kept. */
const YP_BUDGET_KEEP_ITEM = 'house-deposit';
/* House Deposit (Savings), Rent, Room Share and Mortgage (Housing) are fixed built-in lines: never deleted, brought back at $0 if an older save deleted them. */
const YP_BUDGET_KEEP_ITEMS = [YP_BUDGET_KEEP_ITEM, 'rent', 'room-share', 'mortgage'];
function ypBudgetCanDelete(it){ return !(it && !it.custom && YP_BUDGET_KEEP_ITEMS.includes(it.id)); }
function ensureSavingsTop(ex){
  if(!ex || !Array.isArray(ex.groups)) return ex;
  const def = YP_BUDGET_CATS.find(g=>g.id === 'savings');
  let grp = ex.groups.find(g=>g && g.id === 'savings');
  if(!grp){
    grp = { id:'savings', name:def.name, icon:def.icon, color:def.color, custom:false, items:[] };
    ex.groups.push(grp);
  }
  grp.items = Array.isArray(grp.items) ? grp.items : [];
  ex.deleted = (Array.isArray(ex.deleted) ? ex.deleted : []).filter(id=>id !== YP_BUDGET_KEEP_ITEM);
  const line = id=>{
    const i = grp.items.findIndex(it=>it && it.id === id && !it.custom);
    if(i >= 0) return grp.items.splice(i, 1)[0];
    const d = def.items.find(it=>it.id === id);
    return { id, billKey:id, name:d.name, icon:d.icon, amount:0, period:'week', custom:false };
  };
  const top = [line(YP_BUDGET_KEEP_ITEM)];
  if(!ex.deleted.includes('car-deposit')) top.push(line('car-deposit'));
  grp.items = top.concat(grp.items);
  return ex;
}
/* Real-life only: keep Room Share in Housing, straight after Rent, at $0 for existing saves, unless the player deleted it. */
function ensureHousingRoomShare(ex){
  if(!ex || !Array.isArray(ex.groups)) return ex;
  const housing = ex.groups.find(g=>g && g.id==='housing');
  if(!housing) return ex;
  housing.items = Array.isArray(housing.items) ? housing.items : [];
  const deleted = Array.isArray(ex.deleted) ? ex.deleted : [];
  if(housing.items.some(it=>it && (it.id==='room-share' || String(it.name||'').trim().toLowerCase()==='room share'))) return ex;
  if(deleted.includes('room-share')) return ex;
  const rentIdx = housing.items.findIndex(it=>it && it.id==='rent');
  housing.items.splice(rentIdx+1, 0, {
    id: 'room-share',
    billKey: 'room-share',
    name: 'Room Share',
    icon: 'home',
    amount: 0,
    period: 'week',
    custom: false
  });
  return ex;
}

/* Real-life only: Mortgage is a fixed Housing line, straight after Rent and Room Share. If an older save deleted it, bring it back at $0. */
function ensureHousingMortgage(ex){
  if(!ex || !Array.isArray(ex.groups)) return ex;
  ex.deleted = (Array.isArray(ex.deleted) ? ex.deleted : []).filter(id=>id !== 'mortgage');
  const housing = ex.groups.find(g=>g && g.id==='housing');
  if(!housing) return ex;
  housing.items = Array.isArray(housing.items) ? housing.items : [];
  if(housing.items.some(it=>it && !it.custom && it.id==='mortgage')) return ex;
  const rsIdx = housing.items.findIndex(it=>it && it.id==='room-share');
  const rentIdx = housing.items.findIndex(it=>it && it.id==='rent');
  const at = rsIdx >= 0 ? rsIdx+1 : (rentIdx >= 0 ? rentIdx+1 : 0);
  housing.items.splice(at, 0, {
    id: 'mortgage',
    billKey: 'mortgage',
    name: 'Mortgage',
    icon: 'home',
    amount: 0,
    period: 'week',
    custom: false
  });
  return ex;
}

function ensureFixedLines(ex){ return ensureSavingsTop(ensureHousingMortgage(ensureHousingRoomShare(ensureHousingRent(ex)))); }

function ypBudgetMigrateEx(rawEx, fallbackMonthlyExp){
  if(rawEx && rawEx.v === 2 && Array.isArray(rawEx.groups)){
    return ensureFixedLines(normalizeV2(rawEx));
  }
  const ex = cloneDefaults();
  const findGroup = id => ex.groups.find(g=>g.id===id);

  /* Onboarding start-of-game category-level payload: { v:'start', freq:'week'|'fortnight'|'month', cats:{[catId]:num}, yearly:{[catId]:bool} } */
  if(rawEx && rawEx.v === 'start' && rawEx.cats && typeof rawEx.cats === 'object'){
    const baseFreq = FREQ_Y[rawEx.freq] && rawEx.freq !== 'year' ? rawEx.freq : 'week';
    Object.entries(rawEx.cats).forEach(([catId, val])=>{
      const raw = +val || 0;
      if(!(raw > 0)) return;
      const grp = findGroup(catId);
      if(!grp) return;
      const isYr = !!(rawEx.yearly && rawEx.yearly[catId]);
      const period = isYr ? 'year' : 'week';
      const amount = isYr ? cleanNum(raw) : cleanNum(toWeekNum(raw, baseFreq));
      if(catId === 'other'){
        const ot = grp.items.find(it=>it.id==='other') || grp.items[0];
        if(ot){ ot.amount = amount; ot.period = period; }
      }else{
        const genId = catId + '-general';
        grp.items.unshift({
          id: genId,
          billKey: genId,
          name: 'General',
          billName: grp.name + ' (General)',
          icon: grp.icon,
          amount,
          period,
          custom: true
        });
      }
    });
    return ensureFixedLines(ex);
  }

  /* Legacy v1 { freq, items, yearly } */
  if(rawEx && rawEx.items && typeof rawEx.items === 'object'){
    const oldFreq = FREQ_Y[rawEx.freq] && rawEx.freq !== 'year' ? rawEx.freq : 'week';
    const yearly = rawEx.yearly || {};
    Object.entries(rawEx.items).forEach(([k, val])=>{
      const raw = +val || 0;
      if(!(raw > 0)) return;
      const map = LEGACY_MAP[k];
      if(!map){
        const othGrp = findGroup('other');
        if(othGrp){
          othGrp.items.push({
            id: 'legacy-' + slug(k),
            billKey: k,
            name: String(k),
            icon: 'dots',
            amount: yearly[k] ? cleanNum(raw) : cleanNum(toWeekNum(raw, oldFreq)),
            period: yearly[k] ? 'year' : 'week',
            custom: true
          });
        }
        return;
      }
      const grp = findGroup(map.groupId);
      if(!grp) return;
      let it = grp.items.find(x=>x.id===map.itemId);
      if(!it && map.insertName){
        it = {
          id: map.itemId,
          billKey: k,
          name: map.insertName,
          icon: grp.icon,
          amount: 0,
          period: 'week',
          custom: false
        };
        grp.items.unshift(it);
      }
      if(!it) return;
      const isYr = !!yearly[k];
      it.period = isYr ? 'year' : 'week';
      it.amount = isYr ? cleanNum(raw) : cleanNum(toWeekNum(raw, oldFreq));
    });
    return ensureFixedLines(ex);
  }

  /* Bare fallback from G.income.exp monthly lump */
  const mo = +fallbackMonthlyExp || 0;
  if(mo > 0){
    const othGrp = findGroup('other');
    const ot = othGrp && (othGrp.items.find(x=>x.id==='other') || othGrp.items[0]);
    if(ot){
      ot.period = 'week';
      ot.amount = cleanNum(toWeekNum(mo, 'month'));
    }
  }
  return ensureFixedLines(ex);
}

function ypBudgetEnsureEx(g){
  const root = g || (typeof G !== 'undefined' ? G : null);
  if(!root) return null;
  if(!root.income) return null;
  if(root.income.ex && root.income.ex.v === 2 && Array.isArray(root.income.ex.groups)){
    ensureFixedLines(root.income.ex);
    return root.income.ex;
  }
  if(root.income.ex || (+root.income.exp > 0)){
    root.income.ex = ypBudgetMigrateEx(root.income.ex, root.income.exp);
    return root.income.ex;
  }
  return null;
}

function ypBudgetItemWeekly(it){
  if(!it) return 0;
  return toWeekNum(it.amount, bPeriod(it.period));
}
function ypBudgetGroupWeekly(grp){
  if(!grp || !Array.isArray(grp.items)) return 0;
  return grp.items.reduce((s, it)=>s + ypBudgetItemWeekly(it), 0);
}
/* Savings lines are money put aside, not spending, so they never count as expenses. */
function ypBudgetIsSavingsGroup(g){
  return !!g && g.id === 'savings';
}
/* Total For Now shows first in Budget and Bills, then Savings; the other categories keep their saved order. */
function ypBudgetGroupsInOrder(groups){
  const list = Array.isArray(groups) ? groups : [];
  const isTfn = g=>!!g && g.id === TFN_ID;
  return list.filter(isTfn).concat(list.filter(ypBudgetIsSavingsGroup), list.filter(g=>!isTfn(g) && !ypBudgetIsSavingsGroup(g)));
}
function ypBudgetWeeklyTotal(ex){
  const v2 = (ex && ex.v === 2 && Array.isArray(ex.groups)) ? ex : ypBudgetMigrateEx(ex, 0);
  return v2.groups.reduce((s, g)=>ypBudgetIsSavingsGroup(g) ? s : s + ypBudgetGroupWeekly(g), 0);
}
function ypBudgetMonthlyTotal(ex){
  return ypBudgetWeeklyTotal(ex) * 52 / 12;
}
function ypBudgetActiveItems(ex){
  const v2 = (ex && ex.v === 2 && Array.isArray(ex.groups)) ? ex : ypBudgetMigrateEx(ex, 0);
  const out = [];
  v2.groups.forEach(g=>{
    (g.items || []).forEach(it=>{
      const wk = ypBudgetItemWeekly(it);
      out.push({
        id: it.id,
        billKey: it.billKey || it.id,
        name: it.name,
        billName: it.billName || it.name,
        amount: +it.amount || 0,
        period: bPeriod(it.period),
        weekly: wk,
        groupId: g.id,
        groupName: g.name,
        isSavings: ypBudgetIsSavingsGroup(g)
      });
    });
  });
  return out;
}

/* Money formatting matching index.html fmt() */
function bFmt(n){
  const v = Math.round(Math.abs(+n || 0));
  return ((+n || 0) < 0 ? '-$' : '$') + v.toLocaleString();
}
function bFmtIn(n){
  const a = +n || 0;
  if(!(a > 0)) return '';
  const r = Math.round(a * 100) / 100;
  return Number.isInteger(r) ? String(r) : String(r);
}
function bParse(t){
  t = String(t == null ? '' : t).replace(/[$,\s]/g,'');
  if(t === '') return { v: 0 };
  if(!/^\d*\.?\d{0,2}$/.test(t) || t === '.') return { e: 'Numbers only, like 450 or 89.50.' };
  const v = +t;
  if(!isFinite(v) || v < 0) return { e: "Amounts can't be less than $0." };
  return { v };
}

/* ---------- Modal CSS (matches option-b2 + edit-sheet2, brand colours only) ---------- */
function ypBudgetInjectCss(){
  if(bEl('yp-budget-css')) return;
  const st = document.createElement('style');
  st.id = 'yp-budget-css';
  st.textContent = `
#sheet.yp-budget-sheet { display:flex; flex-direction:column; overflow:hidden; }
#sheet.yp-budget-sheet, .yp-budget-sheet { background:#eef1f6; }
#sheet.yp-budget-sheet > .yp-card-head { margin:0; flex:none; }
#sheet.yp-budget-sheet #sheetBody {
  flex:1 1 auto; min-height:0; padding:0; overflow:hidden;
  display:flex; flex-direction:column; background:#eef1f6; text-align:left;
}
#sheet.yp-budget-sheet .yp-b-back {
  grid-column:1; grid-row:1; justify-self:start; align-self:center;
  width:36px; height:36px; display:flex; align-items:center; justify-content:center;
  border:0; background:transparent; color:#fff; padding:0; cursor:pointer;
}
#sheet.yp-budget-sheet .yp-b-back svg { width:22px; height:22px; }
#sheet.yp-budget-sheet .yp-b-scroll {
  flex:1 1 auto; min-height:0; overflow-y:auto; -webkit-overflow-scrolling:touch;
  scrollbar-width:none; -ms-overflow-style:none;
}
#sheet.yp-budget-sheet .yp-b-scroll,
.yp-budget-sheet .yp-b-scroll {
  padding:12px 12px 8px;
  background:#eef1f6;
}
#sheet.yp-budget-sheet .yp-b-scroll::-webkit-scrollbar { display:none; }
.yp-b-hint { margin:0 4px 10px; font-size:13px; line-height:1.4; color:#1e40af; font-weight:400; }

.yp-b-sum {
  display:grid; grid-template-columns:118px 1fr; gap:2px 14px; align-items:center;
  background:#fff; border:0; border-radius:16px; padding:14px 14px 12px; margin:0 0 10px; box-shadow:none;
}
.yp-b-pie { width:118px; height:118px; display:block; overflow:visible; }
.yp-b-sum-copy { min-width:0; }
.yp-b-sum-cap {
  margin:0; font-size:13px; font-weight:500; letter-spacing:0; text-transform:none;
  color:#5a6780; line-height:1.3;
}
.yp-b-sum-tot {
  margin:6px 0 0; font-size:30px; font-weight:700; letter-spacing:-.6px; color:#0b2545;
  line-height:1.05; font-variant-numeric:tabular-nums;
}
.yp-b-sum-left { margin:6px 0 0; font-size:14px; font-weight:400; line-height:1.3; color:#1e40af; }
.yp-b-sum-left b { font-weight:600; font-variant-numeric:tabular-nums; color:#1e40af; }
.yp-b-sum-left.over, .yp-b-sum-left.over b { color:#b8410a; }
.yp-b-legend { grid-column:1 / -1; margin-top:4px; }
.yp-b-leg { display:flex; align-items:baseline; gap:6px; min-height:24px; font-size:15px; font-weight:400; }
.yp-b-leg + .yp-b-leg { margin-top:2px; }
.yp-b-sw { width:8px; height:8px; border-radius:50%; flex:none; align-self:center; }
.yp-b-leg-name { color:#14213d; flex:none; font-weight:400; }
.yp-b-leg-pct { color:#5a6780; font-weight:400; font-variant-numeric:tabular-nums; flex:none; }
.yp-b-leg-lead {
  flex:1; border-bottom:1.5px dotted #c5cdd8; min-width:8px; transform:translateY(-4px);
}
.yp-b-leg-amt {
  font-weight:400; color:#14213d; font-variant-numeric:tabular-nums;
  min-width:36px; text-align:right; flex:none;
}

.yp-b-group {
  background:#fff; border:0; border-radius:16px;
  padding:2px 4px; margin:0 0 8px; box-shadow:none;
}
.yp-b-group.closed { padding-bottom:2px; }
/* Opened category: a lighter take on the Game Borrowing Power box's orange (.banswer #fff4ec / #f26b1d). Inset edge so the box doesn't shift. */
.yp-b-group.open { background:#fffaf6; box-shadow:inset 0 0 0 1px rgba(242,107,29,.35); }
.yp-b-group[data-gid="total-for-now"] { background:#fdebdc; }
.yp-b-group.closed .yp-b-items { display:none; }
.yp-b-group-h {
  width:100%; border:0; background:transparent; display:flex; align-items:center;
  gap:8px; min-height:44px; padding:8px 10px; cursor:pointer; text-align:left; font-family:inherit;
}
.yp-b-gico { display:none; }
.yp-b-gtitle {
  margin:0; flex:1; min-width:0; font-size:16px; font-weight:600; color:#14213d;
  letter-spacing:0; line-height:1.25;
}
.yp-b-gtot {
  font-size:15px; font-weight:600; color:#14213d;
  font-variant-numeric:tabular-nums; white-space:nowrap;
}
.yp-b-chev { width:16px; height:16px; color:#5a6780; flex:none; transition:transform .18s ease; }
.yp-b-group.open .yp-b-chev { transform:rotate(180deg); }
.yp-b-item {
  display:flex; align-items:flex-start; gap:10px; min-height:40px;
  padding:6px 10px; border-top:1px solid #eef1f6;
}
.yp-b-iico {
  width:26px; height:26px; border-radius:50%; display:grid; place-items:center; flex:none; color:#fff;
  margin-top:2px;
}
.yp-b-iico svg { width:13px; height:13px; }
.yp-b-iico.c-blue { background:#1557c0; }
.yp-b-iico.c-navy { background:#0a3a8c; }
.yp-b-iico.c-ink { background:#0b2545; }
.yp-b-iico.c-mid { background:#3d6db5; }
.yp-b-iico.c-orange { background:#b8410a; }
.yp-b-iico.zero { background:#9aa5b8; }
.yp-b-copy { flex:1; min-width:0; }
.yp-b-copy strong { display:block; font-size:15px; font-weight:400; color:#14213d; line-height:1.3; }
.yp-b-copy small { display:block; margin-top:1px; font-size:12px; font-weight:400; color:#3d4a63; }
.yp-b-pill {
  flex:none; background:#eef1f6; border-radius:999px; padding:3px 8px; min-width:44px;
  text-align:right; font-size:14px; font-weight:400; font-variant-numeric:tabular-nums;
  color:#14213d; letter-spacing:0;
}
.yp-b-pill.zero { color:#5a6780; }
.yp-b-amt { flex:none; display:flex; flex-direction:column; align-items:flex-end; gap:1px; }
.yp-b-amt small { font-size:12px; font-weight:400; color:#5a6780; line-height:1.3; }
.yp-b-pen {
  flex:none; width:36px; height:36px; border:0; background:none; color:#5a6780;
  display:grid; place-items:center; padding:0; margin-right:-4px; cursor:pointer;
}
.yp-b-pen svg { width:16px; height:16px; }
.yp-b-add-in {
  display:flex; align-items:center; gap:8px; width:100%; min-height:40px; border:0; background:none;
  padding:6px 10px; border-top:1px solid #eef1f6;
  color:#5a6780; font:400 14px Inter,system-ui,sans-serif; cursor:pointer; text-align:left;
}
.yp-b-add-in .yp-b-plus,
.yp-b-add-cat .yp-b-plus {
  width:22px; height:22px; border-radius:50%; display:grid; place-items:center;
  background:#e8eaee; color:#5a6780; flex:none;
}
.yp-b-add-in .yp-b-plus svg,
.yp-b-add-cat .yp-b-plus svg { width:11px; height:11px; }
.yp-b-add-cat {
  display:flex; align-items:center; gap:8px; width:100%; min-height:40px; border:0; background:none;
  padding:8px 10px; margin:2px 0 6px; color:#5a6780;
  font:400 14px Inter,system-ui,sans-serif; cursor:pointer; text-align:left;
}
.yp-b-foot {
  flex:none; padding:10px 14px calc(14px + var(--sab, 0px)); background:#fff;
  border-top:1px solid #e4e8ef;
}
#sheet.yp-budget-sheet #exp_tot,
.yp-budget-sheet .yp-b-tot {
  display:flex; align-items:baseline; justify-content:space-between; gap:10px;
  margin:0 0 10px; padding:0 2px;
}
#sheet.yp-budget-sheet #exp_tot span,
.yp-budget-sheet .yp-b-tot span { font-size:16px; font-weight:600; color:#14213d; letter-spacing:0; }
#sheet.yp-budget-sheet #exp_tot b,
#sheet.yp-budget-sheet #exp_tot strong,
.yp-budget-sheet .yp-b-tot b,
.yp-budget-sheet .yp-b-tot strong {
  font-size:16px; font-weight:600; color:#14213d; letter-spacing:0;
  font-variant-numeric:tabular-nums; white-space:nowrap;
}
.yp-b-cta {
  display:flex; align-items:center; justify-content:center; width:100%; min-height:48px;
  border-radius:999px; border:0; font:600 16px Inter,system-ui,sans-serif;
  background:#b8410a; color:#fff; box-shadow:0 6px 14px rgba(184,65,10,.22); cursor:pointer;
}
.yp-b-edit-lead { margin:0 0 16px; font-size:15px; font-weight:400; line-height:1.45; color:#14213d; }
.yp-b-field { margin:0 0 14px; }
.yp-b-field label {
  display:block; font-size:16px; font-weight:600; color:#14213d; letter-spacing:0; margin:0 0 6px 2px;
}
:is(#sheet.yp-budget-sheet, .yp-b-feed-form) input.yp-b-input {
  display:block; width:100%; height:48px!important; min-height:48px!important;
  padding:0 14px!important; margin:0!important;
  background:#f4f7fb!important; border:1px solid #dfe5ef!important; border-radius:16px!important;
  font:400 15px Inter,system-ui,sans-serif!important; color:#14213d!important; box-sizing:border-box;
}
:is(#sheet.yp-budget-sheet, .yp-b-feed-form) .yp-b-money {
  display:flex; align-items:center; background:#f4f7fb; border:1px solid #dfe5ef;
  border-radius:16px; min-height:48px; padding:0 14px;
}
:is(#sheet.yp-budget-sheet, .yp-b-feed-form) .yp-b-money .cur { color:#5a6780; font:400 15px Inter,system-ui,sans-serif; margin-right:6px; flex:none; }
:is(#sheet.yp-budget-sheet, .yp-b-feed-form) .yp-b-money input {
  flex:1; min-width:0; height:46px!important; min-height:46px!important; padding:0!important; margin:0!important;
  border:0!important; background:transparent!important; border-radius:0!important;
  font:400 15px Inter,system-ui,sans-serif!important; color:#14213d!important;
  font-variant-numeric:tabular-nums; letter-spacing:0;
}
:is(#sheet.yp-budget-sheet, .yp-b-feed-form) input:focus { outline:none; }
:is(#sheet.yp-budget-sheet, .yp-b-feed-form) .yp-b-money:focus-within,
:is(#sheet.yp-budget-sheet, .yp-b-feed-form) input.yp-b-input:focus { border-color:#0a3a8c!important; }
.yp-b-feed-form { margin:14px 0 4px; padding:14px; background:#fff; border-radius:16px; box-shadow:0 6px 20px rgba(11,37,69,.12); }
/* While a feed form is open, everything else in the Your Budget card fades back */
.yp-b-card-focus > :not(.yp-b-focus), .yp-b-focus .yp-b-fade { opacity:.35; transition:opacity .2s; }
.yp-b-feed-form .yp-b-cta { width:100%; }
.yp-b-feed-form .yp-b-feed-cancel { display:block; width:max-content; margin:12px auto 0; font-size:14px; }
.yp-b-seg {
  display:grid; grid-template-columns:1fr 1fr; background:#f4f7fb; border:1px solid #dfe5ef;
  border-radius:999px; padding:3px; margin:0 0 12px;
}
.yp-b-seg button {
  text-align:center; min-height:38px; border:0; background:transparent; border-radius:999px;
  font:600 14px Inter,system-ui,sans-serif; color:#5a6780; cursor:pointer;
}
.yp-b-seg button.on { background:#0a3a8c; color:#fff; }
.yp-b-conv { margin:0 2px 8px; font-size:13px; line-height:1.4; color:#3d4a63; font-weight:400; }
.yp-b-err { margin:4px 2px 0; font-size:13px; line-height:1.35; color:#b8410a; font-weight:400; min-height:18px; }
.yp-b-btn-delete {
  display:flex; align-items:center; justify-content:center; width:100%; min-height:48px;
  margin-top:10px; border:1px solid #dfe5ef; border-radius:999px; background:#fff;
  color:#14213d; font:400 16px Inter,system-ui,sans-serif; cursor:pointer;
}

/* dates146a Budget and Bills: rows open a bottom edit sheet */
#sheet.yp-budget-sheet #sheetBody { position:relative; }
button.yp-b-row {
  width:100%; border:0; border-top:1px solid #eef1f6; background:transparent; border-radius:0;
  font-family:inherit; text-align:left; cursor:pointer; color:inherit; min-height:48px; padding:8px 10px;
}
.yp-b-items > button.yp-b-row:first-child { border-top-color:#eef1f6; }
.yp-b-copy small.yp-b-due { display:flex; align-items:center; gap:4px; color:#5a6780; }
.yp-b-due svg { width:12px; height:12px; flex:none; }
#sheetBody.yp-b-editing .yp-b-foot { display:none; }
.yp-b-scrim {
  position:absolute; inset:0; z-index:5; background:rgba(238,241,246,.72);
  opacity:0; transition:opacity .2s ease;
}
.yp-b-scrim.on { opacity:1; }
.yp-b-group.yp-b-sel-grp { position:relative; z-index:6; background:transparent; }
.yp-b-group.yp-b-sel-grp > .yp-b-group-h, .yp-b-group.yp-b-sel-grp .yp-b-add-in { opacity:.35; }
.yp-b-group.yp-b-sel-grp .yp-b-row:not(.yp-b-sel) { opacity:.3; }
button.yp-b-row.yp-b-sel {
  position:relative; z-index:6; background:#fff; border:1.5px solid #0a3a8c; border-radius:14px;
  opacity:1;
}
.yp-b-edit {
  position:absolute; left:0; right:0; bottom:0; z-index:7; max-height:calc(100% - 76px); overflow-y:auto;
  background:#fff; border-radius:22px 22px 0 0; box-shadow:0 -8px 24px rgba(11,37,69,.14);
  padding:8px 16px calc(14px + var(--sab, 0px)); transform:translateY(100%); transition:transform .2s ease;
  -webkit-overflow-scrolling:touch;
}
.yp-b-edit { overscroll-behavior:contain; }
.yp-b-edit.on { transform:translateY(0); }
.yp-b-handle { display:block; width:40px; height:4px; border-radius:2px; background:#d5dbe6; margin:0 auto 10px; }
.yp-b-edit-title { margin:0 0 14px; text-align:center; font-size:18px; font-weight:600; color:#0b2545; line-height:1.25; }
.yp-b-pair { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
.yp-b-pair .yp-b-field { min-width:0; }
:is(#sheet.yp-budget-sheet, .yp-b-feed-form) :is(.yp-b-date-btn, .yp-bill-freq-select) {
  -webkit-appearance:none; appearance:none;
  display:flex!important; align-items:center!important; justify-content:flex-start!important;
  width:100%; box-sizing:border-box;
  height:48px!important; min-height:48px!important; max-height:48px;
  margin:0!important; padding:0 14px!important;
  background:#f4f7fb!important; border:1px solid #dfe5ef!important; border-radius:16px!important;
  font:400 15px/1.2 Inter,system-ui,sans-serif!important; font-weight:400!important;
  color:#14213d; text-align:left; cursor:pointer; gap:0;
}
:is(#sheet.yp-budget-sheet, .yp-b-feed-form) :is(.yp-b-date-btn, .yp-bill-freq-select):focus,
:is(#sheet.yp-budget-sheet, .yp-b-feed-form) :is(.yp-b-date-btn, .yp-bill-freq-select):focus-visible { outline:none; border-color:#0a3a8c!important; }
:is(#sheet.yp-budget-sheet, .yp-b-feed-form) .yp-b-date-txt { display:block; line-height:1.2; }
:is(#sheet.yp-budget-sheet, .yp-b-feed-form) .yp-bill-date-empty .yp-b-date-txt { color:#5a6780; }
:is(#sheet.yp-budget-sheet, .yp-b-feed-form) .yp-b-date input[type=hidden] { display:none; }
.yp-cal-scrim {
  position:absolute; inset:0; z-index:40;
  display:flex; align-items:center; justify-content:center;
  padding:16px; box-sizing:border-box;
  background:rgba(11,37,69,.32);
}
.yp-cal {
  width:100%; max-width:320px; box-sizing:border-box;
  background:#fff; border-radius:20px;
  box-shadow:0 16px 40px rgba(11,37,69,.22);
  padding:12px 12px 8px;
}
.yp-cal-head {
  display:flex; align-items:center; justify-content:space-between; gap:8px;
  margin:0 0 8px;
}
.yp-cal-title {
  margin:0; flex:1; text-align:center;
  font:600 16px/1.25 Inter,system-ui,sans-serif; color:#0b2545;
}
.yp-cal button {
  -webkit-appearance:none; appearance:none;
  margin:0; box-shadow:none; font-family:Inter,system-ui,sans-serif;
  display:flex; align-items:center; justify-content:center; gap:0;
  cursor:pointer;
}
.yp-cal-nav {
  width:40px; height:40px; min-width:40px; min-height:40px!important; flex:none;
  padding:0!important; border:0; background:transparent; border-radius:12px!important;
  color:#0a3a8c; font-weight:400!important;
}
.yp-cal-nav svg { width:20px; height:20px; display:block; }
.yp-cal-nav:focus, .yp-cal-nav:focus-visible { outline:none; background:#eef3fb; }
.yp-cal-dows {
  display:grid; grid-template-columns:repeat(7,1fr); gap:0 2px; margin:0 0 4px;
}
.yp-cal-dow {
  text-align:center; font:500 11px Inter,system-ui,sans-serif; color:#5a6780;
  padding:4px 0; letter-spacing:0;
}
.yp-cal-grid {
  display:grid; grid-template-columns:repeat(7,1fr); gap:2px;
}
.yp-cal-day {
  width:100%; aspect-ratio:1; height:auto!important; min-height:0!important;
  padding:0!important; border:2px solid transparent; background:transparent;
  border-radius:50%!important; font:400 15px/1 Inter,system-ui,sans-serif!important;
  font-weight:400!important; color:#14213d;
}
.yp-cal-day.is-out { color:#8a96a8; }
.yp-cal-day.is-past, .yp-cal-day:disabled { color:#c3cad6; cursor:default; }
.yp-cal-nav:disabled { opacity:.3; cursor:default; }
.yp-cal-day.is-today { border-color:#f47b20; }
.yp-cal-day.is-sel { background:#0a3a8c!important; border-color:#0a3a8c; color:#fff; font-weight:600!important; }
.yp-cal-day.is-today.is-sel { border-color:#f47b20; }
.yp-cal-day:focus, .yp-cal-day:focus-visible { outline:none; }
.yp-cal-day:not(.is-sel):active { background:#eef3fb; }
.yp-cal-clear {
  display:block; width:100%; min-height:44px!important; height:44px!important;
  margin:6px 0 0!important; padding:0!important; border:0;
  background:transparent; border-radius:12px!important;
  color:#5a6780; font:400 15px Inter,system-ui,sans-serif!important; font-weight:400!important;
  cursor:pointer;
}
:is(#sheet.yp-budget-sheet, .yp-b-feed-form) .yp-b-rep-field { position:relative; }
:is(#sheet.yp-budget-sheet, .yp-b-feed-form) .yp-bill-freq-select {
  padding-right:40px!important;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%238a96a8' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")!important;
  background-repeat:no-repeat!important; background-position:right 12px center!important; background-size:18px!important;
}
.yp-b-edit.yp-b-rep-open { overflow:visible; }
.yp-b-feed-form.yp-b-add-item { margin:10px 12px 12px; }
.yp-b-rep-menu {
  position:absolute; left:0; right:0; top:100%; z-index:8; margin-top:4px;
  background:#fff; border:1px solid #dfe5ef; border-radius:12px;
  box-shadow:0 8px 24px rgba(11,37,69,.14); padding:4px 0; max-height:min(288px,50vh); overflow-y:auto; -webkit-overflow-scrolling:touch;
}
.yp-b-rep-opt {
  display:block; width:100%; min-height:36px; height:36px; padding:0 12px; border:0;
  background:transparent; text-align:left; cursor:pointer;
  font:400 14px Inter,system-ui,sans-serif; color:#14213d;
}
.yp-b-rep-opt[aria-selected=true] { color:#0a3a8c; }
.yp-b-chips { display:flex; flex-wrap:wrap; gap:6px; }
.yp-b-chip {
  min-height:32px; height:32px; padding:0 10px; border-radius:999px; border:1px solid #dfe5ef; background:#fff;
  font:500 13px Inter,system-ui,sans-serif; color:#14213d; cursor:pointer;
}
.yp-b-chip[aria-pressed=true] { background:#0a3a8c; border-color:#0a3a8c; color:#fff; font-weight:600; }
.yp-b-leads { margin:-2px 0 4px; }
.yp-b-leads[hidden] { display:none; }
/* Reminder buttons only: a little smaller so the three stay on one line */
.yp-b-leads .yp-b-chip { padding:0 8px; font-size:12px; }
.yp-b-remind { display:flex; align-items:center; justify-content:space-between; gap:12px; min-height:44px; margin:0 0 8px; }
.yp-b-remind-lab { font-size:16px; font-weight:600; color:#14213d; }
:is(#sheet.yp-budget-sheet, .yp-b-feed-form) .yp-b-remind .switch { position:relative; width:50px; height:30px; border-radius:15px; background:#d5dbe6; border:0; cursor:pointer; flex:none; }
:is(#sheet.yp-budget-sheet, .yp-b-feed-form) .yp-b-remind .switch::after { content:""; position:absolute; top:3px; left:3px; width:24px; height:24px; border-radius:50%; background:#fff; box-shadow:0 1px 3px #0004; transition:left .2s; }
:is(#sheet.yp-budget-sheet, .yp-b-feed-form) .yp-b-remind .switch.on { background:#0a3a8c; }
:is(#sheet.yp-budget-sheet, .yp-b-feed-form) .yp-b-remind .switch.on::after { left:23px; }
.yp-b-del-link {
  display:block; width:100%; min-height:44px; margin:6px 0 0; border:0; background:none;
  color:#5a6780; font:400 15px Inter,system-ui,sans-serif; cursor:pointer;
}
/* Delete Item confirm sits above the edit sheet */
.yp-b-scrim.yp-b-confirm-scrim { z-index:8; }
.yp-b-edit.yp-b-confirm { z-index:9; }
`;
  (bDoc().head || bDoc().documentElement).appendChild(st);
}

/* ---------- Modal State & Controllers ---------- */
let bDraft = null;
let bFrom = null;
let bFeedAddCat = false;
let bFeedAddItem = null; /* group id whose Add Item form is open in the feed */
let bFeedShowAll = false; /* Money feed Your Budget: Open All shows empty categories too */
let bOpenSet = new Set(); /* All sections start closed by default so all 28 categories stay scannable */
let bDeletedBills = [];
let bScrollTop = 0;


/* Brand colours for live legend dots (not tied to the decorative pie). */
const SUM_COLORS = ['#0b2545','#1e4fd8','#b8410a','#3b6fe0','#f08a24'];

function takeHomeWeekly(){
  if(bTakeHomeOverride != null && isFinite(+bTakeHomeOverride)){
    return Math.max(0, Math.round(+bTakeHomeOverride));
  }
  try{
    if(typeof ypRealLifeFigures === 'function'){
      const F = ypRealLifeFigures();
      return Math.max(0, Math.round(+F.incomeWk || 0));
    }
  }catch(e){}
  return 0;
}

/* Category weekly totals already use toWeekNum (yearly ÷ 52), the shared calculation. */
function summarySlices(ex, takeHome){
  const rows = [];
  (ex.groups || []).forEach(g=>{
    const weekly = ypBudgetGroupWeekly(g);
    if(!(weekly > 0)) return;
    rows.push({ id:g.id, name:g.name, weekly });
  });
  rows.sort((a,b)=> (b.weekly - a.weekly) || String(a.name).localeCompare(String(b.name)));
  rows.forEach((row, i)=>{
    row.color = SUM_COLORS[i % SUM_COLORS.length];
    row.pct = takeHome > 0 ? Math.round(row.weekly / takeHome * 100) : 0;
  });
  return rows;
}

/* Static decorative pie + coin stacks. Not linked to budget data. */
function pieSvg(){
  return `<svg class="yp-b-pie" viewBox="0 0 120 120" width="118" height="118" aria-hidden="true" data-decorative="true">
<ellipse cx="64" cy="113" rx="34" ry="4.2" fill="#000000" fill-opacity=".12"/>
<path fill="#0b2545" d="M88.98,44.57 A41.0,41.0 0 0 1 63.36,84.01 L63.36,94.01 A41.0,41.0 0 0 0 88.98,54.57 Z"/>
<path fill="#b8410a" d="M63.36,84.01 A41.0,41.0 0 0 1 17.53,73.43 L17.53,83.43 A41.0,41.0 0 0 0 63.36,94.01 Z"/>
<path fill="#1e4fd8" d="M17.53,73.43 A41.0,41.0 0 0 1 7.02,44.57 L7.02,54.57 A41.0,41.0 0 0 0 17.53,83.43 Z"/>
<path fill="#0b2545" d="M48.00,46.00 L48.00,5.00 A41.0,41.0 0 0 1 88.60,40.29 Z"/>
<path fill="#1e4fd8" d="M48.00,46.00 L88.60,40.29 A41.0,41.0 0 0 1 63.36,84.01 Z"/>
<path fill="#f08a24" d="M48.00,46.00 L63.36,84.01 A41.0,41.0 0 0 1 17.53,73.43 Z"/>
<path fill="#3b6fe0" d="M48.00,46.00 L17.53,73.43 A41.0,41.0 0 0 1 11.80,26.75 Z"/>
<path fill="#b8410a" d="M48.00,46.00 L11.80,26.75 A41.0,41.0 0 0 1 48.00,5.00 Z"/>
<circle cx="48.0" cy="46.0" r="41.0" fill="none" stroke="#0b2545" stroke-width="1.15"/>
<path fill="#000000" fill-opacity=".13" d="M48.00,46.00 L56.52,5.90 A41.0,41.0 0 0 1 39.48,86.10 Z"/>
<ellipse cx="78.0" cy="84.0" rx="13.6" ry="5.15" fill="#b8410a"/>
<path fill="#b8410a" d="M64.4,80.0 A13.6,5.15 0 0 0 91.6,80.0 L91.6,84.0 A13.6,5.15 0 0 1 64.4,84.0 Z"/>
<ellipse cx="78.0" cy="80.0" rx="13.6" ry="5.15" fill="#f08a24"/>
<ellipse cx="78.0" cy="80.0" rx="13.05" ry="4.90" fill="none" stroke="#b8410a" stroke-width="1.7"/>
<ellipse cx="78.0" cy="80.0" rx="10.00" ry="3.75" fill="none" stroke="#b8410a" stroke-width="0.75" opacity=".5"/>
<ellipse cx="73.4" cy="78.7" rx="3.4" ry="1.2" fill="#ffffff" fill-opacity=".6"/>
<ellipse cx="78.0" cy="79.0" rx="13.6" ry="5.15" fill="#b8410a"/>
<path fill="#b8410a" d="M64.4,75.0 A13.6,5.15 0 0 0 91.6,75.0 L91.6,79.0 A13.6,5.15 0 0 1 64.4,79.0 Z"/>
<ellipse cx="78.0" cy="75.0" rx="13.6" ry="5.15" fill="#f08a24"/>
<ellipse cx="78.0" cy="75.0" rx="13.05" ry="4.90" fill="none" stroke="#b8410a" stroke-width="1.7"/>
<ellipse cx="78.0" cy="75.0" rx="10.00" ry="3.75" fill="none" stroke="#b8410a" stroke-width="0.75" opacity=".5"/>
<ellipse cx="73.4" cy="73.7" rx="3.4" ry="1.2" fill="#ffffff" fill-opacity=".6"/>
<ellipse cx="78.0" cy="74.0" rx="13.6" ry="5.15" fill="#b8410a"/>
<path fill="#b8410a" d="M64.4,70.0 A13.6,5.15 0 0 0 91.6,70.0 L91.6,74.0 A13.6,5.15 0 0 1 64.4,74.0 Z"/>
<ellipse cx="78.0" cy="70.0" rx="13.6" ry="5.15" fill="#f08a24"/>
<ellipse cx="78.0" cy="70.0" rx="13.05" ry="4.90" fill="none" stroke="#b8410a" stroke-width="1.7"/>
<ellipse cx="78.0" cy="70.0" rx="10.00" ry="3.75" fill="none" stroke="#b8410a" stroke-width="0.75" opacity=".5"/>
<ellipse cx="73.4" cy="68.7" rx="3.4" ry="1.2" fill="#ffffff" fill-opacity=".6"/>
<ellipse cx="99.0" cy="87.9" rx="14.2" ry="5.35" fill="#b8410a"/>
<path fill="#b8410a" d="M84.8,83.7 A14.2,5.35 0 0 0 113.2,83.7 L113.2,87.9 A14.2,5.35 0 0 1 84.8,87.9 Z"/>
<ellipse cx="99.0" cy="83.7" rx="14.2" ry="5.35" fill="#f08a24"/>
<ellipse cx="99.0" cy="83.7" rx="13.65" ry="5.10" fill="none" stroke="#b8410a" stroke-width="1.7"/>
<ellipse cx="99.0" cy="83.7" rx="10.60" ry="3.95" fill="none" stroke="#b8410a" stroke-width="0.75" opacity=".5"/>
<ellipse cx="94.4" cy="82.3" rx="3.4" ry="1.2" fill="#ffffff" fill-opacity=".6"/>
<ellipse cx="99.0" cy="82.7" rx="14.2" ry="5.35" fill="#b8410a"/>
<path fill="#b8410a" d="M84.8,78.5 A14.2,5.35 0 0 0 113.2,78.5 L113.2,82.7 A14.2,5.35 0 0 1 84.8,82.7 Z"/>
<ellipse cx="99.0" cy="78.5" rx="14.2" ry="5.35" fill="#f08a24"/>
<ellipse cx="99.0" cy="78.5" rx="13.65" ry="5.10" fill="none" stroke="#b8410a" stroke-width="1.7"/>
<ellipse cx="99.0" cy="78.5" rx="10.60" ry="3.95" fill="none" stroke="#b8410a" stroke-width="0.75" opacity=".5"/>
<ellipse cx="94.4" cy="77.2" rx="3.4" ry="1.2" fill="#ffffff" fill-opacity=".6"/>
<ellipse cx="87.5" cy="97.5" rx="14.6" ry="5.45" fill="#b8410a"/>
<path fill="#b8410a" d="M72.9,93.2 A14.6,5.45 0 0 0 102.1,93.2 L102.1,97.5 A14.6,5.45 0 0 1 72.9,97.5 Z"/>
<ellipse cx="87.5" cy="93.2" rx="14.6" ry="5.45" fill="#f08a24"/>
<ellipse cx="87.5" cy="93.2" rx="14.05" ry="5.20" fill="none" stroke="#b8410a" stroke-width="1.7"/>
<ellipse cx="87.5" cy="93.2" rx="11.00" ry="4.05" fill="none" stroke="#b8410a" stroke-width="0.75" opacity=".5"/>
<ellipse cx="82.9" cy="91.9" rx="3.4" ry="1.2" fill="#ffffff" fill-opacity=".6"/>
<ellipse cx="87.5" cy="92.3" rx="14.6" ry="5.45" fill="#b8410a"/>
<path fill="#b8410a" d="M72.9,88.0 A14.6,5.45 0 0 0 102.1,88.0 L102.1,92.3 A14.6,5.45 0 0 1 72.9,92.3 Z"/>
<ellipse cx="87.5" cy="88.0" rx="14.6" ry="5.45" fill="#f08a24"/>
<ellipse cx="87.5" cy="88.0" rx="14.05" ry="5.20" fill="none" stroke="#b8410a" stroke-width="1.7"/>
<ellipse cx="87.5" cy="88.0" rx="11.00" ry="4.05" fill="none" stroke="#b8410a" stroke-width="0.75" opacity=".5"/>
<ellipse cx="82.9" cy="86.7" rx="3.4" ry="1.2" fill="#ffffff" fill-opacity=".6"/>
</svg>`;
}

function ypBudgetSummaryHtml(ex, opts){
  opts = opts || {};
  if(!ex){
    try{ ex = ypBudgetEnsureEx(typeof G !== 'undefined' ? G : null); }catch(e){ ex = null; }
    if(!ex) ex = { groups:[] };
  }
  const takeHome = takeHomeWeekly();
  const ownWk = bOwnBills().reduce((t, b)=>t + toWeekNum(b.amount, bPeriod(b.freq)), 0);
  const budgetWk = Math.round(ypBudgetWeeklyTotal(ex) + ownWk);
  const left = takeHome - budgetWk;
  const slices = summarySlices(ex, takeHome);
  const idAttr = name => opts.ids === false ? '' : ' id="' + esc((opts.idPrefix || '') + name) + '"';
  const leftHtml = left < 0
    ? `<p class="yp-b-sum-left over"${idAttr('yp-b-sum-left')}><b>${bFmt(Math.abs(left))}</b> over budget</p>`
    : `<p class="yp-b-sum-left"${idAttr('yp-b-sum-left')}><b>${bFmt(left)}</b> left to budget</p>`;
  const legend = slices.map(s=>`<div class="yp-b-leg" data-gid="${esc(s.id)}" data-pct="${s.pct}">
      <i class="yp-b-sw" style="background:${s.color}"></i>
      <span class="yp-b-leg-name">${esc(s.name)}</span>
      <span class="yp-b-leg-pct">${s.pct}%</span>
      <span class="yp-b-leg-lead"></span>
      <span class="yp-b-leg-amt">${bFmt(s.weekly)}</span>
    </div>`).join('');
  return `<div class="yp-b-sum"${idAttr('yp-b-sum')}>
    ${budgetWk>0?pieSvg():''}
    <div class="yp-b-sum-copy">
      <p class="yp-b-sum-cap">Your Total Budget</p>
      <p class="yp-b-sum-tot"${idAttr('yp-b-sum-tot')}>${bFmt(budgetWk)}</p>
      ${leftHtml}
    </div>
    <div class="yp-b-legend"${idAttr('yp-b-legend')}>${legend}</div>
  </div>`;
}
function summaryCardHtml(ex){ return ypBudgetSummaryHtml(ex); }
function ypBudgetSummaryCard(ex, opts){
  if(typeof ypBudgetInjectCss === 'function') ypBudgetInjectCss();
  const box = document.createElement('div');
  box.innerHTML = ypBudgetSummaryHtml(ex, opts);
  return box.firstElementChild;
}

function setBudgetHead(title, onBack){
  const sheet = bEl('sheet');
  if(!sheet) return;
  const head = sheet.querySelector(':scope > .yp-card-head');
  if(!head) return;
  const h2 = head.querySelector('h2');
  if(h2) h2.textContent = title;
  const oldBack = head.querySelector('.yp-b-back');
  if(oldBack) oldBack.remove();
  if(onBack){
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'yp-b-back';
    btn.className = 'yp-b-back';
    btn.setAttribute('aria-label', 'Back');
    btn.innerHTML = BACK_SVG;
    btn.addEventListener('click', onBack);
    head.insertBefore(btn, head.firstChild);
  }
}

function esc(s){
  return String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function expOpen(from){
  ypBudgetInjectCss();
  bFrom = from || null;
  bOpenSet = new Set(); /* All 28 sections start closed on open */
  bDeletedBills = [];
  bScrollTop = 0;
  const cur = ypBudgetEnsureEx(typeof G!=='undefined'?G:null);
  bDraft = cur ? JSON.parse(JSON.stringify(cur)) : cloneDefaults();
  window.expDraft = bDraft;
  window.expFrom = bFrom;
  bMarkSaved();
  bInstallCloseGuard();
}

function ypBudgetGroupsHtml(opts){
  opts = opts || {};
  const totalWk = ypBudgetWeeklyTotal(bDraft);
  const groupsHtml = ypBudgetGroupsInOrder(bDraft.groups).map(g=>{
    const isOpen = bOpenSet.has(g.id);
    const gWk = ypBudgetGroupWeekly(g);
    if(opts.hideZero && !(gWk > 0)) return '';
    const itemsHtml = (g.items || []).map(it=>{
      const wk = ypBudgetItemWeekly(it);
      const isZero = !(wk > 0);
      const bill = bBillFor(it);
      return `<button class="yp-b-item yp-b-row" type="button" data-gid="${esc(g.id)}" data-iid="${esc(it.id)}" data-open-gid="${esc(g.id)}" data-open-iid="${esc(it.id)}" aria-label="Edit ${esc(it.name)}">
        <span class="yp-b-iico ${esc(g.color)}${isZero?' zero':''}">${svgTag(it.icon || g.icon)}</span>
        <span class="yp-b-copy"><strong>${esc(it.name)}</strong>${bRowSub(bill)}</span>
        ${bRowAmtHtml(bill, wk)}
      </button>`;
    }).join('');
    return `<div class="yp-b-group ${isOpen?'open':'closed'}" data-gid="${esc(g.id)}">
      <button class="yp-b-group-h" type="button" data-toggle-gid="${esc(g.id)}" aria-expanded="${isOpen?'true':'false'}">
        <h3 class="yp-b-gtitle">${esc(g.name)}</h3>
        <span class="yp-b-gtot">${bFmt(gWk)}</span>
        ${CHEV_SVG}
      </button>
      <div class="yp-b-items">
        ${itemsHtml}
        <button class="yp-b-add-in" type="button" data-add-item-gid="${esc(g.id)}"><span class="yp-b-plus">${PLUS_SVG}</span>Add Item</button>
      </div>
    </div>`;
  }).join('');

  const own = bOwnBills();
  const ownWk = own.reduce((t, b)=>t + toWeekNum(b.amount, bPeriod(b.freq)), 0);
  const ownOpen = bOpenSet.has('__own');
  const ownHtml = own.length && !(opts.hideZero && !(ownWk > 0)) ? `<div class="yp-b-group ${ownOpen?'open':'closed'}" data-gid="__own">
      <button class="yp-b-group-h" type="button" data-toggle-gid="__own" aria-expanded="${ownOpen?'true':'false'}">
        <h3 class="yp-b-gtitle">Your Own Bills</h3>
        <span class="yp-b-gtot">${bFmt(ownWk)}</span>
        ${CHEV_SVG}
      </button>
      <div class="yp-b-items">${own.map(b=>{
        const wk = toWeekNum(b.amount, bPeriod(b.freq));
        const isZero = !(wk > 0);
        return `<button class="yp-b-item yp-b-row" type="button" data-gid="__own" data-iid="${esc(b.id)}" data-open-gid="__own" data-open-iid="${esc(b.id)}" aria-label="Edit ${esc(b.name||'Bill')}">
          <span class="yp-b-iico c-orange${isZero?' zero':''}">${svgTag('doc')}</span>
          <span class="yp-b-copy"><strong>${esc(b.name||'Bill')}</strong>${bRowSub(b)}</span>
          ${bRowAmtHtml(b, wk)}
        </button>`;}).join('')}</div>
    </div>` : '';
  return { groupsHtml, ownHtml, totalWk, ownWk, totalText: bFmt(totalWk + ownWk) + ' a week' };
}
function ypBudgetBindGroups(root, opts){
  opts = opts || {};
  const sc = opts.scroll || root.querySelector('.yp-b-scroll');
  root.querySelectorAll('[data-toggle-gid]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const gid = btn.getAttribute('data-toggle-gid');
      if(bOpenSet.has(gid)) bOpenSet.delete(gid);
      else bOpenSet.add(gid);
      const card = btn.closest('.yp-b-group');
      if(card){
        const open = bOpenSet.has(gid);
        card.classList.toggle('open', open);
        card.classList.toggle('closed', !open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      }
    });
  });
  const openSheetEdit = (gid, iid)=>{
    if(typeof UI !== 'undefined' && UI && typeof UI.expenses === 'function'){
      UI.expenses();
      if(gid) bOpenSet.add(gid);
      renderBudgetList();
      openEditSheet(gid, iid || null);
    }
  };
  root.querySelectorAll('[data-open-iid]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      if(opts.sheet){
        if(btn.classList.contains('yp-b-sel')){ closeEditSheet(); return; }
        if(sc) bScrollTop = sc.scrollTop;
        openEditSheet(btn.getAttribute('data-open-gid'), btn.getAttribute('data-open-iid'));
      }else openSheetEdit(btn.getAttribute('data-open-gid'), btn.getAttribute('data-open-iid'));
    });
  });
  root.querySelectorAll('[data-add-item-gid]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      if(opts.sheet){
        if(sc) bScrollTop = sc.scrollTop;
        openEditSheet(btn.getAttribute('data-add-item-gid'), null);
      }else if(opts.addItemInline) opts.addItemInline(btn.getAttribute('data-add-item-gid'));
      else openSheetEdit(btn.getAttribute('data-add-item-gid'), null);
    });
  });
}
/* Fade everything around an open feed form (.yp-b-feed-form) so the player can see where they are working. Shared by the Your Budget and Income Streams cards; call it after every re-render of root. */
function ypFeedFocusForm(root){
  const openForm = root.querySelector('.yp-b-feed-form');
  root.classList.toggle('yp-b-focus', !!openForm);
  if(root.parentNode) root.parentNode.classList.toggle('yp-b-card-focus', !!openForm);
  if(openForm){
    let el = openForm;
    while(el && el !== root){
      [...el.parentNode.children].forEach(sib=>{ if(sib !== el) sib.classList.add('yp-b-fade'); });
      el = el.parentNode;
    }
  }
}
function ypBudgetMountList(root, opts){
  if(!root) return;
  opts = opts || {};
  ypBudgetInjectCss();
  const sheetOpen = (()=>{ const el = bEl('sheet'); return !!(el && el.classList.contains('yp-budget-sheet') && (el.classList.contains('open') || el.style.display && el.style.display !== 'none') && bDraft); })();
  if(!sheetOpen){
    const cur = ypBudgetEnsureEx(typeof G!=='undefined'?G:null);
    bDraft = cur ? JSON.parse(JSON.stringify(cur)) : cloneDefaults();
  }
  if(!bDraft) return;
  const parts = ypBudgetGroupsHtml(opts.openAll && bFeedShowAll ? Object.assign({}, opts, {hideZero:false}) : opts);
  root.classList.add('yp-budget-sheet');
  const openAll = opts.openAll ? `<a href="#" class="yp-link yp-feed-open yp-b-open-all">${bFeedShowAll ? 'Show Less Budget' : 'Show All Budget'}</a>` : '';
  if(opts.hideZero && !parts.groupsHtml && !parts.ownHtml){
    root.innerHTML = '<p class="yp-feed-note" id="yp-money-budget-none">No budget items yet.</p>';
  }else{
    const addCat = !(opts.openAll && bFeedShowAll) ? '' : bFeedAddCat
      ? `<div class="yp-b-feed-form yp-b-add-cat-form">${bAddCategoryFormHtml()}<button class="yp-b-cta" id="yp-b-cat-save" type="button">Save</button><a href="#" class="yp-link yp-b-feed-cancel">Cancel</a></div>`
      : `<button class="yp-b-add-cat" type="button" data-feed-add-cat><span class="yp-b-plus">${PLUS_SVG}</span>Add Category</button>`;
    root.innerHTML = `<div class="yp-b-scroll">${parts.groupsHtml}${parts.ownHtml}${addCat}</div>`;
  }
  const remount = ()=>{ const cur = root.isConnected ? root : bEl(root.id); if(cur) ypBudgetMountList(cur, opts); };
  ypBudgetBindGroups(root, {sheet:false, addItemInline: gid=>{ bFeedAddItem = gid; bFeedAddCat = false; bOpenSet.add(gid); ypBudgetMountList(root, opts); }});
  const addBtn = bFeedAddItem && root.querySelector(`[data-add-item-gid="${CSS.escape(bFeedAddItem)}"]`);
  if(addBtn){
    const box = document.createElement('div');
    box.className = 'yp-b-feed-form yp-b-add-item';
    addBtn.replaceWith(box);
    openEditSheet(bFeedAddItem, null, { el: box, done: ()=>{ bFeedAddItem = null; remount(); } });
  }else bFeedAddItem = null;
  const ac = root.querySelector('[data-feed-add-cat]');
  if(ac) ac.addEventListener('click', ()=>{ bFeedAddCat = true; bFeedAddItem = null; ypBudgetMountList(root, opts); });
  const form = root.querySelector('.yp-b-add-cat-form');
  if(form){
    bBindAddCategoryForm(form, ()=>{ bFeedAddCat = false; const cur = root.isConnected ? root : bEl(root.id); if(cur) ypBudgetMountList(cur, opts); });
    form.querySelector('.yp-b-feed-cancel').addEventListener('click', e=>{ e.preventDefault(); e.stopPropagation(); bFeedAddCat = false; ypBudgetMountList(root, opts); });
    try{ form.querySelector('#yp-b-cat-name').focus({preventScroll:true}); }catch(e){}
  }
  ypFeedFocusForm(root);
  /* Show All Budget sits under the grey box, where the card's bottom link goes. */
  const nx = root.nextElementSibling;
  if(nx && nx.classList.contains('yp-b-open-all')) nx.remove();
  if(openAll && root.parentNode) root.insertAdjacentHTML('afterend', openAll);
  const oa = openAll && root.parentNode ? root.nextElementSibling : null;
  if(oa) oa.addEventListener('click', e=>{
    e.preventDefault(); e.stopPropagation();
    bFeedShowAll = !bFeedShowAll;
    bFeedAddCat = false;
    bFeedAddItem = null;
    ypBudgetMountList(root, opts);
  });
  return parts;
}
function renderBudgetList(){
  if(bInFlow && (bStartSaved || bStartClosed) && !bStartEditing) return ypBudgetRenderSavedSummary();
  const sheet = bEl('sheet');
  const body = bEl('sheetBody');
  if(!sheet || !body || !bDraft) return;
  sheet.classList.add('yp-budget-sheet');
  setBudgetHead('Budget and Bills', null);
  const parts = ypBudgetGroupsHtml();

  body.innerHTML = `<div class="yp-b-scroll" id="yp-b-scroll">
      ${summaryCardHtml(bDraft)}
      <p class="yp-b-hint">An honest budget is a true reflection of your real habits, not wishful thinking!</p>
      ${parts.groupsHtml}
      ${parts.ownHtml}
      <button class="yp-b-add-cat" type="button" id="yp-b-add-cat"><span class="yp-b-plus">${PLUS_SVG}</span>Add Category</button>
    </div>
    <div class="yp-b-foot">
      <div id="exp_tot" class="yp-b-tot"><span>Your Budget</span><b id="exp_total">${parts.totalText}</b></div>
      <button class="yp-b-cta" id="exp_save" type="button">Save Budget</button>
    </div>`;

  const sc = bEl('yp-b-scroll');
  if(sc && bScrollTop) sc.scrollTop = bScrollTop;
  ypBudgetBindGroups(body, {sheet:true, scroll:sc});
  const addCatBtn = bEl('yp-b-add-cat');
  if(addCatBtn){
    addCatBtn.addEventListener('click', ()=>{
      if(sc) bScrollTop = sc.scrollTop;
      openAddCategorySheet();
    });
  }
  const saveBtn = bEl('exp_save');
  if(saveBtn){
    saveBtn.addEventListener('click', ()=> window.expSave());
  }
}


/* ---------- dates146a: Budget and Bills (one setup screen) ---------- */
const BELL_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg>';
const B_DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const B_MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function bBillsReady(){ return typeof ypBillsGet === 'function' && typeof ypBillsStore === 'function' && !!ypBillsStore(); }
function bBillFor(it){
  try{ return bBillsReady() ? ypBillsGet('exp:' + (it.billKey || it.id)) : null; }catch(e){ return null; }
}
function bOwnBills(){
  try{
    if(!bBillsReady()) return [];
    return Object.values(ypBillsStore().items || {}).filter(b=>b && b.source === 'custom')
      .sort((a,b)=>String(a.name||'').localeCompare(String(b.name||'')));
  }catch(e){ return []; }
}
function bParseIso(iso){
  const m = String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? new Date(+m[1], +m[2]-1, +m[3], 12) : null;
}
function bToday(){
  try{ if(typeof ypBrisbaneYmd === 'function') return ypBrisbaneYmd(Date.now()); }catch(e){}
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
}
const B_MONTHS_FULL = ['January','February','March','April','May','June','July','August','September','October','November','December'];
function bFmtShortDate(iso){
  const d = bParseIso(iso);
  return d ? (d.getDate() + ' ' + B_MONTHS[d.getMonth()] + ' ' + d.getFullYear()) : '';
}
function bIsoYmd(y, m, day){
  return y + '-' + String(m + 1).padStart(2,'0') + '-' + String(day).padStart(2,'0');
}
function bNextPaymentFrom(iso, freq){
  /* A Next Payment that is already before today moves on by its repeat until it is today or later. */
  const d = bParseIso(iso);
  const today = bToday();
  if(!d || !bParseIso(today) || iso >= today) return iso || '';
  const f = String(freq || 'week').toLowerCase();
  const dayStep = (f === 'week' || f === 'weekly') ? 7 : ((f === 'fortnight' || f === 'fortnightly') ? 14 : 0);
  const monthStep = (f === 'month' || f === 'monthly') ? 1 : (f === 'quarter' ? 3 : (f === 'sixmonths' ? 6 : ((f === 'year' || f === 'yearly' || f === 'annual') ? 12 : 0)));
  const anchorDay = d.getDate();
  let n = 0;
  let cur = iso;
  while(cur < today && n < 5000){
    n += 1;
    if(dayStep){
      const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + dayStep * n, 12);
      cur = bIsoYmd(x.getFullYear(), x.getMonth(), x.getDate());
    }else if(monthStep){
      const total = d.getMonth() + monthStep * n;
      const y = d.getFullYear() + Math.floor(total / 12);
      const m = ((total % 12) + 12) % 12;
      const last = new Date(y, m + 1, 0).getDate();
      cur = bIsoYmd(y, m, Math.min(anchorDay, last));
    }else{
      return today;
    }
  }
  return cur;
}
function ypCloseDateCal(doc){
  doc = doc || document;
  const el = doc.getElementById('yp-cal-scrim');
  if(el) el.remove();
}
function ypSyncDateField(dateIn, dateWrap, dateBtn){
  const d = bParseIso(dateIn && dateIn.value);
  if(dateWrap) dateWrap.classList.toggle('yp-bill-date-empty', !d);
  const txt = dateBtn && dateBtn.querySelector('.yp-b-date-txt');
  if(txt) txt.textContent = d ? bFmtShortDate(dateIn.value) : 'Not Set';
}
function ypBindDateField(opts){
  opts = opts || {};
  const dateIn = opts.dateIn, dateWrap = opts.dateWrap, dateBtn = opts.dateBtn, errEl = opts.errEl;
  const host = opts.host;
  const paint = ()=>ypSyncDateField(dateIn, dateWrap, dateBtn);
  paint();
  if(dateBtn){
    dateBtn.addEventListener('click', e=>{
      e.preventDefault();
      ypOpenDateCal({
        host: host,
        value: dateIn && dateIn.value,
        minToday: !!opts.minToday,
        onPick: iso=>{
          if(dateIn) dateIn.value = iso || '';
          paint();
          if(errEl) errEl.textContent = '';
        }
      });
    });
  }
  return paint;
}
function ypOpenDateCal(opts){
  opts = opts || {};
  const host = opts.host;
  if(!host) return;
  const doc = host.ownerDocument || document;
  ypCloseDateCal(doc);
  const todayIso = bToday();
  const minToday = !!opts.minToday;
  const parsed = bParseIso(opts.value);
  const viewFrom = (minToday && parsed && opts.value < todayIso) ? bParseIso(todayIso) : (parsed || bParseIso(todayIso) || new Date());
  let viewY = viewFrom.getFullYear();
  let viewM = viewFrom.getMonth();
  const selected = parsed && !(minToday && opts.value < todayIso) ? opts.value : '';
  const todayDate = bParseIso(todayIso);
  const scrim = doc.createElement('div');
  scrim.id = 'yp-cal-scrim';
  scrim.className = 'yp-cal-scrim';
  const cal = doc.createElement('div');
  cal.className = 'yp-cal';
  cal.setAttribute('role', 'dialog');
  cal.setAttribute('aria-modal', 'true');
  cal.setAttribute('aria-label', 'Choose Next Payment');
  scrim.appendChild(cal);
  const CHEV_L = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>';
  const CHEV_R = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  const DOW = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  function close(){ ypCloseDateCal(doc); if(typeof opts.onClose === 'function') opts.onClose(); }
  function pick(iso){ if(typeof opts.onPick === 'function') opts.onPick(iso); close(); }
  function paint(){
    const first = new Date(viewY, viewM, 1);
    const start = (first.getDay() + 6) % 7; /* Monday first, for Australia */
    const dim = new Date(viewY, viewM + 1, 0).getDate();
    const prevDim = new Date(viewY, viewM, 0).getDate();
    let cells = '';
    for(let i = 0; i < 42; i++){
      let y = viewY, m = viewM, day, out = false;
      if(i < start){ m = viewM - 1; if(m < 0){ m = 11; y -= 1; } day = prevDim - start + i + 1; out = true; }
      else if(i >= start + dim){ day = i - start - dim + 1; m = viewM + 1; if(m > 11){ m = 0; y += 1; } out = true; }
      else day = i - start + 1;
      const iso = bIsoYmd(y, m, day);
      const cls = ['yp-cal-day'];
      if(out) cls.push('is-out');
      if(iso === todayIso) cls.push('is-today');
      if(iso === selected) cls.push('is-sel');
      const past = minToday && iso < todayIso;
      if(past) cls.push('is-past');
      cells += '<button type="button" class="'+cls.join(' ')+'" data-iso="'+iso+'" aria-label="'+bFmtShortDate(iso)+'"'+(iso===selected?' aria-current="date"':'')+(past?' disabled aria-disabled="true"':'')+'>'+day+'</button>';
    }
    cal.innerHTML =
      '<div class="yp-cal-head">'+
        '<button type="button" class="yp-cal-nav" data-dir="-1" aria-label="Previous Month"'+(minToday && todayDate && (viewY < todayDate.getFullYear() || (viewY === todayDate.getFullYear() && viewM <= todayDate.getMonth())) ? ' disabled aria-disabled="true"' : '')+'>'+CHEV_L+'</button>'+
        '<h3 class="yp-cal-title">'+B_MONTHS_FULL[viewM]+' '+viewY+'</h3>'+
        '<button type="button" class="yp-cal-nav" data-dir="1" aria-label="Next Month">'+CHEV_R+'</button>'+
      '</div>'+
      '<div class="yp-cal-dows">'+DOW.map(d=>'<span class="yp-cal-dow">'+d+'</span>').join('')+'</div>'+
      '<div class="yp-cal-grid">'+cells+'</div>'+
      '<button type="button" class="yp-cal-clear">Clear Date</button>';
    const focusSel = cal.querySelector('.yp-cal-day.is-sel') || cal.querySelector('.yp-cal-day.is-today') || cal.querySelector('.yp-cal-day:not(.is-out)');
    if(focusSel) try{ focusSel.focus({ preventScroll:true }); }catch(e){}
  }
  scrim.addEventListener('click', e=>{ if(e.target === scrim) close(); });
  cal.addEventListener('click', e=>{
    const nav = e.target.closest('.yp-cal-nav');
    if(nav){
      if(nav.disabled) return;
      const dir = +nav.getAttribute('data-dir') || 0;
      viewM += dir;
      if(viewM < 0){ viewM = 11; viewY -= 1; }
      if(viewM > 11){ viewM = 0; viewY += 1; }
      paint();
      return;
    }
    const day = e.target.closest('.yp-cal-day');
    if(day){ if(day.disabled || (minToday && (day.getAttribute('data-iso') || '') < todayIso)) return; pick(day.getAttribute('data-iso') || ''); return; }
    if(e.target.closest('.yp-cal-clear')) pick('');
  });
  const onKey = e=>{
    if(e.key === 'Escape'){ e.stopPropagation(); e.preventDefault(); doc.removeEventListener('keydown', onKey, true); close(); }
  };
  doc.addEventListener('keydown', onKey, true);
  const _close = close;
  close = function(){ doc.removeEventListener('keydown', onKey, true); ypCloseDateCal(doc); if(typeof opts.onClose === 'function') opts.onClose(); };
  host.appendChild(scrim);
  paint();
}
function bDueText(iso){
  const d = bParseIso(iso), t = bParseIso(bToday());
  if(!d || !t) return '';
  const days = Math.round((d - t) / 86400000);
  if(days === 0) return 'Due Today';
  if(days > 0 && days < 7) return 'Due ' + B_DAYS[d.getDay()];
  return 'Due ' + d.getDate() + ' ' + B_MONTHS[d.getMonth()];
}
/* Under the item name: a quiet bell and due day when a reminder is on. The cycle sits under the amount. */
function bRowSub(bill){
  if(bill && bill.remind && bParseIso(bill.dueDate)){
    return `<small class="yp-b-due">${BELL_SVG}<span>${esc(bDueText(bill.dueDate))}</span></small>`;
  }
  return '';
}
/* Amount side of the row: the bill amount and its Repeat, or the weekly amount and Weekly when there is no bill yet. */
function bRowAmtHtml(bill, weekly){
  const has = bill && B_PERIODS.indexOf(bill.freq) >= 0;
  const amount = has ? (+bill.amount || 0) : weekly;
  const label = has ? (B_PERIOD_LABEL[bill.freq] || 'Weekly') : 'Weekly';
  const isZero = !(amount > 0);
  return `<span class="yp-b-amt"><span class="yp-b-pill${isZero?' zero':''}">${bFmt(amount)}</span><small>${esc(label)}</small></span>`;
}
/* Write the draft to the save without closing (Save on the edit sheet). Same steps as Save Budget. */
function bCommitDraft(){
  if(!bDraft) return;
  const savedEx = JSON.parse(JSON.stringify(bDraft));
  const mo = Math.round(ypBudgetMonthlyTotal(savedEx) * 100) / 100;
  if(typeof G !== 'undefined' && G){
    G.income = Object.assign({}, G.income || {}, { ex: savedEx, exp: mo, set: (G.income && G.income.set) || false, expSet: 1 });
  }
  if(bDeletedBills.length && typeof ypBillsDeleteBudgetItem === 'function'){
    bDeletedBills.forEach(bk=>{ try{ ypBillsDeleteBudgetItem(bk); }catch(e){} });
    bDeletedBills = [];
  }
  try{ if(typeof ypBillsSyncFromExpenses === 'function') ypBillsSyncFromExpenses(); }catch(e){}
}
function bAfterCommit(){
  try{ if(typeof ypBillsSave === 'function') ypBillsSave(); else if(typeof save === 'function') save(); }catch(e){}
  try{ if(typeof hud === 'function') hud(); }catch(e){}
  try{ if(typeof ypSyncFeed === 'function') ypSyncFeed(); }catch(e){}
  try{ if(typeof ypRefreshFinances === 'function') ypRefreshFinances(); }catch(e){}
}
/* Persist the draft to G (in-game). Start-flow keeps the draft until Save Budget. */
let bSavedJson = '';
function bMarkSaved(){ try{ bSavedJson = bDraft ? JSON.stringify(bDraft) : ''; }catch(e){ bSavedJson = ''; } }
function bDraftDirty(){ try{ return !!(bDraft && JSON.stringify(bDraft) !== bSavedJson); }catch(e){ return !!bDraft; } }
function bPersistDraft(){
  if(bInFlow){
    try{ if(bDraft) window.__ypStartBudgetEx = JSON.parse(JSON.stringify(bDraft)); }catch(e){}
    return;
  }
  bCommitDraft();
  bAfterCommit();
  bMarkSaved();
}
function bFieldDirty(el){ return !!(el && String(el.value == null ? '' : el.value).trim()); }
function bSaveAddCategoryFromForm(scope, after){
  scope = scope || bEl('sheetBody') || bDoc();
  const q = id=>scope.querySelector('#' + id);
  const catIn = q('yp-b-cat-name');
  const itemIn = q('yp-b-cat-item');
  const amtIn = q('yp-b-cat-amt');
  const errEl = q('yp-b-cat-err');
  if(!catIn || !bDraft) return false;
  const cname = String(catIn.value || '').trim();
  if(!cname){
    if(errEl){ errEl.textContent = 'Enter a category name.'; }
    try{ catIn.focus(); }catch(e){}
    return false;
  }
  const r = bParse(amtIn ? amtIn.value : '');
  if(r.e){ if(errEl) errEl.textContent = r.e; try{ amtIn && amtIn.focus(); }catch(e){} return false; }
  const periodBtn = scope.querySelector('.yp-b-seg button.on');
  const period = (periodBtn && periodBtn.getAttribute('data-p')) || 'week';
  const wk = toWeekNum(r.v, period);
  if(wk * 52 > 1e6){ if(errEl) errEl.textContent = "That's over $1 million a year. Check the number."; try{ amtIn && amtIn.focus(); }catch(e){} return false; }
  if(errEl) errEl.textContent = '';
  const colors = ['c-blue','c-navy','c-ink','c-mid','c-orange'];
  const pickColor = colors[bDraft.groups.length % colors.length];
  const gid = 'cat-' + slug(cname) + '-' + uid();
  const firstItemName = String(itemIn && itemIn.value || '').trim();
  const items = [];
  if(firstItemName || r.v > 0){
    const nm = firstItemName || 'General';
    const iid = 'custom-' + slug(nm) + '-' + uid();
    items.push({
      id: iid,
      billKey: iid,
      name: nm,
      billName: firstItemName ? nm : (cname + ' (General)'),
      icon: 'dots',
      amount: cleanNum(r.v),
      period,
      custom: true
    });
  }
  bDraft.groups.push({
    id: gid,
    name: cname,
    icon: 'dots',
    color: pickColor,
    custom: true,
    items
  });
  bOpenSet.add(gid);
  bPersistDraft();
  if(after) after(); else renderBudgetList();
  return true;
}
function bHandleBudgetClose(){
  if(bInFlow) return true;
  const sheet = bEl('sheet');
  if(!sheet || !sheet.classList.contains('yp-budget-sheet')) return true;
  /* Add Category form: auto-save valid work; if incomplete, stay and show the existing error. */
  const sb = bEl('sheetBody'), sq = id=>sb && sb.querySelector('#' + id);
  if(sq('yp-b-cat-name')){
    const dirty = bFieldDirty(sq('yp-b-cat-name')) || bFieldDirty(sq('yp-b-cat-item')) || bFieldDirty(sq('yp-b-cat-amt'));
    if(dirty && !bSaveAddCategoryFromForm()) return false;
  }else if(bEl('yp-b-item-save') && !bEl('yp-b-edit')){
    /* Legacy full-page Add/Edit Item: if the form has work, ask Save to run. */
    const dirty = bFieldDirty(bEl('yp-b-name')) || bFieldDirty(bEl('yp-b-amt'));
    if(dirty){
      const btn = bEl('yp-b-item-save');
      if(btn) btn.click();
      const err = bEl('yp-b-err');
      if(err && String(err.textContent || '').trim()) return false;
    }
  }else if(bEl('yp-b-edit') && bEl('yp-b-item-save')){
    const isAdd = ((bEl('yp-b-edit-title') || {}).textContent || '').trim() === 'Add Item';
    const emptyAdd = isAdd && !bFieldDirty(bEl('yp-b-name')) && !bFieldDirty(bEl('yp-b-amt'));
    if(emptyAdd){
      closeEditSheet(true);
    }else{
      bEl('yp-b-item-save').click();
      const err = (bEl('yp-b-edit') && bEl('yp-b-edit').querySelector('#yp-b-err')) || bEl('yp-b-err');
      if(err && String(err.textContent || '').trim()) return false;
    }
  }
  if(bDraftDirty()) bPersistDraft();
  return true;
}
function bInstallCloseGuard(){
  const ui = (typeof ypGameUI === 'function' && ypGameUI()) || (typeof UI !== 'undefined' ? UI : null);
  if(!ui || typeof ui.close !== 'function' || ui.__ypBudgetCloseGuard) return;
  ui.__ypBudgetCloseGuard = 1;
  const orig = ui.close.bind(ui);
  ui.close = function(){
    try{
      const sheet = this.el || bEl('sheet');
      if(sheet && sheet.classList.contains('yp-budget-sheet') && (sheet.classList.contains('open') || (typeof document !== 'undefined' && document.body && document.body.classList.contains('sheetopen')))){
        if(bHandleBudgetClose() === false) return;
      }
    }catch(e){}
    return orig.apply(this, arguments);
  };
}
/* Put the due date, repeat and reminder onto the shared bill record (G.bills). Amount comes from Budget. */
function bWriteBill(id, f){
  if(!bBillsReady()) return null;
  const store = ypBillsStore();
  let b = store.items[id];
  if(!b && typeof ypBillsUpsert === 'function'){
    b = ypBillsUpsert({ id, source:'expense', kind:'bill', name:f.name, amount:f.billAmount, freq:f.freq, notifyType:'billDue' });
  }
  if(!b) return null;
  const d = bParseIso(f.dueDate);
  b.freq = f.freq; b.freqUser = 1;
  delete b.amountUser;
  if(f.billAmount != null) b.amount = Math.max(0, Math.round(f.billAmount));
  if(f.name) b.name = f.name;
  b.dueDate = d ? f.dueDate : null;
  b.dueDay = d ? d.getDate() : null;
  const was = !!b.remind;
  b.remind = !!f.remind;
  b.asked = true;
  b.choice = f.remind ? 'yes' : 'no';
  if(Array.isArray(f.leads) && f.leads.length){ b.leads = f.leads.slice(); b.lead = f.leads[0]; }
  if(!b.lead) b.lead = 'week';
  if(!Array.isArray(b.leads)) b.leads = [b.lead];
  if(!b.remind && typeof ypBillsClearNotify === 'function'){ try{ ypBillsClearNotify(b); }catch(e){} }
  return { bill:b, turnedOn: b.remind && !was };
}

/* Delete Item asks first. The player types remove (any capitals, spaces trimmed) and only then does the delete run. */
function bIsRemoveWord(v){ return String(v == null ? '' : v).trim().toLowerCase() === 'remove'; }
function bCloseConfirmDelete(now){
  const sh = bEl('yp-b-del-sheet');
  const scrim = bEl('yp-b-del-scrim');
  if(!sh && !scrim) return;
  const done = ()=>{ if(sh) sh.remove(); if(scrim) scrim.remove(); };
  if(now){ done(); return; }
  if(sh) sh.classList.remove('on');
  if(scrim) scrim.classList.remove('on');
  setTimeout(done, 200);
}
function bConfirmDelete(onConfirm, inline){
  /* inline = { el, cancel }: ask inside a Money feed form (.yp-b-feed-form) instead of a slide-up sheet */
  const body = bEl('sheetBody');
  if(!inline && !body) return;
  bCloseConfirmDelete(true);
  try{ const a = document.activeElement; if(a && (inline ? inline.el : body).contains(a) && a.blur) a.blur(); }catch(e){}
  const ask = `<p class="yp-b-edit-lead" id="yp-b-del-lead">Type “remove” to confirm.</p>
    <div class="yp-b-field"><input class="yp-b-input" id="yp-b-del-word" type="text" aria-label="Type remove to confirm" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="done" maxlength="40"></div>
    <p class="yp-b-err" id="yp-b-del-err" role="alert"></p>
    <button class="yp-b-cta" id="yp-b-del-ok" type="button">Delete Item</button>`;
  let sh, scrim = null;
  if(inline){
    sh = inline.el;
    sh.innerHTML = `<h3 class="yp-own-head-label" id="yp-b-del-title">Are you sure you want to delete?</h3>
    ${ask}
    <a href="#" class="yp-link yp-b-feed-cancel" id="yp-b-del-cancel">Cancel</a>`;
  }else{
    scrim = document.createElement('div');
    scrim.className = 'yp-b-scrim yp-b-confirm-scrim'; scrim.id = 'yp-b-del-scrim';
    sh = document.createElement('div');
    sh.className = 'yp-b-edit yp-b-confirm'; sh.id = 'yp-b-del-sheet';
    sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true');
    sh.setAttribute('aria-labelledby', 'yp-b-del-title'); sh.setAttribute('aria-describedby', 'yp-b-del-lead');
    sh.innerHTML = `<span class="yp-b-handle" aria-hidden="true"></span>
    <h3 class="yp-b-edit-title" id="yp-b-del-title">Are you sure you want to delete?</h3>
    ${ask}
    <button class="yp-b-del-link" id="yp-b-del-cancel" type="button">Cancel</button>`;
    body.append(scrim, sh);
    try{ ypSheetFollowKeyboard(sh); }catch(e){}
    requestAnimationFrame(()=>{ scrim.classList.add('on'); sh.classList.add('on'); });
  }
  const wordIn = sh.querySelector('#yp-b-del-word');
  const errEl = sh.querySelector('#yp-b-del-err');
  const tryDelete = ()=>{
    if(!bIsRemoveWord(wordIn.value)){
      errEl.textContent = "That doesn't match. Type “remove” to confirm.";
      wordIn.focus();
      return;
    }
    if(!inline) bCloseConfirmDelete(true);
    onConfirm();
  };
  wordIn.addEventListener('input', ()=>{ errEl.textContent = ''; });
  wordIn.addEventListener('keydown', ev=>{ if(ev.key === 'Enter'){ ev.preventDefault(); tryDelete(); } });
  sh.querySelector('#yp-b-del-ok').addEventListener('click', tryDelete);
  sh.querySelector('#yp-b-del-cancel').addEventListener('click', inline ? ev=>{ ev.preventDefault(); ev.stopPropagation(); inline.cancel(); } : ()=>bCloseConfirmDelete());
  if(scrim) scrim.addEventListener('click', ()=>bCloseConfirmDelete());
  setTimeout(()=>{ try{ wordIn.focus({ preventScroll:true }); }catch(e){} }, 220);
}

function openEditSheet(gid, iid, inline){
  /* inline = { el, done }: build the same form inside the Money feed instead of the slide-up sheet */
  const body = bEl('sheetBody');
  if((!inline && !body) || !bDraft) return;
  const own = gid === '__own';
  const grp = own ? null : bDraft.groups.find(g=>g.id===gid);
  if(!own && !grp) return;
  const item = own ? bOwnBills().find(b=>b.id===iid) : (iid ? grp.items.find(it=>it.id===iid) : null);
  if(iid && !item) return;
  const isAdd = !item;
  const bill = own ? item : (item ? bBillFor(item) : null);
  const stored = own ? bPeriod(item.freq) : (item ? bPeriod(item.period) : 'week');
  /* Older saves kept a bill's repeat apart from a Weekly or Yearly budget figure. Open on the bill's repeat and show the same money per that period. */
  let repeat = stored;
  if(!own && item && (stored === 'week' || stored === 'year') && bill && B_PERIODS.indexOf(bill.freq) >= 0 && (bill.dueDate || bill.remind || bill.freqUser)) repeat = bill.freq;
  const weeklyNow = own ? toWeekNum(item.amount, stored) : (item ? ypBudgetItemWeekly(item) : 0);
  const amountFor = p => p === stored ? (+(item && item.amount) || 0) : cleanNum(weeklyNow * 52 / (FREQ_Y[p] || 52));
  const startRepeat = repeat;
  const startAmt = item ? bFmtIn(amountFor(repeat)) : '';
  let remind = !!(bill && bill.remind);
  let leadSet = (typeof ypBillLeads === 'function') ? ypBillLeads(bill || {}) : [ (bill && bill.lead) || 'week' ];
  const needName = isAdd || own || (item && item.custom);
  const title = isAdd ? 'Add Item' : 'Edit ' + (item.name || 'Item');
  const choices = B_REPEAT_CHOICES.slice();
  if(repeat === 'sixmonths') choices.splice(4, 0, 'sixmonths');
  const leads = (typeof YP_NOTIFY_LEADS !== 'undefined' && YP_NOTIFY_LEADS) || { week:{label:'7 Days Prior'}, '3days':{label:'3 Days Prior'}, day:{label:'1 Day Prior'} };

  if(!inline) closeEditSheet(true);
  try{ if(typeof ypBillsInjectCss === 'function') ypBillsInjectCss(); }catch(e){}
  if(!inline) body.classList.add('yp-b-editing');
  const rowSel = inline ? null : body.querySelector(`.yp-b-row[data-gid="${CSS.escape(gid)}"][data-iid="${CSS.escape(iid||'')}"]`);
  if(rowSel){
    rowSel.classList.add('yp-b-sel');
    const grpEl = rowSel.closest('.yp-b-group'); if(grpEl) grpEl.classList.add('yp-b-sel-grp');
    const sc = bEl('yp-b-scroll');
    if(sc){ const top = rowSel.getBoundingClientRect().top - sc.getBoundingClientRect().top; sc.scrollTop = Math.max(0, sc.scrollTop + top - 10); }
  }

  const scrim = document.createElement('div');
  scrim.className = 'yp-b-scrim'; scrim.id = 'yp-b-scrim';
  const sh = inline ? inline.el : document.createElement('div');
  if(!inline){ sh.className = 'yp-b-edit'; sh.id = 'yp-b-edit'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-labelledby', 'yp-b-edit-title'); }
  sh.innerHTML = `${inline ? '' : `<span class="yp-b-handle" aria-hidden="true"></span>
    <h3 class="yp-b-edit-title" id="yp-b-edit-title">${esc(title)}</h3>`}
    ${needName ? `<div class="yp-b-field"><label for="yp-b-name">Name</label><input class="yp-b-input" id="yp-b-name" type="text" autocomplete="off" maxlength="80" placeholder="e.g. Gym" value="${esc(item ? item.name : '')}"></div>` : ''}
    <div class="yp-b-pair">
      <div class="yp-b-field"><label for="yp-b-amt">Amount</label>
        <div class="yp-b-money"><span class="cur">$</span><input id="yp-b-amt" type="text" inputmode="decimal" autocomplete="off" placeholder="0" value="${esc(startAmt)}"></div></div>
      <div class="yp-b-field"><label for="yp-b-date-btn">Next Payment</label>
        <div class="yp-bill-date-wrap yp-b-date"><input type="hidden" id="yp-b-date" value="${esc(bill && bParseIso(bill.dueDate) ? bNextPaymentFrom(bill.dueDate, repeat) : '')}"><button type="button" class="yp-b-date-btn" id="yp-b-date-btn" aria-haspopup="dialog" aria-label="Next Payment"><span class="yp-b-date-txt">Not Set</span></button></div></div>
    </div>
    <div class="yp-b-field yp-b-rep-field"><label id="yp-b-rep-lab" for="yp-b-rep">Repeat</label>
      <button type="button" class="yp-bill-freq-select" id="yp-b-rep" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="yp-b-rep-lab" aria-controls="yp-b-rep-list">${esc(B_PERIOD_LABEL[repeat])}</button>
      <div class="yp-b-rep-menu" id="yp-b-rep-list" role="listbox" aria-labelledby="yp-b-rep-lab" hidden>${choices.map(k=>`<button type="button" class="yp-b-rep-opt" role="option" data-rep="${esc(k)}" aria-selected="${k===repeat?'true':'false'}">${esc(B_PERIOD_LABEL[k])}</button>`).join('')}</div></div>
    <div class="yp-b-remind"><span class="yp-b-remind-lab" id="yp-b-remind-lab">Remind Me</span><button type="button" class="switch${remind?' on':''}" id="yp-b-remind" aria-labelledby="yp-b-remind-lab" aria-pressed="${remind?'true':'false'}"></button></div>
    <div class="yp-b-chips yp-b-leads" id="yp-b-leads" role="group" aria-label="Remind Me When"${remind?'':' hidden'}>${Object.keys(leads).map(k=>`<button type="button" class="yp-b-chip" data-lead="${k}" aria-pressed="${leadSet.indexOf(k)>=0?'true':'false'}">${esc(leads[k].label)}</button>`).join('')}</div>
    <p class="yp-b-err" id="yp-b-err" role="alert"></p>
    <button class="yp-b-cta" id="yp-b-item-save" type="button">Save</button>
    ${isAdd || !ypBudgetCanDelete(item) ? '' : '<button class="yp-b-del-link" id="yp-b-item-del" type="button">Delete Item</button>'}${inline ? '<a href="#" class="yp-link yp-b-feed-cancel">Cancel</a>' : ''}`;
  if(inline){
    sh.querySelector('.yp-b-feed-cancel').addEventListener('click', e=>{ e.preventDefault(); e.stopPropagation(); inline.done(false); });
  }else{
    body.append(scrim, sh);
    try{ ypSheetFollowKeyboard(sh); }catch(e){}
    requestAnimationFrame(()=>{ scrim.classList.add('on'); sh.classList.add('on'); });
  }

  const nameIn = sh.querySelector('#yp-b-name');
  const amtIn = sh.querySelector('#yp-b-amt');
  const dateIn = sh.querySelector('#yp-b-date');
  const dateWrap = sh.querySelector('.yp-b-date');
  const errEl = sh.querySelector('#yp-b-err');
  const sw = sh.querySelector('#yp-b-remind');
  const leadsEl = sh.querySelector('#yp-b-leads');
  const dateBtn = sh.querySelector('#yp-b-date-btn');
  const syncDate = ypBindDateField({ dateIn, dateWrap, dateBtn, errEl, minToday: true, host: inline ? document.body : (bEl('sheet') || document.body) });
  amtIn.addEventListener('input', ()=>{ errEl.textContent = ''; });
  if(nameIn) nameIn.addEventListener('input', ()=>{ errEl.textContent = ''; });
  const repIn = sh.querySelector('#yp-b-rep');
  const repMenu = sh.querySelector('#yp-b-rep-list');
  const setRepeat = next => {
    if(B_PERIODS.indexOf(next) < 0) return;
    /* the Amount box is always per the chosen Repeat; the weekly figure is worked out on Save */
    repeat = next;
    repIn.textContent = B_PERIOD_LABEL[next];
    repMenu.querySelectorAll('[data-rep]').forEach(x=>x.setAttribute('aria-selected', String(x.getAttribute('data-rep') === next)));
    errEl.textContent = '';
  };
  const closeRepMenu = ()=>{
    if(repMenu.hidden) return;
    repMenu.hidden = true;
    repIn.setAttribute('aria-expanded', 'false');
    sh.classList.remove('yp-b-rep-open');
  };
  const openRepMenu = ()=>{
    repMenu.hidden = false;
    repIn.setAttribute('aria-expanded', 'true');
    sh.classList.add('yp-b-rep-open');
  };
  repIn.addEventListener('click', ev=>{
    ev.stopPropagation();
    if(repMenu.hidden) openRepMenu(); else closeRepMenu();
  });
  repMenu.querySelectorAll('[data-rep]').forEach(b=>b.addEventListener('click', ev=>{
    ev.stopPropagation();
    setRepeat(b.getAttribute('data-rep'));
    closeRepMenu();
  }));
  sh.addEventListener('pointerdown', ev=>{
    if(repMenu.hidden) return;
    if(repIn.contains(ev.target) || repMenu.contains(ev.target)) return;
    closeRepMenu();
  });
  sw.addEventListener('click', ()=>{
    remind = !remind;
    sw.classList.toggle('on', remind); sw.setAttribute('aria-pressed', String(remind));
    leadsEl.hidden = !remind;
    errEl.textContent = '';
  });
  /* any mix of lead times, including all three */
  sh.querySelectorAll('[data-lead]').forEach(b=>b.addEventListener('click', ()=>{
    const k = b.getAttribute('data-lead');
    const i = leadSet.indexOf(k);
    if(i >= 0) leadSet.splice(i, 1); else leadSet.push(k);
    b.setAttribute('aria-pressed', String(i < 0));
    errEl.textContent = '';
  }));
  if(!inline) scrim.addEventListener('click', ()=>closeEditSheet());

  sh.querySelector('#yp-b-item-save').addEventListener('click', ()=>{
    const nm = nameIn ? String(nameIn.value || '').trim() : (item ? item.name : '');
    if(!nm){ errEl.textContent = 'Enter a name for this item.'; if(nameIn) nameIn.focus(); return; }
    const r = bParse(amtIn.value);
    if(r.e){ errEl.textContent = r.e; amtIn.focus(); return; }
    if(toWeekNum(r.v, repeat) * 52 > 1e6){ errEl.textContent = "That's over $1 million a year. Check the number."; amtIn.focus(); return; }
    const dueDate = bParseIso(dateIn.value) ? dateIn.value : '';
    if(dueDate && dueDate < bToday()){ errEl.textContent = 'Next Payment can’t be before today.'; (dateBtn||dateIn).focus(); return; }
    if(remind && !dueDate){ errEl.textContent = 'Set a due date to get a reminder.'; (dateBtn||dateIn).focus(); return; }
    const leadKeys = Object.keys(leads).filter(k=>leadSet.indexOf(k) >= 0);
    if(remind && !leadKeys.length){ errEl.textContent = 'Pick at least one time to be reminded.'; return; }
    /* Untouched amount and repeat: keep the exact figure so the weekly total does not move */
    const untouched = item && amtIn.value === startAmt && repeat === startRepeat;
    const amount = untouched ? amountFor(repeat) : cleanNum(r.v);
    let res = null;
    if(own){
      item.name = nm;
      res = bWriteBill(item.id, { name:nm, billAmount:amount, freq:repeat, dueDate, remind, leads: leadKeys });
      if(res && res.bill){ res.bill.amountUser = 1; }
    }else{
      let it = item;
      if(isAdd){
        const newId = 'custom-' + slug(nm) + '-' + uid();
        it = { id:newId, billKey:newId, name:nm, icon:grp.icon, amount:0, period:'week', custom:true };
        grp.items.push(it);
      }
      it.name = nm;
      if(it.billName) it.billName = nm;
      it.amount = amount;
      it.period = repeat;
      bCommitDraft();
      res = bWriteBill('exp:' + (it.billKey || it.id), { name: it.billName || nm, billAmount: amount, freq: repeat, dueDate, remind, leads: leadKeys });
    }
    if(inline) bFeedAddItem = null; /* the feed rebuild below should show the list, not the form */
    bAfterCommit();
    if(res && res.turnedOn && typeof ypNotifyOnFirstYes === 'function'){ try{ ypNotifyOnFirstYes(); }catch(e){} }
    bOpenSet.add(gid);
    if(inline) inline.done(true); else closeEditSheet(false, true);
  });
  const delBtn = sh.querySelector('#yp-b-item-del');
  if(delBtn) delBtn.addEventListener('click', ()=>bConfirmDelete(()=>{
    if(own){
      if(typeof ypBillsDeleteCustom === 'function') ypBillsDeleteCustom(item.id);
    }else{
      const idx = grp.items.findIndex(x=>x.id===item.id);
      if(idx >= 0) grp.items.splice(idx, 1);
      if(!item.custom){ bDraft.deleted = bDraft.deleted || []; if(!bDraft.deleted.includes(item.id)) bDraft.deleted.push(item.id); }
      if(item.billKey) bDeletedBills.push(item.billKey);
      dropEmptyTfnGroup();
      bCommitDraft();
      bAfterCommit();
    }
    bOpenSet.add(gid);
    closeEditSheet(false, true);
  }));
  setTimeout(()=>{ try{ (nameIn && isAdd ? nameIn : amtIn).focus({ preventScroll:true }); }catch(e){} }, 220);
}
/* dates161: keep the bottom edit sheet (Budget, Bills, and Choose Your Income) above the phone keyboard.
   iPhone Safari opens the keyboard OVER the page: the layout never shrinks, only window.visualViewport does.
   So we lift the sheet by the hidden height, cap its height to what is visible, let its body scroll,
   and scroll the tapped field (with its label) into view. */
function ypSheetFollowKeyboard(sh){
  const vv = window.visualViewport;
  if(!sh || !vv) return;
  const doc = sh.ownerDocument, win = doc.defaultView;
  const timers = [];
  function place(){
    if(!sh.isConnected){ off(); return; }
    const box = sh.offsetParent;
    const fe = win.frameElement;
    const fo = fe ? fe.getBoundingClientRect().top : 0;
    const hr = box ? box.getBoundingClientRect() : { top:0, bottom:win.innerHeight };
    const top = hr.top + fo, bottom = hr.bottom + fo;
    const visTop = vv.offsetTop, visBottom = vv.offsetTop + vv.height;
    const hidden = Math.max(0, Math.round(bottom - visBottom));
    if(hidden > 40){
      sh.style.bottom = hidden + 'px';
      sh.style.maxHeight = Math.max(180, Math.round(visBottom - Math.max(top, visTop) - 12)) + 'px';
      sh.classList.add('yp-b-kb');
    }else{
      sh.style.bottom = ''; sh.style.maxHeight = ''; sh.classList.remove('yp-b-kb');
    }
  }
  function reveal(el){
    if(!el || !sh.contains(el)) return;
    place();
    const field = el.closest('.yp-b-field') || el;
    const sr = sh.getBoundingClientRect(), fr = field.getBoundingClientRect();
    if(fr.top < sr.top + 8) sh.scrollTop -= (sr.top + 8 - fr.top);
    else if(fr.bottom > sr.bottom - 8) sh.scrollTop += (fr.bottom - (sr.bottom - 8));
  }
  const onVv = () => { place(); const a = doc.activeElement; if(a && sh.contains(a) && /^(INPUT|TEXTAREA)$/.test(a.tagName)) reveal(a); };
  const onFocus = e => { const el = e.target; if(!el || !/^(INPUT|TEXTAREA)$/.test(el.tagName)) return; [60, 300, 600].forEach(ms => timers.push(setTimeout(() => reveal(el), ms))); };
  const onBlur = () => { timers.push(setTimeout(place, 120)); timers.push(setTimeout(place, 400)); };
  const onTap = e => { const b = e.target.closest && e.target.closest('.yp-b-date-btn,.yp-bill-freq-select'); const a = doc.activeElement; if(b && a && /^(INPUT|TEXTAREA)$/.test(a.tagName)) a.blur(); };
  function off(){
    vv.removeEventListener('resize', onVv); vv.removeEventListener('scroll', onVv);
    sh.removeEventListener('focusin', onFocus); sh.removeEventListener('focusout', onBlur); sh.removeEventListener('click', onTap, true);
    timers.forEach(clearTimeout);
  }
  vv.addEventListener('resize', onVv); vv.addEventListener('scroll', onVv);
  sh.addEventListener('focusin', onFocus); sh.addEventListener('focusout', onBlur); sh.addEventListener('click', onTap, true);
  place();
}
window.ypSheetFollowKeyboard = ypSheetFollowKeyboard;

/* Centre/full-height sheets (Real Life income editor etc.) and the Home, Money, Career feeds and Listings: keep the tapped field and its label above the on-screen keyboard.
   The sheet body or feed scrolls; while the keyboard is up it gets extra bottom padding so the last fields can still be lifted into view. */
(function(){
  var vv = window.visualViewport;
  if(!vv || window.__ypKbBodyScroll) return;
  window.__ypKbBodyScroll = 1;
  var KB_SCROLLERS = '#sheetBody,#yp-feed,#yp-listings';
  function isField(el){ return el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && !/^(checkbox|radio|button|submit|range)$/.test(el.type||''); }
  function kbUp(){ return (window.innerHeight - (vv.offsetTop + vv.height)) > 40; }
  function reveal(el){
    try{
      var sb = el && el.closest && el.closest(KB_SCROLLERS);
      if(!sb) return;
      var visTop = vv.offsetTop, visBottom = vv.offsetTop + vv.height;
      var sr = sb.getBoundingClientRect();
      var pad = Math.max(24, Math.round(sr.bottom - visBottom) + 16);
      sb.style.paddingBottom = pad + 'px';
      var r = el.getBoundingClientRect();
      var top = Math.max(sr.top, visTop);
      var labelRoom = 64;            /* label sits just above the box */
      if(r.top - labelRoom < top + 4 || r.bottom > visBottom - 12){
        sb.scrollTop += Math.round(r.top - (top + labelRoom));
      }
    }catch(e){}
  }
  function clearPad(){
    document.querySelectorAll(KB_SCROLLERS).forEach(function(sb){ if(sb.style.paddingBottom) sb.style.paddingBottom = ''; });
  }
  document.addEventListener('focusin', function(e){
    if(!isField(e.target) || !e.target.closest(KB_SCROLLERS)) return;
    var el = e.target;
    [60, 300, 650].forEach(function(ms){ setTimeout(function(){ if(document.activeElement === el && kbUp()) reveal(el); }, ms); });
  });
  document.addEventListener('focusout', function(){ setTimeout(function(){ if(!kbUp()) clearPad(); }, 350); });
  function onVV(){
    if(kbUp()){ var a = document.activeElement; if(isField(a)) reveal(a); }
    else clearPad();
  }
  vv.addEventListener('resize', onVV);
  vv.addEventListener('scroll', onVV);
})();
/* Slide the sheet down and show the list again. now=true removes it straight away. */
function closeEditSheet(now, rerender){
  ypCloseDateCal(document);
  bCloseConfirmDelete(true);
  const body = bEl('sheetBody');
  const sh = bEl('yp-b-edit');
  const scrim = bEl('yp-b-scrim');
  const done = ()=>{
    if(sh) sh.remove(); if(scrim) scrim.remove();
    if(body){
      body.classList.remove('yp-b-editing');
      body.querySelectorAll('.yp-b-sel').forEach(x=>x.classList.remove('yp-b-sel'));
      body.querySelectorAll('.yp-b-sel-grp').forEach(x=>x.classList.remove('yp-b-sel-grp'));
    }
    if(rerender) renderBudgetList();
  };
  if(!sh && !scrim){ if(rerender) renderBudgetList(); return; }
  if(now){ done(); return; }
  if(sh) sh.classList.remove('on');
  if(scrim) scrim.classList.remove('on');
  setTimeout(done, 200);
}
/* Open Budget and Bills on one bill (used by Bills links and due notices) */
function ypBudgetOpenBill(billId){
  try{
    if(typeof UI === 'undefined' || !UI || typeof UI.expenses !== 'function') return false;
    UI.expenses();
    const id = String(billId || '');
    if(!id) return true;
    let gid = null, iid = null;
    if(id.indexOf('custom:') === 0){ gid = '__own'; iid = id; }
    else if(id.indexOf('exp:') === 0){
      const k = id.slice(4);
      (bDraft && bDraft.groups || []).forEach(g=>(g.items||[]).forEach(it=>{ if(!gid && (it.billKey === k || it.id === k)){ gid = g.id; iid = it.id; } }));
    }
    if(gid){ bOpenSet.add(gid); renderBudgetList(); openEditSheet(gid, iid); }
    return true;
  }catch(e){ return false; }
}

function openItemSheet(mode, gid, iid){
  const body = bEl('sheetBody');
  if(!body || !bDraft) return;
  const grp = bDraft.groups.find(g=>g.id===gid);
  if(!grp) return;
  const isEdit = mode === 'edit';
  const item = isEdit ? grp.items.find(it=>it.id===iid) : null;
  if(isEdit && !item) return;

  let period = isEdit ? (item.period === 'year' ? 'year' : 'week') : 'week';
  let nameVal = isEdit ? item.name : '';
  let amtStr = isEdit ? bFmtIn(item.amount) : '';

  setBudgetHead(isEdit ? 'Edit Item' : 'Add Item', ()=>renderBudgetList());

  body.innerHTML = `<div class="yp-b-scroll">
      <p class="yp-b-edit-lead">${isEdit
        ? 'You can change the name, or enter a yearly amount if you pay this once a year.'
        : 'Add an item under ' + esc(grp.name) + '. Enter a yearly amount if you pay this once a year.'}</p>
      <div class="yp-b-field">
        <label for="yp-b-name">Name</label>
        <input class="yp-b-input" id="yp-b-name" type="text" autocomplete="off" placeholder="e.g. Council Rates" value="${esc(nameVal)}">
      </div>
      <div class="yp-b-field">
        <label for="yp-b-amt">Amount</label>
        <div class="yp-b-money"><span class="cur">$</span><input id="yp-b-amt" type="text" inputmode="decimal" autocomplete="off" placeholder="0" value="${esc(amtStr)}"></div>
      </div>
      <div class="yp-b-seg" role="tablist" aria-label="Period">
        <button type="button" data-p="week" class="${period==='week'?'on':''}" role="tab" aria-selected="${period==='week'?'true':'false'}">Weekly</button>
        <button type="button" data-p="year" class="${period==='year'?'on':''}" role="tab" aria-selected="${period==='year'?'true':'false'}">Yearly</button>
      </div>
      <p class="yp-b-conv" id="yp-b-conv"></p>
      <p class="yp-b-err" id="yp-b-err" role="alert"></p>
    </div>
    <div class="yp-b-foot">
      <button class="yp-b-cta" id="yp-b-item-save" type="button">Save</button>
      ${isEdit && ypBudgetCanDelete(item) ? '<button class="yp-b-btn-delete" id="yp-b-item-del" type="button">Delete Item</button>' : ''}
    </div>`;

  const nameIn = bEl('yp-b-name');
  const amtIn = bEl('yp-b-amt');
  const convEl = bEl('yp-b-conv');
  const errEl = bEl('yp-b-err');
  const segBtns = [...body.querySelectorAll('.yp-b-seg button')];

  function refreshConv(){
    const r = bParse(amtIn.value);
    if(r.e){
      errEl.textContent = r.e;
      convEl.textContent = '';
      return null;
    }
    const wk = toWeekNum(r.v, period);
    if(wk * 52 > 1e6){
      errEl.textContent = "That's over $1 million a year. Check the number.";
      convEl.textContent = '';
      return null;
    }
    errEl.textContent = '';
    convEl.textContent = `That's ${bFmt(wk)} a week in your budget.`;
    return r.v;
  }

  segBtns.forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const next = btn.getAttribute('data-p');
      if(next === period) return;
      const r = bParse(amtIn.value);
      if(!r.e && r.v > 0){
        const converted = next === 'year' ? (r.v * 52) : (r.v / 52);
        amtIn.value = bFmtIn(converted);
      }
      period = next;
      segBtns.forEach(b=>{
        const on = b.getAttribute('data-p') === period;
        b.classList.toggle('on', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      refreshConv();
    });
  });

  amtIn.addEventListener('input', refreshConv);
  nameIn.addEventListener('input', ()=>{ if(errEl.textContent) errEl.textContent = ''; });
  refreshConv();

  bEl('yp-b-item-save').addEventListener('click', ()=>{
    const nm = String(nameIn.value || '').trim();
    if(!nm){
      errEl.textContent = 'Enter a name for this item.';
      nameIn.focus();
      return;
    }
    const v = refreshConv();
    if(v == null){ amtIn.focus(); return; }
    if(isEdit){
      const changedAmt = item.amount !== cleanNum(v) || item.period !== period;
      item.name = nm;
      if(item.billName) item.billName = nm;
      item.amount = cleanNum(v);
      item.period = period;
      if(changedAmt) item._syncBill = true;
    }else{
      const newId = 'custom-' + slug(nm) + '-' + uid();
      grp.items.push({
        id: newId,
        billKey: newId,
        name: nm,
        icon: grp.icon,
        amount: cleanNum(v),
        period,
        custom: true
      });
    }
    bOpenSet.add(grp.id);
    bPersistDraft();
    renderBudgetList();
  });

  const delBtn = bEl('yp-b-item-del');
  if(delBtn){
    delBtn.addEventListener('click', ()=>bConfirmDelete(()=>{
      const idx = grp.items.findIndex(x=>x.id===item.id);
      if(idx >= 0) grp.items.splice(idx, 1);
      if(!item.custom){
        bDraft.deleted = bDraft.deleted || [];
        if(!bDraft.deleted.includes(item.id)) bDraft.deleted.push(item.id);
      }
      if(item.billKey) bDeletedBills.push(item.billKey);
      dropEmptyTfnGroup();
      bOpenSet.add(grp.id);
      renderBudgetList();
    }));
  }
}

/* Add Category form: shared by the Budget and Bills sheet and the Money feed Your Budget card. */
function bAddCategoryFormHtml(){
  return `<p class="yp-b-edit-lead">Add your own category to your budget. You can also enter a first item now.</p>
      <div class="yp-b-field">
        <label for="yp-b-cat-name">Category Name</label>
        <input class="yp-b-input" id="yp-b-cat-name" type="text" autocomplete="off" placeholder="e.g. Boat">
      </div>
      <div class="yp-b-field">
        <label for="yp-b-cat-item">First Item (Optional)</label>
        <input class="yp-b-input" id="yp-b-cat-item" type="text" autocomplete="off" placeholder="e.g. Registration">
      </div>
      <div class="yp-b-field">
        <label for="yp-b-cat-amt">Amount</label>
        <div class="yp-b-money"><span class="cur">$</span><input id="yp-b-cat-amt" type="text" inputmode="decimal" autocomplete="off" placeholder="0"></div>
      </div>
      <div class="yp-b-seg" role="tablist" aria-label="Period">
        <button type="button" data-p="week" class="on" role="tab" aria-selected="true">Weekly</button>
        <button type="button" data-p="year" role="tab" aria-selected="false">Yearly</button>
      </div>
      <p class="yp-b-conv" id="yp-b-cat-conv">That's $0 a week in your budget.</p>
      <p class="yp-b-err" id="yp-b-cat-err" role="alert"></p>`;
}
function bBindAddCategoryForm(scope, after){
  let period = 'week';
  const q = id=>scope.querySelector('#' + id);
  const catIn = q('yp-b-cat-name');
  const amtIn = q('yp-b-cat-amt');
  const convEl = q('yp-b-cat-conv');
  const errEl = q('yp-b-cat-err');
  const segBtns = [...scope.querySelectorAll('.yp-b-seg button')];

  function refreshConv(){
    const r = bParse(amtIn.value);
    if(r.e){ errEl.textContent = r.e; convEl.textContent = ''; return null; }
    const wk = toWeekNum(r.v, period);
    if(wk * 52 > 1e6){ errEl.textContent = "That's over $1 million a year. Check the number."; convEl.textContent = ''; return null; }
    errEl.textContent = '';
    convEl.textContent = `That's ${bFmt(wk)} a week in your budget.`;
    return r.v;
  }

  segBtns.forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const next = btn.getAttribute('data-p');
      if(next === period) return;
      const r = bParse(amtIn.value);
      if(!r.e && r.v > 0){
        amtIn.value = bFmtIn(next === 'year' ? r.v * 52 : r.v / 52);
      }
      period = next;
      segBtns.forEach(b=>{
        const on = b.getAttribute('data-p') === period;
        b.classList.toggle('on', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      refreshConv();
    });
  });

  amtIn.addEventListener('input', refreshConv);
  catIn.addEventListener('input', ()=>{ if(errEl.textContent) errEl.textContent = ''; });

  q('yp-b-cat-save').addEventListener('click', ()=>{
    bSaveAddCategoryFromForm(scope, after);
  });
}
function openAddCategorySheet(){
  const body = bEl('sheetBody');
  if(!body || !bDraft) return;
  setBudgetHead('Add Category', ()=>renderBudgetList());
  body.innerHTML = `<div class="yp-b-scroll">
      ${bAddCategoryFormHtml()}
    </div>
    <div class="yp-b-foot">
      <button class="yp-b-cta" id="yp-b-cat-save" type="button">Save</button>
    </div>`;
  bBindAddCategoryForm(body);
}

function dropEmptyTfnGroup(){
  if(!bDraft || !Array.isArray(bDraft.groups)) return;
  bDraft.groups = bDraft.groups.filter(g=>{
    if(!g || g.id !== TFN_ID) return true;
    return Array.isArray(g.items) && g.items.length > 0;
  });
  if(bInFlow){
    try{
      const inp = bEl('ex-total-for-now');
      if(inp && !bDraft.groups.some(g=>g && g.id === TFN_ID)) inp.value = '';
    }catch(e){}
  }
}

/* Save Budget brings back a built-in category the player emptied with Delete Item: its default items return at $0, as on a fresh budget.
   Categories that still have items, and the player's own items, are left as they are. */
function bRestoreEmptyCats(){
  if(!bDraft || !Array.isArray(bDraft.groups)) return;
  const defs = cloneDefaults().groups;
  const back = [];
  bDraft.groups.forEach(g=>{
    if(!g || g.custom || (Array.isArray(g.items) && g.items.length)) return;
    const def = defs.find(d=>d.id === g.id);
    if(!def) return;
    g.items = def.items;
    def.items.forEach(it=>back.push(it.id));
  });
  if(back.length) bDraft.deleted = (bDraft.deleted || []).filter(id=>back.indexOf(id) < 0);
}

/* Saved budget on the start-setup expenses step: the same Budget and Bills card stays in place,
   showing the card's own summary (pie + category list) read-only, with an Edit Budget link to reopen it. */
function ypBudgetStartStepParts(hide){
  const doc = bDoc();
  const form = doc.getElementById('f-exp');
  if(!form) return;
  [doc.getElementById('er-total-for-now'), form.querySelector('p.tip')].forEach(el=>{
    if(!el) return;
    el.hidden = hide;
    el.style.display = hide ? 'none' : '';
  });
  const tot = form.querySelector('.total'); /* the old dark Your Budget bar stays hidden; the summary shows the total */
  if(tot){ tot.hidden = true; tot.style.display = 'none'; }
}
/* While the start-flow Budget and Bills editor is open, only that card is shown. */
function ypBudgetFocusStart(open){
 if(!bInFlow) return;
 const doc=bDoc(),form=doc.getElementById('f-exp'),sc=form&&form.closest('#s-expenses');
 if(!sc) return;
 sc.classList.toggle('yp-budget-editing',!!open);
}

function ypBudgetRenderSavedSummary(){
  const sheet = bEl('sheet');
  const body = bEl('sheetBody');
  if(!sheet || !body || !bDraft) return;
  sheet.classList.add('yp-budget-sheet', 'yp-b-in-flow', 'open');
  sheet.hidden = false;
  sheet.style.display = '';
  setBudgetHead('Budget and Bills', null);
  body.innerHTML = `<div class="yp-b-scroll" id="yp-b-scroll">
      ${ypBudgetSummaryHtml(bDraft)}
      <button type="button" class="link" id="yp-saved-edit">Edit Budget</button>
    </div>`;
  const edit = bEl('yp-saved-edit');
  if(edit) edit.addEventListener('click', ()=>{
    bStartEditing = true;
    ypBudgetStartStepParts(false);
    renderBudgetList();
    ypBudgetFocusStart(true);
    ypBudgetLayoutStartCard();
    try{ sheet.scrollIntoView({block:'start'}); }catch(e){}
  });
  if(edit){
    body.querySelector('#yp-b-scroll').addEventListener('click',e=>{
      if(e.target.closest('button,a,input,select,textarea')) return;
      edit.click();
    });
    body.querySelector('#yp-b-scroll').style.cursor='pointer';
  }
  ypBudgetStartStepParts(!(bStartClosed && !bStartSaved));
  ypBudgetFocusStart(false);
  sheet.style.height = 'auto';
  sheet.style.maxHeight = 'none';
  sheet.style.minHeight = '0';
}

function ypBudgetDismissStartSheet(wk){
  if(bInFlow && bDraft){
    bStartSaved = true;
    bStartClosed = false;
    bStartEditing = false;
    ypBudgetRenderSavedSummary();
    try{ bEl('sheet').scrollIntoView({block:'nearest'}); }catch(e){}
    return;
  }
  const sheet = bEl('sheet');
  if(sheet){
    sheet.classList.remove('yp-budget-sheet', 'open');
    sheet.hidden = true;
    sheet.style.display = 'none';
    sheet.style.height = '';
    sheet.style.maxHeight = '';
  }
  const tot = bDoc().querySelector('#f-exp .total');
  const expTotal = bEl('exp-total');
  if(expTotal && wk != null) expTotal.textContent = bFmt(wk) + ' a week';
  if(tot){
    tot.hidden = false;
    tot.style.display = '';
    try{ tot.scrollIntoView({block:'nearest'}); }catch(e){}
  }
}

function expSave(){
  if(!bDraft) return false;
  bRestoreEmptyCats();
  if(bInFlow){
    const savedEx = JSON.parse(JSON.stringify(bDraft));
    window.__ypStartBudgetEx = savedEx;
    try{
      bDoc().dispatchEvent(new CustomEvent('yp-start-budget-saved', { detail: savedEx }));
    }catch(e){}
    const wk = Math.round(ypBudgetWeeklyTotal(savedEx));
    try{ if(typeof toast === 'function') toast('Budget saved: ' + bFmt(wk) + ' a week'); }catch(e){}
    /* Same close as in-game Save Budget: put the total on the step and dismiss the sheet. */
    ypBudgetDismissStartSheet(wk);
    return true;
  }
  const syncBills = [];
  bDraft.groups.forEach(g=>(g.items||[]).forEach(it=>{
    if(it._syncBill){ syncBills.push({ billKey: it.billKey || it.id, period: it.period }); delete it._syncBill; }
  }));
  const savedEx = JSON.parse(JSON.stringify(bDraft));
  const mo = Math.round(ypBudgetMonthlyTotal(savedEx) * 100) / 100;
  const wk = Math.round(ypBudgetWeeklyTotal(savedEx));
  const inc = typeof INC === 'function' ? INC() : ((typeof G !== 'undefined' && G && G.income) || {});
  if(typeof G !== 'undefined' && G){
    G.income = Object.assign({}, G.income || inc, {
      ex: savedEx,
      exp: mo,
      set: (G.income && G.income.set) || false,
      expSet: 1
    });
  }
  /* Clear bill setups for any deleted budget items (consistent with dates136 Delete Bill) */
  if(bDeletedBills.length && typeof ypBillsDeleteBudgetItem === 'function'){
    bDeletedBills.forEach(bk=>{
      try{ ypBillsDeleteBudgetItem(bk); }catch(e){}
    });
    bDeletedBills = [];
  }
  if(syncBills.length && typeof ypBillsGet === 'function'){
    syncBills.forEach(s=>{
      try{
        const b = ypBillsGet('exp:' + s.billKey);
        if(b){ delete b.amountUser; delete b.freqUser; b.freq = s.period === 'year' ? 'year' : 'week'; }
      }catch(e){}
    });
  }
  try{ if(typeof ypBillsSyncFromExpenses === 'function') ypBillsSyncFromExpenses(); }catch(e){}
  try{ if(typeof ypBillsSave === 'function') ypBillsSave(); }catch(e){}
  try{ if(typeof save === 'function') save(); }catch(e){}
  try{ if(typeof hud === 'function') hud(); }catch(e){}
  try{ if(typeof ypSyncRealBudget === 'function') ypSyncRealBudget(); }catch(e){}
  try{ if(typeof ypSyncFeed === 'function') ypSyncFeed(); }catch(e){}
  try{ if(typeof ypRefreshFinances === 'function') ypRefreshFinances(); }catch(e){}
  try{ if(typeof toast === 'function') toast('Budget saved: ' + bFmt(wk) + ' a week'); }catch(e){}

  const back = bFrom;
  bFrom = null;
  window.expFrom = null;
  const sheet = bEl('sheet');
  if(sheet) sheet.classList.remove('yp-budget-sheet');
  if(back === 'income' && typeof UI !== 'undefined' && UI.income) UI.income();
  else if(back === 'profile' && typeof UI !== 'undefined' && UI.money) UI.money();
  else if(typeof closeSheet === 'function') closeSheet();
  else if(typeof UI !== 'undefined' && UI.close) UI.close();
  return true;
}


function ypBudgetSyncTotalForNow(amount, period){
  if(!bDraft) return null;
  period = bPeriod(period);
  const amt = +amount;
  const has = isFinite(amt) && amt > 0;
  bDraft.groups = (bDraft.groups || []).filter(g => g && g.id !== TFN_ID);
  (bDraft.groups || []).forEach(g=>{
    if(g && Array.isArray(g.items)) g.items = g.items.filter(it => it && it.id !== TFN_ID && it.billKey !== TFN_ID);
  });
  if(has){
    bDraft.groups.unshift({
      id: TFN_ID,
      name: TFN_NAME,
      icon: 'dots',
      color: 'c-orange',
      custom: true,
      items: [{
        id: TFN_ID,
        billKey: TFN_ID,
        name: TFN_NAME,
        billName: TFN_NAME,
        icon: 'dots',
        amount: cleanNum(amt),
        period,
        custom: true
      }]
    });
  }
  window.expDraft = bDraft;
  window.__ypStartBudgetEx = JSON.parse(JSON.stringify(bDraft));
  return bDraft;
}

function ypBudgetLayoutStartCard(){
  if(!bInFlow) return;
  if((bStartSaved || bStartClosed) && !bStartEditing) return;
  const sheet = bEl('sheet');
  const doc = bDoc();
  if(!sheet || !doc.defaultView) return;
  if(doc.getElementById('s-expenses')?.classList.contains('yp-budget-editing')){
    sheet.style.height = '';
    sheet.style.maxHeight = '';
    return;
  }
  const vh = doc.defaultView.innerHeight || 0;
  const scrollEl = doc.getElementById('s-expenses') || doc.scrollingElement;
  const scrollY = (scrollEl && scrollEl.scrollTop) || 0;
  const topInDoc = sheet.getBoundingClientRect().top + scrollY;
  const h = Math.max(520, Math.round(vh - topInDoc - 8));
  sheet.style.height = h + 'px';
  sheet.style.maxHeight = h + 'px';
}

function ypBudgetInjectFlowCss(idoc){
  if(!idoc) return;
  if(typeof ypBudgetInjectCss === 'function') ypBudgetInjectCss();
  if(idoc.getElementById('yp-budget-flow-css')) return;
  const st = idoc.createElement('style');
  st.id = 'yp-budget-flow-css';
  st.textContent = [
    '.yp-card-head{position:sticky;top:0;left:auto;right:auto;z-index:3;display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center;margin:0 -22px 12px;padding:6px 8px;background:radial-gradient(120% 160% at 85% 0%,#1a6fff 0%,#0a3fb0 55%,#0b2545 100%);color:#fff;border-radius:24px 24px 0 0}',
    '.yp-card-head .yp-card-titles{grid-column:1/-1;grid-row:1;min-width:0;text-align:center;padding:0 44px}',
    '.yp-card-head h2{margin:0;color:#fff;font:700 16px/1.25 Inter,system-ui,sans-serif;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.yp-card-head .yp-x{grid-column:3;grid-row:1;justify-self:end;align-self:center;width:36px;height:36px;display:flex;align-items:center;justify-content:center;border:0;background:transparent;color:#fff;font:700 19px/1 Inter,system-ui,sans-serif;padding:0;cursor:pointer}',
    '.yp-card-head .yp-x:focus-visible{outline:3px solid #fff;outline-offset:2px}',
    '#sheet > .yp-card-head{margin:0 0 8px}',
    '#sheet.yp-budget-sheet > .yp-card-head{margin:0;flex:none}',
    '#sheetBody{flex:1 1 auto;min-height:0;padding:0;overflow:hidden;display:flex;flex-direction:column}',
    '#s-expenses.screen.on{height:100%;max-height:100%;min-height:0;overflow-x:hidden;overflow-y:auto;-webkit-overflow-scrolling:touch}',
    '#s-expenses #f-exp{padding-bottom:28px}',
    '#sheet.yp-budget-sheet.yp-b-in-flow{position:relative !important;left:auto !important;top:auto !important;right:auto !important;bottom:auto !important;transform:none !important;display:flex;flex-direction:column;overflow:hidden;width:100%;max-width:none;margin:10px 0 12px;z-index:auto;box-shadow:0 20px 50px rgba(0,0,0,.35);border-radius:24px;background:#eef1f6;min-height:520px}',
    /* The fixed sheet depends on this screen's size while the entrance animation transforms it. */
    "#s-expenses.screen.on.yp-budget-editing{background:#fff;overflow:hidden;height:100vh;height:100dvh;max-height:none;min-height:0;flex:none}",
    "#s-expenses.yp-budget-editing > :not(#f-exp),#s-expenses.yp-budget-editing #f-exp > :not(#sheet){display:none!important}",
    "#s-expenses.yp-budget-editing #f-exp{display:block;flex:1;margin:0;padding:calc(env(safe-area-inset-top,0px) + 16px) 12px calc(env(safe-area-inset-bottom,0px) + 16px);border-radius:0;background:#fff;box-shadow:none;min-height:0;height:100%;box-sizing:border-box;overflow:hidden}",
    "#s-expenses.yp-budget-editing #f-exp > #sheet.yp-budget-sheet.yp-b-in-flow{position:fixed!important;top:calc(env(safe-area-inset-top,0px) + 16px)!important;bottom:calc(env(safe-area-inset-bottom,0px) + 16px)!important;left:12px!important;right:12px!important;height:auto!important;max-height:none!important;min-height:0;margin:0;width:auto!important;z-index:20;box-sizing:border-box}",
  ].join('\n');
  (idoc.head || idoc.documentElement).appendChild(st);
}

function ypBudgetCloseStartHead(){
  /* X on the start-flow card must never unmount the form. If an item editor is open, go back to the list. */
  if(!bInFlow) return;
  const sheet = bEl('sheet');
  if(sheet && sheet.querySelector('.yp-b-back')){ renderBudgetList(); return; }
  if(!bDraft) return;
  bStartClosed = true;
  bStartEditing = false;
  ypBudgetRenderSavedSummary();
  const sc = bDoc().getElementById('s-expenses');
  if(sc) sc.scrollTop = 0;
}

function ypBudgetMountStartFlow(iframeWindow, opts){
  opts = opts || {};
  const idoc = iframeWindow && iframeWindow.document;
  if(!idoc) return false;
  const form = idoc.getElementById('f-exp');
  const tip = form && form.querySelector('p.tip');
  if(!form || !tip) return false;

  const expList = idoc.getElementById('exp-list');
  if(expList){ expList.hidden = true; expList.style.display = 'none'; }
  const flowTotal = form.querySelector('.total');
  if(flowTotal){ flowTotal.hidden = true; flowTotal.style.display = 'none'; }

  const already = (bInFlow && bRootDoc === idoc && bEl('sheet'));
  bRootDoc = idoc;
  bInFlow = true;
  if(opts.takeHomeWeekly != null && isFinite(+opts.takeHomeWeekly)) bTakeHomeOverride = +opts.takeHomeWeekly;
  else bTakeHomeOverride = 0;

  ypBudgetInjectFlowCss(idoc);

  let sheet = idoc.getElementById('sheet');
  if(!sheet){
    sheet = idoc.createElement('div');
    sheet.id = 'sheet';
    sheet.className = 'yp-budget-sheet yp-b-in-flow open';
    let head;
    if(typeof ypCardHeader === 'function'){
      head = ypCardHeader({ title:'Budget and Bills', id:'yp-sheet-x', onClose: ypBudgetCloseStartHead });
      if(head.ownerDocument !== idoc) head = idoc.adoptNode(head);
    }else{
      head = idoc.createElement('header');
      head.className = 'yp-card-head';
      head.innerHTML = '<div class="yp-card-titles"><h2>Budget and Bills</h2></div><button type="button" class="yp-x" id="yp-sheet-x" aria-label="Close">\u2715</button>';
      head.querySelector('.yp-x').addEventListener('click', ev=>{ ev.preventDefault(); ev.stopPropagation(); ypBudgetCloseStartHead(); });
    }
    const body = idoc.createElement('div');
    body.id = 'sheetBody';
    sheet.append(head, body);
    tip.parentNode.insertBefore(sheet, tip.nextSibling);
  }else{
    sheet.classList.add('yp-budget-sheet', 'yp-b-in-flow', 'open');
    sheet.hidden = false;
    sheet.style.display = '';
  }

  if(!already || !bDraft){
    const existing = opts.existingEx;
    if(existing && existing.v === 2 && Array.isArray(existing.groups)){
      bDraft = normalizeV2(JSON.parse(JSON.stringify(existing)));
      bOpenSet = new Set();
      bDeletedBills = [];
      bFrom = null;
      window.expDraft = bDraft;
    }else{
      expOpen();
    }
  }

  const amt = (typeof opts.getTotalForNow === 'function') ? opts.getTotalForNow() : opts.totalForNow;
  const freq = (typeof opts.getFreq === 'function') ? opts.getFreq() : opts.freq;
  ypBudgetSyncTotalForNow(amt, freq || 'week');
  /* Step 2 starts with its normal screen; only the player opens the full-screen editor. */
  if(!bStartSaved && !bStartEditing) bStartClosed = true;
  if((bStartSaved || bStartClosed) && !bStartEditing){ ypBudgetRenderSavedSummary(); return true; }
  ypBudgetStartStepParts(false);
  renderBudgetList();
  ypBudgetFocusStart(true);
  ypBudgetLayoutStartCard();

  if(!idoc.__ypBudgetLayoutBound){
    idoc.__ypBudgetLayoutBound = 1;
    const relayout = ()=>ypBudgetLayoutStartCard();
    idoc.defaultView.addEventListener('resize', relayout);
  }
  return true;
}

function ypBudgetClearStartFlow(){
  if(bRootDoc){
    const sc=bRootDoc.getElementById('s-expenses');
    if(sc)sc.classList.remove('yp-budget-editing');
  }
  bStartClosed = false;
  bStartSaved = false;
  bStartEditing = false;
  bRootDoc = null;
  bInFlow = false;
  bTakeHomeOverride = null;
}

function ypBudgetGetDraft(){
  return bDraft ? JSON.parse(JSON.stringify(bDraft)) : null;
}

window.YP_BUDGET_CATS = YP_BUDGET_CATS;
window.YP_BUDGET_ICONS = ICON_PATHS;
window.ypBudgetSvg = svgTag;
window.ypBudgetMigrateEx = ypBudgetMigrateEx;
window.ypBudgetEnsureEx = ypBudgetEnsureEx;
window.ypBudgetItemWeekly = ypBudgetItemWeekly;
window.ypBudgetGroupWeekly = ypBudgetGroupWeekly;
window.ypBudgetWeeklyTotal = ypBudgetWeeklyTotal;
window.ypBudgetMonthlyTotal = ypBudgetMonthlyTotal;
window.ypBudgetActiveItems = ypBudgetActiveItems;
window.ypBudgetIsSavingsGroup = ypBudgetIsSavingsGroup;
window.ypBudgetSummaryHtml = ypBudgetSummaryHtml;
window.ypBudgetSummaryCard = ypBudgetSummaryCard;
window.ypBudgetSummarySlices = summarySlices;
window.ypBudgetTakeHomeWeekly = takeHomeWeekly;
window.ypBudgetRender = renderBudgetList;
window.ypBudgetMountList = ypBudgetMountList;
window.ypFeedFocusForm = ypFeedFocusForm;
window.ypBudgetConfirmDelete = bConfirmDelete;
window.ypBudgetGroupsHtml = ypBudgetGroupsHtml;
window.expOpen = expOpen;
window.ypBudgetOpenBill = ypBudgetOpenBill;
window.ypBudgetPeriodLabel = B_PERIOD_LABEL;
window.ypBudgetInjectCss = ypBudgetInjectCss; /* dates158: the onboarding income card reuses these row and sheet styles */
window.ypOpenDateCal = ypOpenDateCal;
window.ypCloseDateCal = ypCloseDateCal;
window.ypBindDateField = ypBindDateField;
window.bNextPaymentFrom = bNextPaymentFrom;
window.ypFmtShortDate = bFmtShortDate;
window.expRender = renderBudgetList;
window.expSave = expSave;
window.expTotal = function(d){
  const target = d || bDraft;
  if(!target) return 0;
  if(target.v === 2) return ypBudgetWeeklyTotal(target);
  /* Legacy callers expecting expTotal in d.freq */
  const f = FREQ_Y[target.freq] && target.freq !== 'year' ? target.freq : 'week';
  return ypBudgetWeeklyTotal(target) * 52 / FREQ_Y[f];
};
window.expMonthly = function(d){
  const target = d || bDraft;
  if(!target) return 0;
  return ypBudgetMonthlyTotal(target);
};

window.ypBudgetSyncTotalForNow = ypBudgetSyncTotalForNow;
window.ypBudgetMountStartFlow = ypBudgetMountStartFlow;
window.ypBudgetClearStartFlow = ypBudgetClearStartFlow;
window.ypBudgetGetDraft = ypBudgetGetDraft;
window.ypBudgetLayoutStartCard = ypBudgetLayoutStartCard;
window.ypBudgetSetTakeHomeOverride = function(n){ bTakeHomeOverride = (n == null || !isFinite(+n)) ? null : +n; };
})();
