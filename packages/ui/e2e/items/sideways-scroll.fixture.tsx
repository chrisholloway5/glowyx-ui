import { SidewaysScroll, SidewaysScrollItem, type SidewaysScrollProps } from "glowyx-ui";
import { type CSSProperties, useState } from "react";

// Every link has a tabIndex, because Safari's Tab leaves out those without one.
const link: CSSProperties = { color: "inherit", font: "16px/24px Arial, sans-serif" };
const text: CSSProperties = { font: "16px/24px Arial, sans-serif", margin: 0 };

declare global {
  interface Window {
    /** What onIndexChange has been told. */
    passed: number[];
  }
}
const tell = (index: number) => {
  window.passed ??= [];
  window.passed.push(index);
};

/** 300 px of page, then six items of 400 in a room of 952, then more page. */
function Page({
  count = 6,
  width = 400,
  height = 300,
  before = 300,
  after = 900,
  fill = false,
  ...props
}: Omit<SidewaysScrollProps, "label"> & {
  count?: number;
  width?: number;
  height?: number;
  before?: number;
  after?: number;
  fill?: boolean;
}) {
  return (
    <>
      <p style={{ ...text, height: before }}>
        <a href="#item-4" tabIndex={0} style={link}>
          To item 4
        </a>
      </p>
      <SidewaysScroll
        label="Harbours"
        data-testid="section"
        onIndexChange={tell}
        header={<h2 style={{ font: "24px/40px Arial, sans-serif", margin: 0 }}>Harbours</h2>}
        style={{ paddingInline: 24 }}
        {...props}
      >
        {Array.from({ length: count }, (_, i) => `item-${i + 1}`).map((name) => (
          <SidewaysScrollItem key={name} id={name} fill={fill} style={fill ? {} : { width }}>
            <div style={{ height, boxSizing: "border-box", border: "1px solid" }}>
              <a href={`#in-${name}`} tabIndex={0} style={link}>
                Port of {name}
              </a>
            </div>
          </SidewaysScrollItem>
        ))}
      </SidewaysScroll>
      <p style={{ ...text, height: after }} data-testid="after">
        <a href="#after" tabIndex={0} style={link}>
          After
        </a>
      </p>
    </>
  );
}

export const Row = () => <Page />;
/** Below the first screen, so that it can begin while nobody sees it. */
export const Below = () => <Page before={700} />;
export const Fits = () => <Page count={2} />;
export const Tall = () => <Page height={700} />;
export const Fill = () => <Page fill count={3} />;
export const Quick = () => <Page pace={2} />;
/** No heading, and exactly as high as the window. */
export const Bare = () => <Page header={undefined} height={574} />;
/** Nothing comes after it. */
export const AtTheEnd = () => <Page after={0} />;
export const Cut = () => (
  <div style={{ overflow: "hidden" }}>
    <Page />
  </div>
);
/** Comes into the page later. */
export function Opened() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      <div style={{ display: open ? "block" : "none" }}>
        <Page />
      </div>
    </>
  );
}

/** A page as high as the window, whose boxes keep their size while more comes into them. */
export function Grows() {
  const [more, setMore] = useState(false);
  return (
    <>
      <style>{"html,body,#root{height:100%}"}</style>
      <button
        type="button"
        onClick={() => setMore(true)}
        style={{ position: "fixed", insetBlockStart: 0, insetInlineEnd: 0, zIndex: 1 }}
      >
        More
      </button>
      {more && <div style={{ height: 400 }}>More of it</div>}
      <Page before={700} />
    </>
  );
}
export const LongWord = () => <Page header={<h2>{"w".repeat(200)}</h2>} />;

/** A page with a bar at its top. */
export const Bar = () => <style>{"html{--glowyx-inset-top:80px;scroll-padding-top:80px}"}</style>;
