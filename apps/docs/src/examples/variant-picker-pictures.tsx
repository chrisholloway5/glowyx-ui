import { VariantPicker } from "glowyx-ui";

/** Your shop has photographs here. */
const cloth = (ground: string, drawing: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><defs><pattern id="p" width="24" height="24" patternUnits="userSpaceOnUse">${drawing}</pattern></defs><rect width="96" height="96" fill="${ground}"/><rect width="96" height="96" fill="url(#p)"/></svg>`,
  )}`;

const options = [
  {
    name: "Pattern",
    values: [
      {
        value: "Dots",
        image: cloth("#f3ead9", '<circle cx="12" cy="12" r="4.5" fill="#b4532f"/>'),
      },
      {
        value: "Stripes",
        image: cloth("#dfe7ee", '<path d="M0 6h24M0 18h24" stroke="#2f4a73" stroke-width="4"/>'),
      },
      {
        value: "Check",
        image: cloth(
          "#e6ecdf",
          '<path d="M12 0v24M0 12h24" stroke="#4d6a45" stroke-width="7" stroke-opacity=".55"/>',
        ),
      },
      {
        value: "Waves",
        image: cloth(
          "#efe3e6",
          '<path d="M0 12q6-9 12 0t12 0" fill="none" stroke="#7d3a57" stroke-width="3"/>',
        ),
      },
    ],
  },
  {
    name: "Width",
    values: [
      { value: "140", label: "140 cm" },
      { value: "160", label: "160 cm" },
    ],
  },
];

const variants = [
  { id: "dots-140", options: { Pattern: "Dots", Width: "140" } },
  { id: "dots-160", options: { Pattern: "Dots", Width: "160" } },
  { id: "stripes-140", options: { Pattern: "Stripes", Width: "140" }, available: false },
  { id: "stripes-160", options: { Pattern: "Stripes", Width: "160" }, available: false },
  { id: "check-140", options: { Pattern: "Check", Width: "140" } },
  { id: "waves-140", options: { Pattern: "Waves", Width: "140" } },
  { id: "waves-160", options: { Pattern: "Waves", Width: "160" } },
];

export default function VariantPickerPictures() {
  return (
    <VariantPicker
      aria-label="Cotton by the metre"
      className="max-w-sm"
      options={options}
      variants={variants}
      defaultValue={{ Pattern: "Dots", Width: "160" }}
    />
  );
}
