// Page 4: Geography. Queries: geography.malloy. Population: ../population.malloy. Shared pieces: shared/ui.jsx.
import React from "react";
import { PageShell, Card, ErrorNote, Chart, DataTable, useRows, usePicked, hBars, withFill, titleCase,
  frame, refLayers, C, usePeriod, nLine, fmtPct, fmtPts, fmtInt, fmtShort, CardChart, cardLayer } from "./shared/ui.jsx";
import { ReactBars, niceTicks } from "./shared/reactbars.jsx";

const pct0 = (x) => `${Math.round((x || 0) * 100)}%`;
const ordinal = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
// Rank of the picked state (1 = highest) on a field, or null.
function rankOf(rows, picked, key) {
  const me = picked && rows.find((r) => r.state === picked);
  if (!me || me[key] == null) return null;
  return { name: me.state_name || me.state, rank: rows.filter((r) => r[key] > me[key]).length + 1, of: rows.length };
}

const RELIEF_GREEN = "#1B7F5B";

// Relief rate by state as a dot chart: one dot per state on a ~20-45% axis, a dashed line for all
// states together, dots above that line in relief green and the others gray; the picked state is
// a larger accent-colored dot. The axis widens only if a state falls outside 20-45%.
function reliefDotSpec(height, domain) {
  return {
    ...frame(420, height, 44, 66, 12),
    layer: [
      {
        params: [{ name: "hover", select: { type: "point", on: "pointerover", clear: "pointerout", nearest: true, fields: ["state"] } }],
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
      cardLayer("hover"),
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
  const overall = (rows[0] && rows[0].overall_relief) || 0;     // pct_relief over all these states, from the query
  const height = Math.max(200, rows.length * 15);
  const period = usePeriod();
  const one = picked.length === 1 ? picked[0] : null;

  // Per-resident bars (React, with the hover card). "All places" = all their complaints over all their residents.
  const sumPop = rows.reduce((t, r) => t + (r.population || 0), 0);
  const allPer = sumPop ? (sumC * 100000) / sumPop : 0;
  const perMax = Math.max(1, ...rows.map((r) => r.per_100k || 0)) * 1.05;
  const perBars = [...rows].sort((a, b) => b.per_100k - a.per_100k).map((r) => ({
    key: r.state, label: r.state, value: r.per_100k, color: r._fill,
    card: [r.state_name || r.state, `**${fmtInt(r.per_100k)}** complaints per 100,000 residents`,
      `**${r.per_100k >= allPer ? "+" : "−"}${fmtInt(Math.abs(r.per_100k - allPer))}** vs. ${fmtInt(allPer)} for all ${rows.length} places`,
      `~${fmtInt(r.complaint_count)} complaints, ${fmtInt(r.population)} residents (2024)`],
  }));
  // Dot chart rows: green above the all-states rate, gray below; the picked state in the accent color.
  const pickedSet = new Set(picked);
  const dotRows = rows.map((r) => ({ ...r, _overall: overall, _picked: pickedSet.has(r.state) ? 1 : 0,
    card: [r.state_name || r.state, `**${fmtPct(r.pct_relief)}** got relief`, `**${fmtPts(r.pct_relief - overall)}** vs. ${fmtPct(overall)} for all states`,
      `~n = ${fmtInt(r.complaint_count)} complaints`].join("|"),
    _dot: pickedSet.has(r.state) ? C.accent : r.pct_relief > overall ? RELIEF_GREEN : "#9AA3AF" }));
  const rates = rows.map((r) => r.pct_relief).filter((x) => x != null);
  const lo = rates.length ? Math.min(...rates) : 0.2, hi = rates.length ? Math.max(...rates) : 0.45;
  const domain = [lo < 0.2 ? Math.floor((lo - 0.005) * 20) / 20 : 0.2,      // 20%, or lower in 5% steps if a state is below it
                  hi > 0.45 ? Math.ceil((hi + 0.005) * 20) / 20 : 0.45];   // 45%, or higher if a state is above it

  const perTop = [...rows].sort((a, b) => b.per_100k - a.per_100k)[0];
  const perRank = rankOf(rows, one, "per_100k");
  const perTitle = perRank ? `${perRank.name} ranks ${ordinal(perRank.rank)} of ${perRank.of} in complaints per resident`
    : perTop ? `${perTop.state_name || perTop.state} files the most complaints per resident` : "Complaints per resident";
  const reliefRank = rankOf(rows, one, "pct_relief");
  const reliefTitle = reliefRank ? `${reliefRank.name} ranks ${ordinal(reliefRank.rank)} of ${reliefRank.of} for relief`
    : rates.length > 1 ? `Relief ranges from ${pct0(lo)} to ${pct0(hi)} across states` : "Relief rate by state";

  const topRows = tops.rows.map((r) => {
    const t = (r.top_company && r.top_company[0]) || {};
    return { state: r.state, company: t.company, company_count: t.complaint_count, other_count: r.complaint_count,
             share: r.complaint_count ? t.complaint_count / r.complaint_count : null };
  });

  const leads = {};
  const places = new Set(rows.map((r) => r.state));        // the 50 states, DC and Puerto Rico
  const inPlaces = topRows.filter((r) => places.has(r.state));
  for (const r of inPlaces) if (r.company) leads[r.company] = (leads[r.company] || 0) + 1;
  const leader = Object.keys(leads).sort((a, b) => leads[b] - leads[a])[0];
  const topTitle = leader ? `${titleCase(leader)} leads in ${leads[leader]} states, more than any other company`
    : "Top company per state, after the bureaus";

  return (
    <PageShell current="geography" title="Geography"
      intro="Where complaints come from once you account for population, where consumers get relief most often, and which company leads each state once the three credit bureaus are set aside. These charts ignore the State menu so every state stays on them; the state you pick is highlighted.">
      <div className="cf-grid">
        <Card title={perTitle} loading={states.loading} note={POP_SOURCE}
              sub={`Complaints per 100,000 residents (2024 population), ${period}`}
              nline={nLine(sumC, period, "complaints in 50 states, DC and Puerto Rico")}>
          <ErrorNote error={states.error} />
          <ReactBars rows={perBars} max={perMax} ticks={niceTicks(perMax)} tickFormat={fmtShort} axisTitle="Complaints per 100,000 residents"
            labelWidth={36} rowHeight={15} barHeight={10} />
        </Card>
        <Card title={reliefTitle} loading={states.loading}
              sub={`Relief rate by state, ${period}`}
              nline={nLine(sumC, period, "complaints in 50 states, DC and Puerto Rico")}
              note="Relief = money back or a fix, out of finished complaints. Green dots are above the all-states rate (dashed line), gray dots below; the state you pick is the large orange dot.">
          <ErrorNote error={states.error} />
          <CardChart spec={reliefDotSpec(height, domain)} rows={dotRows} />
        </Card>
        <Card wide title={topTitle} loading={tops.loading}
              sub={`Top company per state, leaving out the three credit bureaus, ${period}`}
              nline={nLine(topRows.reduce((t, r) => t + (r.other_count || 0), 0), period, "complaints not about a credit bureau")}
              note="Equifax, Experian and TransUnion lead almost everywhere, so they are set aside to show who comes next. Share = that company's part of the state's other complaints.">
          <ErrorNote error={tops.error} />
          <DataTable sortable initialSort={{ key: "other_count", dir: "desc" }} rows={topRows} pickedKey="state" picked={picked}
            columns={[["state", "State", "text"], ["company", "Top company (not a credit bureau)", "company"], ["company_count", "Its complaints", "int"],
                      ["share", "Share", "pct"], ["other_count", "All non-bureau complaints", "int"]]} />
        </Card>
      </div>
    </PageShell>
  );
}
