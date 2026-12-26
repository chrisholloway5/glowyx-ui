import { ProgressMarker, ProgressSection, ProgressSections } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/progress-sections.ts";

export default function ProgressSectionsVariant({
  size,
  legend,
  colors,
}: CombinationOf<typeof item>) {
  const [first, second, third] =
    colors === "tones"
      ? (["success", "warning", "error"] as const)
      : ([undefined, undefined, undefined] as const);
  return (
    <ProgressSections label="Checks" size={size} legend={legend} locale="en-US" className="w-64">
      <ProgressSection value={52} label="Passed" tone={first}>
        Passed
      </ProgressSection>
      <ProgressSection value={18} label="To look at" tone={second} />
      <ProgressSection value={9} label="Failed" tone={third} />
      <ProgressMarker value={90} label="Goal" />
    </ProgressSections>
  );
}
