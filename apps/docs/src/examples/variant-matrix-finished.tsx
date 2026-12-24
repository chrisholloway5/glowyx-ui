import { VariantMatrix } from "glowyx-ui";

const options = [
  { name: "Size", values: [{ value: "S" }, { value: "M" }, { value: "L" }] },
  {
    name: "Colour",
    values: [
      { value: "Cream", color: "#f2ead9" },
      { value: "Plum", color: "#6b2d4e" },
    ],
  },
];
const variants = ["Cream", "Plum"].flatMap((color) =>
  ["S", "M", "L"].map((size) => ({
    id: `${color}-${size}`,
    options: { Colour: color, Size: size },
    price: 24.5,
  })),
);

export default function VariantMatrixFinished() {
  return (
    <VariantMatrix
      readOnly
      aria-label="What you ordered"
      className="max-w-xl"
      currency="EUR"
      options={options}
      variants={variants}
      value={{ "Cream-S": 10, "Cream-M": 20, "Plum-M": 15, "Plum-L": 5 }}
    />
  );
}
