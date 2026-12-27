import { ErrorBudget } from "glowyx-ui";

// The points of the last day are half an hour apart: something has gone wrong this morning.
const calm = Array.from({ length: 12 }, (_, i) => ({
  at: Date.UTC(2026, 4, i + 2),
  bad: 40,
  total: 200_000,
}));
const today = Array.from({ length: 21 }, (_, i) => ({
  at: Date.UTC(2026, 4, 13, 0, (i + 1) * 30),
  bad: i < 15 ? 1 : 500,
  total: 4000,
}));

export default function ErrorBudgetBurning() {
  return (
    <ErrorBudget
      label="Payments, requests in May"
      showLabel
      target={0.999}
      unit="requests"
      window={{ from: "2026-05-01", to: "2026-06-01" }}
      points={[...calm, ...today]}
      locale="en-US"
    />
  );
}
