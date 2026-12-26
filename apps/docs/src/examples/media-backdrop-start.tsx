import {
  Backdrop,
  BackdropContent,
  BackdropLayer,
  Heading,
  Link,
  MediaBackdrop,
  SamplePicture,
  Text,
} from "glowyx-ui";

export default function MediaBackdropStart() {
  return (
    <Backdrop className="w-full rounded-lg">
      <BackdropLayer>
        <MediaBackdrop
          picture={<SamplePicture scene="workshop" label="" />}
          scrim="start"
          scrimStrength="strong"
        />
      </BackdropLayer>
      <BackdropContent className="max-w-md">
        <Heading level={3} size="title-lg">
          Twelve chairs a month
        </Heading>
        <Text tone="muted">
          Two people make them, from trees that a storm brought down. You can sit in every one of
          them before you buy it.
        </Text>
        <Link href="#workshop">Visit the workshop</Link>
      </BackdropContent>
    </Backdrop>
  );
}
