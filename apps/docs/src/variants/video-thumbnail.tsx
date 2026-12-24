import { VideoThumbnail } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type videoThumbnail from "../content/items/video-thumbnail.ts";

const sea = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><path fill="#cfe0f7" d="M0 0h640v360H0z"/><circle cx="480" cy="90" r="34" fill="#fff4d6"/><path fill="#5f86bf" d="M0 220h640v140H0z"/><path fill="#f8f5ee" d="M330 70c70 50 86 96 90 140h-90z"/><path fill="#27375a" d="M230 226h210l-30 40H262z"/></svg>',
)}`;

const widths = { sm: "w-40", md: "w-56", lg: "w-80" } as const;

export default function VideoThumbnailVariant({
  playMark,
  size,
  state,
}: CombinationOf<typeof videoThumbnail>) {
  return (
    <VideoThumbnail
      src={sea}
      title="Crossing the bay"
      href="#film"
      duration={247}
      progress={state === "watched" ? 1 : undefined}
      status={state === "default" || state === "watched" ? "none" : state}
      playMark={playMark}
      size={size}
      className={`${widths[size]} max-w-full`}
    />
  );
}
