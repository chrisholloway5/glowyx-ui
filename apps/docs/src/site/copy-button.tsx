"use client";

import { Button } from "glowyx-ui";
import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { wear } from "./looks";
import { useOpened } from "./tab-opened";

const messages = {
  idle: "",
  copied: "Copied",
  failed: "Couldn't copy. Select the code and copy it instead.",
};

/**
 * Safari lets a page write only while a press is being handled, and waiting for a file would end that:
 * so it gets the promise itself.
 */
async function write(text: string | Promise<string>): Promise<void> {
  if (typeof text === "string" || typeof ClipboardItem === "undefined") {
    await navigator.clipboard.writeText(await text);
    return;
  }
  const blob = text.then((code) => new Blob([code], { type: "text/plain" }));
  await navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })]);
}

/** Copies code to the clipboard and says whether it worked, for screen readers too. */
export function CopyButton({
  code,
  label = "Copy",
  look = "look-copy",
}: {
  /** Without it, the code of the `code` box that the button stands in. */
  code?: string | (() => string | Promise<string>);
  /** Names the button where several stand in one list. */
  label?: string;
  look?: "look-copy" | "look-copy-file";
}) {
  const [status, setStatus] = useState<keyof typeof messages>("idle");
  const button = useRef<HTMLButtonElement>(null);
  const reset = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(reset.current), []);
  if (!useOpened()) return null;

  const shown = () => button.current?.closest(".code")?.querySelector("pre")?.textContent ?? "";

  async function copy() {
    clearTimeout(reset.current);
    try {
      await write(typeof code === "string" ? code : (code ?? shown)());
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
    clearTimeout(reset.current);
    reset.current = setTimeout(() => setStatus("idle"), 2500);
  }

  return (
    <>
      <Button ref={button} {...wear(look)} data-needs-script="" aria-label={label} onClick={copy}>
        {status === "copied" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      </Button>
      <span role="status" className="sr-only">
        {messages[status]}
      </span>
    </>
  );
}
