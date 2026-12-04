// Step 5b, layer 3 of 3: the KEY VIEW with Plotly (plotly.js-dist-min, installed with npm; see
// package.json). Query: eval_plotly.malloy (the same as eval_vega and eval_react). The hover
// extras (gap vs. average, gap B vs. A, n, share told yes) come from the query as customdata.
// Two hover designs (switch with ?~tip=default or ?~tip=template):
//   design 1 "default":  Plotly's built-in hover label (category, model, value)
//   design 2 "template": a hovertemplate with the extras (KEPT: see notes/layer_comparison.md)
import React, { useEffect, useRef } from "react";
import Plotly from "plotly.js-dist-min";
import { useUrlState } from "@malloyyo/dashboard";
import { ErrorNote, useRows, C } from "./shared/ui.jsx";
import { LayerPage, keyViewTitle, A_COLOR, B_COLOR } from "./shared/keyview.jsx";

// A share-point gap as text, e.g. 0.429 -> "+42.9 pts" (the same format as the Vega-Lite and React layers).
const ptsText = (x) => (x == null || isNaN(x) ? "–" : (x >= 0 ? "+" : "−") + Math.abs(x * 100).toFixed(1) + " pts");
const FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

export default function Dashboard({ givens }) {
  const q = useRows("key_view", givens);
  const [tip] = useUrlState("tip", "template");
  const ref = useRef(null);
  const rows = q.rows;

  useEffect(() => {
    if (!ref.current || !rows.length) return;
    const cats = rows.map((r) => r.product_group);
    const anyUnpicked = rows.some((r) => !r.picked);
    const trace = (model, k, color) => ({
      type: "bar", orientation: "h", name: model,
      y: cats, x: rows.map((r) => (r[`model_${k}_flagged`] ? r[`model_${k}_precision`] : null)),
      marker: { color, opacity: rows.map((r) => (anyUnpicked && !r.picked ? 0.3 : 1)) },
      // customdata: [gap vs. average, gap vs. Model A, n, told yes, share told yes, average, share of all complaints]
      // (the gap vs. the average is formatted as "+42.9 pts", like the other two layers)
      customdata: rows.map((r) => [ptsText(r[`${k}_vs_average`]), k === "b" ? r.b_vs_a : null, r.eval_count, r[`model_${k}_flagged`],
        r[`${k}_share_told`], r.eval_relief_rate, r.share_of_complaints]),
      // the "vs. Model A" line only where Model A says yes (a %{customdata} of null printed "+NaN%")
      text: rows.map((r) => (k === "b" ? (r.model_a_flagged ? `<br>vs. Model A: ${(r.b_vs_a >= 0 ? "+" : "−") + Math.abs(r.b_vs_a * 100).toFixed(1)} pts` : "<br>Model A never says yes here") : "")),
      ...(tip === "template" ? {
        hovertemplate: `<b>%{y}</b> · ${model}<br>Right when it says yes: <b>%{x:.1%}</b><br>` +
          `vs. the %{customdata[5]:.1%} average: <b>%{customdata[0]}</b>%{text}` +
          `<br>Told %{customdata[3]:,} of %{customdata[2]:,} yes (%{customdata[4]:.1%})<extra></extra>`, textposition: "none",
      } : { hoverinfo: "x+y+name" }),
    });
    // average relief rate: a dark tick across each category's pair of bars
    const shapes = rows.map((r, i) => ({ type: "line", xref: "x", yref: "y", x0: r.eval_relief_rate, x1: r.eval_relief_rate,
      y0: i - 0.42, y1: i + 0.42, line: { color: C.ref, width: 2.5 } }));
    // a model that never says yes in a category: say so, next to the tick. With the axis reversed,
    // Model A (the first trace) sits ABOVE the category line, so its note goes at -0.2.
    const notes = [];
    rows.forEach((r, i) => [["Model A", "a", -0.2], ["Model B", "b", 0.2]].forEach(([model, k, dy]) => {
      if (!r[`model_${k}_flagged`]) notes.push({ x: r.eval_relief_rate, y: i + dy, xref: "x", yref: "y", text: `${model} never says yes`,
        showarrow: false, xanchor: "left", xshift: 8, font: { size: 11, color: "#7D8796" } });
    }));
    Plotly.react(ref.current, [trace("Model A", "a", A_COLOR), trace("Model B", "b", B_COLOR)], {
      barmode: "group", bargap: 0.3, bargroupgap: 0.08, showlegend: false,
      height: rows.length * 52 + 90, margin: { l: 190, r: 30, t: 10, b: 60 },
      font: { family: FONT, size: 12, color: C.sub },
      xaxis: { range: [0, 1], tickformat: ".0%", gridcolor: C.grid, zeroline: false, title: { text: "Right when it says yes (precision)", font: { size: 11 } } },
      yaxis: { autorange: "reversed", tickfont: { size: 13, color: C.text }, ticksuffix: "  " },
      shapes, annotations: notes, paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)",
      hoverlabel: { bgcolor: "#fff", bordercolor: C.border, font: { family: FONT, size: 13, color: C.text } },
    }, { displaylogo: false, responsive: true, modeBarButtonsToRemove: ["lasso2d", "select2d"] });
  }, [rows, tip]);

  return (
    <LayerPage current="eval_plotly" layer="Plotly" title={keyViewTitle(rows)} loading={q.loading}>
      <ErrorNote error={q.error} />
      <div ref={ref} style={{ width: "100%", maxWidth: 900 }} />
    </LayerPage>
  );
}
