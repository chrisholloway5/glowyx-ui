import { CartButton, Price } from "glowyx-ui";

const cups = [
  { name: "Speckled cup", price: 16 },
  { name: "Tall mug", price: 21 },
  { name: "Espresso cup", price: 12 },
  { name: "Milk jug", price: 28 },
];

export default function CartButtonFloating() {
  return (
    // Stands for a phone: `contain-layout` keeps the button in here instead of in the window.
    <div className="relative h-96 w-full max-w-72 overflow-hidden rounded-3xl border border-border bg-background contain-layout">
      <ul className="divide-y divide-border px-5 py-2">
        {cups.map(({ name, price }) => (
          <li key={name} className="flex h-24 flex-col justify-center gap-1">
            <span className="font-medium text-sm">{name}</span>
            <Price value={price} currency="EUR" locale="en-IE" size="sm" tone="muted" />
          </li>
        ))}
      </ul>
      <CartButton floating hideEmpty count={3} render={<a href="#cart" />} />
    </div>
  );
}
