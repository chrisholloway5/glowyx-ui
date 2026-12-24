"use client";

import { Check, LoaderCircle, X } from "lucide-react";
import { forwardRef, type ReactNode } from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useCopy } from "../../hooks/use-copy.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { CopyCheckIcon, type CopyCheckIconOwnProps } from "../icons/copy-check-icon.js";
import { Button, type ButtonProps } from "./button.js";
import { IconButton, type IconButtonOwnProps } from "./icon-button.js";

export interface CopyButtonOwnProps {
  /**
   * The text to copy, or a function that makes or fetches it when the button is pressed. While it
   * fetches, the button shows a spinner and ignores presses.
   */
  value: string | (() => string | Promise<string>);
  /** What a press does: the button's name, and the word in its tooltip or on it. Default `"Copy"`. */
  label?: string | undefined;
  /** What it says once the text is on the clipboard. Default `"Copied"`. */
  copiedLabel?: string | undefined;
  /** What it says when the text could not be copied. Default `"Not copied"`. */
  errorLabel?: string | undefined;
  /** Shows the word beside the icon, in place of a tooltip. Default `false`. */
  showLabel?: boolean | undefined;
  /** How long the tick or the cross stays, in milliseconds. Default `2000`. */
  resetAfter?: number | undefined;
  /** What the icon shows: two sheets, a link or a clipboard. Default `"sheets"`. */
  shape?: CopyCheckIconOwnProps["shape"] | undefined;
  /** How much the button stands out. Default `"ghost"`. */
  variant?: "ghost" | "outline" | "secondary" | undefined;
  /** The height: `xs` 24px, `sm` 32px, `md` 40px, `lg` 44px. Default `"md"`. */
  size?: "xs" | "sm" | "md" | "lg" | undefined;
  /** The side the tooltip shows on. Default `"top"`. */
  tooltipSide?: IconButtonOwnProps["tooltipSide"] | undefined;
  /** Called with the text once it is on the clipboard. */
  onCopied?: ((text: string) => void) | undefined;
  /** Called with what `value` threw, or with an error that says that the browser refused. */
  onCopyError?: ((error: unknown) => void) | undefined;
  /** An icon in place of the copy symbol. It gives way to the tick and the cross. */
  children?: ReactNode | undefined;
}

export type CopyButtonProps = Omit<
  ButtonProps,
  keyof CopyButtonOwnProps | "loading" | "aria-label"
> &
  CopyButtonOwnProps;

/** Button has no such size for a word. */
const smallest = "h-6 gap-1 px-2.5 text-xs [&_svg:not([class*='size-'])]:size-3.5";

/** An icon and a word, all of them in one place. */
const cell = "col-start-1 row-start-1 flex items-center justify-center [gap:inherit]";

/** Forced colours leave a colour that is set on an svg as it is, on a page of any other colour. */
const colors = {
  copied: "text-success forced-colors:text-inherit",
  failed: "text-destructive forced-colors:text-inherit",
};

/**
 * Copies text and says whether it worked, with a tick or a cross, in words and to screen readers. The
 * tick comes only once the text is on the clipboard.
 */
export const CopyButton = forwardRef<HTMLElement, CopyButtonProps>(function CopyButton(
  {
    value,
    label = "Copy",
    copiedLabel = "Copied",
    errorLabel = "Not copied",
    showLabel = false,
    resetAfter,
    shape,
    variant = "ghost",
    size = "md",
    tooltipSide,
    onCopied,
    onCopyError,
    onClick,
    disabled,
    focusableWhenDisabled,
    className,
    children,
    ...props
  },
  ref,
) {
  const { copy, status } = useCopy({ resetAfter });
  const { announce, region } = useAnnounce({ delay: 100 });
  const busy = status === "copying";
  const copied = status === "copied";
  const failed = status === "failed";

  async function copyValue(near: Element) {
    let found: string | Promise<string>;
    try {
      found = typeof value === "function" ? value() : value;
    } catch (error) {
      found = Promise.reject(error);
    }
    // Text that is there at once is handed over as it is, so that no spinner flashes up.
    const text = found;
    const done = await copy(typeof text === "string" ? text : () => text, { near });
    announce(done ? copiedLabel : errorLabel);
    let copiedText: string;
    try {
      copiedText = await text;
    } catch (error) {
      onCopyError?.(error);
      return;
    }
    if (done) onCopied?.(copiedText);
    else onCopyError?.(new Error("Glowyx UI: the browser refused to copy the text."));
  }

  const handleClick: ButtonProps["onClick"] = (event) => {
    onClick?.(event);
    if (!event.defaultPrevented) void copyValue(event.currentTarget);
  };

  let icon = children;
  if (failed)
    icon = <X aria-hidden="true" data-slot="copy-button-icon" className={colors.failed} />;
  else if (children === undefined) {
    icon = <CopyCheckIcon on={copied} shape={shape} className={copied ? colors.copied : ""} />;
  } else if (copied)
    icon = <Check aria-hidden="true" data-slot="copy-button-icon" className={colors.copied} />;

  const shared = {
    ...props,
    ref,
    disabled,
    focusableWhenDisabled,
    onClick: handleClick,
    "data-slot": "copy-button",
    "data-copied": copied ? "" : undefined,
    "data-failed": failed ? "" : undefined,
  };
  const word = copied ? copiedLabel : failed ? errorLabel : label;

  return (
    <>
      {showLabel ? (
        <Button
          {...shared}
          variant={variant}
          size={size === "xs" ? "sm" : size}
          data-size={size}
          className={mergeClassName(size === "xs" ? smallest : "", className)}
          // Button's own `loading` puts its spinner beside the words that hold the width.
          aria-busy={busy || undefined}
          disabled={disabled || busy}
          focusableWhenDisabled={busy || focusableWhenDisabled}
        >
          {/* The words that don't show lie under the one that does, unseen: so the button is as wide
              as the longest from the start, and the row it stands in never moves. */}
          <span data-slot="copy-button-content" className="grid [gap:inherit]">
            <span data-slot="copy-button-label" className={cell}>
              {busy ? (
                <LoaderCircle
                  aria-hidden="true"
                  data-slot="copy-button-spinner"
                  className="animate-spin motion-reduce:animate-none"
                />
              ) : (
                icon
              )}
              <span>{word}</span>
            </span>
            {[...new Set([label, copiedLabel, errorLabel])].map(
              (text) =>
                text !== word && (
                  <span
                    key={text}
                    data-slot="copy-button-width"
                    aria-hidden="true"
                    className={`${cell} invisible`}
                  >
                    <span
                      data-slot="copy-button-icon"
                      className={size === "xs" ? "w-3.5" : "w-4"}
                    />
                    <span>{text}</span>
                  </span>
                ),
            )}
          </span>
        </Button>
      ) : (
        <IconButton
          {...shared}
          label={label}
          variant={variant}
          size={size}
          tooltip={copied || failed ? word : true}
          tooltipSide={tooltipSide}
          tooltipCloseOnPress={false}
          loading={busy}
          className={className}
        >
          {icon}
        </IconButton>
      )}
      {/* Outside the button, whose content no screen reader listens to. It takes no part in the row
          the button stands in, and can't make a box around it scroll. A ButtonGroup knows by the
          style attribute that it is no part of the group. */}
      <span data-slot="copy-button-status" style={{ position: "fixed" }}>
        {region}
      </span>
    </>
  );
});
