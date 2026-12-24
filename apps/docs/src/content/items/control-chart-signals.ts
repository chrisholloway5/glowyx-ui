import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "control-chart-signals",
  title: "Control Chart Signals",
  description: "The usual limits of a process, and which of its values are out of the ordinary.",
  exports: [
    "controlLimits",
    "controlSignals",
    "ControlKind",
    "ControlLimits",
    "ControlLimitsOptions",
    "ControlSignal",
  ],
} as const satisfies Item;
