import { PhotoGrid, type PhotoGridPhoto, SamplePicture, type SampleScene } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type photoGrid from "../content/items/photo-grid.ts";

const photos: PhotoGridPhoto[] = ["harbour", "room", "street", "hills", "object"].map((id, at) => ({
  id,
  src: `/photos/${id}.jpg`,
  alt: `The ${id}`,
  caption: `The ${id}`,
  width: at % 2 ? 900 : 1500,
  height: 1000,
}));
const renderPhoto = ({ id, alt }: PhotoGridPhoto) => (
  <SamplePicture scene={id as SampleScene} label={alt} />
);

export default function PhotoGridVariant({
  layout,
  gap,
  caption,
  state,
}: CombinationOf<typeof photoGrid>) {
  return (
    <PhotoGrid
      photos={photos}
      layout={layout}
      gap={gap}
      caption={caption}
      selectable={state === "selectable"}
      defaultValue={["room"]}
      rowHeight={90}
      renderPhoto={renderPhoto}
      className="w-80 max-w-full"
    />
  );
}
