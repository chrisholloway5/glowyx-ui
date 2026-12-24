import { PyramidDiagram } from "glowyx-ui";

const plans = [
  { id: "company", label: "Company", value: 140 },
  { id: "team", label: "Team", value: 620 },
  { id: "personal", label: "Personal", value: 1480 },
  { id: "free", label: "Free", value: 5260 },
];

export default function PyramidDiagramArea() {
  return (
    <PyramidDiagram
      layers={plans}
      labels="side"
      showValues="share"
      label="Customers by plan"
      showLabel
      description="The area of each layer is its share of 7,500 customers."
      locale="en-US"
      className="w-full max-w-lg"
    />
  );
}
