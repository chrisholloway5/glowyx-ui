import { Stack } from "glowyx-ui";

const tickets = [
  { route: "Lisbon to Porto", day: "14 May", seat: "Coach 3, seat 21" },
  { route: "Porto to Braga", day: "17 May", seat: "Coach 1, seat 8" },
  { route: "Braga to Lisbon", day: "20 May", seat: "Coach 5, seat 40" },
];

export default function StackOverlap() {
  return (
    <Stack overlap={12} width="fill" maxWidth="22rem" render={<ul />}>
      {tickets.map(({ route, day, seat }) => (
        <li key={route} className="rounded-xl border border-border bg-card p-4 text-sm shadow-sm">
          <Stack direction="row" justify="between">
            <span className="font-medium">{route}</span>
            <span className="text-muted-foreground tabular-nums">{day}</span>
          </Stack>
          <p className="mt-7 text-muted-foreground">{seat}</p>
        </li>
      ))}
    </Stack>
  );
}
