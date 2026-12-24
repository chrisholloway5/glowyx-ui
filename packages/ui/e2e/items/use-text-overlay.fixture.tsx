import { type CSSProperties, type ReactNode, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { type TextOverlay, useTextOverlay } from "../../src/hooks/use-text-overlay.js";

type By = "line" | "word" | "letter";

declare global {
  interface Window {
    overlays: Record<string, TextOverlay>;
    /** Covers a text, and says how many copies there are and how far off the worst is, in px. */
    copyMissOf: (name: string, by: By) => { copies: number; off: number };
  }
}
window.overlays = {};

/** Each letter that is drawn under `root`, with its place. */
function lettersOf(root: Element) {
  const found: { letter: string; x: number; y: number; right: number }[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    for (let i = 0; i < node.length; i++) {
      if (/[\s\u00ad]/.test(node.data.charAt(i))) continue;
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const box = [...range.getClientRects()].filter(({ width }) => width > 0).at(-1);
      if (box) found.push({ letter: node.data.charAt(i), x: box.x, y: box.y, right: box.right });
    }
  }
  return found;
}

window.copyMissOf = (name, by) => {
  const all = document.querySelector(`[data-testid="${name}"]`) as HTMLElement;
  const [text, layer] = [all.children[0], all.children[1]] as [HTMLElement, HTMLElement];
  const copies = window.overlays[name]?.cover(by) ?? [];
  const real = lettersOf(text);
  // The hyphens a browser draws are letters in the copies.
  const drawn = lettersOf(layer).filter(({ letter }) => letter !== "-");
  let off = real.length === drawn.length && real.length > 0 ? 0 : Number.NaN;
  real.forEach((one, i) => {
    const copy = drawn[i];
    if (!copy) return;
    off = Math.max(off, Math.abs(one.x - copy.x), Math.abs(one.y - copy.y));
  });
  return { copies: copies.length, off };
};

function Text({
  name,
  style,
  inside,
  children,
}: {
  name: string;
  style?: CSSProperties;
  inside?: CSSProperties;
  children: ReactNode;
}) {
  const text = useRef<HTMLSpanElement>(null);
  const layer = useRef<HTMLSpanElement>(null);
  window.overlays[name] = useTextOverlay(text, layer);
  return (
    <p style={{ width: 240, margin: "0 0 20px", ...style }}>
      <span data-testid={name} style={{ position: "relative", ...inside }}>
        <span ref={text}>{children}</span>
        <span
          ref={layer}
          aria-hidden="true"
          style={{ position: "absolute", inset: 0, pointerEvents: "none", userSelect: "none" }}
        />
      </span>
    </p>
  );
}

const block: CSSProperties = { display: "block" };

function App() {
  const [width, setWidth] = useState(240);
  return (
    <div style={{ font: "20px/1.5 Arial, sans-serif" }}>
      <button type="button" onClick={() => setWidth(180)}>
        Narrower
      </button>
      <Text name="block" inside={block} style={{ width }}>
        The night train to the coast leaves AWAY from platform four at ten.
      </Text>
      <Text name="inline">The night train to the coast leaves from platform four.</Text>
      <Text name="rich" inside={block}>
        Take{" "}
        <a href="#late" id="late">
          the <b>late</b> boat to the island
        </a>
        , it is <span style={{ fontSize: 28 }}>half</span> empty.
      </Text>
      <Text name="justified" inside={block} style={{ textAlign: "justify" }}>
        The night train to the coast leaves from platform four at ten.
      </Text>
      <Text name="arabic" inside={block} style={{ direction: "rtl" }}>
        يغادر القطار الليلي إلى الساحل من الرصيف الرابع
      </Text>
      <Text name="hyphen" inside={block} style={{ width: 90 }}>
        {"over\u00adwhelm\u00ading weather"}
      </Text>
      <Text name="small" inside={block} style={{ transform: "scale(.5)" }}>
        The night train to the coast leaves from platform four.
      </Text>
      <Text name="centred" inside={block} style={{ textAlign: "center", textIndent: 30 }}>
        The night train to the coast leaves from platform four.
      </Text>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
