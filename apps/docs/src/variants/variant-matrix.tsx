import { VariantMatrix, type VariantMatrixProps } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type variantMatrix from "../content/items/variant-matrix.ts";

const all = [
  { name: "Size", values: [{ value: "S" }, { value: "M" }, { value: "L" }] },
  {
    name: "Colour",
    values: [
      { value: "Navy", color: "#24365e" },
      { value: "Clay", color: "#b0674a" },
    ],
  },
  { name: "Cut", values: [{ value: "Slim" }, { value: "Wide" }] },
];

type Combination = CombinationOf<typeof variantMatrix>;

const counts: Record<Combination["options"], number> = {
  "one option": 1,
  "two options": 2,
  "three options": 3,
};

/** Every combination of the first so many options, by an id such as "M-Navy". Wide is never made in S. */
function goods(count: number) {
  const options = all.slice(0, count);
  const variants = options
    .reduce<Record<string, string>[]>(
      (made, { name, values }) =>
        made.flatMap((each) => values.map(({ value }) => ({ ...each, [name]: value }))),
      [{}],
    )
    .filter(({ Cut, Size }) => !(Cut === "Wide" && Size === "S"))
    .map((each) => ({ id: Object.values(each).join("-"), options: each, stock: 14, price: 20 }));
  return { options, variants };
}

export default function VariantMatrixVariant({ size, options, state }: Combination) {
  const shown = goods(counts[options]);
  const second = shown.variants[1]?.id ?? "";
  const states: Record<Combination["state"], Pick<VariantMatrixProps, "value" | "readOnly">> = {
    empty: { value: {} },
    filled: { value: { [second]: 6 } },
    "above the stock": { value: { [second]: 20 } },
    "read only": { value: { [second]: 6 }, readOnly: true },
  };
  return (
    <VariantMatrix
      {...shown}
      {...states[state]}
      size={size}
      className="w-[30rem] max-w-full"
      aria-label={`${options}, ${size}, ${state}`}
      currency="EUR"
      locale="en-IE"
    />
  );
}
