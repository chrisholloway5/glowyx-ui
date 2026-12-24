import { ImageTrail } from "glowyx-ui";

const draw = (colour: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><path fill="${colour}" d="M0 0h400v300H0z"/></svg>`,
  )}`;
const images = ["red", "green", "blue", "orange"].map((colour) => ({ src: draw(colour) }));

export function Section() {
  return (
    <main>
      <ImageTrail images={images} max={4} style={{ height: 400 }}>
        <h1 style={{ margin: 0 }}>Our work</h1>
        <a
          href="#all"
          style={{ position: "absolute", left: "40%", top: 150, width: 300, height: 100 }}
        >
          See all
        </a>
      </ImageTrail>
      <div style={{ height: 1500 }} />
    </main>
  );
}
