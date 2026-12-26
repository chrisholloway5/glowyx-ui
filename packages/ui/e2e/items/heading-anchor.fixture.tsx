import {
  AnchorHeading,
  type AnchorHeadingProps,
  Card,
  CardContent,
  TableOfContents,
} from "glowyx-ui";

const One = (props: Partial<AnchorHeadingProps>) => (
  <AnchorHeading data-glowyx-heading-anchor="" level={2} {...props}>
    {props.children ?? "Read the meter"}
  </AnchorHeading>
);

export const Plain = () => (
  <main style={{ padding: 40, maxWidth: 400 }}>
    <One />
    <p>Only the black figures count.</p>
  </main>
);

const long = "Clean the rollers every evening, or the next morning begins with stripes on paper";

export const Long = () => (
  <main style={{ padding: 40 }}>
    <One>{long}</One>
    <One wrap="wrap" id="wrapped">
      {long}
    </One>
    <One align="center" id="centred">
      {long}
    </One>
    <One level={1} size="display-md" id="display">
      {long}
    </One>
    <One level={5} id="small" trim>
      {long}
    </One>
  </main>
);

export const Margin = () => (
  <main style={{ padding: 40 }}>
    <One markSide="start" mark="link">
      {long}
    </One>
    <One markSide="start" id="trimmed" trim>
      Trimmed
    </One>
  </main>
);

export const Page = () => (
  <div style={{ "--glowyx-sticky-top": "80px" } as object}>
    <header style={{ position: "sticky", top: 0, height: 80, background: "silver" }}>A bar</header>
    <main style={{ padding: 40 }}>
      <TableOfContents wideFrom="always" />
      <div style={{ height: 1500 }} />
      <One action="go">Read the meter</One>
      <div style={{ height: 1500 }} />
      <One action="go">日本 &amp; more</One>
      <div style={{ height: 1500 }} />
    </main>
  </div>
);

export const Narrow = () => (
  <Card>
    <CardContent>
      <One>{`Donaudampfschifffahrt${"sgesellschaft".repeat(4)}`}</One>
    </CardContent>
  </Card>
);
