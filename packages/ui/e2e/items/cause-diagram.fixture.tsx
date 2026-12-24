import { CauseDiagram, type CauseGroup } from "../../src/components/charts/cause-diagram.js";

const long = "A cause that is written out at some length, so that it takes several lines";
const causes: CauseGroup[] = [
  { id: "a", label: "Group A", items: Array.from({ length: 9 }, (_, i) => `${long} ${i}`) },
  { id: "b", label: "Group B", items: ["Short"] },
  { id: "c", label: "Group C with a rather long name", items: ["One", long, "Three"] },
  { id: "d", label: "Group D", items: Array.from({ length: 6 }, (_, i) => `${long} ${i}`) },
  { id: "e", label: "Group E", items: [] },
];

export function Spine() {
  return <CauseDiagram problem="The problem" causes={causes} />;
}
