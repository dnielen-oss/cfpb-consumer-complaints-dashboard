# Step 5b: one key view, three visualization layers

**The key view:** precision by product category, Model A (gray) vs. Model B (accent), as grouped
horizontal bars sorted by Model B's precision, starting at zero. Each category's average relief
rate is a dark tick, and a gray note marks where a model never says yes. It is visual 2 of the
Model Evaluation page.

**Chosen for the main dashboard: React.** The Model Evaluation page draws the key view with the same
component as `eval_react` (`dashboards/shared/reactkeyview.jsx`).

**Same query and menus on all three pages.** Each of `dashboards/eval_vega.malloy`,
`eval_react.malloy` and `eval_plotly.malloy` runs
`query: key_view is eval_categories -> precision_by_category`. That view is defined once, in
`dashboards/eval_common.malloy`.

- **Menus:** Product category (highlights categories), About you, and the decision threshold (cutoff).
- **Computed in Malloy:** every tooltip extra: gap vs. the average (`a_vs_average`, `b_vs_average`),
  gap B vs. A (`b_vs_a`), n (`eval_count`), share told yes (`a_share_told`, `b_share_told`) and share
  of all complaints (`share_of_complaints`).
- **Switching tooltip designs:** each page has both. Add `?~tip=…` to the URL. The default is the
  design I kept.

Pages, with `malloyyo dashboard dev -p 4180` running (open them in a normal browser; the Claude app's
preview pane cannot show these pages, because they run inside an iframe):
- http://localhost:4180/?d=eval_vega
- http://localhost:4180/?d=eval_react
- http://localhost:4180/?d=eval_plotly

Screenshots are in `notes/layers/`, all at default settings (cutoff 50, everyone), pointing at
Debt Collection / Model B.

## Comparison (for the reflection)

| | Vega-Lite | React | Plotly |
|---|---|---|---|
| How long did it take to get right? | Fastest: the spec was shared with the Model Evaluation page, so the chart worked on the first build. One extra round to try the built-in tooltip (it does not work, see below). 21 lines on the page plus about 90 lines of shared spec. | One build for the chart; every piece (bars, grid lines, axis labels, tick, hover card) written by hand. 113 lines. The first hover test showed nothing because my test mouse landed just past the end of the bar (a test mistake, not a code bug). | Three builds: install the package, then two bugs fixed (see the log). 67 lines, but the site's Plotly page is 4.8 MB of JavaScript (React page 5 KB, Vega-Lite page 0.6 KB). |
| How does it look? | Clean, but the hover info appears as a line of text above the chart, which is easy to miss. | Cleanest; it matches the rest of the dashboard, and the hovered bar stays bright while the others fade. | Looks fine, but the zoom and toolbar buttons are clutter this chart doesn't need. |
| How good is the mouse-over? | Built-in tooltip: nothing appears. Readout line: works, two lines above the chart with every extra, but your eye has to leave the bar to read it. | Sentence: works, one sentence under the chart. Card: works, a small card next to the bar with every extra. | Default: a small label "(74%, Debt Collection) Model B", with no extras. Template: a box next to the bar with every extra. A zoom/pan toolbar also appears on hover. |
| What would make you choose it? | I would choose this when I need a quick, standard chart and a simple hover is enough. | I would choose this when I want the chart to look exactly like the rest of my dashboard and have a clear, easy-to-read hover card. That's why I used it for my main dashboard. | I would choose this when people need to zoom in or move around in the chart, like on a map or a long timeline. |

## Log: attempts, fixes and problems

### Vega-Lite (`eval_vega.jsx`, spec in `shared/keyview.jsx`)
1. Reused the key-view spec from the Model Evaluation page. It rendered correctly on the first build.
2. **Tooltip design 1, Vega-Lite's own tooltip** (`tooltip` on the bar mark and in the encoding):
   pointing at a bar shows **nothing**. malloyyo's `<VegaChart>` has no tooltip handler, the same
   problem found last week. `notes/layers/H-vega-1-tooltip.png`
3. **Tooltip design 2, readout line** (KEPT): a selection on the hovered bar fills a text mark above
   the plot:
   - "Debt Collection · Model B: right 74.1% of the time, +49.3 pts vs. the 24.9% average"
   - "told 46,674 of 545,292 to file (8.6%) · 4.9% of all complaints"

   `notes/layers/H-vega-2-readout.png`
4. Problems carried over from last week and already solved in the shared spec:
   - Charts flashed and zoomed while loading: fixed with a fixed size and padding (`autosize: none`).
   - Labels ran into the average-rate ticks: fixed by placing the "never says yes" note right of the tick.

### React (`eval_react.jsx`)
1. Plain `<div>` bars sized as a percentage of 640 px, with my own grid lines, axis labels, average
   tick and "never says yes" notes. `useRows` (a wrapper around `useQuery`) keeps the last rows while
   new ones load, so the chart does not go blank.
2. **Hover design 1, sentence** (the assignment's example): one sentence under the chart:
   "Debt Collection, Model B: right 74.1% of the time, +49.3 pts vs. the 24.9% average. Told 46,674
   of 545,292 complaints yes (8.6%)." The other bars fade. `notes/layers/H-react-1-sentence.png`
3. **Hover design 2, card** (KEPT): a small card next to the bar with the category, precision, the
   gap vs. the average, the gap vs. Model A (when A says yes), told yes / n and the share of all
   complaints. `notes/layers/H-react-2-card.png`
4. Problem: none in the code. My first automated hover test pointed past the end of the bar.

### Plotly (`eval_plotly.jsx`)
1. `npm install plotly.js-dist-min` added `package.json` and `node_modules/`. `node_modules/` is now
   in `.gitignore`.
   - malloyyo's help says a custom component may import only React and `@malloyyo/dashboard`, but
     both `malloyyo dashboard bundle` and `malloyyo dashboard dev` load Plotly from `node_modules`
     (checked in a browser on both).
   - The cost: `docs/assets/eval_plotly.js` is 4.8 MB.
2. **Problem 1:** the "Model A never says yes" notes landed on Model B's bars.
   - Cause: with the category axis reversed (largest first), the first trace (Model A) sits *above*
     the category line, not below.
   - Fix: flipped the note's offset.
3. **Problem 2:** the custom hover showed "vs. Model A: +NaN%" in every category where Model A never
   says yes.
   - Cause: `b_vs_a` is empty (null) there, and Plotly prints null as NaN.
   - Fix: a per-bar text line instead, which reads "Model A never says yes here" in those categories.
4. **Hover design 1, Plotly's default label:** "(74%, Debt Collection) Model B": the value and
   category only, no extras. `notes/layers/H-plotly-1-default.png`
5. **Problem 3:** the custom hover printed the gap vs. the average as "+49.3%" while the other two
   layers say "+49.3 pts" (it is a difference between two percentages).
   - Fix: format the gap as text ("+49.3 pts") before handing it to Plotly.
6. **Hover design 2, hovertemplate** (KEPT): precision, the gap vs. the average, the gap vs. Model A
   (or "Model A never says yes here") and told yes / n. `notes/layers/H-plotly-2-template.png`
7. Plotly also shows its toolbar (download, zoom, pan) when you point at the chart. Zooming does not
   help a five-bar chart.
