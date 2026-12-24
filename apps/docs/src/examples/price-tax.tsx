"use client";

import {
  Label,
  MoneyProvider,
  multiplyMoney,
  Price,
  PriceGroup,
  PriceNote,
  Switch,
  useMoney,
} from "glowyx-ui";
import { useState } from "react";

const items = [
  { name: "Standing desk", net: "420.00" },
  { name: "Monitor arm", net: "95.00" },
];

function Item({ name, net }: { name: string; net: string }) {
  const { tax } = useMoney();
  const value = tax === "included" ? multiplyMoney(net, 1.2, "GBP") : net;
  return (
    <li className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3">
      <span className="text-sm">{name}</span>
      <PriceGroup>
        <Price value={value} />
        <PriceNote labels={{ included: "inc. VAT", excluded: "ex. VAT" }} />
      </PriceGroup>
    </li>
  );
}

export default function PriceTax() {
  const [withTax, setWithTax] = useState(true);
  return (
    <MoneyProvider currency="GBP" locale="en-GB" tax={withTax ? "included" : "excluded"}>
      <div className="w-full max-w-sm">
        <Label className="w-full justify-between border-border border-b pb-3">
          Prices with VAT
          <Switch checked={withTax} onCheckedChange={setWithTax} />
        </Label>
        <ul className="divide-y divide-border">
          {items.map((item) => (
            <Item key={item.name} {...item} />
          ))}
        </ul>
      </div>
    </MoneyProvider>
  );
}
