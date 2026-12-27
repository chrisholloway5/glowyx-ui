import { fromMinor, type ShopProduct, toMinor } from "glowyx-ui";
import type { Article } from "./article";

/** What a kilogram or a litre costs of the size that is chosen. The law of many countries asks for it. */
export function unitPrice(
  { options, variants }: Pick<ShopProduct, "options" | "variants">,
  { unit, sizes }: NonNullable<Article["unit"]>,
  chosen: string,
  currency: string,
): ShopProduct["unit"] {
  const values =
    options.find(({ name }) => name === "Size")?.values.map(({ value }) => value) ?? [];
  // As the page chooses: the size in the address, else the first one that is there.
  const there = ({ available }: { available?: boolean | undefined }) => available !== false;
  const isIt = (one: string) => variants.some((kind) => kind.options.Size === one && there(kind));
  const size = values.includes(chosen) ? chosen : (values.find(isIt) ?? values[0] ?? "");
  const kind = variants.find((each) => (each.options.Size ?? "") === size);
  const inside = sizes[size] ?? sizes[""];
  if (!kind || !inside) return undefined;
  const cents = Math.round(toMinor(String(kind.price), currency) / inside);
  return { price: fromMinor(cents, currency), unit, size: inside };
}
