import { PyramidDiagram } from "glowyx-ui";

const parts = [
  { id: "news", label: "What happened", detail: "Who, what, when and where." },
  { id: "facts", label: "The details", detail: "Numbers and quotes." },
  { id: "background", label: "Background", detail: "What readers can do without." },
];

export default function PyramidDiagramDown() {
  return (
    <PyramidDiagram
      layers={parts}
      direction="down"
      labels="side"
      label="How to order a news story"
      className="w-full max-w-lg"
    />
  );
}
