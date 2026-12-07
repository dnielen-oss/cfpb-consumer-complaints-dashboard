# Decision Brief & Reflection

## Part 1: Executive Decision Brief

### Business Context & Analytical Models Compared

For this assignment, I imagined a manager at a consumer advice organization who wants to add a public "Should I file?" tool to their website. The manager has to decide which model should power it and at what cutoff. Model A, my baseline, says "file" when the complaint's product got relief often in 2023 and 2024. Model B starts from the relief rate for the product and issue together, then adjusts it for the company and how the complaint was filed. Both models learned only from 2023 and 2024, and I tested them on 11.2 million finished complaints from January 2025 to October 2026. I chose those years, with the help of AI, because relief rates changed a lot over time, from 9% in 2020 to 51% in 2024, so older years would have taught the models outdated patterns, and testing on later complaints shows how the models would do for someone filing today. Each complaint gets a score from 0 to 100, and every complaint at or above the cutoff is told to file. I built two dashboards around this decision. The Model Evaluation dashboard helps the manager compare the two models, and the Should I File? dashboard is the consumer tool itself, which uses the winning model to show people what happened to complaints like theirs and whether filing is likely to be worth it.

### Performance Metrics Chosen & Why

I defined relief from filing a complaint with the CFPB as money back or a fix, counted only among finished complaints. Each metric is a measure in my Malloy model and only uses the 2025 to 2026 test period. My main metric is precision, which asks how often relief followed when a model said "file," because false hope is a costly mistake for a consumer. I also used recall, the share of relief cases a model told to file, since a model can look precise by rarely saying yes. Lift shows how much better a model is than guessing. I left out accuracy, because it can be misleading here. Only 35.6% of complaints got relief, so a model that tells everyone not to file would still be 64.4% accurate while helping nobody.

### Model Evaluation Results

At a cutoff of 50, Model B is right 51.0% of the time it says "file," compared to 37.5% for Model A. Its lift is 1.43, while Model A's is 1.05, so based on these results, Model A barely beats regular guessing. Model A catches more relief cases (94.2% versus 88.3%), but this is only the case because it tells about 90% of people to file. Outside of credit reporting, Model A never says "file" at all, while Model B is right 74% of the time in Debt Collection and 67% in Banking and Cards, where the average is around 25%. Its weakness there is strictness, since it only catches 26% and 15% of relief cases.

### Strategic Business Recommendation

I recommend Model B with a cutoff of 50 for credit reporting and 30 for all other products. For credit reporting, a cutoff of 30 would drop the lift to 1.07, no better than regular guessing. For other products, it raises the relief cases found from 26% to 40% in Debt Collection and from 15% to 30% in Banking and Cards, while staying more than twice as good as guessing. One limitation is that the models learned from years when relief was more common (48.6%), so the scores should be read as a ranking, not a probability. After rollout, I would check Model B's precision every month, because relief rates change from year to year.

## Part 2: Technical & Design Reflection

### Before and after the semantic model

My old model did not clearly define some of its key numbers. The previous relief rate counted complaints still in progress as "no relief," and it could not evaluate a prediction. In my improved model, relief is defined once inside the pct_relief measure. I added precision, recall, F1, lift, and "false hope" measures for both models, hid eight raw columns with access modifiers, and, with the help of AI, wrote three agent rules about what relief means, never using accuracy, and scores not being probabilities. When I asked fresh AI agents what share of complaints get relief, the old model gave 34.5%, and the agent had to fix the definition by hand. The new model answered 35.7% straight from my measure.

### Vega-Lite vs. React vs. Plotly

|  | **Vega-Lite** | **React** | **Plotly** |
|---|---|---|---|
| How long did it take to get right? | Quick, but its tooltip didn't work. | Took the longest, because React has no ready-made charts, so the bars and hover card had to be coded one by one. | In between, quick to draw but two bugs had to be fixed before it was right. |
| How does it look? | Clean, but the hover text is easy to miss. | The cleanest, and it matches the style of my dashboard. | Fine, but the zoom toolbar is clutter for the types of charts I have. |
| How good is the mouse-over? | The weakest, just a line of text. | The best, a clear floating card. | Good, after customizing it. |
| What would make you choose it? | I would choose this when I need a quick, standard chart. | I would choose this when I want a clear chart that matches my dashboard and has a clear hover card. | I would choose this when people need to zoom in, like on a map or a long timeline. |

I chose React for both main dashboards. It looked the cleanest when hovering over the charts, and it fit best with the rest of my dashboard's design, so the charts feel like part of the same page instead of something added on.

### Dashboard design & A/B feedback

In the decision task, both testers chose Model B, one because of the recommendation and scorecards, the other because it looked more accurate. Both also preferred the new versions in the A/B test. My friend who works as an accountant found the "out of 100" snapshot convincing, but took a while to find the right issue, thought the manager page's cards were wordy, and said the chart about consumer groups wasn't useful to a consumer. So, I removed that chart, rewrote the scorecards as plain questions with a short verdict, and made the recommendation stand out. My friend who works as a property manager didn't get stuck and liked that the new consumer page tells you to use the filters and breaks down the data more clearly, but found the cutoff confusing. I added a plain sentence explaining it, moved the chart legends above each chart, and made one chart title clearer. Both testers skipped the more complicated charts on the manager page, which showed me those need to stay simple. On my own, following Chapter 24, I replaced the hard-to-read cutoff line charts with simple bars at three cutoffs, so the recommended cutoff is easy to interpret.
