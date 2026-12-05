// "Out of 100 people like you": horizontal 100% stacked bars (React layer), each split into Money
// back / A fix / No relief. Orange shades for money and fix, light gray for no relief. Shares and
// counts come from the Malloy measures pct_monetary, pct_fix, pct_no_relief, monetary_count,
// fix_count, no_relief_count and finished_count; the page only rounds them to whole people.
// Used by the Should I File? page. Hover card in the same style as the Model Evaluation charts.
import React, { useState } from "react";
import { C, fmtPct, fmtInt } from "./ui.jsx";

const PARTS = [
  { key: "monetary", label: "Money back", color: "#D48A00", text: "#fff" },
  { key: "fix", label: "A fix", color: "#F4CF86", text: C.text },
  { key: "no_relief", label: "No relief", color: "#E3E6EA", text: C.text },
];
const LABEL = 170;

// Out of 100, rounded so the three parts always add up to 100 (largest remainder).
function people(row) {
  const raw = PARTS.map((p) => (row[`pct_${p.key}`] || 0) * 100);
  const out = raw.map(Math.floor);
  let left = 100 - out.reduce((t, x) => t + x, 0);
  raw.map((x, i) => [x - Math.floor(x), i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left-- > 0) out[i] += 1; });
  return out;
}

const CSS = `
.oh { position: relative; font-size: 13px; }
.oh-row { display: flex; align-items: center; height: 46px; }
.oh-label { width: ${LABEL}px; flex: none; padding-right: 12px; box-sizing: border-box; text-align: right; color: ${C.text}; font-size: 14px; }
.oh-bar { display: flex; flex: 1; height: 30px; border-radius: 4px; overflow: hidden; }
.oh-seg { height: 100%; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 650; white-space: nowrap; overflow: hidden; cursor: pointer; transition: opacity .15s; }
.oh-legend { display: flex; gap: 18px; margin: 6px 0 0 ${LABEL}px; font-size: 13px; color: ${C.sub}; flex-wrap: wrap; }
.oh-sw { display: inline-block; width: 12px; height: 12px; border-radius: 2px; margin-right: 6px; vertical-align: middle; }
.oh-card { position: absolute; z-index: 5; background: #fff; border: 1px solid ${C.border}; border-radius: 8px; box-shadow: 0 4px 14px rgba(11,37,69,.15);
  padding: 10px 12px; font-size: 13px; line-height: 1.5; pointer-events: none; width: 250px; }
.oh-card b { font-size: 14px; }
.oh-card .muted { color: ${C.sub}; }
`;

// bars: [{ name, row }] where row has the pct_ / _count measures and finished_count.
export function OutOf100({ bars }) {
  const [hover, setHover] = useState(null);     // { bar, part, top, left }
  const h = hover && bars[hover.bar];
  const hp = hover && PARTS[hover.part];
  return (
    <>
      <style>{CSS}</style>
      <div className="oh" onMouseLeave={() => setHover(null)}>
        {bars.map(({ name, row }, b) => {
          const n = people(row);
          return (
            <div className="oh-row" key={name}>
              <div className="oh-label">{name}</div>
              <div className="oh-bar">
                {PARTS.map((p, i) => n[i] > 0 && (
                  <div key={p.key} className="oh-seg" style={{ width: `${n[i]}%`, background: p.color, color: p.text, opacity: hover && !(hover.bar === b && hover.part === i) ? 0.5 : 1 }}
                    onMouseEnter={(e) => setHover({ bar: b, part: i, top: e.currentTarget.parentElement.parentElement.offsetTop + 34,
                      left: e.currentTarget.offsetLeft + LABEL })}>
                    {n[i] >= 6 ? n[i] : ""}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
        <div className="oh-legend">{PARTS.map((p) => <span key={p.key}><span className="oh-sw" style={{ background: p.color }} />{p.label}</span>)}</div>
        {hover && (
          <div className="oh-card" style={{ top: hover.top, left: Math.min(hover.left, 700) }}>
            <b>{h.name}</b> · {hp.label}<br />
            <b>{people(h.row)[hover.part]}</b> out of 100 ({fmtPct(h.row[`pct_${hp.key}`])})<br />
            <span className="muted">{fmtInt(h.row[`${hp.key}_count`])} of {fmtInt(h.row.finished_count)} finished complaints</span>
          </div>
        )}
      </div>
    </>
  );
}
