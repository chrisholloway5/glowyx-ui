import { Comment, CommentReplies, CommentThread } from "glowyx-ui";

export default function CommentMarginNote() {
  return (
    <div className="flex w-full max-w-2xl flex-col gap-6 sm:flex-row">
      <div className="flex-1 text-base/7">
        <p>
          The reading room opens at nine and closes{" "}
          <mark className="rounded-sm bg-primary/15 px-0.5 text-foreground">an hour before</mark>{" "}
          the library does. Bags stay in the lockers by the stairs.
        </p>
      </div>
      <CommentThread
        label="Notes on the opening hours"
        size="sm"
        surface="card"
        lines="none"
        className="sm:w-72"
      >
        <Comment
          author={{ name: "Ana Silva" }}
          time="2026-12-10T11:00:00Z"
          state="resolved"
          replies={
            <CommentReplies>
              <Comment author={{ name: "Ben Okoro" }} time="2026-12-10T11:20:00Z">
                Half an hour before, until March.
              </Comment>
            </CommentReplies>
          }
        >
          Is this right for the winter, too?
        </Comment>
      </CommentThread>
    </div>
  );
}
