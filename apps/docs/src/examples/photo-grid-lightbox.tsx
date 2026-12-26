import { PhotoGrid } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours are files: src: "/walk/ridge.jpg". */
function draw(
  alt: string,
  caption: string,
  [width, height]: readonly [number, number],
  [sky, far, near]: readonly [string, string, string],
  shapes = "",
) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 100 100" preserveAspectRatio="none"><path fill="${sky}" d="M0 0h100v100H0z"/>${shapes}<path fill="${far}" d="M0 66q14-22 30-8t26-10 24 6 20-6v52H0z"/><path fill="${near}" d="M0 84q20-14 44-4t56-10v30H0z"/></svg>`;
  return { src: `data:image/svg+xml,${encodeURIComponent(svg)}`, alt, caption, width, height };
}

const photos = [
  draw(
    "The whole ridge under a red sky",
    "06:10. Nobody else is up.",
    [2500, 1000],
    ["#e9927a", "#7d4a5b", "#3b2a44"],
  ),
  draw(
    "Blue hills in the haze",
    "07:45, from the first gate.",
    [1000, 1300],
    ["#dfeaf4", "#8fb0cf", "#4c749d"],
  ),
  draw(
    "Green slopes in full sun",
    "10:20. The kettle is on.",
    [1600, 1000],
    ["#c9e4f2", "#8fbf7c", "#4e8a55"],
    '<ellipse cx="74" cy="20" rx="5" ry="8" fill="#fff4cc"/>',
  ),
  draw(
    "Yellow grass before the rain",
    "15:30, and running.",
    [1500, 1000],
    ["#8b95a5", "#c9a94f", "#8a6d2c"],
  ),
  draw(
    "The lake in the evening",
    "18:50. Dry socks, and the last of the bread.",
    [1000, 1100],
    ["#f6cfa6", "#a8809a", "#5a5f94"],
  ),
  draw(
    "Black hills and a full moon",
    "21:05. Down again, and too tired to talk.",
    [1500, 1000],
    ["#1b2547", "#111a33", "#080d1d"],
    '<ellipse cx="30" cy="22" rx="5" ry="7.5" fill="#f6f0dc"/>',
  ),
];

export default function PhotoGridLightbox() {
  return (
    <PhotoGrid
      photos={photos}
      label="One day on the ridge"
      caption="overlay"
      gap="md"
      rowHeight={{ base: 160, md: 240 }}
      lightbox={{ thumbnails: "below" }}
    />
  );
}
