// Adds the two "is it worth filing?" model scores to docs/cfpb_complaints.parquet.
//
//   node scripts/add_scores.mjs        (about half a minute; safe to run again)
//
// Both models learn ONLY from complaints received in 2023-2024 that have an outcome
// (not "In progress"). The model metrics in complaints.malloy are measured on 2025 to
// October 2026, so neither model is graded on complaints it learned from.
//
// score_a (Rule A, baseline): the 2023-2024 relief rate of the complaint's product.
// score_b (Model B): starts from the 2023-2024 relief rate of the complaint's product + issue,
//   then adds how far the company's and the filing channel's relief rates are above or below
//   the overall 2023-2024 rate. Product + issue and company rates are smoothed toward the
//   overall rate (like adding 50 average complaints), so a company with 3 complaints can't
//   get an extreme score. Clipped to 0-1.
// Both are stored as whole numbers from 0 to 100 (score_b in steps of 5), and only for complaints
//   received from 2025 on, the period the models are evaluated on (older rows are empty). They are
//   scores, not probabilities: the models learned from years with more relief than 2025-2026,
//   so they run high.
// Groups never seen in 2023-2024 get the overall 2023-2024 rate.
//
// Every input is known on the day a complaint is filed: product, issue, company and how it
// was submitted. Nothing that happens later (the company's response, timeliness, public
// response, date sent to the company) is used.
import { execSync } from 'node:child_process';
import fs from 'node:fs';

const FILE = 'docs/cfpb_complaints.parquet';
const TMP = 'docs/cfpb_complaints.scoring.parquet';
const sql = `
copy (
  with
  raw as (select columns(c -> c not in ('score_a', 'score_b')), row_number() over () as row_order from '${FILE}'),
  train as (
    select product, issue, company,
      case when submitted_via in ('Web', 'Web Referral', 'Mobile') then 'online' else 'other' end as ch,
      (company_response_to_consumer in ('Closed with monetary relief', 'Closed with non-monetary relief', 'Closed with relief'))::int as rel
    from raw
    where date_received between DATE '2023-01-01' and DATE '2024-12-31'
      and company_response_to_consumer is not null and company_response_to_consumer <> 'In progress'),
  base as (select avg(rel) as r from train),
  p   as (select product, avg(rel) as r from train group by all),
  pi_ as (select product, issue, (sum(rel) + 50 * (select r from base)) / (count(*) + 50) as r from train group by all),
  co  as (select company, (sum(rel) + 50 * (select r from base)) / (count(*) + 50) as r from train group by all),
  chn as (select ch, avg(rel) as r from train group by all)
  select raw.* exclude (row_order),
    case when raw.date_received >= DATE '2025-01-01' then
      round(100 * coalesce(p.r, (select r from base))) end::utinyint as score_a,
    case when raw.date_received >= DATE '2025-01-01' then
      5 * round(20 * greatest(0, least(1,
      coalesce(pi_.r, (select r from base))
      + coalesce(co.r, (select r from base)) - (select r from base)
      + coalesce(chn.r, (select r from base)) - (select r from base)))) end::utinyint as score_b
  from raw
  left join p   on raw.product = p.product
  left join pi_ on raw.product = pi_.product and raw.issue is not distinct from pi_.issue
  left join co  on raw.company = co.company
  left join chn on chn.ch = case when raw.submitted_via in ('Web', 'Web Referral', 'Mobile') then 'online' else 'other' end
  order by raw.row_order   -- keep the original row order: it compresses much better
) to '${TMP}' (format parquet, compression zstd, compression_level 19, row_group_size 1000000)`;

const before = fs.statSync(FILE).size;
execSync('malloyyo sql', { input: sql, stdio: ['pipe', 'inherit', 'inherit'] });
fs.renameSync(TMP, FILE);
console.log(`scores added: ${(before / 1e6).toFixed(1)} MB -> ${(fs.statSync(FILE).size / 1e6).toFixed(1)} MB`);
