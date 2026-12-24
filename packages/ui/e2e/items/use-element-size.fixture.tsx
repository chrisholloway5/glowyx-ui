// Boxes of every kind that is measured, each with the first size it knew in a frame and the last.
import { type UseElementSizeOptions, useElementSize } from "glowyx-ui";
import { type CSSProperties, type RefObject, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

function Box({
  name,
  style,
  svg,
  ...options
}: { name: string; style?: CSSProperties; svg?: boolean } & UseElementSizeOptions) {
  const ref = useRef<Element>(null);
  const size = useElementSize(ref, options);
  const text = size ? `${size.width} x ${size.height}` : "none";
  const latest = useRef(text);
  const [first, setFirst] = useState("");
  useLayoutEffect(() => {
    latest.current = text;
  }, [text]);
  // The first frame's callbacks run before its paint.
  useLayoutEffect(() => {
    requestAnimationFrame(() => setFirst(latest.current));
  }, []);
  return (
    <div style={{ width: 400 }}>
      {svg ? (
        <svg ref={ref as RefObject<SVGSVGElement>} data-testid={name} style={style} />
      ) : (
        <div ref={ref as RefObject<HTMLDivElement>} data-testid={name} style={style} />
      )}
      <output data-testid={`${name}-first`}>{first}</output>
      <output data-testid={`${name}-size`}>{text}</output>
    </div>
  );
}

const frame: CSSProperties = {
  boxSizing: "border-box",
  height: 100,
  padding: 10,
  border: "5px solid",
};

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(
  <>
    <Box name="border" style={frame} />
    <Box name="content" style={{ ...frame, overflowY: "scroll" }} box="content-box" />
    <Box name="scaled" style={{ ...frame, transform: "scale(.5) rotate(20deg)" }} />
    <Box name="hidden" style={{ ...frame, display: "none" }} />
    <Box name="exact" style={{ height: 20, width: 100.25 }} round={false} />
    <Box name="svg" style={{ height: 40, width: 120 }} svg />
  </>,
);
