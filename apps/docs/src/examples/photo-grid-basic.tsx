import { PhotoGrid } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours are files: src: "/saltmere/pier.jpg". */
function draw(
  alt: string,
  [width, height]: readonly [number, number],
  [sky, ground]: readonly [string, string],
  shapes: string,
) {
  const size = Math.min(width, height);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><path fill="${sky}" d="M0 0h${width}v${height}H0z"/><path fill="${ground}" d="M0 ${height * 0.7}h${width}v${height}H0z"/><svg x="${(width - size) / 2}" y="${(height - size) * 0.7}" width="${size}" height="${size}" viewBox="0 0 100 100" overflow="visible">${shapes}</svg></svg>`;
  return { src: `data:image/svg+xml,${encodeURIComponent(svg)}`, alt, width, height };
}

const photos = [
  draw(
    "A boat with one red sail",
    [1500, 1000],
    ["#cfe2f6", "#5c86bd"],
    '<path fill="#fbf8f1" d="M48 22v38H26z"/><path fill="#e2674a" d="M52 30v30h20z"/><path fill="#24365a" d="M22 64h56l-8 11H31z"/>',
  ),
  draw(
    "The oak behind the dunes",
    [1000, 1300],
    ["#dcead9", "#a8bf7f"],
    '<path fill="#5d4a3f" d="M47 48h6v25h-6z"/><circle cx="50" cy="36" r="19" fill="#4f7d5a"/><circle cx="41" cy="30" r="4" fill="#7fa96f"/>',
  ),
  draw(
    "The lighthouse at sunset",
    [1000, 1400],
    ["#f4c39d", "#2c4a7c"],
    '<path fill="#fbf6ec" d="M42 71l4-45h8l4 45z"/><path fill="#c4483d" d="M44 48h12l1 10H43z"/><path fill="#26364f" d="M45 26v-8h10v8zM44 18l6-6 6 6z"/>',
  ),
  draw(
    "A balloon in the morning",
    [1500, 1000],
    ["#fbe3b5", "#8fb38a"],
    '<circle cx="50" cy="28" r="16" fill="#e2674a"/><path fill="#f2c14e" d="M44 13a30 30 0 0 0 0 30h12a30 30 0 0 0 0-30z"/><path fill="none" stroke="#5d4a3f" d="M43 43l3 9M57 43l-3 9"/><path fill="#5d4a3f" d="M45 52h10v7H45z"/>',
  ),
  draw(
    "A red hut on the beach",
    [1500, 1000],
    ["#f3e4cc", "#e3c293"],
    '<path fill="#c4483d" d="M32 44h36v28H32z"/><path fill="#6a2f27" d="M26 46l24-19 24 19z"/><path fill="#fff3d0" d="M38 52h9v9h-9zM54 52h8v20h-8z"/>',
  ),
  draw(
    "Our parasol",
    [1000, 1000],
    ["#bfe3e0", "#f0d9ac"],
    '<path fill="#fbf6ec" d="M49 34h2v44h-2z"/><path fill="#e2674a" d="M24 42a26 22 0 0 1 52 0z"/><path fill="#fbf6ec" d="M41 42a9 22 0 0 1 18 0z"/>',
  ),
  draw(
    "The bridge to the island",
    [2000, 1000],
    ["#f7d9c4", "#7d9bb8"],
    '<path fill="none" stroke="#26364f" stroke-width="2.5" d="M-90 62h280M10 74V32M90 74V32M-90 50q80 0 100-18 40 46 80 0 20 18 100 18"/>',
  ),
  draw(
    "A gull over the water",
    [1500, 1000],
    ["#e7eef4", "#9dbfd6"],
    '<path fill="none" stroke="#3a4656" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M22 36c10-8 21-4 27 8 8-12 19-16 29-10"/>',
  ),
  draw(
    "Grass on the path to the sea",
    [1300, 1000],
    ["#d5e8ee", "#e8c99b"],
    '<path fill="none" stroke="#6c8a4e" stroke-width="3" stroke-linecap="round" d="M50 76c-2-18-8-28-16-34M50 76c0-20 4-32 12-42M50 76c4-14 12-22 22-26"/>',
  ),
  draw(
    "Full moon over the cliffs",
    [1600, 900],
    ["#16203f", "#0c142c"],
    '<circle cx="66" cy="20" r="8" fill="#f6f0dc"/><path fill="#2f4273" d="M-40 70l44-30 20 14 18-26 22 20 20-16 56 38z"/>',
  ),
];

export default function PhotoGridBasic() {
  return <PhotoGrid photos={photos} label="A week at Saltmere" />;
}
