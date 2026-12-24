"use client";

import { ClickBurst, Toggle } from "glowyx-ui";
import { Heart } from "lucide-react";
import { useState } from "react";

export default function ClickBurstLike() {
  const [liked, setLiked] = useState(false);

  return (
    <ClickBurst enabled={!liked}>
      <Toggle variant="outline" aria-label="Like" pressed={liked} onPressedChange={setLiked}>
        <Heart aria-hidden="true" className={liked ? "fill-current" : undefined} />
      </Toggle>
    </ClickBurst>
  );
}
