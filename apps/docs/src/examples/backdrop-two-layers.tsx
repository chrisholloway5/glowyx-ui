import {
  Aurora,
  Backdrop,
  BackdropContent,
  BackdropLayer,
  BackdropPause,
  GridPattern,
  Heading,
  Text,
} from "glowyx-ui";

export default function BackdropTwoLayers() {
  return (
    <Backdrop surface="card" className="w-full rounded-lg border border-border">
      <BackdropLayer>
        <Aurora />
        <GridPattern quiet="start" />
      </BackdropLayer>
      <BackdropContent className="max-w-md">
        <Heading level={3} size="title-xl">
          Maps of places that moved
        </Heading>
        <Text tone="muted">
          Rivers, borders and one lighthouse, drawn where they stood in 1890 and where they stand
          now.
        </Text>
      </BackdropContent>
      <BackdropPause position="top-end" />
    </Backdrop>
  );
}
