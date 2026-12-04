// Step 5b, layer 2 of 3: the KEY VIEW in plain React (useQuery + divs, no chart library).
// Query: eval_react.malloy (the same as eval_vega and eval_plotly). The chart itself is
// shared/reactkeyview.jsx, which the Model Evaluation page also uses (the React layer was chosen
// for the main dashboard). Every number in the hover text is computed in Malloy.
// Two hover designs (switch with ?~tip=sentence or ?~tip=card):
//   design 1 "sentence": one sentence under the chart updates on hover (the assignment's example)
//   design 2 "card":     a small card appears next to the bar you point at (KEPT: see notes/layer_comparison.md)
import React from "react";
import { useUrlState } from "@malloyyo/dashboard";
import { ErrorNote, useRows } from "./shared/ui.jsx";
import { LayerPage, keyViewTitle } from "./shared/keyview.jsx";
import { ReactKeyView } from "./shared/reactkeyview.jsx";

export default function Dashboard({ givens }) {
  // useRows wraps useQuery and keeps the last rows while new ones load (no blank flash)
  const q = useRows("key_view", givens);
  const [tip] = useUrlState("tip", "card");
  return (
    <LayerPage current="eval_react" layer="React" title={keyViewTitle(q.rows)} loading={q.loading}>
      <ErrorNote error={q.error} />
      <ReactKeyView rows={q.rows} tip={tip} />
    </LayerPage>
  );
}
