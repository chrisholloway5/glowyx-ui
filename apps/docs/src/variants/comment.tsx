import { Comment, CommentReplies, CommentThread } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type comment from "../content/items/comment.ts";

export default function CommentVariant({
  surface,
  size,
  state,
  lines,
}: CombinationOf<typeof comment>) {
  return (
    <CommentThread label="Notes" {...{ surface, size, lines }} className="w-64 max-w-full">
      <Comment
        author={{ name: "Ana Silva" }}
        time="2024-03-05T09:30:00Z"
        state={state}
        onRetry={() => {}}
        onDelete={() => {}}
        replies={
          <CommentReplies>
            <Comment author={{ name: "Ben Okoro" }} time="2024-03-05T10:00:00Z">
              I oiled it.
            </Comment>
          </CommentReplies>
        }
      >
        The gate sticks again.
      </Comment>
    </CommentThread>
  );
}
