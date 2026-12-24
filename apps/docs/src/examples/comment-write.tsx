"use client";

import { type CommentData, CommentForm, CommentThread, Switch } from "glowyx-ui";
import { useRef, useState } from "react";

const you = { name: "Mia Lund" };

export default function CommentWrite() {
  const [comments, setComments] = useState<CommentData[]>([
    {
      id: 1,
      author: { name: "Ben Okoro" },
      time: "2026-12-21T16:00:00Z",
      body: "The projector is booked. Who brings the film?",
    },
  ]);
  const offline = useRef(false);

  async function send(body: string) {
    // A pretend server. With the switch on, it can't be reached.
    await new Promise((resolve) => setTimeout(resolve, 900));
    if (offline.current) throw new Error("No connection");
    const time = new Date().toISOString();
    setComments((now) => [...now, { id: time, author: you, time, body }]);
  }

  return (
    <div className="flex w-full max-w-lg flex-col gap-6">
      <CommentThread label="Film night" comments={comments} />
      <CommentForm author={you} onSubmit={send} maxLength={200} />
      <label className="flex items-center gap-2 self-start text-muted-foreground text-sm">
        <Switch
          onCheckedChange={(checked) => {
            offline.current = checked;
          }}
        />
        Pretend to be offline
      </label>
    </div>
  );
}
