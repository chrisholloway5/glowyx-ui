import { LinkPreview, SamplePicture } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type linkPreview from "../content/items/link-preview.ts";

export default function LinkPreviewVariant({
  layout,
  size,
  surface,
  image,
  status,
}: CombinationOf<typeof linkPreview>) {
  return (
    <div className="w-72">
      <LinkPreview
        href="https://harbour.example/tides"
        title="Tide tables for March"
        description="High and low water at the north quay for every day of the month."
        site="Harbour Office"
        image={image === "with" ? <SamplePicture scene="harbour" label="" /> : undefined}
        {...{ layout, size, surface, status }}
      />
    </div>
  );
}
