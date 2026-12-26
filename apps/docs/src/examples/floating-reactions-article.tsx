"use client";

import { FloatingReactions, type FloatingReactionsActions, LikeButton } from "glowyx-ui";
import { useRef } from "react";

export default function FloatingReactionsArticle() {
  const floating = useRef<FloatingReactionsActions>(null);
  const like = useRef<HTMLButtonElement>(null);

  return (
    <article className="relative flex w-full max-w-md flex-col items-start gap-3">
      <h3 className="font-semibold text-xl tracking-tight">The last ferry of the summer</h3>
      <p className="text-muted-foreground">
        It leaves at a quarter past nine, with eleven people on board and a dog that has made the
        crossing more often than any of them.
      </p>
      <LikeButton
        ref={like}
        showBurst={false}
        defaultCount={128}
        // A press that takes the like back lets nothing rise.
        onPressedChange={(pressed) => {
          if (pressed) floating.current?.send("❤️", { from: like.current });
        }}
      />
      <FloatingReactions actionsRef={floating} size="sm" announce={false} />
    </article>
  );
}
