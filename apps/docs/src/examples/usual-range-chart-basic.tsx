import { UsualRangeChart } from "glowyx-ui";

// Ten years of made-up daily visitors of a garden centre: most in spring, and a slow spring this year.
const visitors = Array.from({ length: 10 * 365 + 130 }, (_, i) => {
  const date = new Date(Date.UTC(2016, 0, 1 + i));
  const season = 220 + 140 * Math.sin((i / 365) * 2 * Math.PI - 1.2);
  const slow = date.getUTCFullYear() === 2026 && date.getUTCMonth() >= 3 ? 0.55 : 1;
  // No two years are alike.
  const year = 1 + ((date.getUTCFullYear() * 3) % 7) / 25;
  return {
    date: date.toISOString().slice(0, 10),
    value: Math.round((season * year + ((i * 61) % 47)) * slow),
  };
});

export default function UsualRangeChartBasic() {
  return (
    <UsualRangeChart
      data={visitors}
      valueLabel="Visitors"
      label="Visitors this year"
      className="w-full max-w-xl"
    />
  );
}
