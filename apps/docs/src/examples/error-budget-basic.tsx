import { ErrorBudget } from "glowyx-ui";

const points = Array.from({ length: 16 }, (_, i) => ({
  at: Date.UTC(2026, 4, i + 2),
  bad: i === 6 ? 9 : i % 4 === 0 ? 1.5 : 0.3,
  total: 1440,
}));

export default function ErrorBudgetBasic() {
  return (
    <ErrorBudget
      label="Website, May"
      showLabel
      target={0.999}
      window={{ from: "2026-05-01", to: "2026-06-01" }}
      points={points}
      locale="en-US"
    />
  );
}
