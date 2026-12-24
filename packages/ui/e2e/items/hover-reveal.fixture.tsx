import {
  HoverReveal,
  HoverRevealContent,
  HoverRevealMedia,
  type HoverRevealProps,
} from "glowyx-ui";
import type { ReactNode } from "react";

/** The worst picture there is for white words, or for black ones. */
function Card({
  picture = "white",
  aside,
  children,
  width = 280,
  height = 200,
  ...props
}: HoverRevealProps & {
  picture?: string;
  aside?: ReactNode;
  width?: number;
  height?: number;
}) {
  return (
    <HoverReveal {...props} style={{ width, height, margin: 20 }}>
      <HoverRevealMedia>
        <div style={{ background: picture }} />
      </HoverRevealMedia>
      <HoverRevealContent aside={aside}>
        {children ?? <p style={{ margin: 0, color: "var(--muted-foreground)" }}>Muted words</p>}
      </HoverRevealContent>
    </HoverReveal>
  );
}

const long = Array.from({ length: 30 }, (_, i) => `Line ${i + 1}.`).join(" ");

export function Plain() {
  return <Card />;
}

export function Linked() {
  return (
    <Card aside="Title">
      <a href="#more">More</a>
    </Card>
  );
}

export function Unfolds() {
  return (
    <>
      <Card aside="Title">{long.repeat(4)}</Card>
      <p>After</p>
    </>
  );
}

/** Two beside each other on a small phone. */
export function Small() {
  return (
    <Card aside="Boathouse on the north shore" width={134} height={100}>
      <a href="#more">The old frame stayed, and the glass is new</a>
    </Card>
  );
}

export function Edges() {
  return (
    <>
      <Card from="pointer" cover="full" width={280} height={70} />
      <Card from="pointer" cover="full" width={70} height={280} />
    </>
  );
}

export function Tap() {
  return <Card touch="tap" label="About it" />;
}

export function WholeLink() {
  return (
    <Card render={<a href="#followed" />} touch="shown">
      Go there
    </Card>
  );
}

export function Scrims() {
  return (
    <>
      <Card defaultOpen />
      <Card defaultOpen from="start" />
      <Card defaultOpen cover="full" />
      <Card defaultOpen cover="full" picture="black" />
    </>
  );
}
