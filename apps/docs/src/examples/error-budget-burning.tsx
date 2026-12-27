import { ErrorBudget } from "glowyx-ui";

// The last points are half an hour apart: something has gone wrong this morning.
const calm = Array.from({ length: 12 }, (_, i) => ({
  at: Date.UTC(2026, 4, i + 2),
  bad: 40,
  total: 200_000,
}));
const burst = Array.from({ length: 6 }, (_, i) => ({
  at: Date.UTC(2026, 4, 13, 8, i * 30),
  bad: 500,
  total: 8000,
}));

export default function ErrorBudgetBurning() {
  return (
    <ErrorBudget
      label="Payments, requests in May"
      showLabel
      target={0.999}
      unit="requests"
      window={{ from: "2026-05-01", to: "2026-05-31" }}
      points={[...calm, ...burst]}
      locale="en-US"
    />
  );
}
