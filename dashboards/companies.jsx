// Page 2: Companies. Queries: companies.malloy. Shared pieces: shared/ui.jsx.
import React from "react";
import { PageShell, Card, ErrorNote, Chart, DataTable, useRows, usePicked, hBars, frame, readoutLayers,
  productScale, outcomeScale, C, titleCase, fmtShort, fmtPct, fmtPts, fmtInt, monthLabel, shortAxis, withFill, usePeriod, nLine,
  CardChart, cardLayer } from "./shared/ui.jsx";
import { ReactBars } from "./shared/reactbars.jsx";

const OUTCOME_COLOR = Object.fromEntries(outcomeScale.domain.map((o, i) => [o, outcomeScale.range[i]]));
const SHARE_TICKS = [0, 0.25, 0.5, 0.75, 1];
const pctTick = (t) => `${Math.round(t * 100)}%`;

const pct0 = (x) => `${Math.round((x || 0) * 100)}%`;
const sum = (rows, key = "complaint_count") => rows.reduce((t, r) => t + (r[key] || 0), 0);
const BUREAU = /equifax|experian|transunion/i;

// Plain words for the outcome codes (the colors still follow the code, outcome_group).
const OUTCOME_WORDS = {
  "Monetary relief": "Money back", "Non-monetary relief": "A fix", "Relief (older code)": "Relief (older code)",
  "Closed with explanation": "Explanation only", "In progress": "Still open", "Untimely / no response": "Late or no response",
  "Other / older codes": "Other / older codes",
};
const OUTCOME_PHRASE = {
  "Monetary relief": "money back", "Non-monetary relief": "a fix", "Relief (older code)": "relief",
  "Closed with explanation": "an explanation only", "In progress": "still open", "Untimely / no response": "no timely answer",
  "Other / older codes": "an older code",
};

// Scatter title: where the picked company stands among big companies, or how far relief rates spread.
function scatterTitle(rows, picked) {
  if (!rows.length) return "Relief rates of big companies";
  const rates = rows.map((r) => r.pct_relief).filter((x) => x != null).sort((a, b) => a - b);
  const me = picked && rows.find((r) => r.company === picked);
  if (me && me.pct_relief != null) {
    const below = rates.filter((x) => x < me.pct_relief).length / rates.length;
    return below >= 0.5 ? `${titleCase(picked)} gives relief more often than ${pct0(below)} of big companies`
      : `${titleCase(picked)} gives relief less often than ${pct0(1 - below - 1 / rates.length)} of big companies`;
  }
  return `Half of big companies give relief under ${pct0(rates[Math.floor(rates.length / 2)])} of the time`;
}

function topTitle(rows) {
  const top = [...rows].sort((a, b) => b.complaint_count - a.complaint_count);
  if (!top.length) return "Most-complained-about companies";
  if (top.length >= 3 && top.slice(0, 3).every((r) => BUREAU.test(r.company))) return "The three credit bureaus draw the most complaints";
  return `${titleCase(top[0].company)} draws the most complaints`;
}

function slowTitle(rows) {
  if (!rows.length) return "No big company answers late here";
  return `${titleCase(rows[0].company)} answers on time least often (${pct0(rows[0].pct_timely)})`;
}

function outcomeTitle(rows) {
  const total = sum(rows);
  const top = [...rows].sort((a, b) => b.complaint_count - a.complaint_count)[0];
  if (!top || !total) return "How its complaints were closed";
  return `Its complaints most often end with ${OUTCOME_PHRASE[top.outcome_group] || top.outcome_group} (${pct0(top.complaint_count / total)})`;
}

function publicTitle(rows) {
  const total = sum(rows);
  const none = (rows.find((r) => r.public_response_label === "No public response") || {}).complaint_count || 0;
  if (!total) return "Its public responses";
  const said = 1 - none / total;
  return said < 0.2 ? `It rarely responds publicly (${said < 0.01 ? "under 1%" : pct0(said)} of complaints)` : `It responds publicly to ${pct0(said)} of complaints`;
}

// Last 12 complete months vs. the 12 before them.
function monthlyTitle(rows) {
  const r = [...rows].sort((a, b) => String(a.received_month).localeCompare(String(b.received_month)));
  if (r.length < 24) return "Its complaints per month";
  const last = sum(r.slice(-12)), prev = sum(r.slice(-24, -12));
  if (!prev) return "Its complaints per month";
  const ch = last / prev - 1;
  if (Math.abs(ch) < 0.1) return "Its complaints held steady over the last year";
  return ch > 0 ? `Its complaints rose ${ch >= 1 ? (last / prev).toFixed(1) + "×" : pct0(ch)} in the last 12 months`
    : `Its complaints fell ${pct0(-ch)} in the last 12 months`;
}

function issueTitle(rows, total) {
  if (!rows.length || !total) return "Its top issues";
  return `"${rows[0].issue}" is its top issue (${pct0(rows[0].complaint_count / total)})`;
}

const PLACEHOLDER_NOTE =
  'Left out: "Servicer under contract with Federal Student Aid" (7,900 complaints, Dec 2024 – Oct 2026), ' +
  'whose every complaint is coded "Untimely response" (0% on time, 0% relief). It is a routing label for ' +
  'federal student-loan servicers, not one company, so its 0% is a data artifact. No other company with ' +
  '1,000+ complaints has every complaint coded that way.';

// Scatter: complaints (log scale) vs relief rate, colored by main product category.
// While a company is picked (Company menu), it is drawn as a larger accent-colored dot with its
// name next to it, and all other dots fade to light gray - the same highlighting as on Geography.
function scatterSpec(picking) {
  return {
    ...frame(1060, 380, 70, picking ? 46 : 80, 12),
    layer: [
      {
        params: [{ name: "hover", select: { type: "point", on: "pointerover", clear: "pointerout", nearest: true, fields: ["company"] } }],
        mark: { type: "circle", cursor: "pointer" },
        encoding: {
          x: { field: "complaint_count", type: "quantitative", scale: { type: "log" }, title: "Complaints (log scale)", axis: shortAxis({ values: [1000, 10000, 100000, 1000000, 10000000] }) },
          y: { field: "pct_relief", type: "quantitative", title: "Relief rate", axis: { format: ".0%" } },
          color: picking ? { field: "_fill", type: "nominal", scale: null, legend: null }
                         : { field: "product_group", type: "nominal", scale: productScale, legend: { title: "Main Product Category", columns: 5 } },
          size: { condition: { test: "datum._picked", value: 260 }, value: 55 },
          order: { field: "_picked", type: "quantitative" },
          opacity: picking ? { condition: { test: "datum._picked", value: 1 }, value: 0.45 }
                           : { condition: { param: "hover", empty: true, value: 0.85 }, value: 0.35 },
          stroke: { condition: { param: "hover", empty: false, value: C.text }, value: null },
        },
      },
      { // the picked company's name, next to its dot
        transform: [{ filter: "datum._picked == 1" }],
        mark: { type: "text", align: "left", dx: 12, fontSize: 13, fontWeight: 700, color: C.text },
        encoding: { x: { field: "complaint_count", type: "quantitative" }, y: { field: "pct_relief", type: "quantitative" }, text: { field: "name" } },
      },
      cardLayer("hover"),
    ],
  };
}

function CompanyDetail({ givens, name }) {
  const period = usePeriod();
  const outcomes = useRows("company_outcomes", givens);
  const pub = useRows("company_public_responses", givens);
  const issues = useRows("company_issues", givens);
  const monthly = useRows("company_monthly", givens);
  const total = outcomes.rows.reduce((t, r) => t + r.complaint_count, 0) || 1;
  const withShare = (rows) => rows.map((r) => ({ ...r, _label: OUTCOME_WORDS[r.outcome_group] || r.outcome_group, _share: r.complaint_count / total }));
  const pubTotal = pub.rows.reduce((t, r) => t + r.complaint_count, 0) || 1;
  // React bars with the hover card: share of this company's complaints, and the count behind it.
  const outcomeBars = [...outcomes.rows].sort((a, b) => b.complaint_count - a.complaint_count).map((r) => {
    const label = OUTCOME_WORDS[r.outcome_group] || r.outcome_group;
    return { key: r.outcome_group, label, value: r.complaint_count / total, color: OUTCOME_COLOR[r.outcome_group],
      valueLabel: fmtPct(r.complaint_count / total),
      card: [label, `**${fmtPct(r.complaint_count / total)}** of its complaints`, `~${fmtInt(r.complaint_count)} of ${fmtInt(total)} complaints`] };
  });
  const pubBars = [...pub.rows].sort((a, b) => b.complaint_count - a.complaint_count).map((r) => ({
    key: r.public_response_label, label: r.public_response_label, value: r.complaint_count / pubTotal, color: C.neutral,
    valueLabel: fmtPct(r.complaint_count / pubTotal),
    card: [r.public_response_label, `**${fmtPct(r.complaint_count / pubTotal)}** of its complaints`, `~${fmtInt(r.complaint_count)} of ${fmtInt(pubTotal)} complaints`] }));
  const monthSpec = {
    ...frame(1060, 200, 64, 46, 12),
    encoding: { x: { field: "received_month", type: "temporal", title: null, axis: { format: "%Y", grid: false, tickCount: "year" } } },
    layer: [
      { mark: { type: "line", color: C.accent, strokeWidth: 2 }, encoding: { y: { field: "complaint_count", type: "quantitative", title: "Complaints per month", axis: shortAxis() } } },
      {
        params: [{ name: "hover", select: { type: "point", on: "pointerover", clear: "pointerout", nearest: true, fields: ["received_month"] } }],
        mark: { type: "point", filled: true, color: C.accent },
        encoding: { y: { field: "complaint_count", type: "quantitative" }, size: { condition: { param: "hover", empty: false, value: 90 }, value: 0 } },
      },
      { transform: [{ filter: { param: "hover", empty: false } }], mark: { type: "rule", color: C.ref, strokeDash: [3, 3] } },
      cardLayer("hover"),
    ],
  };
  return (
    <>
      <h2 style={{ margin: "12px 0 0", fontSize: 20 }}>{name}</h2>
      <div className="cf-grid">
        <Card title={outcomeTitle(outcomes.rows)} loading={outcomes.loading}
              sub={`Share of its complaints by how they were closed, ${period}`}
              nline={nLine(total, period)}
              note="Green = the consumer got relief (money back or a fix); red = it never answered on time. Still open = no answer yet.">
          <ErrorNote error={outcomes.error} />
          <ReactBars rows={outcomeBars} max={1} ticks={SHARE_TICKS} tickFormat={pctTick} axisTitle="Share of its complaints"
            labelWidth={150} rowHeight={30} barHeight={18} />
        </Card>
        <Card title={publicTitle(pub.rows)} loading={pub.loading}
              sub={`Share of its complaints by public response, ${period}`}
              nline={nLine(pubTotal, period)}>
          <ErrorNote error={pub.error} />
          <ReactBars rows={pubBars} max={1} ticks={SHARE_TICKS} tickFormat={pctTick} axisTitle="Share of its complaints"
            labelWidth={230} rowHeight={30} barHeight={18} />
        </Card>
        <Card wide title={monthlyTitle(monthly.rows)} loading={monthly.loading}
              sub={`Its complaints per month, ${period}`}
              nline={nLine(sum(monthly.rows), period, "complaints in complete months")}
              note="November 2026 is left out: only its first two weeks are in the data.">
          <ErrorNote error={monthly.error} />
          <CardChart spec={monthSpec} rows={monthly.rows.map((r, i, all) => {
            const before = all.find((q) => { const a = new Date(q.received_month), b = new Date(r.received_month);
              return a.getUTCFullYear() === b.getUTCFullYear() - 1 && a.getUTCMonth() === b.getUTCMonth(); });
            return { ...r, card: [monthLabel(r.received_month), `**${fmtInt(r.complaint_count)}** complaints`,
              ...(before && before.complaint_count ? [`~${fmtPct(r.complaint_count / before.complaint_count - 1).replace(/^(?!-)/, "+")} vs. ${monthLabel(before.received_month)}`] : [])].join("|") };
          })} />
        </Card>
        <Card wide title={issueTitle(issues.rows, total)} loading={issues.loading}
              sub={`Its 10 most common issues, ${period}`}
              nline={nLine(sum(issues.rows), period, "complaints in these 10 issues")}>
          <ErrorNote error={issues.error} />
          <DataTable rows={issues.rows} columns={[["issue", "Issue", "text"], ["complaint_count", "Complaints", "int"], ["pct_timely", "On time", "pct"], ["pct_relief", "Relief rate", "relief"]]} />
        </Card>
      </div>
    </>
  );
}

export default function Dashboard({ givens }) {
  const picked = usePicked("COMPANY");
  const scatter = useRows("company_scatter", givens);
  const top = useRows("company_table", givens);
  const slow = useRows("slow_company_table", givens);
  const pickedSet = new Set(picked);
  const scatterRows = withFill(
    scatter.rows.map((r) => ({ ...r, name: titleCase(r.company), product_group: (r.main_product && r.main_product[0] || {}).product_group,
                                _picked: pickedSet.has(r.company) ? 1 : 0 })),
    "company", picked);
  const pickedName = picked.length === 1 ? titleCase(picked[0]) : null;
  const period = usePeriod();
  // Median relief rate of the companies on the scatter, for the gap in its hover card.
  const sortedRelief = scatter.rows.map((r) => r.pct_relief).filter((x) => x != null).sort((a, b) => a - b);
  const medianRelief = sortedRelief.length ? sortedRelief[Math.floor(sortedRelief.length / 2)] : 0;
  return (
    <PageShell current="companies" title="Companies"
      intro="Which companies draw the most complaints, how often their customers get relief, and who answers late. Pick a company in the Company menu to highlight it here and see its own breakdown below.">
      <div className="cf-grid">
        <Card wide title={scatterTitle(scatter.rows, picked.length === 1 ? picked[0] : null)} loading={scatter.loading}
              sub={`Complaints vs. relief rate, companies with 1,000+ complaints, ${period}`}
              nline={nLine(scatter.rows.length, period, `companies, ${sum(scatter.rows).toLocaleString("en-US")} complaints`)}
              note={(picked.length
                ? `The company you picked, ${pickedName || picked.join(", ")}, is the large orange dot; the others are faded. This chart ignores the Company menu so every company stays on it. `
                : "Each dot is one company; complaints are on a log scale so small and huge companies both fit. Color = the product category most of its complaints are about. ")
                + "Relief = money back or a fix, out of finished complaints. " + PLACEHOLDER_NOTE}>
          <ErrorNote error={scatter.error} />
          <CardChart spec={scatterSpec(picked.length > 0)} rows={scatterRows.map((r) => ({ ...r, card: [r.name,
            `**${fmtInt(r.complaint_count)}** complaints`,
            `**${fmtPct(r.pct_relief)}** got relief (${fmtPts(r.pct_relief - medianRelief)} vs. ${fmtPct(medianRelief)} median)`,
            `**${fmtPct(r.pct_late)}** late or no response`, `~Mainly ${r.product_group}`].join("|") }))} />
        </Card>
        <Card wide title={topTitle(top.rows)} loading={top.loading}
              sub={`The 50 companies with the most complaints, ${period}`}
              nline={nLine(sum(top.rows), period, "complaints at these 50 companies")}
              note="Click a column header to sort. The company you pick in the Company menu is highlighted (this table ignores that menu so the others stay listed).">
          <ErrorNote error={top.error} />
          <DataTable sortable initialSort={{ key: "complaint_count", dir: "desc" }} rows={top.rows} pickedKey="company" picked={picked}
            columns={[["company", "Company", "company"], ["complaint_count", "Complaints", "int"], ["pct_timely", "On time", "pct"],
                      ["pct_late", "Late / none", "pct"], ["pct_relief", "Relief rate", "relief"], ["pct_monetary", "Money back", "pct"]]} />
        </Card>
        <Card wide title={slowTitle(slow.rows)} loading={slow.loading}
              sub={`On-time answers, companies with 1,000+ complaints, slowest first, ${period}`}
              nline={nLine(sum(slow.rows), period, `complaints at these ${slow.rows.length} companies`)}
              note={"The company you pick in the Company menu is highlighted if it is on the list. With a small state or a short range of years this list can be short or empty. " + PLACEHOLDER_NOTE}>
          <ErrorNote error={slow.error} />
          <DataTable rows={slow.rows} pickedKey="company" picked={picked}
            columns={[["company", "Company", "company"], ["complaint_count", "Complaints", "int"], ["pct_timely", "On time", "pct"],
                      ["late_count", "Late / none", "int"], ["pct_relief", "Relief rate", "relief"]]} />
        </Card>
      </div>
      {pickedName ? <CompanyDetail givens={givens} name={pickedName} />
        : <p className="cf-note">Pick one company in the Company menu to see how its complaints were closed, its public responses, its top issues and its monthly trend.</p>}
    </PageShell>
  );
}
