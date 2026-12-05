// Page 3: Products & issues. Queries: products.malloy. Shared pieces: shared/ui.jsx.
import React from "react";
import { Given, useGiven, filters } from "@malloyyo/dashboard";
import { PageShell, Card, ErrorNote, DataTable, useRows, usePeriod, nLine, fmtPct, fmtPts, fmtInt } from "./shared/ui.jsx";
import { ReactBars, niceTicks } from "./shared/reactbars.jsx";

const pct0 = (x) => `${Math.round((x || 0) * 100)}%`;
// Long CFPB names are cut at the first comma or " or " for titles ("Credit reporting or other
// personal consumer reports" -> "Credit reporting"); tables and hover cards keep the full name.
function short(name) {
  const s = String(name || "");
  if (s.length <= 40) return s;
  const cut = s.search(/,| or /);
  return cut > 0 ? s.slice(0, cut) : s;
}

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
  const period = usePeriod();
  const top = data.rows[0];
  // Top level: the CFPB used several names for the same product over the years, so names that share
  // a short form ("Credit reporting", "Credit reporting, credit repair services, ...", "Credit
  // reporting or other ...") are added up for the title, as the five categories on Overview do.
  const groups = {};
  if (depth === 0) for (const r of data.rows) {
    const k = short(r.product);
    groups[k] = groups[k] || { n: 0, names: 0 };
    groups[k].n += r.complaint_count; groups[k].names += 1;
  }
  const lead = Object.entries(groups).sort((a, b) => b[1].n - a[1].n)[0];
  const title = !top ? "Complaints by " + level.label.toLowerCase()
    : depth === 0 && lead ? `${lead[0]} makes up ${pct0(lead[1].n / total)} of complaints${lead[1].names > 1 ? `, under ${lead[1].names} CFPB names` : ""}`
    : `${short(top[level.key])} leads with ${pct0(top.complaint_count / total)} of these complaints`;
  // Going up clears the deeper levels; clicking a row goes one level down.
  const goTo = (d) => { for (let i = d; i < 3; i++) g[i].set(""); };
  const pick = (row) => { if (depth < 3) g[depth].set(filters.oneOf(row[level.key])); };
  return (
    <Card wide title={title} loading={data.loading}
          sub={`Complaints by ${depth ? level.label.toLowerCase() + " in " + path[depth - 1] : "CFPB product name (older and newer names listed separately)"}, ${period}`}
          nline={nLine(data.rows.reduce((t, r) => t + r.complaint_count, 0), period, depth ? `complaints in these ${data.rows.length} rows` : "complaints")}
          note={(depth < 3 ? `Click a row to see its ${LEVELS[depth + 1].label.toLowerCase()}s. Click a step in the path to go back up. ` : "The deepest level. Click a step in the path to go back up. ")
            + 'The CFPB renamed its products and issues over time, so similar names are older and newer labels for the same thing: for example "Credit reporting" (Oct 2012 – Apr 2017), "Credit reporting, credit repair services, or other personal consumer reports" (Apr 2017 – Aug 2023) and "Credit reporting or other personal consumer reports" (since Aug 2023).'}>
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

// Relief rate for the 15 most common issues, as React bars with the hover card. overall_relief
// (all(pct_relief) in the query) is the dashed line and the "vs." in the card.
function reliefBars(rows) {
  return [...rows].sort((a, b) => (b.pct_relief || 0) - (a.pct_relief || 0)).map((r) => ({
    key: r.issue_label, label: r.issue_label, value: r.pct_relief, color: "#5B6B82", valueLabel: fmtPct(r.pct_relief),
    card: [r.issue_label, `**${fmtPct(r.pct_relief)}** got relief`,
      `**${fmtPts(r.pct_relief - r.overall_relief)}** vs. ${fmtPct(r.overall_relief)} for all these complaints`,
      `~n = ${fmtInt(r.complaint_count)} complaints`],
  }));
}

export default function Dashboard({ givens }) {
  const relief = useRows("relief_by_issue", givens);
  const period = usePeriod();
  const rates = relief.rows.map((r) => r.pct_relief).filter((x) => x != null);
  const reliefTitle = rates.length > 1 ? `Relief ranges from ${pct0(Math.min(...rates))} to ${pct0(Math.max(...rates))} across common issues`
    : "Relief rate by issue";
  return (
    <PageShell current="products" title="Products & Issues"
      intro="What people complain about, from the broad product down to the specific sub-issue, and which issues end in relief most often. Credit reporting is so large that it can hide everything else: use the switch in the filter bar to leave it out."
      extraFilters={<Given name="EXCLUDE_CREDIT" />}>
      <div className="cf-grid">
        <Drill givens={givens} />
        <Card wide title={reliefTitle} loading={relief.loading}
              sub={`Relief rate for the 15 most common issues, ${period}`}
              nline={nLine(relief.rows.reduce((t, r) => t + r.complaint_count, 0), period, "complaints in these 15 issues")}
              note="Relief = money back or a fix, out of finished complaints (still-open ones are left out). The dashed line is the relief rate of all complaints shown (same menus, and the product / sub-product picked in the drill-down, if any).">
          <ErrorNote error={relief.error} />
          {relief.rows.length > 0 && (() => {
            const top = Math.max(...relief.rows.map((r) => r.pct_relief || 0)) * 1.15;
            const overall = relief.rows[0].overall_relief;
            return <ReactBars rows={reliefBars(relief.rows)} max={top} ticks={niceTicks(top)} tickFormat={(t) => `${Math.round(t * 100)}%`}
              axisTitle="Relief rate" refValue={overall} refLabel={`All these complaints: ${fmtPct(overall)}`}
              labelWidth={470} rowHeight={30} barHeight={18} />;
          })()}
        </Card>
      </div>
    </PageShell>
  );
}
