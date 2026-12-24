import { type CSSProperties, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { observeSize, type SizeEntry } from "../../src/lib/observe-size.js";

type Report = (size: SizeEntry, element: HTMLElement) => void;

/** Writes each size it hears of into `data-seen`. */
function Box({
  name,
  style,
  box,
  onSize,
}: {
  name: string;
  style?: CSSProperties;
  box?: "content-box";
  onSize?: Report;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: each box is made once and never changes.
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const seen: string[] = [];
    return observeSize(
      element,
      (size) => {
        seen.push(`${size.width}x${size.height}`);
        element.dataset.seen = seen.join(" ");
        onSize?.(size, element);
      },
      { box },
    );
  }, []);
  return <div ref={ref} data-testid={name} style={style} />;
}

function Twice() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const stop = observeSize(element, () => {});
    let stopSecond = () => {};
    const timer = setTimeout(() => {
      stopSecond = observeSize(element, ({ width }) => {
        element.dataset.second = String(width);
      });
    }, 100);
    return () => {
      clearTimeout(timer);
      stop();
      stopSecond();
    };
  }, []);
  return <div ref={ref} data-testid="twice" style={{ width: 70, height: 10 }} />;
}

const padded = {
  width: 100,
  height: 40,
  padding: 10,
  border: "1px solid",
  boxSizing: "border-box",
};

function App() {
  return (
    <>
      <Box name="border" style={padded as CSSProperties} />
      <Box name="content" style={padded as CSSProperties} box="content-box" />
      <Box name="vertical" style={{ writingMode: "vertical-rl", width: 50, height: 120 }} />
      <Box name="scaled" style={{ width: 60, height: 20, transform: "scale(0.5)" }} />
      <Box name="hidden" style={{ display: "none" }} />
      <Box
        name="swinging"
        style={{ width: 80, height: 10 }}
        onSize={({ height }, element) => {
          element.style.height = height === 10 ? "20px" : "10px";
        }}
      />
      <Twice />
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
