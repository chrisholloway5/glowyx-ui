import { SmallMultiples } from "glowyx-ui";

const weeks = ["W1", "W2", "W3", "W4", "W5", "W6", "W7", "W8"];

const plans = {
  Free: [100, 61, 44, 36, 31, 28, 26, 25],
  Starter: [100, 78, 66, 59, 54, 51, 49, 47],
  Team: [100, 89, 82, 78, 75, 73, 72, 71],
  Business: [100, 94, 90, 88, 86, 85, 84, 84],
  Education: [100, 83, 79, 70, 72, 58, 55, 41],
  Partner: [100, 91, 85, 71, 66, 64, 63, 62],
};

const retention = Object.entries(plans).flatMap(([plan, shares]) =>
  shares.map((share, i) => ({ plan, week: weeks[i] ?? "", share: share / 100 })),
);

export default function SmallMultiplesGhost() {
  return (
    <SmallMultiples
      data={retention}
      index="week"
      groupKey="plan"
      series={[{ key: "share", label: "Still active" }]}
      ghost
      columns={3}
      label="Customers still active after sign-up, by plan"
      format={{ style: "percent" }}
      locale="en-US"
      className="w-full max-w-3xl"
    />
  );
}
