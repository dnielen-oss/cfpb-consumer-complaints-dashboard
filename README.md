# CFPB Consumer Complaints

An interactive dashboard of the U.S. Consumer Financial Protection Bureau's complaint database, built
with Malloy and malloyyo. It is a plain website (`docs/`): when someone opens it, Malloy and
DuckDB-WASM start inside their browser and run every query there.

**View it here:** <https://dnielen-oss.github.io/cfpb-consumer-complaints-dashboard/>

## The Dataset

- **Name:** CFPB Consumer Complaint Database
- **Source:** U.S. Consumer Financial Protection Bureau,
  <https://www.consumerfinance.gov/data-research/consumer-complaints/>. I put a Parquet copy on
  Hugging Face for the Cloud Data assignment:
  <https://huggingface.co/datasets/DNielen/cfpb-consumer-complaints> (`complaints_zstd.parquet`, 149 MB).
- **What one row means:** one complaint a consumer sent to the CFPB about a financial product and
  company (19,170,856 complaints, December 2011 to November 14, 2026).
- **Extra table:** state population from the U.S. Census Bureau, Population Estimates Program,
  Vintage 2024 (`NST-EST2024-ALLDATA.csv`, resident population on July 1, 2024),
  <https://www2.census.gov/programs-surveys/popest/datasets/2020-2024/state/totals/>. It is in
  `population.malloy` and is only used for "complaints per 100,000 residents".

## Dashboard Overview

| Page | What it answers |
|---|---|
| **Overview** | How many complaints, how many answered late, how often consumers get relief, and how volume changed month by month per product category |
| **Companies** | Which companies draw the most complaints, how often their customers get relief, who answers late, and (for one picked company) how its complaints end |
| **Products & Issues** | What people complain about, from product down to sub-issue, and which issues end in relief |
| **Geography** | Complaints per 100,000 residents, relief rate by state, and the top company per state once the three credit bureaus are set aside |
| **Response & Resolution** | How fast complaints reach the company, how they were closed each year, filing channel vs. relief, and Older Americans / servicemembers vs. everyone else |
| **Should I File?** (dashboard 2, for consumers) | For your product, issue and company (and optionally your age or military service): how often complaints like yours got relief, how often money back, whether filing online or by phone or mail made a difference, how companies compare, and a short label from Model B. The label uses a cutoff of 50 for credit reporting and 30 for every other product, the rule chosen on Model Evaluation |
| **Model Evaluation** (dashboard 1, for a manager) | Which model (Model A, a rule that looks only at the product, or Model B, which also uses the issue, company and filing channel) and which cutoff should power a public "Should I file?" tool: precision, recall, lift and share told yes for both models, precision and recall at cutoffs 30, 50 and 70, precision by product category (the key view, drawn with the React layer), and a recommendation |
| **Key View: Vega-Lite / React / Plotly** | The Model Evaluation key view built three ways with the same query and menus. The main dashboard uses the React version. These pages are not in the tab bar: open them from the line at the bottom of Model Evaluation ("This chart in three charting tools: Vega-Lite · React · Plotly") or from the start page |

## How the Browser Gets the Data (Option A or B)

I first chose Option B (querying the 149 MB file on Hugging Face directly), and it worked for a
one-page dashboard; it took about 24 seconds for the first load and about 4 seconds per menu change.
However, when I expanded the dashboard to five pages with more queries, Hugging Face started returning
"HTTP 429 Too Many Requests", which meant that visitors to the dashboard would hit the same limit.
Therefore, I decided to switch to Option A. Now there are no rate limits and the browser downloads the
file once. The browser now loads `docs/cfpb_complaints.parquet` (38.5 MB). It has every row of my
Hugging Face file but only the 13 columns the dashboard uses (I dropped `zip_code` and `complaint_id`,
the two biggest columns), sorted so it compresses well.

## The Givens and the Questions They Help Answer

| Menu | Control | Question it helps answer |
|---|---|---|
| **State** | Dropdown (`control=select`) | How does my state compare? On Geography, the picked state is highlighted against all others. |
| **Product category** | Multi-select (`control=multiselect`) | How do banking, debt collection, loans, etc. differ, without credit reporting drowning them out? |
| **Company** | Search box with suggestions | How does one company handle complaints? On Companies, it is highlighted on the scatter and gets its own breakdown. |
| **Years received** | Range slider (2011–2026) | Did things change over time, e.g. before and after the 2022 jump in complaints? |
| **Leave out Credit Reporting** | Checkbox (Products & Issues page only) | What do people complain about apart from credit reports (82% of all complaints)? |

Every menu gets its options from a suggest query, and each suggest query takes the other menus into
account, so the menus narrow each other. Pick a state, for example, and the Company and Product
category lists shrink to what's in that state (this is the bonus feature). The drill-down on the
Products & Issues page (product → sub-product → issue → sub-issue) is built on givens too, so your
place in it is saved in the URL. Menu choices also carry over when you switch pages.

## Three Main Questions

1. **Are complaints growing?** Yes, and at quite a rapid pace. From about 496,000 complaints in 2021
   to 5.4 million in 2025 and 6.5 million in 2026 through November 14. Almost all of the rapid growth
   comes from credit report complaints; credit reporting accounts for about 82% of the complaints.
2. **Who and what draws the most complaints?** TransUnion (5.3 million), Equifax (5.1 million) and
   Experian (4.8 million) together account for about 15 of the 19.2 million complaints. Compared to
   the largest bank, Bank of America, which has about 191,000 complaints.
3. **Who gets relief?** About a third of all finished complaints (35.7%, not counting "In progress"
   complaints) end with money back or another fix.
   Online complaint filers get relief more often than phone/mail filers, with online filers getting
   relief about 36% of the time and phone and mail filers about 19% of the time. Furthermore, older
   Americans (21.3%) and servicemembers (24.8%) get relief less often than everyone else (36.3%), but
   when they do, it's more often monetary relief: 8.4% of older Americans' complaints and 2.8% of
   servicemembers' complaints end up getting money back, compared to 1.1% for everyone else.

## How It Is Built

| File | What it is |
|---|---|
| `complaints.malloy` | My semantic model from Chapter 14a (measures, dimensions, views), plus the givens and their suggest queries |
| `population.malloy` | State population (Census Bureau, Vintage 2024) |
| `index.malloy` | Exports the source |
| `dashboards/common.malloy` | The `filtered` source that applies all four menus once, shared by every page |
| `dashboards/<page>.malloy` | Each page's queries; each one reuses a view from the model (`by_year`, `by_product_group`, `top_companies`, `relief_by_channel`, `top_issues`, `slowest_companies`, `by_state`) |
| `dashboards/<page>.jsx` | Each page's layout: titles, short explanations, charts and tables |
| `dashboards/shared/ui.jsx` | Shared colors, CSS, chart theme, page header, page tabs and sticky filter bar |
| `docs/` | The built website, plus the Parquet file |
| `scripts/bundle.mjs` | Builds `docs/` (see "What the AI Got Wrong" below for why it isn't just `malloyyo dashboard bundle`) |
| `scripts/serve.mjs` | Serves `docs/` at http://localhost:4181 like GitHub Pages would |
| `scripts/screenshots.mjs` | Takes the screenshots in `screenshots/` |
| `original/semantic_model.malloynb` | My original notebook from the semantic-model assignment |
| `model_before.malloy` | My model at the start of this week's assignment, kept unchanged to compare with `complaints.malloy` |
| `scripts/add_scores.mjs` | Adds the two model scores (`score_a`, `score_b`) to the Parquet file |
| `dashboards/advice.malloy`, `advice.jsx` | Should I File? |
| `dashboards/evaluation.malloy`, `evaluation.jsx` | Model Evaluation; its key view uses the React layer |
| `dashboards/eval_common.malloy` | The key view's query (`precision_by_category`), shared by Model Evaluation and the three layer pages |
| `dashboards/eval_vega.*`, `eval_react.*`, `eval_plotly.*` | The key view in Vega-Lite, React and Plotly (same query, same menus) |
| `dashboards/shared/reactkeyview.jsx` | The React key view, used by Model Evaluation and `eval_react` |
| `dashboards/shared/keyview.jsx` | The Vega-Lite key view and the frame of the three layer pages |
| `package.json` | Plotly (`plotly.js-dist-min`) for `eval_plotly`; run `npm install` before building (`node_modules/` is not in Git) |
| `notes/` | The before/after AI test, the cutoff numbers, the three-layer comparison and screenshots |

## Metric Definitions

Every number on the dashboard comes from one of these measures in `complaints.malloy`. Model A is the
simple rule (Model A, score from the product only); Model B also uses the issue, the company and the
filing channel.

| Question | Measure | Definition, including the catch |
|---|---|---|
| How often do complaints like mine get relief? | `pct_relief` | Complaints closed with relief (monetary, non-monetary, or the older "Closed with relief" code) ÷ finished complaints. "In progress" complaints are excluded from the denominator, because they have no outcome yet. |
| How often is it actual money back? | `pct_monetary` | Complaints closed with monetary relief ÷ finished complaints. "In progress" complaints are excluded. |
| Will the company respond on time? | `pct_late` | Complaints the company answered late or not at all (the CFPB's `timely_response` = false) ÷ all complaints sent to the company, "In progress" included. Descriptive only: it is never a model input. |
| When the model says "file", how often is it right? | `model_a_precision`, `model_b_precision` | Evaluated complaints the model flags as "worth filing" that got relief ÷ all evaluated complaints it flags. Evaluated = finished complaints received January 2025 to October 2026 only (the models learned from 2023–2024). Flagged = a score at or above the cutoff, default 50. Model A never scores above 55, so above a cutoff of 55 it flags no one and its precision is empty. |
| If I would have won, would it have told me to file? | `model_a_recall`, `model_b_recall` | Evaluated complaints that got relief and that the model flags ÷ all evaluated complaints that got relief. Same period and cutoff (default 50). Model A's recall is 0% above a cutoff of 55. |
| Is the model better than guessing? | `model_a_lift`, `model_b_lift` | The model's precision ÷ the relief rate of the same evaluated complaints (`eval_relief_rate`, same filters, January 2025 to October 2026). 1.00 = no better than guessing. Empty when the model flags no one (Model A above 55). |
| How often would it give me false hope? | `model_a_false_hope_rate`, `model_b_false_hope_rate` | Evaluated complaints the model flags that did not get relief ÷ all it flags (= 1 − precision). Same period and cutoff. Empty when the model flags no one (Model A above 55). |

## Good to Know

- **Relief** means the complaint was closed with monetary or non-monetary relief. This also includes
  "Closed with relief", an older code the CFPB used until May 2012. My original notebook missed that
  code. The overall relief rate is 35.7% of finished complaints: "In progress" complaints are left
  out because they have no outcome yet. (The 34.5% in my earlier version counted them as "no relief".)
- **Late or no response** counts complaints where the CFPB marked the company's response as not
  timely: 114K complaints, or 0.6% of the total.
- **November 2026 is left out of the monthly charts** because the data only covers its first two
  weeks. Recent months also look worse on relief and public responses, partly because many recent
  complaints are still "In progress" and haven't been closed yet.
- **"Servicer under contract with Federal Student Aid"** is left out of the company scatter and the
  slowest-responders table. All 7,900 of its complaints are coded "Untimely response" (0% on time,
  0% relief). It's a label for routing complaints to federal student-loan servicers, not a single
  company.
- **Charts that compare states or companies highlight your choice instead of filtering it out.** They
  ignore the State or Company menu, so every state or company stays on the chart and the one you
  picked shows up in orange.

## What the AI Got Wrong & How It Was Caught

- **A reserved word.** The AI named the year slider `YEARS`, which Malloy doesn't allow.
  `malloyyo lint` caught it right away with "'YEARS' is a reserved word", the same trap as `HOURS` in
  the assignment, and the slider is now called `YEAR_RANGE`.
- **A site that was blank in the browser.** Everything worked in `dashboard dev`, and lint passed, but
  the bundled pages were empty and said they couldn't find `docs/cfpb_complaints.parquet`. This was
  because of a Windows bug in malloyyo 0.2.81: the bundler writes the dashboard path with a backslash,
  so it never connects the dashboard to the data file. A small script, `scripts/bundle.mjs`, now runs
  the bundle and adds that connection itself. It also recolors the top bar navy.
- **A fix that didn't work.** A couple of charts on the first version of the dashboard zoomed in and
  out while they loaded. The AI's first fix didn't stop it. I noticed they were still flashing and
  then asked AI to completely rebuild the charts with a fixed size, which fixed the problem.
- **A drill-down that did nothing.** Opening the Products & Issues page with a drill-down choice in
  the link still showed "All products", because malloyyo ignores menu settings that the page's main
  query doesn't use. A screenshot of the built page caught this problem.
- **A wrong fact in the README.** The AI's first draft described how fast complaints grew, but its
  numbers didn't match the data. It was caught by checking the numbers against the yearly counts:
  about 496,000 complaints in 2021, 5.4 million in 2025 and 6.5 million in 2026 through November 14.
- **Smaller problems** were all found by looking at the charts rather than by lint. For example, hover
  tooltips never appeared, because malloyyo's charts don't support them, so the numbers now appear in
  a line above each chart. Some labels overlapped the axis numbers. A too-simple capitalization rule
  turned "CBC Companies" into "Cbc Companies". And one dot chart's axis ran from 15–50% instead of
  20–45%.

## Screenshots

`screenshots/` holds three screenshots of the site in the browser, each with different menu choices:

1. `1-overview-all-complaints.png`: Overview, no menus set (all 19.2 million complaints)
2. `2-companies-mohela-2020-2026.png`: Companies, Company = MOHELA, years 2020–2026
3. `3-geography-wa-banking-debt-2020-2026.png`: Geography, State = WA, Banking & Cards + Debt Collection, 2020–2026
