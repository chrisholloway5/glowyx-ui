// The goods and what people do with them. sample-goods.spec.ts measures the last ones.

import { createRoot } from "react-dom/client";
import {
  SampleGood,
  type SampleGoodView,
  sampleGoodNames,
} from "../../src/components/ui/sample-goods.js";
import { ShopPicture } from "../../src/components/ui/shop-picture.js";

const views: readonly SampleGoodView[] = ["front", "back", "detail", "in-use", "in-scale"];
const colors = [
  "oklch(0.55 0.08 150)",
  "oklch(0.95 0.01 90)",
  "oklch(0.62 0.13 40)",
  "oklch(0.25 0.02 265)",
  "oklch(0.8 0.11 85)",
  "oklch(0.5 0.1 250)",
];

const grid = (smallest: string) => ({
  display: "grid",
  gridTemplateColumns: `repeat(auto-fill, minmax(min(${smallest}, 100%), 1fr))`,
  gap: 12,
  width: "100%",
});

export function All() {
  return (
    <div style={grid("11rem")}>
      {sampleGoodNames.map((good, i) => (
        <SampleGood
          key={good}
          good={good}
          color={colors[i % colors.length]}
          className="rounded-lg"
        />
      ))}
    </div>
  );
}

export function EveryView() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 6, width: "100%" }}>
      {sampleGoodNames.flatMap((good, i) =>
        views.map((view) => (
          <SampleGood
            key={`${good} ${view}`}
            good={good}
            view={view}
            color={colors[(i + 2) % colors.length]}
          />
        )),
      )}
    </div>
  );
}

export function Colours() {
  return (
    <div style={grid("8rem")}>
      {colors.map((color) => (
        <SampleGood key={color} good="bowl" color={color} label={`Bowl in ${color}`} />
      ))}
      <SampleGood good="coat" color="black" />
      <SampleGood good="coat" color="white" />
    </div>
  );
}

export function Grounds() {
  return (
    <div style={grid("9rem")}>
      {sampleGoodNames.map((good) => (
        <SampleGood key={good} good={good} ground="scene" />
      ))}
      <SampleGood good="chair" ground="none" />
    </div>
  );
}

/** A photograph's stand-in, so that the fixture asks nobody for a file. */
const photo =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='400'%3E%3Cpath fill='%23786' d='M0 0h600v400H0z'/%3E%3C/svg%3E";

const pictures = [
  { src: photo, alt: "A photograph", width: 600, height: 400 },
  { scene: "table", alt: "A scene" },
  { good: "coat", view: "front", color: "oklch(0.55 0.08 150)", alt: "A good" },
] as const;

const boxes = {
  free: { width: 160 },
  wide: { width: 300, height: 120 },
  square: { width: 160, height: 160 },
  tall: { width: 90, height: 240 },
} as const;

export function Boxes() {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "start", gap: 12, width: "100%" }}>
      {pictures.flatMap((picture) =>
        (["cover", "contain"] as const).flatMap((fit) =>
          Object.entries(boxes).map(([name, box]) => {
            const id = `${"src" in picture ? "photo" : "scene" in picture ? "scene" : "good"}-${fit}-${name}`;
            return (
              <div key={id} data-testid={id} style={box}>
                <ShopPicture picture={picture} fit={fit} />
              </div>
            );
          }),
        ),
      )}
    </div>
  );
}

export function Wireframe() {
  return (
    <div className="wireframe" style={grid("8rem")}>
      <SampleGood good="coat" view="in-scale" />
      <SampleGood good="bicycle" />
      <SampleGood good="bowl" label="" />
    </div>
  );
}

const root = globalThis.document?.getElementById("root");
if (root) {
  createRoot(root).render(
    <main>
      <div hidden>
        <SampleGood good="coat" />
      </div>
      <Boxes />
      <Wireframe />
    </main>,
  );
}
