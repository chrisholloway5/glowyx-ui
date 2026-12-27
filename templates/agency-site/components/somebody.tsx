import type { CSSProperties } from "react";
import { pictureOf } from "@/lib/pictures";

/** So many pixels of a picture of somebody cut out are a centimetre. */
export const PER_CM = 2.5;

export interface SomebodyProps {
  /** A picture of somebody without anything around them, in public/pictures/: "cut-orla.webp". */
  cut: string;
  /** Where they stand, in centimetres from the foot of the steps, against the way down. */
  at?: number;
  /** How high above the ground, in centimetres. */
  up?: number;
  /** They look the other way. */
  turned?: boolean;
  /** They stand beside the steps, where a narrow page has no room for them. */
  isBeside?: boolean;
}

/** One of the figures of card, as large as people are at a pixel to the centimetre. An ornament: nobody has to see it. */
export function Somebody({ cut, at = 0, up = 0, turned = false, isBeside = false }: SomebodyProps) {
  const { src, width, height } = pictureOf(cut);
  return (
    // biome-ignore lint/performance/noImgElement: a site of files has no server that makes others from it
    <img
      src={src}
      alt=""
      width={width}
      height={height}
      loading="lazy"
      decoding="async"
      className={isBeside ? "somebody somebody-beside" : "somebody"}
      style={
        {
          "--wide": width / PER_CM,
          "--at": at,
          "--up": up,
          "--turned": turned ? -1 : 1,
        } as CSSProperties
      }
    />
  );
}
