/* =========================================================================
   data.js  —  Sample company data + live 3-statement model engine
   Subject: Garden State Provisions Co. (fictional NJ specialty food & beverage
   distributor).  All figures in US$ thousands unless noted.
   Loaded as a plain script; everything hangs off the global `FIN`.
   ========================================================================= */

var FIN = (function () {

  /* ---- Company + historical actuals (for trend context) ---------------- */
  var company = {
    name: "Garden State Provisions Co.",
    ticker: "GSPC",
    descriptor: "NJ specialty food & beverage distribution",
    unit: "US$ in thousands, unless noted",
  };

  var history = {
    years:       ["FY2021A", "FY2022A", "FY2023A", "FY2024A"],
    revenue:     [36100, 40300, 44150, 48200],
    grossProfit: [13574, 15516, 17307, 19280],
    ebitda:      [4900,  5650,  6480,  7230],
    netIncome:   [2050,  2580,  3110,  3652],
    grossMargin: [0.376, 0.385, 0.392, 0.400],
    ebitdaMargin:[0.1357,0.1402,0.1468,0.1500],
  };

  /* ---- Base (anchor) year — FY2024A.  Drives the forecast. ------------- */
  var base = {
    year:            "FY2024A",
    revenue:         48200,
    grossMargin:     0.40,
    opexPct:         0.25,     // SG&A as % of revenue
    da:              1640,
    ppe:             14800,    // net PP&E
    debt:            9000,     // long-term debt (held flat in forecast)
    commonStock:     8000,     // paid-in capital
    retainedEarnings:12500,
    interestRate:    0.08,
    taxRate:         0.25,
    dso: 45, dio: 60, dpo: 40, // working-capital days
  };

  /* ---- Default forecast assumptions ------------------------------------ */
  var defaults = {
    growth:       0.08,   // revenue growth, driven by slider
    grossMargin:  0.40,   // slider
    opexPct:      0.25,   // slider
    taxRate:      0.25,
    daRate:       0.11,   // D&A as % of beginning net PP&E
    capexPct:     0.05,   // capex as % of revenue
    interestRate: 0.08,
    payout:       0.20,   // dividend payout of net income
    dso: 45, dio: 60, dpo: 40,
  };

  /* ---- Scenario presets (drive the three sliders) ---------------------- */
  var scenarios = {
    Bear: { growth: 0.02, grossMargin: 0.37, opexPct: 0.27 },
    Base: { growth: 0.08, grossMargin: 0.40, opexPct: 0.25 },
    Bull: { growth: 0.14, grossMargin: 0.43, opexPct: 0.23 },
  };

  var forecastYears = ["FY2025E", "FY2026E", "FY2027E"];

  /* ---------------------------------------------------------------------- *
   *  Model engine
   * ---------------------------------------------------------------------- */
  function buildBaseYear(B) {
    var cogs = B.revenue * (1 - B.grossMargin);
    var ar   = B.revenue * B.dso / 365;
    var inv  = cogs      * B.dio / 365;
    var ap   = cogs      * B.dpo / 365;
    var totalLE = ap + B.debt + B.commonStock + B.retainedEarnings;
    var cash = totalLE - (ar + inv + B.ppe);   // cash is the balancing plug

    var gp      = B.revenue - cogs;
    var opex    = B.revenue * B.opexPct;
    var ebitda  = gp - opex;
    var ebit    = ebitda - B.da;
    var interest= B.debt * B.interestRate;
    var ebt     = ebit - interest;
    var tax     = Math.max(0, ebt * B.taxRate);
    var ni      = ebt - tax;

    return {
      year: B.year, forecast: false,
      is: { revenue: B.revenue, cogs: cogs, gp: gp, opex: opex, ebitda: ebitda,
            da: B.da, ebit: ebit, interest: interest, ebt: ebt, tax: tax, ni: ni },
      bs: { cash: cash, ar: ar, inv: inv, ppe: B.ppe, totalAssets: cash + ar + inv + B.ppe,
            ap: ap, debt: B.debt, commonStock: B.commonStock, re: B.retainedEarnings, totalLE: totalLE },
      cf: { ni: ni, da: B.da, dAR: 0, dInv: 0, dAP: 0, cfo: 0, capex: 0, cfi: 0,
            dDebt: 0, dividends: 0, cff: 0, netCash: 0 },
      check: (cash + ar + inv + B.ppe) - totalLE,
    };
  }

  function projectYear(prev, a, yearLabel) {
    var revenue = prev.is.revenue * (1 + a.growth);
    var cogs    = revenue * (1 - a.grossMargin);
    var gp      = revenue - cogs;
    var opex    = revenue * a.opexPct;
    var ebitda  = gp - opex;
    var da      = prev.bs.ppe * a.daRate;
    var ebit    = ebitda - da;
    var debt    = prev.bs.debt;                 // held flat
    var interest= debt * a.interestRate;
    var ebt     = ebit - interest;
    var tax     = Math.max(0, ebt * a.taxRate);
    var ni      = ebt - tax;

    var ar  = revenue * a.dso / 365;
    var inv = cogs    * a.dio / 365;
    var ap  = cogs    * a.dpo / 365;
    var capex = revenue * a.capexPct;
    var ppe   = prev.bs.ppe + capex - da;
    var dividends = Math.max(0, ni) * a.payout;

    var dAR = ar  - prev.bs.ar;
    var dInv= inv - prev.bs.inv;
    var dAP = ap  - prev.bs.ap;
    var cfo = ni + da - dAR - dInv + dAP;
    var cfi = -capex;
    var dDebt = debt - prev.bs.debt;            // 0 (flat debt)
    var cff = dDebt - dividends;
    var netCash = cfo + cfi + cff;
    var cash = prev.bs.cash + netCash;
    var re   = prev.bs.re + ni - dividends;
    var totalAssets = cash + ar + inv + ppe;
    var totalLE = ap + debt + prev.bs.commonStock + re;

    return {
      year: yearLabel, forecast: true,
      is: { revenue: revenue, cogs: cogs, gp: gp, opex: opex, ebitda: ebitda,
            da: da, ebit: ebit, interest: interest, ebt: ebt, tax: tax, ni: ni },
      bs: { cash: cash, ar: ar, inv: inv, ppe: ppe, totalAssets: totalAssets,
            ap: ap, debt: debt, commonStock: prev.bs.commonStock, re: re, totalLE: totalLE },
      cf: { ni: ni, da: da, dAR: dAR, dInv: dInv, dAP: dAP, cfo: cfo, capex: capex, cfi: cfi,
            dDebt: dDebt, dividends: dividends, cff: cff, netCash: netCash },
      check: totalAssets - totalLE,
    };
  }

  // Returns an array: [baseYear, ...forecastYears] each a full statement set.
  function project(overrides) {
    var a = Object.assign({}, defaults, overrides || {});
    var b = Object.assign({}, base, { da: base.da, dso: a.dso, dio: a.dio, dpo: a.dpo });
    var years = [buildBaseYear(b)];
    for (var i = 0; i < forecastYears.length; i++) {
      years.push(projectYear(years[years.length - 1], a, forecastYears[i]));
    }
    return years;
  }

  /* ---- Ratio helpers --------------------------------------------------- */
  function ratios(y) {
    var is = y.is, bs = y.bs;
    var currentAssets = bs.cash + bs.ar + bs.inv;
    return {
      grossMargin:  is.gp / is.revenue,
      ebitdaMargin: is.ebitda / is.revenue,
      netMargin:    is.ni / is.revenue,
      currentRatio: currentAssets / bs.ap,
      quickRatio:   (bs.cash + bs.ar) / bs.ap,
      debtToEbitda: bs.debt / is.ebitda,
      roe:          is.ni / (bs.commonStock + bs.re),
      cashConv:     y.cf.cfo / (is.ebitda || 1),
    };
  }

  /* ---------------------------------------------------------------------- *
   *  Dashboard datasets
   * ---------------------------------------------------------------------- */
  var segments = {
    labels: ["Specialty Grocery", "Foodservice / HoReCa", "Craft Beverage", "Private Label", "E-commerce"],
    revenue: [16800, 12550, 8900, 6100, 3850],   // FY2024A, $000s
  };

  var monthlyKpi = {
    months: ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],
    // Actual vs Budget revenue ($000s) for FY2024
    actual: [3650,3520,3880,3990,4180,4310,4205,4290,4120,4060,4520,3475],
    budget: [3700,3600,3800,3950,4050,4150,4200,4250,4150,4100,4350,3700],
  };

  // Cash-flow bridge (FY2024A -> FY2025E), $000s
  var cashBridge = {
    labels: ["Beg. Cash", "CFO", "CapEx", "Δ Debt", "Dividends", "End Cash"],
  };

  // 12-month KPI heat grid: rows = metric, values = monthly index vs target (1.0 = on plan)
  var kpiHeat = {
    months: ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],
    metrics: [
      { name: "Revenue vs Plan",      vals: [0.99,0.98,1.02,1.01,1.03,1.04,1.00,1.01,0.99,0.99,1.04,0.94] },
      { name: "Gross Margin",         vals: [0.97,0.96,0.99,1.00,1.01,1.02,1.01,1.02,1.00,0.98,1.03,0.95] },
      { name: "Receivables Health",   vals: [0.98,0.95,0.99,1.01,1.02,1.03,1.00,1.01,0.97,0.94,1.04,0.99] },
      { name: "On-time Delivery",     vals: [1.01,1.00,1.02,1.03,1.02,1.01,0.98,0.97,0.99,1.01,1.02,1.03] },
      { name: "Operating Cash Flow",  vals: [0.95,0.93,1.01,1.04,1.06,1.08,1.02,1.03,0.98,0.97,1.07,0.90] },
      { name: "Inventory Turns",      vals: [0.98,0.97,1.00,1.01,1.02,1.03,1.01,1.00,0.99,0.98,1.04,0.96] },
    ],
  };

  /* ---- Weighted preference / decision matrices (heat maps) ------------- */
  // Project / capital-allocation prioritization: options scored 1-5 on
  // weighted criteria; site computes a weighted total and ranks them.
  var prioritization = {
    criteria: [
      { name: "Strategic Fit",   weight: 0.25 },
      { name: "ROI / NPV",       weight: 0.30 },
      { name: "Payback Speed",   weight: 0.15 },
      { name: "Execution Risk",  weight: 0.15 },  // higher score = lower risk
      { name: "Cash Intensity",  weight: 0.15 },  // higher score = less cash needed
    ],
    options: [
      { name: "Northeast DC Expansion",     scores: [5, 4, 3, 3, 2] },
      { name: "Cold-Chain Automation",      scores: [4, 5, 4, 4, 3] },
      { name: "Private-Label Launch",       scores: [4, 4, 5, 3, 4] },
      { name: "ERP / Data Platform",        scores: [3, 3, 2, 2, 3] },
      { name: "DTC E-commerce Build-out",   scores: [3, 4, 4, 4, 5] },
      { name: "Craft Beverage Acquisition", scores: [5, 5, 2, 2, 1] },
    ],
  };

  // Vendor scorecard (suppliers x criteria, 1-100)
  var vendorScores = {
    criteria: ["Price", "Quality", "Lead Time", "Reliability", "ESG", "Terms"],
    vendors: [
      { name: "Atlantic Foods Co-op", vals: [82, 91, 78, 88, 74, 80] },
      { name: "Pine Barrens Mills",   vals: [90, 76, 85, 79, 62, 88] },
      { name: "Liberty Logistics",    vals: [71, 84, 92, 90, 81, 70] },
      { name: "Shore Line Imports",   vals: [88, 70, 66, 74, 58, 92] },
      { name: "Garden Fresh Farms",   vals: [76, 95, 80, 86, 93, 72] },
    ],
  };

  return {
    company: company, history: history, base: base, defaults: defaults,
    scenarios: scenarios, forecastYears: forecastYears,
    project: project, ratios: ratios,
    segments: segments, monthlyKpi: monthlyKpi, cashBridge: cashBridge,
    kpiHeat: kpiHeat, prioritization: prioritization, vendorScores: vendorScores,
  };
})();
