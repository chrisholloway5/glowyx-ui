import type { ReactNode } from "react";

/** Something in food that people have to leave out. */
export interface Allergen {
  /** What a dish names it by. */
  id: string;
  /** Its name, such as "Milk". */
  label: string;
  /** What stands for it where there is no room for its name. Default: the first two letters. */
  code?: string | undefined;
  /** A picture before its name on a chip. */
  icon?: ReactNode | undefined;
}

/** A way to eat, such as vegan. Only the kitchen can say what suits it. */
export type AllergenDiet = Allergen;

/** What is said of a dish. Without `contains` or `suits` nobody knows, and that never counts as good news. */
export interface AllergenFacts {
  /** The ids of what is in it, and `[]` for none of them. Leave it out where nobody has said. */
  contains?: readonly string[] | null | undefined;
  /** The ids of what may be in it in traces. A dish that names none is taken to have none. */
  traces?: readonly string[] | null | undefined;
  /** The ids of the diets that it suits, and `[]` for none of them. Leave it out where nobody has said. */
  suits?: readonly string[] | null | undefined;
}

/** What somebody can't eat, or won't. */
export interface AllergenChoice {
  /** The ids of what they leave out. */
  without: readonly string[];
  /** The ids of the diets that a dish has to suit. */
  diets?: readonly string[] | undefined;
}

export interface AllergenFit {
  /**
   * `"unknown"` where too little is said of the dish to tell. It isn't `"fits"`, and nobody should be
   * offered it as if it were.
   */
  verdict: "fits" | "out" | "unknown";
  /** What is in it of that which they leave out. */
  contains: readonly string[];
  /** What may be in it in traces of that which they leave out. */
  traces: readonly string[];
  /** The diets of theirs that it doesn't suit. */
  diets: readonly string[];
}

export interface AllergenFitOptions {
  /** Whether traces count as much as what is in it. Default `true`. */
  strict?: boolean | undefined;
}

/**
 * The fourteen that the European Union and the United Kingdom want named on food, in the order of their
 * lists.
 */
export const euAllergens: readonly Allergen[] = [
  { id: "gluten", label: "Gluten" },
  { id: "crustaceans", label: "Crustaceans" },
  { id: "eggs", label: "Eggs" },
  { id: "fish", label: "Fish" },
  { id: "peanuts", label: "Peanuts" },
  { id: "soya", label: "Soya" },
  { id: "milk", label: "Milk" },
  { id: "nuts", label: "Nuts" },
  { id: "celery", label: "Celery" },
  { id: "mustard", label: "Mustard" },
  { id: "sesame", label: "Sesame" },
  { id: "sulphites", label: "Sulphites" },
  { id: "lupin", label: "Lupin" },
  { id: "molluscs", label: "Molluscs" },
];

/** What a dish means for somebody. Without facts it is `"unknown"`, unless they eat everything. */
export function allergenFit(
  facts: AllergenFacts | null | undefined,
  { without, diets = [] }: AllergenChoice,
  { strict = true }: AllergenFitOptions = {},
): AllergenFit {
  const { contains, traces, suits } = facts ?? {};
  const found = without.filter((id) => contains?.includes(id));
  const near = without.filter((id) => traces?.includes(id) && !found.includes(id));
  const unsuited = suits ? diets.filter((id) => !suits.includes(id)) : [];
  let verdict: AllergenFit["verdict"] = "fits";
  if (found.length > 0 || unsuited.length > 0 || (strict && near.length > 0)) verdict = "out";
  else if ((without.length > 0 && !contains) || (diets.length > 0 && !suits)) verdict = "unknown";
  return { verdict, contains: found, traces: near, diets: unsuited };
}

export interface AllergenCount {
  all: number;
  fit: number;
  /** How many of the others say too little. */
  unknown: number;
}

/** How many of the dishes fit, for the `count` of AllergenFilter. */
export function allergenCount(
  dishes: readonly (AllergenFacts | null | undefined)[],
  choice: AllergenChoice,
  options?: AllergenFitOptions,
): AllergenCount {
  const count = { all: dishes.length, fit: 0, unknown: 0 };
  for (const dish of dishes) {
    const { verdict } = allergenFit(dish, choice, options);
    if (verdict === "fits") count.fit += 1;
    if (verdict === "unknown") count.unknown += 1;
  }
  return count;
}

/** The letters that stand for one. */
export const allergenCode = ({ code, label }: Allergen): string =>
  code ?? [...label].slice(0, 2).join("");
