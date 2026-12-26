import { ImageGallery } from "glowyx-ui";

/** Cloth, drawn here so that nothing has to be loaded. Yours are files, with a large one for the lens. */
const weave = (cloth: string, thread: string, more = "") =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="2000"><defs><pattern id="w" width="20" height="20" patternUnits="userSpaceOnUse"><path fill="${cloth}" d="M0 0h20v20H0z"/><path stroke="${thread}" stroke-width="4" stroke-linecap="round" d="M3 7h9M13 17h9M-7 17h9"/></pattern></defs><path fill="url(#w)" d="M0 0h1600v2000H0z"/>${more}</svg>`,
  )}`;

const photos = [
  {
    src: weave(
      "#b9503c",
      "#d98672",
      '<path fill="#f3e3cf" d="M0 300h1600v60H0zM0 420h1600v24H0zM0 1580h1600v24H0zM0 1660h1600v60H0z"/>',
    ),
    alt: "A red wool blanket with cream stripes at both ends",
    label: "Whole",
  },
  {
    src: weave(
      "#b9503c",
      "#d98672",
      '<path fill="#f3e3cf" d="M0 700h1600v240H0z"/><path stroke="#b9503c" stroke-width="16" stroke-dasharray="60 40" d="M0 820h1600"/>',
    ),
    alt: "The stripe close up, with a red seam along it",
    label: "Stripe",
  },
  {
    src: weave(
      "#b9503c",
      "#d98672",
      `<path fill="#e9e4da" d="M0 1300h1600v700H0z"/><g stroke="#d98672" stroke-width="22" stroke-linecap="round">${Array.from({ length: 20 }, (_, at) => `<path d="M${40 + at * 80} 1290q${at % 2 ? 24 : -24} 150 0 320"/>`).join("")}</g>`,
    ),
    alt: "The fringe at the lower edge",
    label: "Fringe",
  },
  {
    src: weave("#f3e3cf", "#d9b893", '<path fill="#b9503c" d="M1000 0h600L1600 1100z"/>'),
    alt: "The cream back, with one corner folded over",
    label: "Back",
  },
];

export default function ImageGalleryVertical() {
  return (
    <ImageGallery
      label="Wool blanket"
      items={photos}
      thumbnails="start"
      zoom="lens"
      ratio={4 / 5}
      className="w-full max-w-md"
    />
  );
}
