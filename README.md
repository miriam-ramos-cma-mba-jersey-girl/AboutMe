# Miriam Ramos, CMA · MBA — Financial Analyst Portfolio

A self-contained static website showcasing a financial analyst's body of work:
a **live 3-statement model**, **preference heat maps**, and **interactive
dashboards** — all built on one internally consistent sample company
(*Garden State Provisions Co.*, a fictional NJ specialty food & beverage
distributor). All figures are illustrative sample data.

## Pages
| File | What it is |
|------|------------|
| `index.html` | Home / landing — hero, overview, links to everything |
| `model.html` | Driver-based 3-statement model (IS / BS / CF) that re-solves live from sliders and **always balances** (A = L + E) |
| `heatmaps.html` | Weighted preference matrix, scenario-sensitivity grid (tied to the model engine), supplier scorecard, KPI heat grid |
| `dashboards.html` | KPI tiles, revenue/EBITDA trend, margin profile, segment mix, budget variance, cash-flow waterfall |
| `about.html` | Bio, credentials, experience timeline, contact form (demo) |

## How to view it

**Easiest:** double-click `index.html` — it opens in any browser. (Charts and
fonts load from a CDN, so an internet connection gives the full experience.)

**As a local server (optional)**, from the parent folder:
```powershell
powershell -ExecutionPolicy Bypass -File .\serve.ps1 -Port 4321
# then open http://localhost:4321
```

## How to host it (free options)
It's plain HTML/CSS/JS with no build step, so you can drop the
`miriam-ramos-cma-mba-jersey-girl` folder onto any static host:
- **GitHub Pages** — push the folder to a repo, enable Pages.
- **Netlify / Cloudflare Pages / Vercel** — drag-and-drop the folder.

To use the requested domain (`www.miriam-ramos-cma-mba-jersey-girl…`), register
the domain and point it at whichever host you choose.

## Structure
```
miriam-ramos-cma-mba-jersey-girl/
├── index.html  model.html  heatmaps.html  dashboards.html  about.html
└── assets/
    ├── css/styles.css        # design system (navy + gold)
    └── js/
        ├── data.js           # sample data + 3-statement model ENGINE
        ├── main.js           # formatting helpers, nav, footer year
        ├── model.js          # renders + wires the live model
        ├── heatmaps.js        # renders the four heat maps
        └── dashboards.js      # renders the Chart.js dashboards
```

## Make it yours
- **Swap in real numbers:** edit `assets/js/data.js` — `base`, `history`,
  `segments`, `monthlyKpi`, `prioritization`, and `vendorScores`. Everything
  downstream recomputes.
- **Rebrand:** colors live as CSS variables at the top of `assets/css/styles.css`.
- **Edit copy:** all text is directly in the `.html` files.
