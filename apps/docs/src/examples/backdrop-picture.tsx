import {
  Backdrop,
  BackdropContent,
  BackdropLayer,
  Heading,
  Link,
  SamplePicture,
  Text,
} from "glowyx-ui";

export default function BackdropPicture() {
  return (
    <Backdrop height="hero" className="w-full rounded-lg">
      <BackdropLayer>
        <SamplePicture scene="hills" focus="end" className="size-full" label="" />
      </BackdropLayer>
      <BackdropContent panel="glass" className="max-w-sm">
        <Heading level={3} size="title-lg">
          Four huts, one path
        </Heading>
        <Text tone="muted">Three days on foot, with a bed and a soup at the end of each.</Text>
        <Link href="#huts">Look at the huts</Link>
      </BackdropContent>
    </Backdrop>
  );
}
