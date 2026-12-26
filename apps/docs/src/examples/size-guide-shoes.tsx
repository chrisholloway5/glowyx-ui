import { SizeGuide } from "glowyx-ui";

/** The length of the foot in millimetres, and what the size is called in four places. */
const rows = [
  [230, "36", "3½", "5½", "23"],
  [235, "37", "4", "6", "23.5"],
  [241, "38", "5", "7", "24"],
  [248, "39", "6", "8", "25"],
  [255, "40", "6½", "8½", "25.5"],
  [261, "41", "7", "9", "26"],
] as const;

const shoes = rows.map(([foot, EU, UK, US, JP]) => ({
  id: EU,
  labels: { EU, UK, US, JP },
  measures: { foot },
}));

export default function SizeGuideShoes() {
  return (
    <SizeGuide
      sizes={shoes}
      measures={[{ id: "foot", label: "Length of the foot" }]}
      unit="mm"
      defaultSystem="UK"
      density="compact"
      className="max-w-lg"
    />
  );
}
