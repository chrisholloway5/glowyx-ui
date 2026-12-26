import { VennDiagram } from "glowyx-ui";

export default function VennDiagramThree() {
  return (
    <VennDiagram
      sets={[
        { id: "bus", label: "Bus", size: 420 },
        { id: "bike", label: "Bike", size: 310 },
        { id: "car", label: "Car", size: 260 },
      ]}
      overlaps={[
        { sets: ["bus", "bike"], size: 130 },
        { sets: ["bus", "car"], size: 60 },
        { sets: ["bike", "car"], size: 70 },
        { sets: ["bus", "bike", "car"], size: 12 },
      ]}
      countHeader="People"
      label="How people get to work"
      locale="en-US"
      className="w-full max-w-md"
    />
  );
}
