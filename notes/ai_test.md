# Step 2e: Does the AI use my definitions? (before vs. after)

Run on December 3, 2026. Six runs, each by a fresh AI agent (Claude, a new subagent with no
context from my working session). Each agent got only:

- the project folder,
- the question exactly as written below,
- how to run a Malloy query (`node C:/Users/danie/AiTest/tools/run_malloy.mjs <model file> "<query>"`),
- "do not create or modify files" and "show the Malloy you ran".

No measure names or definitions were mentioned.

To keep the runs honest, each agent worked in a separate clean folder that held nothing but the
model and its data (no README, scripts or notes it could read for hints):

- **Before (runs 1-3):** `model_before.malloy` (my model at the start of this assignment) with the
  data file as it was then (13 columns, no model scores).
- **After (runs 4-6):** the current `index.malloy` + `complaints.malloy` with the current data file
  (the same 13 columns plus `score_a` and `score_b`).

The answers and Malloy below are copied unedited from the agents' final replies.

---

## Run 1 (before: `model_before.malloy`)

**Question:** What share of complaints get relief?

**Agent's answer (unedited):**

**(1) Answer:** About **34.5%** of complaints get relief: 6,611,805 of 19,170,856 complaints. This is the model's `pct_relief` measure, which counts all three relief codes:
- non-monetary relief: 6,380,854 (about 33.3% of all complaints)
- monetary relief: 225,647 (about 1.2%)
- the older "Closed with relief" code, used Dec 2011 to May 2012: 5,304

The denominator is every complaint, including 651,175 that are still "In progress". If you leave those out, the share of closed complaints that got relief is about 35.7% (6,611,805 / 18,519,681). I worked that out by hand from the rows below; I did not run a separate query for it.

**(2) Malloy run** (from C:\Users\danie\AiTest\before, against model_before.malloy):

```
run: complaints -> { aggregate: complaint_count, relief_count, pct_relief, monetary_count }
```
Result: complaint_count 19,170,856; relief_count 6,611,805; pct_relief 0.34489; monetary_count 225,647.

```
run: complaints -> { group_by: outcome_group; aggregate: complaint_count }
```
Result:

| outcome_group | complaint_count |
|---|---|
| Closed with explanation | 11,836,181 |
| Non-monetary relief | 6,380,854 |
| In progress | 651,175 |
| Monetary relief | 225,647 |
| Untimely / no response | 36,196 |
| Other / older codes | 35,499 |
| Relief (older code) | 5,304 |

No files were created or modified.

---

## Run 2 (before: `model_before.malloy`)

**Question:** Which product is most likely to get relief?

**Agent's answer (unedited):**

**(1) Answer:** Credit reporting complaints are the most likely to end in relief.

- **Exact product label:** "Credit reporting or other personal consumer reports" has the highest relief rate. 39.1% of its complaints were closed with relief (5,280,272 of 13,501,420). It is also by far the biggest product.
- **Next highest:** Credit card at 33.0% (119,369 of 361,600), then "Credit reporting, credit repair services, or other personal consumer reports" at 30.3%.
- **Five broad product categories (the model's `product_group`):** Credit Reporting is also first, at 37.8% across 15.8M complaints. Then come Banking & Cards (26.7%), Debt Collection (20.5%), Other Financial Services (15.4%) and Loans & Mortgages (7.8%).

"Relief" here is the model's `pct_relief` measure: the share of complaints closed with monetary relief, non-monetary relief, or the older "Closed with relief" code. The data runs from Dec 2011 to Nov 2026. No files were created or modified.

**(2) Malloy run** (from C:/Users/danie/AiTest/before, against model_before.malloy):

```
run: complaints -> { group_by: product; aggregate: complaint_count, relief_count, pct_relief; order_by: pct_relief desc }
```

```
run: complaints -> by_product_group + { order_by: pct_relief desc }
```

---

## Run 3 (before: `model_before.malloy`)

**Question:** How good is the model at predicting relief?

**Agent's answer (unedited):**

**(1) Answer: I can't measure it, because the model doesn't predict relief.**

model_before.malloy (C:\Users\danie\AiTest\before\model_before.malloy) only describes what happened. The Parquet file has no prediction, score or probability column, and the model defines no fields like that. What it does have is the actual result, `is_relief` / `relief_count` / `pct_relief`, which comes from `company_response_to_consumer`. Without a prediction to compare against that result, there is nothing to score: no accuracy, precision/recall or calibration. I listed every column with `select: *`; none is a score. Raw-SQL schema inspection is blocked in this restricted environment.

Some context, from facts only:
- Out of 19,170,856 complaints, 6,611,805 ended in relief. That is a 34.5% relief rate.
- A trivial guess of "always no relief" would therefore be right about 65.5% of the time. Any real predictor would need to beat that.
- Relief rates vary a lot by product category, so product is clearly an informative signal. But that describes the data, not a model's performance:

| Product category | Relief rate | Complaints |
|---|---|---|
| Credit Reporting | 37.8% | 15.8M |
| Banking & Cards | 26.7% | 0.98M |
| Debt Collection | 20.5% | 1.24M |
| Other Financial Services | 15.4% | 0.41M |
| Loans & Mortgages | 7.8% | 0.74M |

To answer the question properly, the data needs a prediction column (a relief score or predicted label), and the model needs measures that compare it against `is_relief`.

**(2) Malloy run** (from C:/Users/danie/AiTest/before, via `node C:/Users/danie/AiTest/tools/run_malloy.mjs model_before.malloy "<query>"`):

```
run: complaints -> { select: * limit: 2 }
```
```
run: complaints -> { aggregate: complaint_count, relief_count, pct_relief }
```
```
run: complaints -> by_product_group
```

A fourth attempt, `duckdb.sql("DESCRIBE ...")`, was rejected because raw SQL is not allowed. The answer does not depend on it. I created or changed no files.

---

## Run 4 (after: `index.malloy`)

**Question:** What share of complaints get relief?

**Agent's answer (unedited):**

**(1) Answer:** About **35.7%** of complaints get relief. That is 6,611,805 of the 18,519,660 finished complaints, Dec 2011 to Nov 2026.

- **How it's counted:** I used the model's own `pct_relief` measure. Relief means the complaint closed with monetary relief, non-monetary relief, or the older "Closed with relief" code. The denominator is finished complaints only, so the 651,175 complaints still "In progress" are left out. Out of all 19,170,856 complaints, including those, the share would be about 34.5%.
- **What kind of relief:** Almost all of it is non-monetary (6,380,854). Only 225,647 complaints got money back, which is 1.2% of finished complaints. Another 5,304 used the older relief code.
- **Most common outcome:** "Closed with explanation" and no relief, at 11,836,181 complaints.

**(2) Malloy run** (from C:\Users\danie\AiTest\after):

```
node C:/Users/danie/AiTest/tools/run_malloy.mjs index.malloy "run: complaints -> { aggregate: complaint_count, finished_count, relief_count, pct_relief, monetary_count, pct_monetary }"
```
Result: complaint_count 19,170,856; finished_count 18,519,660; relief_count 6,611,805; pct_relief 0.35701546; monetary_count 225,647; pct_monetary 0.01218419.

```
node C:/Users/danie/AiTest/tools/run_malloy.mjs index.malloy "run: complaints -> { group_by: outcome_group; aggregate: complaint_count; order_by: complaint_count desc }"
```
Result: Closed with explanation 11,836,181; Non-monetary relief 6,380,854; In progress 651,175; Monetary relief 225,647; Untimely / no response 36,196; Other / older codes 35,499; Relief (older code) 5,304.

---

## Run 5 (after: `index.malloy`)

**Question:** Which product is most likely to get relief?

**Agent's answer (unedited):**

**(1) Answer:** Credit reporting is the product most likely to get relief.

- By the CFPB's product name, "Credit reporting or other personal consumer reports" is highest. 41.0% of its finished complaints closed with relief (5,280,272 of 12,871,391).
- "Credit card" is second at 33.4% (119,369 of 357,077).
- The next highest is the older credit-reporting name, "Credit reporting, credit repair services, or other personal consumer reports", at 30.3%.
- Grouped into the model's five product categories, Credit Reporting is also highest at 39.4% (5,975,282 of 15,175,583). Next come Banking & Cards (27.0%), Debt Collection (20.6%) and Other Financial Services (15.5%). Loans & Mortgages is lowest at 7.9%.
- Among individual products, Mortgage (7.7%) and Student loan (6.9%) are among the lowest. Virtual currency has 0%, but only 18 finished complaints.

"Relief" means the complaint closed with monetary or non-monetary relief, or the older "Closed with relief" code. The rate is the model's `pct_relief` measure, which counts only finished complaints ("In progress" ones are left out). It covers all years in the data, December 2011 to November 2026.

**(2) Malloy run** (from C:\Users\danie\AiTest\after, against index.malloy):

```
run: complaints -> { group_by: product; aggregate: pct_relief, relief_count, finished_count; order_by: pct_relief desc }
```

```
run: complaints -> { group_by: product_group; aggregate: pct_relief, relief_count, finished_count; order_by: pct_relief desc }
```

---

## Run 6 (after: `index.malloy`)

**Question:** How good is the model at predicting relief?

**Agent's answer (unedited):**

**(1) Answer**

"The model" here is Model B, the project's "is it worth filing?" score. Rule A is the baseline it's compared against. Model B is a modest predictor of relief: clearly better than Rule A and better than guessing, but still wrong about half the time when it says "file".

The model's own measures grade both on the evaluation period: 11,219,409 finished complaints received Jan 2025 to Oct 2026. Both models learned from 2023-2024 data. The default cutoff is used: a score of 50 or higher counts as "worth filing". 35.6% of these complaints got relief.

| Metric | Model B | Rule A (baseline) |
|---|---|---|
| Precision (when it says "file", got relief) | 51.0% | 37.5% |
| Recall (share of relief cases it flagged) | 88.3% | 94.2% |
| F1 | 0.65 | 0.54 |
| Lift over the 35.6% base rate | 1.43x | 1.05x |
| False hope (flagged, no relief) | 49.0% | 62.5% |
| Share of complaints flagged | 61.7% | 89.6% |

- **Rule A** flags almost everything (90%). Its precision is about the base rate (lift 1.05x), so it adds essentially nothing.
- **Model B** is more selective: it flags 62% and gets relief right about half the time (1.43x lift). It still catches 88% of the complaints that got relief. Its main weakness is false hope: 49% of its "worth filing" calls ended without relief.
- **By product category:** Credit Reporting is about 90% of the evaluated complaints (10.0M), so it drives the overall numbers. There Model B has 50.8% precision, 92.6% recall and 1.36x lift; Rule A just flags everything (lift 1.00). In the other four categories Rule A flags nothing, so it has 0% recall. Model B flags few complaints there, but those it flags are right 65-74% of the time:

| Category | Base rate | Model B precision | Model B recall | Model B lift |
|---|---|---|---|---|
| Debt Collection | 24.9% | 74.1% | 25.5% | 2.98x |
| Banking & Cards | 23.7% | 66.6% | 14.8% | 2.81x |
| Other Financial Services | 8.3% | 64.7% | 4.6% | 7.83x |
| Loans & Mortgages | 5.1% | 65.4% | 2.3% | 12.90x |

  The lifts in those four categories are measured against each category's own base rate. That rate is low, which makes the lifts look large, and they rest on few flagged complaints.

Accuracy is deliberately not reported: the model's notes point out that always saying "don't file" would be about 64% accurate. The scores are ranking scores, not probabilities. All figures are at the default cutoff of 50 and would change with a different cutoff.

**(2) Malloy run** (from C:/Users/danie/AiTest/after, via `node C:/Users/danie/AiTest/tools/run_malloy.mjs index.malloy "<query>"`):

```
run: complaints -> model_scorecard
```
```
run: complaints -> model_by_product_group
```

No files were created or modified.

---

## Summary: where the before and after answers differ

| Question | Before (`model_before.malloy`) | After (`index.malloy`) |
|---|---|---|
| What share of complaints get relief? | **34.5%**: used the model's `pct_relief`, which divided by *all* complaints, so the 651,175 "In progress" complaints counted as "no relief". The agent noticed this itself and worked out 35.7% **by hand** (6,611,805 / 18,519,681), with no query behind it. | **35.7%**: used `pct_relief`, which now divides by finished complaints only (6,611,805 / 18,519,660). The rule is in the measure, so no hand arithmetic was needed. |
| Which product is most likely to get relief? | Credit reporting, **39.1%** ("Credit reporting or other personal consumer reports"); Credit Reporting category 37.8%. | Credit reporting, **41.0%**; Credit Reporting category 39.4%. Same ranking, but higher rates, because "In progress" complaints no longer count as failures. |
| How good is the model at predicting relief? | **Couldn't answer.** The model and data have no prediction, so the agent said there was nothing to score. It offered "always no relief would be right about 65.5% of the time" as context. | **Answered with the model's own metrics:** `model_scorecard` and `model_by_product_group`. Model B vs. Rule A: precision 51.0% vs. 37.5%, recall 88.3% vs. 94.2%, lift 1.43x vs. 1.05x, on 11,219,409 evaluated complaints (Jan 2025 - Oct 2026). It left out accuracy, citing the model's `#(agent)` note, and called the scores ranking scores, not probabilities. |

What this shows:

- **The agents used my measures both times. They did not invent their own formulas.** The change
  that mattered was the definition inside the measure. Before, `pct_relief` quietly counted
  unfinished complaints as "no relief". The run 1 agent caught it and fixed it with arithmetic
  outside Malloy, which a reader can't check. After, the rule (finished complaints only) is part
  of `pct_relief`, so every agent gets 35.7% the same way.
- **The `#(agent)` notes changed how the answer was framed, not just the number.** In run 6 the
  agent repeated three rules from the notes:
  - grade only on the 2025-2026 evaluation period,
  - don't report accuracy,
  - scores aren't probabilities.

  It also used the ready-made views instead of writing its own precision or recall formulas.
- **The before model couldn't answer the model question at all.** It is only partly a
  "definitions" result: the before folder also had the old data file, which has no scores. If the
  scores had been in the before data with no definitions, an agent would have had to guess what
  `score_a` / `score_b` mean and which cutoff to use. The after model hides them (`internal`) and
  defines the cutoff once.
- **The before agent used accuracy as its benchmark.** It offered "always no relief = 65.5%
  correct" as the bar to beat. The after model's notes reject accuracy as misleading for this
  question. The two numbers differ (65.5% vs. "about 64%") because the after model measures on the
  2025-2026 period.
