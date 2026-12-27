import { Badge, Heading, ImageCover, ImageCoverContent, SamplePicture, Text } from "glowyx-ui";

export default function ImageCoverLight() {
  return (
    <ImageCover
      tone="light"
      scrim="blur"
      // A height rather than a ratio: on a phone the words need more lines, and the badge its place.
      minHeight="18rem"
      className="max-w-lg"
      picture={<SamplePicture scene="table" light="day" label="" />}
    >
      <Badge variant="secondary" className="absolute end-3 top-3">
        Until Sunday
      </Badge>
      <ImageCoverContent className="gap-1">
        <Heading level={3} size="title-md">
          Breakfast by the window
        </Heading>
        <Text size="body-sm">Bread from next door, eggs from the yard, and time for both.</Text>
      </ImageCoverContent>
    </ImageCover>
  );
}
