import {
  type AllergenChoice,
  AllergenFilter,
  type AllergenFilterProps,
  AllergenKey,
  AllergenMarks,
  allergenCount,
  allergenFit,
} from "glowyx-ui";
import { useState } from "react";

const diets = [
  { id: "vegan", label: "Vegan" },
  { id: "halal", label: "Halal" },
];

const menu = [
  { name: "Risotto", contains: ["milk"], suits: [] },
  { name: "Trout", contains: ["fish"], traces: ["milk"], suits: ["halal"] },
  { name: "Salad", contains: [], suits: ["vegan", "halal"] },
  { name: "Cake" },
];

function Menu(props: AllergenFilterProps) {
  const [choice, setChoice] = useState<AllergenChoice>({ without: [] });
  return (
    <form action="/order" style={{ width: "min(100%, 32rem)", padding: 16 }}>
      <AllergenFilter
        diets={diets}
        onValueChange={setChoice}
        count={allergenCount(menu, choice)}
        {...props}
      />
      {menu
        .filter((dish) => allergenFit(dish, choice).verdict === "fits")
        .map(({ name, ...facts }) => (
          <div key={name} data-dish={name}>
            {name}
            <AllergenMarks {...facts} diets={diets} avoid={choice} />
          </div>
        ))}
    </form>
  );
}

export const Page = () => <Menu mode="hide" />;
export const Kept = () => <Menu mode="hide" storageKey="menu" />;

/** One word of forty wide letters, and one that is read from the right. */
const wide = "W".repeat(40);
const strange = [
  { id: "wide", label: wide },
  { id: "arabic", label: "مكسرات (nuts)" },
  { id: "milk", label: "Milk" },
];

/** Words that are longer than the English ones. */
export const German = () => (
  <div style={{ width: 220 }}>
    <AllergenFilter
      defaultValue={{ without: ["milk"] }}
      labels={{ allergens: "Das lasse ich beim Essen weg", clear: "Zurücksetzen" }}
    />
  </div>
);

export function Narrow() {
  const choice = { without: ["wide", "arabic", "gone"], diets: ["wide"] };
  const shared = { allergens: strange, diets: [{ id: "wide", label: wide }] };
  return (
    <div id="narrow" style={{ width: 220 }}>
      <AllergenFilter {...shared} value={choice} count={{ all: 12345, fit: 1234, unknown: 99 }} />
      <AllergenFilter {...shared} value={choice} view="list" size="lg" />
      <AllergenMarks {...shared} contains={["wide", "arabic"]} traces={["milk"]} avoid={choice} />
      <AllergenMarks {...shared} view="letters" contains={["wide", "arabic", "milk"]} />
      <AllergenKey allergens={strange} />
    </div>
  );
}
