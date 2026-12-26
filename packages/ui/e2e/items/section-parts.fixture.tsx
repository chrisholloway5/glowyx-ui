// Pages made of sections, as people put them together. section-parts.spec.ts measures them.
import {
  Button,
  Container,
  ContainerBleed,
  Input,
  Link,
  Section,
  SectionActions,
  SectionDescription,
  SectionEyebrow,
  SectionHeader,
  SectionPanel,
  SectionTitle,
} from "glowyx-ui";
import { Hero, HeroCopy, HeroMedia, HeroTitle } from "../../src/components/ui/hero-parts.js";

const Block = () => <div data-testid="block" style={{ height: 80 }} />;

/** Outside the padding of the page that shows it. */
export function Rhythm() {
  return (
    <div style={{ width: "100%" }}>
      <Section id="one">
        <Block />
      </Section>
      <Section id="two">
        <Block />
      </Section>
      <Section id="three" tone="muted">
        <Block />
      </Section>
      <Section id="four" tone="muted" separate>
        <Block />
      </Section>
      <Section id="five" tone="outlined">
        <Block />
      </Section>
      <Section id="six" tone="outlined">
        <Block />
      </Section>
      <Section id="seven" className="pb-3">
        <Block />
      </Section>
      <Section id="eight" spacing="sm">
        <Block />
      </Section>
    </div>
  );
}

export function Edges() {
  return (
    <div style={{ width: "100%" }}>
      <Container render={<header />}>
        <div id="logo">Logo</div>
      </Container>
      <Hero align="start">
        <HeroCopy id="hero-copy">
          <HeroTitle>Plan the week</HeroTitle>
        </HeroCopy>
        <HeroMedia bleed="end" id="hero-media">
          <Block />
        </HeroMedia>
      </Hero>
      <Section id="section">
        <SectionHeader id="header">
          <SectionTitle>Plan the week</SectionTitle>
        </SectionHeader>
        <SectionPanel bleed id="panel">
          Words
        </SectionPanel>
        <ContainerBleed reach="screen" id="bleed">
          Words
        </ContainerBleed>
      </Section>
    </div>
  );
}

export function Split() {
  return (
    <div style={{ width: "100%" }}>
      <Section>
        <SectionHeader layout="split">
          <SectionEyebrow>Rotas</SectionEyebrow>
          <SectionTitle id="title">A title that is long enough to take two lines here</SectionTitle>
          <SectionDescription id="text">Words beside it.</SectionDescription>
        </SectionHeader>
        <SectionHeader layout="split">
          <SectionTitle id="other-title">
            A title that is long enough to take two lines here
          </SectionTitle>
          <SectionActions id="actions">
            <Button>All of them</Button>
          </SectionActions>
        </SectionHeader>
      </Section>
    </div>
  );
}

export function LongWord() {
  const word = "Donaudampfschifffahrtsgesellschaftskapitaenswitwenrentenamt";
  return (
    <div style={{ width: "100%" }}>
      <Section>
        <SectionHeader>
          <SectionEyebrow>{word}</SectionEyebrow>
          <SectionTitle size="lg">{word}</SectionTitle>
          <SectionDescription>{word}</SectionDescription>
          <SectionActions>
            <Button id="long" size="lg">
              {word}
            </Button>
            <Button id="short" size="lg" variant="outline">
              Start
            </Button>
            <Link href="#more" standalone id="link">
              {word}
            </Link>
          </SectionActions>
        </SectionHeader>
        <p id="own">{word}</p>
      </Section>
    </div>
  );
}

export function OnPrimary() {
  return (
    <div style={{ width: "100%" }}>
      <Section tone="primary">
        <SectionTitle>Plan the week</SectionTitle>
        <Link href="#a">A link</Link>
        <Button>Start</Button>
        <Input aria-label="Name" />
      </Section>
    </div>
  );
}

/** A patch in the colour that each one gives as its ground. It can't be seen. */
export function Grounds() {
  const patch = (
    <div data-testid="patch" style={{ height: 40, background: "var(--glowyx-section-ground)" }} />
  );
  return (
    <div style={{ width: "100%" }}>
      {(["default", "muted", "outlined", "inverse", "primary"] as const).map((tone) => (
        <Section key={tone} tone={tone} spacing="sm">
          {patch}
        </Section>
      ))}
      <Section>
        {(["muted", "outlined", "inverse", "primary"] as const).map((tone) => (
          <SectionPanel key={tone} tone={tone}>
            {patch}
          </SectionPanel>
        ))}
        <SectionPanel tone="primary">
          <SectionPanel tone="outlined">{patch}</SectionPanel>
        </SectionPanel>
      </Section>
    </div>
  );
}

export function Sticky() {
  return (
    <div style={{ width: "100%" }}>
      <Section>
        <div style={{ height: 2000 }}>
          <div id="sticky" style={{ position: "sticky", top: 0 }}>
            Stays
          </div>
        </div>
      </Section>
    </div>
  );
}
