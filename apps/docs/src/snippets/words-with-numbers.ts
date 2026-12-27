import type { CartLabels } from "glowyx-ui";

const rules = new Intl.PluralRules("pl-PL");
const products: Partial<Record<Intl.LDMLPluralRule, string>> = {
  one: "produkt",
  few: "produkty",
  many: "produktów",
  other: "produktu",
};

export const cart: Partial<CartLabels> = {
  count: (count) => `${count} ${products[rules.select(count)]}`,
};
