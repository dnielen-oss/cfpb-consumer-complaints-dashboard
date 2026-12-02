// Page 4: Geography. Queries: geography.malloy. Population: ../population.malloy. Shared pieces: shared/ui.jsx.
import React from "react";
import { PageShell, Card, ErrorNote, Chart, DataTable, useRows, usePicked, hBars, withFill, titleCase,
  frame, readoutLayers, refLayers, C } from "./shared/ui.jsx";

const RELIEF_GREEN = "#1B7F5B";

// Relief rate by state as a dot chart: one dot per state on a ~20-45% axis, a dashed line for all
// states together, dots above that line in relief green and the others gray; the picked state is
// a larger accent-colored dot. The axis widens only if a state falls outside 20-45%.
function reliefDotSpec(height, domain) {
  return {
    ...frame(420, height, 44, 66),
    transform: [{ calculate: "datum.state_name + ': ' + format(datum.pct_relief, '.1%') + ' got relief|out of ' + format(datum.complaint_count, ',') + ' complaints'", as: "readout" }],
    layer: [
      {
        params: [{ name: "hover", select: { type: "point", on: "pointerover", clear: "pointerout", fields: ["state"] } }],
        mark: { type: "circle", cursor: "pointer", opacity: 1 },
        encoding: {
          y: { field: "state", type: "nominal", sort: "-x", title: null, axis: { grid: true, gridColor: "#F0F2F5", domain: false, ticks: false } },
          x: { field: "pct_relief", type: "quantitative", title: "Relief rate", scale: { domain, nice: false, zero: false },
               axis: { format: ".0%", titleAnchor: "start", tickCount: 6 } },
          color: { field: "_dot", type: "nominal", scale: null, legend: null },
          size: { condition: { test: "datum._picked", value: 180 }, value: 60 },
          order: { field: "_picked", type: "quantitative" },
          stroke: { condition: { param: "hover", empty: false, value: C.text }, value: null },
        },
      },
      ...refLayers("_overall", "All states:", height),
      ...readoutLayers("hover", 420),
    ],
  };
}

const POP_SOURCE = (
  <>
    Population: U.S. Census Bureau, Population Estimates Program, Vintage 2024 (resident population on July 1, 2024),{" "}
    <a href="https://www2.census.gov/programs-surveys/popest/datasets/2020-2024/state/totals/" target="_blank" rel="noreferrer">NST-EST2024-ALLDATA</a>.
    Covers the 50 states, DC and Puerto Rico; complaints from other territories and military addresses are left out of the per-resident numbers.
  </>
);

export default function Dashboard({ givens }) {
  const picked = usePicked("STATE");
  const states = useRows("state_rates", givens);
  const tops = useRows("top_company_by_state", givens);

  const rows = withFill(states.rows, "state", picked);
  const sumC = rows.reduce((t, r) => t + r.complaint_count, 0);
  const overall = sumC ? rows.reduce((t, r) => t + r.pct_relief * r.complaint_count, 0) / sumC : 0;
  const height = Math.max(200, rows.length * 15);

  const perResidentSpec = hBars({
    category: "state", value: "per_100k", valueTitle: "Complaints per 100,000 residents", valueFormat: "short",
    width: 420, height, labelSpace: 44, size: 10,
    readout: "datum.state_name + ': ' + format(datum.per_100k, ',.0f') + ' per 100,000|' + format(datum.complaint_count, ',') + ' complaints, ' + format(datum.population, ',') + ' residents'",
  });
  // Dot chart rows: green above the all-states rate, gray below; the picked state in the accent color.
  const pickedSet = new Set(picked);
  const dotRows = rows.map((r) => ({ ...r, _overall: overall, _picked: pickedSet.has(r.state) ? 1 : 0,
    _dot: pickedSet.has(r.state) ? C.accent : r.pct_relief > overall ? RELIEF_GREEN : "#9AA3AF" }));
  const rates = rows.map((r) => r.pct_relief).filter((x) => x != null);
  const lo = rates.length ? Math.min(...rates) : 0.2, hi = rates.length ? Math.max(...rates) : 0.45;
  const domain = [lo < 0.2 ? Math.floor((lo - 0.005) * 20) / 20 : 0.2,      // 20%, or lower in 5% steps if a state is below it
                  hi > 0.45 ? Math.ceil((hi + 0.005) * 20) / 20 : 0.45];   // 45%, or higher if a state is above it

  const topRows = tops.rows.map((r) => {
    const t = (r.top_company && r.top_company[0]) || {};
    return { state: r.state, company: t.company, company_count: t.complaint_count, other_count: r.complaint_count,
             share: r.complaint_count ? t.complaint_count / r.complaint_count : null };
  });

  return (
    <PageShell current="geography" title="Geography"
      intro="Where complaints come from once you account for population, where consumers get relief most often, and which company leads each state once the three credit bureaus are set aside. These charts ignore the State menu so every state stays on them; the state you pick is highlighted.">
      <div className="cf-grid">
        <Card title="Complaints per 100,000 Residents" loading={states.loading} note={POP_SOURCE}
              sub="All complaints in the menu choices, divided by the state's 2024 population. Hover a bar for the counts.">
          <ErrorNote error={states.error} />
          <Chart spec={perResidentSpec} rows={rows} />
        </Card>
        <Card title="Relief Rate by State" loading={states.loading}
              sub="Share of each state's complaints closed with monetary or non-monetary relief. Green dots are above the all-states rate (dashed line), gray dots below; the state you pick is the large orange dot.">
          <ErrorNote error={states.error} />
          <Chart spec={reliefDotSpec(height, domain)} rows={dotRows} />
        </Card>
        <Card wide title="Top Company per State, Leaving Out the Three Credit Bureaus" loading={tops.loading}
              sub="Equifax, Experian and TransUnion lead almost everywhere, so they are set aside to show who comes next. Share = that company's part of the state's other complaints.">
          <ErrorNote error={tops.error} />
          <DataTable sortable initialSort={{ key: "other_count", dir: "desc" }} rows={topRows} pickedKey="state" picked={picked}
            columns={[["state", "State", "text"], ["company", "Top company (not a credit bureau)", "company"], ["company_count", "Its complaints", "int"],
                      ["share", "Share", "pct"], ["other_count", "All non-bureau complaints", "int"]]} />
        </Card>
      </div>
    </PageShell>
  );
}
