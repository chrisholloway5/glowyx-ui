import { Heading, ImageCover, ImageCoverContent, SamplePicture, Text } from "glowyx-ui";

export default function ImageCoverCard() {
  return (
    <ImageCover
      ratio="portrait"
      className="max-w-xs"
      // Drawn, so that nothing has to be loaded. For a file give its address: src="/harbour.jpg".
      picture={<SamplePicture scene="harbour" focus="end" label="" />}
    >
      <ImageCoverContent>
        <div>
          <Heading level={3} size="title-lg">
            Kelpworth
          </Heading>
          <Text size="body-sm" className="mt-1">
            Five nights above the harbour, with breakfast and a boat for the day.
          </Text>
        </div>
        <Text weight="semibold">From £420</Text>
      </ImageCoverContent>
    </ImageCover>
  );
}
