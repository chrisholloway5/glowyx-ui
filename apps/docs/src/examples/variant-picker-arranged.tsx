import { Link, VariantOption, VariantPicker } from "glowyx-ui";

const sizes = ["36", "37", "38", "39", "40", "41", "42", "43", "44"];
const options = [
  {
    name: "Leather",
    values: [
      { value: "Cognac", color: "#9a5a2c" },
      { value: "Black", color: "#1c1b1a" },
    ],
  },
  { name: "Size", values: sizes.map((value) => ({ value })) },
];

const variants = sizes.flatMap((size, index) =>
  ["Cognac", "Black"].map((leather) => ({
    id: `${leather}-${size}`,
    options: { Leather: leather, Size: size },
    available: !(leather === "Cognac" && index % 4 === 1),
  })),
);

export default function VariantPickerArranged() {
  return (
    <VariantPicker
      aria-label="Ankle boots"
      className="max-w-xs"
      options={options}
      variants={variants}
      defaultValue={{ Leather: "Cognac" }}
    >
      <VariantOption
        name="Size"
        look="select"
        action={
          <Link href="#sizes" className="text-sm">
            Size guide
          </Link>
        }
      />
      <VariantOption name="Leather" />
    </VariantPicker>
  );
}
