"use client";

import {
  type AllergenChoice,
  AllergenFilter,
  AllergenMarks,
  allergenCount,
  allergenFit,
} from "glowyx-ui";
import { useState } from "react";

const diets = [
  { id: "vegetarian", label: "Vegetarian" },
  { id: "vegan", label: "Vegan" },
  { id: "halal", label: "Halal" },
];

const menu = [
  { name: "Lentil curry", contains: ["mustard"], suits: ["vegetarian", "vegan", "halal"] },
  { name: "Cheese dumplings", contains: ["gluten", "milk", "eggs"], suits: ["vegetarian"] },
  { name: "Noodles with peanuts", contains: ["gluten", "peanuts", "soya"], suits: ["vegetarian"] },
  { name: "Lamb stew", contains: ["celery"], suits: ["halal"] },
  { name: "Soup of the day" },
];

export default function AllergenFilterHide() {
  const [choice, setChoice] = useState<AllergenChoice>({ without: [] });
  const shown = menu.filter((dish) => allergenFit(dish, choice).verdict === "fits");

  return (
    <div className="flex w-full max-w-xl flex-col gap-6">
      <AllergenFilter
        mode="hide"
        diets={diets}
        storageKey="example-allergens"
        onValueChange={setChoice}
        count={allergenCount(menu, choice)}
      />
      <ul className="grid gap-3 sm:grid-cols-2">
        {shown.map(({ name, ...facts }) => (
          <li key={name} className="flex flex-col gap-2 rounded-lg border border-border p-4">
            <p className="font-medium">{name}</p>
            <AllergenMarks {...facts} diets={diets} size="sm" />
          </li>
        ))}
      </ul>
    </div>
  );
}
