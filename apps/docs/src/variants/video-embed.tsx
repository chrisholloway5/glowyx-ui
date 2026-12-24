import { VideoEmbed } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type videoEmbed from "../content/items/video-embed.ts";

const titles = { video: "Crossing the bay", map: "The bay", other: "Book a crossing" } as const;

const bay = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><path fill="#cfe0f7" d="M0 0h640v360H0z"/><circle cx="480" cy="90" r="34" fill="#fff4d6"/><path fill="#7f9fce" d="M0 230l130-90 120 70 140-110 250 130v130H0z"/><path fill="#3f5f94" d="M0 250h640v110H0z"/><path fill="#f8f5ee" d="M306 170c40 30 58 60 60 86h-60z"/></svg>',
)}`;

export default function VideoEmbedVariant({
  kind,
  poster,
  notice,
}: CombinationOf<typeof videoEmbed>) {
  return (
    <VideoEmbed
      src="https://example.com/embed/bay"
      title={titles[kind]}
      kind={kind}
      poster={poster === "image" ? bay : undefined}
      notice={notice === "hidden" ? false : undefined}
      className="w-72 max-w-full"
    />
  );
}
