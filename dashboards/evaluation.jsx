// Page 6: Is it worth filing? Rule A vs. Model B. Queries: evaluation.malloy. Shared pieces: shared/ui.jsx.
// Layout (Chapter 24): a takeaway sentence, a KPI strip comparing the two models (each number with
// its benchmark, the gap to Rule A and n), then two main visuals: how the cutoff trades precision
// for recall, and where each model wins or struggles by product category.
// Colors: Model B = the one accent color, Rule A = neutral gray, reference lines = dark dashed.
import React from "react";
import { Controls, Given, useGiven } from "@malloyyo/dashboard";
import { PageShell, Card, ErrorNote, Chart, useRows, usePicked, frame, vegaConfig, C, fmtPct, fmtInt, fmtShort } from "./shared/ui.jsx";

const B_COLOR = C.accent;        // Model B
const A_COLOR = "#9AA5B4";       // Rule A (neutral gray)
const MODELS = ["Rule A", "Model B"];
const modelScale = { domain: MODELS, range: [A_COLOR, B_COLOR] };
const RULE_A_MAX = 55;           // Rule A's highest score (the best product relief rate in 2023-2024)

// ── Formats ──────────────────────────────────────────────────────────
const pts = (x) => (x == null || isNaN(x) ? "–" : (x >= 0 ? "+" : "−") + Math.abs(x * 100).toFixed(1) + " pts");
const times = (x) => (x == null || isNaN(x) ? "–" : Number(x).toFixed(2) + "×");

// The cutoff menu holds a filter expression such as "[50 to 100]". The lower end is the cutoff.
function useCutoff() {
  const { value } = useGiven("CUTOFF");
  const nums = String(value ?? "[50 to 100]").match(/\d+(\.\d+)?/g) || ["50"];
  const low = Number(nums[0]);
  const high = nums.length > 1 ? Number(nums[1]) : 100;
  return { low, high };
}

// ── KPI card: Model B big, Rule A beside it, the gap, the benchmark and n ──
function ModelKpi({ label, question, b, a, fmt, gap, aEmpty, bEmpty, benchmark, n, extra, loading }) {
  return (
    <section className={"cf-card cf-kpi" + (loading ? " cf-loading" : "")}>
      <div className="label">{label}</div>
      <div className="cf-q">{question}</div>
      <div className="value" style={{ color: C.text }}>
        <span className="cf-dot" style={{ background: B_COLOR }} />
        {bEmpty ? <span className="cf-empty">Model B never says “file” here</span> : <>{fmt(b)}<small>Model B</small></>}
      </div>
      <div className="cf-vs">
        <span className="cf-dot small" style={{ background: A_COLOR }} />
        {aEmpty ? <span>Rule A never says “file” at this cutoff</span> : <span>Rule A: <b>{fmt(a)}</b></span>}
        {!aEmpty && !bEmpty && gap && <span className="cf-gap">{gap}</span>}
      </div>
      {extra && <div className="delta">{extra}</div>}
      <div className="delta">{benchmark}</div>
      <div className="delta cf-n">{n}</div>
    </section>
  );
}

const PAGE_CSS = `
.cf-q { font-size: 13px; color: ${C.sub}; margin-top: 2px; line-height: 1.35; min-height: 35px; }
.cf-dot { display: inline-block; width: 12px; height: 12px; border-radius: 50%; margin-right: 8px; vertical-align: middle; }
.cf-dot.small { width: 9px; height: 9px; margin-right: 6px; }
.cf-vs { font-size: 14px; color: ${C.text}; margin: 2px 0 6px; display: flex; align-items: baseline; gap: 0 4px; }
.cf-vs .cf-dot { flex: none; }
.cf-gap { margin-left: 8px; font-size: 12px; font-weight: 600; color: ${C.text}; background: #F1F3F6; border-radius: 4px; padding: 1px 6px; }
.cf-empty { font-size: 16px; font-weight: 650; line-height: 1.3; }
.cf-n { margin-top: 4px; }
.cf-takeaway { background: #fff; border: 1px solid ${C.border}; border-left: 4px solid ${B_COLOR}; border-radius: 10px;
  padding: 14px 18px; font-size: 17px; line-height: 1.45; color: ${C.text}; }
.cf-takeaway .small { display: block; font-size: 13px; color: ${C.sub}; margin-top: 4px; }
.cf-legend { display: flex; gap: 18px; font-size: 13px; color: ${C.sub}; align-items: center; flex-wrap: wrap; }
.cf-legend .line { display: inline-block; width: 22px; border-top: 2px dashed ${C.ref}; vertical-align: middle; margin-right: 6px; }
`;

// ── Precision and recall at every cutoff, from the score counts ────────
// rows: [{ score, eval_count, relief_count }]. For each cutoff c, "flagged" = complaints scoring >= c.
function curve(rows, scoreKey, model) {
  const total = rows.reduce((t, r) => t + r.eval_count, 0);
  const totalRelief = rows.reduce((t, r) => t + r.relief_count, 0);
  const out = [];
  for (let c = 0; c <= 100; c += 5) {
    let flagged = 0, hits = 0;
    for (const r of rows) if (r[scoreKey] != null && r[scoreKey] >= c) { flagged += r.eval_count; hits += r.relief_count; }
    out.push({
      cutoff: c, model, flagged, hits, total, totalRelief,
      // Too few complaints to trust (e.g. 2,429 of 11.2 million score 100): left out of the precision line.
      precision: flagged >= total * 0.005 ? hits / flagged : null,
      recall: totalRelief ? hits / totalRelief : null,
      share: total ? flagged / total : null,
      base: total ? totalRelief / total : null,
    });
  }
  return out;
}

function curveSpec(measure, title, cut, width) {
  const isP = measure === "precision";
  const height = 230;
  return {
    ...frame(width, height, 56, 52),
    padding: { left: 56, top: 64, right: 16, bottom: 52 },   // room for a three-line readout
    layer: [
      // base rate (precision chart only): what guessing would get
      ...(isP ? [{
        transform: [{ filter: "datum.model == 'Model B'" }, { aggregate: [{ op: "max", field: "base", as: "_b" }] }],
        layer: [
          { mark: { type: "rule", color: C.ref, strokeDash: [5, 4], strokeWidth: 1.2 }, encoding: { y: { field: "_b", type: "quantitative" } } },
          { mark: { type: "text", align: "right", baseline: "bottom", dy: -3, fontSize: 11, color: C.ref },
            encoding: { y: { field: "_b", type: "quantitative" }, x: { value: width },
                        text: { field: "_b", type: "quantitative", format: ".1%", formatType: "number" } } },
        ],
      }] : []),
      // the chosen cutoff
      { data: { values: [{ c: cut }] }, mark: { type: "rule", color: C.text, strokeWidth: 1.5, opacity: 0.55 },
        encoding: { x: { field: "c", type: "quantitative" } } },
      { data: { values: [{ c: cut, t: "Your setting: " + cut }] },
        mark: { type: "text", align: cut > 70 ? "right" : "left", dx: cut > 70 ? -5 : 5, baseline: "bottom", fontSize: 11, fontWeight: 600, color: C.text },
        encoding: { x: { field: "c", type: "quantitative" }, y: { value: height - 4 }, text: { field: "t" } } },
      {
        mark: { type: "line", strokeWidth: 2.5, interpolate: "step-after" },
        encoding: {
          x: { field: "cutoff", type: "quantitative", title: "How picky the advice is (cutoff): scores at or above it are told to file", scale: { domain: [0, 100] }, axis: { values: [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100] } },
          y: { field: measure, type: "quantitative", title, scale: { domain: [0, 1] }, axis: { format: ".0%" } },
          color: { field: "model", type: "nominal", scale: modelScale, legend: null },
        },
      },
      // the dots carry the hover ("nearest" only works on point marks, not on lines)
      {
        params: [{ name: "hover", select: { type: "point", on: "pointerover", clear: "pointerout", nearest: true, fields: ["cutoff"] } }],
        mark: { type: "point", filled: true, cursor: "pointer" },
        encoding: {
          x: { field: "cutoff", type: "quantitative" },
          y: { field: measure, type: "quantitative" },
          color: { field: "model", type: "nominal", scale: modelScale, legend: null },
          size: { condition: { param: "hover", empty: false, value: 110 }, value: 36 },
          opacity: { value: 1 },
        },
      },
      // readout: both models at the hovered cutoff, in one line above the plot
      { transform: [{ filter: { param: "hover", empty: false } }, { filter: "datum.model == 'Model B'" }],
        mark: { type: "text", align: "left", baseline: "top", fontSize: 12, fontWeight: 600, color: C.text, lineBreak: "|", lineHeight: 15, limit: width },
        encoding: { x: { value: 0 }, y: { value: -58 }, text: { field: "readout" } } },
      { transform: [{ aggregate: [{ op: "count", as: "n" }] }],
        mark: { type: "text", align: "left", baseline: "bottom", fontSize: 12, color: C.sub },
        encoding: { x: { value: 0 }, y: { value: -10 }, text: { value: "Hover over the chart to compare both models at each setting" },
                    opacity: { condition: { param: "hover", empty: true, value: 1 }, value: 0 } } },
    ],
  };
}

// ── Where each model wins or struggles, by product category ───────────
function segmentSpec(measure, title, order, picked, width) {
  const height = order.length * 46;
  const pickedList = JSON.stringify(picked);
  return {
    ...frame(width, height, 170, 46),
    layer: [
      {
        params: [{ name: "hover", select: { type: "point", on: "pointerover", clear: "pointerout", fields: ["product_group", "model"] } }],
        mark: { type: "bar", cornerRadiusEnd: 3, height: 15, cursor: "pointer" },
        encoding: {
          y: { field: "product_group", type: "nominal", sort: order, title: null,
               axis: { labelLimit: 160, labelFontWeight: picked.length ? { expr: `indexof(${pickedList}, datum.value) >= 0 ? 'bold' : 'normal'` } : "normal" } },
          yOffset: { field: "model", sort: MODELS },
          x: { field: measure, type: "quantitative", title, scale: { domain: [0, 1] }, axis: { format: ".0%" } },
          color: { field: "model", type: "nominal", scale: modelScale, legend: null },
          opacity: picked.length
            ? { condition: { test: `indexof(${pickedList}, datum.product_group) >= 0`, value: 1 }, value: 0.35 }
            : { condition: { param: "hover", empty: true, value: 1 }, value: 0.45 },
        },
      },
      // a model that tells no one to file in this category: say so instead of an empty gap
      { transform: [{ filter: `datum.flagged == 0` }],
        mark: { type: "text", align: "left", dx: 8, fontSize: 11, color: "#8A94A3" },
        encoding: { y: { field: "product_group", type: "nominal", sort: order }, yOffset: { field: "model", sort: MODELS },
                    x: measure === "precision" ? { field: "base", type: "quantitative" } : { value: 0 }, text: { field: "none_label" } } },
      // base relief rate per category (precision chart): a dark tick = what guessing would get
      ...(measure === "precision" ? [{
        transform: [{ filter: "datum.model == 'Model B'" }],
        mark: { type: "tick", color: C.ref, thickness: 2, size: 20 },
        encoding: { y: { field: "product_group", type: "nominal", sort: order }, yOffset: { field: "model", sort: MODELS },
                    x: { field: "base", type: "quantitative" } },
      }] : []),
      { transform: [{ filter: { param: "hover", empty: false } }],
        mark: { type: "text", align: "left", baseline: "bottom", fontSize: 12, fontWeight: 600, color: C.text, lineBreak: "|", lineHeight: 15, limit: width + 150 },
        encoding: { x: { value: -160 }, y: { value: -10 }, text: { field: measure === "precision" ? "readout_p" : "readout_r" } } },
      { transform: [{ aggregate: [{ op: "count", as: "n" }] }],
        mark: { type: "text", align: "left", baseline: "bottom", fontSize: 12, color: C.sub },
        encoding: { x: { value: -160 }, y: { value: -10 }, text: { value: "Hover over a bar for the numbers behind it" },
                    opacity: { condition: { param: "hover", empty: true, value: 1 }, value: 0 } } },
    ],
  };
}

function segmentRows(rows) {
  const out = [];
  for (const r of rows) {
    const reliefN = r.relief_count;
    for (const [model, key] of [["Rule A", "model_a"], ["Model B", "model_b"]]) {
      const flagged = r[key + "_flagged"], p = r[key + "_precision"], rec = r[key + "_recall"], lift = r[key + "_lift"];
      const head = `${r.product_group} · ${model}`;
      out.push({
        product_group: r.product_group, model, flagged, base: r.eval_relief_rate,
        precision: flagged ? p : null, recall: flagged ? rec : 0,
        none_label: `${model} never says “file” here`,
        readout_p: flagged
          ? `${head}: right ${fmtPct(p)} of the time (${times(lift)} the ${fmtPct(r.eval_relief_rate)} average)|told ${fmtInt(flagged)} of ${fmtInt(r.eval_count)} to file (${fmtPct(flagged / r.eval_count)})`
          : `${head}: never says “file” here at this setting|${fmtInt(r.eval_count)} complaints, ${fmtPct(r.eval_relief_rate)} got relief`,
        readout_r: flagged
          ? `${head}: told ${fmtPct(rec)} of the ${fmtInt(reliefN)} winners to file|missed ${fmtInt(Math.round(reliefN * (1 - rec)))} people who got relief`
          : `${head}: never says “file” here|so it misses all ${fmtInt(reliefN)} people who got relief`,
      });
    }
  }
  return out;
}

// ── "Should you file?" ───────────────────────────────────────────────
const MIN_N = 100;   // fewer finished complaints like yours than this: too few to give advice
const ADVICE_CSS = `
.cf-h2 { font-size: 22px; margin: 18px 0 2px; }
.cf-h2 + .cf-intro { margin-bottom: 4px; }
.cf-advice { display: grid; grid-template-columns: repeat(auto-fit, minmax(380px, 1fr)); gap: 16px; }
.cf-verdict { border-left: 6px solid ${C.neutral}; }
.cf-verdict.yes { border-left-color: #1B7F5B; }
.cf-verdict .kicker { font-size: 12px; text-transform: uppercase; letter-spacing: .05em; color: ${C.sub}; }
.cf-verdict .big { font-size: 34px; font-weight: 750; line-height: 1.15; margin: 6px 0 10px; }
.cf-verdict.yes .big { color: #1B7F5B; }
.cf-verdict .why { font-size: 16px; line-height: 1.5; margin: 0; }
.cf-verdict .fine { font-size: 13px; color: ${C.sub}; margin: 10px 0 0; line-height: 1.45; }
.cf-facts { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }
.cf-facts li { font-size: 15px; line-height: 1.4; }
.cf-facts .num { font-size: 22px; font-weight: 700; margin-right: 6px; font-variant-numeric: tabular-nums; }
.cf-facts .n { display: block; font-size: 12px; color: ${C.sub}; }
.cf-tip { background: #F1F7F4; border: 1px solid #CFE6DA; border-radius: 10px; padding: 10px 14px; font-size: 14px; }
.cf-section-filters { background: #fff; border: 1px solid ${C.border}; border-radius: 10px; padding: 8px 18px 12px; max-width: 420px; }
.cf-section-filters > * { background: #fff !important; border: 0 !important; margin: 0 !important; padding: 0 !important; }
.cf-section-filters .dash-range { width: 100% !important; }
.cf-section-filters label, .cf-section-filters .dash-label { color: ${C.sub}; }
`;

const above = (x, avg) => (x == null || avg == null ? "" : x > avg + 0.02 ? "above" : x < avg - 0.02 ? "below" : "about the same as");

function Verdict({ v, avg, anyPick, loading, ready }) {
  if (!ready) return <Card loading><p>Loading…</p></Card>;
  const n = v.finished_count || 0;
  const evalN = v.eval_count || 0;
  if (n === 0) {
    return (
      <section className="cf-card cf-verdict">
        <div className="kicker">Our advice</div>
        <div className="big">No complaints like yours yet</div>
        <p className="why">No finished complaints since January 2025 match this product, issue and company. Try clearing the Company or Issue menu.</p>
      </section>
    );
  }
  if (evalN < MIN_N) {
    return (
      <section className={"cf-card cf-verdict" + (loading ? " cf-loading" : "")}>
        <div className="kicker">Our advice</div>
        <div className="big">Too few similar complaints to judge</div>
        <p className="why">Only {fmtInt(evalN)} finished complaints since January 2025 match your choices, too few for confident advice (we need at least {MIN_N}).
          Try clearing the Company or Issue menu to compare with more complaints.</p>
      </section>
    );
  }
  const share = v.advice_file_share;
  const yes = share >= 0.5;
  const most = share >= 0.85 || share <= 0.15 ? "Almost all" : "Most";
  const rel = above(v.pct_relief, avg);
  const why = yes
    ? `${most} complaints like yours (${fmtPct(share)}) score high enough for “worth filing”, and they got relief ${fmtPct(v.pct_relief)} of the time, ${rel} the ${fmtPct(avg)} average.`
    : `${most} complaints like yours (${fmtPct(1 - share)}) score too low for “worth filing”, and they got relief ${fmtPct(v.pct_relief)} of the time, ${rel} the ${fmtPct(avg)} average.`;
  return (
    <section className={"cf-card cf-verdict" + (yes ? " yes" : "") + (loading ? " cf-loading" : "")}>
      <div className="kicker">Our advice{anyPick ? " for complaints like yours" : " for a typical complaint"}</div>
      <div className="big">{yes ? "Worth filing" : "Probably not worth filing"}</div>
      <p className="why">{why}</p>
      <p className="fine">
        {yes
          ? <>Not a guarantee: {fmtPct(1 - v.advice_file_precision)} of the complaints we called “worth filing” still ended without relief.</>
          : <>Filing is free and takes about half an hour, and {fmtPct(v.advice_skip_relief_rate)} of the complaints we called “probably not” still got relief.</>}
        {" "}Based on {fmtInt(evalN)} finished complaints received January 2025 to October 2026{anyPick ? "" : ". Pick your product, issue and company in the menus at the top for advice about your situation"}.
      </p>
    </section>
  );
}

function Facts({ v, avg, company, loading }) {
  const fin = v.finished_count || 0;
  if (!loading && fin === 0) {
    return (
      <Card title="Complaints Like Yours, January 2025 – October 2026">
        <p className="cf-sub">No finished complaints match these menu choices, so there is nothing to report.</p>
      </Card>
    );
  }
  const rows = [
    [fmtPct(v.pct_relief), `of complaints like yours got relief (the average is ${fmtPct(avg)})`, `n = ${fmtInt(fin)} finished complaints`],
    [fmtPct(v.pct_monetary), "got money back", `${fmtInt(v.monetary_count)} of ${fmtInt(fin)} finished complaints`],
    [fmtPct(v.pct_late), company ? "of the time the company responded late or not at all" : "of the time the company responded late or not at all (all companies)",
      `${fmtInt(v.late_count)} of ${fmtInt(v.complaint_count)} complaints`],
    v.advice_file_count
      ? [fmtPct(v.advice_file_precision), "of the time, we were right when we said “worth filing” for complaints like yours (precision)",
         `n = ${fmtInt(v.advice_file_count)} complaints we said were worth filing`]
      : [fmtPct(v.advice_skip_relief_rate), "of complaints like yours got relief even though we said “probably not” (we never said “worth filing” here)",
         `n = ${fmtInt(v.advice_skip_count)} complaints we said were probably not worth filing`],
  ];
  return (
    <Card title="Complaints Like Yours, January 2025 – October 2026" loading={loading}>
      <ul className="cf-facts">
        {rows.map(([num, text, n], i) => (
          <li key={i}><span className="num">{num}</span>{text}<span className="n">{n}</span></li>
        ))}
      </ul>
    </Card>
  );
}

// Only shown when it is true in the data, for complaints like yours, with enough complaints on both sides.
function ChannelTip({ rows }) {
  const get = (g) => rows.find((r) => r.channel_group === g);
  const web = get("Digital (Web/App)"), mail = get("Phone & Mail");
  if (!web || !mail || web.finished_count < MIN_N || mail.finished_count < MIN_N) return null;
  const diff = web.pct_relief - mail.pct_relief;
  if (Math.abs(diff) < 0.05) return null;
  const better = diff > 0 ? ["online", web, "by phone or mail", mail] : ["by phone or mail", mail, "online", web];
  return (
    <div className="cf-tip">
      <b>Tip:</b> complaints like yours filed {better[0]} got relief {fmtPct(better[1].pct_relief)} of the time,
      vs. {fmtPct(better[3].pct_relief)} for those filed {better[2]} ({fmtInt(web.finished_count)} filed online, {fmtInt(mail.finished_count)} by phone or mail).
      This is a pattern in past complaints, not proof that the channel itself made the difference.
    </div>
  );
}

export default function Dashboard({ givens }) {
  // Should you file?
  const adv = useRows("advice", givens);
  const avgQ = useRows("average", givens);
  const chan = useRows("by_channel", givens);
  const cat = useRows("picked_category", givens);
  const product = usePicked("PRODUCT"), issue = usePicked("ISSUE"), company = usePicked("COMPANY");
  const anyPick = product.length + issue.length + company.length > 0;
  const v = adv.rows[0] || {};
  const avg = (avgQ.rows[0] || {}).pct_relief;

  // How we know the advice is any good
  const card = useRows("evaluation", givens);
  const seg = useRows("by_product", givens);
  const bDist = useRows("model_b_scores", givens);
  const aDist = useRows("rule_a_scores", givens);
  const picked = product.length ? cat.rows.map((r) => r.product_group) : [];
  const { low: cut, high } = useCutoff();

  const k = card.rows[0] || {};
  const n = k.eval_count || 0;
  const none = card.ready && !card.loading && n === 0;          // no complaints match the menus at all
  const aEmpty = card.ready && !none && !k.model_a_flagged;
  const bEmpty = card.ready && !none && !k.model_b_flagged;

  // Curves (precision and recall at every setting, both models)
  const bCurve = curve(bDist.rows, "model_b_score", "Model B");
  const aCurve = curve(aDist.rows, "rule_a_score", "Rule A");
  const byCut = Object.fromEntries(aCurve.map((r) => [r.cutoff, r]));
  const curveRows = [...aCurve, ...bCurve.map((r) => {
    const a = byCut[r.cutoff] || {};
    const aLine = a.flagged
      ? `Rule A: right ${a.precision == null ? "–" : fmtPct(a.precision)} of the time · catches ${fmtPct(a.recall)} of winners`
      : "Rule A: never says “file” at this setting";
    return {
      ...r,
      readout: `Setting ${r.cutoff} · Model B: right ${r.precision == null ? "–" : fmtPct(r.precision)} of the time (${r.precision == null ? "–" : pts(r.precision - r.base)} vs. the average)|` +
        `tells ${fmtPct(r.share)} to file (${fmtShort(r.flagged)}) · catches ${fmtPct(r.recall)} of the ${fmtShort(r.totalRelief)} winners|${aLine}`,
    };
  })];

  // Where the setting actually changes anything: the Model B scores that hold 3%+ of the complaints.
  const bTotal = bDist.rows.reduce((t, r) => t + r.eval_count, 0) || 1;
  const bigScores = bDist.rows.filter((r) => r.eval_count / bTotal >= 0.03).map((r) => r.model_b_score);

  // Action title for the curve card: does a pickier setting (50 -> 70) buy reliability?
  const at = (c) => bCurve.find((r) => r.cutoff === c) || {};
  const p50 = at(50).precision, p70 = at(70).precision, r50 = at(50).recall, r70 = at(70).recall;
  const flatPrecision = p50 != null && p70 != null && Math.abs(p70 - p50) < 0.03 && r50 - r70 > 0.1;
  const curveTitle = flatPrecision
    ? "Pickier Advice Turns Away Winners Without Becoming More Reliable"
    : "How Pickier Advice Trades Reliability for Reach";
  const curveSub = flatPrecision
    ? `Going from 50 to 70, Model B's “right when it says file” barely moves (${fmtPct(p50)} → ${fmtPct(p70)}), but it tells far fewer of the people who would have won to file (${fmtPct(r50)} → ${fmtPct(r70)}).`
    : "Left: how often “file” was right (precision). Right: how many of the people who got relief were told to file (recall).";
  const curveNote = "The left line leaves out settings that tell fewer than 0.5% of consumers to file: too few complaints to trust (with no menus set, only 2,429 of 11.2 million complaints score 100). The dashed line is the average relief rate.";

  // Action title for the category card
  const segRows = segmentRows(seg.rows);
  const order = seg.rows.map((r) => r.product_group);
  const others = seg.rows.filter((r) => r.product_group !== "Credit Reporting" && r.model_b_flagged > 0);
  const precise = others.length > 0 && others.every((r) => r.model_b_precision > r.eval_relief_rate * 1.5 && r.model_b_recall < 0.35);
  const segTitle = precise
    ? "Outside Credit Reporting, Model B Is Usually Right but Rarely Says “File”"
    : "Where Each Model Wins or Struggles";

  // The takeaway sentence of the evaluation section
  let takeaway;
  if (!card.ready || (card.loading && n === 0)) takeaway = "Loading…";
  else if (n === 0) takeaway = "No finished complaints match these menu choices. Try clearing a menu.";
  else if (bEmpty) takeaway = `At a setting of ${cut}, Model B never says “file”, so there is nothing to compare. Make the advice less picky.`;
  else {
    const aPart = aEmpty ? "Rule A never says “file” at this setting" : `Rule A is right ${fmtPct(k.model_a_precision)} of the time (${pts(k.model_b_precision - k.model_a_precision)} for Model B)`;
    takeaway = (
      <>
        At a setting of {cut}, <b>Model B is right {fmtPct(k.model_b_precision)} of the time it says “file”</b>, against a {fmtPct(k.eval_relief_rate)} average relief rate; {aPart}.
        It still tells {fmtPct(k.model_b_recall)} of the people who got relief to file.
        <span className="small">Based on {fmtInt(n)} finished complaints{anyPick ? " like yours" : ""} received January 2025 to October 2026 (both models learned only from 2023–2024).</span>
      </>
    );
  }

  return (
    <PageShell current="evaluation" title="Is It Worth Filing a CFPB Complaint?"
      menus={["PRODUCT", "ISSUE", "COMPANY"]}
      intro="Tell us what your complaint is about in the menus above, and we'll say whether a complaint to the Consumer Financial Protection Bureau (CFPB) is likely to get you relief, based on what happened to millions of similar complaints.">
      <style>{PAGE_CSS + ADVICE_CSS}</style>

      {/* ── 1. Should you file? ── */}
      <h2 className="cf-h2">Should You File?</h2>
      <ErrorNote error={adv.error} />
      <div className="cf-advice">
        <Verdict v={v} avg={avg} anyPick={anyPick} loading={adv.loading} ready={adv.ready && avgQ.ready} />
        <Facts v={v} avg={avg} company={company.length > 0} loading={adv.loading} />
      </div>
      <ChannelTip rows={chan.rows} />

      {/* ── 2. How we know this advice is any good ── */}
      <h2 className="cf-h2">How We Know This Advice Is Any Good: Model B vs. a Simple Rule</h2>
      <p className="cf-intro">
        The advice above comes from <b>Model B</b>. We check it against <b>Rule A</b>, a simple rule that looks only at the product: it says “file” when that
        product got relief often enough in 2023–2024. Model B also uses the issue, the company and whether you file online. Both give every complaint a score
        from 0 to 100 (a ranking, not a chance of relief); a complaint scoring at or above the setting below is told to file. The advice above always uses 50.
      </p>
      <div className="cf-section-filters">
        <Controls><Given name="CUTOFF" /></Controls>
      </div>

      <div className="cf-takeaway" aria-live="polite">{takeaway}</div>

      <div className="cf-legend">
        <span><span className="cf-dot small" style={{ background: B_COLOR }} />Model B</span>
        <span><span className="cf-dot small" style={{ background: A_COLOR }} />Rule A (simple rule)</span>
        <span><span className="line" />Average relief rate: how often guessing “file” would be right</span>
      </div>

      <ErrorNote error={card.error} />
      {none ? <p className="cf-sub" style={{ margin: 0 }}>No finished complaints match these menu choices, so there is nothing to evaluate. Try clearing a menu.</p> : <>
      <div className="cf-kpis">
        <ModelKpi label="Right when it says file (precision)" question="When it says “file”, how often did relief come?" loading={card.loading}
          b={k.model_b_precision} a={k.model_a_precision} fmt={fmtPct} aEmpty={aEmpty} bEmpty={bEmpty}
          gap={`${pts(k.model_b_precision - k.model_a_precision)} for B`}
          extra={`False hope: ${bEmpty ? "–" : fmtPct(k.model_b_false_hope_rate)} (B) vs. ${aEmpty ? "–" : fmtPct(k.model_a_false_hope_rate)} (A)`}
          benchmark={`Benchmark: ${fmtPct(k.eval_relief_rate)} average relief rate`}
          n={`n = ${fmtInt(k.model_b_flagged)} told to file by B · ${fmtInt(k.model_a_flagged)} by A`} />
        <ModelKpi label="Winners it told to file (recall)" question="Of the people who got relief, how many were told to file?" loading={card.loading}
          b={k.model_b_recall} a={k.model_a_recall} fmt={fmtPct} aEmpty={aEmpty} bEmpty={bEmpty}
          gap={`${pts(k.model_b_recall - k.model_a_recall)} for B`}
          benchmark="Benchmark: telling everyone to file = 100%"
          n={`n = ${fmtInt(k.relief_count)} complaints that got relief`} />
        <ModelKpi label="Better than guessing (lift)" question="How many times more often is its “file” right than a guess?" loading={card.loading}
          b={k.model_b_lift} a={k.model_a_lift} fmt={times} aEmpty={aEmpty} bEmpty={bEmpty}
          gap={k.model_a_lift ? `B is ${times(k.model_b_lift / k.model_a_lift)} A` : null}
          extra={`F1 (precision and recall in one number): ${bEmpty ? "–" : Number(k.model_b_f1).toFixed(2)} (B) vs. ${aEmpty ? "–" : Number(k.model_a_f1).toFixed(2)} (A)`}
          benchmark="Benchmark: 1.00× = no better than guessing"
          n={`n = ${fmtInt(n)} complaints evaluated`} />
        <ModelKpi label="Told to file" question="What share of consumers does it tell to file?" loading={card.loading}
          b={k.model_b_flag_rate} a={k.model_a_flag_rate} fmt={fmtPct} aEmpty={aEmpty} bEmpty={bEmpty}
          gap={`${pts(k.model_b_flag_rate - k.model_a_flag_rate)} for B`}
          benchmark={`Benchmark: ${fmtPct(k.eval_relief_rate)} actually got relief`}
          n={`n = ${fmtInt(n)} complaints evaluated`} />
      </div>
      <p className="cf-note" style={{ margin: 0 }}>
        <b>Using “How picky the advice is (cutoff)”:</b> move the left handle and keep the right handle at 100.
        {high < 100 && <b> Right now the right handle is at {high}, so complaints scoring above {high} are not told to file. </b>}
        {" "}The results only jump when the setting passes a score many complaints share: most Model B scores are {bigScores.length ? bigScores.join(", ") : "…"},
        so between those values little changes. Rule A's scores never go above {RULE_A_MAX}, so above {RULE_A_MAX} Rule A never says “file”.
      </p>
      </>}

      <div className="cf-grid">
        <Card wide title={curveTitle} sub={curveSub} note={curveNote} loading={bDist.loading || aDist.loading}>
          <ErrorNote error={bDist.error || aDist.error} />
          <div className="cf-grid" style={{ gap: 8 }}>
            <Chart spec={curveSpec("precision", "Right when it says file (precision)", cut, 488)} rows={curveRows} />
            <Chart spec={curveSpec("recall", "Winners it told to file (recall)", cut, 488)} rows={curveRows} />
          </div>
        </Card>

        <Card wide title={segTitle} loading={seg.loading}
          sub={`At your setting (${cut}). Left: how often “file” was right, with a dark tick at each category's average relief rate. Right: how many of the people who got relief were told to file. Every category stays on the chart${picked.length ? "; your product's category is highlighted" : ""}.`}
          note="Credit Reporting is about 90% of the evaluated complaints, so it drives the overall numbers above. Small categories rest on fewer complaints: hover to see n.">
          <ErrorNote error={seg.error} />
          <div className="cf-grid" style={{ gap: 8 }}>
            <Chart spec={segmentSpec("precision", "Right when it says file (precision)", order, picked, 330)} rows={segRows} />
            <Chart spec={segmentSpec("recall", "Winners it told to file (recall)", order, picked, 330)} rows={segRows} />
          </div>
        </Card>
      </div>

      <p className="cf-note">
        How the models were built: both learned only from finished complaints received in 2023–2024 and are graded on finished complaints received
        January 2025 to October 2026 (“In progress” complaints have no outcome yet and are left out). Rule A's score is the 2023–2024 relief rate of the
        complaint's product. Model B's starts from the 2023–2024 relief rate of the product and issue, then adds how much more or less often the company
        and the filing channel got relief; small companies are pulled toward the average. Relief was more common in 2023–2024 (48.6%) than in 2025–2026,
        so the scores run high: read them as a ranking, not as a chance of relief.
      </p>
    </PageShell>
  );
}
