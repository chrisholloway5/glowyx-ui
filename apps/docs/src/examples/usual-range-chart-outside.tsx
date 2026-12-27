import { UsualRangeChart } from "glowyx-ui";

// Water used in a building, litres a day, with a leak since the middle of May.
const water = Array.from({ length: 8 * 365 + 150 }, (_, i) => {
  const date = new Date(Date.UTC(2018, 0, 1 + i));
  const leak = date >= new Date(Date.UTC(2026, 4, 12)) ? 900 : 0;
  // No two years are alike.
  const year = ((date.getUTCFullYear() * 5) % 7) * 90;
  return {
    date: date.toISOString().slice(0, 10),
    value: 2100 + year + ((i * 137) % 330) + leak,
  };
});

export default function UsualRangeChartOutside() {
  return (
    <UsualRangeChart
      className="w-full max-w-xl"
      data={water}
      valueLabel="Litres"
      label="Water used a day"
      show={["band", "middle"]}
      size="sm"
    />
  );
}
