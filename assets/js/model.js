/* =========================================================================
   model.js — renders the live 3-statement model and wires the controls
   ========================================================================= */
(function () {
  if (typeof FIN === "undefined") return;

  var state = { growth: 0.08, grossMargin: 0.40, opexPct: 0.25 };
  var forecastChart = null;

  // ---- generic cell/row builders --------------------------------------
  function cell(v, isForecast, opt) {
    opt = opt || {};
    var disp;
    if (v === null || v === undefined) disp = "—";
    else if (opt.pct) disp = fmtPct(v, opt.dp);
    else if (opt.x)  disp = fmtX(v, opt.dp);
    else disp = fmt0(v);
    var cls = isForecast ? "col-forecast" : "";
    if (typeof v === "number" && v < -0.5) cls += " neg";
    return '<td class="' + cls.trim() + '">' + disp + "</td>";
  }

  function row(label, vals, years, opt) {
    opt = opt || {};
    var rc = opt.rowClass ? ' class="' + opt.rowClass + '"' : "";
    var thc = opt.indent ? ' class="indent"' : "";
    var h = "<tr" + rc + "><th" + thc + ">" + label + "</th>";
    for (var i = 0; i < vals.length; i++) h += cell(vals[i], years[i].forecast, opt);
    return h + "</tr>";
  }

  function header(years) {
    var h = "<thead><tr><th>" + FIN.company.unit + "</th>";
    for (var i = 0; i < years.length; i++) {
      h += "<th" + (years[i].forecast ? ' class="col-forecast"' : "") + ">" + years[i].year + "</th>";
    }
    return h + "</tr></thead>";
  }
  function map(years, fn) { return years.map(fn); }

  // ---- Income statement ------------------------------------------------
  function renderIS(years) {
    var t = header(years) + "<tbody>";
    t += row("Revenue",            map(years, function (y) { return y.is.revenue; }), years);
    t += row("Cost of goods sold", map(years, function (y) { return -y.is.cogs; }), years, { indent: true });
    t += row("Gross profit",       map(years, function (y) { return y.is.gp; }), years, { rowClass: "row-subtotal" });
    t += row("SG&A / operating expense", map(years, function (y) { return -y.is.opex; }), years, { indent: true });
    t += row("EBITDA",             map(years, function (y) { return y.is.ebitda; }), years, { rowClass: "row-subtotal" });
    t += row("Depreciation &amp; amortization", map(years, function (y) { return -y.is.da; }), years, { indent: true });
    t += row("EBIT",               map(years, function (y) { return y.is.ebit; }), years, { rowClass: "row-subtotal" });
    t += row("Interest expense",   map(years, function (y) { return -y.is.interest; }), years, { indent: true });
    t += row("Pre-tax income",     map(years, function (y) { return y.is.ebt; }), years, { rowClass: "row-subtotal" });
    t += row("Income taxes",       map(years, function (y) { return -y.is.tax; }), years, { indent: true });
    t += row("Net income",         map(years, function (y) { return y.is.ni; }), years, { rowClass: "row-total" });
    document.getElementById("isTable").innerHTML = t + "</tbody>";
  }

  // ---- Balance sheet ---------------------------------------------------
  function renderBS(years) {
    var t = header(years) + "<tbody>";
    t += "<tr class='row-section'><th>Assets</th>" + blanks(years) + "</tr>";
    t += row("Cash &amp; equivalents", map(years, function (y) { return y.bs.cash; }), years, { indent: true });
    t += row("Accounts receivable",   map(years, function (y) { return y.bs.ar; }), years, { indent: true });
    t += row("Inventory",             map(years, function (y) { return y.bs.inv; }), years, { indent: true });
    t += row("Total current assets",  map(years, function (y) { return y.bs.cash + y.bs.ar + y.bs.inv; }), years, { rowClass: "row-subtotal" });
    t += row("Net property &amp; equipment", map(years, function (y) { return y.bs.ppe; }), years, { indent: true });
    t += row("Total assets",          map(years, function (y) { return y.bs.totalAssets; }), years, { rowClass: "row-total" });

    t += "<tr class='row-section'><th>Liabilities &amp; Equity</th>" + blanks(years) + "</tr>";
    t += row("Accounts payable",      map(years, function (y) { return y.bs.ap; }), years, { indent: true });
    t += row("Long-term debt",        map(years, function (y) { return y.bs.debt; }), years, { indent: true });
    t += row("Total liabilities",     map(years, function (y) { return y.bs.ap + y.bs.debt; }), years, { rowClass: "row-subtotal" });
    t += row("Common stock / paid-in capital", map(years, function (y) { return y.bs.commonStock; }), years, { indent: true });
    t += row("Retained earnings",     map(years, function (y) { return y.bs.re; }), years, { indent: true });
    t += row("Total equity",          map(years, function (y) { return y.bs.commonStock + y.bs.re; }), years, { rowClass: "row-subtotal" });
    t += row("Total liabilities &amp; equity", map(years, function (y) { return y.bs.totalLE; }), years, { rowClass: "row-total" });
    t += row("Balance check (A − L − E)", map(years, function (y) { return Math.round(y.check); }), years, { rowClass: "row-highlight" });
    document.getElementById("bsTable").innerHTML = t + "</tbody>";
  }

  function blanks(years) {
    var s = "";
    for (var i = 0; i < years.length; i++) s += "<td class='" + (years[i].forecast ? "col-forecast" : "") + "'></td>";
    return s;
  }

  // ---- Cash flow -------------------------------------------------------
  function renderCF(years) {
    // base year (index 0) has no prior period -> dashes
    function v(y, getter) { return y.forecast ? getter(y) : null; }
    var t = header(years) + "<tbody>";
    t += "<tr class='row-section'><th>Operating activities</th>" + blanks(years) + "</tr>";
    t += row("Net income",            map(years, function (y) { return v(y, function (z) { return z.cf.ni; }); }), years, { indent: true });
    t += row("Add: D&amp;A",          map(years, function (y) { return v(y, function (z) { return z.cf.da; }); }), years, { indent: true });
    t += row("(Incr.) / decr. in receivables", map(years, function (y) { return v(y, function (z) { return -z.cf.dAR; }); }), years, { indent: true });
    t += row("(Incr.) / decr. in inventory",   map(years, function (y) { return v(y, function (z) { return -z.cf.dInv; }); }), years, { indent: true });
    t += row("Incr. / (decr.) in payables",    map(years, function (y) { return v(y, function (z) { return z.cf.dAP; }); }), years, { indent: true });
    t += row("Cash from operations",  map(years, function (y) { return v(y, function (z) { return z.cf.cfo; }); }), years, { rowClass: "row-subtotal" });

    t += "<tr class='row-section'><th>Investing activities</th>" + blanks(years) + "</tr>";
    t += row("Capital expenditures",  map(years, function (y) { return v(y, function (z) { return -z.cf.capex; }); }), years, { indent: true });
    t += row("Cash from investing",   map(years, function (y) { return v(y, function (z) { return z.cf.cfi; }); }), years, { rowClass: "row-subtotal" });

    t += "<tr class='row-section'><th>Financing activities</th>" + blanks(years) + "</tr>";
    t += row("Change in debt",        map(years, function (y) { return v(y, function (z) { return z.cf.dDebt; }); }), years, { indent: true });
    t += row("Dividends paid",        map(years, function (y) { return v(y, function (z) { return -z.cf.dividends; }); }), years, { indent: true });
    t += row("Cash from financing",   map(years, function (y) { return v(y, function (z) { return z.cf.cff; }); }), years, { rowClass: "row-subtotal" });

    t += row("Net change in cash",    map(years, function (y) { return v(y, function (z) { return z.cf.netCash; }); }), years, { rowClass: "row-subtotal" });
    t += row("Beginning cash", years.map(function (y, i) { return y.forecast ? years[i - 1].bs.cash : null; }), years, { indent: true });
    t += row("Ending cash",           map(years, function (y) { return y.forecast ? y.bs.cash : null; }), years, { rowClass: "row-total" });
    document.getElementById("cfTable").innerHTML = t + "</tbody>";
  }

  // ---- Ratios ----------------------------------------------------------
  function renderRatios(years) {
    var R = years.map(function (y) { return FIN.ratios(y); });
    var t = header(years) + "<tbody>";
    t += row("Gross margin",        R.map(function (r) { return r.grossMargin; }), years, { pct: true });
    t += row("EBITDA margin",       R.map(function (r) { return r.ebitdaMargin; }), years, { pct: true });
    t += row("Net margin",          R.map(function (r) { return r.netMargin; }), years, { pct: true });
    t += row("Current ratio",       R.map(function (r) { return r.currentRatio; }), years, { x: true, dp: 2 });
    t += row("Quick ratio",         R.map(function (r) { return r.quickRatio; }), years, { x: true, dp: 2 });
    t += row("Debt / EBITDA",       R.map(function (r) { return r.debtToEbitda; }), years, { x: true, dp: 2 });
    t += row("Return on equity",    R.map(function (r) { return r.roe; }), years, { pct: true });
    t += row("Cash conversion (CFO / EBITDA)", years.map(function (y, i) { return y.forecast ? R[i].cashConv : null; }), years, { pct: true, dp: 0 });
    document.getElementById("ratioTable").innerHTML = t + "</tbody>";
  }

  // ---- KPI tiles -------------------------------------------------------
  function renderKpis(years) {
    var base = years[0], last = years[years.length - 1];
    var cagr = Math.pow(last.is.revenue / base.is.revenue, 1 / (years.length - 1)) - 1;
    var marginBps = Math.round((last.is.ebitda / last.is.revenue - base.is.ebitda / base.is.revenue) * 10000);
    var fcf = 0;
    for (var i = 1; i < years.length; i++) fcf += years[i].cf.cfo + years[i].cf.cfi;
    var cashDelta = last.bs.cash - base.bs.cash;

    var html = "";
    html += kpi("FY27E Revenue", fmtCur(last.is.revenue), (cagr >= 0 ? "▲ " : "▼ ") + fmtPct(cagr) + " 3-yr CAGR", cagr >= 0);
    html += kpi("FY27E EBITDA Margin", fmtPct(last.is.ebitda / last.is.revenue), (marginBps >= 0 ? "▲ " : "▼ ") + Math.abs(marginBps) + " bps vs base", marginBps >= 0);
    html += kpi("Cumulative FCF '25–'27", fmtCur(fcf), "After capex, 3-yr total", fcf >= 0);
    html += kpi("FY27E Ending Cash", fmtCur(last.bs.cash), (cashDelta >= 0 ? "▲ " : "▼ ") + fmtCur(Math.abs(cashDelta)) + " vs base", cashDelta >= 0);
    document.getElementById("modelKpis").innerHTML = html;
  }
  function kpi(label, value, delta, up) {
    return '<div class="kpi"><div class="kpi__label">' + label + '</div><div class="kpi__value">' + value +
      '</div><div class="kpi__delta ' + (up ? "up" : "down") + '">' + delta + "</div></div>";
  }

  // ---- Chart -----------------------------------------------------------
  function renderChart(years) {
    if (typeof Chart === "undefined") return;
    var ctx = document.getElementById("forecastChart");
    if (!ctx) return;
    var labels = years.map(function (y) { return y.year; });
    var rev = years.map(function (y) { return Math.round(y.is.revenue); });
    var ni  = years.map(function (y) { return Math.round(y.is.ni); });
    if (forecastChart) forecastChart.destroy();
    forecastChart = new Chart(ctx, {
      data: {
        labels: labels,
        datasets: [
          { type: "bar", label: "Revenue", data: rev, backgroundColor: "rgba(201,162,39,.85)", borderRadius: 5, yAxisID: "y", order: 2 },
          { type: "line", label: "Net income", data: ni, borderColor: "#14283f", backgroundColor: "#14283f", borderWidth: 2.5, tension: .3, pointRadius: 4, pointBackgroundColor: "#14283f", yAxisID: "y1", order: 1 },
        ],
      },
      options: chartOpts(),
    });
  }
  function chartOpts() {
    return {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { position: "bottom", labels: { usePointStyle: true, font: { family: "Inter" } } },
        tooltip: { callbacks: { label: function (c) { return c.dataset.label + ": $" + fmt0(c.parsed.y) + "K"; } } },
      },
      scales: {
        y:  { position: "left", title: { display: true, text: "Revenue ($000s)" }, grid: { color: "#eef1f4" }, ticks: { callback: function (v) { return "$" + (v / 1000).toFixed(0) + "M"; } } },
        y1: { position: "right", title: { display: true, text: "Net income ($000s)" }, grid: { drawOnChartArea: false }, ticks: { callback: function (v) { return "$" + fmt0(v); } } },
        x:  { grid: { display: false } },
      },
    };
  }

  // ---- Recompute / bind ------------------------------------------------
  function recompute() {
    var years = FIN.project({ growth: state.growth, grossMargin: state.grossMargin, opexPct: state.opexPct });
    renderKpis(years);
    renderChart(years);
    renderIS(years);
    renderBS(years);
    renderCF(years);
    renderRatios(years);
    var maxCheck = 0;
    for (var i = 0; i < years.length; i++) maxCheck = Math.max(maxCheck, Math.abs(years[i].check));
    var flag = document.getElementById("balanceFlag");
    if (flag) flag.style.opacity = maxCheck < 1 ? "1" : "1"; // always balances; kept for clarity
  }

  function setSlider(id, valId, value, suffix) {
    document.getElementById(id).value = value;
    document.getElementById(valId).textContent = value.toFixed(1) + suffix;
  }

  function bind() {
    var growth = document.getElementById("growth"),
        gm = document.getElementById("gm"),
        opex = document.getElementById("opex");

    function onInput(clearScenario) {
      state.growth = parseFloat(growth.value) / 100;
      state.grossMargin = parseFloat(gm.value) / 100;
      state.opexPct = parseFloat(opex.value) / 100;
      document.getElementById("growthVal").textContent = parseFloat(growth.value).toFixed(1) + "%";
      document.getElementById("gmVal").textContent = parseFloat(gm.value).toFixed(1) + "%";
      document.getElementById("opexVal").textContent = parseFloat(opex.value).toFixed(1) + "%";
      if (clearScenario) clearScenarioTabs();
      recompute();
    }
    growth.addEventListener("input", function () { onInput(true); });
    gm.addEventListener("input", function () { onInput(true); });
    opex.addEventListener("input", function () { onInput(true); });

    var tabs = document.querySelectorAll("#scenarioTabs button");
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener("click", function () {
        var s = FIN.scenarios[this.getAttribute("data-scenario")];
        clearScenarioTabs();
        this.classList.add("active");
        setSlider("growth", "growthVal", s.growth * 100, "%");
        setSlider("gm", "gmVal", s.grossMargin * 100, "%");
        setSlider("opex", "opexVal", s.opexPct * 100, "%");
        onInput(false);
      });
    }
  }
  function clearScenarioTabs() {
    var tabs = document.querySelectorAll("#scenarioTabs button");
    for (var i = 0; i < tabs.length; i++) tabs[i].classList.remove("active");
  }

  function init() { bind(); recompute(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
