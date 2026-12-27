import { FontTester, systemFonts } from "glowyx-ui";

export default function FontSpecimenTester() {
  return (
    <FontTester
      font={systemFonts.neutral}
      defaultValue="Open on Sundays, closed when the wind is from the north"
      multiline
      controls={["size", "weight", "spacing", "line", "align", "features"]}
      features={[
        { tag: "tnum", label: "Tabular figures" },
        { tag: "smcp", label: "Small capitals" },
      ]}
      className="w-full max-w-3xl"
    />
  );
}
