import { Price, QuantityStepper } from "glowyx-ui";

const dishes = [
  { name: "Dal with spinach", price: 9.5 },
  { name: "Roast aubergine", price: 11 },
  { name: "Garlic naan", price: 3.5, wanted: 2 },
];

export default function QuantityStepperCollapsed() {
  return (
    <ul className="w-full max-w-sm divide-y divide-border">
      {dishes.map(({ name, price, wanted }) => (
        <li key={name} className="flex min-h-16 items-center justify-between gap-4 py-2">
          <span className="flex min-w-0 flex-col">
            <span className="font-medium text-sm">{name}</span>
            <Price value={price} currency="GBP" locale="en-GB" size="sm" tone="muted" />
          </span>
          <QuantityStepper collapsed="zero" itemName={name} defaultValue={wanted} />
        </li>
      ))}
    </ul>
  );
}
