import { PyramidDiagram } from "glowyx-ui";

const kinds = [
  { id: "e2e", label: "End to end" },
  { id: "integration", label: "Integration" },
  { id: "unit", label: "Unit" },
];

export default function PyramidDiagramBasic() {
  return <PyramidDiagram layers={kinds} label="Kinds of tests" className="w-full max-w-lg" />;
}
