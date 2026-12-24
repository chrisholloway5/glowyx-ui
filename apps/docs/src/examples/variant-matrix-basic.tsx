import { VariantMatrix } from "glowyx-ui";

const sizes = ["XS", "S", "M", "L", "XL"];
const colors = [
  { value: "Midnight", color: "#1e2a4a" },
  { value: "Moss", color: "#5d7052" },
  { value: "Sand", color: "#d9c7a3" },
  { value: "Sand and moss", color: ["#d9c7a3", "#5d7052"] },
];
const options = [
  { name: "Size", values: sizes.map((value) => ({ value })) },
  { name: "Colour", values: colors },
];

const stock: Record<string, (number | null)[]> = {
  Midnight: [40, 120, 160, 90, 24],
  Moss: [12, 80, 14, 60, 0],
  Sand: [null, 64, 70, 48, 30],
  "Sand and moss": [null, 36, 36, 36, null],
};

// Sizes that were never made have no variant.
const variants = colors.flatMap(({ value: color }) =>
  sizes.flatMap((size, i) => {
    const left = stock[color]?.[i];
    if (left == null) return [];
    return {
      id: `${color}-${size}`.toLowerCase().replaceAll(" ", "-"),
      options: { Colour: color, Size: size },
      stock: left,
      price: size === "XL" ? 21 : 19,
    };
  }),
);

export default function VariantMatrixBasic() {
  return (
    <VariantMatrix
      aria-label="Linen shirts"
      currency="EUR"
      options={options}
      variants={variants}
      defaultValue={{ "midnight-s": 24, "midnight-m": 36, "moss-m": 20 }}
    />
  );
}
