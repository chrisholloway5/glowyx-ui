"use client";

import { type CommentData, CommentThread } from "glowyx-ui";
import { useState } from "react";

const you = { name: "Mia Lund" };

const first: CommentData[] = [
  {
    id: 1,
    author: { name: "Ana Silva" },
    time: "2026-12-18T09:30:00Z",
    body: "Which day suits you for planting the hedge? The plants come on Thursday.",
    replies: [
      {
        id: 2,
        author: { name: "Ben Okoro" },
        time: "2026-12-18T10:05:00Z",
        body: "Saturday. I can bring two spades and a barrow.",
        replies: [
          {
            id: 3,
            author: { name: "Ana Silva" },
            time: "2026-12-18T10:20:00Z",
            body: "Then Saturday at ten.",
            replies: [
              {
                id: 4,
                author: { name: "Li Wei" },
                time: "2026-12-18T12:41:00Z",
                body: "I'll be there from eleven, with soup.",
              },
            ],
          },
        ],
      },
      {
        id: 5,
        author: { name: "Tomás Rey" },
        time: "2026-12-18T18:00:00Z",
        body: "Away this week, sorry.",
      },
    ],
  },
  {
    id: 6,
    author: { name: "Li Wei" },
    time: "2026-12-19T08:15:00Z",
    body: "Do we still need stakes?",
  },
];

/** The comments with an answer added to one of them. */
function answer(comments: readonly CommentData[], to: CommentData["id"], reply: CommentData) {
  return comments.map((comment): CommentData => {
    const replies = answer(comment.replies ?? [], to, reply);
    return { ...comment, replies: comment.id === to ? [...replies, reply] : replies };
  });
}

export default function CommentThreadExample() {
  const [comments, setComments] = useState(first);

  async function send(body: string, to: CommentData) {
    // Your server saves it and answers with the new comment.
    await new Promise((resolve) => setTimeout(resolve, 900));
    const time = new Date().toISOString();
    setComments((now) => answer(now, to.id, { id: time, author: you, time, body }));
  }

  return (
    <CommentThread
      label="Planting day"
      comments={comments}
      user={you}
      onReply={send}
      className="w-full max-w-lg"
    />
  );
}
