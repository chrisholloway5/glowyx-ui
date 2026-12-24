"use client";

import { Button, SendStopIcon } from "glowyx-ui";
import { useState } from "react";

export default function SendStopIconWithAWord() {
  const [writing, setWriting] = useState(false);

  return (
    <Button onClick={() => setWriting(!writing)}>
      {/* Both words lie in one cell, so the button keeps its width. */}
      <span className="grid *:col-start-1 *:row-start-1">
        <span className={writing ? "invisible" : ""}>Send</span>
        <span className={writing ? "" : "invisible"}>Stop</span>
      </span>
      <SendStopIcon arrow="forward" showRing={false} state={writing ? "stop" : "send"} />
    </Button>
  );
}
