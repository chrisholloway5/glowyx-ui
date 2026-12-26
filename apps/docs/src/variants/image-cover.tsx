import { Heading, ImageCover, ImageCoverContent, SamplePicture, Text } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type imageCover from "../content/items/image-cover.ts";

export default function ImageCoverVariant({
  scrim,
  placement,
  tone,
}: CombinationOf<typeof imageCover>) {
  return (
    <ImageCover
      scrim={scrim}
      placement={placement}
      tone={tone}
      ratio="video"
      className="w-132 max-w-full"
      picture={<SamplePicture scene="harbour" label="" />}
    >
      <ImageCoverContent>
        <Heading level={3} size="title-md">
          Kelpworth
        </Heading>
        <Text size="body-sm">Five nights above the harbour</Text>
      </ImageCoverContent>
    </ImageCover>
  );
}
