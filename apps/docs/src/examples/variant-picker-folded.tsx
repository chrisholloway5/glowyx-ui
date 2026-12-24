import { VariantPicker } from "glowyx-ui";

const families = [
  { name: "Clay", hue: 38 },
  { name: "Straw", hue: 85 },
  { name: "Fern", hue: 145 },
  { name: "Lagoon", hue: 200 },
  { name: "Dusk", hue: 275 },
  { name: "Berry", hue: 350 },
];

// Thirty yarns: five shades in each of six families.
const yarns = families.flatMap(({ name, hue }) =>
  [1, 2, 3, 4, 5].map((shade) => ({
    value: `${name} ${shade}`,
    color: `oklch(${0.95 - shade * 0.12} ${0.05 + shade * 0.015} ${hue})`,
  })),
);

const options = [{ name: "Shade", values: yarns }];
const variants = yarns.map(({ value }, index) => ({
  id: `yarn-${index + 1}`,
  options: { Shade: value },
  available: index % 7 !== 3,
}));

export default function VariantPickerFolded() {
  return (
    <VariantPicker
      aria-label="Merino yarn"
      className="max-w-sm"
      size="sm"
      maxVisible={10}
      options={options}
      variants={variants}
      defaultValue={{ Shade: "Dusk 3" }}
    />
  );
}
