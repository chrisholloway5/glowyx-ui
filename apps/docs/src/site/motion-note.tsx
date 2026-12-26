"use client";

import { Button } from "glowyx-ui";
import { wear } from "./looks";
import { setMotionPaused } from "./motion";

/**
 * Above a stage: why it stands still, for whoever paused motion elsewhere on the site. It is in every
 * page's HTML and shown by the stylesheet, so nothing moves down when the script arrives.
 */
export function MotionNote({
  focusId,
}: {
  /** The button that gets the focus, since this line goes away: the stage's own Pause. */
  focusId: string;
}) {
  return (
    <div className="hidden flex-wrap items-center gap-3 text-sm motion-reduce:hidden! [html[data-motion]_&]:flex">
      <p>You paused motion on this site.</p>
      <Button
        {...wear("look-small")}
        onClick={() => {
          setMotionPaused(false);
          document.getElementById(focusId)?.focus();
        }}
      >
        Play motion
      </Button>
    </div>
  );
}
