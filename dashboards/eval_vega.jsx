// Step 5b, layer 1 of 3: the KEY VIEW with Vega-Lite (<VegaChart>). Query: eval_vega.malloy.
// The spec lives in shared/keyview.jsx, so the Model Evaluation page draws exactly this chart.
// Two tooltip designs (switch with ?~tip=vega or ?~tip=readout):
//   design 1 "vega":    Vega-Lite's own tooltip encoding (a box next to the mouse)
//   design 2 "readout": the numbers written in a line above the chart (KEPT: see notes/layer_comparison.md)
import React from "react";
import { useUrlState } from "@malloyyo/dashboard";
import { ErrorNote, Chart, useRows } from "./shared/ui.jsx";
import { LayerPage, keyViewRows, keyViewSpec, keyViewTitle } from "./shared/keyview.jsx";

export default function Dashboard({ givens }) {
  const q = useRows("key_view", givens);
  const [tip] = useUrlState("tip", "readout");
  const order = q.rows.map((r) => r.product_group);
  return (
    <LayerPage current="eval_vega" layer="Vega-Lite" title={keyViewTitle(q.rows)} loading={q.loading}>
      <ErrorNote error={q.error} />
      {order.length > 0 && <Chart spec={keyViewSpec(order, { width: 640, tooltip: tip })} rows={keyViewRows(q.rows)} />}
    </LayerPage>
  );
}
