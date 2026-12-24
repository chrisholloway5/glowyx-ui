// Heroes made of the shared parts, as the templates put them together. hero-parts.spec.ts measures some.
import { Button, Card, CardContent, CardHeader, CardTitle, Input } from "glowyx-ui";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  Hero,
  HeroActions,
  HeroCopy,
  HeroEyebrow,
  HeroMedia,
  HeroNote,
  HeroText,
  HeroTitle,
} from "../../src/components/ui/hero-parts.js";
import { SamplePicture } from "../../src/components/ui/sample-pictures.js";

/** Outside the padding of the page that shows it, as in an app. */
const wide = { width: "100%" } as const;

interface WordsProps {
  id: string;
  title: string;
  headingLevel?: 1 | 2;
  eyebrow?: ReactNode;
}

const Words = ({ id, title, headingLevel, eyebrow = "For teams of two to twenty" }: WordsProps) => (
  <HeroCopy>
    <HeroEyebrow>{eyebrow}</HeroEyebrow>
    <HeroTitle id={id} headingLevel={headingLevel}>
      {title}
    </HeroTitle>
    <HeroText>
      Put tasks, notes and dates on one page, and see on Monday what has to be done by Friday.
    </HeroText>
    <HeroActions>
      <Button size="lg" nativeButton={false} render={<a href="#start" />}>
        Start a plan
      </Button>
      <Button size="lg" variant="outline" nativeButton={false} render={<a href="#tour" />}>
        See how it works
      </Button>
    </HeroActions>
    <HeroNote>Free for three people. No card needed.</HeroNote>
  </HeroCopy>
);

export function Basic() {
  return (
    <Hero aria-labelledby="basic" data-testid="basic">
      <Words id="basic" title="Plan the week in one place" />
    </Hero>
  );
}

export function Start() {
  return (
    <Hero align="start" aria-labelledby="start" data-testid="start">
      <Words id="start" title="A calmer way to run a small team" />
      <HeroMedia>
        <Card>
          <CardHeader>
            <CardTitle>This week</CardTitle>
          </CardHeader>
          <CardContent>Three tasks are due by Friday. Mara has the first one.</CardContent>
        </Card>
      </HeroMedia>
    </Hero>
  );
}

export function OverMedia() {
  return (
    <Hero tone="over-media" align="start" size="lg" aria-labelledby="over" style={wide}>
      <SamplePicture scene="harbour" label="" className="absolute inset-0 -z-10" />
      <Words id="over" title="Cabins by the water" eyebrow="Open from April" />
    </Hero>
  );
}

export function OverMediaCentered() {
  return (
    <Hero tone="over-media" aria-labelledby="over-center">
      <SamplePicture scene="hills" light="day" label="" className="absolute inset-0 -z-10" />
      <Words id="over-center" title="A week in the hills" eyebrow="Open from April" />
    </Hero>
  );
}

export function SecondOnAPage() {
  return (
    <Hero size="sm" tone="muted" aria-labelledby="second" data-testid="second">
      <Words
        id="second"
        title="Ready when you are"
        headingLevel={2}
        eyebrow={<a href="#prices">Prices</a>}
      />
    </Hero>
  );
}

export function Inverse() {
  return (
    <Hero tone="inverse" align="start" size="sm" aria-labelledby="inverse">
      <Words id="inverse" title="Bring the whole team along" headingLevel={2} />
      <HeroMedia bleed="bottom">
        <SamplePicture scene="workshop" className="rounded-t-xl" />
      </HeroMedia>
    </Hero>
  );
}

export function BleedEnd() {
  return (
    <Hero align="start" aria-labelledby="bleed" data-testid="bleed">
      <Words id="bleed" title="Made at one bench" />
      <HeroMedia bleed="end">
        <SamplePicture scene="workshop" className="rounded-s-xl" />
      </HeroMedia>
    </Hero>
  );
}

export function LongWords() {
  return (
    <Hero size="lg" aria-labelledby="long" data-testid="long">
      <HeroCopy>
        <HeroEyebrow>Kraftfahrzeughaftpflichtversicherungsgesellschaft</HeroEyebrow>
        <HeroTitle id="long">Donaudampfschifffahrtsgesellschaftskapitän</HeroTitle>
        <HeroText>Rindfleischetikettierungsüberwachungsaufgabenübertragungsgesetz</HeroText>
        <HeroActions>
          <Button>Los</Button>
        </HeroActions>
      </HeroCopy>
    </Hero>
  );
}

/** A picture without any dark: the worst there is for light words. */
const White = () => (
  <div className="absolute inset-0 -z-10" data-slot="white" style={{ background: "#fff" }} />
);

/** More words than the picture beside them is high. */
const Higher = ({ height }: { height: "auto" | "screen" }) => (
  <Hero align="start" height={height} data-testid={`higher-${height}`}>
    <HeroCopy>
      <HeroTitle headingLevel={2}>Long words</HeroTitle>
      <HeroText>{"Tasks, notes and dates on one page for everybody. ".repeat(8)}</HeroText>
    </HeroCopy>
    <HeroMedia bleed="bottom">
      <div style={{ height: 120, background: "var(--primary)" }} />
    </HeroMedia>
  </Hero>
);

const root = globalThis.document?.getElementById("root");
if (root) {
  createRoot(root).render(
    <>
      <Hero height="screen" align="start" aria-labelledby="screen" data-testid="screen">
        <Words id="screen" title="As high as the window" />
      </Hero>
      <Basic />
      <Start />
      <SecondOnAPage />
      <BleedEnd />
      <LongWords />
      <Higher height="auto" />
      <Higher height="screen" />
      {(["md", "lg"] as const).map((size) => (
        <Hero key={size} align="start" size={size} data-testid={`beside-${size}`}>
          <HeroCopy>
            <HeroTitle headingLevel={2}>Communication</HeroTitle>
          </HeroCopy>
          <HeroMedia>A picture</HeroMedia>
        </Hero>
      ))}
      <Hero tone="over-media" align="start" data-testid="media-over-media">
        <White />
        <Words id="media-over-media" title="Words on both sides" />
        <HeroMedia>
          <HeroText>Words beside them</HeroText>
        </HeroMedia>
      </Hero>
      {(["start", "center"] as const).map((align) => (
        <Hero key={align} tone="over-media" align={align} size="lg" data-testid={`white-${align}`}>
          <White />
          <Words id={`white-${align}`} title="White words on a white picture stay readable here" />
        </Hero>
      ))}
      <div style={{ width: 300 }}>
        <Hero data-testid="narrow">
          <HeroCopy>
            <HeroTitle headingLevel={2}>In a narrow column</HeroTitle>
            <HeroActions>
              <Input aria-label="Email" />
              <Button>Join</Button>
              <Button variant="outline">Ask</Button>
            </HeroActions>
          </HeroCopy>
        </Hero>
      </div>
    </>,
  );
}
