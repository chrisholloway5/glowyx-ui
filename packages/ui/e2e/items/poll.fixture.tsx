import { Poll } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const days = [
  { id: "wed", label: "Wednesday", votes: 18 },
  { id: "thu", label: "Thursday, which is the day of the market, so come by bicycle", votes: 34 },
  { id: "fri", label: "Friday", votes: 29 },
];

export function Polls() {
  const [closesAt, setClosesAt] = useState<number>();
  return (
    <div style={{ width: 300, display: "grid", gap: 20 }}>
      <Poll question="Which day?" options={days} data-testid="one" locale="en-US" />
      <Poll question="Which days?" options={days} multiple={2} data-testid="several" />
      <Poll question="Until when?" options={days} closesAt={closesAt} data-testid="closing" />
      <button type="button" onClick={() => setClosesAt(Date.now() + 1500)}>
        Close soon
      </button>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Polls />);
