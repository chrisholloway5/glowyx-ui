import { StockStatus } from "glowyx-ui";

const goods = [
  { name: "Enamel mug", stock: 214 },
  { name: "Linen apron", stock: 3 },
  { name: "Walnut board", stock: 1 },
  { name: "Copper kettle", stock: 0 },
];

export default function StockStatusFromACount() {
  return (
    <ul className="w-full max-w-sm divide-y divide-border rounded-lg border border-border bg-card">
      {goods.map(({ name, stock }) => (
        <li key={name} className="flex flex-wrap justify-between gap-x-6 gap-y-1 px-4 py-3 text-sm">
          <span className="font-medium">{name}</span>
          <StockStatus count={stock} lowAt={3} />
        </li>
      ))}
    </ul>
  );
}
