import { TextRing, type TextRingProps } from "glowyx-ui";
import { type CSSProperties, useState } from "react";

const arial: CSSProperties = { fontFamily: "Arial, sans-serif" };

function Page({ children, ...props }: Partial<TextRingProps>) {
  const [paused, setPaused] = useState(false);
  const [pressed, setPressed] = useState(0);
  return (
    <main style={arial}>
      <button type="button" onClick={() => setPaused(!paused)}>
        {paused ? "Resume motion" : "Pause motion"}
      </button>
      {/* As far to the right as it goes: a corner that sticks out would make the page wider. */}
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <TextRing text="Open for work" paused={paused} {...props}>
          {children ?? (
            <button
              type="button"
              // Safari's own colour for a button is see-through, which nobody prints.
              style={{ color: "inherit" }}
              onClick={() => setPressed(pressed + 1)}
            >
              Pressed {pressed}
            </button>
          )}
        </TextRing>
      </div>
    </main>
  );
}

export const Seal = () => <Page />;
export const Inside = () => <Page reading="inside" />;
export const Once = () => <Page repeat={1} text="Scroll" />;
export const OnceInside = () => <Page repeat={1} text="Scroll" reading="inside" size="lg" />;
export const Card = () => <Page variant="card" />;
export const Hover = () => <Page spin="hover" />;

/** Over a link, and a link itself. */
export const Over = () => (
  <main style={arial}>
    <a href="#under" style={{ position: "absolute", inset: 0 }}>
      Under it
    </a>
    <TextRing
      text="Open for work"
      style={{ position: "absolute", insetInlineStart: 0, insetBlockStart: 0 }}
    />
    <TextRing
      text="Our loaves"
      spin="never"
      style={{ position: "absolute", insetInlineStart: 160, insetBlockStart: 0 }}
      render={<a href="#loaves" />}
    />
  </main>
);

/** One in the page and one that is fixed to the window. */
export const Scrolled = () => (
  <main style={{ ...arial, height: 4000, paddingTop: 300 }}>
    <TextRing text="Our loaves" spin="scroll" data-ring="page" />
    <TextRing
      text="To the top"
      spin="scroll"
      style={{ position: "fixed", insetInlineEnd: 16, insetBlockEnd: 16 }}
      data-ring="fixed"
    />
  </main>
);

export const Small = () => <Page style={{ width: 64, height: 64 }}>{false}</Page>;
