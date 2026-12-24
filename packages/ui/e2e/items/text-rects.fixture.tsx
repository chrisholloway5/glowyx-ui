import type { CSSProperties, ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { type TextRect, textRects } from "../../src/lib/text-rects.js";

type By = "line" | "word" | "letter";

declare global {
  interface Window {
    rectsOf: (name: string, by: By) => Omit<TextRect, "range">[];
    /** How far, at most, a mark placed at a piece's numbers is from the piece itself, in px. */
    missOf: (name: string, by: By) => number;
  }
}

const find = (name: string) => {
  const element = document.querySelector<HTMLElement>(`[data-testid="${name}"]`);
  if (!element) throw new Error(`no ${name}`);
  return element;
};

window.rectsOf = (name, by) => textRects(find(name), by).map(({ range, ...rect }) => rect);

window.missOf = (name, by) => {
  const root = find(name);
  const rects = textRects(root, by);
  let miss = 0;
  for (const { x, y, width, height, range } of rects) {
    const mark = document.createElement("i");
    mark.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${width}px;height:${height}px`;
    root.append(mark);
    const at = mark.getBoundingClientRect();
    const real = range.getBoundingClientRect();
    mark.remove();
    miss = Math.max(
      miss,
      Math.abs(at.left - real.left),
      Math.abs(at.top - real.top),
      Math.abs(at.right - real.right),
      Math.abs(at.bottom - real.bottom),
    );
  }
  return rects.length > 0 ? miss : Number.NaN;
};

const box: CSSProperties = {
  position: "relative",
  width: 220,
  padding: 12,
  border: "4px solid",
  font: "20px/1.3 Arial, sans-serif",
};

const Text = ({
  name,
  style,
  children,
}: {
  name: string;
  style?: CSSProperties;
  children: ReactNode;
}) => (
  <div data-testid={name} style={{ ...box, ...style }}>
    {children}
  </div>
);

function App() {
  return (
    <>
      <Text name="latin">The night train leaves at ten, and the restaurant car opens at once.</Text>
      <Text name="arabic" style={{ direction: "rtl" }}>
        يغادر القطار الليلي في الساعة 22:45 من الرصيف الثالث
      </Text>
      <Text name="japanese">夜行列車は十時に出発します。食堂車はすぐに開きます。</Text>
      <Text name="emoji">Pack 👩‍👩‍👧 and 🏳️‍🌈 tonight</Text>
      <Text name="mixed" style={{ width: 600 }}>
        Only <b style={{ fontSize: 44 }}>three</b> seats<sup>1</sup> left
      </Text>
      <Text name="tight" style={{ fontSize: 40, lineHeight: 0.85, width: 200 }}>
        Go to sea by the night train
      </Text>
      <Text name="hyphen" style={{ width: 110 }}>
        Donau&shy;dampf&shy;schiff
      </Text>
      <div style={{ transform: "scale(0.5)" }}>
        <Text name="small">
          The night train leaves at ten, and the restaurant car opens at once.
        </Text>
      </div>
      <Text name="hidden" style={{ display: "none" }}>
        Not here
      </Text>
      <Text name="vertical" style={{ writingMode: "vertical-rl", height: 120 }}>
        The night train leaves
      </Text>
      <Text name="scrolled" style={{ height: 40, overflow: "auto" }}>
        The night train leaves at ten, and the restaurant car opens at once.
      </Text>
      <p style={{ width: 220, font: "20px Arial" }}>
        Read that{" "}
        <a
          href="#a"
          data-testid="inline"
          style={{ position: "relative", borderInlineStart: "3px solid" }}
        >
          the night train leaves at ten
        </a>
      </p>
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
