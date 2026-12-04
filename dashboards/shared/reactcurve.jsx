// Precision or recall at every cutoff (0-100, step 5), Model A (gray) vs. Model B (accent), drawn
// in plain React/SVG so it can use the same floating hover card as the key view
// (shared/reactkeyview.jsx). Points come from the score counts of the evaluation queries
// (model_b_scores / rule_a_scores in evaluation.malloy), added up on the page for each cutoff.
// Used by the Model Evaluation page.
import React, { useState } from "react";
import { C, fmtPct, fmtInt, fmtShort } from "./ui.jsx";
import { A_COLOR, B_COLOR } from "./keyview.jsx";

const M = { l: 44, r: 14, t: 10, b: 34 };
const pts = (x) => (x == null || isNaN(x) ? "–" : (x >= 0 ? "+" : "−") + Math.abs(x * 100).toFixed(1) + " pts");

const CSS = `
.cv { position: relative; }
.cv svg { display: block; overflow: visible; }
.cv-card { position: absolute; z-index: 5; background: #fff; border: 1px solid ${C.border}; border-radius: 8px; box-shadow: 0 4px 14px rgba(11,37,69,.15);
  padding: 10px 12px; font-size: 13px; line-height: 1.5; pointer-events: none; width: 290px; }
.cv-card b { font-size: 14px; }
.cv-card .muted { color: ${C.sub}; }
.cv-card .dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: 6px; vertical-align: middle; }
`;

// One model's line as a step-after path ("this value holds until the next cutoff"), skipping gaps.
function stepPath(points, x, y, key) {
  let d = "", open = false;
  for (const p of points) {
    if (p[key] == null) { open = false; continue; }
    d += open ? ` H${x(p.cutoff)} V${y(p[key])}` : ` M${x(p.cutoff)} ${y(p[key])}`;
    open = true;
  }
  return d.trim();
}

// a, b: the curve points of Model A and Model B (cutoff, flagged, total, totalRelief, precision, recall, share, base).
// labelAt: where to put "Your cutoff: N" (0 = bottom, 1 = top of the plot) so it stays clear of the lines.
// room: extra px to the right of the chart the hover card may use (0 for the right-hand chart).
export function ReactCurve({ a, b, measure, cut, width = 500, height = 240, labelAt = 0.1, room = 0 }) {
  const [hover, setHover] = useState(null);       // cutoff under the mouse
  const W = width - M.l - M.r, H = height - M.t - M.b;
  const x = (c) => M.l + (c / 100) * W;
  const y = (v) => M.t + (1 - v) * H;
  const base = (b[0] || {}).base;
  const at = (list, c) => list.find((p) => p.cutoff === c) || {};

  const onMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const c = Math.round(((e.clientX - rect.left - M.l) / W) * 20) * 5;
    setHover(Math.max(0, Math.min(100, c)));
  };

  const line = (p, name) => p.flagged
    ? <>{name}: precision <b>{p.precision == null ? "–" : fmtPct(p.precision)}</b>{p.precision != null && <> ({pts(p.precision - p.base)} vs. average)</>},
        recall <b>{fmtPct(p.recall)}</b><br /><span className="muted">says yes to {fmtPct(p.share)} ({fmtShort(p.flagged)} complaints)</span></>
    : <>{name}: never says yes at this cutoff</>;

  const hb = hover != null ? at(b, hover) : null, ha = hover != null ? at(a, hover) : null;
  return (
    <div className="cv" style={{ width }} onMouseLeave={() => setHover(null)}>
      <style>{CSS}</style>
      <svg width={width} height={height} role="img" aria-label={`${measure} of Model A and Model B at every cutoff`}>
        {[0, 0.2, 0.4, 0.6, 0.8, 1].map((v) => <g key={v}>
          <line x1={M.l} x2={M.l + W} y1={y(v)} y2={y(v)} stroke={C.grid} />
          <text x={M.l - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill={C.sub}>{Math.round(v * 100)}%</text>
        </g>)}
        {[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((c) =>
          <text key={c} x={x(c)} y={M.t + H + 15} textAnchor="middle" fontSize="11" fill={C.sub}>{c}</text>)}
        <text x={M.l + W / 2} y={height - 3} textAnchor="middle" fontSize="11" fill={C.sub}>Cutoff (scores at or above it are told yes)</text>
        {measure === "precision" && base != null &&
          <line x1={M.l} x2={M.l + W} y1={y(base)} y2={y(base)} stroke={C.ref} strokeDasharray="5 4" strokeWidth="1.2" />}
        <line x1={x(cut)} x2={x(cut)} y1={M.t} y2={M.t + H} stroke={C.text} strokeWidth="1.5" opacity="0.55" />
        <text x={x(cut) + (cut > 70 ? -5 : 5)} y={M.t + (1 - labelAt) * H} textAnchor={cut > 70 ? "end" : "start"} fontSize="11" fontWeight="600" fill={C.text}>Your cutoff: {cut}</text>
        {[[a, A_COLOR], [b, B_COLOR]].map(([p, color], i) => <g key={i}>
          <path d={stepPath(p, x, y, measure)} fill="none" stroke={color} strokeWidth="2.5" />
          {p.filter((q) => q[measure] != null).map((q) =>
            <circle key={q.cutoff} cx={x(q.cutoff)} cy={y(q[measure])} r={q.cutoff === hover ? 5 : 2.5} fill={color} />)}
        </g>)}
        {hover != null && <line x1={x(hover)} x2={x(hover)} y1={M.t} y2={M.t + H} stroke={C.sub} strokeDasharray="2 3" />}
        <rect x={M.l} y={M.t} width={W} height={H} fill="transparent" style={{ cursor: "crosshair" }} onMouseMove={onMove} />
      </svg>
      {hover != null && (
        <div className="cv-card" style={{ top: M.t, left: Math.max(0, x(hover) + 12 + 290 <= width + room ? x(hover) + 12 : x(hover) - 302) }}>
          <b>Cutoff {hover}</b><br />
          {!hb.total ? <span className="muted">Loading…</span> : <>
            <span className="dot" style={{ background: B_COLOR }} />{line(hb, "Model B")}<br />
            <span className="dot" style={{ background: A_COLOR }} />{line(ha, "Model A")}<br />
            <span className="muted">Average relief rate {fmtPct(hb.base)} · n = {fmtInt(hb.total)} complaints</span>
          </>}
        </div>
      )}
    </div>
  );
}
