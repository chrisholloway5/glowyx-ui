import { WaffleChart } from "glowyx-ui";

const person = (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <circle cx="12" cy="5" r="4" />
    <path d="M12 10.5c-4 0-6.5 2.3-6.5 6V22a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5v-5.5c0-3.7-2.5-6-6.5-6Z" />
  </svg>
);

export default function WaffleChartIcons() {
  return (
    <WaffleChart
      data={[{ habit: "Cycle to work", people: 3 }]}
      index="habit"
      series={{ key: "people", label: "People" }}
      total={10}
      cells={10}
      columns={5}
      mark={person}
      label="People who cycle to work"
      unitLabel="3 in 10 people cycle to work"
      locale="en-US"
      legend="none"
    />
  );
}
