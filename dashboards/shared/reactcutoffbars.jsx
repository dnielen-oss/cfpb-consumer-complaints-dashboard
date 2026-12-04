// "Stricter cutoffs lose relief cases": Model A and Model B side by side, each at three fixed
// cutoffs (30, 50, 70), with two bars per cutoff: right when it says yes (precision, darker) and
// relief cases found (recall, lighter). Same 0-100% scale in both panels, a dashed line at the
// average relief rate, value labels on the bars, and the same floating hover card as the key view.
// Data: one row from the cutoff_bars query (evaluation.malloy): a30_/a50_/a70_/b30_/b50_/b70_
// told, hits, precision, recall and share, plus eval_count, relief_count and eval_relief_rate.
// Follows the Product category and About you menus, not the cutoff slider.
import React, { useState } from "react";
import { C, fmtPct, fmtInt } from "./ui.jsx";

const CUTOFFS = [30, 50, 70];
const LABEL = 118;     // px for "Cutoff 30" (+ "Recommended")
const PLOT = 360;      // px for 0-100%
const ROW = 64;        // px per cutoff
const PANEL_GAP = 48;
const pts = (x) => (x == null || isNaN(x) ? "–" : (x >= 0 ? "+" : "−") + Math.abs(x * 100).toFixed(1) + " pts");

// darker = precision, lighter = recall
const SHADES = { a: { precision: "#7D889A", recall: "#C3CAD4" }, b: { precision: C.accent, recall: "#F2CD84" } };
const NAMES = { a: "Model A (simple rule)", b: "Model B" };
const RECOMMENDED = { b: 50 };

const CSS = `
.cb { position: relative; display: flex; flex-wrap: wrap; gap: 12px ${PANEL_GAP}px; }
.cb-panel { width: ${LABEL + PLOT + 56}px; }
.cb-title { font-size: 14px; font-weight: 700; color: ${C.text}; margin: 0 0 2px ${LABEL}px; }
.cb-legend { display: flex; gap: 14px; margin: 0 0 8px ${LABEL}px; font-size: 12px; color: ${C.sub}; }
.cb-sw { display: inline-block; width: 12px; height: 10px; border-radius: 2px; margin-right: 5px; vertical-align: middle; }
.cb-row { display: flex; align-items: center; height: ${ROW}px; }
.cb-label { width: ${LABEL}px; flex: none; padding-right: 10px; box-sizing: border-box; text-align: right; font-size: 13px; color: ${C.text}; line-height: 1.25; }
.cb-tag { display: inline-block; margin-top: 3px; font-size: 11px; font-weight: 700; color: #7A5300; background: #FFF1D6; border-radius: 4px; padding: 0 6px; }
.cb-plot { position: relative; width: ${PLOT}px; height: ${ROW - 12}px; flex: none; }
.cb-grid { position: absolute; top: -6px; bottom: -6px; width: 1px; background: ${C.grid}; }
.cb-bar { position: absolute; left: 0; height: 18px; border-radius: 0 3px 3px 0; cursor: pointer; transition: opacity .15s; }
.cb-val { position: absolute; font-size: 12px; font-weight: 650; color: ${C.text}; line-height: 18px; white-space: nowrap; pointer-events: none; }
.cb-none { position: absolute; top: 15px; left: 6px; font-size: 12px; color: #7D8796; font-style: italic; cursor: default; }
.cb-avg { position: absolute; top: -6px; bottom: -6px; width: 0; border-left: 2px dashed ${C.ref}; pointer-events: none; }
.cb-axis { position: relative; margin-left: ${LABEL}px; width: ${PLOT}px; height: 18px; font-size: 11px; color: ${C.sub}; }
.cb-axis span { position: absolute; transform: translateX(-50%); }
.cb-card { position: absolute; z-index: 5; background: #fff; border: 1px solid ${C.border}; border-radius: 8px; box-shadow: 0 4px 14px rgba(11,37,69,.15);
  padding: 10px 12px; font-size: 13px; line-height: 1.5; pointer-events: none; width: 270px; }
.cb-card b { font-size: 14px; }
.cb-card .muted { color: ${C.sub}; }
`;

export function CutoffBars({ row }) {
  const [hover, setHover] = useState(null);     // { m, c, top, left }
  if (!row) return null;
  const avg = row.eval_relief_rate;
  const get = (m, c) => ({
    told: row[`${m}${c}_told`] || 0, hits: row[`${m}${c}_hits`] || 0,
    precision: row[`${m}${c}_precision`], recall: row[`${m}${c}_recall`] || 0, share: row[`${m}${c}_share`] || 0,
  });
  const panelLeft = (m) => (m === "a" ? 0 : LABEL + PLOT + 56 + PANEL_GAP);

  const panel = (m) => (
    <div className="cb-panel" key={m}>
      <div className="cb-title">{NAMES[m]}</div>
      <div className="cb-legend">
        <span><span className="cb-sw" style={{ background: SHADES[m].precision }} />Right when it says yes</span>
        <span><span className="cb-sw" style={{ background: SHADES[m].recall }} />Relief cases found</span>
      </div>
      {CUTOFFS.map((c, i) => {
        const v = get(m, c);
        const dim = hover && !(hover.m === m && hover.c === c);
        const onEnter = (e) => setHover({ m, c, top: e.currentTarget.closest(".cb-row").offsetTop, left: panelLeft(m) + LABEL + Math.max(v.precision || 0, v.recall) * PLOT });
        return (
          <div className="cb-row" key={c}>
            <div className="cb-label">Cutoff {c}{RECOMMENDED[m] === c && <><br /><span className="cb-tag">Recommended</span></>}</div>
            <div className="cb-plot">
              {[0, 0.25, 0.5, 0.75, 1].map((g) => <div key={g} className="cb-grid" style={{ left: g * PLOT }} />)}
              {v.told === 0 ? <div className="cb-none" style={{ left: avg * PLOT + 8 }} onMouseEnter={onEnter}>says yes to no one</div> : <>
                <div className="cb-bar" style={{ top: 4, width: v.precision * PLOT, background: SHADES[m].precision, opacity: dim ? 0.4 : 1 }} onMouseEnter={onEnter} />
                <div className="cb-val" style={{ top: 4, left: v.precision * PLOT + 5 }}>{fmtPct(v.precision)}</div>
                <div className="cb-bar" style={{ top: 26, width: Math.max(2, v.recall * PLOT), background: SHADES[m].recall, opacity: dim ? 0.4 : 1 }} onMouseEnter={onEnter} />
                <div className="cb-val" style={{ top: 26, left: Math.max(2, v.recall * PLOT) + 5 }}>{fmtPct(v.recall)}</div>
              </>}
              <div className="cb-avg" style={{ left: avg * PLOT - 1 }} />
            </div>
          </div>
        );
      })}
      <div className="cb-axis">{[0, 0.25, 0.5, 0.75, 1].map((g) => <span key={g} style={{ left: g * PLOT }}>{Math.round(g * 100)}%</span>)}</div>
    </div>
  );

  const h = hover && get(hover.m, hover.c);
  const width = 2 * (LABEL + PLOT + 56) + PANEL_GAP;
  return (
    <>
      <style>{CSS}</style>
      <div className="cb" onMouseLeave={() => setHover(null)}>
        {panel("a")}
        {panel("b")}
        {hover && (
          <div className="cb-card" style={{ top: hover.top - 4, left: Math.min(hover.left + 60, width - 275) }}>
            <b>{hover.m === "a" ? "Model A" : "Model B"} · cutoff {hover.c}</b>{RECOMMENDED[hover.m] === hover.c && " (recommended)"}<br />
            {h.told === 0 ? <>Says yes to no one at this cutoff.<br /><span className="muted">So it finds 0 of {fmtInt(row.relief_count)} relief cases.</span></> : <>
              Right when it says yes: <b>{fmtPct(h.precision)}</b><br />
              vs. the {fmtPct(avg)} average: <b>{pts(h.precision - avg)}</b><br />
              Relief cases found: <b>{fmtPct(h.recall)}</b> ({fmtInt(h.hits)} of {fmtInt(row.relief_count)})<br />
              <span className="muted">Says yes to {fmtPct(h.share)} ({fmtInt(h.told)} of {fmtInt(row.eval_count)} complaints)</span>
            </>}
          </div>
        )}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: C.sub, marginTop: 6 }}>
        <span style={{ display: "inline-block", width: 18, borderTop: `2px dashed ${C.ref}` }} />Average relief rate ({fmtPct(avg)}): what guessing yes would get · n = {fmtInt(row.eval_count)} finished complaints
      </div>
    </>
  );
}
