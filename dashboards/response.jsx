// Page 5: Response & resolution. Queries: response.malloy. Shared pieces: shared/ui.jsx.
import React from "react";
import { PageShell, Card, ErrorNote, Chart, DataTable, useRows, hBars, frame, readoutLayers,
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

const daysSpec = hBars({
  category: "days_to_company_bucket", value: "share", valueTitle: "Share of complaints", valueFormat: ".0%",
  width: 320, height: 170, labelSpace: 130, size: 20, sort: null,
  readout: "datum.days_to_company_bucket + ': ' + format(datum.share, '.1%') + '|' + format(datum.complaint_count, ',') + ' complaints'",
});

const channelSpec = hBars({
  category: "channel_group", value: "pct_relief", valueTitle: "Relief rate", valueFormat: ".0%",
  width: 320, height: 140, labelSpace: 130, size: 22, ref: "overall_relief", refLabel: "All channels:", domain: [0, 0.5],
  readout: "datum.channel_group + ': ' + format(datum.pct_relief, '.1%') + ' got relief|out of ' + format(datum.complaint_count, ',') + ' complaints'",
});

// How complaints were closed, by year, as 100% stacked bars.
const outcomeYearSpec = {
  ...frame(1000, 280, 60, 96),
  transform: [{ calculate: "datum.year_label + ' · ' + datum.outcome_group + ': ' + format(datum._share, '.1%') + '|' + format(datum.complaint_count, ',') + ' complaints'", as: "readout" }],
  layer: [
    {
      params: [{ name: "hover", select: { type: "point", on: "pointerover", clear: "pointerout", fields: ["year_label", "outcome_group"] } }],
      mark: { type: "bar", cursor: "pointer" },
      encoding: {
        x: { field: "year_label", type: "ordinal", title: null, axis: { labelAngle: 0 } },
        y: { field: "complaint_count", type: "quantitative", stack: "normalize", title: "Share of the year's complaints", axis: { format: ".0%" } },
        color: { field: "outcome_group", type: "nominal", scale: outcomeScale, legend: { title: null, columns: 4 } },
        order: { field: "_order" },
        opacity: { condition: { param: "hover", empty: true, value: 1 }, value: 0.45 },
      },
    },
    ...readoutLayers("hover", 1000),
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
  }));

  return (
    <PageShell current="response" title="Response & Resolution"
      intro="What happens after a complaint is filed: how fast the CFPB sends it to the company, how it ends, and whether some consumers get relief more often than others.">
      <div className="cf-grid">
        <Card title={daysTitle(days.rows)} loading={days.loading}
              sub={`Days from the CFPB receiving a complaint to sending it on, ${period}`}
              nline={nLine(sum(days.rows), period)}>
          <ErrorNote error={days.error} />
          <Chart spec={daysSpec} rows={days.rows.map((r) => ({ ...r, _fill: C.neutral }))} />
        </Card>
        <Card title={channelTitle(channels.rows)} loading={channels.loading}
              sub={`Relief rate by how the complaint was filed, ${period}`}
              nline={nLine(sum(channels.rows), period)}
              note="Relief = money back or a fix, out of finished complaints. The dashed line is all channels together.">
          <ErrorNote error={channels.error} />
          <Chart spec={channelSpec} rows={channels.rows.map((r) => ({ ...r, _fill: C.neutral }))} />
        </Card>
        <Card wide title={outcomeTitle(outcomes.rows)} loading={outcomes.loading}
              sub={`How complaints were closed, share of each year's complaints, ${period}`}
              nline={nLine(sum(outcomes.rows), period)}
              note={`The title counts finished complaints only (still-open ones left out), full years 2012–2025. Greens = the consumer got relief (money back or a fix); gray = closed with an explanation only; amber = still open; red = the company never answered on time. *2026 runs through November 14, and many of its complaints are still "In progress". "Relief (older code)" is the CFPB's "Closed with relief" code, used until May 2012. "Other / older codes" = "Closed" and "Closed without relief" (used until 2017) plus 21 complaints with no code.`}>
          <ErrorNote error={outcomes.error} />
          <Chart spec={outcomeYearSpec} rows={outcomeRows} />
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
