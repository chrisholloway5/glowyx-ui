import {
  Button,
  Comment,
  type CommentData,
  CommentForm,
  CommentReplies,
  CommentThread,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const time = "2024-03-05T09:30:00Z";
const deep: CommentData[] = [
  {
    ...{ id: 1, author: { name: "Ana Silva" }, time, body: "One" },
    replies: [
      {
        ...{ id: 2, author: { name: "Ben Okoro" }, time, body: "Two" },
        replies: [
          {
            ...{ id: 3, author: { name: "Mia Lund" }, time, body: "Three" },
            replies: [
              { id: 4, author: { name: "Li Wei" }, time, body: `https://${"harbour".repeat(20)}` },
            ],
          },
        ],
      },
    ],
  },
];

function Page() {
  const [comments, setComments] = useState<CommentData[]>([]);
  return (
    <>
      <div style={{ position: "sticky", top: 0, height: 60, background: "white", zIndex: 1 }}>
        <a href="#far">To the far one</a>
      </div>
      <CommentThread label="Deep" comments={deep} onReply={() => {}} />
      <CommentThread
        label="Sent"
        user={{ name: "Mia Lund" }}
        comments={[{ id: "a", author: { name: "Tomás Rey" }, time, body: "Hi", replies: comments }]}
        onReply={async (body) => {
          await new Promise((resolve) => setTimeout(resolve, 200));
          setComments((now) => [
            ...now,
            { id: `s${now.length}`, author: { name: "Mia Lund" }, time, body },
          ]);
        }}
      />
      <CommentThread
        label="Left out"
        comments={["a", "b"].map((id) => ({ id: `out-${id}`, author: { name: id }, body: id }))}
        renderComment={(comment, props) => comment.body === "b" && <Comment {...props} />}
      />
      <div data-testid="form" style={{ width: 240 }}>
        <CommentForm author={{ name: "Mia Lund" }} onSubmit={() => {}} maxLength={200} />
      </div>
      <div style={{ height: 1500 }} />
      <CommentThread label="Far">
        <Comment
          author={{ name: "Ana Silva" }}
          time={time}
          actions={<Button size="sm">Like</Button>}
          replies={
            <CommentReplies defaultOpen={false}>
              <Comment author={{ name: "Ben Okoro" }}>{"A long one.\n".repeat(20)}</Comment>
              <Comment author={{ name: "Li Wei" }} id="far">
                Found
              </Comment>
            </CommentReplies>
          }
        >
          Folded
        </Comment>
      </CommentThread>
      <div style={{ height: 1500 }} />
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
