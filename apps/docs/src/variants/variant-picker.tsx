import { VariantOption, VariantPicker } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type picker from "../content/items/variant-picker.ts";

const sky = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="#cfe0ea"/><circle cx="54" cy="26" r="12" fill="#e9a35b"/><path d="M0 60q20-16 40 0t40 0v20H0z" fill="#3f6b7d"/></svg>',
)}`;

const options = [
  {
    name: "Colour",
    values: [
      { value: "Sea", color: "#2f6f86", image: sky },
      { value: "Sun", color: "#e0a030", image: sky },
    ],
  },
  { name: "Size", values: [{ value: "S" }, { value: "M" }] },
];

export default function VariantPickerVariant({ look, size, state }: CombinationOf<typeof picker>) {
  const variants = [
    { id: "a", options: { Colour: "Sea", Size: "S" }, available: state !== "sold out" },
    { id: "b", options: { Colour: "Sun", Size: "S" } },
    { id: "c", options: { Colour: "Sea", Size: "M" } },
  ].filter(({ id }) => state !== "not made" || id !== "a");
  return (
    <VariantPicker
      aria-label="Towel"
      options={options}
      variants={variants}
      size={size}
      disabled={state === "disabled"}
      defaultValue={{ Size: "S", Colour: state === "chosen" ? "Sea" : null }}
    >
      <VariantOption name="Colour" look={look} />
    </VariantPicker>
  );
}
