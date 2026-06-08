/* =========================================================================
   dashboards.js — interactive executive dashboards (Chart.js)
   ========================================================================= */
(function () {
  if (typeof FIN === "undefined" || typeof Chart === "undefined") return;

  var NAVY = "#14283f", NAVY2 = "#1b3a5c", GOLD = "#c9a227", GOLD_SOFT = "#d9bf6a",
      GREEN = "#2e7d57", RED = "#b3402f", SLATE = "#8493a3";
  Chart.defaults.font.family = "Inter, sans-serif";
  Chart.defaults.color = "#5b6b7b";

  var H = FIN.history;

  // ---- KPI tiles -------------------------------------------------------
  function renderKpis() {
    var n = H.revenue.length;
    var revYoY = H.revenue[n - 1] / H.revenue[n - 2] - 1;
    var niYoY = H.netIncome[n - 1] / H.netIncome[n - 2] - 1;
    var gmBps = Math.round((H.grossMargin[n - 1] - H.grossMargin[n - 2]) * 10000);
    var base = FIN.project()[0];
    var r = FIN.ratios(base);

    var html = "";
    html += tile("FY24 Revenue", "$" + (H.revenue[n - 1] / 1000).toFixed(1) + "M", up(revYoY) + " " + fmtPct(revYoY) + " YoY", revYoY >= 0);
    html += tile("Gross Margin", fmtPct(H.grossMargin[n - 1]), up(gmBps) + " " + Math.abs(gmBps) + " bps YoY", gmBps >= 0);
    html += tile("Net Income", "$" + (H.netIncome[n - 1] / 1000).toFixed(2) + "M", up(niYoY) + " " + fmtPct(niYoY) + " YoY", niYoY >= 0);
    html += tile("Current Ratio", fmtX(r.currentRatio, 2), "Healthy liquidity", true);
    document.getElementById("dashKpis").innerHTML = html;
  }
  function up(x) { return x >= 0 ? "▲" : "▼"; }
  function tile(label, value, delta, isUp) {
    return '<div class="kpi"><div class="kpi__label">' + label + '</div><div class="kpi__value">' + value +
      '</div><div class="kpi__delta ' + (isUp ? "up" : "down") + '">' + delta + "</div></div>";
  }

  // ---- Revenue & EBITDA trend -----------------------------------------
  function trend() {
    new Chart(document.getElementById("trendChart"), {
      data: {
        labels: H.years,
        datasets: [
          { type: "bar", label: "Revenue", data: H.revenue, backgroundColor: "rgba(201,162,39,.85)", borderRadius: 5, yAxisID: "y", order: 2 },
          { type: "line", label: "EBITDA", data: H.ebitda, borderColor: NAVY, backgroundColor: NAVY, borderWidth: 2.5, tension: .3, pointRadius: 4, yAxisID: "y", order: 1 },
        ],
      },
      options: baseOpts({ money: true }),
    });
  }

  // ---- Margin profile --------------------------------------------------
  function margins() {
    var net = H.netIncome.map(function (ni, i) { return ni / H.revenue[i]; });
    new Chart(document.getElementById("marginChart"), {
      type: "line",
      data: {
        labels: H.years,
        datasets: [
          line("Gross margin", H.grossMargin, GOLD),
          line("EBITDA margin", H.ebitdaMargin, NAVY),
          line("Net margin", net, GREEN),
        ],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { position: "bottom", labels: { usePointStyle: true } },
          tooltip: { callbacks: { label: function (c) { return c.dataset.label + ": " + fmtPct(c.parsed.y); } } } },
        scales: { y: { ticks: { callback: function (v) { return fmtPct(v, 0); } }, grid: { color: "#eef1f4" } }, x: { grid: { display: false } } },
      },
    });
  }
  function line(label, data, color) {
    return { label: label, data: data, borderColor: color, backgroundColor: color, borderWidth: 2.5, tension: .3, pointRadius: 4, pointBackgroundColor: color };
  }

  // ---- Segment doughnut -----------------------------------------------
  function segments() {
    var S = FIN.segments;
    new Chart(document.getElementById("segmentChart"), {
      type: "doughnut",
      data: { labels: S.labels, datasets: [{ data: S.revenue,
        backgroundColor: [NAVY, GOLD, NAVY2, GOLD_SOFT, SLATE], borderColor: "#fff", borderWidth: 2 }] },
      options: {
        responsive: true, maintainAspectRatio: false, cutout: "58%",
        plugins: {
          legend: { position: "right", labels: { usePointStyle: true, padding: 14 } },
          tooltip: { callbacks: { label: function (c) {
            var total = c.dataset.data.reduce(function (a, b) { return a + b; }, 0);
            return c.label + ": $" + fmt0(c.parsed) + "K (" + fmtPct(c.parsed / total) + ")"; } } },
        },
      },
    });
  }

  // ---- Actual vs budget -----------------------------------------------
  function variance() {
    var M = FIN.monthlyKpi;
    new Chart(document.getElementById("varianceChart"), {
      type: "bar",
      data: {
        labels: M.months,
        datasets: [
          { label: "Actual", data: M.actual, backgroundColor: GOLD, borderRadius: 4 },
          { label: "Budget", data: M.budget, backgroundColor: "rgba(20,40,63,.35)", borderRadius: 4 },
        ],
      },
      options: baseOpts({ money: true, legendPos: "bottom" }),
    });
  }

  // ---- Cash-flow waterfall --------------------------------------------
  function waterfall() {
    var years = FIN.project();
    var beg = years[0].bs.cash;
    var y1 = years[1].cf;
    var cfo = y1.cfo, capex = y1.capex, dDebt = y1.dDebt, div = y1.dividends;
    var r1 = beg + cfo, r2 = r1 - capex, r3 = r2 + dDebt, r4 = r3 - div;

    var labels = ["Beg. Cash", "CFO", "CapEx", "Δ Debt", "Dividends", "End Cash"];
    var ranges = [[0, beg], [beg, r1], [r1, r2], [r2, r3], [r3, r4], [0, r4]];
    var colors = [NAVY, GREEN, RED, dDebt >= 0 ? GREEN : RED, RED, NAVY];

    new Chart(document.getElementById("waterfallChart"), {
      type: "bar",
      data: { labels: labels, datasets: [{ data: ranges, backgroundColor: colors, borderRadius: 4, barPercentage: .7 }] },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: function (c) {
            var v = c.raw, delta = v[1] - v[0];
            return (c.label === "Beg. Cash" || c.label === "End Cash")
              ? "$" + fmt0(v[1]) + "K"
              : (delta >= 0 ? "+$" : "−$") + fmt0(Math.abs(delta)) + "K"; } } },
        },
        scales: { y: { beginAtZero: true, grid: { color: "#eef1f4" }, ticks: { callback: function (v) { return "$" + fmt0(v); } } }, x: { grid: { display: false } } },
      },
    });
  }

  // ---- shared options --------------------------------------------------
  function baseOpts(o) {
    o = o || {};
    return {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { position: o.legendPos || "bottom", labels: { usePointStyle: true } },
        tooltip: { callbacks: { label: function (c) { return c.dataset.label + ": $" + fmt0(c.parsed.y) + "K"; } } },
      },
      scales: {
        y: { grid: { color: "#eef1f4" }, ticks: { callback: function (v) { return o.money ? "$" + (v / 1000).toFixed(0) + "M" : v; } } },
        x: { grid: { display: false } },
      },
    };
  }

  function init() { renderKpis(); trend(); margins(); segments(); variance(); waterfall(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
