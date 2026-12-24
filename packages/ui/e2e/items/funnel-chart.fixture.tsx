// Charts with awkward numbers and names, for funnel-chart.spec.ts.
import { createRoot } from "react-dom/client";
import { FunnelChart } from "../../src/components/charts/funnel-chart.js";

const people = { key: "people", label: "People" } as const;
const stages = [
  { step: "Application received", people: 1840 },
  { step: "First conversation", people: 620 },
  { step: "Task", people: 310 },
  { step: "Interview with the team", people: 140 },
  { step: "Offer", people: 40 },
  { step: "Hired", people: 30 },
];

/** Side by side in a wide place. */
export function Horizontal() {
  return (
    <FunnelChart
      data={stages}
      index="step"
      series={people}
      orientation="horizontal"
      shape="smooth"
      label="Hiring"
      locale="en-US"
    />
  );
}

/** More steps than a usual place has room for side by side. */
export function Many() {
  const steps = Array.from({ length: 12 }, (_, i) => ({
    step: `Step ${i + 1}`,
    people: 1200 - i * 90,
  }));
  return (
    <FunnelChart
      data={steps}
      index="step"
      series={people}
      orientation="horizontal"
      highlightDrop
      label="Twelve steps"
      locale="en-US"
      className="max-w-3xl"
    />
  );
}

/** Missing, zero and larger steps, and a word that doesn't fit. */
export function Odd() {
  return (
    <FunnelChart
      data={[
        { step: "Donaudampfschifffahrtsgesellschaft", people: 12345678 },
        { step: "Not counted yet", people: null },
        { step: "Nobody", people: 0 },
        { step: "Back again", people: 14345678 },
      ]}
      index="step"
      series={people}
      rate="both"
      shape="steps"
      highlightDrop
      defaultValue="Back again"
      label="Odd steps"
      locale="en-US"
      className="max-w-md"
    />
  );
}

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <main style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 24, padding: 16 }}>
      <Horizontal />
      <Many />
      <Odd />
    </main>,
  );
