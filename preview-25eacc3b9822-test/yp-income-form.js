/* Shared Real Life Income form styles and take-home summary markup.
 * Used by the in-game Real Life Income modal so it matches the
 * start-of-game Choose Your Income step. Figures come from ypPayCalc. */
(function (root) {
  'use strict';

  const CSS = `
/* Shared Choose Your Income / Real Life Income fields.
   Tokens and rules are the start-of-game form's, scoped to .inc-fields so
   both screens stay identical and in-game sheet styles cannot leak. */
.inc-fields{
  --blue:#0a3a8c;--blue2:#1557c0;--navy:#0b2545;--txt:#14213d;--mute:#5a6780;
  --line:#dfe5ef;--field:#f4f7fb;--err:#b45618;
  font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  color:var(--txt);
  -webkit-font-smoothing:antialiased;
}
/* Same heading as start-of-game Choose Your Income (.sheet h2 + margin-bottom:16px). */
.inc-fields > h2,
.inc-fields #h-income{
  margin:0 0 4px;font-size:24px;font-weight:700;line-height:normal;
  font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  text-align:center;letter-spacing:-.4px;color:#14213d;
}
.inc-fields .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.inc-fields .field{margin-bottom:14px}
.inc-fields .inc-k{margin:0 0 6px;font:700 13px/1.3 Inter,system-ui,sans-serif;color:#3d4a63;text-align:center;letter-spacing:.02em}
.inc-fields .inc-exact{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:10px 0 0;padding:14px 16px;background:var(--field);border:1.5px solid var(--line);border-radius:16px}
.inc-fields .inc-exact[hidden]{display:none}
.inc-fields .inc-exact-lab{font:700 15px/1.3 Inter,system-ui,sans-serif;color:var(--txt)}
.inc-fields .inc-exact-amt{font:700 15px/1.3 Inter,system-ui,sans-serif;color:var(--txt);white-space:nowrap;font-variant-numeric:tabular-nums;letter-spacing:-.2px}

.inc-fields .msg{font-size:13px;margin:6px 4px 0;color:var(--mute);min-height:0;font-weight:400;text-align:left}
.inc-fields .field.bad .msg{color:var(--err);font-weight:600}
.inc-fields .selw{position:relative}
.inc-fields .selw::after{content:"";position:absolute;right:20px;top:28px;width:10px;height:10px;border-right:2.5px solid var(--blue);border-bottom:2.5px solid var(--blue);transform:translateY(-50%) rotate(45deg);pointer-events:none}
.inc-fields .selw select{width:100%;min-height:56px;-webkit-appearance:none;appearance:none;border:1.5px solid var(--line);border-radius:16px;background:var(--field);padding:0 48px 0 18px;font:600 17px Inter,system-ui,sans-serif;color:var(--txt);cursor:pointer}
.inc-fields .selw select:invalid,
.inc-fields .selw select.ph{color:#8a95a8;font-weight:500}
.inc-fields .selw select:focus{outline:none;border-color:var(--blue2);box-shadow:0 0 0 4px rgba(21,87,192,.15);background:#fff}
.inc-fields .selw select.band-native{position:absolute!important;width:1px!important;height:1px!important;min-height:0!important;padding:0!important;margin:-1px!important;overflow:hidden!important;clip:rect(0 0 0 0)!important;white-space:nowrap;border:0!important;pointer-events:none!important}
.inc-fields .band-btn{display:flex;align-items:center;width:100%;min-height:56px;height:auto;border:1.5px solid var(--line);border-radius:16px;background:var(--field);padding:0 48px 0 18px;font:600 17px Inter,system-ui,sans-serif;color:var(--txt);text-align:left;cursor:pointer;box-sizing:border-box;box-shadow:none}
.inc-fields .band-btn.ph{color:#8a95a8;font-weight:500}
.inc-fields .band-btn:focus,
.inc-fields .band-btn:focus-visible{outline:none;border-color:var(--blue2);box-shadow:0 0 0 4px rgba(21,87,192,.15);background:#fff}
.inc-fields .band-list{position:absolute;left:0;right:0;top:62px;z-index:40;max-height:min(300px,57.5vh);overflow:auto;background:#fff;border:1.5px solid var(--line);border-radius:16px;box-shadow:0 16px 40px rgba(11,37,69,.18);padding:6px}
.inc-fields .band-opt{display:flex;align-items:center;width:100%;min-height:44px;border:0;border-radius:12px;background:#fff;color:var(--txt);text-align:left;padding:8px 14px;font:600 16px Inter,system-ui,sans-serif;cursor:pointer}
.inc-fields .band-opt.on,
.inc-fields .band-opt:focus,
.inc-fields .band-opt:focus-visible,
.inc-fields .band-opt[aria-selected=true]{background:#e7f0ff;color:var(--blue);outline:none}
.inc-fields .ctl{position:relative;display:flex;align-items:center;background:var(--field);border:1.5px solid var(--line);border-radius:16px;min-height:54px;transition:border-color .2s,box-shadow .2s;box-sizing:border-box}
.inc-fields .ctl:focus-within{border-color:var(--blue2);box-shadow:0 0 0 4px rgba(21,87,192,.15);background:#fff}
.inc-fields .ctl.money .cur{margin:0 6px 0 16px;font-weight:700;color:var(--mute);flex:none}
.inc-fields .ctl input,
.inc-fields .ctl input[type=text],
.inc-fields .ctl input[type=number]{
  flex:1!important;min-width:0!important;width:auto!important;height:auto!important;min-height:0!important;
  border:0!important;border-radius:0!important;background:none!important;background-color:transparent!important;
  box-shadow:none!important;outline:none!important;
  font:400 16px Inter,system-ui,sans-serif!important;color:var(--txt)!important;
  padding:14px 14px 14px 0!important;margin:0!important;
  -webkit-appearance:none!important;appearance:none!important;box-sizing:border-box!important;
}
.inc-fields .ctl input::placeholder{color:#8a95a8;font-weight:400}
.inc-fields .ctl input:focus-visible{outline:none}
.inc-fields .field.bad .ctl{border-color:var(--err);background:#fff6f5}
.inc-fields .seg{display:grid;grid-template-columns:repeat(3,1fr);background:var(--field);border:1.5px solid var(--line);border-radius:999px;padding:4px;margin:0 0 16px;gap:0}
.inc-fields .seg button{flex:none;min-height:44px;border:0;border-radius:999px;background:none;font-weight:600;font-size:15px;font-family:inherit;color:var(--mute);cursor:pointer;box-shadow:none;padding:0;white-space:nowrap}
.inc-fields .seg button[aria-checked=true],
.inc-fields .seg button.on{background:var(--blue);color:#fff;box-shadow:0 4px 10px rgba(10,58,140,.25)}
.inc-fields .conv,
.inc-fields #inc_conv,
.inc-fields #inc-conv{background:var(--field);border-radius:14px;padding:10px 14px;font-size:13.5px;font-weight:400;color:var(--mute);line-height:1.6;margin:-4px 0 16px}
.inc-fields .conv b,
.inc-fields #inc_conv b,
.inc-fields #inc-conv b{color:var(--txt);font-weight:700}
/* Host sheet layout only (not field styles): give .inc-fields the same
   24px inset / 390px-phone width as the start-of-game .sheet. */
#sheet.yp-income-sheet{width:100%;max-width:none}
#sheet.yp-income-sheet #sheetBody{padding:28px 24px 24px}
.inc-fields .reveal{animation:none}

/* Start-of-game Choose Your Income section styles, scoped to the in-game
   income sheet so headings, hints, dividers and Calculate Pay Here match. */
:is(#sheet.yp-income-sheet, #yp-money-income) .inc-fields .inc-k{
  font-size:20px;font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  font-weight:700;letter-spacing:-.4px
}
:is(#sheet.yp-income-sheet, #yp-money-income) #h-pay,
:is(#sheet.yp-income-sheet, #yp-money-income) #h-cs,
:is(#sheet.yp-income-sheet, #yp-money-income) #h-oth{padding-top:12px}
:is(#sheet.yp-income-sheet, #yp-money-income) #inc-pay-rule,
:is(#sheet.yp-income-sheet, #yp-money-income) #inc-cs-rule,
:is(#sheet.yp-income-sheet, #yp-money-income) #inc-oth-rule,
:is(#sheet.yp-income-sheet, #yp-money-income) #inc-total-rule{
  display:block;height:1px;background:var(--line);margin:16px 0 0;padding:0;border:0;font-size:0;gap:0
}
:is(#sheet.yp-income-sheet, #yp-money-income) #inc-pay-rule::before,
:is(#sheet.yp-income-sheet, #yp-money-income) #inc-pay-rule::after,
:is(#sheet.yp-income-sheet, #yp-money-income) #inc-cs-rule::before,
:is(#sheet.yp-income-sheet, #yp-money-income) #inc-cs-rule::after,
:is(#sheet.yp-income-sheet, #yp-money-income) #inc-oth-rule::before,
:is(#sheet.yp-income-sheet, #yp-money-income) #inc-oth-rule::after,
:is(#sheet.yp-income-sheet, #yp-money-income) #inc-total-rule::before,
:is(#sheet.yp-income-sheet, #yp-money-income) #inc-total-rule::after{content:none;display:none}
`;

  function injectCss() {
    if (document.getElementById('yp-income-form-css')) return;
    const s = document.createElement('style');
    s.id = 'yp-income-form-css';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function dollars(n) { return Math.round(Math.abs(+n || 0)); }

  /* Real-life yearly gross: the typed Gross Salary (stored as exactPay, inside its band).
     A save from before typed pay has no exactPay, so the middle of its band is used. */
  function bandGross(inc) {
    inc = inc || (typeof INC === 'function' && INC()) || {};
    if (!Number.isInteger(inc.band)) return 0;
    const bands = (typeof PAY_BANDS !== 'undefined' && PAY_BANDS) || [];
    const b = bands[inc.band];
    const mid = typeof bandMid === 'function' ? Math.max(0, +bandMid(inc.band) || 0) : (b ? (b[0] + b[1]) / 2 : 0);
    const exact = +inc.exactPay;
    if (exact > 0 && b && exact >= b[0] && exact <= b[1]) return exact;
    return mid;
  }

  function figures(yearlyGross) {
    const empty = { weekly: 0, fortnightly: 0, monthly: 0, yearly: 0, calc: null };
    if (typeof ypPayCalc !== 'function') return empty;
    const c = ypPayCalc({ yearlyGross: Math.max(0, +yearlyGross || 0) });
    if (!c) return empty;
    return {
      weekly: dollars(c.weekly.takeHome),
      fortnightly: dollars(c.fortnightly.takeHome),
      monthly: dollars(c.monthly.takeHome),
      yearly: dollars(c.takeHome),
      calc: c
    };
  }

  const VIEW_ALIAS = { week: 'weekly', fortnight: 'fortnightly', month: 'monthly', year: 'yearly', annually: 'yearly', annual: 'yearly' };
  const VIEW_LBL = { weekly: 'a week', fortnightly: 'a fortnight', monthly: 'a month' };

  function moneyText(n) {
    if (typeof fmt === 'function') return fmt(n);
    return '$' + dollars(n).toLocaleString('en-AU');
  }

  function convHTML(yearlyGross, view, opts) {
    opts = opts || {};
    const F = figures(yearlyGross);
    const v = VIEW_ALIAS[view] || view || 'weekly';
    const gross = Math.max(0, +yearlyGross || 0);
    const others = ['weekly', 'fortnightly', 'monthly'].filter(k => k !== v)
      .map(k => moneyText(F[k]) + ' ' + VIEW_LBL[k]).join(' · ');
    const extra = opts.extraHTML ? opts.extraHTML : '';
    return 'Your take-home pay is about <b id="inc_per" data-yp-th="' + v + '" data-yp-th-weekly="' + F.weekly + '" data-yp-th-fortnightly="' + F.fortnightly + '" data-yp-th-monthly="' + F.monthly + '" data-yp-th-yearly="' + F.yearly + '">' + moneyText(F[v] || 0) + ' ' + (VIEW_LBL[v] || '') + '</b><br>' +
      others + ' · ' + moneyText(F.yearly) + ' a year<br><small>This is what lands in your account after tax and Medicare. Pay before tax: ' + moneyText(gross) + ' a year.</small>' + extra;
  }

  /* Take-home line from the shared weekly income (Real Week / Reality Check), not salary-band only. */
  function sharedConvHTML(weekly, view, opts) {
    opts = opts || {};
    weekly = Math.round(Math.abs(+weekly || 0));
    const grossIn = Math.max(0, +((opts && opts.yearlyGross) || 0));
    const engine = grossIn > 0 ? figures(grossIn) : null;
    const F = engine && engine.yearly
      ? { weekly: engine.weekly, fortnightly: engine.fortnightly, monthly: engine.monthly, yearly: engine.yearly }
      : { weekly: weekly, fortnightly: weekly * 2, monthly: Math.round(weekly * 52 / 12), yearly: weekly * 52 };
    if (engine && engine.yearly) {
      const extraWk = weekly - (engine.weekly || 0);
      if (extraWk > 0) {
        F.weekly += extraWk;
        F.fortnightly += extraWk * 2;
        F.monthly += Math.round(extraWk * 52 / 12);
        F.yearly += extraWk * 52;
      }
    }
    const v = VIEW_ALIAS[view] || view || 'weekly';
    const others = ['weekly', 'fortnightly', 'monthly'].filter(k => k !== v)
      .map(k => moneyText(F[k]) + ' ' + VIEW_LBL[k]).join(' · ');
    const gross = Math.max(0, +opts.yearlyGross || 0);
    let fine = 'This is what lands in your account after tax and Medicare.';
    if (gross > 0) {
      fine += ' Pay before tax: ' + moneyText(gross) + ' a year.';
    }
    return 'Your take-home pay is about <b id="inc_per" data-yp-th="' + v + '" data-yp-th-weekly="' + F.weekly + '" data-yp-th-fortnightly="' + F.fortnightly + '" data-yp-th-monthly="' + F.monthly + '" data-yp-th-yearly="' + F.yearly + '">' + moneyText(F[v] || 0) + ' ' + (VIEW_LBL[v] || '') + '</b><br>' +
      others + ' · ' + moneyText(F.yearly) + ' a year<br><small>' + fine + '</small>' + (opts.extraHTML ? opts.extraHTML : '');
  }

  /* dates158: one weekly-equivalent for money that repeats (Weekly, Fortnightly, Monthly, Quarterly, Every 6 Months, Yearly).
     Same maths as Budget and Bills (toWeekNum), rounded to cents. */
  const INCOME_PER_YEAR = { week: 52, weekly: 52, fortnight: 26, fortnightly: 26, month: 12, monthly: 12, quarter: 4, sixmonths: 2, year: 1, yearly: 1, annual: 1 };
  function incomeWeekly(amount, freq) {
    const a = +amount || 0;
    if (!(a > 0)) return 0;
    return Math.round(a * (INCOME_PER_YEAR[freq] || 52) / 52 * 100) / 100;
  }

  /* Push the shared engine into the start-of-game iframe so Choose Your Income
     and the in-game modal cannot drift. */
  function shareCalc(win) {
    if (!win) return;
    try {
      const doc = win.document;
      if (doc && !doc.getElementById('yp-income-form-css')) {
        const s = doc.createElement('style');
        s.id = 'yp-income-form-css';
        s.textContent = CSS;
        (doc.head || doc.documentElement).appendChild(s);
      }
    } catch (e) {}
    if (typeof ypPayCalc === 'function') win.ypPayCalc = ypPayCalc;
    win.ypRealBandGross = bandGross;
    win.ypIncomeFigures = figures;
    win.ypIncomeWeekly = incomeWeekly;
    win.netYear = function (g) { return figures(g).yearly; };
    win.bandIncome = function (band, f) {
      if (!band) return 0;
      const mid = band.mid != null ? +band.mid : ((+band.min || 0) + (+band.max || 0)) / 2;
      const F = figures(mid);
      const key = VIEW_ALIAS[f] || f;
      return F[key] || 0;
    };
  }


  function fieldsHTML(opts) {
    opts = opts || {};
    const view = opts.view || 'weekly';
    const gross = opts.gross == null ? '' : String(opts.gross).replace(/[^0-9.]/g, '');
    const seg = ['weekly', 'fortnightly', 'monthly'].map(k =>
      '<button type="button" role="radio" data-v="' + k + '" aria-checked="' + (k === view ? 'true' : 'false') + '" onclick="incView(\'' + k + '\')">' + (k[0].toUpperCase() + k.slice(1)) + '</button>'
    ).join('');
    const title = opts.title ? ('<h2 id="h-income" style="margin-bottom:16px">' + opts.title + '</h2>') : '';
    return (
      '<div class="inc-fields">' + title +
      '<div class="field" id="fd-gross"><div class="inc-k" id="h-gross">Gross Salary</div><label for="inc_gross" class="sr">Gross Salary Per Year Before Tax</label>' +
      '<div class="ctl money"><span class="cur">$</span><input id="inc_gross" type="text" inputmode="decimal" autocomplete="off" placeholder="0" aria-describedby="m-gross" value="' + gross + '" oninput="incLive()"></div>' +
      '<p class="msg" id="m-gross">Enter your yearly pay before tax, up to $200,000. We then work out your take-home pay.</p>' +
      '<div class="or" id="inc-pay-rule" aria-hidden="true"></div></div>' +
      '<div class="field" id="fd-pay">' +
      '<div class="inc-k" id="h-pay">Government Payments</div>' +
      '<p class="msg" id="m-pay">Choose any entitled payments you receive and how often.</p>' +
      '<div class="ypb" id="pay-wrap" role="group" aria-labelledby="h-pay"></div>' +
      '<div class="or" id="inc-cs-rule" aria-hidden="true"></div></div>' +
      '<div class="field" id="fd-cs">' +
      '<div class="inc-k" id="h-cs">Child Support Received</div>' +
      '<p class="msg" id="m-cs">Enter any child support you receive and how often.</p>' +
      '<div class="ypb" id="cs-wrap" role="group" aria-labelledby="h-cs"></div>' +
      '<div class="or" id="inc-oth-rule" aria-hidden="true"></div></div>' +
      '<div class="field" id="fd-oth">' +
      '<div class="inc-k" id="h-oth">Other Income</div>' +
      '<p class="msg" id="m-oth">Add any other income you receive and how often.</p>' +
      '<div class="ypb" id="oth-wrap" role="group" aria-labelledby="h-oth"></div>' +
      '<div class="or" id="inc-total-rule" aria-hidden="true"></div></div>' +
      '<div class="reveal" id="inc-more">' +
      '<div class="seg" id="inc_view" role="radiogroup" aria-label="Show pay per">' + seg + '</div>' +
      '<div class="conv" id="inc_conv" aria-live="polite"></div>' +
      '</div></div>'
    );
  }

  injectCss();

  if (typeof ypPayCalc === 'function') {
    ypPayCalc.figures = figures;
    ypPayCalc.convHTML = convHTML;
  }
  function rowWk(x) {
    if (!x) return 0;
    return incomeWeekly(x.amount, x.freq);
  }

  function payCatalog() {
    return (typeof INCOME_PAYMENTS !== 'undefined' && INCOME_PAYMENTS) || [];
  }

  function payRec(amount) {
    return { amount: Math.max(0, Math.round((+amount || 0) * 100) / 100), freq: 'week', dueDate: '', remind: false, leads: ['week'] };
  }

  function migrateChildSupportRow(inc, rows) {
    if (!rows || rows.cs) return;
    let amount = 0, freq = 'week', dueDate = '', remind = false, leads = ['week'];
    try {
      const ent = typeof ypChildSupportEntry === 'function' ? ypChildSupportEntry(inc) : null;
      if (ent && +ent.amount > 0) { amount = +ent.amount; freq = ent.freq || 'week'; }
    } catch (e) {}
    if (!(amount > 0) && +inc.childSupportAmt > 0) { amount = +inc.childSupportAmt; freq = inc.childSupportFreq || 'week'; }
    if (!(amount > 0) && +inc.childSupport > 0) { amount = +inc.childSupport; freq = 'week'; }
    if (!(amount > 0)) return;
    try {
      const it = typeof ypBillsGet === 'function' && (ypBillsGet('inc:child-support') || ypBillsGet('child-support'));
      if (it) {
        dueDate = it.dueDate || '';
        remind = !!it.remind;
        leads = Array.isArray(it.leads) && it.leads.length ? it.leads.slice() : (it.lead ? [it.lead] : ['week']);
      }
    } catch (e) {}
    rows.cs = { amount: Math.round(amount * 100) / 100, freq: freq || 'week', dueDate, remind, leads };
  }

  function ypIncomeEnsurePayRows(inc) {
    inc = inc && typeof inc === 'object' ? inc : {};
    if (inc.rows && inc.rows.pay && typeof inc.rows.pay === 'object' && !Array.isArray(inc.rows.pay)) {
      inc.rows.own = Array.isArray(inc.rows.own) ? inc.rows.own : [];
      inc.rows.oth = Array.isArray(inc.rows.oth) ? inc.rows.oth : [];
      inc.rows.open = inc.rows.open && typeof inc.rows.open === 'object' ? inc.rows.open : {};
      inc.rows.seq = +inc.rows.seq || 0;
      if (inc.rows.cs === undefined) inc.rows.cs = null;
      migrateChildSupportRow(inc, inc.rows);
      return inc.rows;
    }
    const rows = { pay: {}, cs: null, own: [], oth: [], seq: 0, open: {} };
    const pays = Array.isArray(inc.payments) ? inc.payments : [];
    const payAmt = (inc.payAmt && typeof inc.payAmt === 'object' && !Array.isArray(inc.payAmt)) ? inc.payAmt : {};
    const title = (s) => (typeof incPayTitle === 'function' ? incPayTitle(s) : String(s || ''));
    const catOf = (id) => (typeof incomePayCat === 'function' ? incomePayCat(id) : payCatalog().find(p => p.id === id));
    pays.forEach(p => {
      const id = p && (p.id != null ? String(p.id) : (typeof p === 'string' ? p : ''));
      if (!id || id === 'child-support') return;
      const cat = catOf(id);
      const raw = payAmt[id] != null ? +payAmt[id] : (p && p.week != null ? +p.week : (cat ? cat.week : 0));
      const week = isFinite(raw) && raw >= 0 ? raw : (cat ? cat.week : 0);
      if (!(week > 0) && !cat) return;
      const rec = payRec(week > 0 ? week : (cat ? cat.week : 0));
      if (cat) rows.pay[id] = rec;
      else {
        rec.id = id;
        rec.name = title((p && p.label) || id);
        rows.own.push(rec);
        const m = String(id).match(/^(?:own|oth)-(\d+)$/);
        if (m) rows.seq = Math.max(rows.seq, +m[1]);
      }
    });
    migrateChildSupportRow(inc, rows);
    inc.rows = rows;
    return rows;
  }

  function ypIncomePayList(rows) {
    if (!rows) return [];
    const title = (s) => (typeof incPayTitle === 'function' ? incPayTitle(s) : String(s || ''));
    const out = [];
    payCatalog().forEach(p => {
      const x = rows.pay && rows.pay[p.id];
      if (x) {
        const week = Math.min(5e4, rowWk(x));
        if (week > 0) out.push({ id: p.id, kind: p.kind === 'main' ? 'main' : 'extra', label: title(p.label), week });
      }
    });
    (rows.own || []).concat(rows.oth || []).forEach(x => {
      if (!x || !x.id) return;
      const week = Math.min(5e4, rowWk(x));
      if (week > 0) out.push({ id: x.id, kind: 'extra', label: String(x.name || x.id), week });
    });
    return out;
  }

  function ypIncomePaySync(inc) {
    inc = inc && typeof inc === 'object' ? inc : {};
    const rows = ypIncomeEnsurePayRows(inc);
    const payments = ypIncomePayList(rows);
    const payAmt = {};
    payments.forEach(p => { payAmt[p.id] = p.week; });
    if (rows.cs && +rows.cs.amount > 0) {
      inc.childSupportAmt = Math.round(+rows.cs.amount * 100) / 100;
      inc.childSupportFreq = rows.cs.freq || 'week';
      inc.childSupport = Math.min(5e4, rowWk(rows.cs));
    } else {
      inc.childSupportAmt = 0;
      inc.childSupport = 0;
    }
    const cs = Math.max(0, +inc.childSupport || 0);
    inc.rows = rows;
    inc.payments = payments;
    inc.payAmt = payAmt;
    inc.week = Math.max(0, Math.round((payments.reduce((s, p) => s + p.week, 0) + cs) * 100) / 100);
    return inc;
  }

  function ypIncomePayReminderRows(inc) {
    inc = inc && typeof inc === 'object' ? inc : {};
    const rows = inc.rows || {};
    const out = [];
    const title = (s) => (typeof incPayTitle === 'function' ? incPayTitle(s) : String(s || ''));
    const add = (id, name, x) => {
      if (x && (x.remind || x.dueDate)) out.push({ id, name, amount: x.amount, freq: x.freq, dueDate: x.dueDate || '', remind: !!x.remind, leads: (x.leads || []).slice() });
    };
    payCatalog().forEach(p => add(p.id, title(p.label), rows.pay && rows.pay[p.id]));
    (rows.own || []).concat(rows.oth || []).forEach(x => { if (x) add(x.id, x.name, x); });
    if (rows.cs) add('child-support', 'Child Support', rows.cs);
    else {
      try {
        const it = (typeof ypBillsGet === 'function' && (ypBillsGet('inc:child-support') || ypBillsGet('child-support'))) || null;
        if (it && (it.remind || it.dueDate)) add('child-support', it.name || 'Child Support', it);
      } catch (e) {}
    }
    return out;
  }

  /* The start-of-game Choose Your Income payment rows and edit sheet, used in-game too. */
  function ypIncomePayClose(now) {
    try { if (typeof ypCloseDateCal === 'function') ypCloseDateCal(document); } catch (_) {}
    const h = document.getElementById('ypb-host');
    if (!h) return;
    const sh = h.querySelector('.yp-b-edit'), sc = h.querySelector('.yp-b-scrim');
    const done = () => { h.hidden = true; h.innerHTML = ''; };
    if (now || !sh) { done(); return; }
    sh.classList.remove('on');
    if (sc) sc.classList.remove('on');
    setTimeout(done, 200);
  }

  /* Shared by the full Real Life Income screen (rows + slide-up sheet) and the Income Streams feed card (inline form). */
  const PAY_CHOICES = ['week', 'fortnight', 'month', 'quarter', 'year'];
  const PAY_LEADS = { week: 'A Week Before', '3days': '3 Days Before', day: '1 Day Before' };
  /* Type picker entries that are not in the payment catalogue. */
  const PAY_OTHER = { own: 'Other Government Payment', cs: 'Child Support', oth: 'Other Income' };
  const CHEV = '<svg class="yp-b-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  const PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  const BELL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg>';
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const escH = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const payLbl = () => (typeof ypBudgetPeriodLabel !== 'undefined' && ypBudgetPeriodLabel) || { week: 'Weekly', fortnight: 'Fortnightly', month: 'Monthly', quarter: 'Quarterly', sixmonths: 'Every 6 Months', year: 'Yearly' };
  const icon = k => { try { return ypBudgetSvg(k); } catch (_) { return ''; } };
  const pIso = iso => { const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? new Date(+m[1], +m[2] - 1, +m[3], 12) : null; };
  const today = () => { try { return ypBrisbaneYmd(Date.now()); } catch (_) { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); } };
  const dueText = iso => { const d = pIso(iso), t = pIso(today()); if (!d || !t) return ''; const n = Math.round((d - t) / 864e5); if (n === 0) return 'Coming In Today'; if (n > 0 && n < 7) return 'Coming In ' + DAYS[d.getDay()]; return 'Coming In ' + d.getDate() + ' ' + MONTHS[d.getMonth()]; };
  const fmt0 = n => '$' + Math.round(+n || 0).toLocaleString('en-AU');
  const parseMoney = t => { t = String(t).replace(/[$,\s]/g, ''); if (t === '') return { v: null }; if (!/^-?\d*\.?\d{0,2}$/.test(t) || t === '.' || t === '-') return { e: 'Numbers only, like 450 or 89.50.' }; const v = +t; if (v < 0) return { e: "Amounts can't be less than $0." }; return { v }; };
  const tc = s => (typeof incPayTitle === 'function' ? incPayTitle(s) : String(s || ''));
  const payCat = id => payCatalog().find(p => p.id === id);

  function payCss() {
    if (document.getElementById('ypb-css')) return true;
    let b = '', n = '';
    try {
      ypBudgetInjectCss();
      ypBillsInjectCss();
      b = document.getElementById('yp-budget-css').textContent;
      n = document.getElementById('yp-bills-css').textContent;
    } catch (_) { return false; }
    const rules = (src, keep) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/:is\(#sheet\.yp-budget-sheet, \.yp-b-feed-form\)/g, '#sheet.yp-budget-sheet').replace(/([^{}]+)\{([^{}]*)\}/g, (m, sel, body) => {
      const parts = sel.split(',').map(s => s.trim()).filter(s => s && keep(s)).map(s => s.replace(/^#sheet\.yp-budget-sheet\s+/, '.ypb '));
      return parts.length ? parts.join(',') + '{' + body + '}' : '';
    });
    const bad = /#sheetBody|#exp_tot|\.yp-card-head|\.yp-b-back|\.yp-b-scroll|^#sheet\.yp-budget-sheet$|^\.yp-b-(sum|pie|leg|sw|hint|seg|conv|btn-delete|foot|edit-lead)/;
    const st = document.createElement('style');
    st.id = 'ypb-css';
    /* Same host and row rules as the start-of-game component; z-index 80 sits above the in-game #sheet (60). */
    st.textContent = rules(b, s => !bad.test(s)) + rules(n, s => /yp-bill-date|yp-bill-freq-select/.test(s) && !/#yp-bill/.test(s)) +
      '\n#ypb-host{position:fixed;inset:0;z-index:80}\n#ypb-host[hidden]{display:none}\n.ypb .yp-b-group{margin:8px 0 0}\n.ypb .yp-b-item{width:100%}\n.ypb .yp-b-item,.ypb button.yp-b-row,.ypb .yp-b-add-in,.ypb .yp-b-items > button.yp-b-row:first-child{border-top:0;border-bottom:0}';
    document.head.appendChild(st);
    return true;
  }


  function payHost() {
    let h = document.getElementById('ypb-host');
    if (!h) {
      h = document.createElement('div');
      h.id = 'ypb-host';
      h.className = 'ypb';
      h.hidden = true;
      document.body.appendChild(h);
    }
    return h;
  }

  /* Type picker: catalogue payments not already received (one row each), plus the free-named kinds. cur stays listed. */
  function payTypes(r, cur) {
    const out = payCatalog().filter(p => !r.pay[p.id] || cur === 'pay:' + p.id).map(p => ['pay:' + p.id, tc(p.label)]);
    out.push(['own', PAY_OTHER.own]);
    if (!r.cs || cur === 'cs') out.push(['cs', PAY_OTHER.cs]);
    out.push(['oth', PAY_OTHER.oth]);
    return out;
  }

  /* One payment editor. key: 'pay:<id>', 'cs', 'own:<id>', 'oth:<id>', 'oth:default', or 'new:pay' / 'new:own' / 'new:oth' to add.
     inline = { el, done(saved) } builds it inside a Money feed form (.yp-b-feed-form) instead of the slide-up sheet; after runs once a sheet save lands. */
  function ypIncomePayEdit(key, inline, after) {
    if (typeof G === 'undefined' || !G) return;
    if (inline) { try { ypBudgetInjectCss(); ypBillsInjectCss(); } catch (_) {} }
    else if (!payCss()) return;
    G.income = G.income && typeof G.income === 'object' ? G.income : {};
    const r = ypIncomeEnsurePayRows(G.income), LBL = payLbl();
    let kind, id = '', x = null, isAdd = false;
    if (key.indexOf('new:') === 0) { kind = key.slice(4); isAdd = true; }
    else { const i = key.indexOf(':'); kind = i < 0 ? key : key.slice(0, i); id = i < 0 ? '' : key.slice(i + 1); }
    if (kind === 'pay') {
      if (isAdd) { const free = payCatalog().find(p => !r.pay[p.id]); if (free) id = free.id; else kind = 'own'; }
      else if (!payCat(id)) return;
      x = kind === 'pay' ? (r.pay[id] || null) : null;
    } else if (kind === 'cs') x = r.cs || null;
    else if (kind === 'own' || kind === 'oth') {
      if (id === 'default') isAdd = true;
      x = isAdd ? null : ((r[kind] || []).find(q => q.id === id) || null);
      if (!isAdd && !x) return;
    } else return;
    const needName = t => t === 'own' || t === 'oth';
    const typeName = t => t.indexOf('pay:') === 0 ? tc((payCat(t.slice(4)) || {}).label) : PAY_OTHER[t];
    const catAmt = t => { const c = t.indexOf('pay:') === 0 && payCat(t.slice(4)); return c ? String(c.week) : ''; };
    let type = kind === 'pay' ? 'pay:' + id : kind;
    const types = payTypes(r, type);
    const title = x ? 'Edit ' + (needName(type) ? x.name : typeName(type)) : (isAdd ? 'Add Income' : 'Add ' + typeName(type));
    let repeat = x ? x.freq : 'week', remind = !!(x && x.remind), leadSet = x && x.leads && x.leads.length ? x.leads.slice() : ['week'];
    let amtTouched = !!x;
    const amt0 = x ? (+x.amount > 0 ? String(Math.round(x.amount * 100) / 100) : '') : catAmt(type);
    const choices = PAY_CHOICES.slice(); if (repeat === 'sixmonths') choices.splice(4, 0, 'sixmonths');
    const delLabel = x ? (kind === 'pay' || kind === 'cs' ? 'Not Received' : 'Delete Item') : '';
    const menu = (idp, label, attr, cur, opts) => '<div class="yp-b-field yp-b-rep-field"><label id="' + idp + '-lab" for="' + idp + '">' + label + '</label><button type="button" class="yp-bill-freq-select" id="' + idp + '" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="' + idp + '-lab" aria-controls="' + idp + '-list">' + escH((opts.find(o => o[0] === cur) || opts[0])[1]) + '</button><div class="yp-b-rep-menu" id="' + idp + '-list" role="listbox" aria-labelledby="' + idp + '-lab" hidden>' + opts.map(o => '<button type="button" class="yp-b-rep-opt" role="option" ' + attr + '="' + escH(o[0]) + '" aria-selected="' + (o[0] === cur) + '">' + escH(o[1]) + '</button>').join('') + '</div></div>';
    const fields = menu('yp-inc-type', 'Type', 'data-type', type, types) +
      '<div class="yp-b-field" id="yp-inc-name-field"' + (needName(type) ? '' : ' style="display:none"') + '><label for="yp-inc-name">Name</label><input class="yp-b-input" id="yp-inc-name" type="text" autocomplete="off" maxlength="80" placeholder="e.g. Side Job" value="' + escH(x && x.name ? x.name : '') + '"></div>' +
      '<div class="yp-b-pair"><div class="yp-b-field"><label for="yp-inc-amt">Amount</label><div class="yp-b-money"><span class="cur">$</span><input id="yp-inc-amt" type="text" inputmode="decimal" autocomplete="off" placeholder="0" value="' + escH(amt0) + '"></div></div>' +
      '<div class="yp-b-field"><label for="yp-inc-date-btn">Next Payment</label><div class="yp-bill-date-wrap yp-b-date"><input type="hidden" id="yp-inc-date" value="' + escH(x && pIso(x.dueDate) ? (typeof bNextPaymentFrom === 'function' ? bNextPaymentFrom(x.dueDate, repeat) : x.dueDate) : '') + '"><button type="button" class="yp-b-date-btn" id="yp-inc-date-btn" aria-haspopup="dialog" aria-label="Next Payment"><span class="yp-b-date-txt">Not Set</span></button></div></div></div>' +
      menu('yp-inc-rep', 'Repeat', 'data-rep', repeat, choices.map(k => [k, LBL[k]])) +
      '<div class="yp-b-remind"><span class="yp-b-remind-lab" id="yp-inc-remind-lab">Remind Me</span><button type="button" class="switch' + (remind ? ' on' : '') + '" id="yp-inc-remind" aria-labelledby="yp-inc-remind-lab" aria-pressed="' + remind + '"></button></div>' +
      '<div class="yp-b-chips yp-b-leads" id="yp-inc-leads" role="group" aria-label="Remind Me When"' + (remind ? '' : ' hidden') + '>' + Object.keys(PAY_LEADS).map(k => '<button type="button" class="yp-b-chip" data-lead="' + k + '" aria-pressed="' + (leadSet.indexOf(k) >= 0) + '">' + PAY_LEADS[k] + '</button>').join('') + '</div>' +
      '<p class="yp-b-err" id="yp-inc-err" role="alert"></p><button class="yp-b-cta" id="yp-inc-item-save" type="button">Save</button>' + (delLabel ? '<button class="yp-b-del-link" id="yp-inc-item-del" type="button">' + delLabel + '</button>' : '');
    let sh, scrim = null;
    if (inline) {
      sh = inline.el;
      sh.innerHTML = '<h3 class="yp-own-head-label">' + escH(title) + '</h3>' + fields + '<a href="#" class="yp-link yp-b-feed-cancel">Cancel</a>';
      sh.querySelector('.yp-b-feed-cancel').addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); inline.done(false); });
    } else {
      const h = payHost();
      h.innerHTML = '';
      h.hidden = false;
      scrim = document.createElement('div'); scrim.className = 'yp-b-scrim'; scrim.id = 'yp-b-scrim';
      sh = document.createElement('div'); sh.className = 'yp-b-edit'; sh.id = 'yp-b-edit'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-labelledby', 'yp-b-edit-title');
      sh.innerHTML = '<span class="yp-b-handle" aria-hidden="true"></span><h3 class="yp-b-edit-title" id="yp-b-edit-title">' + escH(title) + '</h3>' + fields;
      h.append(scrim, sh);
      try { ypSheetFollowKeyboard(sh); } catch (_) {}
      requestAnimationFrame(() => { scrim.classList.add('on'); sh.classList.add('on'); });
      scrim.addEventListener('click', () => ypIncomePayClose());
      sh.addEventListener('keydown', e => { if (e.key === 'Escape') { if (document.getElementById('yp-cal-scrim')) return; ypIncomePayClose(); } });
    }
    const q = s => sh.querySelector(s), nameField = q('#yp-inc-name-field'), nameIn = q('#yp-inc-name'), amtIn = q('#yp-inc-amt'), dateIn = q('#yp-inc-date'), dateBtn = q('#yp-inc-date-btn'), errEl = q('#yp-inc-err'), sw = q('#yp-inc-remind'), leadsEl = q('#yp-inc-leads');
    try { ypBindDateField({ dateIn, dateWrap: q('.yp-b-date'), dateBtn, errEl, minToday: true, host: inline ? (inline.calHost || document.body) : payHost() }); } catch (_) {}
    amtIn.addEventListener('input', () => { amtTouched = true; errEl.textContent = ''; });
    nameIn.addEventListener('input', () => { errEl.textContent = ''; });
    /* Type and Repeat share the custom dropdown: one open at a time, a long list scrolls to the picked row and opens upward when it would run off the screen. */
    const closers = [];
    const bindMenu = (btnId, attr, pick) => {
      const btn = q('#' + btnId), list = q('#' + btnId + '-list');
      const close = () => { if (list.hidden) return; list.hidden = true; btn.setAttribute('aria-expanded', 'false'); sh.classList.remove('yp-b-rep-open'); };
      btn.addEventListener('click', e => {
        e.stopPropagation();
        if (!list.hidden) { close(); return; }
        closers.forEach(c => c());
        list.hidden = false; btn.setAttribute('aria-expanded', 'true'); sh.classList.add('yp-b-rep-open');
        list.style.top = list.style.bottom = list.style.marginTop = list.style.marginBottom = '';
        if (list.getBoundingClientRect().bottom > window.innerHeight - 8 && btn.getBoundingClientRect().top > list.offsetHeight + 8) { list.style.top = 'auto'; list.style.bottom = '100%'; list.style.marginTop = '0'; list.style.marginBottom = '4px'; }
        const on = list.querySelector('[aria-selected=true]'); if (on) list.scrollTop = Math.max(0, on.offsetTop - 4);
      });
      list.querySelectorAll('[' + attr + ']').forEach(o => o.addEventListener('click', e => {
        e.stopPropagation();
        btn.textContent = o.textContent;
        list.querySelectorAll('[' + attr + ']').forEach(z => z.setAttribute('aria-selected', String(z === o)));
        errEl.textContent = '';
        close();
        pick(o.getAttribute(attr));
      }));
      closers.push(close);
    };
    bindMenu('yp-inc-type', 'data-type', v => { type = v; nameField.style.display = needName(v) ? '' : 'none'; if (!amtTouched) amtIn.value = catAmt(v); });
    bindMenu('yp-inc-rep', 'data-rep', v => { repeat = v; });
    sh.addEventListener('pointerdown', e => { if (!e.target.closest('.yp-b-rep-field')) closers.forEach(c => c()); });
    sw.addEventListener('click', () => { remind = !remind; sw.classList.toggle('on', remind); sw.setAttribute('aria-pressed', String(remind)); leadsEl.hidden = !remind; errEl.textContent = ''; });
    sh.querySelectorAll('[data-lead]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.lead, i = leadSet.indexOf(k); if (i >= 0) leadSet.splice(i, 1); else leadSet.push(k); b.setAttribute('aria-pressed', String(i < 0)); errEl.textContent = ''; }));
    const drop = () => {
      if (kind === 'pay') delete r.pay[id];
      else if (kind === 'cs') r.cs = null;
      else { const arr = r[kind] || []; const i = arr.indexOf(x); if (i >= 0) arr.splice(i, 1); }
    };
    const commit = () => {
      ypIncomePaySync(G.income);
      try { if (typeof ypIncomeRemindersSet === 'function') ypIncomeRemindersSet(ypIncomePayReminderRows(G.income)); } catch (e) {}
      try { if (typeof ypBorrowView === 'function') ypBorrowView.cache = null; } catch (e) {}
      if (typeof save === 'function') save();
      if (inline) { inline.done(true); return; }
      ypIncomePayClose();
      if (after) after();
      try { if (typeof incLive === 'function') incLive(); } catch (e) {}
      try { const f = document.getElementById('yp-feed'); if (f && typeof ypSyncFeed === 'function') { f.dataset.key = ''; ypSyncFeed(); } } catch (e) {}
    };
    q('#yp-inc-item-save').addEventListener('click', () => {
      const nm = needName(type) ? String(nameIn.value || '').trim() : '';
      if (needName(type) && !nm) { errEl.textContent = 'Enter a name for this income.'; nameIn.focus(); return; }
      const m = parseMoney(amtIn.value);
      if (m.e) { errEl.textContent = m.e; amtIn.focus(); return; }
      if (!(m.v > 0)) { errEl.textContent = 'Enter an amount above $0.'; amtIn.focus(); return; }
      if (rowWk({ amount: m.v, freq: repeat }) > 5e4) { errEl.textContent = "That's over $50,000 a week. Check the number."; amtIn.focus(); return; }
      const dueDate = pIso(dateIn.value) ? dateIn.value : '';
      if (dueDate && typeof bToday === 'function' && dueDate < bToday()) { errEl.textContent = 'Next Payment can’t be before today.'; (dateBtn || dateIn).focus(); return; }
      if (remind && !dueDate) { errEl.textContent = 'Set the Next Payment date to get a reminder.'; (dateBtn || dateIn).focus(); return; }
      const leadKeys = Object.keys(PAY_LEADS).filter(k => leadSet.indexOf(k) >= 0);
      if (remind && !leadKeys.length) { errEl.textContent = 'Pick at least one time to be reminded.'; return; }
      const rec = { amount: Math.round(m.v * 100) / 100, freq: repeat, dueDate, remind, leads: leadKeys.length ? leadKeys : ['week'] };
      /* A changed type moves the payment to its new place; an unchanged named one keeps its id and spot. */
      const inPlace = x && type === kind && needName(type);
      if (x && !inPlace) drop();
      if (type.indexOf('pay:') === 0) r.pay[type.slice(4)] = rec;
      else if (type === 'cs') r.cs = rec;
      else {
        rec.name = tc(nm);
        const arr = r[type] = r[type] || [];
        if (inPlace) { rec.id = x.id; arr[arr.indexOf(x)] = rec; }
        else { rec.id = type + '-' + (++r.seq); arr.push(rec); }
      }
      commit();
    });
    const del = q('#yp-inc-item-del');
    if (del) del.addEventListener('click', () => {
      /* In the feed it asks first, the same way a Budget item is deleted. */
      if (inline && typeof ypBudgetConfirmDelete === 'function') ypBudgetConfirmDelete(() => { drop(); commit(); }, { el: sh, cancel: () => ypIncomePayEdit(key, inline, after) });
      else { drop(); commit(); }
    });
    setTimeout(() => { try { (isAdd && needName(type) ? nameIn : amtIn).focus({ preventScroll: true }); } catch (_) {} }, 220);
  }

  function ypIncomePayMount() {
    const wrap = document.getElementById('pay-wrap');
    if (!wrap || typeof G === 'undefined' || !G) return;
    G.income = Object.assign({}, G.income || {});
    const LBL = payLbl();
    const R = () => ypIncomeEnsurePayRows(G.income);
    const PAYMENTS = payCatalog();
    const css = payCss;

    function sub(x) {
      return x && x.remind && pIso(x.dueDate) ? '<small class="yp-b-due">' + BELL + '<span>' + escH(dueText(x.dueDate)) + '</span></small>' : '';
    }
    function row(key, name, ic, col, x, preset) {
      const on = !!x, a = on ? x.amount : 0, f = on ? x.freq : 'week';
      return '<button class="yp-b-item yp-b-row" type="button" data-k="' + escH(key) + '" aria-label="Edit ' + escH(name) + '"><span class="yp-b-iico ' + col + (on ? '' : ' zero') + '">' + icon(ic) + '</span><span class="yp-b-copy"><strong>' + escH(name) + '</strong>' + sub(x) + '</span><span class="yp-b-amt"><span class="yp-b-pill' + (on && a > 0 ? '' : ' zero') + '">' + fmt0(a) + '</span><small>' + (on ? escH(LBL[f] || 'Weekly') : 'Not Received') + '</small></span></button>';
    }
    function group(id, title, total, rows, add, received) {
      const open = !title || R().open[id];
      const on = received != null ? !!received : total > 0;
      return '<div class="yp-b-group ' + (open ? 'open' : 'closed') + '" data-gid="' + id + '">' + (title ? '<button class="yp-b-group-h" type="button" data-toggle="' + id + '" aria-expanded="' + (open ? 'true' : 'false') + '"><h3 class="yp-b-gtitle">' + escH(title) + '</h3><span class="yp-b-amt"><span class="yp-b-pill' + (on && total > 0 ? '' : ' zero') + '">' + fmt0(total) + '</span><small>' + (on ? escH(LBL.week || 'Weekly') : 'Not Received') + '</small></span>' + CHEV + '</button>' : '') + '<div class="yp-b-items">' + rows + (add ? '<button class="yp-b-add-in" type="button" data-add="' + add + '"><span class="yp-b-plus">' + PLUS + '</span>Add Item</button>' : '') + '</div></div>';
    }
    function paint() {
      if (!css()) return;
      const r = R();
      const pw = document.getElementById('pay-wrap'), cw = document.getElementById('cs-wrap'), ow = document.getElementById('oth-wrap');
      if (pw) {
        const payRows = PAYMENTS.map(p => row('pay:' + p.id, tc(p.label), 'doc', 'c-blue', r.pay[p.id], p)).join('');
        const ownRows = (r.own || []).map(x => row('own:' + x.id, x.name, 'doc', 'c-blue', x)).join('');
        const tot = PAYMENTS.reduce((s, p) => s + (r.pay[p.id] ? rowWk(r.pay[p.id]) : 0), 0) + (r.own || []).reduce((s, x) => s + rowWk(x), 0);
        const payOn = PAYMENTS.some(p => r.pay[p.id]) || (r.own || []).length > 0;
        pw.innerHTML = group('pay', 'Select Payments', tot, payRows + ownRows, 'own', payOn);
      }
      if (cw) cw.innerHTML = group('cs', '', 0, row('cs', 'Child Support', 'kids', 'c-blue', r.cs), '');
      if (ow) {
        const items = r.oth || [];
        const first = items.length ? row('oth:' + items[0].id, items[0].name, 'case', 'c-blue', items[0]) : row('oth:default', 'Other Income', 'case', 'c-blue', null);
        const more = items.slice(1).map(x => row('oth:' + x.id, x.name, 'case', 'c-blue', x)).join('');
        ow.innerHTML = group('oth', '', 0, first + more, 'oth');
      }
      [pw, cw, ow].forEach(w => {
        if (!w) return;
        w.querySelectorAll('[data-toggle]').forEach(b => b.onclick = () => { const id = b.dataset.toggle; r.open[id] = !r.open[id]; paint(); });
        w.querySelectorAll('.yp-b-row').forEach(b => b.onclick = () => ypIncomePayEdit(b.dataset.k, null, paint));
        w.querySelectorAll('[data-add]').forEach(b => b.onclick = () => ypIncomePayEdit('new:' + b.dataset.add, null, paint));
      });
    }

    paint();
  }

  root.ypRealBandGross = bandGross;
  root.ypIncomeFigures = figures;
  root.ypIncomeWeekly = incomeWeekly;
  root.ypIncomeConvHTML = convHTML;
  root.ypIncomeSharedConvHTML = sharedConvHTML;
  root.ypIncomeFieldsHTML = fieldsHTML;
  root.ypFlowShareCalc = shareCalc;
  root.ypIncomeEnsurePayRows = ypIncomeEnsurePayRows;
  root.ypIncomePayList = ypIncomePayList;
  root.ypIncomePaySync = ypIncomePaySync;
  root.ypIncomePayReminderRows = ypIncomePayReminderRows;
  root.ypIncomePayClose = ypIncomePayClose;
  root.ypIncomePayMount = ypIncomePayMount;
  root.ypIncomePayEdit = ypIncomePayEdit;
})(typeof window !== 'undefined' ? window : this);
