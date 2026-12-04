// Dashboard 1: Model Evaluation (for a manager). Queries: evaluation.malloy. Shared: shared/ui.jsx,
// shared/keyview.jsx. Decision-maker: a manager at a consumer-advice organization choosing which
// model, and which cutoff, should power a public "Should I file?" tool.
// Layout (Chapter 24): the decision and a takeaway that updates with the menus; a KPI strip
// (Model A vs. Model B: precision, recall, lift, share told yes, each with benchmark, delta and n);
// visual 1, precision and recall at every cutoff; visual 2 (KEY VIEW), precision by product
// category, drawn with the React layer (shared/reactkeyview.jsx, chosen in Step 5b); and a
// recommendation backed by the numbers.
// Colors: Model A = neutral gray, Model B = the one accent color, benchmarks = dark.
import React from "react";
import { useGiven } from "@malloyyo/dashboard";
import { PageShell, Card, ErrorNote, Chart, useRows, frame, C, fmtPct, fmtInt, fmtShort } from "./shared/ui.jsx";
import { A_COLOR, B_COLOR, modelScale } from "./shared/keyview.jsx";
import { ReactKeyView } from "./shared/reactkeyview.jsx";   // the key view uses the React layer (Step 5b)

const RULE_A_MAX = 55;           // Model A's highest score (the best product relief rate in 2023-2024)
const pts = (x) => (x == null || isNaN(x) ? "–" : (x >= 0 ? "+" : "−") + Math.abs(x * 100).toFixed(1) + " pts");
const f1 = (x) => (x == null || isNaN(x) ? "–" : Number(x).toFixed(2));
const times = (x) => (x == null || isNaN(x) ? "–" : Number(x).toFixed(2) + "×");

// The cutoff menu holds a filter expression such as "[50 to 100]". The lower end is the cutoff.
function useCutoff() {
  const { value } = useGiven("CUTOFF");
  const nums = String(value ?? "[50 to 100]").match(/\d+(\.\d+)?/g) || ["50"];
  return { low: Number(nums[0]), high: nums.length > 1 ? Number(nums[1]) : 100 };
}

// ── KPI card: Model B big, Model A beside it, the gap, the benchmark and n ──
function ModelKpi({ label, question, b, a, fmt, gap, aEmpty, bEmpty, benchmark, n, extra, loading }) {
  return (
    <section className={"cf-card cf-kpi" + (loading ? " cf-loading" : "")}>
      <div className="label">{label}</div>
      <div className="cf-q">{question}</div>
      <div className="value" style={{ color: C.text }}>
        <span className="cf-dot" style={{ background: B_COLOR }} />
        {bEmpty ? <span className="cf-empty">Model B never says yes here</span> : <>{fmt(b)}<small>Model B</small></>}
      </div>
      <div className="cf-vs">
        <span className="cf-dot small" style={{ background: A_COLOR }} />
        {aEmpty ? <span>Model A never says yes at this cutoff</span> : <span>Model A: <b>{fmt(a)}</b></span>}
        {!aEmpty && !bEmpty && gap && <span className="cf-gap">{gap}</span>}
      </div>
      <div className="delta">{benchmark}</div>
      <div className="delta cf-n">{n}</div>
      {extra && <div className="delta cf-extra">{extra}</div>}
    </section>
  );
}

const PAGE_CSS = `
.cf-decision { font-size: 13px; text-transform: uppercase; letter-spacing: .05em; color: ${C.sub}; margin: 0; }
.cf-decision + p { margin: 2px 0 0; font-size: 18px; font-weight: 650; }
.cf-q { font-size: 13px; color: ${C.sub}; margin-top: 2px; line-height: 1.35; min-height: 35px; }
.cf-dot { display: inline-block; width: 12px; height: 12px; border-radius: 50%; margin-right: 8px; vertical-align: middle; }
.cf-dot.small { width: 9px; height: 9px; margin-right: 6px; }
.cf-vs { font-size: 14px; color: ${C.text}; margin: 2px 0 6px; display: flex; align-items: baseline; gap: 0 4px; }
.cf-vs .cf-dot { flex: none; }
.cf-gap { margin-left: 8px; font-size: 12px; font-weight: 600; color: ${C.text}; background: #F1F3F6; border-radius: 4px; padding: 1px 6px; }
.cf-empty { font-size: 16px; font-weight: 650; line-height: 1.3; }
.cf-n { margin-top: 4px; }
.cf-extra { margin-top: 8px; font-style: italic; }
.cf-reco ul { margin: 6px 0 0; padding-left: 20px; }
.cf-reco li { margin: 4px 0; }
.cf-takeaway { background: #fff; border: 1px solid ${C.border}; border-left: 4px solid ${B_COLOR}; border-radius: 10px;
  padding: 14px 18px; font-size: 17px; line-height: 1.45; color: ${C.text}; }
.cf-takeaway .small { display: block; font-size: 13px; color: ${C.sub}; margin-top: 4px; }
.cf-reco { background: #F1F7F4; border: 1px solid #CFE6DA; border-radius: 10px; padding: 14px 18px; font-size: 16px; line-height: 1.5; }
.cf-legend { display: flex; gap: 18px; font-size: 13px; color: ${C.sub}; align-items: center; flex-wrap: wrap; }
.cf-legend .line { display: inline-block; width: 22px; border-top: 2px dashed ${C.ref}; vertical-align: middle; margin-right: 6px; }
.cf-legend .tick { display: inline-block; width: 3px; height: 13px; background: ${C.ref}; vertical-align: middle; margin-right: 6px; }
`;

// ── Visual 1: precision and recall at every cutoff, from the score counts ──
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
  const height = 220;
  return {
    ...frame(width, height, 56, 52),
    padding: { left: 56, top: 64, right: 16, bottom: 52 },
    layer: [
      ...(measure === "precision" ? [{
        transform: [{ filter: "datum.model == 'Model B'" }, { aggregate: [{ op: "max", field: "base", as: "_b" }] }],
        mark: { type: "rule", color: C.ref, strokeDash: [5, 4], strokeWidth: 1.2 }, encoding: { y: { field: "_b", type: "quantitative" } } }] : []),
      { data: { values: [{ c: cut }] }, mark: { type: "rule", color: C.text, strokeWidth: 1.5, opacity: 0.55 },
        encoding: { x: { field: "c", type: "quantitative" } } },
      { data: { values: [{ c: cut, t: "Your cutoff: " + cut }] },
        mark: { type: "text", align: cut > 70 ? "right" : "left", dx: cut > 70 ? -5 : 5, baseline: "bottom", fontSize: 11, fontWeight: 600, color: C.text },
        encoding: { x: { field: "c", type: "quantitative" }, y: { value: height - 4 }, text: { field: "t" } } },
      { mark: { type: "line", strokeWidth: 2.5, interpolate: "step-after" },
        encoding: {
          x: { field: "cutoff", type: "quantitative", title: "Cutoff (complaints scoring at or above it are told yes)", scale: { domain: [0, 100] } },
          y: { field: measure, type: "quantitative", title, scale: { domain: [0, 1] }, axis: { format: ".0%" } },
          color: { field: "model", type: "nominal", scale: modelScale, legend: null } } },
      { params: [{ name: "hover", select: { type: "point", on: "pointerover", clear: "pointerout", nearest: true, fields: ["cutoff"] } }],
        mark: { type: "point", filled: true, cursor: "pointer" },
        encoding: { x: { field: "cutoff", type: "quantitative" }, y: { field: measure, type: "quantitative" },
                    color: { field: "model", type: "nominal", scale: modelScale, legend: null },
                    size: { condition: { param: "hover", empty: false, value: 100 }, value: 32 } } },
      { transform: [{ filter: { param: "hover", empty: false } }, { filter: "datum.model == 'Model B'" }],
        mark: { type: "text", align: "left", baseline: "top", fontSize: 12, fontWeight: 600, color: C.text, lineBreak: "|", lineHeight: 15, limit: width },
        encoding: { x: { value: 0 }, y: { value: -58 }, text: { field: "readout" } } },
      { transform: [{ aggregate: [{ op: "count", as: "n" }] }],
        mark: { type: "text", align: "left", baseline: "bottom", fontSize: 12, color: C.sub },
        encoding: { x: { value: 0 }, y: { value: -10 }, text: { value: "Hover to compare both models at each cutoff" },
                    opacity: { condition: { param: "hover", empty: true, value: 1 }, value: 0 } } },
    ],
  };
}

// ── The recommendation: three bullets, every number from Malloy ──────
// k = the evaluation query at the chosen cutoff; checkRows = cutoff_check (Model B at fixed cutoffs
// of 50 and 30 per product category: b50_/b30_ precision, recall and lift).
function recommendation(k, aEmpty, bEmpty, cut, checkRows) {
  if (bEmpty) return null;
  const items = [];
  const bBetter = aEmpty || k.model_b_precision > k.model_a_precision;
  items.push(bBetter
    ? <><b>Use Model B.</b> At a cutoff of {cut} it is right {fmtPct(k.model_b_precision)} of the time when it says yes{aEmpty
        ? <> (Model A never says yes)</> : <> vs. {fmtPct(k.model_a_precision)} for Model A</>}, and {times(k.model_b_lift)} better than guessing{aEmpty ? "" : <> vs. {times(k.model_a_lift)}</>}.</>
    : <><b>Model B does not beat Model A here:</b> {fmtPct(k.model_b_precision)} vs. {fmtPct(k.model_a_precision)} right at a cutoff of {cut}.</>);
  const cr = checkRows.find((r) => r.product_group === "Credit Reporting");
  if (cr) items.push(<><b>Keep cutoff 50 for Credit Reporting.</b> There Model B is {times(cr.b50_lift)} better than guessing at 50, but only {times(cr.b30_lift)} at 30
    ({fmtPct(cr.b30_precision)} right vs. a {fmtPct(cr.eval_relief_rate)} average), so a lower cutoff would add mostly false hope.</>);
  const gains = checkRows.filter((r) => r.product_group !== "Credit Reporting" && r.eval_count >= 1000 && r.b30_recall - r.b50_recall >= 0.10 && r.b30_lift >= 1.5);
  if (gains.length) {
    const lifts = gains.map((r) => r.b30_lift);
    items.push(<><b>Use cutoff 30 for other products.</b> In {gains.map((r) => r.product_group).join(" and ")} it then identifies{" "}
      {gains.map((r) => `${fmtPct(r.b30_recall)} instead of ${fmtPct(r.b50_recall)}`).join(" and ")} of relief cases, while staying{" "}
      {times(Math.min(...lifts))}{lifts.length > 1 ? `–${times(Math.max(...lifts))}` : ""} better than guessing. Should I File? uses this rule.</>);
  }
  return <ul>{items.map((x, i) => <li key={i}>{x}</li>)}</ul>;
}

export default function Dashboard({ givens }) {
  const card = useRows("evaluation", givens);
  const key = useRows("key_view", givens);
  const check = useRows("cutoff_check", givens);
  const bDist = useRows("model_b_scores", givens);
  const aDist = useRows("rule_a_scores", givens);
  const { low: cut, high } = useCutoff();

  const k = card.rows[0] || {};
  const n = k.eval_count || 0;
  const none = card.ready && !card.loading && n === 0;
  const aEmpty = card.ready && !none && !k.model_a_flagged;
  const bEmpty = card.ready && !none && !k.model_b_flagged;

  // Visual 1
  const bCurve = curve(bDist.rows, "model_b_score", "Model B");
  const aCurve = curve(aDist.rows, "rule_a_score", "Model A");
  const aAt = Object.fromEntries(aCurve.map((r) => [r.cutoff, r]));
  const curveRows = [...aCurve, ...bCurve.map((r) => {
    const a = aAt[r.cutoff] || {};
    return { ...r,
      readout: `Cutoff ${r.cutoff} · Model B: right ${r.precision == null ? "–" : fmtPct(r.precision)} (${r.precision == null ? "–" : pts(r.precision - r.base)} vs. average)|` +
        `tells ${fmtPct(r.share)} yes (${fmtShort(r.flagged)}) · identifies ${fmtPct(r.recall)} of the ${fmtShort(r.totalRelief)} relief cases|` +
        (a.flagged ? `Model A: right ${a.precision == null ? "–" : fmtPct(a.precision)} · identifies ${fmtPct(a.recall)}` : "Model A: never says yes at this cutoff") };
  })];
  const at = (c) => bCurve.find((r) => r.cutoff === c) || {};
  const p50 = at(50).precision, p70 = at(70).precision, r50 = at(50).recall, r70 = at(70).recall;
  const flat = p50 != null && p70 != null && Math.abs(p70 - p50) < 0.03 && r50 - r70 > 0.1;
  const curveTitle = flat ? "A Stricter Cutoff Turns Away Relief Cases Without Making Model B More Reliable" : "How the Cutoff Trades Reliability for Reach";
  const curveSub = flat
    ? `From 50 to 70, Model B's precision barely moves (${fmtPct(p50)} → ${fmtPct(p70)}) but its recall falls from ${fmtPct(r50)} to ${fmtPct(r70)}.`
    : "Left: how often a yes was right (precision). Right: how many relief cases got a yes (recall).";
  const bTotal = bDist.rows.reduce((t, r) => t + r.eval_count, 0) || 1;
  const bigScores = bDist.rows.filter((r) => r.eval_count / bTotal >= 0.03).map((r) => r.model_b_score);

  // Visual 2 (KEY VIEW)
  const order = key.rows.map((r) => r.product_group);
  const nonCR = key.rows.filter((r) => r.product_group !== "Credit Reporting");
  const keyTitle = nonCR.length && nonCR.every((r) => !r.model_a_flagged && r.model_b_flagged)
    ? "Outside Credit Reporting, Only Model B Ever Says Yes, and It Is Right Well Above the Average"
    : key.rows.length && key.rows.every((r) => r.model_b_flagged && (!r.model_a_flagged || r.model_b_precision > r.model_a_precision))
      ? "Model B Is Right More Often Than Model A in Every Product Category"
      : "Precision by Product Category";

  // Takeaway
  let takeaway;
  if (!card.ready || (card.loading && n === 0)) takeaway = "Loading…";
  else if (none) takeaway = "No finished complaints match these menu choices. Try Clear filters.";
  else if (bEmpty) takeaway = `At a cutoff of ${cut}, Model B never says yes, so there is nothing to compare. Lower the cutoff.`;
  else {
    const aPart = aEmpty ? "Model A never says yes at this cutoff" : `Model A is right ${fmtPct(k.model_a_precision)} of the time (${pts(k.model_b_precision - k.model_a_precision)} for Model B)`;
    takeaway = <>At a cutoff of {cut}, <b>Model B is right {fmtPct(k.model_b_precision)} of the time it says yes</b>, against a {fmtPct(k.eval_relief_rate)} average relief rate; {aPart}. Model B identifies {fmtPct(k.model_b_recall)} of the complaints that received relief.
      <span className="small">n = {fmtInt(n)} finished complaints received January 2025 to October 2026 (both models learned only from 2023–2024).</span></>;
  }
  const reco = card.ready && !none ? recommendation(k, aEmpty, bEmpty, cut, check.rows) : null;

  return (
    <PageShell current="evaluation" title="Model Evaluation"
      menus={["PRODUCT_GROUPS", "ABOUT_YOU", "CUTOFF"]} sortedMenus={{ PRODUCT_GROUPS: "All product categories", ABOUT_YOU: "Optional" }}
      intro={<><b>Model A</b> is a simple rule that uses only the product; <b>Model B</b> also uses the issue, the company and how the complaint was filed.</>}>
      <style>{PAGE_CSS}</style>

      <div>
        <p className="cf-decision">The decision</p>
        <p>Which model, and at what cutoff, should our organization use to identify complaints that are likely to receive relief?</p>
      </div>
      <div className="cf-takeaway" aria-live="polite">{takeaway}</div>

      <div className="cf-legend">
        <span><span className="cf-dot small" style={{ background: B_COLOR }} />Model B</span>
        <span><span className="cf-dot small" style={{ background: A_COLOR }} />Model A (simple rule)</span>
        <span><span className="line" /><span className="tick" />Average relief rate: how often guessing yes would be right</span>
      </div>

      {/* a. Which is more precise, which catches more, which is better overall */}
      <ErrorNote error={card.error} />
      {!none && <div className="cf-kpis">
        <ModelKpi label="Right when it says yes (precision)" question="When it says yes, how often did relief come?" loading={card.loading}
          b={k.model_b_precision} a={k.model_a_precision} fmt={fmtPct} aEmpty={aEmpty} bEmpty={bEmpty}
          gap={`${pts(k.model_b_precision - k.model_a_precision)} for B`}
          benchmark={`Benchmark: ${fmtPct(k.eval_relief_rate)} average relief rate`}
          n={`n = ${fmtInt(k.model_b_flagged)} told yes by B (${fmtPct(k.model_b_flag_rate)}) · ${fmtInt(k.model_a_flagged)} by A (${fmtPct(k.model_a_flag_rate)})`} />
        <ModelKpi label="Relief cases identified (recall)" question="Of the complaints that got relief, how many got a yes?" loading={card.loading}
          b={k.model_b_recall} a={k.model_a_recall} fmt={fmtPct} aEmpty={aEmpty} bEmpty={bEmpty}
          gap={`${pts(k.model_b_recall - k.model_a_recall)} for B`}
          benchmark="Benchmark: saying yes to everyone = 100%"
          n={`n = ${fmtInt(k.relief_count)} complaints that got relief`} />
        <ModelKpi label="Precision and recall combined (F1)" question="One score for both: 0 = useless, 1 = perfect" loading={card.loading}
          b={k.model_b_f1} a={k.model_a_f1} fmt={f1} aEmpty={aEmpty} bEmpty={bEmpty}
          gap={k.model_a_f1 != null ? `${k.model_b_f1 >= k.model_a_f1 ? "+" : "−"}${Math.abs(k.model_b_f1 - k.model_a_f1).toFixed(2)} for B` : null}
          benchmark={`Benchmark: saying yes to everyone = ${f1(k.f1_everyone)}`}
          n={`n = ${fmtInt(n)} complaints evaluated`}
          extra="Equal weight to precision and recall; we weight precision higher because false hope costs consumers." />
        <ModelKpi label="Better than guessing (lift)" question="How many times more often is its yes right than a guess?" loading={card.loading}
          b={k.model_b_lift} a={k.model_a_lift} fmt={times} aEmpty={aEmpty} bEmpty={bEmpty}
          gap={k.model_a_lift ? `B is ${times(k.model_b_lift / k.model_a_lift)} A` : null}
          benchmark="Benchmark: 1.00× = no better than guessing"
          n={`n = ${fmtInt(n)} complaints evaluated`} />
      </div>}

      <div className="cf-grid">
        {/* b. How the threshold changes results */}
        <Card wide title={curveTitle} sub={curveSub} loading={bDist.loading || aDist.loading}
          note={`The cutoff only changes results where many complaints share a score: most Model B scores are ${bigScores.join(", ") || "…"}. Model A never scores above ${RULE_A_MAX}, so above ${RULE_A_MAX} it never says yes. The dashed line is the average relief rate; cutoffs that say yes to fewer than 0.5% of complaints are left out of the precision line.${high < 100 ? ` The cutoff's upper end is set to ${high}: keep it at 100.` : ""}`}>
          <ErrorNote error={bDist.error || aDist.error} />
          <div className="cf-grid" style={{ gap: 8 }}>
            <Chart spec={curveSpec("precision", "Right when it says yes (precision)", cut, 488)} rows={curveRows} />
            <Chart spec={curveSpec("recall", "Relief cases identified (recall)", cut, 488)} rows={curveRows} />
          </div>
        </Card>

        {/* c. Where each model wins or struggles */}
        <Card wide title={keyTitle} loading={key.loading}
          sub={`Precision at a cutoff of ${cut}, by product category, sorted by Model B. The dark tick is each category's average relief rate: a bar past the tick beats guessing. The Product category menu highlights categories here instead of hiding the others.`}
          note="Credit Reporting is about 90% of the evaluated complaints, so it drives the totals above. Hover a bar for the gap vs. the average, the share told yes and n.">
          <ErrorNote error={key.error} />
          {order.length > 0 && <ReactKeyView rows={key.rows} />}
        </Card>
      </div>

      {/* d. Recommendation */}
      {reco && <div className="cf-reco" aria-live="polite"><b>Recommendation</b>{reco}</div>}

      <p className="cf-note">
        Method: both models learned only from finished complaints received in 2023–2024 and are evaluated on finished complaints received January 2025
        to October 2026 (“In progress” complaints have no outcome yet). Relief was more common in 2023–2024 (48.6%), so the scores run high: read them as
        a ranking. Precision is measured across many complaints; it is not one person's chance of relief, and relief is not a judgment on whether a
        complaint was legally valid. The About you menu uses the CFPB's optional, self-reported tags.
      </p>
    </PageShell>
  );
}
