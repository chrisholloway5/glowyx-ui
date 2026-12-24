import { WaffleChart } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const parts = [
  { part: "Wind", share: 50 },
  { part: "Solar", share: 30 },
];

function Energy() {
  return (
    <WaffleChart
      data={parts}
      index="part"
      series={{ key: "share", label: "Share" }}
      total={100}
      label="Energy by source"
      locale="en-US"
      defaultValue={null}
      data-testid="energy"
      style={{ maxWidth: "24rem" }}
    />
  );
}

/** Where only its content could give the chart a width. */
function Alone() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
      <WaffleChart
        data={parts}
        index="part"
        series={{ key: "share", label: "Share" }}
        label="Energy by source"
        locale="en-US"
        data-testid="alone"
        size="sm"
        legend="none"
      />
      <p>Energy</p>
    </div>
  );
}

/** An icon with a size of its own, as icon libraries draw them. */
function Icons() {
  return (
    <WaffleChart
      data={parts}
      index="part"
      series={{ key: "share", label: "Share" }}
      label="Energy by source"
      locale="en-US"
      data-testid="icons"
      cells={4}
      columns={2}
      legend="none"
      mark={
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <rect width="24" height="24" />
        </svg>
      }
    />
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <>
    <Energy />
    <Alone />
    <Icons />
  </>,
);
