// Page 1: Overview. Queries: overview.malloy. Shared pieces: shared/ui.jsx.
import React from "react";
import { PageShell, Card, Kpi, ErrorNote, Chart, useRows, hBars, frame, readoutLayers,
  productScale, PRODUCTS, C, fmtShort, fmtPct, monthLabel, shortAxis, usePeriod, sentence, nLine } from "./shared/ui.jsx";

// Last 12 complete months vs the 12 before, within the menu choices.
function compare(months, fn) {
  if (months.length < 24) return null;
  const sum = (rows, k) => rows.reduce((t, r) => t + (Number(r[k]) || 0), 0);
  const a = months.slice(-12), b = months.slice(-24, -12);
  return fn(a, b, sum);
}
const pctChange = (now, before) => {
  if (!before) return null;
  const d = (now - before) / before, r = Math.round(d * 1000) / 10;
  return { dir: Math.sign(r), text: (r > 0 ? "+" : r < 0 ? "-" : "") + Math.abs(r).toFixed(1) + "%" };
};
const ppChange = (now, before) => {
  const r = Math.round((now - before) * 1000) / 10;
  return { dir: Math.sign(r), text: (r > 0 ? "+" : r < 0 ? "-" : "") + Math.abs(r).toFixed(1) + " pts" };
};

function Kpis({ givens }) {
  const total = useRows("overview", givens);
  const monthly = useRows("kpi_by_month", givens);
  const t = total.rows[0] || {};
  const m = monthly.rows;
  const spark = (fn, rows = m) => rows.slice(-36).map(fn);
  // Relief and public responses are only known once a complaint is closed. The latest months still
  // have many open complaints (e.g. 14% of Sep 2026 and 49% of Oct 2026), and the ones already closed
  // are the quick, mostly explanation-only ones, so those months would show a drop that is only
  // timing. Leave out the trailing months where more than 5% are still open.
  let k = m.length;
  while (k > 0 && m[k - 1].complaint_count && m[k - 1].finished_count / m[k - 1].complaint_count < 0.95) k--;
  const settled = m.slice(0, k), recent = m.slice(k);
  const openNote = recent.length
    ? `Relief and public response leave out ${recent.length === 1 ? monthLabel(recent[0].received_month)
        : `${monthLabel(recent[0].received_month)} – ${monthLabel(recent[recent.length - 1].received_month)}`}: `
      + recent.map((r) => `${Math.round((1 - r.finished_count / r.complaint_count) * 100)}%`).join(" and ")
      + ` of ${recent.length === 1 ? "that month's" : "those months'"} complaints are still open.`
    : "";
  const rate = (k) => (r) => (r.complaint_count ? r[k] / r.complaint_count : null);
  const ratio = (k, of = "complaint_count") => (a, b, sum) => ppChange(sum(a, k) / sum(a, of), sum(b, k) / sum(b, of));
  const loading = total.loading || monthly.loading;
  return (
    <div className="cf-kpis">
      <ErrorNote error={total.error || monthly.error} />
      <Kpi label="Complaints" value={fmtShort(t.complaint_count)} loading={loading}
           series={spark((r) => r.complaint_count)} deltaGoodWhenUp={false}
           delta={compare(m, (a, b, sum) => pctChange(sum(a, "complaint_count"), sum(b, "complaint_count")))} />
      <Kpi label="Late or no response" value={fmtShort(t.late_count)} extra={fmtPct(t.pct_late)} loading={loading}
           series={spark(rate("late_count"))} deltaGoodWhenUp={false} delta={compare(m, ratio("late_count"))} />
      <Kpi label="Relief rate" value={fmtPct(t.pct_relief)} loading={loading}
           series={spark((r) => r.pct_relief, settled)} deltaGoodWhenUp={true} delta={compare(settled, ratio("relief_count", "finished_count"))} />
      <Kpi label="Public response" value={fmtPct(t.pct_public_response)} loading={loading}
           series={spark(rate("public_response_count"), settled)} deltaGoodWhenUp={true} delta={compare(settled, ratio("public_response_count"))} />
      <p className="cf-note" style={{ gridColumn: "1 / -1", margin: 0 }}>
        Sparklines: the last 36 complete months. Changes: the last 12 complete months vs. the 12 before.
        Relief = money back or a fix, out of finished complaints. {openNote}
      </p>
    </div>
  );
}

// Monthly complaints, stacked by product category. Hover a month for its total and top categories.
function monthlyRows(rows) {
  const byMonth = new Map();
  for (const r of rows) {
    const k = String(r.received_month);
    if (!byMonth.has(k)) byMonth.set(k, []);
    byMonth.get(k).push(r);
  }
  const out = [];
  for (const [k, list] of byMonth) {
    const total = list.reduce((t, r) => t + r.complaint_count, 0);
    const top = [...list].sort((a, b) => b.complaint_count - a.complaint_count).slice(0, 3)
      .map((r) => `${r.product_group} ${fmtPct(r.complaint_count / total)}`).join(" · ");
    list.forEach((r, i) => out.push({ ...r, _order: PRODUCTS.indexOf(r.product_group), _total: total,
      readout: i === 0 ? `${monthLabel(k)}: ${fmtShort(total)} complaints|${top}` : "" }));
  }
  return out;
}
const monthlySpec = {
  ...frame(1070, 260, 64, 76),
  layer: [
    {
      mark: { type: "area", interpolate: "monotone" },
      encoding: {
        x: { field: "received_month", type: "temporal", title: null, axis: { format: "%Y", grid: false, tickCount: "year" } },
        y: { field: "complaint_count", type: "quantitative", stack: "zero", title: "Complaints per month", axis: shortAxis() },
        color: { field: "product_group", type: "nominal", scale: productScale, legend: { title: null, columns: 5 } },
        order: { field: "_order" },
      },
    },
    {
      params: [{ name: "hover", select: { type: "point", on: "pointerover", clear: "pointerout", nearest: true, fields: ["received_month"] } }],
      mark: { type: "point", opacity: 0, size: 300 },
      encoding: { x: { field: "received_month", type: "temporal" }, y: { field: "_total", type: "quantitative" } },
    },
    {
      transform: [{ filter: { param: "hover", empty: false } }, { filter: "datum._order == 0 || datum.readout != ''" }],
      mark: { type: "rule", color: C.ref, strokeDash: [3, 3] },
      encoding: { x: { field: "received_month", type: "temporal" } },
    },
    ...readoutLayers("hover", 1000),
  ],
};

// Product mix: full card width (same 1150px as the monthly chart above: 170 + 964 + 16), with
// "15.7M · 82%" at the end of each bar. The scale runs 15% past the longest bar to leave room for it.
function productSpec(rows) {
  const max = Math.max(1, ...rows.map((r) => r.complaint_count));
  const spec = hBars({
    category: "product_group", value: "complaint_count", valueTitle: "Complaints", color: "product",
    width: 964, height: 210, labelSpace: 170, size: 24, domain: [0, max * 1.15],
    readout: "datum.product_group + ': ' + format(datum.complaint_count, ',') + ' complaints|' + format(datum.pct_relief, '.1%') + ' got relief · ' + format(datum.pct_timely, '.1%') + ' answered on time'",
  });
  spec.layer.splice(1, 0, {
    mark: { type: "text", align: "left", baseline: "middle", dx: 6, fontSize: 13, fontWeight: 600, color: C.text },
    encoding: { y: { field: "product_group", type: "nominal", sort: "-x" }, x: { field: "complaint_count", type: "quantitative" }, text: { field: "_label" } },
  });
  return spec;
}

// Action title for the monthly chart: the first full calendar year in the menu's range vs. the last
// full one (a partial first or last year, like Dec 2011 or 2026, is never compared), and which
// product category grew the most between them.
function trendTitle(rows) {
  const months = {}, byYear = {};
  for (const r of rows) {
    const d = new Date(r.received_month), y = d.getUTCFullYear();
    (months[y] = months[y] || new Set()).add(d.getUTCMonth());
    const b = (byYear[y] = byYear[y] || {});
    b[r.product_group] = (b[r.product_group] || 0) + r.complaint_count;
  }
  const full = Object.keys(months).map(Number).filter((y) => months[y].size === 12).sort((a, b) => a - b);
  if (full.length < 2) return "Complaints per month by product category";
  const y0 = full[0], y1 = full[full.length - 1], a = byYear[y0], b = byYear[y1];
  const tot = (m) => Object.values(m).reduce((t, x) => t + x, 0);
  const ratio = tot(b) / (tot(a) || 1);
  const top = Object.keys(b).sort((x, y) => (b[y] - (a[y] || 0)) - (b[x] - (a[x] || 0)))[0];
  const span = `from ${y0} to ${y1}`;
  if (ratio >= 1.5) return `Complaints grew ${ratio >= 10 ? Math.round(ratio) : ratio.toFixed(1)}× ${span}, mostly ${String(top).toLowerCase()}`;
  if (ratio <= 0.67) return `Complaints fell ${Math.round((1 - ratio) * 100)}% ${span}`;
  return `Complaint volume held steady ${span}`;
}

// Action title for the product mix: the leading category, and whether it dominates.
function mixTitle(rows) {
  const total = rows.reduce((t, r) => t + r.complaint_count, 0);
  const top = [...rows].sort((a, b) => b.complaint_count - a.complaint_count)[0];
  if (!top || !total) return "Complaints by product category";
  return top.complaint_count / total >= 0.5 ? `${sentence(top.product_group)} dominates complaint volume (${Math.round(top.complaint_count / total * 100)}%)`
    : `${sentence(top.product_group)} draws the most complaints`;
}

export default function Dashboard({ givens }) {
  const monthly = useRows("monthly_by_product", givens);
  const products = useRows("product_mix", givens);
  const period = usePeriod();
  const monthlyTotal = monthly.rows.reduce((t, r) => t + r.complaint_count, 0);
  const mixTotal = products.rows.reduce((t, r) => t + r.complaint_count, 0);
  return (
    <PageShell current="overview" title="Overview"
      intro="19.2 million complaints that consumers sent to the U.S. Consumer Financial Protection Bureau (CFPB) about banks, credit bureaus, debt collectors and other financial companies. Use the menus to narrow it down; your choices stay when you switch pages.">
      <Kpis givens={givens} />
      <div className="cf-grid">
        <Card wide title={trendTitle(monthly.rows)} loading={monthly.loading}
              sub={`Complaints per month by product category, ${period}, complete months only`}
              nline={nLine(monthlyTotal, period, "complaints in complete months")}
              note="November 2026 is left out: the data only covers its first two weeks.">
          <ErrorNote error={monthly.error} />
          <Chart spec={monthlySpec} rows={monthlyRows(monthly.rows)} />
        </Card>
        <Card wide title={mixTitle(products.rows)} loading={products.loading}
              sub={`Complaints by product category (the CFPB's product names merged into five), ${period}. Hover a bar for its relief and on-time rates.`}
              nline={nLine(mixTotal, period)}>
          <ErrorNote error={products.error} />
          <Chart spec={productSpec(products.rows)} rows={products.rows.map((r) => ({ ...r,
            _label: `${fmtShort(r.complaint_count)} · ${r.complaint_count / (mixTotal || 1) < 0.005 ? "<1" : Math.round((r.complaint_count / (mixTotal || 1)) * 100)}%` }))} />
        </Card>
      </div>
    </PageShell>
  );
}
