"use client";

import { Button, PlayPauseIcon } from "glowyx-ui";
import { useState } from "react";

export default function PlayPauseIconStop() {
  const [running, setRunning] = useState(false);
  return (
    <Button variant="outline" onClick={() => setRunning(!running)}>
      <PlayPauseIcon to="stop" on={running} />
      {/* Both words lie in one cell, so the button is as wide as the longer one from the start. */}
      <span className="grid text-start *:col-start-1 *:row-start-1">
        <span className={running ? "invisible" : ""}>Run the tests</span>
        <span className={running ? "" : "invisible"}>Stop the tests</span>
      </span>
    </Button>
  );
}
