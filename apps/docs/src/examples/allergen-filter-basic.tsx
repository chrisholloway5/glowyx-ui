"use client";

import {
  type AllergenChoice,
  AllergenFilter,
  AllergenMarks,
  allergenCount,
  allergenFit,
} from "glowyx-ui";
import { useState } from "react";

const menu = [
  { name: "Tomato soup", price: "€6.50", contains: ["celery"], traces: ["milk"] },
  { name: "Mushroom risotto", price: "€14.00", contains: ["milk", "sulphites"] },
  { name: "Trout with almonds", price: "€19.50", contains: ["fish", "nuts"] },
  { name: "Grilled aubergine", price: "€11.00", contains: [] },
  { name: "Cake of the day", price: "€4.50" },
];

export default function AllergenFilterBasic() {
  const [choice, setChoice] = useState<AllergenChoice>({ without: ["milk"] });

  return (
    <div className="flex w-full max-w-xl flex-col gap-6">
      <AllergenFilter value={choice} onValueChange={setChoice} count={allergenCount(menu, choice)}>
        <p>Do you have an allergy? Tell us when you order, too.</p>
      </AllergenFilter>
      <ul className="divide-y divide-border border-border border-y">
        {menu.map(({ name, price, ...facts }) => (
          <li key={name} className="flex flex-col gap-1.5 py-3">
            <p
              className={
                allergenFit(facts, choice).verdict === "fits"
                  ? "flex justify-between gap-4 font-medium"
                  : "flex justify-between gap-4 text-muted-foreground"
              }
            >
              <span>{name}</span>
              <span className="tabular-nums">{price}</span>
            </p>
            <AllergenMarks {...facts} avoid={choice} />
          </li>
        ))}
      </ul>
    </div>
  );
}
