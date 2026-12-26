import { ImageGallery, type ImageGalleryItem } from "glowyx-ui";
import { useState } from "react";

const draw = (colour: string, width: number, height: number) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><path fill="${colour}" d="M0 0h${width}v${height}H0z"/></svg>`,
  )}`;

/** Of three shapes, in turn. */
const some = (count: number, hue = 0): ImageGalleryItem[] =>
  Array.from({ length: count }, (_, at) => ({
    src: draw(`hsl(${hue + at * 7} 60% 50%)`, [400, 800, 300][at % 3] ?? 400, 400 + (at % 4)),
    alt: `Picture number ${at + 1}`,
    label: `No. ${at + 1}`,
  }));
const six = some(6);
const box = { src: draw("#c79f6f", 500, 500), alt: "The box", label: "Box" };
const red = [...some(3), box];
const blue = [box, ...some(3, 220)];
const many = some(40);

const frame = { fontFamily: "Arial", padding: 16, maxWidth: 480 };

export const Six = () => (
  <div style={frame}>
    <ImageGallery label="Six" items={six} />
    <button type="button">Buy</button>
  </div>
);

export const Side = () => (
  <div style={frame}>
    <ImageGallery label="Forty" items={many} thumbnails="start" mobileThumbnails />
    <button type="button">Buy</button>
  </div>
);

export const Many = () => (
  <div style={{ ...frame, paddingTop: 900, paddingBottom: 900 }}>
    <ImageGallery label="Forty" items={many} mobileThumbnails />
  </div>
);

export function Colours() {
  const [isBlue, setBlue] = useState(false);
  const [told, setTold] = useState("");
  return (
    <div style={frame}>
      <ImageGallery
        label="Colours"
        items={isBlue ? blue : red}
        onIndexChange={(index) => setTold((last) => `${last}${index} `)}
      />
      <button type="button" onClick={() => setBlue(!isBlue)}>
        Other colour
      </button>
      <output>{told}</output>
    </div>
  );
}

export const Large = () => (
  <div style={frame}>
    <ImageGallery label="Large" items={six} zoom="lightbox" />
  </div>
);

export const Broken = () => (
  <div style={frame}>
    <ImageGallery
      label="Broken"
      items={[{ src: "data:image/png,broken", alt: "The lost one" }, ...some(2)]}
    />
  </div>
);

/** In the middle of a column, which leaves a box as wide as what is in it. */
export const Centred = () => (
  <div style={{ ...frame, display: "flex", flexDirection: "column", alignItems: "center" }}>
    <ImageGallery label="Centred" items={six} />
    <ImageGallery label="With a margin" items={six} style={{ marginInline: 16 }} />
  </div>
);

/** As on a product's page, where the words are longer than the gallery is high. */
export const Beside = () => (
  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32, padding: 16 }}>
    <ImageGallery label="Below" items={six} />
    <p style={{ height: 1200 }}>All about it</p>
    <ImageGallery label="At the start" items={many} thumbnails="start" />
    <p style={{ height: 1200 }}>All about it</p>
  </div>
);
