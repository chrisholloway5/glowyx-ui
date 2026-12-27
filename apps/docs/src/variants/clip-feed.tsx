import { Button, ClipFeed, ClipFeedActions, ClipFeedItem } from "glowyx-ui";
import { HeartIcon, ShareIcon } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/clip-feed.ts";

const poster = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1280" viewBox="0 0 360 640"><defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="#5d7396"/><stop offset="1" stop-color="#c9b8b4"/></linearGradient></defs><path fill="url(#a)" d="M0 0h360v640H0z"/><path fill="#3c4d6c" d="M0 440h360v200H0z"/><circle cx="211" cy="288" r="58" fill="#ffe6b0" opacity=".4"/><circle cx="211" cy="288" r="14" fill="#fff4d6"/><path fill="#22304a" d="M206 300h10v170h-10zM150 392h170v12H150z"/></svg>',
)}`;

/** No film, so that nothing has to be loaded for a look at it. */
export default function ClipFeedVariant({ actions, state }: CombinationOf<typeof entry>) {
  return (
    <ClipFeed
      label="Clips from the harbour"
      actions={actions}
      autoPlay={state !== "paused"}
      loading={state === "loading"}
      className="h-96 w-104 max-w-full"
    >
      {state !== "loading" && (
        <ClipFeedItem value="fog" label="Fog comes in over the pier" poster={poster}>
          <p>Fog comes in over the pier</p>
          <ClipFeedActions>
            <Button variant="ghost" size="icon" aria-label="Like">
              <HeartIcon />
            </Button>
            <Button variant="ghost" size="icon" aria-label="Share">
              <ShareIcon />
            </Button>
          </ClipFeedActions>
        </ClipFeedItem>
      )}
    </ClipFeed>
  );
}
