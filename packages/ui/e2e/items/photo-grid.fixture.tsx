import { type ReactNode, useState } from "react";
import {
  PhotoGrid,
  type PhotoGridOwnProps,
  type PhotoGridPhoto,
} from "../../src/components/ui/photo-grid.js";

const draw = (width: number, height: number) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><path fill="#8fb0cf" d="M0 0h${width}v${height}H0z"/></svg>`,
  )}`;

const shapes = [
  [1500, 1000],
  [1000, 1500],
  [1500, 1000],
  [6000, 1000],
  [1000, 1000],
  [1600, 900],
  [500, 3000],
  [1500, 1000],
  [1300, 1000],
  [1000, 1250],
] as const;

const photosOf = (count: number): PhotoGridPhoto[] =>
  Array.from({ length: count }, (_, at) => {
    const [width, height] = shapes[at % shapes.length] ?? shapes[0];
    // One of them has no size.
    const size = at === 8 ? {} : { width, height };
    return {
      id: `p${at + 1}`,
      src: draw(width, height),
      alt: `Photo number ${at + 1}`,
      caption: `Caption ${at + 1}`,
      ...size,
    };
  });

/** With something below, to see whether it moves. */
const Frame = ({ children }: { children: ReactNode }) => (
  <div style={{ boxSizing: "border-box", padding: 16 }}>
    {children}
    <p data-testid="after">Below it</p>
  </div>
);

/** A grid, and which photo was pressed or which are selected. */
function Told(props: PhotoGridOwnProps) {
  const [told, setTold] = useState("");
  return (
    <Frame>
      <PhotoGrid
        photos={photosOf(10)}
        rowHeight={120}
        {...props}
        onValueChange={(value) => setTold(value.join(" "))}
      />
      <output>{told}</output>
    </Frame>
  );
}

export const Rows = () => (
  <Frame>
    <PhotoGrid photos={photosOf(10)} rowHeight={150} gap="md" caption="below" />
  </Frame>
);

/** Two that fill their only row, to the pixel, in a window of 640. */
export const Full = () => (
  <div style={{ width: 604 }} data-testid="box">
    <PhotoGrid photos={photosOf(3).filter((_, at) => at !== 1)} rowHeight={200} />
  </div>
);

export const Squares = () => (
  <Frame>
    <PhotoGrid photos={photosOf(10)} layout="squares" rowHeight={200} />
  </Frame>
);

export const Many = () => (
  <Frame>
    <PhotoGrid photos={photosOf(300)} rowHeight={100} selectable />
  </Frame>
);

export const Captions = () => <Told caption="overlay" lightbox />;

export const Links = () => (
  <Told
    photos={photosOf(4).map((photo) => ({ ...photo, href: `#${photo.id}` }))}
    selectable
    caption="overlay"
  />
);

export const Select = () => <Told selectable />;
