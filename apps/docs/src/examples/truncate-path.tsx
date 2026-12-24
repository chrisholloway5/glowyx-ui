import { Truncate } from "glowyx-ui";

const changed = [
  "apps/shop/src/checkout/payment/card-field.tsx",
  "apps/shop/src/checkout/payment/card-field.test.tsx",
  "README.md",
];

export default function TruncatePath() {
  return (
    <ul className="w-full max-w-64 space-y-1.5 font-mono text-sm">
      {changed.map((path) => (
        <li key={path}>
          <Truncate at="start">{path}</Truncate>
        </li>
      ))}
    </ul>
  );
}
