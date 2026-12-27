import { UsualRangeChart } from "glowyx-ui";

// Ticket sales of a theatre, whose season begins in September.
const tickets = Array.from({ length: 7 * 365 + 100 }, (_, i) => {
  const date = new Date(Date.UTC(2019, 8, 1 + i));
  const winter = 120 + 80 * Math.cos(((i - 100) / 365) * 2 * Math.PI);
  // No two years are alike.
  const year = 1 + ((date.getUTCFullYear() * 3) % 7) / 20;
  return {
    date: date.toISOString().slice(0, 10),
    value: Math.round(winter * year + ((i * 29) % 41)),
  };
});

export default function UsualRangeChartMonths() {
  return (
    <UsualRangeChart
      className="w-full max-w-xl"
      data={tickets}
      yearStart="09-01"
      smooth={28}
      valueLabel="Tickets"
      label="Tickets sold this season"
    />
  );
}
