/* =========================================================================
   main.js — shared helpers: number formatting, nav state, footer year
   Plain script (no modules) so the site runs from a double-clicked file.
   ========================================================================= */

/* ---- Number formatting (accounting style) ----------------------------- */
function fmt0(n) {
  if (n === null || n === undefined || isNaN(n)) return "—";
  var r = Math.round(n);
  var s = Math.abs(r).toLocaleString("en-US");
  return r < 0 ? "(" + s + ")" : s;
}
function fmt1(n) {
  if (n === null || n === undefined || isNaN(n)) return "—";
  var s = Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return n < 0 ? "(" + s + ")" : s;
}
function fmtCur(n) { return "$" + fmt0(n); }
function fmtPct(x, dp) {
  if (x === null || x === undefined || isNaN(x)) return "—";
  return (x * 100).toFixed(dp === undefined ? 1 : dp) + "%";
}
function fmtX(n, dp) {
  if (n === null || n === undefined || isNaN(n)) return "—";
  return n.toFixed(dp === undefined ? 1 : dp) + "x";
}
function isNeg(n) { return n < -0.5; }

/* ---- Navigation: active link + mobile toggle -------------------------- */
(function () {
  function init() {
    var page = document.body.getAttribute("data-page");
    var links = document.querySelectorAll(".nav__links a");
    for (var i = 0; i < links.length; i++) {
      if (links[i].getAttribute("data-nav") === page) links[i].classList.add("is-active");
    }
    var toggle = document.querySelector(".nav__toggle");
    var menu = document.querySelector(".nav__links");
    if (toggle && menu) {
      toggle.addEventListener("click", function () { menu.classList.toggle("open"); });
    }
    var yr = document.getElementById("year");
    if (yr) yr.textContent = "2026";
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
