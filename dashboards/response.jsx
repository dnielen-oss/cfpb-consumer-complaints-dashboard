// Page 5: Response & resolution. Queries: response.malloy. Shared pieces: shared/ui.jsx.
import React from "react";
import { ReactBars, niceTicks } from "./shared/reactbars.jsx";
import { PageShell, Card, ErrorNote, DataTable, useRows, frame, CardChart, cardLayer, fmtPct, fmtPts, fmtInt,
  outcomeScale, OUTCOMES, C, usePeriod, nLine } from "./shared/ui.jsx";

const pct0 = (x) => `${Math.round((x || 0) * 100)}%`;
const sum = (rows) => rows.reduce((t, r) => t + (r.complaint_count || 0), 0);
const RELIEF = new Set(["Monetary relief", "Non-monetary relief", "Relief (older code)"]);
const LAST_FULL_YEAR = 2025;            // 2026 runs only to mid-November

function daysTitle(rows) {
  const same = rows.find((r) => r.days_to_company_bucket === "Same day");
  if (!rows.length) return "Days until the company gets the complaint";
  return same && same.share >= 0.5 ? `${pct0(same.share)} of complaints reach the company the same day`
    : `Only ${pct0(same ? same.share : 0)} of complaints reach the company the same day`;
}

function channelTitle(rows) {
  const web = rows.find((r) => r.channel_group === "Digital (Web/App)"), phone = rows.find((r) => r.channel_group === "Phone & Mail");
  if (!web || !phone || web.pct_relief == null || phone.pct_relief == null) return "Relief rate by how the complaint was filed";
  const d = web.pct_relief - phone.pct_relief;
  if (Math.abs(d) < 0.01) return "Filing online or by phone gives the same relief rate";
  return `Filing online gets relief ${d > 0 ? "more" : "less"} often than phone or mail (${pct0(web.pct_relief)} vs. ${pct0(phone.pct_relief)})`;
}

// Relief among finished complaints (leaving out "In progress"), first full year vs. last full year shown.
function outcomeTitle(rows) {
  const by = {};
  for (const r of rows) {
    if (r.received_year > LAST_FULL_YEAR || r.outcome_group === "In progress") continue;
    const y = (by[r.received_year] = by[r.received_year] || { done: 0, relief: 0 });
    y.done += r.complaint_count;
    if (RELIEF.has(r.outcome_group)) y.relief += r.complaint_count;
  }
  const years = Object.keys(by).map(Number).filter((y) => y >= 2012 && by[y].done).sort();   // 2011 has only December
  if (years.length < 2) return "How complaints were closed, by year";
  const a = years[0], b = years[years.length - 1];
  const ra = by[a].relief / by[a].done, rb = by[b].relief / by[b].done;
  if (Math.abs(rb - ra) < 0.02) return `Relief held near ${pct0(rb)} from ${a} to ${b}`;
  return `Relief ${rb > ra ? "grew" : "fell"} from ${pct0(ra)} in ${a} to ${pct0(rb)} in ${b}`;
}

function groupTitle(rows) {
  const old = rows.find((r) => r.consumer_group === "Older American"), rest = rows.find((r) => r.consumer_group === "All others");
  if (!old || !rest || old.pct_relief == null || rest.pct_relief == null) return "Older Americans and servicemembers vs. everyone else";
  const relief = old.pct_relief < rest.pct_relief ? "less" : "more";
  const money = old.pct_monetary > rest.pct_monetary ? "more" : "less";
  return relief !== money ? `Older consumers get relief ${relief} often, money back ${money} often`
    : `Older consumers get relief and money back ${relief} often`;
}

// Plain words for the outcome codes, used in the year chart's legend and hover card.
const OUTCOME_WORDS = {
  "Monetary relief": "Money back", "Non-monetary relief": "A fix", "Relief (older code)": "Relief (older code)",
  "Closed with explanation": "Explanation only", "In progress": "Still open", "Untimely / no response": "Late or no response",
  "Other / older codes": "Other / older codes",
};
const SHARE_TICKS = [0, 0.25, 0.5, 0.75, 1];
const pctTick = (t) => `${Math.round(t * 100)}%`;

// Days to the company: buckets in their own order (same day first), as React bars with the hover card.
function dayBars(rows) {
  const total = rows.reduce((t, r) => t + r.complaint_count, 0);
  return rows.map((r) => ({ key: r.days_to_company_bucket, label: r.days_to_company_bucket, value: r.share, color: C.neutral,
    valueLabel: fmtPct(r.share),
    card: [r.days_to_company_bucket, `**${fmtPct(r.share)}** of complaints`, `~${fmtInt(r.complaint_count)} of ${fmtInt(total)} complaints`] }));
}

// Relief by filing channel, with overall_relief (all(pct_relief) in the query) as the dashed line.
function channelBars(rows) {
  return [...rows].sort((a, b) => (b.pct_relief || 0) - (a.pct_relief || 0)).map((r) => ({
    key: r.channel_group, label: r.channel_group, value: r.pct_relief, color: C.neutral, valueLabel: fmtPct(r.pct_relief),
    card: [r.channel_group, `**${fmtPct(r.pct_relief)}** got relief`, `**${fmtPts(r.pct_relief - r.overall_relief)}** vs. ${fmtPct(r.overall_relief)} for all channels`,
      `~n = ${fmtInt(r.complaint_count)} complaints`] }));
}

// How complaints were closed, by year, as 100% stacked bars.
const outcomeYearSpec = {
  ...frame(1000, 280, 60, 96, 12),
  layer: [
    {
      params: [{ name: "hover", select: { type: "point", on: "pointerover", clear: "pointerout", fields: ["year_label", "outcome_group"] } }],
      mark: { type: "bar", cursor: "pointer" },
      encoding: {
        x: { field: "year_label", type: "ordinal", title: null, axis: { labelAngle: 0 } },
        y: { field: "complaint_count", type: "quantitative", stack: "normalize", title: "Share of the year's complaints", axis: { format: ".0%" } },
        // Same colors as outcomeScale, keyed by the plain words so the legend reads "Money back", "A fix", ...
        color: { field: "_outcome", type: "nominal", legend: { title: null, columns: 4 },
                 scale: { domain: outcomeScale.domain.map((o) => OUTCOME_WORDS[o] || o), range: outcomeScale.range } },
        order: { field: "_order" },
        opacity: { condition: { param: "hover", empty: true, value: 1 }, value: 0.45 },
      },
    },
    cardLayer("hover"),
  ],
};

export default function Dashboard({ givens }) {
  const days = useRows("days_to_company", givens);
  const outcomes = useRows("outcomes_by_year", givens);
  const channels = useRows("channel_relief", givens);
  const groups = useRows("consumer_groups", givens);
  const period = usePeriod();

  const yearTotals = {};
  for (const r of outcomes.rows) yearTotals[r.received_year] = (yearTotals[r.received_year] || 0) + r.complaint_count;
  const outcomeRows = outcomes.rows.map((r) => ({
    ...r, year_label: r.received_year === 2026 ? "2026*" : String(r.received_year),
    _order: OUTCOMES.indexOf(r.outcome_group), _share: r.complaint_count / yearTotals[r.received_year],
    _outcome: OUTCOME_WORDS[r.outcome_group] || r.outcome_group,
    card: [`${r.received_year === 2026 ? "2026 (to Nov 14)" : r.received_year} · ${OUTCOME_WORDS[r.outcome_group] || r.outcome_group}`,
      `**${fmtPct(r.complaint_count / yearTotals[r.received_year])}** of the year's complaints`,
      `~${fmtInt(r.complaint_count)} of ${fmtInt(yearTotals[r.received_year])} complaints`].join("|"),
  }));

  return (
    <PageShell current="response" title="Response & Resolution"
      intro="What happens after a complaint is filed: how fast the CFPB sends it to the company, how it ends, and whether some consumers get relief more often than others.">
      <div className="cf-grid">
        <Card title={daysTitle(days.rows)} loading={days.loading}
              sub={`Days from the CFPB receiving a complaint to sending it on, ${period}`}
              nline={nLine(sum(days.rows), period)}>
          <ErrorNote error={days.error} />
          <ReactBars rows={dayBars(days.rows)} max={1} ticks={SHARE_TICKS} tickFormat={pctTick} axisTitle="Share of complaints"
            labelWidth={130} rowHeight={34} barHeight={20} />
        </Card>
        <Card title={channelTitle(channels.rows)} loading={channels.loading}
              sub={`Relief rate by how the complaint was filed, ${period}`}
              nline={nLine(sum(channels.rows), period)}
              note="Relief = money back or a fix, out of finished complaints. The dashed line is all channels together.">
          <ErrorNote error={channels.error} />
          {channels.rows.length > 0 && <ReactBars rows={channelBars(channels.rows)} max={Math.max(0.5, ...channels.rows.map((r) => (r.pct_relief || 0) * 1.15))}
            ticks={niceTicks(Math.max(0.5, ...channels.rows.map((r) => (r.pct_relief || 0) * 1.15)))} tickFormat={pctTick}
            axisTitle="Relief rate" refValue={channels.rows[0].overall_relief} refLabel={`All channels: ${fmtPct(channels.rows[0].overall_relief)}`}
            labelWidth={130} rowHeight={40} barHeight={22} />}
        </Card>
        <Card wide title={outcomeTitle(outcomes.rows)} loading={outcomes.loading}
              sub={`How complaints were closed, share of each year's complaints, ${period}`}
              nline={nLine(sum(outcomes.rows), period)}
              note={`The title counts finished complaints only (still-open ones left out), full years 2012–2025. Greens = the consumer got relief (money back or a fix); gray = closed with an explanation only; amber = still open; red = the company never answered on time. *2026 runs through November 14, and many of its complaints are still "In progress". "Relief (older code)" is the CFPB's "Closed with relief" code, used until May 2012. "Other / older codes" = "Closed" and "Closed without relief" (used until 2017) plus 21 complaints with no code.`}>
          <ErrorNote error={outcomes.error} />
          <CardChart spec={outcomeYearSpec} rows={outcomeRows} />
        </Card>
        <Card wide title={groupTitle(groups.rows)} loading={groups.loading}
              sub={`Relief, money back, late answers and public replies by consumer group, ${period}`}
              nline={nLine(sum(groups.rows), period)}
              note="The CFPB's consumer tags: Older American = 62 or older; Servicemember = active duty, veterans and their families. Relief and money back are out of finished complaints.">
          <ErrorNote error={groups.error} />
          <DataTable rows={groups.rows}
            columns={[["consumer_group", "Group", "text"], ["complaint_count", "Complaints", "int"], ["pct_relief", "Relief rate", "relief"],
                      ["pct_monetary", "Money back", "pct"], ["pct_late", "Late / none", "pct"], ["pct_public_response", "Public reply", "pct"]]} />
        </Card>
      </div>
    </PageShell>
  );
}
