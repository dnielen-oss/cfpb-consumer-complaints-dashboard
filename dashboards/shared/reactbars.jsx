// Horizontal bar chart in plain React, with the floating hover card used across the site
// (HoverCard in ui.jsx, the same look as on Should I File? and Model Evaluation). Used by the bar
// charts of the five overview pages. The page passes rows it already has from its queries; this
// component only draws them and adds no numbers of its own.
//
// rows:     [{ key, label, value, color, valueLabel, card: [lines] }]
//           card lines follow HoverCard: first line = title, **x** = bold, "~..." = muted.
// max:      right end of the scale (default: largest value + 15% room for the value labels)
// ticks:    values for the grid lines and axis labels; tickFormat formats them
// refValue: optional reference value (e.g. the overall relief rate) drawn as a dashed line,
//           with refLabel under the axis
// The whole row is the hover target (bigger than the bar), and the other bars fade while one is hovered.
import React, { useRef, useState } from "react";
import { C, HoverCard } from "./ui.jsx";

const CSS = `
.rb { position: relative; font-size: 13px; }
.rb-row { display: flex; align-items: center; cursor: pointer; }
.rb-label { flex: none; text-align: right; padding-right: 10px; box-sizing: border-box; color: ${C.text}; line-height: 1.2;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rb-plot { position: relative; flex: 1; height: 100%; }
.rb-grid { position: absolute; top: 0; bottom: 0; width: 1px; background: ${C.grid}; }
.rb-bar { position: absolute; left: 0; border-radius: 0 4px 4px 0; transition: opacity .15s; }
.rb-val { position: absolute; font-weight: 600; color: ${C.text}; white-space: nowrap; transform: translateY(-50%); top: 50%; pointer-events: none; }
.rb-ref { position: absolute; top: 0; bottom: 0; width: 0; border-left: 2px dashed ${C.ref}; pointer-events: none; }
.rb-axis { position: relative; height: 18px; color: ${C.sub}; font-size: 11px; margin-top: 4px; }
.rb-axis span { position: absolute; transform: translateX(-50%); white-space: nowrap; }
.rb-title { text-align: center; color: ${C.sub}; font-size: 11px; }
.rb-reflabel { margin-top: 6px; font-size: 12px; color: ${C.sub}; display: flex; align-items: center; gap: 6px; }
.rb-reflabel i { display: inline-block; width: 18px; border-top: 2px dashed ${C.ref}; }
`;

export function ReactBars({ rows, max, ticks = [], tickFormat = (t) => t, axisTitle, refValue, refLabel,
                            labelWidth = 170, rowHeight = 40, barHeight = 24, valueSize = 13 }) {
  const box = useRef(null);
  const [hover, setHover] = useState(null);    // { i, x, y }
  const top = max || Math.max(1e-9, ...rows.map((r) => r.value || 0)) * 1.15;
  const pct = (v) => `${Math.max(0, Math.min(1, (v || 0) / top)) * 100}%`;
  const move = (i) => (e) => {
    const r = box.current.getBoundingClientRect();
    setHover({ i, x: e.clientX - r.left, y: e.clientY - r.top });
  };
  return (
    <div className="rb" ref={box} onMouseLeave={() => setHover(null)}>
      <style>{CSS}</style>
      {rows.map((r, i) => (
        <div className="rb-row" key={r.key} style={{ height: rowHeight }} onMouseMove={move(i)}>
          <div className="rb-label" style={{ width: labelWidth, fontSize: rowHeight < 24 ? 11 : 13 }} title={r.label}>{r.label}</div>
          <div className="rb-plot">
            {ticks.map((t) => <div key={t} className="rb-grid" style={{ left: pct(t) }} />)}
            <div className="rb-bar" style={{ top: (rowHeight - barHeight) / 2, height: barHeight, width: `max(2px, ${pct(r.value)})`,
              background: r.color || C.neutral, opacity: hover && hover.i !== i ? 0.4 : 1 }} />
            {r.valueLabel && <div className="rb-val" style={{ left: `calc(${pct(r.value)} + 6px)`, fontSize: valueSize }}>{r.valueLabel}</div>}
            {refValue != null && <div className="rb-ref" style={{ left: pct(refValue) }} />}
          </div>
        </div>
      ))}
      {ticks.length > 0 && (
        <div style={{ marginLeft: labelWidth }}>
          <div className="rb-axis">{ticks.map((t) => <span key={t} style={{ left: pct(t) }}>{tickFormat(t)}</span>)}</div>
          {axisTitle && <div className="rb-title">{axisTitle}</div>}
        </div>
      )}
      {refValue != null && refLabel && <div className="rb-reflabel" style={{ marginLeft: labelWidth }}><i />{refLabel}</div>}
      {hover && rows[hover.i] && <HoverCard lines={rows[hover.i].card} x={hover.x} y={hover.y} width={box.current ? box.current.clientWidth : 1000} height={box.current ? box.current.clientHeight : 10000} />}
    </div>
  );
}

// Round grid values for a scale from 0 to max: about `count` steps of 1, 2, 2.5 or 5 × 10^n.
export function niceTicks(max, count = 5) {
  if (!(max > 0)) return [0];
  const raw = max / count, mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw);
  const out = [];
  for (let t = 0; t <= max + 1e-9; t += step) out.push(Math.round(t * 1e9) / 1e9);
  return out;
}
