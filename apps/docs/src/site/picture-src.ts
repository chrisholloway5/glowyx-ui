import { withBasePath } from "./base-path.ts";

/** The width of the window in which a template was shot. All other pieces have one picture. */
export type Width = 1280 | 768 | 360;

/** The size of each picture, in CSS pixels. */
export const pictureSizes = {
  piece: { width: 640, height: 400 },
  1280: { width: 640, height: 400 },
  768: { width: 320, height: 427 },
  360: { width: 180, height: 370 },
} as const;

/** The address of a picture, whether it is there or not: `Picture` knows which are. */
export const pictureSrc = (id: string, mode: "light" | "dark", width?: Width): string =>
  withBasePath(`/pictures/${id}${width ? `-${width}` : ""}-${mode}.webp`);
