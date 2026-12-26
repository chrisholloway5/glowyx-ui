import { Badge, ImageGallery, ImageGalleryStage, ImageGalleryThumbnails } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours are files: src: "/mug-front.jpg". */
const draw = (shapes: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000">${shapes}</svg>`,
  )}`;

const photos = [
  {
    src: draw(
      '<path fill="none" stroke="#2f5d62" stroke-width="44" d="M700 400c150-30 170 230-10 240"/><path fill="#2f5d62" d="M280 300h430v380q0 60-60 60H340q-60 0-60-60z"/><path fill="#f7f4ec" d="M270 280h450v36H270z"/><path fill="#fff" opacity=".14" d="M320 330h50v360h-50z"/>',
    ),
    alt: "A green enamel mug with a white rim, from the front",
    label: "Front",
  },
  {
    src: draw(
      '<path fill="none" stroke="#2f5d62" stroke-width="44" d="M300 400c-150-30-170 230 10 240"/><path fill="#2f5d62" d="M290 300h430v380q0 60-60 60H350q-60 0-60-60z"/><path fill="#f7f4ec" d="M280 280h450v36H280zM440 460l65-70 65 70v110H440z"/><path fill="#2f5d62" d="M488 510h34v60h-34z"/>',
    ),
    alt: "The back of the mug, with a small white hut on it",
    label: "Back",
  },
  {
    src: draw(
      '<path fill="none" stroke="#2f5d62" stroke-width="44" d="M720 500h150"/><circle cx="480" cy="500" r="260" fill="#2f5d62"/><circle cx="480" cy="500" r="245" fill="#f7f4ec"/><circle cx="480" cy="500" r="200" fill="#e3ddcd"/>',
    ),
    alt: "The mug from above: its inside is white",
    label: "Inside",
  },
  {
    src: draw(
      '<circle cx="500" cy="500" r="250" fill="#2f5d62"/><circle cx="500" cy="500" r="190" fill="#244a4e"/><path fill="none" stroke="#f7f4ec" stroke-width="10" d="M430 520l70-74 70 74v70H430z"/>',
    ),
    alt: "The base, with a hut pressed into it",
    label: "Base",
  },
  {
    src: draw(
      '<path fill="#8a623f" d="M0 660h1000v340H0z"/><path fill="none" stroke="#2f5d62" stroke-width="30" d="M620 500c100-20 110 150-10 160"/><path fill="#2f5d62" d="M340 430h290v220q0 40-40 40H380q-40 0-40-40z"/><path fill="#f7f4ec" d="M332 416h306v26H332z"/><path fill="none" stroke="#9aa7a8" stroke-width="12" stroke-linecap="round" d="M420 380q-30-50 0-100t0-100M540 380q-30-50 0-100t0-100"/>',
    ),
    alt: "The mug on a wooden table, with steam rising from it",
    label: "On a table",
  },
  {
    src: draw(
      '<path fill="#c79f6f" d="M240 320h520v440H240z"/><path fill="#a97f4f" d="M240 320l80-90h360l80 90z"/><path fill="#f7f4ec" d="M410 470h180v140H410z"/><path fill="#2f5d62" d="M450 560v-40l50-34 50 34v40z"/>',
    ),
    alt: "The cardboard box that it comes in",
    label: "Box",
  },
];

export default function ImageGalleryProduct() {
  return (
    <ImageGallery label="Enamel mug" items={photos} zoom="lightbox" className="w-full max-w-md">
      <ImageGalleryStage>
        <Badge>New</Badge>
      </ImageGalleryStage>
      <ImageGalleryThumbnails />
    </ImageGallery>
  );
}
