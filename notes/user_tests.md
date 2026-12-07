# User Test Notes

Two A/B tests with people who would use the dashboard, held December 6, 2026. Each session had a 5-second test, two decision tasks, an A/B comparison of the old and new Should I File? page, and the five interview questions. Tester 1 was in person and Tester 2 was by phone.

- **Task A (consumer, Should I File?):** a Capital One credit card charge the bank won't fix. Should they file a complaint, and which number convinced them?
- **Task B (manager, Model Evaluation):** which model and cutoff should power a public "Should I file?" tool, and which number convinced them?

## Notes

| | Tester 1 | Tester 2 |
|---|---|---|
| Role | Friend who works as an accountant | Friend who works as a property manager |
| 5-second test: what stood out | The recommendation and the KPI cards | The recommendation section, and the two colorful dots that briefly introduce the models |
| Task A: decision and convincing number | The filters were easy to use and the information was clear; the "out of 100" snapshot was convincing | The filters were easy to use; the first number that convinced them was the "out of 100" snapshot |
| Task A: where they got stuck | It took them some time to find the correct issue, and they didn't like the consumer group comparison chart | Didn't get stuck |
| Task B: model, cutoff and convincing number | Chose Model B, convinced by the recommendation and the KPI cards | Chose Model B because it seemed more accurate, and the recommendation section backed up that choice |
| Task B: where they got stuck | The charts were a little confusing, and the KPI cards were too wordy and hard to understand | Didn't get stuck |
| A/B: which version won, and why | The new version: its KPI cards are clearer, the colors make it more pleasant to look at, and the advice is bigger | The new page: it tells you to use the filters, it is visually clearer, and the data breakdown makes more sense. The old version is too simple |
| A/B: what they talked about | The KPI cards, the colors and the bigger advice | The filter instruction and the data breakdown |
| Q1: first thing they want to know | Whether they should file, and they could find it | Whether they should file, and they could find it; they felt well informed |
| Q2: what they expected on hover or click | To see the number breakdown, which worked | To see more information and the numbers, which worked |
| Q3: menu used most / ignored | Used the filters the most; ignored some of the more complicated looking charts | Used the filters and charts on the Should I File? page the most; ignored some of the more complicated charts on the manager page |
| Q4: confusing words or numbers | The KPI cards and the charts on the manager page, at first glance | The cutoff charts on the manager page; the cutoff metric needs to be explained better |
| Q5: what's missing | Nothing | Nothing |
| Change ideas | Remove the consumer group chart from Should I File?; simplify the KPI cards and the recommendation on the manager page | Explain the cutoff in very simple words, maybe as the chart subtitle. Make the title "Outside credit reporting, only Model B helps" clearer by adding "of". Move the chart legends to the top of the charts on Should I File? |

## Changes made

**After Tester 1**
- Should I File?: removed the consumer group chart, made the KPI numbers bigger, made the "pick your product" instruction bigger, and added section headings.
- Model Evaluation: rewrote the KPI cards as plain questions with a short verdict, made the Model A and Model B descriptions bigger, shortened the page title, and made the recommendation box stand out with a border and bullet points.

**After Tester 2**
- Model Evaluation: added a plain sentence explaining the cutoff under the cutoff chart and a hint next to the Cutoff menu, and renamed the chart title to "Outside of credit reporting, only Model B ever says 'file'".
- Should I File?: moved every chart legend above its chart.
