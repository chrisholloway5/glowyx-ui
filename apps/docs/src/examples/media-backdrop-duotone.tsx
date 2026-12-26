import {
  Backdrop,
  BackdropContent,
  BackdropLayer,
  Heading,
  MediaBackdrop,
  SamplePicture,
  Text,
} from "glowyx-ui";

export default function MediaBackdropDuotone() {
  return (
    <Backdrop className="w-full rounded-lg">
      <BackdropLayer>
        <MediaBackdrop
          picture={<SamplePicture scene="hills" label="" />}
          treatment="duotone"
          scrim="bottom"
        />
      </BackdropLayer>
      <BackdropContent className="pt-40">
        <Heading level={3} size="title-lg">
          A record of wind
        </Heading>
        <Text>Nine pieces for organ and open windows, out in October.</Text>
      </BackdropContent>
    </Backdrop>
  );
}
