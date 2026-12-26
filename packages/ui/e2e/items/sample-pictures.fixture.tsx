// The scenes and what people do with them. sample-pictures.spec.ts measures the last ones.

import { createRoot } from "react-dom/client";
import {
  type Picture,
  SamplePicture,
  type SampleScene,
} from "../../src/components/ui/sample-pictures.js";

const scenes: readonly SampleScene[] = [
  "hills",
  "harbour",
  "studio",
  "table",
  "street",
  "workshop",
  "room",
  "portrait",
  "object",
  "stage",
  "dish",
  "dining-room",
  "gym",
  "treatment-room",
  "classroom",
  "facade",
  "plan",
  "site",
  "instrument",
  "machine",
];

const row = { display: "flex", flexWrap: "wrap", gap: 16 } as const;

export function All() {
  return (
    <div
      style={{
        ...row,
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(15rem, 1fr))",
        width: "100%",
      }}
    >
      {scenes.map((scene) => (
        <SamplePicture key={scene} scene={scene} className="rounded-xl" />
      ))}
    </div>
  );
}

/** Both lights beside each other, whatever the page's mode. */
export function Lights() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, width: "100%" }}>
      {scenes.flatMap((scene) => [
        <SamplePicture key={`${scene} day`} scene={scene} light="day" />,
        <SamplePicture key={`${scene} dusk`} scene={scene} light="dusk" />,
      ])}
    </div>
  );
}

/** The six arrangements of the scenes that have them. */
export function Seeds() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 8, width: "100%" }}>
      {(["dish", "facade", "object"] as const).flatMap((scene) =>
        [1, 2, 3, 4, 5, 6].map((seed) => (
          <SamplePicture key={`${scene} ${seed}`} scene={scene} seed={seed} />
        )),
      )}
    </div>
  );
}

const boxes = {
  wide: { width: "100%", height: 160 },
  square: { width: 200, height: 200 },
  tall: { width: 130, height: 300 },
} as const;

export function Cropped() {
  return (
    <div style={{ ...row, width: "100%" }}>
      {Object.entries(boxes).map(([name, box]) => (
        <div key={name} data-testid={name} style={box}>
          <SamplePicture scene="harbour" />
        </div>
      ))}
      {(["start", "center", "end"] as const).map((focus) => (
        <div key={focus} data-testid={focus} style={boxes.tall}>
          <SamplePicture scene="harbour" focus={focus} />
        </div>
      ))}
    </div>
  );
}

/** A photograph's stand-in, so that the fixture asks nobody for a file. */
const photo =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='400'%3E%3Cpath fill='%23786' d='M0 0h600v400H0z'/%3E%3C/svg%3E";

const cards: readonly { title: string; picture: Picture }[] = [
  { title: "Drawn", picture: { scene: "table", alt: "Breakfast by the window" } },
  { title: "Photo", picture: { src: photo, alt: "A field", width: 600, height: 400 } },
];

export function Swap() {
  return (
    <div style={row}>
      {cards.map(({ title, picture }) => (
        <figure key={title} style={{ width: 240, margin: 0 }}>
          {picture.scene ? (
            <SamplePicture scene={picture.scene} label={picture.alt} className="aspect-4/3" />
          ) : (
            <img
              src={picture.src}
              alt={picture.alt}
              width={picture.width}
              height={picture.height}
              style={{ aspectRatio: "4 / 3", width: "100%", height: "auto", objectFit: "cover" }}
            />
          )}
          <figcaption>{title}</figcaption>
        </figure>
      ))}
    </div>
  );
}

export function Wireframe() {
  return (
    <div className="wireframe" style={{ ...row, width: "100%" }}>
      <div style={{ width: 300 }}>
        <SamplePicture scene="harbour" />
      </div>
      <div style={{ width: 200, height: 260 }}>
        <SamplePicture scene="hills" label="" />
      </div>
    </div>
  );
}

const root = globalThis.document?.getElementById("root");
if (root) {
  createRoot(root).render(
    <main>
      <div hidden>
        <SamplePicture scene="harbour" />
      </div>
      <Cropped />
      <Wireframe />
    </main>,
  );
}
