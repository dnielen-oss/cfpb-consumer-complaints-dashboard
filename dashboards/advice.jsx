// Page 6: Should I File? (for consumers). Queries: advice.malloy. Shared pieces: shared/ui.jsx.
// Deliberately short: one big answer, three numbers, a few charts, one line about how reliable the
// advice is. No model words here; the evaluation is on the Model Evaluation page. (The "Relief by
// group" chart was removed after user testing; the About you menu still filters every number.)
// The label comes from Model B only, with the fixed consumer rule chosen on the Model Evaluation
// page (consumer_cutoff in complaints.malloy: 50 for Credit Reporting, 30 for every other product):
// "Better odds" when most complaints like yours score at or above it (advice_file_share >= 50%).
import React from "react";
import { PageShell, ErrorNote, useRows, useGoTo, usePicked, choices, titleCase, C, fmtInt } from "./shared/ui.jsx";
import { OutOf100, OutOf100Legend, people } from "./shared/reactoutof100.jsx";   // 100% stacked bars, React layer

const MIN_N = 100;

// Fixed menus (no query, so they show at once): the 11 CFPB products with complaints since January 2025,
// and the three About you groups. Issue and Company keep their suggest queries: their options depend on
// the Product menu.
const PRODUCT_CHOICES = choices(["Checking or savings account", "Credit card", "Credit reporting or other personal consumer reports",
  "Debt collection", "Debt or credit management", "Money transfer, virtual currency, or money service", "Mortgage",
  "Payday loan, title loan, personal loan, or advance loan", "Prepaid card", "Student loan", "Vehicle loan or lease"], "All products");
const ABOUT_CHOICES = choices(["62 or older", "Neither", "Servicemember, veteran or military family"], "Optional");   // fewer finished complaints like yours than this: too few to say anything

// Whole percentages for consumers, without rounding a small share to 0% or a large one to 100%.
function pct(p) {
  if (p == null || isNaN(p)) return "–";
  if (p > 0 && p < 0.005) return "<1%";
  if (p < 1 && p >= 0.995) return ">99%";
  return Math.round(p * 100) + "%";
}

// 0.227 -> "about 1 in 4"; 0.6 -> "about 3 in 5"
function inWords(p) {
  if (p == null || isNaN(p)) return "";
  if (p < 0.02) return "almost none";
  if (p > 0.97) return "almost all";
  if (p < 0.5) return `about 1 in ${Math.round(1 / p)}`;
  let best = [1, 2], err = 1;
  for (const d of [2, 3, 4, 5, 10]) {
    const k = Math.round(p * d);
    if (k > 0 && k < d && Math.abs(k / d - p) < err - 1e-9) { err = Math.abs(k / d - p); best = [k, d]; }
  }
  return `about ${best[0]} in ${best[1]}`;
}

const CSS = `
.sf-answer { background: #fff; border: 1px solid ${C.border}; border-radius: 12px; padding: 26px 28px; }
.sf-big { display: flex; align-items: baseline; gap: 14px; flex-wrap: wrap; }
.sf-big .num { font-size: 64px; font-weight: 800; line-height: 1; font-variant-numeric: tabular-nums; }
.sf-big .txt { font-size: 22px; color: ${C.text}; }
.sf-fix { font-size: 16px; color: ${C.sub}; margin-top: 8px; }
.sf-box { background: #fff; border: 1px solid ${C.border}; border-left: 6px solid ${C.neutral}; border-radius: 10px; padding: 16px 22px; }
.sf-box.good { border-left-color: #1B7F5B; }
.sf-box.low { border-left-color: ${C.accent}; }
.sf-box.none { border-left-color: #C9A227; }
.sf-box h2 { font-size: 30px; font-weight: 800; margin: 0 0 6px; color: ${C.text}; }
.sf-box.good h2 { color: #146C4C; }
.sf-box p { margin: 0; font-size: 18px; color: ${C.text}; }
.sf-box p .avg { color: ${C.sub}; }
.cf-intro { font-size: 22px; font-weight: 600; color: ${C.text}; }   /* the page's main instruction */
.sf-facts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
.sf-fact { background: #fff; border: 1px solid ${C.border}; border-radius: 10px; padding: 14px 18px; }
.sf-fact .v { font-size: 46px; font-weight: 800; color: ${C.text}; line-height: 1.05; }
.sf-fact .v small { font-size: 20px; font-weight: 600; color: ${C.sub}; }
.sf-fact .l { font-size: 14px; color: ${C.sub}; margin-top: 4px; }
/* Two charts side by side: equal-height cards (the grid stretches both to the taller one), and in
   each card the chart and its n line are centered vertically below the title. */
.sf-pair { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: stretch; }
.sf-pair > .sf-chart { display: flex; flex-direction: column; }
.sf-body { display: flex; flex-direction: column; }
.sf-pair .sf-body { flex: 1; justify-content: center; }
/* Section headings: smaller than the page title (30px), larger than the chart titles (16px). */
.sf-h { margin: 10px 0 -4px; font-size: 21px; font-weight: 700; color: ${C.text}; }
.sf-chart .n { margin: 8px 0 0; font-size: 12px; color: ${C.sub}; }
.sf-chart .sub { margin: -4px 0 10px; font-size: 13px; color: ${C.sub}; }
.sf-verdict { font-size: 44px; font-weight: 800; line-height: 1.1; margin: 0 0 12px; }
.sf-verdict.good { color: #146C4C; }
.sf-verdict.low { color: ${C.text}; }
.sf-verdict.none { color: #7A5300; font-size: 34px; }
.sf-line { font-size: 22px; color: ${C.text}; }
.sf-line b { font-size: 26px; }
.sf-line .avg { color: ${C.sub}; }
.sf-chart { background: #fff; border: 1px solid ${C.border}; border-radius: 10px; padding: 16px 22px 18px; }
.sf-chart h3 { margin: 0 0 8px; font-size: 16px; font-weight: 700; }
.sf-label { display: inline-block; margin-top: 16px; font-size: 18px; font-weight: 700; padding: 6px 14px; border-radius: 999px; }
.sf-label.good { background: #E3F3EB; color: #146C4C; }
.sf-label.low { background: #EEF0F3; color: ${C.text}; }
.sf-label.none { background: #FFF4DC; color: #7A5300; }
.sf-tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
.sf-tile { background: #fff; border: 1px solid ${C.border}; border-radius: 10px; padding: 16px 18px; }
.sf-tile .v { font-size: 30px; font-weight: 750; font-variant-numeric: tabular-nums; }
.sf-tile .l { font-size: 14px; color: ${C.sub}; margin-top: 2px; }
.sf-tip { background: #F1F7F4; border: 1px solid #CFE6DA; border-radius: 10px; padding: 12px 16px; font-size: 15px; }
.sf-rel { font-size: 14px; color: ${C.sub}; }
.sf-rel button { all: unset; cursor: pointer; color: ${C.navy}; text-decoration: underline; font-weight: 600; }
.sf-dim { opacity: .5; }
`;

const reliefLabel = (row, p) => <><b>{p[0] + p[1]}</b> of 100 got relief</>;
const byRelief = (bars) => [...bars].sort((a, b) => (b.row.pct_relief || 0) - (a.row.pct_relief || 0));   // highest relief first
const sentence = (t) => t.charAt(0) + t.slice(1).toLowerCase();                                            // "Credit Reporting" -> "Credit reporting"
const NLine = ({ n, extra }) => <p className="n">n = {fmtInt(n)} finished complaints{extra}, Jan 2025 – Oct 2026</p>;

// "Online vs. phone or mail": only when it holds for these complaints (both channels n >= 100 and a
// gap of at least 5 points in the relief rate).
function channels(rows) {
  const get = (g) => rows.find((r) => r.channel_group === g);
  const web = get("Digital (Web/App)"), mail = get("Phone & Mail");
  if (!web || !mail || web.finished_count < MIN_N || mail.finished_count < MIN_N) return null;
  return { web, mail, applies: Math.abs(web.pct_relief - mail.pct_relief) >= 0.05 };
}

function OnlineChart({ ch }) {
  if (!ch || !ch.applies) return null;
  return (
    <section className="sf-chart">
      <h3>{ch.web.pct_relief > ch.mail.pct_relief ? "Complaints filed online get relief more often" : "Complaints filed by phone or mail get relief more often"}</h3>
      <OutOf100Legend labelWidth={140} />
      <div className="sf-body">
        <OutOf100 bars={byRelief([{ name: "Filed online", row: ch.web }, { name: "Phone or mail", row: ch.mail }])}
          labelWidth={140} rightWidth={150} right={reliefLabel} legend={false} />
      </div>
      <NLine n={ch.web.finished_count + ch.mail.finished_count} />
    </section>
  );
}

export default function Dashboard({ givens }) {
  const odds = useRows("odds", givens);
  const all = useRows("all_complaints", givens);
  const cats = useRows("by_category", givens);
  const comps = useRows("by_company", givens);
  const chan = useRows("by_channel", givens);
  const rel = useRows("reliability", givens);
  const lab = useRows("advice_label", givens);        // Model B's advice (consumer rule); ignores About you
  const goTo = useGoTo();
  const v = odds.rows[0] || {};
  const avg = all.rows[0] || {};
  const r = rel.rows[0] || {};
  const n = v.finished_count || 0;
  const enough = n >= MIN_N;
  const productPicked = usePicked("PRODUCT").length > 0;
  const company = usePicked("COMPANY")[0];
  const share = (lab.rows[0] || {}).advice_file_share;
  const ready = odds.ready && !odds.loading && lab.ready && !lab.loading && all.ready;
  const reliefOf = (row) => { const p = people(row); return p[0] + p[1]; };    // out of 100 who got relief
  const ch = channels(chan.rows);
  const showOnline = enough && ch && ch.applies;

  // Relief by company: the top 10 by complaints, sorted by relief rate; the chosen company added if not among them.
  let companyBars = comps.rows.map((c) => ({ name: titleCase(c.company), row: c }));
  if (company && n > 0 && !comps.rows.some((c) => c.company === company)) companyBars.push({ name: titleCase(company), row: v });
  companyBars = companyBars.filter((b) => b.row.finished_count > 0).sort((a, b) => b.row.pct_relief - a.row.pct_relief);

  // Action titles, from the numbers
  const catBars = byRelief(cats.rows.filter((c) => c.finished_count > 0).map((c) => ({ name: c.product_group, row: c })));
  const catTitle = catBars.length ? `${sentence(catBars[0].name)} complaints get relief most often` : "Relief by product";
  const youVsAll = v.pct_relief - avg.pct_relief;
  const outTitle = youVsAll > 0.02 ? "Similar complaints get relief more often than average"
    : youVsAll < -0.02 ? "Similar complaints get relief less often than average" : "Similar complaints get relief about as often as average";
  const topCo = companyBars[0];
  const pickedName = company ? titleCase(company) : null;
  const rank = pickedName ? companyBars.findIndex((b) => b.name === pickedName) + 1 : 0;
  const coTitle = !topCo ? "Relief by company"
    : `${topCo.name} gives relief most often` + (pickedName && rank > 1 ? `; ${pickedName} ranks ${rank} of ${companyBars.length}` : "");

  let box = null;
  if (productPicked && !ready) box = <section className="sf-box"><p>Loading…</p></section>;
  else if (productPicked && !enough) box = (
    <section className="sf-box none"><h2>Not enough similar complaints</h2><p>Only {fmtInt(n)} since January 2025.</p></section>);
  else if (productPicked) {
    const good = share >= 0.5;
    box = (
      <section className={"sf-box " + (good ? "good" : "low")} aria-live="polite">
        <h2>{good ? "Better odds than most" : "Lower odds, still free to try"}</h2>
        <p><b>{reliefOf(v)} of 100</b> similar complaints got relief <span className="avg">(average: {reliefOf(avg)})</span></p>
      </section>
    );
  }

  const facts = ready && enough && (
    <div className="sf-facts">
      <div className="sf-fact"><div className="v">{reliefOf(v)} <small>of 100</small></div><div className="l">complaints got relief</div></div>
      <div className="sf-fact"><div className="v">{people(v)[0]} <small>of 100</small></div><div className="l">got money back</div></div>
      <div className="sf-fact"><div className="v">{ch ? <>{reliefOf(ch.web)} vs. {reliefOf(ch.mail)}</> : "–"}</div>
        <div className="l">of 100 got relief: online vs. phone or mail</div></div>
    </div>
  );

  return (
    <PageShell current="advice" title="Should I file a complaint?" menus={["PRODUCT", "ISSUE", "COMPANY", "ABOUT_YOU"]}
      intro={productPicked ? undefined : "↑ Pick your product and issue above to see what happened to similar complaints."}
      sortedMenus={{ ISSUE: "All issues", COMPANY: "All companies" }}
      labels={{ PRODUCT: "Product", ABOUT_YOU: "About you" }}
      fixedMenus={{ PRODUCT: PRODUCT_CHOICES, ABOUT_YOU: ABOUT_CHOICES }}
      footer={<>Data: <a href="https://www.consumerfinance.gov/data-research/consumer-complaints/" target="_blank" rel="noreferrer">CFPB Consumer Complaint Database</a>, January 2025 – October 2026.</>}>
      <style>{CSS}</style>
      <ErrorNote error={odds.error || cats.error || comps.error} />

      {!productPicked ? <>
        {facts && <h2 className="sf-h">At a glance</h2>}
        {facts}
        <h2 className="sf-h">How complaints turned out</h2>
        {/* Relief by product and Online vs. phone or mail side by side; product alone (full width) when
            the channel chart does not apply. */}
        <div className={showOnline ? "sf-pair" : undefined}>
          <section className={"sf-chart" + (cats.loading ? " cf-loading" : "")}>
            <h3>{catTitle}</h3>
            <OutOf100Legend avg={0} avgLabel="Average" labelWidth={150} />
            <div className="sf-body">
              {catBars.length > 0 && all.ready
                ? <OutOf100 bars={catBars} avg={avg.pct_relief} avgLabel="Average" labelWidth={150} rightWidth={130} right={reliefLabel} legend={false} />
                : <p className="sub">Loading…</p>}
            </div>
            {catBars.length > 0 && all.ready && <NLine n={catBars.reduce((t, b) => t + b.row.finished_count, 0)} />}
          </section>
          {showOnline && <OnlineChart ch={ch} />}
        </div>
      </> : <>
        {box}
        {ready && enough && <h2 className="sf-h">What happened to similar complaints</h2>}
        {/* Similar complaints and Online vs. phone or mail side by side (as in the default view);
            Similar complaints alone, full width, when the channel chart does not apply. */}
        {enough && ready && (
          <div className={showOnline ? "sf-pair" : undefined}>
            <section className="sf-chart">
              <h3>{outTitle}</h3>
              <OutOf100Legend labelWidth={140} />
              <div className="sf-body">
                <OutOf100 bars={[{ name: "Your complaints", row: v }, { name: "All complaints", row: avg }]} labelWidth={140} rightWidth={150} right={reliefLabel} legend={false} />
              </div>
              <NLine n={n} extra={` like yours (all complaints: ${fmtInt(avg.finished_count)})`} />
            </section>
            {showOnline && <OnlineChart ch={ch} />}
          </div>
        )}
        {companyBars.length > 1 && all.ready && (
          <section className={"sf-chart" + (comps.loading ? " cf-loading" : "")}>
            <h3>{coTitle}</h3>
            <OutOf100 bars={companyBars} avg={avg.pct_relief} avgLabel="Average (all complaints)" labelWidth={260} rightWidth={130}
              right={reliefLabel} highlight={pickedName} />
            <NLine n={companyBars.reduce((t, b) => t + b.row.finished_count, 0)} extra={` at these ${companyBars.length} companies`} />
          </section>
        )}
      </>}


      <p className="sf-rel">
        Our advice was right {pct(r.advice_file_precision)} of the time when it said “better odds” (guessing: {pct(r.eval_relief_rate)}).{" "}
        <button onClick={() => goTo("evaluation")}>How we chose this advice</button>
      </p>
    </PageShell>
  );
}
