import { VariantPicker } from "glowyx-ui";

const options = [
  {
    name: "Colour",
    values: [
      { value: "Rust", color: "#a8452a" },
      { value: "Moss", color: "#5c6b3c" },
      { value: "Chalk", color: "#f4f1ea" },
      { value: "Rust and chalk", color: ["#a8452a", "#f4f1ea"] },
    ],
  },
  { name: "Size", values: [{ value: "S" }, { value: "M" }, { value: "L" }, { value: "XL" }] },
];

// Rust in M is sold out, and nothing is made in chalk and XL.
const variants = ["Rust", "Moss", "Chalk", "Rust and chalk"].flatMap((colour) =>
  ["S", "M", "L", "XL"]
    .filter((size) => !(colour === "Chalk" && size === "XL"))
    .map((size) => ({
      id: `${colour}-${size}`,
      options: { Colour: colour, Size: size },
      price: "49.00",
      available: !(colour === "Rust" && size === "M"),
    })),
);

export default function VariantPickerBasic() {
  return (
    <VariantPicker
      aria-label="Linen shirt"
      className="max-w-sm"
      currency="EUR"
      options={options}
      variants={variants}
      defaultValue={{ Colour: "Rust" }}
    />
  );
}
