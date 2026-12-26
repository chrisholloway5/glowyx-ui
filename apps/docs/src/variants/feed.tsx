import { Feed, FeedItem } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type feed from "../content/items/feed.ts";

const notes = ["Low water at six", "The key is under the pot", "Two seats left"];

export default function FeedVariant({ separation, columns, state }: CombinationOf<typeof feed>) {
  const items = state === "empty" || state === "loading" ? [] : notes;
  return (
    <Feed
      label={`Notes, ${separation}, ${columns}, ${state}`}
      items={items}
      getKey={(note) => note}
      separation={separation}
      columns={columns}
      loading={state === "loading"}
      newCount={state === "new" ? 4 : 0}
      onShowNew={() => {}}
      onLoadMore={state === "end" ? async () => {} : undefined}
      className={columns === 1 ? "w-72" : "w-176 max-w-full"}
    >
      {(note) => (
        <FeedItem aria-label={note} className="rounded-lg bg-muted p-4 text-sm">
          {note}
        </FeedItem>
      )}
    </Feed>
  );
}
