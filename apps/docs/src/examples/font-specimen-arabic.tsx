import { FontGlyphs, FontSpecimen, FontWaterfall } from "glowyx-ui";

// Arabic faces of the usual systems. The words, their direction and the alphabet follow from `scripts`.
const font = {
  family: "Arabic on this device",
  class: "sans",
  scripts: ["Arabic", "Latin"],
  weights: [400, 700],
  source: "system",
  stack:
    '"Segoe UI", "Geeza Pro", "Noto Sans Arabic", "Noto Naskh Arabic", "DejaVu Sans", sans-serif',
} as const;

export default function FontSpecimenArabic() {
  return (
    <FontSpecimen font={font} className="w-full max-w-3xl">
      <FontWaterfall sizes={[16, 24, 36, 56]} />
      <FontGlyphs sets={["letters", "٠١٢٣٤٥٦٧٨٩"]} defaultValue="ع" />
    </FontSpecimen>
  );
}
