import { ImageMagnifier } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type imageMagnifier from "../content/items/image-magnifier.ts";

const tiles = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><defs><pattern id="t" width="60" height="60" patternUnits="userSpaceOnUse"><path fill="#e8edfb" d="M0 0h60v60H0z"/><path fill="#4c5fb8" d="M30 4l26 26-26 26L4 30z"/><path fill="#f2b96d" d="M30 16l14 14-14 14-14-14z"/><circle cx="30" cy="30" r="5" fill="#1e2a63"/><path fill="none" stroke="#8b9be0" stroke-width="1.5" d="M0 0h60v60H0z"/></pattern></defs><path fill="url(#t)" d="M0 0h600v600H0z"/></svg>',
)}`;

export default function ImageMagnifierVariant({
  view,
  lensSize,
  state,
}: CombinationOf<typeof imageMagnifier>) {
  const isBeside = view === "beside";
  return (
    // With room for the panel at its end.
    <div className={isBeside ? "w-124 max-w-full" : "w-58 max-w-full"}>
      <ImageMagnifier
        view={view}
        lensSize={lensSize}
        defaultActive={state === "active"}
        disabled={state === "disabled"}
        src={tiles}
        alt="Blue and yellow tiles"
        width={232}
        height={232}
      />
    </div>
  );
}
