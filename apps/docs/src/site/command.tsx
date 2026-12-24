"use client";

import { cn } from "cn";
import { Button } from "glowyx-ui";
import { type ComponentPropsWithoutRef, useEffect, useRef, useState } from "react";
import { codeColorVars } from "./code-colors";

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

/** Whether what an element holds is wider than it. */
function useOverflow() {
  const ref = useRef<HTMLElement>(null);
  const [over, setOver] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setOver(element.scrollWidth > element.clientWidth));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, over] as const;
}

/** One line to run, with a Copy button in words. Several lines are a CodeBlock. */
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
  const [line, scrolls] = useOverflow();
  const [program = "", ...rest] = command.split(" ");
  return (
    <div
      style={codeColorVars}
      className={cn(
        "flex min-w-0 items-center gap-2 rounded-lg border border-border bg-(--shiki-background) p-1.5 ps-4",
        className,
      )}
    >
      {/* On a phone it wraps, so that nothing is hidden. Wider windows scroll it, and only a line that
          does so takes the focus. */}
      <code
        ref={line}
        dir="ltr"
        {...(scrolls && { tabIndex: 0, role: "group", "aria-label": what })}
        className="min-w-0 flex-1 rounded-sm font-mono text-code leading-8 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring max-sm:py-1 max-sm:leading-5 max-sm:wrap-anywhere sm:overflow-x-auto sm:whitespace-nowrap"
      >
        <span className="text-(--shiki-token-function)">{program}</span>
        {rest.length > 0 ? (
          <span className="text-(--shiki-token-string)"> {rest.join(" ")}</span>
        ) : null}
      </code>
      <CopyCommand command={command} what={what} />
    </div>
  );
}
