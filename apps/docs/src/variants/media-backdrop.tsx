import { MediaBackdrop, SamplePicture } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type mediaBackdrop from "../content/items/media-backdrop.ts";

export default function MediaBackdropVariant({
  scrim,
  scrimStrength,
  treatment,
}: CombinationOf<typeof mediaBackdrop>) {
  return (
    <div className="relative isolate h-40 w-72 max-w-full overflow-hidden rounded-lg">
      <MediaBackdrop
        picture={<SamplePicture scene="harbour" label="" />}
        scrim={scrim}
        scrimStrength={scrimStrength}
        treatment={treatment}
      />
    </div>
  );
}
