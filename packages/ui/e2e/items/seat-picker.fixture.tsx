import { SeatPicker, seatBlock } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const seats = seatBlock({ rows: 10, perRow: 20, aisleAfter: 10 }).map((seat) =>
  seat.id === "A-2" ? { ...seat, status: "taken" as const } : seat,
);

function App() {
  const [value, setValue] = useState<string[]>([]);
  return (
    <>
      <SeatPicker seats={seats} max={4} value={value} onValueChange={setValue} />
      <output>{value.join(" ") || "none"}</output>
      <div style={{ height: 1500 }} />
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
