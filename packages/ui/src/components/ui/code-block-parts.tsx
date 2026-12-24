"use client";

import { forwardRef, useRef } from "react";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { CodeFrame, type CodeFrameProps } from "./code-frame.js";
import { CopyButton, type CopyButtonProps } from "./copy-button.js";

export interface CodeBlockCopyOwnProps {
  /** The text that is copied, just as it is. */
  code: string;
  /** What a press does: the button's name and the words of its tooltip. Default `"Copy code"`. */
  label?: string | undefined;
}

export type CodeBlockCopyProps = CodeBlockCopyOwnProps &
  Omit<CopyButtonProps, "value" | keyof CodeBlockCopyOwnProps>;

/** Selects the lines a button belongs to, so that the reader can copy them with the keyboard. */
function selectLines(button: Element | null) {
  const around = button?.closest("[data-slot=code-frame], [data-slot=code-block]");
  const lines = [...(around?.querySelectorAll("[data-slot=code-block-lines]") ?? [])].find(
    (each) => !each.closest("[hidden]"),
  );
  if (lines) lines.ownerDocument.getSelection()?.selectAllChildren(lines);
}

/** Copies the code. If the browser refuses, it says so and selects the lines in place of that. */
export const CodeBlockCopy = forwardRef<HTMLElement, CodeBlockCopyProps>(function CodeBlockCopy(
  { code, label = "Copy code", size = "sm", onCopyError, ...props },
  ref,
) {
  const button = useRef<HTMLElement>(null);
  return (
    <CopyButton
      ref={useMergedRefs(button, ref)}
      value={code}
      label={label}
      size={size}
      onCopyError={(error) => {
        selectLines(button.current);
        onCopyError?.(error);
      }}
      {...props}
    />
  );
});

/** A Code Frame that takes the button's words as text, since a server can't pass a function on. */
export const CodeBlockFrame = forwardRef<
  HTMLDivElement,
  Omit<CodeFrameProps, "showLabel"> & { showAll: string }
>(function CodeBlockFrame({ showAll, ...props }, ref) {
  return <CodeFrame ref={ref} {...props} showLabel={() => showAll} />;
});
