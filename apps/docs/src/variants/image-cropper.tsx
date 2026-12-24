"use client";

import { ImageCropper, ImageCropperArea } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type imageCropper from "../content/items/image-cropper.ts";

const hills = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600"><path fill="#c7d2fe" d="M0 0h900v600H0z"/><circle cx="610" cy="190" r="70" fill="#fff3d6"/><path fill="#8b9be0" d="M0 420l220-190 200 170 170-120 310 200v120H0z"/><path fill="#4c5fb8" d="M0 500l300-90 270 80 330-110v220H0z"/></svg>',
)}`;
const sources = {
  default: hills,
  disabled: hills,
  loading: "",
  error: "data:image/png;base64,AAAA",
};

export default function ImageCropperVariant({
  mode,
  shape,
  grid,
  state,
}: CombinationOf<typeof imageCropper>) {
  const isRound = shape === "circle";
  return (
    <ImageCropper
      src={sources[state]}
      mode={mode}
      shape={shape}
      grid={grid}
      disabled={state === "disabled"}
      defaultRatio={mode === "frame" || isRound ? 1 : null}
      defaultCrop={{ x: 270, y: 60, width: 460, height: isRound ? 460 : 400 }}
      className="w-72 max-w-full"
    >
      <ImageCropperArea />
    </ImageCropper>
  );
}
