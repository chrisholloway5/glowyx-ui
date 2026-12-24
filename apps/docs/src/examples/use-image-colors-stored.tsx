"use client";

import { type ImageColors, useImageColors } from "glowyx-ui";

// A drawing in the page's own code, so that nothing has to be loaded here. Yours is an address.
const harbour = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><path fill="#fbd3a8" d="M0 0h640v360H0z"/><circle cx="470" cy="150" r="34" fill="#fff6e0"/><path fill="#6b7a99" d="M0 190l120-60 100 40 130-80 160 100z"/><path fill="#23688a" d="M0 190h640v170H0z"/><path fill="#0e2a3d" d="M210 250h190l-35 46H244z"/><path fill="#fff" d="M300 80v156h-86z"/><path fill="#e4572e" d="M310 76v160h112z"/></svg>',
)}`;

/** What `imageColors` gave when the photo was uploaded, as it was stored beside its address. */
const stored: ImageColors = {
  main: "oklch(0.505 0.078 236.5)",
  colors: [
    { color: "oklch(0.505 0.078 236.5)", share: 0.467 },
    { color: "oklch(0.898 0.067 68.9)", share: 0.438 },
    { color: "oklch(0.631 0.168 36.4)", share: 0.039 },
    { color: "oklch(0.3 0.053 239.8)", share: 0.035 },
  ],
  style: {
    "--glowyx-image-color":
      "color-mix(in oklab, oklch(0.505 0.078 236.5), oklch(0.535 0.078 236.5) calc(var(--glow-dark, 0) * 100%))",
    "--glowyx-image-surface":
      "color-mix(in oklab, oklch(0.94 0.023 236.5), oklch(0.25 0.027 236.5) calc(var(--glow-dark, 0) * 100%))",
    "--glowyx-image-ink":
      "color-mix(in oklab, oklch(0.341 0.075 237.2), oklch(0.93 0.035 236.5) calc(var(--glow-dark, 0) * 100%))",
  },
};

export default function UseImageColorsStored() {
  const { colors, style } = useImageColors(harbour, { fallback: stored });

  return (
    <figure
      style={style}
      className="w-full max-w-sm overflow-hidden rounded-2xl bg-(--glowyx-image-surface) text-(--glowyx-image-ink)"
    >
      {/* biome-ignore lint/performance/noImgElement: a framework's image component works as well. */}
      <img
        src={harbour}
        alt="A sailing boat with a red foresail in the evening"
        className="aspect-video w-full object-cover"
      />
      <figcaption className="flex items-center justify-between gap-4 p-4">
        <span className="font-medium">Home before dark</span>
        <span aria-hidden="true" className="flex gap-1.5">
          {colors.map(({ color }) => (
            <span
              key={color}
              className="size-4 rounded-full border border-(--glowyx-image-ink)/30 forced-color-adjust-none"
              style={{ backgroundColor: color }}
            />
          ))}
        </span>
      </figcaption>
    </figure>
  );
}
