import {
  Aurora,
  Backdrop,
  BackdropContent,
  BackdropLayer,
  BackdropPause,
  buttonVariants,
  Heading,
  Text,
} from "glowyx-ui";

export default function BackdropHero() {
  return (
    <Backdrop
      render={<section aria-labelledby="backdrop-hero" />}
      height="hero"
      className="w-full rounded-lg"
    >
      <BackdropLayer>
        <Aurora />
      </BackdropLayer>
      <BackdropContent align="center">
        <Heading level={3} size="display-md" id="backdrop-hero">
          A choir for people who can't sing yet
        </Heading>
        <Text size="lead" tone="muted">
          Mondays at seven in the old boat house. Bring water, and no notes.
        </Text>
        <a href="#backdrop-hero" className={buttonVariants({ size: "lg", className: "mt-3" })}>
          Come on Monday
        </a>
      </BackdropContent>
      <BackdropPause />
    </Backdrop>
  );
}
