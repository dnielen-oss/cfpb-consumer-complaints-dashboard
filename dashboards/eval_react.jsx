// Step 5b, layer 2 of 3: the KEY VIEW in plain React (useQuery + divs, no chart library).
// Query: eval_react.malloy (the same as eval_vega and eval_plotly). Every number in the hover text
// comes from the query (gap vs. average, gap B vs. A, n, share told yes are computed in Malloy).
// Two hover designs (switch with ?~tip=sentence or ?~tip=card):
//   design 1 "sentence": one sentence under the chart updates on hover (the assignment's example)
//   design 2 "card":     a small card appears next to the bar you point at (KEPT: see notes/layer_comparison.md)
import React, { useState } from "react";
import { useUrlState } from "@malloyyo/dashboard";
import { ErrorNote, useRows, C, fmtPct, fmtInt } from "./shared/ui.jsx";
import { LayerPage, keyViewTitle, A_COLOR, B_COLOR } from "./shared/keyview.jsx";

const PLOT = 640;      // px for 0-100%
const LABEL = 190;     // px for the category names
const pts = (x) => (x == null || isNaN(x) ? "–" : (x >= 0 ? "+" : "−") + Math.abs(x * 100).toFixed(1) + " pts");

const CSS = `
.rk { position: relative; font-size: 13px; }
.rk-row { display: flex; align-items: center; height: 50px; }
.rk-label { width: ${LABEL}px; flex: none; text-align: right; padding-right: 10px; box-sizing: border-box; color: ${C.text}; font-size: 13px; }
.rk-plot { position: relative; width: ${PLOT}px; height: 42px; flex: none; }
.rk-grid { position: absolute; top: 0; bottom: 0; width: 1px; background: ${C.grid}; }
.rk-bar { position: absolute; left: 0; height: 16px; border-radius: 0 3px 3px 0; cursor: pointer; transition: opacity .15s; }
.rk-bar.a { top: 4px; background: ${A_COLOR}; }
.rk-bar.b { top: 22px; background: ${B_COLOR}; }
.rk-never { position: absolute; top: 4px; font-size: 11px; color: #7D8796; white-space: nowrap; }
.rk-tick { position: absolute; top: 0; height: 42px; width: 2.5px; background: ${C.ref}; pointer-events: none; }
.rk-axis { display: flex; margin-left: ${LABEL}px; width: ${PLOT}px; position: relative; height: 18px; color: ${C.sub}; font-size: 11px; }
.rk-axis span { position: absolute; transform: translateX(-50%); }
.rk-axis-title { margin-left: ${LABEL}px; width: ${PLOT}px; text-align: center; color: ${C.sub}; font-size: 11px; margin-top: 2px; }
.rk-sentence { margin-top: 12px; min-height: 40px; font-size: 14px; color: ${C.text}; }
.rk-card { position: absolute; z-index: 5; background: #fff; border: 1px solid ${C.border}; border-radius: 8px; box-shadow: 0 4px 14px rgba(11,37,69,.15);
  padding: 10px 12px; font-size: 13px; line-height: 1.5; pointer-events: none; width: 260px; }
.rk-card b { font-size: 14px; }
.rk-card .muted { color: ${C.sub}; }
`;

// The facts for one bar, from the query row.
function facts(r, model) {
  const k = model === "Model A" ? "a" : "b";
  const flagged = r[`model_${k}_flagged`];
  return {
    flagged, precision: r[`model_${k}_precision`], vsAvg: r[`${k}_vs_average`], told: r[`${k}_share_told`],
    vsA: k === "b" && r.model_a_flagged ? r.b_vs_a : null,
  };
}

export default function Dashboard({ givens }) {
  const q = useQuery_("key_view", givens);
  const [tip] = useUrlState("tip", "card");
  const [hover, setHover] = useState(null);       // { category, model, top, left }
  const rows = q.rows;
  const anyUnpicked = rows.some((r) => !r.picked);
  const hovered = hover && rows.find((r) => r.product_group === hover.category);
  const f = hovered && facts(hovered, hover.model);

  const sentence = !hovered ? "Point at a bar for its numbers."
    : !f.flagged ? `${hovered.product_group}, ${hover.model}: never says yes at this cutoff (${fmtInt(hovered.eval_count)} complaints, ${fmtPct(hovered.eval_relief_rate)} got relief).`
    : `${hovered.product_group}, ${hover.model}: right ${fmtPct(f.precision)} of the time, ${pts(f.vsAvg)} vs. the ${fmtPct(hovered.eval_relief_rate)} average${f.vsA != null ? `, ${pts(f.vsA)} vs. Model A` : ""}. Told ${fmtInt(f.flagged)} of ${fmtInt(hovered.eval_count)} complaints yes (${fmtPct(f.told)}).`;

  return (
    <LayerPage current="eval_react" layer="React" title={keyViewTitle(rows)} loading={q.loading}>
      <style>{CSS}</style>
      <ErrorNote error={q.error} />
      <div className="rk" onMouseLeave={() => setHover(null)}>
        {rows.map((r) => (
          <div className="rk-row" key={r.product_group} style={{ opacity: anyUnpicked && !r.picked ? 0.35 : 1 }}>
            <div className="rk-label">{r.product_group}</div>
            <div className="rk-plot">
              {[0, 0.25, 0.5, 0.75, 1].map((g) => <div key={g} className="rk-grid" style={{ left: g * PLOT }} />)}
              {["Model A", "Model B"].map((model) => {
                const ff = facts(r, model);
                const cls = model === "Model A" ? "a" : "b";
                if (!ff.flagged) {
                  return <div key={model} className="rk-never" style={{ left: r.eval_relief_rate * PLOT + 8, top: cls === "a" ? 4 : 22 }}
                    onMouseEnter={(e) => setHover({ category: r.product_group, model, top: e.currentTarget.parentElement.offsetTop, left: r.eval_relief_rate * PLOT })}>
                    {model} never says yes</div>;
                }
                const dim = hover && !(hover.category === r.product_group && hover.model === model);
                return <div key={model} className={`rk-bar ${cls}`} style={{ width: ff.precision * PLOT, opacity: dim ? 0.45 : 1 }}
                  onMouseEnter={(e) => setHover({ category: r.product_group, model, top: e.currentTarget.parentElement.offsetTop, left: ff.precision * PLOT })} />;
              })}
              <div className="rk-tick" style={{ left: r.eval_relief_rate * PLOT - 1 }} />
            </div>
          </div>
        ))}
        {rows.length > 0 && <>
          <div className="rk-axis">{[0, 0.2, 0.4, 0.6, 0.8, 1].map((g) => <span key={g} style={{ left: g * PLOT }}>{Math.round(g * 100)}%</span>)}</div>
          <div className="rk-axis-title">Right when it says yes (precision)</div>
        </>}

        {tip === "card" && hovered && (
          <div className="rk-card" style={{ top: hover.top - 6, left: Math.min(LABEL + hover.left + 14, LABEL + PLOT - 120) }}>
            <b>{hovered.product_group}</b> · {hover.model}<br />
            {f.flagged ? <>
              Right when it says yes: <b>{fmtPct(f.precision)}</b><br />
              vs. the {fmtPct(hovered.eval_relief_rate)} average: <b>{pts(f.vsAvg)}</b><br />
              {f.vsA != null && <>vs. Model A: <b>{pts(f.vsA)}</b><br /></>}
              <span className="muted">Told {fmtInt(f.flagged)} of {fmtInt(hovered.eval_count)} yes ({fmtPct(f.told)}) · {fmtPct(hovered.share_of_complaints)} of all complaints</span>
            </> : <>
              Never says yes at this cutoff.<br />
              <span className="muted">{fmtInt(hovered.eval_count)} complaints, {fmtPct(hovered.eval_relief_rate)} got relief</span>
            </>}
          </div>
        )}
      </div>
      {tip === "sentence" && <p className="rk-sentence">{sentence}</p>}
    </LayerPage>
  );
}

// useRows keeps the last rows while new ones load (no blank flash); named here so the file reads like
// the assignment's plain "useQuery" example.
function useQuery_(name, givens) { return useRows(name, givens); }
