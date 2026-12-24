import { CauseDiagram } from "glowyx-ui";

export default function CauseDiagramMany() {
  return (
    <CauseDiagram
      problem="Guests wait too long for a table"
      colorBy="none"
      size="sm"
      causes={[
        { id: "bookings", label: "Bookings", items: ["Two lists that differ", "No-shows"] },
        { id: "kitchen", label: "Kitchen", items: ["One pass for all orders"] },
        {
          id: "service",
          label: "Service",
          items: ["Bills are asked for twice", "Tables cleared late", "Six new waiters"],
        },
        { id: "room", label: "Room", items: ["Tables for four, guests for two"] },
        { id: "menu", label: "Menu", items: ["Long menu", "Dishes that take 40 minutes"] },
        { id: "payment", label: "Payment", items: ["One card reader"] },
        { id: "season", label: "Season", items: ["Terrace closed by rain"] },
        { id: "neighbours", label: "Neighbours", items: ["Theatre ends at ten"] },
      ]}
      className="w-full"
    />
  );
}
