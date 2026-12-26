import {
  Backdrop,
  BackdropContent,
  BackdropLayer,
  buttonVariants,
  Heading,
  MediaBackdrop,
  SamplePicture,
  Text,
} from "glowyx-ui";

export default function MediaBackdropPicture() {
  return (
    <Backdrop height="hero" className="w-full rounded-lg">
      <BackdropLayer>
        <MediaBackdrop
          // Yours is a photograph: picture={<img src="/harbour.jpg" alt="" />}, or poster="/harbour.jpg".
          picture={<SamplePicture scene="harbour" label="" />}
          load="eager"
        />
      </BackdropLayer>
      <BackdropContent align="center">
        <Heading level={3} size="display-md">
          The last ferry is the best one
        </Heading>
        <Text size="lead" tone="default">
          Every evening at nine, from May to September.
        </Text>
        <a href="#timetable" className={buttonVariants({ size: "lg", className: "mt-3" })}>
          See the timetable
        </a>
      </BackdropContent>
    </Backdrop>
  );
}
