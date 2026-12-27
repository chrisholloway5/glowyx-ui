import { type ReactNode, useState } from "react";
import { OutlineText } from "../../src/components/effects/outline-text.js";

const Page = ({ children, width = 600 }: { children: ReactNode; width?: number }) => (
  <div style={{ width, maxWidth: "100%", padding: 20, fontSize: 64, lineHeight: 1.1 }}>
    {children}
  </div>
);

const phrase = "Type for a tall tilted knot";

export const View = () => (
  <Page>
    <OutlineText fill="view" duration={10}>
      Harbour
    </OutlineText>
  </Page>
);

/** Red letters without a line, and blue ink exactly over them: what shows red isn't covered. */
export const Over = () => (
  <Page width={420}>
    <style>
      {"#over{-webkit-text-stroke:0;-webkit-text-fill-color:red}" +
        "#over [data-outline-text-layer]{-webkit-text-stroke:0;-webkit-text-fill-color:blue}"}
    </style>
    <OutlineText id="over" fill="none" filled style={{ padding: "4px 12px" }}>
      {phrase}
    </OutlineText>
  </Page>
);

/** In the font of the spec, whose A is two bars that lie over each other. */
export const Crossing = () => (
  <div style={{ padding: 20, fontFamily: "Crossed", fontSize: 200, lineHeight: 1 }}>
    <OutlineText id="clean">A</OutlineText>
    <OutlineText id="crossed" surface="transparent">
      A
    </OutlineText>
  </div>
);

export const Link = () => (
  <Page>
    <a href="#pier">
      <OutlineText fill="hover" duration={0.3}>
        Pier
      </OutlineText>
    </a>
  </Page>
);

export function Switched() {
  const [filled, setFilled] = useState(false);
  return (
    <Page>
      <button type="button" onClick={() => setFilled(!filled)}>
        Fill
      </button>
      <OutlineText filled={filled} duration={0.2}>
        Pier
      </OutlineText>
    </Page>
  );
}

export const Footer = () => (
  <Page>
    <div style={{ height: 2000 }} />
    <OutlineText fill="scroll">Harbour</OutlineText>
  </Page>
);

export const Middle = () => (
  <Page>
    <div style={{ height: 2000 }} />
    <OutlineText fill="scroll">Harbour</OutlineText>
    <div style={{ height: 2000 }} />
  </Page>
);

export const Pointer = () => (
  <Page>
    <div style={{ height: 200 }} />
    <OutlineText fill="pointer" reach={60}>
      Harbour
    </OutlineText>
  </Page>
);
