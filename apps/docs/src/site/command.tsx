"use client";

import { cn } from "cn";
import { Button } from "glowyx-ui";
import { type ComponentPropsWithoutRef, Fragment, useEffect, useRef, useState } from "react";
import { useOpened } from "./tabs";

const messages = {
  idle: "",
  copied: "Copied",
  failed: "Couldn't copy. Select the command and copy it instead.",
};
const words = { idle: "Copy", copied: "Copied", failed: "Failed" };

/** Copies a command and says whether it worked, on the button and to a screen reader. */
export function CopyCommand({
  command,
  what,
  onCopy,
  className,
  ...props
}: {
  command: string;
  /** Names the button: "the npm command". */
  what: string;
  /** After each press, whether it worked or not. */
  onCopy?: () => void;
} & Omit<ComponentPropsWithoutRef<typeof Button>, "onCopy" | "onClick" | "children">) {
  const [status, setStatus] = useState<keyof typeof messages>("idle");
  const reset = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(reset.current), []);
  if (!useOpened()) return null;

  async function copy() {
    clearTimeout(reset.current);
    try {
      await navigator.clipboard.writeText(command);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
    onCopy?.();
    clearTimeout(reset.current);
    reset.current = setTimeout(() => setStatus("idle"), 2500);
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        data-needs-script=""
        aria-label={`${words[status]} ${what}`}
        {...props}
        onClick={copy}
        className={cn("w-20 shrink-0 px-0", className)}
      >
        {words[status]}
      </Button>
      <span role="status" className="sr-only">
        {messages[status]}
      </span>
    </>
  );
}

/** What to run, line by line, with a Copy button in words. */
export function Command({
  command,
  what,
  className,
}: {
  command: string;
  /** Names it: "the npm command". */
  what: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "code flex min-w-0 flex-wrap items-center justify-end gap-2 rounded-lg border border-border bg-muted p-1.5 ps-4",
        className,
      )}
    >
      {/* With large text the button goes under the command, which would be a few letters wide beside it.
          A long command wraps, so that nobody runs what they can't see. */}
      <code
        dir="ltr"
        className="min-w-0 flex-1 basis-40 whitespace-pre-wrap wrap-anywhere font-mono text-code leading-6 max-sm:leading-5"
      >
        {command.split("\n").map((line, i) => {
          const [program = "", ...rest] = line.split(" ");
          return (
            <Fragment key={line}>
              {i > 0 ? "\n" : null}
              {program}
              {rest.length > 0 ? <span className="s"> {rest.join(" ")}</span> : null}
            </Fragment>
          );
        })}
      </code>
      <CopyCommand command={command} what={what} />
    </div>
  );
}
