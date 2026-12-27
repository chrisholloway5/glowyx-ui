import { SeriesPicker } from "glowyx-ui";

const shops = Array.from({ length: 240 }, (_, i) => ({
  id: `shop-${i + 1}`,
  label: `Shop ${i + 1}`,
}));

export default function SeriesPickerLimit() {
  return <SeriesPicker series={shops} max={3} defaultValue={["shop-1", "shop-2", "shop-3"]} />;
}
