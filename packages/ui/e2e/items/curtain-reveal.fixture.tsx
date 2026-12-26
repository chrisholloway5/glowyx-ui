import {
  CurtainReveal,
  CurtainRevealBack,
  CurtainRevealFront,
  type CurtainRevealProps,
  ShimmerText,
} from "glowyx-ui";
import { type CSSProperties, type ReactNode, useState } from "react";

/** The spec looks for this red: nothing else in the scenes has it. */
const red = "rgb(200, 30, 30)";
// Every link has a tabIndex, because Safari's Tab leaves out those without one.
const link: CSSProperties = { color: "inherit", font: "16px/24px Arial, sans-serif" };

const front = (height: number) => (
  <CurtainRevealFront
    key="front"
    render={<main />}
    data-testid="front"
    style={{
      minHeight: height,
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      alignItems: "flex-start",
      padding: "80px 16px",
      boxSizing: "border-box",
    }}
  >
    <a tabIndex={0} href="#back" style={link}>
      To the back
    </a>
    <a tabIndex={0} href="#last-line" style={link}>
      To its last line
    </a>
    <button
      type="button"
      style={link}
      onClick={() => {
        // What the router of an app does.
        setTimeout(() => document.getElementById("back")?.scrollIntoView(), 30);
      }}
    >
      By script
    </button>
    <a tabIndex={0} href="#there" style={link}>
      Last of the page
    </a>
  </CurtainRevealFront>
);

const back = (height: number, children?: ReactNode) => (
  <CurtainRevealBack
    key="back"
    id="back"
    data-testid="back"
    style={{
      height,
      boxSizing: "border-box",
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      alignItems: "flex-start",
      padding: 16,
      background: red,
      color: "white",
    }}
  >
    <a tabIndex={0} href="#there" style={link}>
      First of the back
    </a>
    {children}
    <a tabIndex={0} href="#there" id="last-line" style={link}>
      Last of the back
    </a>
  </CurtainRevealBack>
);

type Options = Omit<CurtainRevealProps, "children">;

const Below = ({ height, ...props }: Options & { height: number }) => (
  <CurtainReveal {...props}>
    {front(1500)}
    {back(height)}
  </CurtainReveal>
);
const Above = ({ height, ...props }: Options & { height: number }) => (
  <CurtainReveal at="top" {...props}>
    {back(height)}
    {front(1500)}
  </CurtainReveal>
);

export const Footer = () => <Below height={300} />;
export const TallFooter = () => <Below height={1200} />;
export const Title = () => <Above height={400} />;
export const TallTitle = () => <Above height={1200} />;
export const Straight = () => <Below height={300} edge="straight" />;
export const Deep = () => <Below height={300} depth />;
export const DeepTitle = () => <Above height={400} depth />;

/** Something in the back that moves by itself. */
export const Lively = () => (
  <CurtainReveal>
    {front(1500)}
    {back(300, <ShimmerText data-testid="light">The last boat</ShimmerText>)}
  </CurtainReveal>
);

/** A back that opens and closes a part of its own. */
export function Opens() {
  const [open, setOpen] = useState(false);
  return (
    <CurtainReveal>
      {front(1500)}
      <CurtainRevealBack data-testid="back" style={{ background: red, color: "white" }}>
        <div style={{ height: 300 }}>
          <button type="button" style={{ ...link, marginTop: 170 }} onClick={() => setOpen(!open)}>
            Opening hours
          </button>
        </div>
        {open && <div style={{ height: 200 }}>Every day but Monday</div>}
      </CurtainRevealBack>
    </CurtainReveal>
  );
}

/** More of the page after it, below a bar. */
export const Between = () => (
  <>
    <Below height={300} />
    <p style={{ height: 1000, margin: 0 }}>More of the page</p>
  </>
);

export const Boxed = () => (
  <section
    // biome-ignore lint/a11y/noNoninteractiveTabindex: a box that scrolls takes the focus
    tabIndex={0}
    aria-label="Box"
    style={{ height: 500, overflowY: "auto", position: "relative" }}
  >
    <Below height={200} />
  </section>
);
