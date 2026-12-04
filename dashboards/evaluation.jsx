// Page 7: Model Check, Model A (simple rule) vs. Model B. Queries: evaluation.malloy (unchanged).
// Built to be read in five seconds, in three sections:
//   1. Which model makes better predictions?  The two models side by side: precision and recall
//      big, F1 and lift small, with the benchmark (average relief rate) and n; one plain sentence.
//   2. Where does each model perform better?  ONE chart: precision and recall per product category.
//   3. Explore the results.  The threshold slider and category menu (secondary), then a closed
//      "Technical details" panel: all metrics, the threshold curves and the method.
// Every number comes from the Malloy measures (model_scorecard, model_by_product_group, ...).
// Colors: Model A = neutral gray, Model B = the one accent color, benchmarks = dark.
// "Model A" is the simple rule (score_a, the model's model_a_* measures); "Model B" is score_b.
import React from "react";
import { Controls, Given, useGiven } from "@malloyyo/dashboard";
import { PageShell, ErrorNote, Chart, ClearFilters, useRows, usePicked, frame, vegaConfig, C, fmtPct, fmtInt, fmtShort } from "./shared/ui.jsx";

const B_COLOR = C.accent;        // Model B
const A_COLOR = "#8F9BAD";       // Model A (neutral gray)
const MODELS = ["Model A", "Model B"];
const modelScale = { domain: MODELS, range: [A_COLOR, B_COLOR] };
const RULE_A_MAX = 55;           // Model A's highest score (the best product relief rate in 2023-2024)

const pts = (x) => (x == null || isNaN(x) ? "–" : (x >= 0 ? "+" : "−") + Math.abs(x * 100).toFixed(1) + " pts");
const times = (x) => (x == null || isNaN(x) ? "–" : Number(x).toFixed(2) + "×");
const f1 = (x) => (x == null || isNaN(x) ? "–" : Number(x).toFixed(2));

// The threshold menu holds a filter expression such as "[50 to 100]". The lower end is the threshold.
function useCutoff() {
  const { value } = useGiven("CUTOFF");
  const nums = String(value ?? "[50 to 100]").match(/\d+(\.\d+)?/g) || ["50"];
  return { low: Number(nums[0]), high: nums.length > 1 ? Number(nums[1]) : 100 };
}

const CSS = `
.mc-section { display: grid; gap: 14px; }
.mc-h { font-size: 24px; font-weight: 750; margin: 8px 0 0; }
.mc-lede { margin: 0; font-size: 16px; color: ${C.sub}; }
.mc-setting { margin: 0; font-size: 13px; color: ${C.sub}; }
.mc-setting a { color: ${C.navy}; }
.mc-models { display: grid; grid-template-columns: repeat(auto-fit, minmax(380px, 1fr)); gap: 16px; }
.mc-model { background: #fff; border: 1px solid ${C.border}; border-radius: 12px; padding: 18px 22px 16px; border-top: 6px solid ${A_COLOR}; }
.mc-model.b { border-top-color: ${B_COLOR}; }
.mc-model .name { font-size: 20px; font-weight: 750; }
.mc-model .what { font-size: 13px; color: ${C.sub}; margin-top: 2px; }
.mc-metrics { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 16px 0 12px; }
.mc-metric .v { font-size: 44px; font-weight: 800; line-height: 1; font-variant-numeric: tabular-nums; }
.mc-metric .l { font-size: 14px; color: ${C.text}; margin-top: 6px; line-height: 1.3; }
.mc-metric .l small { display: block; color: ${C.sub}; font-size: 12px; }
.mc-metric .d { display: inline-block; margin-top: 6px; font-size: 12px; font-weight: 650; background: #F1F3F6; border-radius: 4px; padding: 1px 7px; }
.mc-metric .none { font-size: 18px; font-weight: 700; line-height: 1.25; }
.mc-small { font-size: 13px; color: ${C.sub}; border-top: 1px solid #EEF0F3; padding-top: 10px; }
.mc-bench { display: flex; flex-wrap: wrap; gap: 6px 24px; font-size: 13px; color: ${C.sub}; }
.mc-bench b { color: ${C.text}; }
.mc-says { background: #fff; border: 1px solid ${C.border}; border-left: 5px solid ${B_COLOR}; border-radius: 10px; padding: 14px 18px; font-size: 17px; line-height: 1.45; }
.mc-card { background: #fff; border: 1px solid ${C.border}; border-radius: 12px; padding: 18px 22px; overflow-x: auto; }
.mc-card h3 { margin: 0 0 4px; font-size: 18px; font-weight: 700; }
.mc-legend { display: flex; gap: 18px; font-size: 13px; color: ${C.sub}; align-items: center; flex-wrap: wrap; margin: 6px 0 4px; }
.mc-dot { display: inline-block; width: 11px; height: 11px; border-radius: 50%; margin-right: 6px; vertical-align: middle; }
.mc-tick { display: inline-block; width: 3px; height: 13px; background: ${C.ref}; margin-right: 6px; vertical-align: middle; }
.mc-explore { background: #F9FAFB; border: 1px solid ${C.border}; border-radius: 12px; padding: 14px 22px 16px; }
.mc-explore .row { display: flex; gap: 20px; align-items: flex-end; flex-wrap: wrap; }
.mc-explore .row > .ctl { flex: 1; min-width: 300px; }
.mc-explore .ctl > * { background: transparent !important; border: 0 !important; margin: 0 !important; padding: 0 !important; }
.mc-explore .ctl > div > div:first-child { display: grid !important; grid-template-columns: 1fr 1fr; column-gap: 24px !important; width: 100%; }
.mc-explore .ctl label, .mc-explore .ctl .dash-label { color: ${C.sub}; }
.mc-explore .dash-range { width: 100% !important; }
.mc-explore .ctl label > div { width: 100% !important; }
.mc-explore .cf-clear { margin: 0 0 6px; align-self: flex-end; }
.mc-help { font-size: 13px; color: ${C.sub}; margin: 10px 0 0; }
.mc-details summary { cursor: pointer; font-weight: 650; font-size: 15px; color: ${C.navy}; padding: 4px 0; }
.mc-details[open] summary { margin-bottom: 12px; }
.mc-table { border-collapse: collapse; font-size: 14px; width: 100%; max-width: 860px; margin-bottom: 18px; }
.mc-table th, .mc-table td { padding: 7px 10px; border-bottom: 1px solid #EEF0F3; text-align: right; font-variant-numeric: tabular-nums; }
.mc-table th:first-child, .mc-table td:first-child { text-align: left; }
.mc-table th { font-size: 12px; color: ${C.sub}; font-weight: 600; }
.mc-curves { display: grid; grid-template-columns: repeat(auto-fit, minmax(560px, 1fr)); gap: 8px; }
.mc-method { font-size: 13px; color: ${C.sub}; line-height: 1.55; max-width: 980px; }
`;

// ── 1. One model card ────────────────────────────────────────────────
function ModelCard({ b, k, empty, loading }) {
  const key = b ? "model_b" : "model_a";
  const other = b ? "model_a" : "model_b";
  const p = k[key + "_precision"], r = k[key + "_recall"];
  const showDelta = b && !empty && k.model_a_flagged > 0;
  return (
    <section className={"mc-model" + (b ? " b" : "") + (loading ? " cf-loading" : "")}>
      <div className="name">{b ? "Model B" : "Model A"}</div>
      <div className="what">{b ? "Uses the product, issue, company and how the complaint was filed" : "A simple rule: uses only the product"}</div>
      <div className="mc-metrics">
        {empty ? (
          <div className="mc-metric" style={{ gridColumn: "1 / -1" }}>
            <div className="none">Recommends filing for no complaints at this threshold</div>
            <div className="l"><small>So it has no precision, and its recall is 0%.</small></div>
          </div>
        ) : <>
          <div className="mc-metric">
            <div className="v">{fmtPct(p)}</div>
            <div className="l">Right when it recommends filing<small>precision</small></div>
            {showDelta && <span className="d">{pts(p - k[other + "_precision"])} vs. A</span>}
          </div>
          <div className="mc-metric">
            <div className="v">{fmtPct(r)}</div>
            <div className="l">Relief cases it identified<small>recall</small></div>
            {showDelta && <span className="d">{pts(r - k[other + "_recall"])} vs. A</span>}
          </div>
        </>}
      </div>
      <div className="mc-small">
        {empty ? "F1 –  ·  Lift –" : <>F1 score <b>{f1(k[key + "_f1"])}</b>  ·  Lift <b>{times(k[key + "_lift"])}</b>  ·  Recommends filing for {fmtPct(k[key + "_flag_rate"])} ({fmtShort(k[key + "_flagged"])} complaints)</>}
      </div>
    </section>
  );
}

// The plain-language reading of section 1, from the numbers on the page.
function interpretation(k, aEmpty, bEmpty) {
  if (aEmpty && bEmpty) return "At this threshold neither model recommends filing for any complaint. Lower the threshold below.";
  if (aEmpty) return "At this threshold Model A recommends filing for no complaints, so only Model B identifies complaints that may receive relief.";
  if (bEmpty) return "At this threshold Model B recommends filing for no complaints, so only Model A identifies complaints that may receive relief.";
  const bPrecise = k.model_b_precision > k.model_a_precision;
  const aReach = k.model_a_recall > k.model_b_recall;
  if (bPrecise && aReach) return "Model B is more selective: when it recommends filing, its recommendations are more often correct. Model A identifies a larger share of complaints that eventually receive relief.";
  if (!bPrecise && !aReach) return "Model A is more selective: when it recommends filing, its recommendations are more often correct. Model B identifies a larger share of complaints that eventually receive relief.";
  if (bPrecise) return "Model B does better on both: its recommendations are more often correct, and it identifies at least as large a share of complaints that eventually receive relief.";
  return "Model A does better on both: its recommendations are more often correct, and it identifies a larger share of complaints that eventually receive relief.";
}

// ── 2. The one chart: precision and recall per product category ──────
// Each row is a product category (largest first). A gray dot = Model A, an accent dot = Model B,
// joined by a line so the gap is easy to see. Dark tick (left) = the category's average relief rate.
function categoryRows(rows) {
  const out = [];
  for (const r of rows) {
    const aF = r.model_a_flagged, bF = r.model_b_flagged;
    const aP = aF ? r.model_a_precision : null, bP = bF ? r.model_b_precision : null;
    const aR = aF ? r.model_a_recall : 0, bR = bF ? r.model_b_recall : 0;
    const say = (name, p, f) => (f ? `${name} right ${fmtPct(p)}` : `${name} never recommends filing`);
    const shared = {
      product_group: r.product_group, base: r.eval_relief_rate,
      p_lo: aP != null && bP != null ? Math.min(aP, bP) : null, p_hi: aP != null && bP != null ? Math.max(aP, bP) : null,
      r_lo: Math.min(aR, bR), r_hi: Math.max(aR, bR),
      readout_p: `${r.product_group}: ${say("B", bP, bF)}, ${say("A", aP, aF)}|average relief rate ${fmtPct(r.eval_relief_rate)} · n = ${fmtInt(r.eval_count)} complaints`,
      readout_r: `${r.product_group}: B identified ${fmtPct(bR)}, A ${fmtPct(aR)}|of the ${fmtInt(r.relief_count)} complaints that received relief`,
    };
    out.push({ ...shared, model: "Model A", flagged: aF, precision: aP, recall: aR });
    out.push({ ...shared, model: "Model B", flagged: bF, precision: bP, recall: bR });
  }
  return out;
}

function panel(measure, title, order, picked, width, height, withLabels) {
  const lo = measure === "precision" ? "p_lo" : "r_lo", hi = measure === "precision" ? "p_hi" : "r_hi";
  const hover = "hover_" + measure;
  const pickedList = JSON.stringify(picked);
  const y = { field: "product_group", type: "nominal", sort: order, title: null,
              axis: withLabels ? { labelLimit: 170, labelFontSize: 13, labelColor: C.text, domain: false, ticks: false,
                                   labelFontWeight: picked.length ? { expr: `indexof(${pickedList}, datum.value) >= 0 ? 'bold' : 'normal'` } : "normal" } : null };
  const x = { type: "quantitative", scale: { domain: [0, 1] }, title, axis: { format: ".0%", tickCount: 5, titleFontSize: 12, titleColor: C.text } };
  return {
    width, height,
    layer: [
      { transform: [{ filter: `datum.model == 'Model B' && datum.${lo} != null` }],
        mark: { type: "rule", color: "#D5DAE1", strokeWidth: 4 },
        encoding: { y, x: { ...x, field: lo }, x2: { field: hi } } },
      ...(measure === "precision" ? [{
        transform: [{ filter: "datum.model == 'Model B'" }],
        mark: { type: "tick", color: C.ref, thickness: 2, size: 22 },
        encoding: { y, x: { ...x, field: "base" } } }] : []),
      { params: [{ name: hover, select: { type: "point", on: "pointerover", clear: "pointerout", fields: ["product_group"] } }],
        transform: [{ filter: `datum.${measure} != null` }],
        mark: { type: "circle", size: 190, stroke: "#fff", strokeWidth: 1.5, cursor: "pointer", opacity: 1 },
        encoding: { y, x: { ...x, field: measure }, color: { field: "model", type: "nominal", scale: modelScale, legend: null },
                    opacity: { condition: { param: hover, empty: true, value: 1 }, value: 0.35 } } },
      // precision only: Model A never recommends filing in this category -> say so, in gray
      // (left of the average-relief tick when there is room, otherwise right of it)
      ...(measure === "precision" ? [{
        transform: [{ filter: "datum.model == 'Model A' && datum.flagged == 0 && datum.base >= 0.33" }],
        mark: { type: "text", align: "left", dx: 2, fontSize: 11, color: "#8A94A3" },
        encoding: { y, x: { value: 0 }, text: { value: "A never recommends filing" } } }, {
        transform: [{ filter: "datum.model == 'Model A' && datum.flagged == 0 && datum.base < 0.33" }],
        mark: { type: "text", align: "left", dx: 9, fontSize: 11, color: "#8A94A3" },
        encoding: { y, x: { ...x, field: "base" }, text: { value: "A never recommends filing" } } }] : []),
      { transform: [{ filter: { param: hover, empty: false } }, { filter: "datum.model == 'Model B'" }],
        mark: { type: "text", align: "left", baseline: "top", fontSize: 12, fontWeight: 600, color: C.text, lineBreak: "|", lineHeight: 15, limit: width },
        encoding: { x: { value: 0 }, y: { value: -42 }, text: { field: measure === "precision" ? "readout_p" : "readout_r" } } },
      { transform: [{ aggregate: [{ op: "count", as: "n" }] }],
        mark: { type: "text", align: "left", baseline: "top", fontSize: 12, color: C.sub },
        encoding: { x: { value: 0 }, y: { value: -42 }, text: { value: "Hover over a category for the numbers" },
                    opacity: { condition: { param: hover, empty: true, value: 1 }, value: 0 } } },
    ],
  };
}

function categorySpec(order, picked) {
  const height = Math.max(1, order.length) * 48;
  return {
    config: { ...vegaConfig, view: { stroke: null } },
    padding: { left: 0, top: 48, right: 16, bottom: 6 },
    spacing: 56,
    hconcat: [
      panel("precision", "Right when it recommends filing (precision)", order, picked, 400, height, true),
      panel("recall", "Relief cases it identified (recall)", order, picked, 400, height, false),
    ],
  };
}

// The chart's takeaway title, from the numbers.
function categoryTitle(rows) {
  if (!rows.length) return "Where does each model perform better?";
  const name = (r) => r.product_group;
  const bPrec = rows.filter((r) => r.model_b_flagged > 0 && (!r.model_a_flagged || r.model_b_precision > r.model_a_precision));
  const aRec = rows.filter((r) => (r.model_a_flagged ? r.model_a_recall : 0) > (r.model_b_flagged ? r.model_b_recall : 0));
  const first = bPrec.length === rows.length ? `Model B is more often right in all ${rows.length} categories`
    : bPrec.length === 0 ? "Model A is more often right in every category"
    : `Model B is more often right in ${bPrec.length} of ${rows.length} categories`;
  const second = aRec.length === 0 ? "Model A never identifies more relief cases"
    : aRec.length <= 2 ? `Model A identifies more relief cases only in ${aRec.map(name).join(" and ")}`
    : `Model A identifies more relief cases in ${aRec.length} categories`;
  return `${first}; ${second}`;
}

// ── Threshold curves (technical details) ─────────────────────────────
function curve(rows, scoreKey, model) {
  const total = rows.reduce((t, r) => t + r.eval_count, 0);
  const totalRelief = rows.reduce((t, r) => t + r.relief_count, 0);
  const out = [];
  for (let c = 0; c <= 100; c += 5) {
    let flagged = 0, hits = 0;
    for (const r of rows) if (r[scoreKey] != null && r[scoreKey] >= c) { flagged += r.eval_count; hits += r.relief_count; }
    out.push({
      cutoff: c, model, flagged, hits, total, totalRelief,
      precision: flagged >= total * 0.005 ? hits / flagged : null,   // too few complaints to trust: left out
      recall: totalRelief ? hits / totalRelief : null,
      share: total ? flagged / total : null,
      base: total ? totalRelief / total : null,
    });
  }
  return out;
}

function curveSpec(measure, title, cut, width) {
  const height = 210;
  return {
    ...frame(width, height, 56, 52),
    padding: { left: 56, top: 52, right: 16, bottom: 52 },
    layer: [
      ...(measure === "precision" ? [{
        transform: [{ filter: "datum.model == 'Model B'" }, { aggregate: [{ op: "max", field: "base", as: "_b" }] }],
        mark: { type: "rule", color: C.ref, strokeDash: [5, 4], strokeWidth: 1.2 }, encoding: { y: { field: "_b", type: "quantitative" } } }] : []),
      { data: { values: [{ c: cut }] }, mark: { type: "rule", color: C.text, strokeWidth: 1.5, opacity: 0.5 },
        encoding: { x: { field: "c", type: "quantitative" } } },
      { mark: { type: "line", strokeWidth: 2.5, interpolate: "step-after" },
        encoding: {
          x: { field: "cutoff", type: "quantitative", title: "Threshold (complaints scoring at or above it are recommended to file)", scale: { domain: [0, 100] } },
          y: { field: measure, type: "quantitative", title, scale: { domain: [0, 1] }, axis: { format: ".0%" } },
          color: { field: "model", type: "nominal", scale: modelScale, legend: null } } },
      { params: [{ name: "hover", select: { type: "point", on: "pointerover", clear: "pointerout", nearest: true, fields: ["cutoff"] } }],
        mark: { type: "point", filled: true, cursor: "pointer" },
        encoding: { x: { field: "cutoff", type: "quantitative" }, y: { field: measure, type: "quantitative" },
                    color: { field: "model", type: "nominal", scale: modelScale, legend: null },
                    size: { condition: { param: "hover", empty: false, value: 100 }, value: 30 } } },
      { transform: [{ filter: { param: "hover", empty: false } }, { filter: "datum.model == 'Model B'" }],
        mark: { type: "text", align: "left", baseline: "top", fontSize: 12, fontWeight: 600, color: C.text, lineBreak: "|", lineHeight: 15, limit: width },
        encoding: { x: { value: 0 }, y: { value: -44 }, text: { field: "readout" } } },
      { transform: [{ aggregate: [{ op: "count", as: "n" }] }],
        mark: { type: "text", align: "left", baseline: "top", fontSize: 12, color: C.sub },
        encoding: { x: { value: 0 }, y: { value: -44 }, text: { value: "Hover to compare both models at each threshold" },
                    opacity: { condition: { param: "hover", empty: true, value: 1 }, value: 0 } } },
    ],
  };
}

export default function Dashboard({ givens }) {
  const card = useRows("evaluation", givens);
  const seg = useRows("by_product", givens);
  const bDist = useRows("model_b_scores", givens);
  const aDist = useRows("rule_a_scores", givens);
  const picked = usePicked("PRODUCT_GROUPS");
  const { low: cut, high } = useCutoff();

  const k = card.rows[0] || {};
  const n = k.eval_count || 0;
  const loadingFirst = !card.ready || (card.loading && n === 0);
  const none = !loadingFirst && n === 0;
  const aEmpty = !loadingFirst && !none && !k.model_a_flagged;
  const bEmpty = !loadingFirst && !none && !k.model_b_flagged;

  const order = seg.rows.map((r) => r.product_group);
  const catRows = categoryRows(seg.rows);

  // Threshold curves and where the threshold actually changes anything
  const bCurve = curve(bDist.rows, "model_b_score", "Model B");
  const aCurve = curve(aDist.rows, "rule_a_score", "Model A");
  const aAt = Object.fromEntries(aCurve.map((r) => [r.cutoff, r]));
  const curveRows = [...aCurve, ...bCurve.map((r) => {
    const a = aAt[r.cutoff] || {};
    return {
      ...r,
      readout: `Threshold ${r.cutoff} · Model B: right ${r.precision == null ? "–" : fmtPct(r.precision)}, identified ${fmtPct(r.recall)}|` +
        (a.flagged ? `Model A: right ${a.precision == null ? "–" : fmtPct(a.precision)}, identified ${fmtPct(a.recall)}` : "Model A: recommends filing for no complaints"),
    };
  })];
  const bTotal = bDist.rows.reduce((t, r) => t + r.eval_count, 0) || 1;
  const bigScores = bDist.rows.filter((r) => r.eval_count / bTotal >= 0.03).map((r) => r.model_b_score);

  const setting = `${picked.length ? picked.join(", ") : "All product categories"} · threshold ${cut}${high < 100 ? `–${high}` : ""}`;

  return (
    <PageShell current="evaluation" title="Model Check" menus={[]}>
      <style>{CSS}</style>

      {/* ── 1. The main comparison ── */}
      <section className="mc-section">
        <h2 className="mc-h">Which model makes better predictions?</h2>
        <p className="mc-lede">We compare two approaches to identifying consumer complaints that may receive relief.</p>
        <p className="mc-setting">Showing: {setting}. <a href="#explore">Change</a></p>
        <ErrorNote error={card.error} />
        {none ? <div className="mc-says">No finished complaints match these settings. Clear the filters below.</div> : <>
          <div className="mc-models">
            <ModelCard k={k} empty={aEmpty} loading={card.loading} />
            <ModelCard b k={k} empty={bEmpty} loading={card.loading} />
          </div>
          <div className="mc-bench">
            <span>Benchmark: guessing would be right <b>{fmtPct(k.eval_relief_rate)}</b> of the time (the average relief rate)</span>
            <span>n = <b>{fmtInt(n)}</b> finished complaints, January 2025 – October 2026</span>
          </div>
          <div className="mc-says" aria-live="polite">{loadingFirst ? "Loading…" : interpretation(k, aEmpty, bEmpty)}</div>
        </>}
      </section>

      {/* ── 2. Where does each model perform better? ── */}
      <section className="mc-section">
        <h2 className="mc-h">Where does each model perform better?</h2>
        <div className={"mc-card" + (seg.loading ? " cf-loading" : "")}>
          <h3>{categoryTitle(seg.rows)}</h3>
          <div className="mc-legend">
            <span><span className="mc-dot" style={{ background: A_COLOR }} />Model A</span>
            <span><span className="mc-dot" style={{ background: B_COLOR }} />Model B</span>
            <span><span className="mc-tick" />Average relief rate (what guessing would get)</span>
            <span>Product categories, largest first · threshold {cut}</span>
          </div>
          <ErrorNote error={seg.error} />
          {order.length > 0 && <Chart spec={categorySpec(order, picked)} rows={catRows} />}
        </div>
      </section>

      {/* ── 3. Explore the results ── */}
      <section className="mc-section" id="explore">
        <h2 className="mc-h" style={{ fontSize: 20 }}>Explore the results</h2>
        <div className="mc-explore">
          <div className="row">
            <div className="ctl"><Controls><Given name="PRODUCT_GROUPS" /><Given name="CUTOFF" /></Controls></div>
            <ClearFilters />
          </div>
          <p className="mc-help">
            A higher threshold makes both models more selective. Model B's results only change at a few values (most of its scores
            are {bigScores.length ? bigScores.join(", ") : "…"}); Model A never scores above {RULE_A_MAX}. Keep the right handle at 100.
          </p>
        </div>

        <details className="mc-card mc-details">
          <summary>Technical details: all metrics, threshold curves and method</summary>
          <table className="mc-table">
            <thead><tr><th>Metric</th><th>Model A</th><th>Model B</th><th>Benchmark</th></tr></thead>
            <tbody>
              <tr><td>Right when it recommends filing (precision)</td><td>{aEmpty ? "–" : fmtPct(k.model_a_precision)}</td><td>{bEmpty ? "–" : fmtPct(k.model_b_precision)}</td><td>{fmtPct(k.eval_relief_rate)} average relief rate</td></tr>
              <tr><td>Relief cases it identified (recall)</td><td>{fmtPct(aEmpty ? 0 : k.model_a_recall)}</td><td>{fmtPct(bEmpty ? 0 : k.model_b_recall)}</td><td>100% if it recommended everyone</td></tr>
              <tr><td>F1 score (precision and recall combined)</td><td>{aEmpty ? "–" : f1(k.model_a_f1)}</td><td>{bEmpty ? "–" : f1(k.model_b_f1)}</td><td></td></tr>
              <tr><td>Better than guessing (lift)</td><td>{aEmpty ? "–" : times(k.model_a_lift)}</td><td>{bEmpty ? "–" : times(k.model_b_lift)}</td><td>1.00× = guessing</td></tr>
              <tr><td>Recommended filing, no relief (false hope)</td><td>{aEmpty ? "–" : fmtPct(k.model_a_false_hope_rate)}</td><td>{bEmpty ? "–" : fmtPct(k.model_b_false_hope_rate)}</td><td></td></tr>
              <tr><td>Share recommended to file</td><td>{fmtPct(k.model_a_flag_rate)}</td><td>{fmtPct(k.model_b_flag_rate)}</td><td></td></tr>
              <tr><td>Complaints recommended to file</td><td>{fmtInt(k.model_a_flagged)}</td><td>{fmtInt(k.model_b_flagged)}</td><td>n = {fmtInt(n)} evaluated</td></tr>
            </tbody>
          </table>
          <div className="mc-curves">
            <Chart spec={curveSpec("precision", "Right when it recommends filing", cut, 470)} rows={curveRows} />
            <Chart spec={curveSpec("recall", "Relief cases identified", cut, 470)} rows={curveRows} />
          </div>
          <p className="mc-method">
            <b>Method.</b> Both models learned only from finished complaints received in 2023–2024 and are evaluated on finished complaints received
            January 2025 to October 2026 (“In progress” complaints have no outcome yet). Model A's score is the 2023–2024 relief rate of the complaint's
            product. Model B's starts from the 2023–2024 relief rate of the product and issue, then adjusts for the company and the filing channel; small
            companies are pulled toward the average. A complaint is recommended to file when its score is at or above the threshold. The scores are a
            ranking, not a probability: relief was more common in 2023–2024 (48.6%) than in 2025–2026. Precision describes how often the
            recommendations were right across many complaints; it is not any one person's chance of relief. Relief means the company closed the
            complaint with monetary or non-monetary relief; it is not a judgment on whether the complaint was legally valid. The dashed line in the
            left chart is the average relief rate; thresholds that recommend fewer than 0.5% of complaints are left out of it.
          </p>
        </details>
      </section>
    </PageShell>
  );
}
