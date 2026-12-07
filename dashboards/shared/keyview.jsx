// The KEY VIEW: precision by product category, Model A (gray) vs. Model B (accent), as grouped
// horizontal bars sorted by Model B's precision, starting at zero, with each category's average
// relief rate as a dark tick. Rows come from the precision_by_category view (eval_common.malloy);
// every number in the tooltip (gap vs. average, gap B vs. A, n, share told to file) is computed
// in Malloy. Used by the Model Evaluation page and by eval_vega (the Vega-Lite layer).
import React from "react";
import { C, frame, readoutLayers, fmtPct, fmtInt, PageShell, useGoTo, choices } from "./ui.jsx";

// ── The menus of the Model Evaluation page, shared with the three key-view pages ──
// Fixed choices (no query, so they show at once). The values are the data values the model filters on.
export const CATEGORY_CHOICES = choices(["Banking & Cards", "Credit Reporting", "Debt Collection", "Loans & Mortgages", "Other Financial Services"], "All product categories");
export const GROUP_CHOICES = choices(["62 or older", "Neither", "Servicemember, veteran or military family"], "All consumers");
// One cutoff of three. Each value is the CUTOFF filter expression (score in [N to 100]).
export const CUTOFF_CHOICES = [
  { value: "[30 to 100]", text: "30" },
  { value: "[50 to 100]", text: "50 (recommended)" },
  { value: "[70 to 100]", text: "70" },
];
export const EVAL_MENUS = {
  menus: ["PRODUCT_GROUPS", "ABOUT_YOU", "CUTOFF"],
  labels: { PRODUCT_GROUPS: "Product category", ABOUT_YOU: "Consumer group", CUTOFF: "Cutoff" },
  fixedMenus: { PRODUCT_GROUPS: CATEGORY_CHOICES, ABOUT_YOU: GROUP_CHOICES, CUTOFF: CUTOFF_CHOICES },
  hints: { CUTOFF: "How picky the advice is (higher = pickier)" },
};

export const A_COLOR = "#8F9BAD";     // Model A (neutral gray)
export const B_COLOR = C.accent;      // Model B (the one accent color)
export const MODELS = ["Model A", "Model B"];
export const modelScale = { domain: MODELS, range: [A_COLOR, B_COLOR] };

const pts = (x) => (x == null || isNaN(x) ? "–" : (x >= 0 ? "+" : "−") + Math.abs(x * 100).toFixed(1) + " pts");

// One row per category and model, with the readout text (tooltip design 2).
export function keyViewRows(rows) {
  const anyUnpicked = rows.some((r) => !r.picked);
  const out = [];
  for (const r of rows) {
    for (const [model, k] of [["Model A", "a"], ["Model B", "b"]]) {
      const flagged = r[`model_${k}_flagged`];
      const p = r[`model_${k}_precision`];
      const vsAvg = r[`${k}_vs_average`];
      const told = r[`${k}_share_told`];
      const vsA = k === "b" && r.model_a_flagged ? ` (${pts(r.b_vs_a)} vs. Model A)` : "";
      out.push({
        product_group: r.product_group, model, flagged, precision: flagged ? p : null, base: r.eval_relief_rate,
        faded: anyUnpicked && !r.picked,
        // tooltip design 1 (Vega's own tooltip) fields
        tt_category: r.product_group, tt_model: model, tt_precision: flagged ? fmtPct(p) : "never says yes",
        tt_vs_average: flagged ? pts(vsAvg) : "–", tt_n: fmtInt(r.eval_count),
        // tooltip design 2: a readout line above the chart
        readout: flagged
          ? `${r.product_group} · ${model}: right ${fmtPct(p)} of the time${vsA}, ${pts(vsAvg)} vs. the ${fmtPct(r.eval_relief_rate)} average|` +
            `told ${fmtInt(flagged)} of ${fmtInt(r.eval_count)} to file (${fmtPct(told)}) · ${fmtPct(r.share_of_complaints)} of all complaints`
          : `${r.product_group} · ${model}: never says yes at this cutoff|n = ${fmtInt(r.eval_count)} complaints, ${fmtPct(r.eval_relief_rate)} got relief`,
      });
    }
  }
  return out;
}

// tooltip: "readout" (design 2, kept) or "vega" (design 1: Vega-Lite's own tooltip encoding).
export function keyViewSpec(order, { width = 560, tooltip = "readout" } = {}) {
  const height = Math.max(1, order.length) * 50;
  const y = { field: "product_group", type: "nominal", sort: order, title: null, axis: { labelLimit: 180, labelFontSize: 13, labelColor: C.text } };
  const x = { type: "quantitative", scale: { domain: [0, 1] }, axis: { format: ".0%", tickCount: 5 } };
  const bars = {
    params: [{ name: "hover", select: { type: "point", on: "pointerover", clear: "pointerout", fields: ["product_group", "model"] } }],
    transform: [{ filter: "datum.precision != null" }],
    mark: { type: "bar", height: 16, cornerRadiusEnd: 3, cursor: "pointer", ...(tooltip === "vega" ? { tooltip: true } : {}) },
    encoding: {
      y, yOffset: { field: "model", sort: MODELS },
      x: { ...x, field: "precision", title: "Right when it says yes (precision)" },
      color: { field: "model", type: "nominal", scale: modelScale, legend: null },
      opacity: { condition: { test: "datum.faded", value: 0.3 }, value: 1 },
      ...(tooltip === "vega" ? { tooltip: [
        { field: "tt_category", title: "Category" }, { field: "tt_model", title: "Model" },
        { field: "tt_precision", title: "Right when it says yes" }, { field: "tt_vs_average", title: "vs. average" },
        { field: "tt_n", title: "Complaints (n)" }] } : {}),
    },
  };
  const tick = {
    transform: [{ filter: "datum.model == 'Model B'" }],
    mark: { type: "tick", color: C.ref, thickness: 2.5, size: 36 },
    encoding: { y, x: { ...x, field: "base" } },
  };
  const never = {
    transform: [{ filter: "datum.flagged == 0" }],
    mark: { type: "text", align: "left", dx: 8, fontSize: 11, color: "#7D8796" },
    encoding: { y, yOffset: { field: "model", sort: MODELS }, x: { ...x, field: "base" },
                text: { field: "model", type: "nominal" } },
  };
  // "Model A never says yes": text built from the model name
  never.transform.push({ calculate: "datum.model + ' never says yes'", as: "never_label" });
  never.encoding.text = { field: "never_label" };
  return {
    ...frame(width, height, 190, 46),
    layer: [bars, tick, never, ...(tooltip === "readout" ? readoutLayers("hover", width + 170) : [])],
  };
}

// ── Frame shared by the three key-view pages (eval_vega, eval_react, eval_plotly) ──
// Same menus as the Model Evaluation page, the same legend, and links to switch layers.

const LAYERS = [["eval_vega", "Vega-Lite"], ["eval_react", "React"], ["eval_plotly", "Plotly"]];

export function LayerPage({ current, layer, title, loading, children }) {
  const goTo = useGoTo();
  return (
    <PageShell current={current} title={`Key View in ${layer}`} {...EVAL_MENUS}
      intro={<>The key view of the Model Evaluation page, drawn with {layer}. Same query and menus on all three pages:{" "}
        {LAYERS.map(([slug, name], i) => (
          <span key={slug}>{i > 0 && " · "}{slug === current ? <b>{name}</b>
            : <button className="kv-link" onClick={() => goTo(slug)}>{name}</button>}</span>
        ))}</>}>
      <style>{`.kv-link { all: unset; cursor: pointer; color: ${C.navy}; text-decoration: underline; }
        .kv-legend { display: flex; gap: 18px; font-size: 13px; color: ${C.sub}; align-items: center; flex-wrap: wrap; }
        .kv-dot { display: inline-block; width: 11px; height: 11px; border-radius: 50%; margin-right: 6px; vertical-align: middle; }
        .kv-tick { display: inline-block; width: 3px; height: 13px; background: ${C.ref}; margin-right: 6px; vertical-align: middle; }`}</style>
      <section className={"cf-card" + (loading ? " cf-loading" : "")}>
        <h3>{title}</h3>
        <div className="kv-legend" style={{ margin: "4px 0 10px" }}>
          <span><span className="kv-dot" style={{ background: A_COLOR }} />Model A (simple rule)</span>
          <span><span className="kv-dot" style={{ background: B_COLOR }} />Model B</span>
          <span><span className="kv-tick" />Average relief rate (what guessing gets)</span>
        </div>
        {children}
      </section>
    </PageShell>
  );
}

// The chart's action title, from the rows.
export function keyViewTitle(rows) {
  const nonCR = rows.filter((r) => r.product_group !== "Credit Reporting");
  if (nonCR.length && nonCR.every((r) => !r.model_a_flagged && r.model_b_flagged))
    return "Outside of credit reporting, only Model B ever says “file”";
  if (rows.length && rows.every((r) => r.model_b_flagged && (!r.model_a_flagged || r.model_b_precision > r.model_a_precision)))
    return "Model B is right more often in every product category";
  return "Right when it says yes, by product category";
}
