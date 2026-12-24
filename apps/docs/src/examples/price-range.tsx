import { MoneyProvider, Price } from "glowyx-ui";

const lamps = [
  { name: "Paper lamp, three sizes", low: 24, high: 58 },
  { name: "Clamp lamp, one size", low: 35, high: 35 },
  { name: "Floor lamp, twelve shades", low: 140, high: 420, from: true },
];

export default function PriceRange() {
  return (
    <MoneyProvider currency="GBP" locale="en-GB" trimZeros>
      <ul className="w-full max-w-sm divide-y divide-border">
        {lamps.map(({ name, low, high, from }) => (
          <li
            key={name}
            className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3"
          >
            <span className="text-sm">{name}</span>
            <Price value={low} to={high} from={from} size="sm" />
          </li>
        ))}
      </ul>
    </MoneyProvider>
  );
}
