/* Your Plot settings: every value the admin dashboard can change.
   Each default is the exact value that used to be written in the code (src = where it was). The player app reads them with ypCfg(key).
   Changes made in the admin dashboard are saved on that device in localStorage yp.settings.v1 and used the next time the app loads.
   To publish changes for every player, put them in YP_CONFIG_PUBLISHED below (the dashboard's Download Settings button gives the exact text). */
const YP_CONFIG_GROUPS=["Property Prices", "Rent", "Interest Rates And Lending", "Income And Pay", "Bills And Costs", "Market Events", "Vehicles", "Timing"];
const YP_CONFIG=[
  {key:"capRate",group:"Property Prices",label:"Commercial Yield",unit:"rate",def:0.07,src:"index.html:1822"},
  {key:"longRunGrowth",group:"Property Prices",label:"Long Run Price Growth A Year",unit:"rate",def:0.06,src:"index.html:1822"},
  {key:"homeMedianRef",group:"Property Prices",label:"Reference Median House Price",unit:"$",def:528000,src:"map-preview.js:153"},
  {key:"homeFiveInland",group:"Property Prices",label:"Five Bedroom House Price (Inland)",unit:"$",def:750000,src:"map-preview.js:153"},
  {key:"bedRatio.1",group:"Property Prices",label:"1 Bedroom Price Factor",unit:"times",def:0.72,src:"map-preview.js:153"},
  {key:"bedRatio.2",group:"Property Prices",label:"2 Bedroom Price Factor",unit:"times",def:0.85,src:"map-preview.js:153"},
  {key:"bedRatio.3",group:"Property Prices",label:"3 Bedroom Price Factor",unit:"times",def:1,src:"map-preview.js:153"},
  {key:"bedRatio.4",group:"Property Prices",label:"4 Bedroom Price Factor",unit:"times",def:1.2,src:"map-preview.js:153"},
  {key:"water.saleNear",group:"Property Prices",label:"Near The Water Price Factor",unit:"times",def:1.35,src:"map-preview.js:155"},
  {key:"water.saleBeach",group:"Property Prices",label:"Beachfront Price Factor",unit:"times",def:2,src:"map-preview.js:155"},
  {key:"pmFee",group:"Rent",label:"Property Manager Fee",unit:"rate",def:0.075,src:"index.html:1820"},
  {key:"pmFeeComm",group:"Rent",label:"Property Manager Fee, Commercial",unit:"rate",def:0.05,src:"index.html:1820"},
  {key:"lettingWeeks",group:"Rent",label:"Letting Fee",unit:"weeks of rent",def:1,src:"index.html:1820"},
  {key:"vacancyWks",group:"Rent",label:"Vacant Weeks Allowed A Year",unit:"weeks",def:2,src:"index.html:2247"},
  {key:"noHomeBoard",group:"Rent",label:"Board When No Home",unit:"$ a week",def:200,src:"index.html:2936"},
  {key:"homeRentRef",group:"Rent",label:"Reference Weekly Rent",unit:"$ a week",def:460,src:"map-preview.js:153"},
  {key:"water.rentNear",group:"Rent",label:"Near The Water Rent Factor",unit:"times",def:1.15,src:"map-preview.js:155"},
  {key:"water.rentBeach",group:"Rent",label:"Beachfront Rent Factor",unit:"times",def:1.35,src:"map-preview.js:155"},
  {key:"rateIP",group:"Interest Rates And Lending",label:"Investor Rate, Principal And Interest",unit:"rate",def:0.0672,src:"index.html:1819"},
  {key:"rateIO",group:"Interest Rates And Lending",label:"Investor Rate, Interest Only",unit:"rate",def:0.0714,src:"index.html:1819"},
  {key:"termY",group:"Interest Rates And Lending",label:"Loan Term (Investment Engine)",unit:"years",def:30,src:"index.html:1819"},
  {key:"constrLVR",group:"Interest Rates And Lending",label:"Most A Construction Loan Covers",unit:"rate",def:0.8,src:"index.html:1823"},
  {key:"bank.buffer",group:"Interest Rates And Lending",label:"Serviceability Buffer",unit:"rate",def:.03,src:"index.html:2503"},
  {key:"bank.rentShade",group:"Interest Rates And Lending",label:"Rent Income Counted",unit:"rate",def:.8,src:"index.html:2503"},
  {key:"bank.bizShade",group:"Interest Rates And Lending",label:"Business Income Counted",unit:"rate",def:.6,src:"index.html:2503"},
  {key:"bank.dti",group:"Interest Rates And Lending",label:"Most Debt To Income",unit:"times income",def:6,src:"index.html:2503"},
  {key:"bank.termY",group:"Interest Rates And Lending",label:"Home Loan Term",unit:"years",def:30,src:"index.html:2503"},
  {key:"lmiDuty",group:"Interest Rates And Lending",label:"Duty On Mortgage Insurance",unit:"rate",def:.09,src:"index.html:2279"},
  {key:"lender.hl.min",group:"Interest Rates And Lending",label:"Harbourline Mutual Minimum Deposit",unit:"rate",def:.05,src:"index.html:2270"},
  {key:"lender.hl.cMin",group:"Interest Rates And Lending",label:"Harbourline Mutual Minimum Deposit, Commercial",unit:"rate",def:.10,src:"index.html:2270"},
  {key:"lender.sc.min",group:"Interest Rates And Lending",label:"Sandstone Credit Union Minimum Deposit",unit:"rate",def:.10,src:"index.html:2271"},
  {key:"lender.sc.cMin",group:"Interest Rates And Lending",label:"Sandstone Credit Union Minimum Deposit, Commercial",unit:"rate",def:.15,src:"index.html:2271"},
  {key:"lender.ib.min",group:"Interest Rates And Lending",label:"Ironbark Savings Bank Minimum Deposit",unit:"rate",def:.20,src:"index.html:2272"},
  {key:"lender.ib.cMin",group:"Interest Rates And Lending",label:"Ironbark Savings Bank Minimum Deposit, Commercial",unit:"rate",def:.20,src:"index.html:2272"},
  {key:"startingCash",group:"Income And Pay",label:"Starting Cash",unit:"$",def:30000,src:"index.html:1803"},
  {key:"superRate",group:"Income And Pay",label:"Super Guarantee",unit:"rate",def:0.12,src:"index.html:1822"},
  {key:"commission",group:"Bills And Costs",label:"Agent Sale Commission",unit:"rate",def:0.025,src:"index.html:1821"},
  {key:"marketing",group:"Bills And Costs",label:"Sale Marketing Cost",unit:"$",def:2000,src:"index.html:1821"},
  {key:"aucMarketing",group:"Bills And Costs",label:"Auction Marketing Cost",unit:"$",def:1900,src:"index.html:1821"},
  {key:"auctioneer",group:"Bills And Costs",label:"Auctioneer Fee",unit:"$",def:700,src:"index.html:1821"},
  {key:"legal",group:"Bills And Costs",label:"Conveyancing Cost",unit:"$",def:1800,src:"index.html:1821"},
  {key:"demolish",group:"Bills And Costs",label:"Demolition Cost",unit:"$",def:25000,src:"index.html:1823"},
  {key:"councilRatesYr",group:"Bills And Costs",label:"Council Rates A Year",unit:"$",def:3300,src:"index.html:2239"},
  {key:"neg.floorMin",group:"Market Events",label:"Lowest Price A Seller Accepts (Low)",unit:"rate",def:0.92,src:"map-preview.js:889"},
  {key:"neg.floorMax",group:"Market Events",label:"Lowest Price A Seller Accepts (High)",unit:"rate",def:1.00,src:"map-preview.js:889"},
  {key:"neg.lowball",group:"Market Events",label:"Offer Seen As Too Low",unit:"rate",def:0.80,src:"map-preview.js:889"},
  {key:"neg.maxRounds",group:"Market Events",label:"Most Counter Offer Rounds",unit:"rounds",def:4,src:"map-preview.js:889"},
  {key:"neg.stepMin",group:"Market Events",label:"Seller Counter Step (Low)",unit:"rate",def:0.30,src:"map-preview.js:889"},
  {key:"neg.stepMax",group:"Market Events",label:"Seller Counter Step (High)",unit:"rate",def:0.70,src:"map-preview.js:889"},
  {key:"neg.cooldownDays",group:"Market Events",label:"Days Before A New Offer",unit:"days",def:1,src:"map-preview.js:889"},
  {key:"neg.roundTo",group:"Market Events",label:"Prices Rounded To",unit:"$",def:1000,src:"map-preview.js:889"},
  {key:"market.offerWeeks",group:"Market Events",label:"Weeks An Offer Stays Open",unit:"weeks",def:2,src:"player-market.js:3"},
  {key:"market.settleWeeks",group:"Market Events",label:"Weeks To Settle A Sale",unit:"weeks",def:4,src:"player-market.js:4"},
  {key:"market.counterRounds",group:"Market Events",label:"Most Buyer Counter Rounds",unit:"rounds",def:4,src:"player-market.js:5"},
  {key:"car.rate",group:"Vehicles",label:"Car Loan Rate",unit:"rate",def:0.09,src:"car-yard.js:131"},
  {key:"car.minDeposit",group:"Vehicles",label:"Car Loan Minimum Deposit",unit:"rate",def:0.10,src:"car-yard.js:133"},
  {key:"car.maxAgeAtEnd",group:"Vehicles",label:"Oldest Car Age At Loan End",unit:"years",def:15,src:"car-yard.js:134"},
  {key:"offlineCapWeeks",group:"Timing",label:"Most Weeks Caught Up While Away",unit:"weeks",def:26,src:"index.html:1818"},
  {key:"daWeeks",group:"Timing",label:"Building Approval Wait",unit:"weeks",def:7,src:"index.html:1823"},
  {key:"rentApplyRealMs",group:"Timing",label:"Rental Application Wait",unit:"ms",def:30000,src:"map-preview.js:331"}
];
const YP_CONFIG_PUBLISHED={};
const YP_CONFIG_KEY='yp.settings.v1';
function ypCfgLocal(){try{const o=JSON.parse(localStorage.getItem(YP_CONFIG_KEY)||'null');if(o&&o.v===1&&o.values&&typeof o.values==='object')return o.values;}catch(e){}return {};}
function ypCfgDef(key){const d=YP_CONFIG.find(x=>x.key===key);if(!d)throw new Error('Unknown setting '+key);return d;}
function ypCfgOk(v){return typeof v==='number'&&Number.isFinite(v)&&v>=0;}
function ypCfg(key){const d=ypCfgDef(key);const l=ypCfgLocal();if(ypCfgOk(l[key]))return l[key];if(ypCfgOk(YP_CONFIG_PUBLISHED[key]))return YP_CONFIG_PUBLISHED[key];return d.def;}
/* values: {key:number}; a value equal to the default is dropped. Returns the saved changes. */
function ypCfgSave(values){const out={};Object.keys(values||{}).forEach(k=>{const d=ypCfgDef(k);const v=+values[k];if(ypCfgOk(v)&&v!==d.def)out[k]=v;});try{localStorage.setItem(YP_CONFIG_KEY,JSON.stringify({v:1,values:out}));}catch(e){return null;}return out;}
/* For the admin dashboard: each setting with its value now. */
function ypCfgList(){return YP_CONFIG.map(d=>Object.assign({},d,{value:ypCfg(d.key),changed:ypCfg(d.key)!==d.def}));}
function ypCfgGroups(){return YP_CONFIG_GROUPS.slice();}
