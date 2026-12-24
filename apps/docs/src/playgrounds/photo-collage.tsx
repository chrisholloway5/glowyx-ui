import { PhotoCollage } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours are files: src: "/walk/1.jpg". */
const draw = (shapes: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600">${shapes}</svg>`,
  )}`;

const photos = [
  {
    src: draw(
      '<path fill="#cfe3f1" d="M0 0h900v600H0z"/><path fill="#6f9bc0" d="M0 260h900v340H0z"/><path fill="#89ab6d" d="M0 210c230 0 330 60 420 170 60 80 90 150 100 220H0z"/><path fill="none" stroke="#efe0bf" stroke-width="26" stroke-linecap="round" d="M250 600c40-120 10-190-90-250-60-36-110-60-160-70"/><circle cx="700" cy="120" r="46" fill="#fff4d2"/>',
    ),
    alt: "The path along the cliffs",
  },
  {
    src: draw(
      '<path fill="#f6d3b3" d="M0 0h900v600H0z"/><path fill="#4d6b94" d="M0 440h900v160H0z"/><path fill="#26364f" d="M280 600c40-110 130-150 230-150s170 60 210 150z"/><path fill="#fbf6ec" d="M446 460l16-270h76l16 270z"/><path fill="#c4483d" d="M456 300h88l6 70h-100z"/><path fill="#26364f" d="M452 176h96v16h-96zM468 130h64v46h-64zM462 130l38-34 38 34z"/>',
    ),
    alt: "A lighthouse",
  },
  {
    src: draw(
      '<path fill="#dcebf5" d="M0 0h900v600H0z"/><path fill="#5487ae" d="M0 380h900v220H0z"/><path fill="#f2c14e" d="M450 90c120 90 160 170 166 260H450z"/><path fill="#fbf8f1" d="M432 130c-30 90-80 160-150 220h150z"/><path fill="#7b352a" d="M270 366h370l-56 76H330z"/><path fill="#7ba6c6" d="M120 470h260v10H120zM560 520h230v10H560z"/>',
    ),
    alt: "A boat with a yellow sail",
  },
];

export default function Walk() {
  return (
    <div className="w-full max-w-lg">
      <PhotoCollage photos={photos} label="Photos of the walk" lightbox />
    </div>
  );
}
