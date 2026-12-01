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
#sheet.yp-income-sheet .inc-fields .inc-k{
  font-size:20px;font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  font-weight:700;letter-spacing:-.4px
}
#sheet.yp-income-sheet #h-pay,
#sheet.yp-income-sheet #h-cs,
#sheet.yp-income-sheet #h-oth{padding-top:12px}
#sheet.yp-income-sheet #inc-pay-rule,
#sheet.yp-income-sheet #inc-cs-rule,
#sheet.yp-income-sheet #inc-oth-rule,
#sheet.yp-income-sheet #inc-total-rule{
  display:block;height:1px;background:var(--line);margin:16px 0 0;padding:0;border:0;font-size:0;gap:0
}
#sheet.yp-income-sheet #inc-pay-rule::before,
#sheet.yp-income-sheet #inc-pay-rule::after,
#sheet.yp-income-sheet #inc-cs-rule::before,
#sheet.yp-income-sheet #inc-cs-rule::after,
#sheet.yp-income-sheet #inc-oth-rule::before,
#sheet.yp-income-sheet #inc-oth-rule::after,
#sheet.yp-income-sheet #inc-total-rule::before,
#sheet.yp-income-sheet #inc-total-rule::after{content:none;display:none}
#sheet.yp-income-sheet #inc-paycalc.btn.primary,
#sheet.yp-income-sheet .inc-fields .btn.primary.compact{
  display:flex;align-items:center;justify-content:center;gap:10px;
  width:fit-content;min-height:46px;padding:10px 22px;margin:12px auto 0;
  font-weight:600;font-size:18px;box-shadow:none;border-radius:999px;border:0;
  background:linear-gradient(135deg,#b8410a,#b8410a);color:#fff;cursor:pointer;
  text-decoration:none;box-sizing:border-box
}
`;

  function injectCss() {
    if (document.getElementById('yp-income-form-css')) return;
    const s = document.createElement('style');
    s.id = 'yp-income-form-css';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function dollars(n) { return Math.round(Math.abs(+n || 0)); }

  /* Real-life yearly gross is always the MIDDLE of the chosen band.
     Exact pay lives only in the Pay Calculator and must not feed other screens. */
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
    const midNote = opts.midNote ? ' (the middle of your band)' : '';
    const gross = Math.max(0, +yearlyGross || 0);
    const others = ['weekly', 'fortnightly', 'monthly'].filter(k => k !== v)
      .map(k => moneyText(F[k]) + ' ' + VIEW_LBL[k]).join(' · ');
    const extra = opts.extraHTML ? opts.extraHTML : '';
    return 'Your take-home pay is about <b id="inc_per" data-yp-th="' + v + '" data-yp-th-weekly="' + F.weekly + '" data-yp-th-fortnightly="' + F.fortnightly + '" data-yp-th-monthly="' + F.monthly + '" data-yp-th-yearly="' + F.yearly + '">' + moneyText(F[v] || 0) + ' ' + (VIEW_LBL[v] || '') + '</b><br>' +
      others + ' · ' + moneyText(F.yearly) + ' a year<br><small>This is what lands in your account after tax and Medicare. Pay before tax: ' + moneyText(gross) + ' a year' + midNote + '.</small>' + extra;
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
      fine += ' Pay before tax: ' + moneyText(gross) + ' a year' + (opts.midNote ? ' (the middle of your band)' : '') + '.';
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
    const band = opts.band;
    const view = opts.view || 'weekly';
    const bands = opts.bands || (typeof PAY_BANDS !== 'undefined' ? PAY_BANDS : []);
    const labelOf = opts.bandLabel || (typeof bandLabel === 'function' ? bandLabel : (k => {
      const b = bands[k];
      return b ? ('$' + b[0].toLocaleString() + ' – $' + b[1].toLocaleString()) : '';
    }));
    const hasBand = Number.isInteger(band) && bands[band];
    const optsHtml = '<option value=""' + (hasBand ? '' : ' selected') + '>Select your income</option>' +
      bands.map((b, k) => '<option value="' + k + '"' + (hasBand && k === band ? ' selected' : '') + '>' + labelOf(k) + '</option>').join('');
    const seg = ['weekly', 'fortnightly', 'monthly'].map(k =>
      '<button type="button" role="radio" data-v="' + k + '" aria-checked="' + (k === view ? 'true' : 'false') + '" onclick="incView(\'' + k + '\')">' + (k[0].toUpperCase() + k.slice(1)) + '</button>'
    ).join('');
    const title = opts.title ? ('<h2 id="h-income" style="margin-bottom:16px">' + opts.title + '</h2>') : '';
    return (
      '<div class="inc-fields">' + title +
      '<div class="field" id="fd-band"><div class="inc-k" id="h-band">Yearly Pay</div><label for="inc_band" class="sr">Yearly Pay Before Tax</label>' +
      '<div class="selw"><select id="inc_band" aria-describedby="m-band" onchange="incLive()">' + optsHtml + '</select></div>' +
      '<div class="inc-exact" id="inc_exact_row" hidden><span class="inc-exact-lab">Exact Pay</span><span class="inc-exact-amt" id="inc_exact_amt"></span></div>' +
      '<p class="msg" id="m-band">Pick the band your yearly pay (before tax) falls in. We then work out your take-home pay. <b>OR</b></p>' +
      '<button type="button" class="btn primary compact" id="inc-paycalc" onclick="typeof ypPayCalcOpen===\'function\'&&ypPayCalcOpen()">Calculate Pay Here</button>' +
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

  function mountBand(sel) {
    if (!sel || !sel.parentElement || sel.dataset.ypBandMounted) return;
    const wrap = sel.parentElement;
    sel.classList.add('band-native');
    sel.setAttribute('aria-hidden', 'true');
    sel.tabIndex = -1;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'inc_band_btn';
    btn.className = 'band-btn ph';
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', 'inc_band_list');
    btn.setAttribute('aria-describedby', 'm-band');
    btn.setAttribute('aria-label', 'Yearly Pay');
    const list = document.createElement('div');
    list.id = 'inc_band_list';
    list.className = 'band-list';
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', 'Yearly Pay');
    list.hidden = true;
    wrap.append(btn, list);
    sel.dataset.ypBandMounted = '1';
    let active = -1;
    const opts = () => [...sel.options].filter(o => o.value !== '');
    const chosen = () => sel.value !== '' && sel.selectedIndex >= 0 && !sel.options[sel.selectedIndex].disabled;
    function paint() {
      btn.textContent = chosen() ? sel.selectedOptions[0].textContent : 'Select your income';
      btn.classList.toggle('ph', !chosen());
      list.replaceChildren();
      opts().forEach(o => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'band-opt';
        b.id = 'inc_band_opt_' + o.value;
        b.dataset.value = o.value;
        b.textContent = o.textContent;
        b.setAttribute('role', 'option');
        b.setAttribute('aria-selected', sel.value === o.value ? 'true' : 'false');
        b.tabIndex = -1;
        b.addEventListener('click', () => choose(o.value));
        list.appendChild(b);
      });
    }
    function mark() {
      [...list.children].forEach((el, i) => {
        el.classList.toggle('on', i === active);
        el.tabIndex = i === active ? 0 : -1;
      });
      if (list.children[active]) btn.setAttribute('aria-activedescendant', list.children[active].id);
    }
    function openList(focus) {
      paint();
      list.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
      const cur = opts().findIndex(o => o.value === sel.value);
      active = cur >= 0 ? cur : 0;
      mark();
      if (focus && list.children[active]) list.children[active].focus();
    }
    function closeList(back) {
      list.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
      btn.removeAttribute('aria-activedescendant');
      active = -1;
      if (back) btn.focus();
    }
    function choose(value) {
      sel.value = String(value);
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      paint();
      closeList(true);
    }
    btn.addEventListener('click', () => list.hidden ? openList(true) : closeList(true));
    document.addEventListener('pointerdown', e => { if (!wrap.contains(e.target)) closeList(false); });
    sel.addEventListener('change', paint);
    paint();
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

  function ypIncomePayMount() {
    const wrap = document.getElementById('pay-wrap');
    if (!wrap || typeof G === 'undefined' || !G) return;
    G.income = Object.assign({}, G.income || {});
    const escH = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const LBL = (typeof ypBudgetPeriodLabel !== 'undefined' && ypBudgetPeriodLabel) || { week: 'Weekly', fortnight: 'Fortnightly', month: 'Monthly', quarter: 'Quarterly', sixmonths: 'Every 6 Months', year: 'Yearly' };
    const CHOICES = ['week', 'fortnight', 'month', 'quarter', 'year'];
    const LEADS = { week: 'A Week Before', '3days': '3 Days Before', day: '1 Day Before' };
    const CHEV = '<svg class="yp-b-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    const PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
    const BELL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg>';
    const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const icon = k => { try { return ypBudgetSvg(k); } catch (_) { return ''; } };
    const pIso = iso => { const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? new Date(+m[1], +m[2] - 1, +m[3], 12) : null; };
    const today = () => { try { return ypBrisbaneYmd(Date.now()); } catch (_) { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); } };
    const dueText = iso => { const d = pIso(iso), t = pIso(today()); if (!d || !t) return ''; const n = Math.round((d - t) / 864e5); if (n === 0) return 'Coming In Today'; if (n > 0 && n < 7) return 'Coming In ' + DAYS[d.getDay()]; return 'Coming In ' + d.getDate() + ' ' + MONTHS[d.getMonth()]; };
    const fmt0 = n => '$' + Math.round(+n || 0).toLocaleString('en-AU');
    const parseMoney = t => { t = String(t).replace(/[$,\s]/g, ''); if (t === '') return { v: null }; if (!/^-?\d*\.?\d{0,2}$/.test(t) || t === '.' || t === '-') return { e: 'Numbers only, like 450 or 89.50.' }; const v = +t; if (v < 0) return { e: "Amounts can't be less than $0." }; return { v }; };
    const tc = s => (typeof incPayTitle === 'function' ? incPayTitle(s) : String(s || ''));
    const R = () => ypIncomeEnsurePayRows(G.income);
    const PAYMENTS = payCatalog();

    function css() {
      if (document.getElementById('ypb-css')) return true;
      let b = '', n = '';
      try {
        ypBudgetInjectCss();
        ypBillsInjectCss();
        b = document.getElementById('yp-budget-css').textContent;
        n = document.getElementById('yp-bills-css').textContent;
      } catch (_) { return false; }
      const rules = (src, keep) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/([^{}]+)\{([^{}]*)\}/g, (m, sel, body) => {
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
        w.querySelectorAll('.yp-b-row').forEach(b => b.onclick = () => openSheet(b.dataset.k));
        w.querySelectorAll('[data-add]').forEach(b => b.onclick = () => openSheet('new:' + b.dataset.add));
      });
    }
    function host() {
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
    function closeSheet(now) { ypIncomePayClose(now); }
    function commit() {
      ypIncomePaySync(G.income);
      try { if (typeof ypIncomeRemindersSet === 'function') ypIncomeRemindersSet(ypIncomePayReminderRows(G.income)); } catch (e) {}
      try { if (typeof ypBorrowView === 'function') ypBorrowView.cache = null; } catch (e) {}
      if (typeof save === 'function') save();
      closeSheet();
      paint();
      try { if (typeof incLive === 'function') incLive(); } catch (e) {}
    }
    function openSheet(key) {
      if (!css()) return;
      const r = R();
      let kind, id, x = null, cat = null, isAdd = false;
      if (key.indexOf('new:') === 0) { kind = key.slice(4); isAdd = true; }
      else { const i = key.indexOf(':'); kind = i < 0 ? key : key.slice(0, i); id = i < 0 ? '' : key.slice(i + 1); }
      if (kind === 'pay') { cat = PAYMENTS.find(p => p.id === id); x = r.pay[id] || null; }
      else if (kind === 'cs') { x = r.cs; }
      else if (kind === 'own') { x = isAdd ? null : (r.own || []).find(q => q.id === id); }
      else if (kind === 'oth') { if (id === 'default') isAdd = true; x = isAdd ? null : (r.oth || []).find(q => q.id === id); }
      if (!isAdd && kind !== 'cs' && kind !== 'pay' && !x) return;
      const needName = kind === 'own' || kind === 'oth';
      const name0 = kind === 'pay' ? tc(cat.label) : kind === 'cs' ? 'Child Support' : (x ? x.name : '');
      const title = isAdd ? 'Add Item' : 'Edit ' + name0;
      let repeat = x ? x.freq : 'week', remind = !!(x && x.remind), leadSet = x && x.leads && x.leads.length ? x.leads.slice() : ['week'];
      const amt0 = x ? (+x.amount > 0 ? String(Math.round(x.amount * 100) / 100) : '') : (cat ? String(cat.week) : '');
      const choices = CHOICES.slice(); if (repeat === 'sixmonths') choices.splice(4, 0, 'sixmonths');
      const delLabel = (!isAdd && x) ? (kind === 'pay' || kind === 'cs' ? 'Not Received' : 'Delete Item') : '';
      const h = host();
      h.innerHTML = '';
      h.hidden = false;
      const scrim = document.createElement('div'); scrim.className = 'yp-b-scrim'; scrim.id = 'yp-b-scrim';
      const sh = document.createElement('div'); sh.className = 'yp-b-edit'; sh.id = 'yp-b-edit'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-labelledby', 'yp-b-edit-title');
      sh.innerHTML = '<span class="yp-b-handle" aria-hidden="true"></span><h3 class="yp-b-edit-title" id="yp-b-edit-title">' + escH(title) + '</h3>' +
        (needName ? '<div class="yp-b-field"><label for="yp-b-name">Name</label><input class="yp-b-input" id="yp-b-name" type="text" autocomplete="off" maxlength="80" placeholder="' + (kind === 'oth' ? 'e.g. Side Job' : 'e.g. Scholarship') + '" value="' + escH(x ? x.name : '') + '"></div>' : '') +
        '<div class="yp-b-pair"><div class="yp-b-field"><label for="yp-b-amt">Amount</label><div class="yp-b-money"><span class="cur">$</span><input id="yp-b-amt" type="text" inputmode="decimal" autocomplete="off" placeholder="0" value="' + escH(amt0) + '"></div></div>' +
        '<div class="yp-b-field"><label for="yp-b-date-btn">Next Payment</label><div class="yp-bill-date-wrap yp-b-date"><input type="hidden" id="yp-b-date" value="' + escH(x && pIso(x.dueDate) ? x.dueDate : '') + '"><button type="button" class="yp-b-date-btn" id="yp-b-date-btn" aria-haspopup="dialog" aria-label="Next Payment"><span class="yp-b-date-txt">Not Set</span></button></div></div></div>' +
        '<div class="yp-b-field yp-b-rep-field"><label id="yp-b-rep-lab" for="yp-b-rep">Repeat</label><button type="button" class="yp-bill-freq-select" id="yp-b-rep" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="yp-b-rep-lab" aria-controls="yp-b-rep-list">' + escH(LBL[repeat]) + '</button><div class="yp-b-rep-menu" id="yp-b-rep-list" role="listbox" aria-labelledby="yp-b-rep-lab" hidden>' + choices.map(k => '<button type="button" class="yp-b-rep-opt" role="option" data-rep="' + k + '" aria-selected="' + (k === repeat) + '">' + escH(LBL[k]) + '</button>').join('') + '</div></div>' +
        '<div class="yp-b-remind"><span class="yp-b-remind-lab" id="yp-b-remind-lab">Remind Me</span><button type="button" class="switch' + (remind ? ' on' : '') + '" id="yp-b-remind" aria-labelledby="yp-b-remind-lab" aria-pressed="' + remind + '"></button></div>' +
        '<div class="yp-b-chips yp-b-leads" id="yp-b-leads" role="group" aria-label="Remind Me When"' + (remind ? '' : ' hidden') + '>' + Object.keys(LEADS).map(k => '<button type="button" class="yp-b-chip" data-lead="' + k + '" aria-pressed="' + (leadSet.indexOf(k) >= 0) + '">' + LEADS[k] + '</button>').join('') + '</div>' +
        '<p class="yp-b-err" id="yp-b-err" role="alert"></p><button class="yp-b-cta" id="yp-b-item-save" type="button">Save</button>' + (delLabel ? '<button class="yp-b-del-link" id="yp-b-item-del" type="button">' + delLabel + '</button>' : '');
      h.append(scrim, sh);
      try { ypSheetFollowKeyboard(sh); } catch (_) {}
      requestAnimationFrame(() => { scrim.classList.add('on'); sh.classList.add('on'); });
      const q = s => sh.querySelector(s), nameIn = q('#yp-b-name'), amtIn = q('#yp-b-amt'), dateIn = q('#yp-b-date'), dateWrap = q('.yp-b-date'), dateBtn = q('#yp-b-date-btn'), errEl = q('#yp-b-err'), sw = q('#yp-b-remind'), leadsEl = q('#yp-b-leads'), repIn = q('#yp-b-rep'), repMenu = q('#yp-b-rep-list');
      try { ypBindDateField({ dateIn, dateWrap, dateBtn, errEl, host: host() }); } catch (_) {}
      amtIn.addEventListener('input', () => { errEl.textContent = ''; });
      if (nameIn) nameIn.addEventListener('input', () => { errEl.textContent = ''; });
      const closeRep = () => { if (repMenu.hidden) return; repMenu.hidden = true; repIn.setAttribute('aria-expanded', 'false'); sh.classList.remove('yp-b-rep-open'); };
      repIn.addEventListener('click', e => {
        e.stopPropagation();
        if (repMenu.hidden) {
          repMenu.hidden = false;
          repIn.setAttribute('aria-expanded', 'true');
          sh.classList.add('yp-b-rep-open');
          repMenu.style.top = '';
          repMenu.style.bottom = '';
          repMenu.style.marginTop = '';
          repMenu.style.marginBottom = '';
          if (repMenu.getBoundingClientRect().bottom > window.innerHeight - 8) {
            repMenu.style.top = 'auto';
            repMenu.style.bottom = '100%';
            repMenu.style.marginTop = '0';
            repMenu.style.marginBottom = '4px';
          }
        } else closeRep();
      });
      repMenu.querySelectorAll('[data-rep]').forEach(b => b.addEventListener('click', e => {
        e.stopPropagation();
        repeat = b.dataset.rep;
        repIn.textContent = LBL[repeat];
        repMenu.querySelectorAll('[data-rep]').forEach(o => o.setAttribute('aria-selected', String(o.dataset.rep === repeat)));
        errEl.textContent = '';
        closeRep();
      }));
      sh.addEventListener('pointerdown', e => { if (repMenu.hidden || repIn.contains(e.target) || repMenu.contains(e.target)) return; closeRep(); });
      sw.addEventListener('click', () => { remind = !remind; sw.classList.toggle('on', remind); sw.setAttribute('aria-pressed', String(remind)); leadsEl.hidden = !remind; errEl.textContent = ''; });
      sh.querySelectorAll('[data-lead]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.lead, i = leadSet.indexOf(k); if (i >= 0) leadSet.splice(i, 1); else leadSet.push(k); b.setAttribute('aria-pressed', String(i < 0)); errEl.textContent = ''; }));
      scrim.addEventListener('click', () => closeSheet());
      sh.addEventListener('keydown', e => { if (e.key === 'Escape') { if (document.getElementById('yp-cal-scrim')) return; closeSheet(); } });
      q('#yp-b-item-save').addEventListener('click', () => {
        const nm = nameIn ? String(nameIn.value || '').trim() : name0;
        if (!nm) { errEl.textContent = 'Enter a name for this item.'; nameIn && nameIn.focus(); return; }
        const m = parseMoney(amtIn.value);
        if (m.e) { errEl.textContent = m.e; amtIn.focus(); return; }
        if (!(m.v > 0)) { errEl.textContent = 'Enter an amount above $0.'; amtIn.focus(); return; }
        const cand = { amount: m.v, freq: repeat };
        if (rowWk(cand) > 5e4) { errEl.textContent = "That's over $50,000 a week. Check the number."; amtIn.focus(); return; }
        const dueDate = pIso(dateIn.value) ? dateIn.value : '';
        if (remind && !dueDate) { errEl.textContent = 'Set the Next Payment date to get a reminder.'; (dateBtn || dateIn).focus(); return; }
        const leadKeys = Object.keys(LEADS).filter(k => leadSet.indexOf(k) >= 0);
        if (remind && !leadKeys.length) { errEl.textContent = 'Pick at least one time to be reminded.'; return; }
        const rec = { amount: Math.round(m.v * 100) / 100, freq: repeat, dueDate, remind, leads: leadKeys.length ? leadKeys : ['week'] };
        if (kind === 'pay') { r.pay[id] = rec; }
        else if (kind === 'cs') { r.cs = rec; }
        else {
          rec.name = tc(nm);
          const arr = kind === 'own' ? (r.own = r.own || []) : (r.oth = r.oth || []);
          if (isAdd) { rec.id = kind + '-' + (++r.seq); arr.push(rec); }
          else { rec.id = x.id; arr[arr.indexOf(x)] = rec; }
        }
        commit();
      });
      const del = q('#yp-b-item-del');
      if (del) del.addEventListener('click', () => {
        if (kind === 'pay') delete r.pay[id];
        else if (kind === 'cs') r.cs = null;
        else { const arr = kind === 'own' ? r.own : r.oth; const i = arr.indexOf(x); if (i >= 0) arr.splice(i, 1); }
        commit();
      });
      setTimeout(() => { try { (nameIn && isAdd ? nameIn : amtIn).focus({ preventScroll: true }); } catch (_) {} }, 220);
    }

    paint();
  }

  root.ypRealBandGross = bandGross;
  root.ypIncomeFigures = figures;
  root.ypIncomeWeekly = incomeWeekly;
  root.ypIncomeConvHTML = convHTML;
  root.ypIncomeSharedConvHTML = sharedConvHTML;
  root.ypIncomeFieldsHTML = fieldsHTML;
  root.ypIncomeMountBand = mountBand;
  root.ypFlowShareCalc = shareCalc;
  root.ypIncomeEnsurePayRows = ypIncomeEnsurePayRows;
  root.ypIncomePayList = ypIncomePayList;
  root.ypIncomePaySync = ypIncomePaySync;
  root.ypIncomePayReminderRows = ypIncomePayReminderRows;
  root.ypIncomePayClose = ypIncomePayClose;
  root.ypIncomePayMount = ypIncomePayMount;
})(typeof window !== 'undefined' ? window : this);
