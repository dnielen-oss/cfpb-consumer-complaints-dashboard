// Page 2: Companies. Queries: companies.malloy. Shared pieces: shared/ui.jsx.
import React from "react";
import { PageShell, Card, ErrorNote, Chart, DataTable, useRows, usePicked, hBars, frame, readoutLayers,
  productScale, C, titleCase, fmtShort, fmtPct, monthLabel, shortAxis, withFill } from "./shared/ui.jsx";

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
    ...frame(1060, 380, 70, picking ? 46 : 80),
    transform: [{ calculate: "datum.name + ': ' + format(datum.complaint_count, ',') + ' complaints|' + format(datum.pct_relief, '.1%') + ' got relief · ' + format(datum.pct_late, '.1%') + ' late or no response · mainly ' + datum.product_group", as: "readout" }],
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
      ...readoutLayers("hover", 1000),
    ],
  };
}

function CompanyDetail({ givens, name }) {
  const outcomes = useRows("company_outcomes", givens);
  const pub = useRows("company_public_responses", givens);
  const issues = useRows("company_issues", givens);
  const monthly = useRows("company_monthly", givens);
  const total = outcomes.rows.reduce((t, r) => t + r.complaint_count, 0) || 1;
  const withShare = (rows) => rows.map((r) => ({ ...r, _share: r.complaint_count / total }));
  const pubTotal = pub.rows.reduce((t, r) => t + r.complaint_count, 0) || 1;
  const outcomeSpec = hBars({
    category: "outcome_group", value: "_share", valueTitle: "Share of the company's complaints", valueFormat: ".0%",
    color: "outcome", width: 330, height: 200, labelSpace: 170, size: 18,
    readout: "datum.outcome_group + ': ' + format(datum._share, '.1%') + '|' + format(datum.complaint_count, ',') + ' complaints'",
  });
  const pubSpec = hBars({
    category: "public_response_label", value: "_share", valueTitle: "Share of the company's complaints", valueFormat: ".0%",
    width: 250, height: 200, labelSpace: 250, size: 16, labelLimit: 240,
    readout: "format(datum._share, '.1%') + ' (' + format(datum.complaint_count, ',') + ')|' + datum.public_response_label",
  });
  const monthSpec = {
    ...frame(1060, 200, 64),
    transform: [{ calculate: "timeFormat(datum.received_month, '%b %Y') + ': ' + format(datum.complaint_count, ',') + ' complaints'", as: "readout" }],
    encoding: { x: { field: "received_month", type: "temporal", title: null, axis: { format: "%Y", grid: false, tickCount: "year" } } },
    layer: [
      { mark: { type: "line", color: C.accent, strokeWidth: 2 }, encoding: { y: { field: "complaint_count", type: "quantitative", title: "Complaints per month", axis: shortAxis() } } },
      {
        params: [{ name: "hover", select: { type: "point", on: "pointerover", clear: "pointerout", nearest: true, fields: ["received_month"] } }],
        mark: { type: "point", filled: true, color: C.accent },
        encoding: { y: { field: "complaint_count", type: "quantitative" }, size: { condition: { param: "hover", empty: false, value: 90 }, value: 0 } },
      },
      { transform: [{ filter: { param: "hover", empty: false } }], mark: { type: "rule", color: C.ref, strokeDash: [3, 3] } },
      ...readoutLayers("hover", 1000),
    ],
  };
  return (
    <>
      <h2 style={{ margin: "12px 0 0", fontSize: 20 }}>{name}</h2>
      <div className="cf-grid">
        <Card title="How Its Complaints Were Closed" loading={outcomes.loading}
              sub="Share of this company's complaints by outcome. Green = the consumer got relief; red = it never answered on time.">
          <ErrorNote error={outcomes.error} />
          <Chart spec={outcomeSpec} rows={withShare(outcomes.rows)} />
        </Card>
        <Card title="Its Public Responses" loading={pub.loading}
              sub="What the company chose to say publicly about its complaints (most companies say nothing).">
          <ErrorNote error={pub.error} />
          <Chart spec={pubSpec} rows={pub.rows.map((r) => ({ ...r, _share: r.complaint_count / pubTotal, _fill: C.neutral }))} />
        </Card>
        <Card wide title="Its Complaints per Month" loading={monthly.loading} note="November 2026 is left out: only its first two weeks are in the data.">
          <ErrorNote error={monthly.error} />
          <Chart spec={monthSpec} rows={monthly.rows} />
        </Card>
        <Card wide title="Its Top Issues" loading={issues.loading}>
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
  return (
    <PageShell current="companies" title="Companies"
      intro="Which companies draw the most complaints, how often their customers get relief, and who answers late. Pick a company in the Company menu to highlight it here and see its own breakdown below.">
      <div className="cf-grid">
        <Card wide title="Complaints vs. Relief Rate, Companies with 1,000+ Complaints" loading={scatter.loading}
              sub={picked.length
                ? `Each dot is one company (log scale for complaints). The company you picked, ${pickedName || picked.join(", ")}, is the large orange dot; the others are faded. This chart ignores the Company menu so every company stays on it for comparison.`
                : "Each dot is one company; the horizontal axis is on a log scale so small and huge companies both fit. Color = the product category most of its complaints are about. Pick a company in the Company menu to highlight it here."}
              note={PLACEHOLDER_NOTE}>
          <ErrorNote error={scatter.error} />
          <Chart spec={scatterSpec(picked.length > 0)} rows={scatterRows} />
        </Card>
        <Card wide title="Most-Complained-About Companies" loading={top.loading}
              sub="The 50 companies with the most complaints. Click a column header to sort. The company you pick in the Company menu is highlighted (this table ignores that menu so the others stay listed).">
          <ErrorNote error={top.error} />
          <DataTable sortable initialSort={{ key: "complaint_count", dir: "desc" }} rows={top.rows} pickedKey="company" picked={picked}
            columns={[["company", "Company", "company"], ["complaint_count", "Complaints", "int"], ["pct_timely", "On time", "pct"],
                      ["pct_late", "Late / none", "pct"], ["pct_relief", "Relief rate", "relief"], ["pct_monetary", "Money back", "pct"]]} />
        </Card>
        <Card wide title="Which Big Companies Respond on Time Least Often?" loading={slow.loading}
              sub="Companies with at least 1,000 complaints, slowest first. The company you pick in the Company menu is highlighted if it is on the list. With a small state or a short range of years this list can be short or empty."
              note={PLACEHOLDER_NOTE}>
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
