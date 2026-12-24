"use client";

import { useEffect, useRef } from "react";
import { type Art, cssColor, inside, type Look, svgCode } from "./art";

const frame = "relative aspect-square w-full overflow-hidden rounded-lg border border-border";
const caption = "pt-1.5 text-muted-foreground text-xs";

/** One line for every unit, in one path. */
const UNITS = Array.from({ length: 23 }, (_, at) => `M${at + 1} 0V24M0 ${at + 1}H24`).join("");

/** The drawing on the grid of 24 units and the shapes that all icons are drawn to. */
export function VectorView({ art, look }: { art: Art | undefined; look: Look }) {
  return (
    <figure>
      <div className={frame}>
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="absolute inset-0">
          <path
            d={UNITS}
            stroke="var(--border)"
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
          <g stroke="var(--muted-foreground)" strokeWidth={1} strokeDasharray="3 3" opacity={0.55}>
            <circle cx={12} cy={12} r={10.5} vectorEffect="non-scaling-stroke" />
            <rect x={3} y={3} width={18} height={18} rx={4.5} vectorEffect="non-scaling-stroke" />
          </g>
        </svg>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="absolute inset-0"
          style={{ color: cssColor(look.color) }}
          // biome-ignore lint/security/noDangerouslySetInnerHtml: paths of our own drawings
          dangerouslySetInnerHTML={{ __html: art ? inside(art) : "" }}
        />
      </div>
      <figcaption className={caption}>On its grid of 24 units</figcaption>
    </figure>
  );
}

const PIXELS = 16;

/** What a screen makes of it at 16 pixels, each one large enough to see. */
export function PixelView({ art, look }: { art: Art | undefined; look: Look }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { color, tone } = look;
  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!canvas.current || !context || !art) return;
    const painted = getComputedStyle(canvas.current).color;
    const image = new Image();
    image.onload = () => {
      context.clearRect(0, 0, PIXELS, PIXELS);
      context.drawImage(image, 0, 0, PIXELS, PIXELS);
    };
    const text = svgCode(art, { size: PIXELS, color, tone }, painted);
    image.src = `data:image/svg+xml,${encodeURIComponent(text)}`;
    return () => {
      image.onload = null;
    };
  }, [art, color, tone]);
  return (
    <figure>
      <div className={frame} aria-hidden="true">
        <canvas
          ref={canvas}
          width={PIXELS}
          height={PIXELS}
          className="absolute inset-0 size-full [image-rendering:pixelated]"
          style={{ color: cssColor(color) }}
        />
        <div
          className="absolute inset-0 opacity-60"
          style={{
            backgroundImage:
              "linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(var(--border) 1px, transparent 1px)",
            backgroundSize: `${100 / PIXELS}% ${100 / PIXELS}%`,
          }}
        />
      </div>
      <figcaption className={caption}>As 16 pixels, enlarged</figcaption>
    </figure>
  );
}
