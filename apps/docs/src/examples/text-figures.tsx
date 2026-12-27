import { Text } from "glowyx-ui";

const costs = [
  { what: "Paper", amount: "1,118.40" },
  { what: "Ink", amount: "874.15" },
  { what: "Postage", amount: "2,391.70" },
];

export default function TextFigures() {
  return (
    <dl className="grid w-full max-w-xs gap-2">
      {costs.map(({ what, amount }) => (
        <div key={what} className="flex justify-between gap-4">
          <Text render={<dt />} tone="muted">
            {what}
          </Text>
          <Text render={<dd />} numbers="tabular" align="end">
            {amount}
          </Text>
        </div>
      ))}
    </dl>
  );
}
