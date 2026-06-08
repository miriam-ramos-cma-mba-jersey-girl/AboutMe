/* =========================================================================
   heatmaps.js — renders the four heat maps (color-graded HTML tables)
   ========================================================================= */
(function () {
  if (typeof FIN === "undefined") return;

  // diverging red -> amber -> green scale; t in [0,1]
  function colorFor(t) {
    t = Math.max(0, Math.min(1, t));
    var hue = 6 + t * 130;            // 6 (red) -> 136 (green)
    var sat = 62 - Math.abs(t - 0.5) * 24;
    var light = 80 - Math.abs(t - 0.5) * 8;
    return "hsl(" + hue.toFixed(0) + "," + sat.toFixed(0) + "%," + light.toFixed(0) + "%)";
  }
  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  function gradientCss() {
    var stops = [];
    for (var i = 0; i <= 10; i++) stops.push(colorFor(i / 10));
    return "linear-gradient(90deg," + stops.join(",") + ")";
  }
  function paintLegends() {
    ["legend1", "legend2", "legend3", "legend4"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.style.background = gradientCss();
    });
  }

  // ---- 1. Weighted preference matrix ----------------------------------
  function renderPrioritization() {
    var P = FIN.prioritization;
    var totals = P.options.map(function (o) {
      var s = 0; for (var i = 0; i < o.scores.length; i++) s += o.scores[i] * P.criteria[i].weight;
      return s;
    });
    // rank: 1 = highest total
    var order = totals.map(function (t, i) { return i; }).sort(function (a, b) { return totals[b] - totals[a]; });
    var rank = []; order.forEach(function (idx, r) { rank[idx] = r + 1; });

    var h = "<thead><tr><th>Initiative</th>";
    P.criteria.forEach(function (c) { h += "<th>" + c.name + "<small>w " + Math.round(c.weight * 100) + "%</small></th>"; });
    h += "<th>Weighted<br>Total</th><th>Rank</th></tr></thead><tbody>";

    P.options.forEach(function (o, oi) {
      h += "<tr><th>" + o.name + "</th>";
      o.scores.forEach(function (sc) {
        var t = (sc - 1) / 4;
        h += '<td class="score-cell" style="background:' + colorFor(t) + '">' + sc.toFixed(1) + "</td>";
      });
      var tt = (totals[oi] - 1) / 4;
      h += '<td style="background:' + colorFor(tt) + ';font-weight:700">' + totals[oi].toFixed(2) + "</td>";
      h += '<td><span class="rank-pill">' + rank[oi] + "</span></td></tr>";
    });
    document.getElementById("prioTable").innerHTML = h + "</tbody>";
  }

  // ---- 2. Sensitivity grid (uses the model engine) --------------------
  function renderSensitivity() {
    var growths = [0.02, 0.05, 0.08, 0.11, 0.14];
    var margins = [0.37, 0.385, 0.40, 0.415, 0.43];
    var grid = [], min = Infinity, max = -Infinity;
    growths.forEach(function (g) {
      var rowvals = [];
      margins.forEach(function (m) {
        var years = FIN.project({ growth: g, grossMargin: m, opexPct: 0.25 });
        var ebitda = years[years.length - 1].is.ebitda;
        rowvals.push(ebitda);
        if (ebitda < min) min = ebitda; if (ebitda > max) max = ebitda;
      });
      grid.push(rowvals);
    });

    var h = "<thead><tr><th>Growth ＼ Margin</th>";
    margins.forEach(function (m) { h += "<th>" + (m * 100).toFixed(1) + "%</th>"; });
    h += "</tr></thead><tbody>";
    growths.forEach(function (g, gi) {
      h += "<tr><th>" + (g * 100).toFixed(0) + "%</th>";
      margins.forEach(function (m, mi) {
        var v = grid[gi][mi];
        var t = clamp01((v - min) / (max - min));
        var isBase = (Math.abs(g - 0.08) < 1e-6 && Math.abs(m - 0.40) < 1e-6);
        var border = isBase ? ";box-shadow:inset 0 0 0 3px var(--navy-800)" : "";
        h += '<td style="background:' + colorFor(t) + border + '">$' + (v / 1000).toFixed(1) + "M</td>";
      });
      h += "</tr>";
    });
    document.getElementById("sensTable").innerHTML = h + "</tbody>";
  }

  // ---- 3. Vendor scorecard --------------------------------------------
  function renderVendors() {
    var V = FIN.vendorScores;
    var h = "<thead><tr><th>Supplier</th>";
    V.criteria.forEach(function (c) { h += "<th>" + c + "</th>"; });
    h += "<th>Overall</th></tr></thead><tbody>";
    V.vendors.forEach(function (v) {
      h += "<tr><th>" + v.name + "</th>";
      var sum = 0;
      v.vals.forEach(function (val) {
        sum += val;
        h += '<td style="background:' + colorFor(val / 100) + '">' + val + "</td>";
      });
      var avg = sum / v.vals.length;
      h += '<td style="background:' + colorFor(avg / 100) + ';font-weight:700">' + avg.toFixed(0) + "</td></tr>";
    });
    document.getElementById("vendorTable").innerHTML = h + "</tbody>";
  }

  // ---- 4. KPI monthly heat grid ---------------------------------------
  function renderKpiHeat() {
    var K = FIN.kpiHeat;
    var h = "<thead><tr><th>Metric</th>";
    K.months.forEach(function (m) { h += "<th>" + m + "</th>"; });
    h += "</tr></thead><tbody>";
    K.metrics.forEach(function (row) {
      h += "<tr><th>" + row.name + "</th>";
      row.vals.forEach(function (val) {
        var t = clamp01((val - 0.90) / 0.20);   // 0.90 -> red, 1.10 -> green
        h += '<td style="background:' + colorFor(t) + ';font-size:.74rem">' + val.toFixed(2) + "</td>";
      });
      h += "</tr>";
    });
    document.getElementById("kpiTable").innerHTML = h + "</tbody>";
  }

  function init() {
    paintLegends();
    renderPrioritization();
    renderSensitivity();
    renderVendors();
    renderKpiHeat();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
