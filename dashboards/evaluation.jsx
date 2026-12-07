// Dashboard 1: Model Evaluation (for a manager). Queries: evaluation.malloy. Shared: shared/ui.jsx,
// shared/keyview.jsx. Decision-maker: a manager at a consumer-advice organization choosing which
// model, and which cutoff, should power a public "Should I file?" tool.
// Layout (Chapter 24), simplified after user testing: the decision as the title, the two model cards,
// "The scores" (four plain questions, Model B and Model A side by side, a verdict line; benchmark and
// n on hover), "Our recommendation" (a heading and three one-line bullets computed from the numbers),
// then "Where the models differ": precision and recall
// at cutoffs 30, 50 and 70 (shared/reactcutoffbars.jsx); the key view, precision and recall by product category (React layer,
// shared/reactkeyview.jsx, chosen in Step 5b).
// Colors: Model A = neutral gray, Model B = the one accent color, benchmarks = dark.
import React from "react";
import { useGiven } from "@malloyyo/dashboard";
import { PageShell, Card, ErrorNote, Chart, useRows, useGoTo, usePicked, frame, choices, C, fmtPct, fmtInt, fmtShort } from "./shared/ui.jsx";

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

// ── KPI card: a plain question, Model B and Model A side by side (same size, B first), one verdict
// line computed from the numbers, and the technical term in small gray text at the bottom. The
// benchmark and n are in the card's hover tooltip (title).
function ModelKpi({ question, term, b, a, fmt, verdict, aEmpty, bEmpty, hoverText, loading }) {
  return (
    <section className={"cf-card mk" + (loading ? " cf-loading" : "")} title={hoverText}>
      <div className="mk-q">{question}</div>
      <div className="mk-vals">
        <div className="mk-val"><span className="cf-dot" style={{ background: B_COLOR }} />
          {bEmpty ? <span className="mk-none">never says yes</span> : <b>{fmt(b)}</b>}<small>Model B</small></div>
        <div className="mk-val"><span className="cf-dot" style={{ background: A_COLOR }} />
          {aEmpty ? <span className="mk-none">never says yes</span> : <b>{fmt(a)}</b>}<small>Model A</small></div>
      </div>
      <div className="mk-verdict">{verdict}</div>
      <div className="mk-term">{term}</div>
    </section>
  );
}

// Verdict lines, from the numbers. close = what counts as "about the same".
function verdictFor(kind, b, a, aEmpty, bEmpty) {
  if (bEmpty) return "Model B never says yes at this cutoff";
  if (aEmpty) return "Model A never says yes at this cutoff";
  const d = b - a;
  if (kind === "precision") return Math.abs(d) < 0.01 ? "Both are right about as often" : d > 0 ? "Model B is right more often" : "Model A is right more often";
  if (kind === "recall") return Math.abs(d) < 0.01 ? "Both catch about as many" : d > 0 ? "Model B catches more"
    : -d < 0.1 ? "Model A catches slightly more" : "Model A catches more";
  if (kind === "f1") return Math.abs(d) < 0.01 ? "About even overall" : d > 0 ? "Model B is better overall" : "Model A is better overall";
  // lift
  if (a < 1.1 && b > a) return "Model A barely beats guessing";
  if (b < 1.1 && a > b) return "Model B barely beats guessing";
  return d >= 0 ? "Model B beats guessing by more" : "Model A beats guessing by more";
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
/* The recommendation stands out: full orange border, very light orange background. */
.cf-reco { background: #FFF8EB; border: 2px solid ${B_COLOR}; border-radius: 10px; padding: 16px 22px; font-size: 17px; line-height: 1.5; }
.cf-reco h2 { font-size: 24px; font-weight: 750; margin: 0 0 6px; color: ${C.text}; }
.cf-reco ul { list-style: disc; }
.cf-reco li { font-size: 17px; }
.cv-head { display: flex; gap: 0; margin-bottom: 2px; }
.cv-head > div { width: 520px; font-size: 13px; font-weight: 650; color: ${C.text}; padding-left: 44px; box-sizing: border-box; }
.cv-pair { display: flex; flex-wrap: wrap; gap: 0 20px; }
.cf-reco .small { display: block; font-size: 12px; color: ${C.sub}; margin-top: 6px; }
.mk { cursor: help; display: flex; flex-direction: column; }
.mk-q { font-size: 15px; font-weight: 700; color: ${C.text}; line-height: 1.35; min-height: 40px; }
/* Model B and Model A side by side, same size; each model's name under its value. */
.mk-vals { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin: 10px 0 8px; }
.mk-val { display: grid; grid-template-columns: auto 1fr; align-items: center; row-gap: 1px; }
.mk-val .cf-dot { margin-right: 7px; }
.mk-val b { font-size: 26px; font-weight: 800; color: ${C.text}; line-height: 1.1; font-variant-numeric: tabular-nums; white-space: nowrap; }
.mk-val small { grid-column: 2; font-size: 12px; color: ${C.sub}; }
.mk-none { font-size: 15px; font-weight: 650; }
.mk-verdict { font-size: 15px; color: ${C.text}; flex: 1; }
.mk-term { font-size: 11px; color: #8A94A6; margin-top: 8px; }
/* Section headings: smaller than the page title, larger than the card titles. */
.ev-h { margin: 10px 0 -4px; font-size: 21px; font-weight: 700; color: ${C.text}; }
.mc-models { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.mc-model { background: #fff; border: 1px solid ${C.border}; border-radius: 10px; padding: 14px 18px; }
.mc-model .name { font-size: 22px; font-weight: 750; color: ${C.text}; display: flex; align-items: center; }
.mc-model .what { font-size: 18px; color: ${C.text}; margin-top: 6px; line-height: 1.4; }
.mc-dot { display: inline-block; width: 14px; height: 14px; border-radius: 50%; margin-right: 9px; flex: none; }
.mc-model .mc-dot { width: 28px; height: 28px; margin-right: 12px; }
.cf-dash-note { display: flex; align-items: center; gap: 6px; font-size: 12px; color: ${C.sub}; margin-top: 6px; }
.cf-dash-note .dash { display: inline-block; width: 18px; border-top: 2px dashed ${C.ref}; }
.mc-legend { display: flex; gap: 28px; font-size: 15px; color: ${C.text}; align-items: center; flex-wrap: wrap; margin-top: 2px; }
.mc-legend .dash { display: inline-block; width: 30px; border-top: 3px dashed ${C.ref}; vertical-align: middle; margin-right: 8px; }
.cf-main h1 { font-size: 30px; line-height: 1.25; max-width: 1000px; }
.cf-intro { font-size: 19px; color: ${C.text}; }      /* the one-line subtitle under "Model Comparison" */
.cf-shared-n { margin: -6px 0 0; font-size: 12px; color: ${C.sub}; }
.cf-legend { display: flex; gap: 18px; font-size: 13px; color: ${C.sub}; align-items: center; flex-wrap: wrap; }
.cf-legend .line { display: inline-block; width: 22px; border-top: 2px dashed ${C.ref}; vertical-align: middle; margin-right: 6px; }
.cf-legend .tick { display: inline-block; width: 3px; height: 13px; background: ${C.ref}; vertical-align: middle; margin-right: 6px; }
`;

// ── The recommendation: a heading and three one-line bullets, every number from Malloy ─
// o = reco_overall (both models at cutoff 50); checkRows = cutoff_check (Model B at cutoffs 50 and 30
// per product category: b50_/b30_ precision, recall and lift).
function recommendation(o, checkRows) {
  const bBetter = o.b50_precision > (o.a50_precision ?? -1);
  const cr = checkRows.find((r) => r.product_group === "Credit Reporting");
  const gains = checkRows.filter((r) => r.product_group !== "Credit Reporting" && r.eval_count >= 1000 && r.b30_recall - r.b50_recall >= 0.10 && r.b30_lift >= 1.5);
  const big = [...gains].sort((x, y) => y.eval_count - x.eval_count)[0];      // the largest category that gains
  const heading = !bBetter ? "Model B does not beat Model A here"
    : cr && big ? "Use Model B: cutoff 50 for credit reporting, 30 for other products" : "Use Model B at cutoff 50";
  const items = [];
  items.push(bBetter
    ? <>Model B is right <b>{pct0(o.b50_precision)}</b> of the time it says “file”; Model A, {pct0(o.a50_precision)}.</>
    : <>Model B is right {pct0(o.b50_precision)} of the time it says “file”; Model A, {pct0(o.a50_precision)}.</>);
  if (cr) items.push(<>Credit reporting: at cutoff 30 Model B barely beats guessing (<b>{times(cr.b30_lift)}</b>), so keep 50.</>);
  if (big) items.push(<>Outside of credit reporting: cutoff 30 finds far more relief cases ({big.product_group}: {pct0(big.b50_recall)} → <b>{pct0(big.b30_recall)}</b>).</>);
  return <><h2>{heading}</h2><ul>{items.map((x, i) => <li key={i}>{x}</li>)}</ul></>;
}
const pct0 = (x) => (x == null || isNaN(x) ? "–" : `${Math.round(x * 100)}%`);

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
    ? "Outside of credit reporting, only Model B ever says “file”"
    : key.rows.length && key.rows.every((r) => r.model_b_flagged && (!r.model_a_flagged || r.model_b_precision > r.model_a_precision))
      ? "Model B is right more often in every category"
      : "Where each model wins or struggles";

  const loadingFirst = !card.ready || (card.loading && n === 0);
  // The n lines name the menu choices they follow, so a smaller n is never a surprise: the KPI
  // cards follow Product category and Consumer group; the recommendation only Consumer group.
  const group = usePicked("ABOUT_YOU")[0];
  const cats = usePicked("PRODUCT_GROUPS");
  const groupNote = group ? ` · Consumer group: ${group}` : "";
  const catNote = cats.length ? ` · Product category: ${cats.join(", ")}` : "";

  return (
    <PageShell current="evaluation" title="Model Comparison"
      intro="Which model should power our public “Should I file?” tool, and at what cutoff?"
      menus={["PRODUCT_GROUPS", "ABOUT_YOU", "CUTOFF"]}
      labels={{ PRODUCT_GROUPS: "Product category", ABOUT_YOU: "Consumer group", CUTOFF: "Cutoff" }}
      fixedMenus={{ PRODUCT_GROUPS: CATEGORY_CHOICES, ABOUT_YOU: GROUP_CHOICES, CUTOFF: CUTOFF_CHOICES }}
      hints={{ CUTOFF: "How picky the advice is (higher = pickier)" }}>
      <style>{PAGE_CSS}</style>

      <div className="mc-models">
        <div className="mc-model"><div className="name"><span className="mc-dot" style={{ background: A_COLOR }} />Model A: Simple rule</div>
          <div className="what">Says “yes” when the complaint's product got relief often in 2023–2024.</div></div>
        <div className="mc-model"><div className="name"><span className="mc-dot" style={{ background: B_COLOR }} />Model B: Detailed score</div>
          <div className="what">Also weighs the issue, the company and how the complaint was filed.</div></div>
      </div>

      {/* The scores: four questions, Model B and Model A side by side */}
      {!none && <h2 className="ev-h">The scores</h2>}
      <ErrorNote error={card.error} />
      {!none && <div className="cf-kpis">
        <ModelKpi question="When it says “file”, how often is it right?" term="precision" loading={card.loading}
          b={k.model_b_precision} a={k.model_a_precision} fmt={fmtPct} aEmpty={aEmpty} bEmpty={bEmpty}
          verdict={verdictFor("precision", k.model_b_precision, k.model_a_precision, aEmpty, bEmpty)}
          hoverText={`Precision: when a model says “file”, how often did relief come?\nBenchmark: ${fmtPct(k.eval_relief_rate)} (the average relief rate: guessing yes)\nGap: ${pts(k.model_b_precision - k.model_a_precision)} for Model B\nn = ${fmtInt(k.model_b_flagged)} told yes by Model B (${fmtPct(k.model_b_flag_rate)}), ${fmtInt(k.model_a_flagged)} by Model A (${fmtPct(k.model_a_flag_rate)})`} />
        <ModelKpi question="Of the people who got relief, how many did it catch?" term="recall" loading={card.loading}
          b={k.model_b_recall} a={k.model_a_recall} fmt={fmtPct} aEmpty={aEmpty} bEmpty={bEmpty}
          verdict={verdictFor("recall", k.model_b_recall, k.model_a_recall, aEmpty, bEmpty)}
          hoverText={`Recall: of the complaints that got relief, how many got a “file”?\nBenchmark: 100% (saying yes to everyone)\nGap: ${pts(k.model_b_recall - k.model_a_recall)} for Model B\nn = ${fmtInt(k.relief_count)} complaints that got relief` +
            (k.model_a_flag_rate >= 0.8 ? `\nModel A says yes to almost everyone (${fmtPct(k.model_a_flag_rate)}), so it catches more relief cases by default.` : "")} />
        <ModelKpi question="Overall score (0 to 1)" term="F1: precision and recall in one score" loading={card.loading}
          b={k.model_b_f1} a={k.model_a_f1} fmt={f1} aEmpty={aEmpty} bEmpty={bEmpty}
          verdict={verdictFor("f1", k.model_b_f1, k.model_a_f1, aEmpty, bEmpty)}
          hoverText={`F1: precision and recall in one score (0 = useless, 1 = perfect), with equal weight on both; we weight precision higher because false hope costs consumers.\nBenchmark: ${f1(k.f1_everyone)} (saying yes to everyone)\nn = ${fmtInt(n)} complaints evaluated`} />
        <ModelKpi question="How much better than guessing?" term="lift: 1.00× = guessing" loading={card.loading}
          b={k.model_b_lift} a={k.model_a_lift} fmt={times} aEmpty={aEmpty} bEmpty={bEmpty}
          verdict={verdictFor("lift", k.model_b_lift, k.model_a_lift, aEmpty, bEmpty)}
          hoverText={`Lift: how many times more often its “file” is right than a guess.\nBenchmark: 1.00× (no better than guessing)\nn = ${fmtInt(n)} complaints evaluated`} />
      </div>}
      {!none && <p className="cf-shared-n" style={{ margin: "2px 0 0" }}>At cutoff {cut} · n = {fmtInt(n)} finished complaints, Jan 2025 – Oct 2026{catNote}{groupNote} · Benchmarks: point at a card</p>}

      {/* The recommendation, computed from the numbers */}
      <h2 className="ev-h">Our recommendation</h2>
      <div className="cf-reco" aria-live="polite">
        {loadingFirst ? <p style={{ margin: 0 }}>Loading…</p>
          : none ? <p style={{ margin: 0 }}>No finished complaints match these menu choices. Try Clear filters.</p>
          : bEmpty ? <p style={{ margin: 0 }}>At a cutoff of {cut} Model B never says yes. Lower the cutoff.</p>
          : reco.rows[0] ? recommendation(reco.rows[0], check.rows) : <p style={{ margin: 0 }}>Loading…</p>}
        <span className="small">Based on cutoff 50 · n = {fmtInt((reco.rows[0] || {}).eval_count)} finished complaints, Jan 2025 – Oct 2026{groupNote} · both models learned only from 2023–2024</span>
      </div>

      <h2 className="ev-h">Where the models differ</h2>
      <div className="cf-grid">
        {/* b. How the threshold changes results */}
        <Card wide title="Stricter cutoffs lose relief cases" sub="The cutoff is how picky a model is: complaints scoring at or above it are told “yes, file”. A higher cutoff means fewer yeses." loading={bars.loading}>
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
