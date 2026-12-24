import { ImageTrail } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours are cut-out pictures: "/shop/mug.webp". */
const draw = (shapes: string) => ({
  src: `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300">${shapes}</svg>`,
  )}`,
});

const pots = [
  draw(
    '<path fill="#c4583d" d="M60 70h150v150a30 30 0 0 1-30 30H90a30 30 0 0 1-30-30z"/><path fill="none" stroke="#c4583d" stroke-width="20" d="M210 105h20a30 30 0 0 1 30 30v20a30 30 0 0 1-30 30h-20"/><path fill="#e88a6c" d="M80 70h20v180H90a30 30 0 0 1-10-4z"/>',
  ),
  draw(
    '<path fill="#3d6b8c" d="M30 120h240a120 120 0 0 1-85 115v20h-70v-20A120 120 0 0 1 30 120z"/><path fill="#7fa8c4" d="M30 120h240v18H31z"/>',
  ),
  draw(
    '<path fill="#e3b04b" d="M120 30h60v50c50 30 70 60 70 100 0 50-40 90-100 90S50 230 50 180c0-40 20-70 70-100z"/><path fill="#f3d38b" d="M120 60h60v14h-60z"/>',
  ),
  draw(
    '<path fill="#5c7d5a" d="M90 40l110 0 10 60c30 30 40 60 40 90 0 50-40 80-100 80s-100-30-100-80c0-30 10-60 40-90z"/><path fill="none" stroke="#5c7d5a" stroke-width="18" d="M205 70h30a30 30 0 0 1 30 30v40"/><path fill="#8fae8c" d="M86 90h128l4 14H80z"/>',
  ),
];

export default function ImageTrailProducts() {
  return (
    <ImageTrail
      images={pots}
      label="A mug, a bowl, a vase and a jug from the autumn kiln"
      size={110}
      every={70}
      turn={14}
      rest={4}
      order="scattered"
      className="grid min-h-80 w-full place-items-center rounded-xl bg-muted p-6 text-center [&_img]:rounded-none! [&_img]:shadow-none!"
    >
      <div className="rounded-xl bg-muted p-4">
        <h4 className="font-semibold text-2xl tracking-tight">The autumn kiln is open</h4>
        <p className="mt-1 text-muted-foreground text-sm">Forty pieces, each of them once.</p>
      </div>
    </ImageTrail>
  );
}
