// Horizontal 100% stacked bars (React layer), each split into Money back / A fix / No relief, shown
// as people out of 100. Orange shades for money and fix, light gray for no relief. Used twice on the
// Should I File? page: "Relief by product" (one bar per product category, with a dashed line at the
// average relief rate and "X of 100 got relief" next to each bar) and "Out of 100 people like you".
// Shares and counts come from the Malloy measures pct_monetary, pct_fix, pct_no_relief,
// monetary_count, fix_count, no_relief_count and finished_count; the page only rounds them to whole
// people, so that each bar adds up to exactly 100. Every segment is labelled: inside when it is wide
// enough, otherwise just above the bar. Hover card in the same style as the Model Evaluation charts.
import React, { useState } from "react";
import { C, fmtPct, fmtInt } from "./ui.jsx";

const PARTS = [
  { key: "monetary", label: "Money back", color: "#D48A00", text: "#fff" },
  { key: "fix", label: "A fix", color: "#F4CF86", text: C.text },
  { key: "no_relief", label: "No relief", color: "#E3E6EA", text: C.text },
];
const INSIDE = 7;      // segments of at least 7 people carry their label inside
const HIDE = 3;        // segments under 3 people get no label (the hover card has the number)

// Widths (label column, right column, legend indent) are set on each element, not in the CSS:
// several charts share the page and the same class names, so a width in the CSS would follow
// whichever chart rendered last.
// Out of 100, rounded so the three parts always add up to exactly 100 (largest remainder).
export function people(row) {
  const raw = PARTS.map((p) => (row[`pct_${p.key}`] || 0) * 100);
  const out = raw.map(Math.floor);
  let left = 100 - out.reduce((t, x) => t + x, 0);
  raw.map((x, i) => [x - Math.floor(x), i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left-- > 0) out[i] += 1; });
  return out;
}

// Labels for small segments (3 to 6 people), placed just above the bar. Two that would sit close
// together are pushed apart, so "1" and "4" never read as "14".
function outside(n, starts) {
  const out = [];
  n.forEach((v, i) => { if (v >= HIDE && v < INSIDE) out.push({ i, pos: starts[i] + v / 2 }); });
  return out.map((o, k) => {
    const prev = out[k - 1], next = out[k + 1];
    const shift = prev && o.pos - prev.pos < 5 ? 10 : next && next.pos - o.pos < 5 ? -10 : 0;
    return { i: o.i, left: `calc(${o.pos}% + ${shift}px)` };
  });
}

const css = (labelW, rightW) => `
.oh { position: relative; font-size: 13px; }
.oh-row { display: flex; align-items: flex-end; height: 54px; }
.oh-label { flex: none; padding: 0 12px 6px 0; box-sizing: border-box; text-align: right; color: ${C.text}; font-size: 13px; line-height: 1.2; }
.oh-row.faded .oh-label, .oh-row.faded .oh-right { color: ${C.sub}; }
.oh-row.faded .oh-bar { opacity: .4; }
.oh-row.hl .oh-label { font-weight: 700; }
.oh-track { position: relative; flex: 1; height: 30px; }
.oh-bar { display: flex; height: 30px; border-radius: 4px; overflow: hidden; }
.oh-seg { height: 100%; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 650; white-space: nowrap; overflow: hidden; cursor: pointer; transition: opacity .15s; }
.oh-out { position: absolute; bottom: 32px; transform: translateX(-50%); font-size: 12px; font-weight: 700; color: #9A6300; white-space: nowrap; pointer-events: none; }
.oh-avg { position: absolute; top: -6px; bottom: -6px; width: 0; border-left: 2px dashed ${C.ref}; pointer-events: none; }
.oh-right { flex: none; padding: 0 0 6px 12px; box-sizing: border-box; font-size: 13px; color: ${C.text}; white-space: nowrap; }
.oh-legend { display: flex; gap: 18px; margin: 0 0 14px; font-size: 13px; color: ${C.sub}; flex-wrap: wrap; align-items: center; }
.oh-sw { display: inline-block; width: 12px; height: 12px; border-radius: 2px; margin-right: 6px; vertical-align: middle; }
.oh-dash { display: inline-block; width: 18px; border-top: 2px dashed ${C.ref}; margin-right: 6px; vertical-align: middle; }
.oh-card { position: absolute; z-index: 5; background: #fff; border: 1px solid ${C.border}; border-radius: 8px; box-shadow: 0 4px 14px rgba(11,37,69,.15);
  padding: 10px 12px; font-size: 13px; line-height: 1.5; pointer-events: none; width: 260px; }
.oh-card b { font-size: 14px; }
.oh-card .muted { color: ${C.sub}; }
`;

// bars: [{ name, row }]; avg: share for a dashed line (optional); right: (row, people) => text after each bar (optional);
// highlight: the name of one bar to emphasize (the others fade).
// The legend, directly under the chart's title and above the bars (moved there after user testing).
// A page can draw it itself (legend={false} on OutOf100) to keep it under the title while the bars
// are centered in a taller card.
export function OutOf100Legend({ avg, avgLabel, labelWidth = 170 }) {
  return (
    <div className="oh-legend" style={{ marginLeft: labelWidth }}>
      <style>{css(labelWidth, 0)}</style>
      {PARTS.map((p) => <span key={p.key}><span className="oh-sw" style={{ background: p.color }} />{p.label}</span>)}
      {avg != null && <span><span className="oh-dash" />{avgLabel}</span>}
    </div>
  );
}

export function OutOf100({ bars, avg, avgLabel, right, labelWidth = 170, rightWidth = 0, highlight, legend = true }) {
  const [hover, setHover] = useState(null);     // { bar, part, top, left }
  const h = hover && bars[hover.bar];
  const hp = hover && PARTS[hover.part];
  const maxLeft = 300;      // keeps the card inside a half-width chart
  return (
    <>
      <style>{css(labelWidth, right ? rightWidth : 0)}</style>
      <div className="oh" onMouseLeave={() => setHover(null)}>
        {legend && <OutOf100Legend avg={avg} avgLabel={avgLabel} labelWidth={labelWidth} />}
        {bars.map(({ name, row }, b) => {
          const n = people(row);
          const starts = n.map((_, i) => n.slice(0, i).reduce((t, x) => t + x, 0));
          return (
            <div className={"oh-row" + (highlight ? (name === highlight ? " hl" : " faded") : "")} key={name}>
              <div className="oh-label" style={{ width: labelWidth }}>{name}</div>
              <div className="oh-track">
                <div className="oh-bar">
                  {PARTS.map((p, i) => n[i] > 0 && (
                    <div key={p.key} className="oh-seg" style={{ width: `${n[i]}%`, background: p.color, color: p.text,
                      opacity: hover && !(hover.bar === b && hover.part === i) ? 0.5 : 1 }}
                      onMouseEnter={(e) => setHover({ bar: b, part: i, top: e.currentTarget.closest(".oh-row").offsetTop + 58,
                        left: labelWidth + e.currentTarget.offsetLeft })}>
                      {n[i] >= INSIDE ? n[i] : ""}
                    </div>
                  ))}
                </div>
                {outside(n, starts).map(({ i, left }) => (
                  <div key={i} className="oh-out" style={{ left }}>{n[i]}</div>
                ))}
                {avg != null && <div className="oh-avg" style={{ left: `${avg * 100}%` }} />}
              </div>
              {right && <div className="oh-right" style={{ width: rightWidth }}>{right(row, n)}</div>}
            </div>
          );
        })}
        {hover && (
          <div className="oh-card" style={{ top: hover.top, left: Math.max(0, Math.min(hover.left, maxLeft)) }}>
            <b>{h.name}</b> · {hp.label}<br />
            <b>{people(h.row)[hover.part]}</b> out of 100 ({fmtPct(h.row[`pct_${hp.key}`])})<br />
            <span className="muted">{fmtInt(h.row[`${hp.key}_count`])} of {fmtInt(h.row.finished_count)} finished complaints</span>
          </div>
        )}
      </div>
    </>
  );
}
