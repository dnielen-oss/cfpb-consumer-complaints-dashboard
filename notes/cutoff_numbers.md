# Model B at a lower cutoff, outside of credit reporting

Evaluation period only: finished complaints received January 2025 to October 2026.
Computed December 3, 2026 with the model's own measures (`model_b_precision`, `model_b_recall`,
`model_b_flag_rate`, `model_b_lift`, `eval_count`, `eval_relief_rate`) and the `CUTOFF` given.

| Product category | n evaluated | Base relief rate | Cutoff | Precision | Recall | Share flagged | Lift |
|---|---|---|---|---|---|---|---|
| Banking & Cards | 327,891 | 23.7% | 50 (default) | 66.6% | 14.8% | 5.3% | 2.81x |
| Banking & Cards | 327,891 | 23.7% | **30** | 52.0% | 29.9% | 13.6% | 2.20x |
| Banking & Cards | 327,891 | 23.7% | 25 | 44.5% | 39.3% | 20.9% | 1.88x |
| Debt Collection | 545,292 | 24.9% | 50 (default) | 74.1% | 25.5% | 8.6% | 2.98x |
| Debt Collection | 545,292 | 24.9% | **30** | 63.0% | 40.5% | 16.0% | 2.53x |
| Debt Collection | 545,292 | 24.9% | 25 | 56.4% | 44.5% | 19.6% | 2.27x |
| Credit Reporting (for contrast) | 10,047,784 | 37.5% | 50 (default) | 50.8% | 92.6% | 68.2% | 1.36x |
| Credit Reporting (for contrast) | 10,047,784 | 37.5% | 30 | 40.1% | 98.5% | 92.0% | 1.07x |

Rule A at the same cutoffs: at 50 it flags no Banking & Cards or Debt Collection complaints. At 30
it flags 169,682 Banking & Cards complaints (the credit-card products) and still no Debt
Collection; at 25 it flags all Debt Collection complaints.

Reading: lowering the cutoff from 50 to 30 roughly doubles Model B's recall for Banking & Cards
(14.8% to 29.9%) and Debt Collection (25.5% to 40.5%), while precision stays at 2.2-2.5x the base
rate. For Credit Reporting the same change pushes lift down to 1.07x (almost no better than
guessing), so a single low cutoff for everyone would not work: the lower cutoff only makes sense
outside of credit reporting.
