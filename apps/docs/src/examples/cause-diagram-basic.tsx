import { CauseDiagram } from "glowyx-ui";

export default function CauseDiagramBasic() {
  return (
    <CauseDiagram
      problem="Orders arrive late"
      causes={[
        {
          id: "people",
          label: "People",
          items: ["New packers in training", "No cover on Mondays"],
        },
        {
          id: "process",
          label: "Process",
          items: ["Labels printed twice", "Orders checked by hand"],
        },
        {
          id: "stock",
          label: "Stock",
          items: [
            { label: "Counts are wrong", items: ["Returns booked a day later"] },
            "Large boxes run out",
          ],
        },
        {
          id: "carrier",
          label: "Carrier",
          items: ["One pickup a day", "Rural routes take longer"],
        },
      ]}
      className="w-full"
    />
  );
}
