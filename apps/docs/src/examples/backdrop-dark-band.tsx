import {
  Backdrop,
  BackdropContent,
  BackdropLayer,
  BackdropPause,
  buttonVariants,
  Heading,
  Particles,
  Text,
} from "glowyx-ui";

export default function BackdropDarkBand() {
  return (
    <Backdrop surface="dark" className="w-full rounded-lg">
      <BackdropLayer>
        <Particles />
      </BackdropLayer>
      <BackdropContent align="center">
        <Heading level={3} size="title-xl">
          The observatory opens when the sky does
        </Heading>
        <Text tone="muted">Leave your number, and we write on the first clear evening.</Text>
        <a href="#nights" className={buttonVariants({ variant: "outline" })}>
          See the clear nights
        </a>
      </BackdropContent>
      <BackdropPause />
    </Backdrop>
  );
}
