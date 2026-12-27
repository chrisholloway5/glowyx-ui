import { ErrorBudget } from "glowyx-ui";

const points = [
  { at: "2026-05-04", bad: 4, total: 4320 },
  { at: "2026-05-09", bad: 31, total: 7200 },
  { at: "2026-05-15", bad: 17, total: 8640 },
  { at: "2026-05-22", bad: 3, total: 10_080 },
];

export default function ErrorBudgetUsedUp() {
  return (
    <ErrorBudget
      label="Sign-in, May"
      showLabel
      size="sm"
      target={0.999}
      window={{ from: "2026-05-01", to: "2026-05-31" }}
      points={points}
      locale="en-US"
    />
  );
}
