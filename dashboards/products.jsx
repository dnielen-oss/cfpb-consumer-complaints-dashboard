// Page 3: Products & issues. Queries: products.malloy. Shared pieces: shared/ui.jsx.
import React from "react";
import { Given, useGiven, filters } from "@malloyyo/dashboard";
import { PageShell, Card, ErrorNote, Chart, DataTable, useRows, hBars } from "./shared/ui.jsx";

// Drill-down levels: each one is a query in products.malloy and a menu value (given) kept in the URL.
const LEVELS = [
  { query: "drill_products", key: "product", label: "Product", given: "DRILL_PRODUCT" },
  { query: "drill_subproducts", key: "subproduct_label", label: "Sub-product", given: "DRILL_SUBPRODUCT" },
  { query: "drill_issues", key: "issue_label", label: "Issue", given: "DRILL_ISSUE" },
  { query: "drill_subissues", key: "subissue_label", label: "Sub-issue", given: null },
];

function unwrap(v) {
  if (!v || typeof v !== "string") return "";
  try { return (filters.values(v) || [v])[0]; } catch { return v; }
}

function Drill({ givens }) {
  const g = [useGiven("DRILL_PRODUCT"), useGiven("DRILL_SUBPRODUCT"), useGiven("DRILL_ISSUE")];
  const path = g.map((x) => unwrap(x.value));
  const depth = path[0] ? (path[1] ? (path[2] ? 3 : 2) : 1) : 0;
  const level = LEVELS[depth];
  const data = useRows(level.query, givens);
  const total = data.rows.reduce((t, r) => t + r.complaint_count, 0) || 1;
  const rows = data.rows.map((r) => ({ ...r, _share: r.complaint_count / total }));
  // Going up clears the deeper levels; clicking a row goes one level down.
  const goTo = (d) => { for (let i = d; i < 3; i++) g[i].set(""); };
  const pick = (row) => { if (depth < 3) g[depth].set(filters.oneOf(row[level.key])); };
  return (
    <Card wide title="Drill Down: Product → Sub-Product → Issue → Sub-Issue" loading={data.loading}
          note={'The CFPB renamed its products and issues over time, so similar names are older and newer labels for the same thing: for example "Credit reporting" (Oct 2012 – Apr 2017), "Credit reporting, credit repair services, or other personal consumer reports" (Apr 2017 – Aug 2023) and "Credit reporting or other personal consumer reports" (since Aug 2023).'}
          sub={depth < 3 ? `Click a row to see its ${LEVELS[depth + 1].label.toLowerCase()}s. Click a step in the path to go back up.` : "The deepest level. Click a step in the path to go back up."}>
      <div className="cf-crumbs">
        <button onClick={() => goTo(0)}>All products</button>
        {path.slice(0, depth).map((p, i) => (
          <React.Fragment key={i}><span>›</span>{i < depth - 1 ? <button onClick={() => goTo(i + 1)}>{p}</button> : <strong>{p}</strong>}</React.Fragment>
        ))}
      </div>
      <ErrorNote error={data.error} />
      <DataTable rows={rows} onRowClick={depth < 3 ? pick : undefined}
        columns={[[level.key, level.label, "text"], ["complaint_count", "Complaints", "int"], ["_share", "Share", "pct"],
                  ["pct_late", "Late / none", "pct"], ["pct_relief", "Relief rate", "relief"]]} />
    </Card>
  );
}

const reliefSpec = hBars({
  category: "issue_label", value: "pct_relief", valueTitle: "Relief rate", valueFormat: ".0%",
  // Wide label column so full issue names fit (the longest is about 80 characters).
  width: 640, height: 420, labelSpace: 480, labelLimit: 470, size: 16, ref: "overall_relief", refLabel: "All these complaints:",
  readout: "datum.issue_label + '|' + format(datum.pct_relief, '.1%') + ' got relief, out of ' + format(datum.complaint_count, ',') + ' complaints'",
});

export default function Dashboard({ givens }) {
  const relief = useRows("relief_by_issue", givens);
  return (
    <PageShell current="products" title="Products & Issues"
      intro="What people complain about, from the broad product down to the specific sub-issue, and which issues end in relief most often. Credit reporting is so large that it can hide everything else: use the switch in the filter bar to leave it out."
      extraFilters={<Given name="EXCLUDE_CREDIT" />}>
      <div className="cf-grid">
        <Drill givens={givens} />
        <Card wide title="Relief Rate for the 15 Most Common Issues" loading={relief.loading}
              sub="Share of complaints closed with monetary or non-monetary relief. The dashed line is the relief rate of all complaints shown (same menus, and the product / sub-product picked in the drill-down, if any).">
          <ErrorNote error={relief.error} />
          <Chart spec={reliefSpec} rows={relief.rows.map((r) => ({ ...r, _fill: "#5B6B82" }))} />
        </Card>
      </div>
    </PageShell>
  );
}
