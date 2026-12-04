// Page 6: Should I File? (for consumers). Queries: advice.malloy. Shared pieces: shared/ui.jsx.
// Deliberately short: one big answer, three numbers, one tip when it holds, one line about how
// reliable the advice is. No model words here; the evaluation is on the Model Check page.
// The label comes from Model B only, with the fixed consumer rule chosen on the Model Evaluation
// page (consumer_cutoff in complaints.malloy: 50 for Credit Reporting, 30 for every other product):
// "Better odds" when most complaints like yours score at or above it (advice_file_share >= 50%).
import React from "react";
import { PageShell, ErrorNote, useRows, useGoTo, usePicked, C, fmtInt } from "./shared/ui.jsx";

const MIN_N = 100;   // fewer finished complaints like yours than this: too few to say anything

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

function Tip({ rows }) {
  const get = (g) => rows.find((r) => r.channel_group === g);
  const web = get("Digital (Web/App)"), mail = get("Phone & Mail");
  if (!web || !mail || web.finished_count < MIN_N || mail.finished_count < MIN_N) return null;
  const diff = web.pct_relief - mail.pct_relief;
  if (Math.abs(diff) < 0.05) return null;
  return diff > 0
    ? <div className="sf-tip"><b>Tip:</b> file online. {pct(web.pct_relief)} got relief online, {pct(mail.pct_relief)} by phone or mail.</div>
    : <div className="sf-tip"><b>Tip:</b> file by phone or mail. {pct(mail.pct_relief)} got relief that way, {pct(web.pct_relief)} online.</div>;
}

export default function Dashboard({ givens }) {
  const odds = useRows("odds", givens);
  const chan = useRows("by_channel", givens);
  const rel = useRows("reliability", givens);
  const lab = useRows("advice_label", givens);        // Model B's advice; ignores About you
  const goTo = useGoTo();
  const v = odds.rows[0] || {};
  const r = rel.rows[0] || {};
  const n = v.eval_count || 0;
  const enough = n >= MIN_N;
  const anyPick = usePicked("PRODUCT").length + usePicked("ISSUE").length + usePicked("COMPANY").length > 0;
  const aboutPicked = usePicked("ABOUT_YOU").length > 0;
  const share = (lab.rows[0] || {}).advice_file_share;
  // Money back much lower than relief: most relief was a fix (a corrected report or account), not money.
  const mostlyFixes = enough && v.pct_relief >= 0.05 && v.pct_monetary < 0.5 * v.pct_relief;

  let label = null;
  if (odds.ready && !odds.loading && lab.ready && !lab.loading) {
    label = !enough ? <span className="sf-label none">Not enough similar complaints to say</span>
      : !anyPick ? (aboutPicked ? null : <span className="sf-label low">Average for all complaints</span>)
      : share >= 0.5 ? <span className="sf-label good">Better odds than most</span>
      : <span className="sf-label low">Lower odds than most. Still free to try.</span>;
  }

  return (
    <PageShell current="advice" title="Should I File?" menus={["PRODUCT", "ISSUE", "COMPANY", "ABOUT_YOU"]}
      sortedMenus={{ PRODUCT: "All products", ISSUE: "All issues", COMPANY: "All companies", ABOUT_YOU: "Optional" }}
      footer={<>Data: <a href="https://www.consumerfinance.gov/data-research/consumer-complaints/" target="_blank" rel="noreferrer">CFPB Consumer Complaint Database</a>, January 2025 – October 2026.</>}>
      <style>{CSS}</style>
      <ErrorNote error={odds.error} />

      <section className={"sf-answer" + (odds.loading ? " cf-loading" : "")} aria-live="polite">
        {!odds.ready ? <div className="sf-big"><span className="txt">Loading…</span></div>
          : enough ? (
            <div className="sf-big">
              <span className="num">{pct(v.pct_relief)}</span>
              <span className="txt">of complaints like yours got relief, {inWords(v.pct_relief)}.</span>
            </div>
          ) : null}
        {mostlyFixes && <div className="sf-fix">Mostly fixes, like a corrected record, not money.</div>}
        {label}
      </section>

      <div className={"sf-tiles" + (odds.loading ? " cf-loading" : "")}>
        <div className={"sf-tile" + (enough ? "" : " sf-dim")}><div className="v">{enough ? pct(v.pct_monetary) : "–"}</div><div className="l">Got money back</div></div>
        <div className={"sf-tile" + (enough ? "" : " sf-dim")}><div className="v">{enough ? pct(v.pct_timely) : "–"}</div><div className="l">Company responded on time</div></div>
        <div className="sf-tile"><div className="v">{fmtInt(n)}</div><div className="l">Similar complaints</div></div>
      </div>

      {enough && <Tip rows={chan.rows} />}

      <p className="sf-rel">
        Our advice was right {pct(r.advice_file_precision)} of the time (guessing: {pct(r.eval_relief_rate)}).{" "}
        <button onClick={() => goTo("evaluation")}>How we chose this advice</button>
      </p>
    </PageShell>
  );
}
