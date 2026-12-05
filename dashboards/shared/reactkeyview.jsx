// The KEY VIEW drawn in plain React (no chart library), by product category, Model A (gray) vs.
// Model B (accent), sorted by Model B's precision, starting at zero. One or two panels:
//   "precision": right when it says yes, with each category's average relief rate as a dark tick
//                and a short note where a model never says yes;
//   "recall":    relief cases found, with a visible 0% stub and "finds 0 of N relief cases" where a
//                model finds none.
// Rows come from the precision_by_category view (eval_common.malloy); every number in the hover
// card is computed there. Used by the Model Evaluation page (both panels) and by eval_react (the
// React layer page, precision only).
// Hover designs: "card" (a small card next to the bar, the default) or "sentence" (one line under the chart).
import React, { useState } from "react";
import { C, fmtPct, fmtInt } from "./ui.jsx";
import { A_COLOR, B_COLOR } from "./keyview.jsx";

const LABEL = 190;     // px for the category names
const pts = (x) => (x == null || isNaN(x) ? "–" : (x >= 0 ? "+" : "−") + Math.abs(x * 100).toFixed(1) + " pts");
const TITLES = { precision: "Right when it says yes (precision)", recall: "Relief cases found (recall)" };

const css = (plot, GAP) => `
.rk { position: relative; font-size: 13px; }
.rk-row { display: flex; align-items: center; height: 50px; }
.rk-label { width: ${LABEL}px; flex: none; text-align: right; padding-right: 10px; box-sizing: border-box; color: ${C.text}; font-size: 13px; }
.rk-plot { position: relative; width: ${plot}px; height: 42px; flex: none; }
.rk-plot + .rk-plot, .rk-head > div + div, .rk-axis + .rk-axis { margin-left: ${GAP}px; }
.rk-grid { position: absolute; top: 0; bottom: 0; width: 1px; background: ${C.grid}; }
.rk-bar { position: absolute; left: 0; height: 16px; border-radius: 0 3px 3px 0; cursor: pointer; transition: opacity .15s; }
.rk-bar.a { top: 4px; background: ${A_COLOR}; }
.rk-bar.b { top: 22px; background: ${B_COLOR}; }
.rk-never { position: absolute; font-size: 11px; color: #7D8796; white-space: nowrap; cursor: default; line-height: 16px; }
.rk-tick { position: absolute; top: 0; height: 42px; width: 0; border-left: 2.5px dashed ${C.ref}; pointer-events: none; }
.rk-head { display: flex; margin-left: ${LABEL}px; margin-bottom: 4px; }
.rk-head > div { width: ${plot}px; font-size: 13px; font-weight: 650; color: ${C.text}; }
.rk-axes { display: flex; margin-left: ${LABEL}px; }
.rk-axis { position: relative; width: ${plot}px; height: 18px; color: ${C.sub}; font-size: 11px; flex: none; }
.rk-axis span { position: absolute; transform: translateX(-50%); }
.rk-axis-title { margin-left: ${LABEL}px; width: ${plot}px; text-align: center; color: ${C.sub}; font-size: 11px; margin-top: 2px; }
.rk-sentence { margin-top: 12px; min-height: 40px; font-size: 14px; color: ${C.text}; }
.rk-card { position: absolute; z-index: 5; background: #fff; border: 1px solid ${C.border}; border-radius: 8px; box-shadow: 0 4px 14px rgba(11,37,69,.15);
  padding: 10px 12px; font-size: 13px; line-height: 1.5; pointer-events: none; width: 270px; }
.rk-card b { font-size: 14px; }
.rk-card .muted { color: ${C.sub}; }
`;

// The facts for one bar, from the query row.
function facts(r, model) {
  const k = model === "Model A" ? "a" : "b";
  return {
    flagged: r[`model_${k}_flagged`], precision: r[`model_${k}_precision`], recall: r[`model_${k}_flagged`] ? r[`model_${k}_recall`] : 0,
    found: r[`${k}_relief_found`] || 0, vsAvg: r[`${k}_vs_average`], told: r[`${k}_share_told`],
    vsA: k === "b" && r.model_a_flagged ? r.b_vs_a : null,
    recallVsA: k === "b" ? (r.model_b_flagged ? r.model_b_recall : 0) - (r.model_a_flagged ? r.model_a_recall : 0) : null,
  };
}

export function ReactKeyView({ rows, tip = "card", panels = ["precision"], plot = 640, gap: GAP = 40, titles = TITLES }) {
  const anyUnpicked = rows.some((r) => !r.picked);
  const [hover, setHover] = useState(null);       // { category, model, panel, top, left }
  const hovered = hover && rows.find((r) => r.product_group === hover.category);
  const f = hovered && facts(hovered, hover.model);
  const offset = (panel) => LABEL + panels.indexOf(panel) * (plot + GAP);
  const total = LABEL + panels.length * plot + (panels.length - 1) * GAP;

  const enter = (r, model, panel, value) => (e) =>
    setHover({ category: r.product_group, model, panel, top: e.currentTarget.parentElement.offsetTop, left: offset(panel) + value * plot });

  let sentence = "Point at a bar for its numbers.";
  if (hovered && hover.panel === "precision") {
    sentence = !f.flagged ? `${hovered.product_group}, ${hover.model}: never says yes at this cutoff (${fmtInt(hovered.eval_count)} complaints, ${fmtPct(hovered.eval_relief_rate)} got relief).`
      : `${hovered.product_group}, ${hover.model}: right ${fmtPct(f.precision)} of the time, ${pts(f.vsAvg)} vs. the ${fmtPct(hovered.eval_relief_rate)} average${f.vsA != null ? `, ${pts(f.vsA)} vs. Model A` : ""}. Told ${fmtInt(f.flagged)} of ${fmtInt(hovered.eval_count)} complaints yes (${fmtPct(f.told)}).`;
  } else if (hovered) {
    sentence = `${hovered.product_group}, ${hover.model}: finds ${fmtInt(f.found)} of ${fmtInt(hovered.relief_count)} relief cases (${fmtPct(f.recall)}).`;
  }

  const precisionPlot = (r) => (
    <div className="rk-plot" key="precision">
      {[0, 0.25, 0.5, 0.75, 1].map((g) => <div key={g} className="rk-grid" style={{ left: g * plot }} />)}
      {["Model A", "Model B"].map((model) => {
        const ff = facts(r, model);
        const cls = model === "Model A" ? "a" : "b";
        if (!ff.flagged) {
          return <div key={model} className="rk-never" style={{ left: r.eval_relief_rate * plot + 8, top: cls === "a" ? 4 : 22 }}
            onMouseEnter={enter(r, model, "precision", r.eval_relief_rate)}>{model} says yes to no one</div>;
        }
        if (!ff.precision) {    // says yes to a few, none of whom got relief: a 0% bar would be invisible
          return <div key={model} className="rk-never" style={{ left: r.eval_relief_rate * plot + 8, top: cls === "a" ? 4 : 22 }}
            onMouseEnter={enter(r, model, "precision", r.eval_relief_rate)}>{model}: 0 of {fmtInt(ff.flagged)} right</div>;
        }
        const dim = hover && !(hover.category === r.product_group && hover.model === model && hover.panel === "precision");
        return <div key={model} className={`rk-bar ${cls}`} style={{ width: ff.precision * plot, opacity: dim ? 0.45 : 1 }}
          onMouseEnter={enter(r, model, "precision", ff.precision)} />;
      })}
      <div className="rk-tick" style={{ left: r.eval_relief_rate * plot - 1 }} />
    </div>
  );

  const recallPlot = (r) => (
    <div className="rk-plot" key="recall">
      {[0, 0.25, 0.5, 0.75, 1].map((g) => <div key={g} className="rk-grid" style={{ left: g * plot }} />)}
      {["Model A", "Model B"].map((model) => {
        const ff = facts(r, model);
        const cls = model === "Model A" ? "a" : "b";
        const dim = hover && !(hover.category === r.product_group && hover.model === model && hover.panel === "recall");
        const width = Math.max(3, ff.recall * plot);            // a visible stub at 0%
        return <React.Fragment key={model}>
          <div className={`rk-bar ${cls}`} style={{ width, opacity: dim ? 0.45 : 1 }} onMouseEnter={enter(r, model, "recall", ff.recall)} />
          {ff.found === 0 && <div className="rk-never" style={{ left: width + 6, top: cls === "a" ? 4 : 22 }}
            onMouseEnter={enter(r, model, "recall", 0)}>finds 0 of {fmtInt(r.relief_count)} relief cases</div>}
        </React.Fragment>;
      })}
    </div>
  );

  return (
    <>
      <style>{css(plot, GAP)}</style>
      <div className="rk" onMouseLeave={() => setHover(null)}>
        {panels.length > 1 && <div className="rk-head">{panels.map((p) => <div key={p}>{titles[p]}</div>)}</div>}
        {rows.map((r) => (
          <div className="rk-row" key={r.product_group} style={{ opacity: anyUnpicked && !r.picked ? 0.35 : 1 }}>
            <div className="rk-label">{r.product_group}</div>
            {panels.map((p) => (p === "precision" ? precisionPlot(r) : recallPlot(r)))}
          </div>
        ))}
        {rows.length > 0 && <>
          <div className="rk-axes">{panels.map((p) => (
            <div className="rk-axis" key={p}>{[0, 0.2, 0.4, 0.6, 0.8, 1].map((g) => <span key={g} style={{ left: g * plot }}>{Math.round(g * 100)}%</span>)}</div>
          ))}</div>
          {panels.length === 1 && <div className="rk-axis-title">{titles[panels[0]]}</div>}
        </>}

        {tip === "card" && hovered && (
          <div className="rk-card" style={{ top: hover.top - 6, left: Math.min(hover.left + 14, total - 280) }}>
            <b>{hovered.product_group}</b> · {hover.model}<br />
            {hover.panel === "recall" ? <>
              Relief cases found: <b>{fmtPct(f.recall)}</b><br />
              {fmtInt(f.found)} of {fmtInt(hovered.relief_count)} complaints that got relief<br />
              {f.recallVsA != null && <>vs. Model A: <b>{pts(f.recallVsA)}</b><br /></>}
              <span className="muted">Benchmark: saying yes to everyone finds 100% · told {fmtPct(f.told)} yes · average relief rate {fmtPct(hovered.eval_relief_rate)}</span>
            </> : f.flagged ? <>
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
    </>
  );
}
