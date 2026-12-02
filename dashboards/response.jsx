// Page 5: Response & resolution. Queries: response.malloy. Shared pieces: shared/ui.jsx.
import React from "react";
import { PageShell, Card, ErrorNote, Chart, DataTable, useRows, hBars, frame, readoutLayers,
  outcomeScale, OUTCOMES, C } from "./shared/ui.jsx";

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
        <Card title="How Long Until the Company Gets the Complaint?" loading={days.loading}
              sub="Days from the CFPB receiving a complaint to sending it to the company. Almost all go out the same day.">
          <ErrorNote error={days.error} />
          <Chart spec={daysSpec} rows={days.rows.map((r) => ({ ...r, _fill: C.neutral }))} />
        </Card>
        <Card title="Does How You File Affect Your Chance of Relief?" loading={channels.loading}
              sub="Relief rate by how the complaint was sent in. The dashed line is all channels together.">
          <ErrorNote error={channels.error} />
          <Chart spec={channelSpec} rows={channels.rows.map((r) => ({ ...r, _fill: C.neutral }))} />
        </Card>
        <Card wide title="How Complaints Were Closed, by Year" loading={outcomes.loading}
              sub="Each bar is one year = 100%. Greens = the consumer got relief; gray = closed with an explanation; amber = still in progress; red = the company never answered on time."
              note={`*2026 runs through November 14, and many of its complaints are still "In progress". "Relief (older code)" is the CFPB's "Closed with relief" code, used until May 2012. "Other / older codes" = "Closed" and "Closed without relief" (used until 2017) plus 21 complaints with no code.`}>
          <ErrorNote error={outcomes.error} />
          <Chart spec={outcomeYearSpec} rows={outcomeRows} />
        </Card>
        <Card wide title="Older Americans and Servicemembers vs. Everyone Else" loading={groups.loading}
              sub="The CFPB's consumer tags: Older American = 62 or older; Servicemember = active duty, veterans and their families. Tagged consumers get relief less often, but get money back several times as often as others.">
          <ErrorNote error={groups.error} />
          <DataTable rows={groups.rows}
            columns={[["consumer_group", "Group", "text"], ["complaint_count", "Complaints", "int"], ["pct_relief", "Relief rate", "relief"],
                      ["pct_monetary", "Money back", "pct"], ["pct_late", "Late / none", "pct"], ["pct_public_response", "Public reply", "pct"]]} />
        </Card>
      </div>
    </PageShell>
  );
}
