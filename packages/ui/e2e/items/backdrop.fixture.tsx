// Backdrops where copied backgrounds go wrong. backdrop.spec.ts looks at them.
import {
  Aurora,
  Backdrop,
  BackdropContent,
  BackdropLayer,
  BackdropPause,
  GridPattern,
  Section,
  SectionTitle,
} from "glowyx-ui";

const Red = () => (
  <div data-testid="red" style={{ position: "absolute", inset: 0, background: "rgb(255, 0, 0)" }} />
);

/** On a page whose body has a colour of its own, behind which an effect may fall. */
export function Layers() {
  return (
    <div style={{ width: "100%", background: "rgb(0, 0, 255)" }}>
      <Backdrop height="hero" id="backdrop">
        <BackdropLayer>
          <Red />
        </BackdropLayer>
        <BackdropContent>
          <a href="#here">Come on Monday</a>
        </BackdropContent>
        <BackdropPause />
      </Backdrop>
    </div>
  );
}

export function StickyInside({ fixed = false }: { fixed?: boolean }) {
  return (
    <Backdrop fixed={fixed} style={{ width: "100%" }}>
      <BackdropLayer id="layer">
        <GridPattern />
      </BackdropLayer>
      <BackdropContent>
        <p id="sticky" style={{ position: "sticky", top: 0 }}>
          Stays
        </p>
        <div style={{ height: 3000 }} />
      </BackdropContent>
    </Backdrop>
  );
}

export function StickyInFixed() {
  return <StickyInside fixed />;
}

/** Nothing around it is a flex box, as on most pages. */
export function InBlock() {
  return (
    <div style={{ width: "100%" }}>
      <Backdrop id="backdrop">
        <BackdropContent>
          <p id="words" style={{ margin: 0 }}>
            Come on Monday
          </p>
        </BackdropContent>
      </Backdrop>
    </div>
  );
}

export function LongWords() {
  return (
    <div style={{ width: "100%" }}>
      <Backdrop fixed>
        <BackdropLayer>
          <Aurora />
        </BackdropLayer>
        {(["none", "soft", "glass"] as const).map((panel) => (
          <BackdropContent key={panel} panel={panel} align="end">
            <p>Donaudampfschifffahrtsgesellschaftskapitaenswitwenrentenamt</p>
          </BackdropContent>
        ))}
      </Backdrop>
    </div>
  );
}

export function InSection() {
  return (
    <div style={{ width: "100%" }}>
      <Section id="before">
        <SectionTitle>Before</SectionTitle>
      </Section>
      <Backdrop render={<Section separate />} id="backdrop">
        <BackdropLayer id="layer">
          <GridPattern />
        </BackdropLayer>
        <SectionTitle id="title">Mondays at seven</SectionTitle>
        <BackdropPause />
      </Backdrop>
    </div>
  );
}
