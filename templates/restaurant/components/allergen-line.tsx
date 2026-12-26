import { type AllergenChoice, AllergenMarks, euAllergens } from "glowyx-ui";
import { type Dish, diets, factsOf } from "@/content/house";
import { menu } from "@/content/words";

const nameOf = (id: string) =>
  euAllergens.find((each) => each.id === id)?.label.toLowerCase() ?? id;

export interface AllergenLineProps {
  dish: Dish;
  /** What the reader leaves out. Then each word stands in a mark of its own, and theirs stand out. */
  avoid?: AllergenChoice;
}

/** What is in a dish of the fourteen that have to be named: a quiet line, until somebody asks for it. */
export function AllergenLine({ dish, avoid }: AllergenLineProps) {
  const facts = factsOf(dish);
  if (avoid && avoid.without.length + (avoid.diets?.length ?? 0) > 0) {
    return <AllergenMarks {...facts} diets={diets} avoid={avoid} size="sm" className="mt-2" />;
  }
  const { contains, traces, diet } = { traces: [], ...dish };
  const parts = [
    contains.length > 0
      ? menu.contains(contains.map(nameOf).join(", "))
      : traces.length === 0 && menu.containsNone,
    traces.length > 0 && menu.traces(traces.map(nameOf).join(", ")),
  ].filter(Boolean);
  return (
    <p className="mt-1 text-muted-foreground text-xs/5 print:mt-0 print:text-[0.7rem]/4">
      {diet && (
        <span className="font-medium text-foreground/80">
          {diets.find(({ id }) => id === diet)?.label}.{" "}
        </span>
      )}
      {parts.join(" ")}
    </p>
  );
}
