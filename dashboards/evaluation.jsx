// Dashboard 1: Model Evaluation (for a manager). Queries: evaluation.malloy. Shared: shared/ui.jsx,
// shared/keyview.jsx. Decision-maker: a manager at a consumer-advice organization choosing which
// model, and which cutoff, should power a public "Should I file?" tool.
// Layout (Chapter 24), in the order a manager asks: the decision and, right under it, the
// recommendation (three bullets computed from the numbers); a KPI strip (precision, recall, F1,
// lift: Model B big, Model A and the gap; benchmark, question and n on hover); precision and recall
// at every cutoff; the key view, precision and recall by product category (React layer,
// shared/reactkeyview.jsx, chosen in Step 5b).
// Colors: Model A = neutral gray, Model B = the one accent color, benchmarks = dark.
import React from "react";
import { useGiven } from "@malloyyo/dashboard";
import { PageShell, Card, ErrorNote, Chart, useRows, frame, C, fmtPct, fmtInt, fmtShort } from "./shared/ui.jsx";
import { A_COLOR, B_COLOR, modelScale } from "./shared/keyview.jsx";
import { ReactKeyView } from "./shared/reactkeyview.jsx";   // the key view uses the React layer (Step 5b)

const pts = (x) => (x == null || isNaN(x) ? "–" : (x >= 0 ? "+" : "−") + Math.abs(x * 100).toFixed(1) + " pts");
const f1 = (x) => (x == null || isNaN(x) ? "–" : Number(x).toFixed(2));
const times = (x) => (x == null || isNaN(x) ? "–" : Number(x).toFixed(2) + "×");

// The cutoff menu holds a filter expression such as "[50 to 100]". The lower end is the cutoff.
function useCutoff() {
  const { value } = useGiven("CUTOFF");
  const nums = String(value ?? "[50 to 100]").match(/\d+(\.\d+)?/g) || ["50"];
  return { low: Number(nums[0]), high: nums.length > 1 ? Number(nums[1]) : 100 };
}

// ── KPI card: label, Model B's value big, "Model A X · gap for B". The question, benchmark and n
// are in the card's hover tooltip (title).
function ModelKpi({ label, b, a, fmt, gap, aEmpty, bEmpty, hoverText, loading }) {
  return (
    <section className={"cf-card cf-kpi mk" + (loading ? " cf-loading" : "")} title={hoverText}>
      <div className="label">{label}</div>
      <div className="value" style={{ color: C.text }}>
        <span className="cf-dot" style={{ background: B_COLOR }} />
        {bEmpty ? <span className="cf-empty">B never says yes</span> : <>{fmt(b)}<small>Model B</small></>}
      </div>
      <div className="cf-vs">
        <span className="cf-dot small" style={{ background: A_COLOR }} />
        {aEmpty ? <span>Model A never says yes</span> : <span>Model A {fmt(a)}{!bEmpty && gap ? <> · <b>{gap}</b></> : null}</span>}
      </div>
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
.cf-reco { background: #fff; border: 1px solid ${C.border}; border-left: 5px solid ${B_COLOR}; border-radius: 10px; padding: 14px 20px; font-size: 16px; line-height: 1.5; }
.cf-reco .head { font-size: 13px; text-transform: uppercase; letter-spacing: .05em; color: ${C.sub}; font-weight: 600; }
.cf-reco .small { display: block; font-size: 12px; color: ${C.sub}; margin-top: 6px; }
.mk { cursor: help; }
.cf-shared-n { margin: -6px 0 0; font-size: 12px; color: ${C.sub}; }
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

// ── The recommendation: three short bullets, every number from Malloy ─
// k = the evaluation query at the chosen cutoff; checkRows = cutoff_check (Model B at fixed cutoffs
// of 50 and 30 per product category: b50_/b30_ precision, recall and lift).
function recommendation(k, aEmpty, cut, checkRows) {
  const items = [];
  const bBetter = aEmpty || k.model_b_precision > k.model_a_precision;
  items.push(bBetter
    ? <><b>Use Model B:</b> right <b>{fmtPct(k.model_b_precision)}</b> of the time it says yes{aEmpty ? " (Model A never says yes)" : ` vs. ${fmtPct(k.model_a_precision)} for Model A`}; lift <b>{times(k.model_b_lift)}</b>{aEmpty ? "" : ` vs. ${times(k.model_a_lift)}`}.</>
    : <><b>Model B does not beat Model A here:</b> right <b>{fmtPct(k.model_b_precision)}</b> vs. {fmtPct(k.model_a_precision)}.</>);
  const cr = checkRows.find((r) => r.product_group === "Credit Reporting");
  if (cr) items.push(<><b>Keep cutoff 50 for Credit Reporting:</b> at 30 its lift falls from {times(cr.b50_lift)} to <b>{times(cr.b30_lift)}</b>, barely better than guessing.</>);
  const gains = checkRows.filter((r) => r.product_group !== "Credit Reporting" && r.eval_count >= 1000 && r.b30_recall - r.b50_recall >= 0.10 && r.b30_lift >= 1.5);
  if (gains.length) {
    const lifts = gains.map((r) => r.b30_lift);
    items.push(<><b>Use cutoff 30 for other products:</b> recall {gains.map((r, i) => <span key={r.product_group}>{i > 0 && ", "}{fmtPct(r.b50_recall)} → <b>{fmtPct(r.b30_recall)}</b> ({r.product_group})</span>)}, still <b>{times(Math.min(...lifts))}{lifts.length > 1 ? `–${times(Math.max(...lifts))}` : ""}</b> better than guessing.</>);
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
    ? `From 50 to 70, Model B's precision barely moves (${fmtPct(p50)} → ${fmtPct(p70)}) while its recall falls from ${fmtPct(r50)} to ${fmtPct(r70)}.`
    : "Left: how often a yes was right. Right: how many relief cases got a yes.";

  // Visual 2 (KEY VIEW)
  const order = key.rows.map((r) => r.product_group);
  const nonCR = key.rows.filter((r) => r.product_group !== "Credit Reporting");
  const keyTitle = nonCR.length && nonCR.every((r) => !r.model_a_flagged && r.model_b_flagged)
    ? "Outside Credit Reporting, Model A Finds No Relief Cases; Model B Is Right Well Above Average"
    : key.rows.length && key.rows.every((r) => r.model_b_flagged && (!r.model_a_flagged || r.model_b_precision > r.model_a_precision))
      ? "Model B Is Right More Often Than Model A in Every Product Category"
      : "Precision and Recall by Product Category";

  const loadingFirst = !card.ready || (card.loading && n === 0);

  return (
    <PageShell current="evaluation" title="Model Evaluation"
      menus={["PRODUCT_GROUPS", "ABOUT_YOU", "CUTOFF"]} sortedMenus={{ PRODUCT_GROUPS: "All product categories", ABOUT_YOU: "Optional" }}
      intro={<><b>Model A</b> is a simple rule that uses only the product; <b>Model B</b> also uses the issue, the company and how the complaint was filed.</>}>
      <style>{PAGE_CSS}</style>

      <div>
        <p className="cf-decision">The decision</p>
        <p>Which model, and at what cutoff, should our organization use to identify complaints that are likely to receive relief?</p>
      </div>

      {/* The answer first: the recommendation, computed from the numbers below */}
      <div className="cf-reco" aria-live="polite">
        <div className="head">Recommendation</div>
        {loadingFirst ? <p style={{ margin: "6px 0 0" }}>Loading…</p>
          : none ? <p style={{ margin: "6px 0 0" }}>No finished complaints match these menu choices. Try Clear filters.</p>
          : bEmpty ? <p style={{ margin: "6px 0 0" }}>At a cutoff of {cut} Model B never says yes. Lower the cutoff.</p>
          : recommendation(k, aEmpty, cut, check.rows)}
        <span className="small">At a cutoff of {cut} · n = {fmtInt(n)} finished complaints, Jan 2025 – Oct 2026 · both models learned only from 2023–2024</span>
      </div>

      <div className="cf-legend">
        <span><span className="cf-dot small" style={{ background: B_COLOR }} />Model B</span>
        <span><span className="cf-dot small" style={{ background: A_COLOR }} />Model A (simple rule)</span>
        <span><span className="line" /><span className="tick" />Average relief rate: how often guessing yes would be right</span>
      </div>

      {/* a. Which is more precise, which catches more, which is better overall */}
      <ErrorNote error={card.error} />
      {!none && <div className="cf-kpis">
        <ModelKpi label="Precision" loading={card.loading}
          b={k.model_b_precision} a={k.model_a_precision} fmt={fmtPct} aEmpty={aEmpty} bEmpty={bEmpty}
          gap={`${pts(k.model_b_precision - k.model_a_precision)} for B`}
          hoverText={`Right when it says yes: when a model says yes, how often did relief come?\nBenchmark: ${fmtPct(k.eval_relief_rate)} (the average relief rate: guessing yes)\nn = ${fmtInt(k.model_b_flagged)} told yes by Model B (${fmtPct(k.model_b_flag_rate)}), ${fmtInt(k.model_a_flagged)} by Model A (${fmtPct(k.model_a_flag_rate)})`} />
        <ModelKpi label="Recall" loading={card.loading}
          b={k.model_b_recall} a={k.model_a_recall} fmt={fmtPct} aEmpty={aEmpty} bEmpty={bEmpty}
          gap={`${pts(k.model_b_recall - k.model_a_recall)} for B`}
          hoverText={`Relief cases found: of the complaints that got relief, how many got a yes?\nBenchmark: 100% (saying yes to everyone)\nn = ${fmtInt(k.relief_count)} complaints that got relief`} />
        <ModelKpi label="F1" loading={card.loading}
          b={k.model_b_f1} a={k.model_a_f1} fmt={f1} aEmpty={aEmpty} bEmpty={bEmpty}
          gap={k.model_a_f1 != null ? `${k.model_b_f1 >= k.model_a_f1 ? "+" : "−"}${Math.abs(k.model_b_f1 - k.model_a_f1).toFixed(2)} for B` : null}
          hoverText={`Precision and recall in one score (0 = useless, 1 = perfect), with equal weight on both; we weight precision higher because false hope costs consumers.\nBenchmark: ${f1(k.f1_everyone)} (saying yes to everyone)\nn = ${fmtInt(n)} complaints evaluated`} />
        <ModelKpi label="Lift" loading={card.loading}
          b={k.model_b_lift} a={k.model_a_lift} fmt={times} aEmpty={aEmpty} bEmpty={bEmpty}
          gap={k.model_a_lift ? `B is ${times(k.model_b_lift / k.model_a_lift)} A` : null}
          hoverText={`Better than guessing: how many times more often its yes is right than a guess.\nBenchmark: 1.00× (no better than guessing)\nn = ${fmtInt(n)} complaints evaluated`} />
      </div>}
      {!none && <p className="cf-shared-n">n = {fmtInt(n)} finished complaints, Jan 2025 – Oct 2026 · Benchmarks: hover a card</p>}

      <div className="cf-grid">
        {/* b. How the threshold changes results */}
        <Card wide title={curveTitle} sub={curveSub} loading={bDist.loading || aDist.loading}>
          <ErrorNote error={bDist.error || aDist.error} />
          <div className="cf-grid" style={{ gap: 8 }}>
            <Chart spec={curveSpec("precision", "Right when it says yes (precision)", cut, 488)} rows={curveRows} />
            <Chart spec={curveSpec("recall", "Relief cases found (recall)", cut, 488)} rows={curveRows} />
          </div>
        </Card>

        {/* c. Where each model wins or struggles */}
        <Card wide title={keyTitle} loading={key.loading}
          sub={`At a cutoff of ${cut}, sorted by Model B; the dark tick is each category's average relief rate. Hover a bar for details.`}>
          <ErrorNote error={key.error} />
          {order.length > 0 && <ReactKeyView rows={key.rows} panels={["precision", "recall"]} plot={440} />}
        </Card>
      </div>

      <p className="cf-note">
        Method: both models learned only from finished complaints received in 2023–2024 and are evaluated on finished complaints received January 2025
        to October 2026 (“In progress” complaints have no outcome yet). Relief was more common in 2023–2024 (48.6%), so the scores run high: read them as
        a ranking. Precision is measured across many complaints; it is not one person's chance of relief, and relief is not a judgment on whether a
        complaint was legally valid. The About you menu uses the CFPB's optional, self-reported tags.
      </p>
    </PageShell>
  );
}
