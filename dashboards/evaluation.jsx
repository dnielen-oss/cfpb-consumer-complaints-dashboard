// Dashboard 1: Model Evaluation (for a manager). Queries: evaluation.malloy. Shared: shared/ui.jsx,
// shared/keyview.jsx. Decision-maker: a manager at a consumer-advice organization choosing which
// model, and which cutoff, should power a public "Should I file?" tool.
// Layout (Chapter 24), in the order a manager asks: the decision and, right under it, the
// recommendation (three bullets computed from the numbers); a KPI strip (precision, recall, F1,
// lift: Model B big, Model A and the gap; benchmark, question and n on hover); precision and recall
// at cutoffs 30, 50 and 70 (shared/reactcutoffbars.jsx); the key view, precision and recall by product category (React layer,
// shared/reactkeyview.jsx, chosen in Step 5b).
// Colors: Model A = neutral gray, Model B = the one accent color, benchmarks = dark.
import React from "react";
import { useGiven } from "@malloyyo/dashboard";
import { PageShell, Card, ErrorNote, Chart, useRows, useGoTo, frame, choices, C, fmtPct, fmtInt, fmtShort } from "./shared/ui.jsx";

// The three key-view pages are not in the tab bar, so this line is how visitors reach them.
const TOOLS = [["eval_vega", "Vega-Lite"], ["eval_react", "React"], ["eval_plotly", "Plotly"]];
const linkStyle = { all: "unset", cursor: "pointer", color: C.navy, textDecoration: "underline", fontWeight: 600 };
function ToolLinks() {
  const goTo = useGoTo();
  return (
    <p style={{ margin: 0, fontSize: 14, color: C.sub }}>
      This chart in three charting tools:{" "}
      {TOOLS.map(([slug, label], i) => (
        <React.Fragment key={slug}>{i > 0 && " · "}<button style={linkStyle} onClick={() => goTo(slug)}>{label}</button></React.Fragment>
      ))}
    </p>
  );
}
import { A_COLOR, B_COLOR, modelScale } from "./shared/keyview.jsx";
import { ReactKeyView } from "./shared/reactkeyview.jsx";
import { CutoffBars } from "./shared/reactcutoffbars.jsx";  // Model A and Model B at cutoffs 30, 50, 70   // the key view uses the React layer (Step 5b)

const pts = (x) => (x == null || isNaN(x) ? "–" : (x >= 0 ? "+" : "−") + Math.abs(x * 100).toFixed(1) + " pts");
const f1 = (x) => (x == null || isNaN(x) ? "–" : Number(x).toFixed(2));
const times = (x) => (x == null || isNaN(x) ? "–" : Number(x).toFixed(2) + "×");

// The cutoff menu holds a filter expression such as "[50 to 100]". The lower end is the cutoff.
// Fixed menus (no query, so they show at once). The values are the data values the model filters on.
const CATEGORY_CHOICES = choices(["Banking & Cards", "Credit Reporting", "Debt Collection", "Loans & Mortgages", "Other Financial Services"], "All product categories");
const GROUP_CHOICES = choices(["62 or older", "Neither", "Servicemember, veteran or military family"], "All consumers");

// The Cutoff menu: one choice of three. Each value is the CUTOFF filter expression (score in [N to 100]),
// so the KPI cards and category charts work exactly as with the old two-handle slider.
const CUTOFF_CHOICES = [
  { value: "[30 to 100]", text: "30" },
  { value: "[50 to 100]", text: "50 (recommended)" },
  { value: "[70 to 100]", text: "70" },
];

function useCutoff() {
  const { value } = useGiven("CUTOFF");
  const nums = String(value ?? "[50 to 100]").match(/\d+(\.\d+)?/g) || ["50"];
  return { low: Number(nums[0]), high: nums.length > 1 ? Number(nums[1]) : 100 };
}

// ── KPI card: label, Model B's value big, "Model A X · gap for B". The question, benchmark and n
// are in the card's hover tooltip (title).
function ModelKpi({ label, term, b, a, fmt, gap, aEmpty, bEmpty, hoverText, loading }) {
  return (
    <section className={"cf-card cf-kpi mk" + (loading ? " cf-loading" : "")} title={hoverText}>
      <div className="mk-label">{label}</div>
      <div className="mk-term">{term}</div>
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
.cf-reco h2 { font-size: 22px; font-weight: 750; margin: 0 0 4px; color: ${C.text}; }
.cv-head { display: flex; gap: 0; margin-bottom: 2px; }
.cv-head > div { width: 520px; font-size: 13px; font-weight: 650; color: ${C.text}; padding-left: 44px; box-sizing: border-box; }
.cv-pair { display: flex; flex-wrap: wrap; gap: 0 20px; }
.cf-reco .small { display: block; font-size: 12px; color: ${C.sub}; margin-top: 6px; }
.mk { cursor: help; }
.mk-label { font-size: 15px; font-weight: 700; color: ${C.text}; }
.mk-term { font-size: 12px; color: ${C.sub}; margin-top: 1px; min-height: 16px; }
.mc-models { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.mc-model { background: #fff; border: 1px solid ${C.border}; border-radius: 10px; padding: 14px 18px; }
.mc-model .name { font-size: 16px; font-weight: 700; color: ${C.text}; display: flex; align-items: center; }
.mc-model .what { font-size: 15px; color: ${C.text}; margin-top: 4px; line-height: 1.4; }
.mc-dot { display: inline-block; width: 14px; height: 14px; border-radius: 50%; margin-right: 9px; flex: none; }
.mc-model .mc-dot { width: 28px; height: 28px; margin-right: 12px; }
.cf-dash-note { display: flex; align-items: center; gap: 6px; font-size: 12px; color: ${C.sub}; margin-top: 6px; }
.cf-dash-note .dash { display: inline-block; width: 18px; border-top: 2px dashed ${C.ref}; }
.mc-legend { display: flex; gap: 28px; font-size: 15px; color: ${C.text}; align-items: center; flex-wrap: wrap; margin-top: 2px; }
.mc-legend .dash { display: inline-block; width: 30px; border-top: 3px dashed ${C.ref}; vertical-align: middle; margin-right: 8px; }
.cf-main h1 { font-size: 30px; line-height: 1.25; max-width: 1000px; }
.cf-shared-n { margin: -6px 0 0; font-size: 12px; color: ${C.sub}; }
.cf-legend { display: flex; gap: 18px; font-size: 13px; color: ${C.sub}; align-items: center; flex-wrap: wrap; }
.cf-legend .line { display: inline-block; width: 22px; border-top: 2px dashed ${C.ref}; vertical-align: middle; margin-right: 6px; }
.cf-legend .tick { display: inline-block; width: 3px; height: 13px; background: ${C.ref}; vertical-align: middle; margin-right: 6px; }
`;

// ── The recommendation: three short bullets, every number from Malloy ─
// k = the evaluation query at the chosen cutoff; checkRows = cutoff_check (Model B at fixed cutoffs
// of 50 and 30 per product category: b50_/b30_ precision, recall and lift).
function recommendation(o, checkRows) {
  const items = [];
  const bBetter = o.b50_precision > (o.a50_precision ?? -1);
  items.push(bBetter
    ? <><b>Use Model B:</b> right <b>{fmtPct(o.b50_precision)}</b> of the time it says yes vs. {fmtPct(o.a50_precision)} for Model A; <b>{times(o.b50_lift)}</b> better than guessing vs. {times(o.a50_lift)}.</>
    : <><b>Model B does not beat Model A here:</b> right <b>{fmtPct(o.b50_precision)}</b> vs. {fmtPct(o.a50_precision)}.</>);
  const cr = checkRows.find((r) => r.product_group === "Credit Reporting");
  if (cr) items.push(<><b>Keep cutoff 50 for Credit Reporting:</b> at 30 it falls from {times(cr.b50_lift)} to <b>{times(cr.b30_lift)}</b> better than guessing, barely above a guess.</>);
  const gains = checkRows.filter((r) => r.product_group !== "Credit Reporting" && r.eval_count >= 1000 && r.b30_recall - r.b50_recall >= 0.10 && r.b30_lift >= 1.5);
  if (gains.length) {
    const lifts = gains.map((r) => r.b30_lift);
    items.push(<><b>Use cutoff 30 for other products:</b> relief cases found {gains.map((r, i) => <span key={r.product_group}>{i > 0 && ", "}{fmtPct(r.b50_recall)} → <b>{fmtPct(r.b30_recall)}</b> ({r.product_group})</span>)}, still <b>{times(Math.min(...lifts))}{lifts.length > 1 ? `–${times(Math.max(...lifts))}` : ""}</b> better than guessing.</>);
  }
  return <ul>{items.map((x, i) => <li key={i}>{x}</li>)}</ul>;
}

export default function Dashboard({ givens }) {
  const card = useRows("evaluation", givens);
  const key = useRows("key_view", givens);
  const check = useRows("cutoff_check", givens);
  const reco = useRows("reco_overall", givens);
  const bars = useRows("cutoff_bars", givens);       // fixed cutoffs 30/50/70: follows Product category and About you, not the slider
  const { low: cut, high } = useCutoff();

  const k = card.rows[0] || {};
  const n = k.eval_count || 0;
  const none = card.ready && !card.loading && n === 0;
  const aEmpty = card.ready && !none && !k.model_a_flagged;
  const bEmpty = card.ready && !none && !k.model_b_flagged;


  // Visual 2 (KEY VIEW)
  const order = key.rows.map((r) => r.product_group);
  const nonCR = key.rows.filter((r) => r.product_group !== "Credit Reporting");
  const keyTitle = nonCR.length && nonCR.every((r) => !r.model_a_flagged && r.model_b_flagged)
    ? "Outside credit reporting, only Model B helps"
    : key.rows.length && key.rows.every((r) => r.model_b_flagged && (!r.model_a_flagged || r.model_b_precision > r.model_a_precision))
      ? "Model B is right more often in every category"
      : "Where each model wins or struggles";

  const loadingFirst = !card.ready || (card.loading && n === 0);

  return (
    <PageShell current="evaluation" kicker="Model Evaluation"
      title="Which model, and at what cutoff, should we use to identify complaints likely to receive relief?"
      menus={["PRODUCT_GROUPS", "ABOUT_YOU", "CUTOFF"]}
      labels={{ PRODUCT_GROUPS: "Product category", ABOUT_YOU: "Consumer group", CUTOFF: "Cutoff" }}
      fixedMenus={{ PRODUCT_GROUPS: CATEGORY_CHOICES, ABOUT_YOU: GROUP_CHOICES, CUTOFF: CUTOFF_CHOICES }}>
      <style>{PAGE_CSS}</style>

      <div className="mc-models">
        <div className="mc-model"><div className="name"><span className="mc-dot" style={{ background: A_COLOR }} />Model A: Simple rule</div>
          <div className="what">Says “yes” when the complaint's product got relief often in 2023–2024.</div></div>
        <div className="mc-model"><div className="name"><span className="mc-dot" style={{ background: B_COLOR }} />Model B: Detailed score</div>
          <div className="what">Also weighs the issue, the company and how the complaint was filed.</div></div>
      </div>

      {/* The answer first: the recommendation, computed from the numbers below */}
      <div className="cf-reco" aria-live="polite">
        <h2>Recommendation</h2>
        {loadingFirst ? <p style={{ margin: "6px 0 0" }}>Loading…</p>
          : none ? <p style={{ margin: "6px 0 0" }}>No finished complaints match these menu choices. Try Clear filters.</p>
          : bEmpty ? <p style={{ margin: "6px 0 0" }}>At a cutoff of {cut} Model B never says yes. Lower the cutoff.</p>
          : reco.rows[0] ? recommendation(reco.rows[0], check.rows) : <p style={{ margin: "6px 0 0" }}>Loading…</p>}
        <span className="small">Based on cutoff 50. Use the Cutoff menu to compare 30 and 70. n = {fmtInt((reco.rows[0] || {}).eval_count)} finished complaints, Jan 2025 – Oct 2026; both models learned only from 2023–2024.</span>
      </div>

      {/* a. Which is more precise, which catches more, which is better overall */}
      <ErrorNote error={card.error} />
      {!none && <div className="cf-kpis">
        <ModelKpi label="Right when it says yes" term="precision" loading={card.loading}
          b={k.model_b_precision} a={k.model_a_precision} fmt={fmtPct} aEmpty={aEmpty} bEmpty={bEmpty}
          gap={`${pts(k.model_b_precision - k.model_a_precision)} for B`}
          hoverText={`Right when it says yes (precision): when a model says yes, how often did relief come?\nBenchmark: ${fmtPct(k.eval_relief_rate)} (the average relief rate: guessing yes)\nn = ${fmtInt(k.model_b_flagged)} told yes by Model B (${fmtPct(k.model_b_flag_rate)}), ${fmtInt(k.model_a_flagged)} by Model A (${fmtPct(k.model_a_flag_rate)})`} />
        <ModelKpi label="Relief cases found" term="recall" loading={card.loading}
          b={k.model_b_recall} a={k.model_a_recall} fmt={fmtPct} aEmpty={aEmpty} bEmpty={bEmpty}
          gap={`${pts(k.model_b_recall - k.model_a_recall)} for B`}
          hoverText={`Relief cases found (recall): of the complaints that got relief, how many got a yes?\nBenchmark: 100% (saying yes to everyone)\nn = ${fmtInt(k.relief_count)} complaints that got relief` +
            (k.model_a_flag_rate >= 0.8 ? `\nModel A says yes to almost everyone (${fmtPct(k.model_a_flag_rate)}), so it catches more relief cases by default.` : "")} />
        <ModelKpi label="Overall balance" term="F1: precision + recall in one score (0–1)" loading={card.loading}
          b={k.model_b_f1} a={k.model_a_f1} fmt={f1} aEmpty={aEmpty} bEmpty={bEmpty}
          gap={k.model_a_f1 != null ? `${k.model_b_f1 >= k.model_a_f1 ? "+" : "−"}${Math.abs(k.model_b_f1 - k.model_a_f1).toFixed(2)} for B` : null}
          hoverText={`Overall balance (F1): precision and recall in one score (0 = useless, 1 = perfect), with equal weight on both; we weight precision higher because false hope costs consumers.\nBenchmark: ${f1(k.f1_everyone)} (saying yes to everyone)\nn = ${fmtInt(n)} complaints evaluated`} />
        <ModelKpi label="Better than guessing" term="lift: 1.00× = guessing" loading={card.loading}
          b={k.model_b_lift} a={k.model_a_lift} fmt={times} aEmpty={aEmpty} bEmpty={bEmpty}
          gap={k.model_a_lift ? `${k.model_b_lift >= k.model_a_lift ? "+" : "−"}${Math.abs(k.model_b_lift - k.model_a_lift).toFixed(2)}× for B` : null}
          hoverText={`Better than guessing (lift): how many times more often its yes is right than a guess.\nBenchmark: 1.00× (no better than guessing)\nn = ${fmtInt(n)} complaints evaluated`} />
      </div>}
      {!none && <p className="cf-shared-n" style={{ margin: "2px 0 0" }}>n = {fmtInt(n)} finished complaints, Jan 2025 – Oct 2026 · Benchmarks: hover a card</p>}

      <div className="cf-grid">
        {/* b. How the threshold changes results */}
        <Card wide title="Stricter cutoffs lose relief cases" sub="Each model at three cutoffs. Higher cutoff = pickier." loading={bars.loading}>
          <ErrorNote error={bars.error} />
          <CutoffBars row={bars.rows[0]} />
        </Card>

        {/* c. Where each model wins or struggles */}
        <Card wide title={keyTitle} loading={key.loading}>
          <ErrorNote error={key.error} />
          {order.length > 0 && <ReactKeyView rows={key.rows} panels={["precision", "recall"]} plot={420} gap={72}
            titles={{ precision: "Right when it says yes, by category", recall: "Relief cases found, by category" }} />}
          <div className="cf-dash-note"><span className="dash" />Average relief rate for that category: what guessing yes would get</div>
        </Card>
      </div>

      <p className="cf-note">
        Method: both models learned only from finished complaints received in 2023–2024 and are evaluated on finished complaints received January 2025
        to October 2026 (“In progress” complaints have no outcome yet). Relief was more common in 2023–2024 (48.6%), so the scores run high: read them as
        a ranking. Precision is measured across many complaints; it is not one person's chance of relief, and relief is not a judgment on whether a
        complaint was legally valid. The Consumer group menu uses the CFPB's optional, self-reported tags.
      </p>
      <ToolLinks />
    </PageShell>
  );
}
