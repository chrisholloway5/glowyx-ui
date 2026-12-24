import { WaffleChart } from "glowyx-ui";

const sources = [
  { source: "Wind", share: 34 },
  { source: "Solar", share: 27 },
  { source: "Hydro", share: 21 },
  { source: "Gas", share: 18 },
];

export default function WaffleChartBasic() {
  return (
    <WaffleChart
      data={sources}
      index="source"
      series={{ key: "share", label: "Terawatt hours" }}
      label="Energy by source"
      unitLabel="Each square is 1%"
      locale="en-US"
      className="mx-auto w-full max-w-sm"
    />
  );
}
