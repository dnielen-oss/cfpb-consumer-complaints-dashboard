// Shared by all seven pages: colors, CSS, chart theme, page frame (header, page tabs,
// sticky filter bar), number formats, and the cards/tables/charts every page uses.
// Each page's .malloy file owns its queries; its .jsx only lays them out with these pieces.
import React, { useEffect, useRef, useState } from "react";
import { Controls, Given, Select, VegaChart, useQuery, useGiven, useOptions, filters } from "@malloyyo/dashboard";

// ── Colors ───────────────────────────────────────────────────────────
export const C = {
  text: "#1A1F2B",
  sub: "#4B5563",          // subtitles and axis labels
  border: "#D0D5DD",       // card borders
  inputBorder: "#8A94A6",
  bg: "#F6F7F9",           // page background (cards are white)
  card: "#FFFFFF",
  navy: "#0B2545",         // header bar
  neutral: "#5B6B82",      // bars that show one measure
  accent: "#E69F00",       // the state / company picked in the menus
  dim: "#D9DEE5",          // the others, while one is picked
  grid: "#E6E9EE",
  ref: "#1A1F2B",          // reference lines
};

// Product categories: the same color on every page.
export const PRODUCTS = ["Credit Reporting", "Debt Collection", "Banking & Cards", "Loans & Mortgages", "Other Financial Services"];
export const PRODUCT_COLORS = ["#0072B2", "#D55E00", "#009E73", "#CC79A7", "#8C8C8C"];
export const productScale = { domain: PRODUCTS, range: PRODUCT_COLORS };

// How complaints were closed: relief in greens, explanation gray, in progress amber, untimely red.
export const OUTCOMES = ["Monetary relief", "Non-monetary relief", "Relief (older code)", "Closed with explanation",
  "In progress", "Untimely / no response", "Other / older codes"];
export const OUTCOME_COLORS = ["#1B7F5B", "#7CC6A4", "#C9E8D9", "#8A94A3", "#F2C46B", "#C0392B", "#D3D8DE"];
export const outcomeScale = { domain: OUTCOMES, range: OUTCOME_COLORS };

// ── Page CSS (one place) ─────────────────────────────────────────────
const CSS = `
html, body { background: ${C.bg} !important; color: ${C.text}; margin: 0; }
.cf-page {
  --dash-bg: ${C.bg}; --dash-fg: ${C.text}; --dash-muted: ${C.sub}; --dash-border: ${C.border};
  --dash-accent: ${C.navy}; --dash-control-bg: #fff; --dash-controls-bg: #fff; --dash-panel-bg: #fff;
  --dash-chip-bg: #E8EEF7; --dash-chip-fg: ${C.navy}; --dash-radius: 8px;
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  color: ${C.text}; background: ${C.bg}; min-height: 100vh;
}
.cf-sticky { position: sticky; top: 0; z-index: 50; box-shadow: 0 2px 6px rgba(11,37,69,.12); }
.cf-top { background: ${C.navy}; color: #fff; }
/* One row, never wrapping: the title, then the tabs, all centered in a 62px bar. The content sits in
   the same 1240px column (24px side padding) as the menus and the page, so the title's left edge
   lines up with theirs. Each tab fills the bar's height with a 3px border top and bottom, so its text
   is in the middle and the current page's orange underline sits on the bar's bottom edge. On
   narrower windows the space between tabs shrinks first (clamp), not the font. */
.cf-top-inner { max-width: 1240px; margin: 0 auto; padding: 0 24px; box-sizing: border-box; display: flex; align-items: stretch;
  gap: clamp(12px, 1.6vw, 28px); height: 62px; flex-wrap: nowrap; }
.cf-brand { flex: none; display: flex; align-items: center; font-weight: 700; font-size: 20px; letter-spacing: .01em; white-space: nowrap;
  color: #fff; text-decoration: none; }
.cf-brand:hover { text-decoration: underline; }
.cf-tabs { display: flex; flex-wrap: nowrap; min-width: 0; }
.cf-tab { background: none; border: 0; color: #C9D6E8; font: inherit; font-size: 16px; font-weight: 400; line-height: 1; white-space: nowrap;
  padding: 0 clamp(6px, 0.85vw, 13px); display: flex; align-items: center; cursor: pointer;
  border-top: 3px solid transparent; border-bottom: 3px solid transparent; }
.cf-tab:hover { color: #fff; }
.cf-tab[aria-current="page"] { color: #fff; font-weight: 600; border-bottom-color: ${C.accent}; }
/* White bar across the full width; the menus sit in the same centered column as the page content,
   so the State menu lines up with the page title. */
.cf-filters { background: #fff; border-bottom: 1px solid ${C.border}; }
.cf-filters-inner { max-width: 1240px; margin: 0 auto; padding: 4px 24px; box-sizing: border-box; display: flex; align-items: flex-end; gap: 20px; }
.cf-controls { flex: 1; min-width: 0; }
.cf-clear { flex: none; align-self: flex-start; margin: 25px 0 0; background: #fff; border: 1px solid ${C.inputBorder}; border-radius: 6px; color: ${C.navy}; font: inherit; font-size: 13px; padding: 6px 12px; cursor: pointer; white-space: nowrap; }
.cf-clear:hover:not(:disabled) { background: #E8EEF7; }
.cf-clear:disabled { color: #9AA5B4; border-color: ${C.border}; cursor: default; }
.cf-controls > * { background: #fff !important; border: 0 !important; margin: 0 !important; padding-left: 0 !important; padding-right: 0 !important; }
/* The menus fill the content width in equal columns (4 menus, or 5 with the Products switch),
   so the last one ends at the right edge of the cards below. */
.cf-controls > div > div:first-child {
  display: grid !important; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); column-gap: 24px !important; row-gap: 12px !important; width: 100%;
}
.cf-controls > div > div:first-child > * { display: block !important; width: 100% !important; min-width: 0 !important; box-sizing: border-box; }
.cf-filters label > div { display: block !important; width: 100% !important; min-width: 0 !important; }
.cf-filters input:not([type="checkbox"]):not([type="range"]), .cf-filters select { width: 100% !important; }
.cf-filters .dash-range { width: 100% !important; }
/* Multi-select: one border around the chips and the typing box, not a second one on the input. */
.cf-filters label > div > div:has(> input) {
  border: 1px solid ${C.inputBorder} !important; border-radius: 6px !important; background: #fff; min-height: 30px; box-sizing: border-box;
}
.cf-filters .cf-filters-inner label > div > div:has(> input) > input:not([type="checkbox"]):not([type="range"]) {
  border: 0 !important; min-height: 22px !important; padding: 2px 4px !important; outline: none; width: auto !important; flex: 1; min-width: 60px;
}
.cf-filters label:has(input[type="checkbox"]) { align-self: start; padding-top: 24px; }   /* line up with the boxes, below the labels */
.cf-filters label, .cf-filters .dash-label { color: ${C.sub}; }
.cf-filters input:not([type="checkbox"]):not([type="range"]), .cf-filters select {
  border: 1px solid ${C.inputBorder} !important; border-radius: 6px !important; background: #fff !important;
  color: ${C.text}; min-height: 30px; padding: 4px 8px; box-sizing: border-box;
}
.cf-filters input::placeholder { color: #6B7280; opacity: 1; }
.cf-main { max-width: 1240px; margin: 0 auto; padding: 20px 24px 40px; display: grid; gap: 16px; box-sizing: border-box; }
.cf-main h1 { margin: 6px 0 6px; font-size: 30px; line-height: 1.2; }
.cf-flabel { color: ${C.sub}; margin-bottom: 2px; font-size: 11px; font-weight: 500; text-transform: uppercase; letter-spacing: .03em; }
.cf-kicker { font-size: 13px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: ${C.sub}; margin-top: 6px; }
.cf-intro { margin: 0; color: ${C.sub}; font-size: 15px; line-height: 1.5; max-width: 920px; }
.cf-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(560px, 1fr)); gap: 16px; }
.cf-card { background: #fff; border: 1px solid ${C.border}; border-radius: 10px; padding: 16px 18px; min-width: 0; overflow-x: auto; }
.cf-card.wide { grid-column: 1 / -1; }
.cf-card h3 { margin: 0 0 4px; font-size: 16px; font-weight: 650; color: ${C.text}; }
.cf-sub { margin: 0 0 12px; font-size: 13px; color: ${C.sub}; line-height: 1.45; }
.cf-nline { margin: 8px 0 0; font-size: 12px; color: ${C.sub}; }
/* A small plain-words hint under a menu's label (e.g. what the Cutoff means). */
.cf-fhint { font-size: 11.5px; color: ${C.sub}; margin: -1px 0 3px; }
/* malloyyo's menu grid aligns to the top. On a page where a menu has a hint (all its menus are
   plain dropdowns), align to the bottom so the dropdowns stay in one line. */
.cf-controls.cf-hinted > div > div { align-items: end !important; }
.cf-note { margin: 10px 0 0; font-size: 12px; color: ${C.sub}; line-height: 1.45; }
/* The floating hover card: same look as the cards on Should I File? and Model Evaluation. */
.cf-hover { position: absolute; z-index: 20; background: #fff; border: 1px solid ${C.border}; border-radius: 8px; box-shadow: 0 4px 14px rgba(11,37,69,.15);
  padding: 10px 12px; font-size: 13px; line-height: 1.5; color: ${C.text}; pointer-events: none; width: max-content; max-width: 300px; }
.cf-hover b { font-size: 14px; }
.cf-hover .muted { color: ${C.sub}; }
.cf-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 16px; }
.cf-kpi .label { font-size: 12px; text-transform: uppercase; letter-spacing: .05em; color: ${C.sub}; }
.cf-kpi .value { font-size: 28px; font-weight: 700; margin: 4px 0 2px; font-variant-numeric: tabular-nums; }
.cf-kpi .value small { font-size: 15px; font-weight: 600; color: ${C.sub}; margin-left: 6px; }
.cf-kpi .delta { font-size: 12px; color: ${C.sub}; }
.cf-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.cf-table th { text-align: left; font-weight: 600; font-size: 12px; color: ${C.sub}; padding: 6px 8px; border-bottom: 1px solid ${C.border}; white-space: nowrap; }
.cf-table th.num, .cf-table td.num { text-align: right; font-variant-numeric: tabular-nums; }
.cf-table th button { all: unset; cursor: pointer; }
.cf-table th button:hover { color: ${C.text}; text-decoration: underline; }
.cf-table td { padding: 6px 8px; border-bottom: 1px solid #EEF0F3; }
.cf-table tr.picked td { background: #FFF4DC; font-weight: 600; }
.cf-relief { display: flex; align-items: center; gap: 8px; justify-content: flex-end; }
.cf-relief .track { width: 64px; height: 8px; background: #EEF2F5; border-radius: 4px; overflow: hidden; }
.cf-relief .fill { height: 100%; background: #1B7F5B; border-radius: 4px; }
.cf-crumbs { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-bottom: 10px; font-size: 13px; }
.cf-crumbs button { all: unset; cursor: pointer; color: ${C.navy}; text-decoration: underline; }
.cf-drill-row { cursor: pointer; }
.cf-drill-row:hover td { background: #F1F5FA; }
.cf-footer { color: ${C.sub}; font-size: 12px; line-height: 1.5; margin-top: 8px; }
.cf-footer a, .cf-intro a { color: ${C.navy}; }
.cf-loading { opacity: .5; transition: opacity .2s; }
`;

// ── Pages, menus and navigation ──────────────────────────────────────
export const PAGES = [
  { slug: "overview", label: "Overview" },
  { slug: "companies", label: "Companies" },
  { slug: "products", label: "Products & Issues" },
  { slug: "geography", label: "Geography" },
  { slug: "response", label: "Response & Resolution" },
  { slug: "advice", label: "Should I File?" },
  { slug: "evaluation", label: "Model Evaluation" },
];
const GIVEN_NAMES = ["STATE", "PRODUCT_GROUPS", "COMPANY", "YEAR_RANGE", "EXCLUDE_CREDIT", "DRILL_PRODUCT", "DRILL_SUBPRODUCT", "DRILL_ISSUE", "CUTOFF", "PRODUCT", "ISSUE", "ABOUT_YOU"];

// Switching pages asks the host page to navigate (the same message malloyyo's own drill links
// use) and hands it every menu value, so the selections carry over in the URL.
export function useGoTo() {
  const values = GIVEN_NAMES.map((n) => [n, useGiven(n).value]);
  return (slug) => {
    const givens = {};
    for (const [n, v] of values) if (v !== undefined && v !== null && v !== "" && v !== false) givens[n] = String(v);
    window.parent.postMessage({ type: "navigate", dashboard: slug, givens }, "*");
  };
}

// Menu labels in title case. Names the CFPB already writes in mixed case ("ACS Education Services",
// "Charged fees or interest you didn't expect") keep their own capitals: only each word's first
// letter is raised (small words like "or" stay lower). ALL-CAPS names go through titleCase.
function menuCase(text) {
  if (!/[a-z]/.test(text)) return titleCase(text);
  return text.split(" ").map((w, i) =>
    i > 0 && SMALL.has(w.toLowerCase()) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}

// A dropdown whose options are sorted A-Z and shown in title case ("Credit Card"). The value
// committed is still the exact CFPB value (escaped with filters.oneOf), so filtering is unchanged.
// emptyText is the "no filter" choice, e.g. "All products" or "Optional".
function SortedSelect({ name, emptyText, label }) {
  const { value } = useGiven(name);
  const { options } = useOptions(name);
  const list = (options || []).filter((o) => o != null && o !== "").map(String)
    .map((o) => ({ value: filters.oneOf(o), text: menuCase(o) }))
    .sort((a, b) => a.text.localeCompare(b.text));
  const opts = [{ value: "", text: emptyText }, ...list];
  if (value && !opts.some((o) => o.value === value)) {          // keep a value from the URL selectable
    const vals = filters.values(value);
    opts.push({ value, text: vals ? vals.map(menuCase).join(", ") : value });
  }
  return <Select given={name} options={opts} label={label} />;
}

// A dropdown with a fixed list of choices: no query runs, so it shows at once. options are
// {value, text}, where value is the filter expression (see choices() below, or e.g. "[50 to 100]").
function FixedSelect({ name, options, label, hint }) {
  const { value, set } = useGiven(name);
  const opts = [...options];
  if (value && !opts.some((o) => o.value === value)) {          // keep a value from the URL selectable
    const vals = filters.values(value);
    opts.push({ value, text: vals ? vals.map(menuCase).join(", ") : value });
  }
  return (
    <label style={{ fontSize: 13, display: "inline-block" }}>
      <div className="cf-flabel">{label || name}</div>
      {hint && <div className="cf-fhint">{hint}</div>}
      <select value={value ?? ""} onChange={(e) => set(e.target.value)}>
        {opts.map((o) => <option key={o.value} value={o.value}>{o.text}</option>)}
      </select>
    </label>
  );
}

// Fixed choices for a filter<string> menu: the empty "no filter" choice, then each data value,
// committed as an exact-match filter (escaped, so names with commas work) and shown in title case.
export function choices(values, emptyText) {
  return [{ value: "", text: emptyText }, ...values.map((v) => ({ value: filters.oneOf(v), text: menuCase(v) }))];
}

// "Clear filters": puts every menu on the page back to its default (as declared in the model).
// Disabled while nothing is set.
export function ClearFilters() {
  const states = GIVEN_NAMES.map((n) => useGiven(n)).filter((g) => g.spec);
  const norm = (v) => (v === undefined || v === null ? "" : String(v));
  const atDefault = states.every((g) => norm(g.value) === norm(g.spec.default));
  return (
    <button className="cf-clear" disabled={atDefault} onClick={() => states.forEach((g) => g.set(g.spec.default ?? ""))}>
      Clear filters
    </button>
  );
}

// Page tabs.
function Tabs({ current }) {
  const goTo = useGoTo();
  const go = (slug) => { if (slug !== current) goTo(slug); };
  return (
    <nav className="cf-tabs" aria-label="Pages">
      {PAGES.map((p) => (
        <button key={p.slug} className="cf-tab" aria-current={p.slug === current ? "page" : undefined} onClick={() => go(p.slug)}>
          {p.label}
        </button>
      ))}
    </nav>
  );
}

// The menus in the sticky bar (none: no bar; Model Check puts its menus lower on the page). A page can pass its own list (the evaluation page has no
// Years menu, because its period is fixed, and adds the cutoff slider).
const DEFAULT_MENUS = ["STATE", "PRODUCT_GROUPS", "COMPANY", "YEAR_RANGE"];
const PLACEHOLDERS = { COMPANY: "Any company", ABOUT_YOU: "Optional" };

// labels: per-page menu captions ({ ABOUT_YOU: "Consumer group" }); fixedMenus: menus with a fixed
// list of {value, text} choices, where value is the filter expression (e.g. CUTOFF "[50 to 100]").
export function PageShell({ current, title, kicker, intro, extraFilters, menus = DEFAULT_MENUS, sortedMenus = {}, labels = {}, fixedMenus = {}, hints = {}, footer, children }) {
  return (
    <div className="cf-page">
      <style>{CSS}</style>
      <div className="cf-sticky">
        <div className="cf-top"><div className="cf-top-inner">
          <a className="cf-brand" href="./" title="Start page">CFPB Consumer Complaints</a>
          <Tabs current={current} />
        </div>
        </div>
        {menus.length > 0 && <div className="cf-filters"><div className="cf-filters-inner">
          <div className={"cf-controls" + (Object.keys(hints).length ? " cf-hinted" : "")}><Controls>
            {menus.map((name) => fixedMenus[name]
              ? <FixedSelect key={name} name={name} options={fixedMenus[name]} label={labels[name]} hint={hints[name]} />
              : sortedMenus[name]
              ? <SortedSelect key={name} name={name} emptyText={sortedMenus[name]} label={labels[name]} />
              : <Given key={name} name={name} {...(labels[name] ? { label: labels[name] } : {})} {...(PLACEHOLDERS[name] ? { placeholder: PLACEHOLDERS[name] } : {})} />)}
            {extraFilters}
          </Controls></div>
          <ClearFilters />
        </div></div>}
      </div>
      <main className="cf-main">
        <header>
          {kicker && <div className="cf-kicker">{kicker}</div>}
          <h1>{title}</h1>
          {intro && <p className="cf-intro">{intro}</p>}
        </header>
        {children}
        <footer className="cf-footer">
          {footer || <>
          Data: the CFPB's public{" "}
          <a href="https://www.consumerfinance.gov/data-research/consumer-complaints/" target="_blank" rel="noreferrer">Consumer Complaint Database</a>,
          one row per complaint (Dec 2011 – Nov 14, 2026), copied from my{" "}
          <a href="https://huggingface.co/datasets/DNielen/cfpb-consumer-complaints" target="_blank" rel="noreferrer">Hugging Face dataset</a>.
          Relief = closed with monetary or non-monetary relief (including the older "Closed with relief" code).
          </>}
        </footer>
      </main>
    </div>
  );
}

// ── Labels for chart titles ──────────────────────────────────────────
// The period the Years received menu covers: "2020–2026", or the whole data set.
export function usePeriod() {
  const { value } = useGiven("YEAR_RANGE");
  const nums = String(value || "").match(/\d{4}/g);
  if (!nums) return "Dec 2011 – Nov 2026";
  return nums.length > 1 && nums[0] !== nums[1] ? `${nums[0]}–${nums[1]}` : nums[0];
}
// "Credit Reporting" -> "Credit reporting" (for category names at the start of a sentence-style title)
export const sentence = (t) => (t ? t.charAt(0) + t.slice(1).toLowerCase() : t);
// The n line under a chart.
export const nLine = (n, period, what = "complaints") => `n = ${Math.round(Number(n) || 0).toLocaleString("en-US")} ${what}, ${period}`;

// ── Menu values ──────────────────────────────────────────────────────
// The values picked in a menu (a filter given holds a filter expression, e.g. "WA" or "A, B").
export function usePicked(name) {
  const { value } = useGiven(name);
  if (!value || typeof value !== "string") return [];
  try { return filters.values(value) || []; } catch { return [value]; }
}

// ── Formats ──────────────────────────────────────────────────────────
export const fmtInt = (n) => (n == null ? "–" : Math.round(Number(n)).toLocaleString("en-US"));
export const fmtPct = (n) => (n == null || isNaN(n) ? "–" : (Number(n) * 100).toFixed(1) + "%");
// A gap between two shares in percentage points: "+5.3 pts", "−2.0 pts".
export const fmtPts = (x) => (x == null || isNaN(x) ? "–" : (x >= 0 ? "+" : "−") + Math.abs(x * 100).toFixed(1) + " pts");
export function fmtShort(n) {
  if (n == null || isNaN(n)) return "–";
  const v = Math.abs(n), s = n < 0 ? "-" : "";
  if (v >= 1e9) return s + (v / 1e9).toFixed(1) + "B";
  if (v >= 1e6) return s + (v / 1e6).toFixed(1) + "M";
  if (v >= 1e4) return s + Math.round(v / 1e3) + "K";
  if (v >= 1e3) return s + (v / 1e3).toFixed(1) + "K";
  return s + Math.round(v);
}
export const AXIS_SHORT = "short";  // axis labels like the cards: 19M, 1.5M, 250K
// Vega's SI format writes "k"; this makes axis labels match the cards ("250K").
export const shortAxis = (extra = {}) => ({ labelExpr: "replace(format(datum.value, '.2~s'), 'k', 'K')", ...extra });
export const axisFor = (fmt, extra = {}) => (fmt === AXIS_SHORT ? shortAxis(extra) : { format: fmt, ...extra });
export const AXIS_PCT = ".0%";
export const monthLabel = (d) => new Date(d).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

const UPPER = new Set(["LLC", "LP", "LLP", "NA", "USA", "US", "FSB", "PNC", "TD", "HSBC", "BMO", "BBVA", "USAA", "II", "III", "IV",
  "SPS", "MOHELA", "AES", "PHEAA", "FCU", "ACI", "RAC", "ECMC", "CNU", "NCB", "ADT", "SLM", "MRS", "ERC", "PRA", "UMB", "BOK", "CIT", "FNIS",
  "CBC", "TSI", "EOS", "CCS", "AFNI", "IC", "ARS", "NAR", "IQ", "GM", "BB&T", "ADS"]);
const SPECIAL = { JPMORGAN: "JPMorgan", TRANSUNION: "TransUnion", PAYPAL: "PayPal", EBAY: "eBay", MCCARTHY: "McCarthy", LEXISNEXIS: "LexisNexis" };
const SMALL = new Set(["of", "and", "or", "the", "for", "in", "on", "at", "by", "to", "a", "an", "de", "with", "from", "into", "vs"]);
function casePart(w, first) {
  const m = w.match(/^([^A-Za-z]*)(.*?)([^A-Za-z]*)$/);           // keep leading "(" and trailing ",." etc.
  const [, pre, core, post] = m;
  if (!core) return w;
  const up = core.toUpperCase();
  if (SPECIAL[up]) return pre + SPECIAL[up] + post;               // known spellings first (Paypal -> PayPal)
  if (/[a-z]/.test(core) && /[A-Z]/.test(core)) return w;          // already mixed case: leave it
  if (/^\d+(ST|ND|RD|TH)$/.test(up)) return pre + core.toLowerCase() + post;           // 21ST -> 21st
  if (UPPER.has(up) || /\d/.test(core)) return pre + up + post;
  if (/^([A-Za-z]\.)+[A-Za-z]?$/.test(core + post.replace(/[^.]/g, ""))) return pre + up + post;   // N.A., I.C., L.P.
  if (core.length <= 3 && !/[AEIOUY]/i.test(core)) return pre + up + post;                       // CL, TD, PNC
  const lower = core.toLowerCase();
  if (!first && SMALL.has(lower)) return pre + lower + post;
  return pre + lower.replace(/(^|-)([a-z])/g, (x, p, c) => p + c.toUpperCase())
    .replace(/'([a-z])(?=[a-z])/g, (x, c) => "'" + c.toUpperCase()) + post;               // O'Brien, but Macy's
}
// Company names in title case. Words a company already writes in mixed case (PayPal) stay as they are.
export function titleCase(name) {
  if (!name) return name;
  return String(name).split(" ").map((w, i) => w.split("/").map((part, j) => casePart(part, i === 0 && j === 0)).join("/")).join(" ");
}

// ── Data hook: keep the last rows while new ones load (no blank flashes) ──
export function useRows(query, givens) {
  const { rows, loading, error } = useQuery({ query, givens });
  const last = useRef(null);
  if (rows) last.current = rows;
  return { rows: last.current || [], loading, error, ready: !!last.current };
}

// ── Cards ────────────────────────────────────────────────────────────
// title: the takeaway (an action title); sub: what the chart measures, as a small plain label;
// nline: the "n = ..." line under the chart; note: caveats.
export function Card({ title, sub, note, nline, wide, loading, children }) {
  return (
    <section className={"cf-card" + (wide ? " wide" : "") + (loading ? " cf-loading" : "")}>
      {title && <h3>{title}</h3>}
      {sub && <p className="cf-sub">{sub}</p>}
      {children}
      {nline && <p className="cf-nline">{nline}</p>}
      {note && <p className="cf-note">{note}</p>}
    </section>
  );
}

export function ErrorNote({ error }) {
  if (!error) return null;
  return <p style={{ color: "#C0392B", fontSize: 13 }}>Could not load: {String(error.message || error)}</p>;
}

// KPI card: big value, optional share, a sparkline and the change against a year earlier.
export function Kpi({ label, value, extra, series, delta, deltaGoodWhenUp, loading }) {
  return (
    <section className={"cf-card cf-kpi" + (loading ? " cf-loading" : "")}>
      <div className="label">{label}</div>
      <div className="value">{value}{extra && <small>{extra}</small>}</div>
      <Sparkline values={series} />
      {delta && (
        <div className="delta">
          <span style={{ color: delta.dir === 0 ? C.sub : (delta.dir > 0) === deltaGoodWhenUp ? "#1B7F5B" : "#C0392B", fontWeight: 600 }}>
            {delta.dir > 0 ? "▲" : delta.dir < 0 ? "▼" : "■"} {delta.text}
          </span>{" "}
          vs. the 12 months before
        </div>
      )}
    </section>
  );
}

function Sparkline({ values, width = 200, height = 34 }) {
  const v = (values || []).filter((x) => x != null && !isNaN(x));
  if (v.length < 2) return <div style={{ height }} />;
  const min = Math.min(...v), max = Math.max(...v), span = max - min || 1;
  const pts = v.map((y, i) => `${(i / (v.length - 1)) * width},${height - 3 - ((y - min) / span) * (height - 6)}`).join(" ");
  const last = pts.split(" ").pop().split(",");
  return (
    <svg width={width} height={height} role="img" aria-label="Trend over the last months" style={{ display: "block", margin: "6px 0" }}>
      <polyline points={pts} fill="none" stroke={C.neutral} strokeWidth="1.5" />
      <circle cx={last[0]} cy={last[1]} r="2.5" fill={C.navy} />
    </svg>
  );
}

// ── Tables ───────────────────────────────────────────────────────────
// columns: [key, label, type] with type: text | company | int | short | pct | relief
function Cell({ type, value }) {
  if (type === "company") return titleCase(value);
  if (type === "int") return fmtInt(value);
  if (type === "short") return fmtShort(value);
  if (type === "pct") return fmtPct(value);
  if (type === "relief")
    return (
      <span className="cf-relief">
        <span>{fmtPct(value)}</span>
        <span className="track"><span className="fill" style={{ width: Math.max(0, Math.min(1, Number(value) || 0)) * 100 + "%", display: "block" }} /></span>
      </span>
    );
  return value ?? "–";
}

export function DataTable({ rows, columns, sortable, initialSort, pickedKey, picked = [], onRowClick, maxRows }) {
  const [sort, setSort] = useState(initialSort || null); // { key, dir }
  let data = rows || [];
  if (sortable && sort) {
    data = [...data].sort((a, b) => {
      const x = a[sort.key], y = b[sort.key];
      const r = typeof x === "number" && typeof y === "number" ? x - y : String(x ?? "").localeCompare(String(y ?? ""));
      return sort.dir === "asc" ? r : -r;
    });
  }
  if (maxRows) data = data.slice(0, maxRows);
  const pickedSet = new Set(picked);
  return (
    <table className="cf-table">
      <thead>
        <tr>
          {columns.map(([key, label, type]) => {
            const num = type && type !== "text" && type !== "company";
            const arrow = sort && sort.key === key ? (sort.dir === "asc" ? " ▲" : " ▼") : "";
            return (
              <th key={key} className={num ? "num" : ""} aria-sort={sort && sort.key === key ? (sort.dir === "asc" ? "ascending" : "descending") : undefined}>
                {sortable ? (
                  <button onClick={() => setSort((s) => ({ key, dir: s && s.key === key && s.dir === "desc" ? "asc" : "desc" }))}>{label}{arrow}</button>
                ) : label}
              </th>
            );
          })}
        </tr>
      </thead>
      <tbody>
        {data.map((row, i) => (
          <tr key={i} className={(pickedKey && pickedSet.has(row[pickedKey]) ? "picked " : "") + (onRowClick ? "cf-drill-row" : "")}
              onClick={onRowClick ? () => onRowClick(row) : undefined}>
            {columns.map(([key, , type]) => (
              <td key={key} className={type && type !== "text" && type !== "company" ? "num" : ""}><Cell type={type} value={row[key]} /></td>
            ))}
          </tr>
        ))}
        {data.length === 0 && (
          <tr><td colSpan={columns.length} style={{ color: C.sub }}>No rows for these menu choices.</td></tr>
        )}
      </tbody>
    </table>
  );
}

// ── Charts ───────────────────────────────────────────────────────────
// Chart theme for every Vega-Lite chart.
export const vegaConfig = {
  background: null,
  font: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  view: { stroke: null },
  axis: { labelColor: C.sub, titleColor: C.sub, labelFontSize: 11, titleFontSize: 11, titleFontWeight: 500,
          gridColor: C.grid, domainColor: C.border, tickColor: C.border },
  legend: { labelColor: C.sub, titleColor: C.sub, labelFontSize: 11, titleFontSize: 11, orient: "bottom", direction: "horizontal", columns: 3 },
};

// Hover: malloyyo's VegaChart has no tooltip handler, so each chart highlights the hovered mark
// and writes its numbers in a line above the plot ("readout"; a "|" starts a second line).
const HINT = "Hover over the chart to see the numbers";
export const readoutLayers = (param, limit) => [
  {
    transform: [{ filter: { param, empty: false } }],
    mark: { type: "text", align: "left", baseline: "bottom", fontSize: 12, fontWeight: 600, color: C.text, lineBreak: "|", lineHeight: 15, limit },
    encoding: { x: { value: 0 }, y: { value: -10 }, text: { field: "readout" } },
  },
  {
    transform: [{ aggregate: [{ op: "count", as: "n" }] }],
    mark: { type: "text", align: "left", baseline: "bottom", fontSize: 12, color: C.sub, limit },
    encoding: { x: { value: 0 }, y: { value: -10 }, text: { value: HINT },
                opacity: { condition: { param, empty: true, value: 1 }, value: 0 } },
  },
];
// Fixed size + fixed padding: charts never resize themselves (no flashing, no zooming).
export const frame = (width, height, left, bottom = 46, top = 46) => ({
  width, height, config: vegaConfig, autosize: { type: "none" }, padding: { left, top, right: 16, bottom },
});

// Adds the fill color for one-measure bars: neutral, or accent/gray while one is picked.
export function withFill(rows, key, picked) {
  const set = new Set(picked);
  return rows.map((r) => ({ ...r, _fill: set.size === 0 ? C.neutral : set.has(r[key]) ? C.accent : C.dim }));
}

// Reference line for a value held in field `ref` (the same on every row, e.g. the overall relief
// rate): a dashed line across the plot, labelled below the axis (the axis title moves to the left
// end so the label never sits on the tick labels or the title).
export function refLayers(ref, refLabel, height) {
  const agg = { aggregate: [{ op: "max", field: ref, as: "_ref" }] };
  return [
    { transform: [agg], mark: { type: "rule", color: C.ref, strokeDash: [5, 4], strokeWidth: 1.5 },
      encoding: { x: { field: "_ref", type: "quantitative" }, y: { value: 0 }, y2: { value: height } } },
    { transform: [agg, { calculate: `'▲ ${refLabel} ' + format(datum._ref, '.1%')`, as: "_label" }],
      mark: { type: "text", align: "center", baseline: "top", fontSize: 11, color: C.ref, fontWeight: 600 },
      encoding: { x: { field: "_ref", type: "quantitative" }, y: { value: height + 44 }, text: { field: "_label" } } },
  ];
}

// Horizontal bars. color: "fill" (uses _fill), "product" or "outcome". ref: field holding a
// reference value (e.g. the overall relief rate) drawn as a dashed line with a label.
export function hBars({ category, value, valueTitle, valueFormat = AXIS_SHORT, readout, width, height, labelSpace,
                        size = 18, color = "fill", ref, refLabel = "Overall", domain, sort = "-x", labelLimit }) {
  const colorEnc = color === "product" ? { field: "product_group", type: "nominal", scale: productScale, legend: null }
    : color === "outcome" ? { field: "outcome_group", type: "nominal", scale: outcomeScale, legend: null }
    : { field: "_fill", type: "nominal", scale: null, legend: null };
  const layers = [
    {
      params: [{ name: "hover", select: { type: "point", on: "pointerover", clear: "pointerout", fields: [category] } }],
      mark: { type: "bar", cornerRadiusEnd: 4, size, cursor: "pointer" },
      encoding: {
        y: { field: category, type: "nominal", sort, title: null, axis: { labelLimit: labelLimit || labelSpace - 10 } },
        x: { field: value, type: "quantitative", title: valueTitle,
             axis: axisFor(valueFormat, { tickCount: 6, ...(ref ? { titleAnchor: "start" } : {}) }), ...(domain ? { scale: { domain } } : {}) },
        color: colorEnc,
        opacity: { condition: { param: "hover", empty: true, value: 1 }, value: 0.4 },
      },
    },
  ];
  if (ref) layers.push(...refLayers(ref, refLabel, height));
  return {
    ...frame(width, height, labelSpace, ref ? 66 : 46),
    transform: [{ calculate: readout, as: "readout" }],
    layer: [...layers, ...readoutLayers("hover", width)],
  };
}

// A chart fed with rows the page already has (so it can add colors, title-case names, ...).
export function Chart({ spec, rows }) {
  return <VegaChart spec={spec} data={rows} />;
}

// ── Floating hover card ───────────────────────────────────────────────────────
// Card text is a list of lines. The first line is the title (bold). Inside a line, **x** is bold;
// a line starting with "~" is muted (small print such as n).
function cardLine(line, i) {
  const muted = line.startsWith("~");
  const text = muted ? line.slice(1) : line;
  const parts = text.split("**").map((t, k) => (k % 2 ? <b key={k}>{t}</b> : <React.Fragment key={k}>{t}</React.Fragment>));
  return <div key={i} className={muted ? "muted" : undefined}>{i === 0 ? <b>{text}</b> : parts}</div>;
}
// x, y: the pointer inside the chart box; width, height: the box size. The card flips left near
// the right edge, and above the pointer near the bottom (so it stays over the chart).
export function HoverCard({ lines, x, y, width, height = 10000 }) {
  if (!lines || !lines.length) return null;
  const flip = x + 330 > width;
  const up = y + 30 + lines.length * 21 > height && y > lines.length * 21 + 30;
  return (
    <div className="cf-hover" style={{ ...(up ? { bottom: height - y + 14 } : { top: y + 14 }),
      ...(flip ? { right: Math.max(0, width - x + 14) } : { left: x + 14 }) }}>
      {lines.map(cardLine)}
    </div>
  );
}

// For Vega-Lite charts: an invisible text mark that holds the hovered datum's card text (field
// "card", lines split by "|"). CardChart reads it from the drawn SVG and shows it in a HoverCard
// next to the pointer, so Vega charts get the same card as the React ones.
export const cardLayer = (param) => ({
  name: "card",
  transform: [{ filter: { param, empty: false } }, { filter: "datum.card != null && datum.card != ''" }],
  mark: { type: "text", opacity: 0, lineBreak: "|" },
  encoding: { x: { value: 0 }, y: { value: 0 }, text: { field: "card" } },
});

export function CardChart({ spec, rows }) {
  const box = useRef(null);
  const [lines, setLines] = useState(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  useEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const read = () => {
      const t = el.querySelector("g.card_marks text");
      if (!t) { setLines(null); return; }
      const spans = t.querySelectorAll("tspan");
      const ls = spans.length ? [...spans].map((s) => s.textContent) : t.textContent.split("|");
      setLines(ls.filter((l) => l !== ""));
    };
    const obs = new MutationObserver(read);
    obs.observe(el, { childList: true, subtree: true, characterData: true });
    return () => obs.disconnect();
  }, []);
  const move = (e) => {
    const r = box.current.getBoundingClientRect();
    setPos({ x: e.clientX - r.left, y: e.clientY - r.top });
  };
  return (
    <div ref={box} style={{ position: "relative" }} onMouseMove={move} onMouseLeave={() => setLines(null)}>
      <VegaChart spec={spec} data={rows} />
      <HoverCard lines={lines} x={pos.x} y={pos.y} width={box.current ? box.current.clientWidth : 1000} height={box.current ? box.current.clientHeight : 10000} />
    </div>
  );
}
