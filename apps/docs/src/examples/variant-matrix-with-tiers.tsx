import { VariantMatrix } from "glowyx-ui";

const sizes = ["250 ml", "350 ml", "500 ml"];
const glazes = [
  { value: "Chalk", color: "#ece8df" },
  { value: "Slate", color: "#4a5560" },
  { value: "Rust", color: "#a8502f" },
];
const options = [
  { name: "Size", values: sizes.map((value) => ({ value })) },
  { name: "Glaze", values: glazes },
];
const variants = glazes.flatMap(({ value: glaze }) =>
  sizes.map((size) => ({ id: `${glaze}/${size}`, options: { Glaze: glaze, Size: size } })),
);

// One price for every mug, by how many there are in all.
const tiers = [
  { upTo: 23, unitAmount: 9.5 },
  { upTo: 95, unitAmount: 8.2 },
  { upTo: null, unitAmount: 7.4 },
];

export default function VariantMatrixWithTiers() {
  return (
    <VariantMatrix
      aria-label="Mugs"
      className="max-w-2xl"
      currency="EUR"
      options={options}
      variants={variants}
      tiers={tiers}
      defaultValue={{ "Chalk/350 ml": 12, "Rust/350 ml": 8 }}
    />
  );
}
