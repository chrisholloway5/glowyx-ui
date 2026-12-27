import { SeriesPicker } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type seriesPicker from "../content/items/series-picker.ts";

const series = [
  { id: "a", label: "Oslo" },
  { id: "b", label: "Rome" },
  { id: "c", label: "Lima" },
];

export default function SeriesPickerVariant({ variant, size }: CombinationOf<typeof seriesPicker>) {
  return (
    <SeriesPicker
      series={series}
      variant={variant}
      size={size}
      defaultValue={["a", "b"]}
      locale="en-US"
    />
  );
}
