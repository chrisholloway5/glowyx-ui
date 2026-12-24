"use client";

import { MaskPainter } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type maskPainter from "../content/items/mask-painter.ts";

const picture = (shapes: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600">${shapes}</svg>`,
  )}`;
const hills = picture(
  '<path fill="#c7d2fe" d="M0 0h900v600H0z"/><circle cx="610" cy="190" r="70" fill="#fff3d6"/><path fill="#8b9be0" d="M0 420l220-190 200 170 170-120 310 200v120H0z"/><path fill="#4c5fb8" d="M0 500l300-90 270 80 330-110v220H0z"/>',
);
const sun = picture('<path d="M0 0h900v600H0z"/><circle cx="610" cy="190" r="110" fill="#fff"/>');

const sources = {
  empty: hills,
  painted: hills,
  disabled: hills,
  loading: "",
  error: "data:image/png;base64,AAAA",
};

export default function MaskPainterVariant({
  tool,
  size,
  state,
}: CombinationOf<typeof maskPainter>) {
  return (
    <MaskPainter
      src={sources[state]}
      alt={state === "painted" ? "Hills under a low sun, which is marked" : "Hills under a low sun"}
      mask={state === "painted" || state === "disabled" ? sun : undefined}
      defaultTool={tool}
      size={size}
      disabled={state === "disabled"}
      className="w-80 max-w-full"
    />
  );
}
