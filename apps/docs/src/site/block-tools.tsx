"use client";

import { cn } from "cn";
import { Button, useCopy } from "glowyx-ui";
import { Check, Copy, Pause, Play } from "lucide-react";
import { setMotionPaused, useMotionPaused } from "./motion";

const words = {
  idle: "Copy command",
  copying: "Copy command",
  copied: "Copied",
  failed: "Couldn't copy",
};

/** The command that brings what is shown into an app, for whoever has seen enough. */
export function CopyInstall({
  command,
  where = "Run it in the folder of your app.",
  section = "Installation",
}: {
  command: string;
  /** Said once it is copied. */
  where?: string;
  /** The section of the page that shows it too. */
  section?: string;
}) {
  const { copy, status } = useCopy();
  const Sign = status === "copied" ? Check : Copy;
  return (
    <>
      {/* The one thing with colour here beside the preview: what somebody came for. */}
      <Button
        size="sm"
        data-needs-script=""
        title={command}
        onClick={({ currentTarget }) => copy(command, { near: currentTarget })}
        className="min-w-36"
      >
        <Sign aria-hidden="true" />
        {words[status]}
      </Button>
      <span role="status" className="sr-only">
        {status === "copied" ? `Copied. ${where}` : ""}
        {status === "failed" ? `Couldn't copy. The command stands under ${section}.` : ""}
      </span>
    </>
  );
}

/** Stops what moves by itself, here and on the whole site. With less motion asked for nothing does. */
export function PauseMotion({ className }: { className?: string }) {
  const paused = useMotionPaused();
  const Sign = paused ? Play : Pause;
  return (
    <Button
      variant="outline"
      size="sm"
      data-needs-script=""
      onClick={() => setMotionPaused(!paused)}
      className={cn("motion-reduce:hidden", className)}
    >
      <Sign aria-hidden="true" />
      {paused ? "Play motion" : "Pause motion"}
    </Button>
  );
}
