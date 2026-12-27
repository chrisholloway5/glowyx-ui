"use client";

import { LoaderCircleIcon, RotateCcwIcon, ThumbsDownIcon, ThumbsUpIcon, XIcon } from "lucide-react";
import { createContext, forwardRef, type ReactNode, useContext, useMemo, useState } from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useCopy } from "../../hooks/use-copy.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { CopyCheckIcon } from "../icons/copy-check-icon.js";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "./menu.js";
import {
  Toolbar,
  ToolbarButton,
  type ToolbarButtonProps,
  type ToolbarProps,
  ToolbarToggle,
  ToolbarToggleGroup,
  type ToolbarToggleGroupProps,
} from "./toolbar.js";

export interface MessageActionsOwnProps {
  /**
   * Its name for screen readers. With several answers on the page it can say whose they are. Default
   * `"Message actions"`.
   */
  label?: string | undefined;
  /** How high the buttons are: 28 or 32px. For a finger both are 36px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** `"outline"` draws a line around each button. Default `"ghost"`. */
  variant?: "ghost" | "outline" | undefined;
}

export type MessageActionsProps = MessageActionsOwnProps &
  Omit<ToolbarProps, keyof MessageActionsOwnProps | "orientation">;

interface Look {
  size: NonNullable<MessageActionsOwnProps["size"]>;
  variant: NonNullable<MessageActionsOwnProps["variant"]>;
  announce: (message: string) => void;
}

const LookContext = createContext<Look | null>(null);

function useLook(part: string): Look {
  const look = useContext(LookContext);
  if (!look) throw new Error(`Glowyx UI: ${part} must be used inside MessageActions.`);
  return look;
}

/**
 * The row of small buttons below an answer. It is one stop for the Tab key: the arrow keys move from
 * button to button, Home and End to the first and the last.
 */
export const MessageActions = forwardRef<HTMLDivElement, MessageActionsProps>(
  function MessageActions(
    { label = "Message actions", size = "md", variant = "ghost", className, ...props },
    ref,
  ) {
    const { announce, region } = useAnnounce({ delay: 100 });
    const look = useMemo(() => ({ size, variant, announce }), [size, variant, announce]);
    return (
      <LookContext.Provider value={look}>
        <Toolbar
          ref={ref}
          label={label}
          size={size}
          data-slot="message-actions"
          data-variant={variant}
          className={mergeClassName(
            [
              "gap-1 *:data-[slot=toolbar-row]:gap-1",
              // The button of the menu that holds what has no room.
              "[&_[data-slot=toolbar-more]]:text-muted-foreground pointer-coarse:[&_[data-slot=toolbar-more]]:h-9 pointer-coarse:[&_[data-slot=toolbar-more]]:min-w-9",
              size === "md"
                ? "[&_[data-slot=toolbar-more]]:h-8 [&_[data-slot=toolbar-more]]:min-w-8 [&_[data-slot=toolbar-more]]:px-2"
                : "",
            ],
            className,
          )}
          {...props}
        />
        {/* One for all, and beside the row: a button that has moved into the menu is hidden there. */}
        <span data-slot="message-actions-status" style={{ position: "fixed" }}>
          {region}
        </span>
      </LookContext.Provider>
    );
  },
);

export interface MessageActionOwnProps {
  /** What it does, in a word or two: its name, and the words of its tooltip. */
  label: string;
  /** Its icon. */
  icon?: ReactNode | undefined;
  /** Shows the label beside the icon, in place of a tooltip. Default `false`. */
  showLabel?: boolean | undefined;
  /** Makes it a button that stays pressed, such as Save. Use it with `onPressedChange`. */
  pressed?: boolean | undefined;
  /** The same without `onPressedChange`: whether it is pressed at first. */
  defaultPressed?: boolean | undefined;
  onPressedChange?: ((pressed: boolean) => void) | undefined;
  /**
   * Shows a spinner in the icon's place and takes no presses, while the focus and the name stay.
   * Default `false`.
   */
  loading?: boolean | undefined;
}

export type MessageActionProps = MessageActionOwnProps &
  Omit<
    ToolbarButtonProps,
    keyof MessageActionOwnProps | "tooltip" | "children" | "value" | "aria-label"
  >;

const actionClasses = [
  "text-muted-foreground [&_svg]:[stroke-width:1.75]",
  // No specificity of its own, as in the toolbar, so that the caller's hover: wins.
  "[:where(&:not([data-disabled]))]:hover:text-foreground data-popup-open:text-foreground",
  // More to hit, for a finger.
  "pointer-coarse:h-9 pointer-coarse:min-w-9",
  "aria-busy:data-disabled:cursor-progress aria-busy:data-disabled:opacity-100",
];
/** With a line around it there is less room inside, so that an icon stays in a square. */
const looks = {
  ghost: { sm: "", md: "h-8 min-w-8 px-2" },
  outline: {
    sm: "border border-border px-1.25",
    md: "h-8 min-w-8 border border-border px-1.75",
  },
};

/** What a tool of the toolbar gets to be one of these. */
function useAction(
  part: string,
  { icon, label, showLabel = false, loading = false, disabled, className, ...props }: ActionProps,
) {
  const { size, variant } = useLook(part);
  return {
    "data-slot": "message-action",
    ...props,
    tooltip: showLabel ? undefined : label,
    "aria-busy": loading || undefined,
    disabled: disabled || loading,
    className: mergeClassName([...actionClasses, looks[variant][size]], className),
    children: (
      <>
        {loading ? (
          <LoaderCircleIcon
            aria-hidden="true"
            data-slot="message-action-spinner"
            className="animate-spin motion-reduce:animate-none"
          />
        ) : (
          icon
        )}
        {showLabel && <span data-slot="message-action-label">{label}</span>}
      </>
    ),
  };
}
type ActionProps = Omit<
  MessageActionProps,
  "pressed" | "defaultPressed" | "onPressedChange" | "ref"
>;

/** One button of the row. With `render={<MenuTrigger />}` it opens a menu. */
export const MessageAction = forwardRef<HTMLButtonElement, MessageActionProps>(
  function MessageAction({ pressed, defaultPressed, onPressedChange, ...props }, ref) {
    const action = useAction("MessageAction", props);
    const isToggle = [pressed, defaultPressed, onPressedChange].some((each) => each !== undefined);
    return isToggle ? (
      <ToolbarToggle ref={ref} {...action} {...{ pressed, defaultPressed, onPressedChange }} />
    ) : (
      <ToolbarButton ref={ref} {...action} />
    );
  },
);

export interface MessageActionCopyOwnProps {
  /**
   * The text to copy, or a function that makes or fetches it when the button is pressed. While it
   * fetches, the button shows a spinner.
   */
  text: string | (() => string | Promise<string>);
  /**
   * The same with its formatting, as HTML, for a mail or a word processor. The text goes along for
   * every other place. It is left out when `text` is fetched.
   */
  html?: string | (() => string) | undefined;
  /** What a press does: its name, and the word of its tooltip. Default `"Copy"`. */
  label?: string | undefined;
  /** What it says once the text is on the clipboard. Default `"Copied"`. */
  copiedLabel?: string | undefined;
  /** What it says when the text could not be copied. Default `"Not copied"`. */
  errorLabel?: string | undefined;
  /** Called with the text once it is on the clipboard. */
  onCopied?: ((text: string) => void) | undefined;
  /** Called with what `text` threw, or with an error that says that the browser refused. */
  onCopyError?: ((error: unknown) => void) | undefined;
}

export type MessageActionCopyProps = MessageActionCopyOwnProps &
  Omit<
    MessageActionProps,
    | keyof MessageActionCopyOwnProps
    | "icon"
    | "showLabel"
    | "loading"
    | "pressed"
    | "defaultPressed"
    | "onPressedChange"
    | "render"
  >;

/**
 * Copies the answer. The tick shows for two seconds, and only if the text is on the clipboard. If the
 * browser refuses, there is a cross.
 */
export const MessageActionCopy = forwardRef<HTMLButtonElement, MessageActionCopyProps>(
  function MessageActionCopy(
    {
      text,
      html,
      label = "Copy",
      copiedLabel = "Copied",
      errorLabel = "Not copied",
      onCopied,
      onCopyError,
      onClick,
      onPointerDown,
      ...props
    },
    ref,
  ) {
    const { announce } = useLook("MessageActionCopy");
    const { copy, status } = useCopy();
    const copied = status === "copied";
    const failed = status === "failed";

    async function copyText(near: Element) {
      let found: string | Promise<string>;
      try {
        found = typeof text === "function" ? text() : text;
      } catch (error) {
        found = Promise.reject(error);
      }
      const given = found;
      const rich = typeof html === "function" ? html() : html;
      // Text that is there at once is handed over as it is, so that no spinner flashes up.
      const source = typeof given === "string" ? { text: given, html: rich } : () => given;
      const done = await copy(source, { near });
      announce(done ? copiedLabel : errorLabel);
      let copiedText: string;
      try {
        copiedText = await given;
      } catch (error) {
        onCopyError?.(error);
        return;
      }
      if (done) onCopied?.(copiedText);
      else onCopyError?.(new Error("Glowyx UI: the browser refused to copy the text."));
    }

    const action = useAction("MessageActionCopy", {
      ...props,
      label,
      loading: status === "copying",
      icon: failed ? (
        <XIcon
          aria-hidden="true"
          data-slot="message-action-icon"
          className="text-destructive forced-colors:text-inherit"
        />
      ) : (
        <CopyCheckIcon
          on={copied}
          className={copied ? "text-success forced-colors:text-inherit" : ""}
        />
      ),
    });
    return (
      <ToolbarButton
        ref={ref}
        {...action}
        // The name stays, and the tooltip says how it went.
        aria-label={label}
        tooltip={copied ? copiedLabel : failed ? errorLabel : label}
        data-copied={copied ? "" : undefined}
        data-failed={failed ? "" : undefined}
        onPointerDown={(event) => {
          onPointerDown?.(event);
          // The tooltip would close.
          event.preventBaseUIHandler();
        }}
        onClick={(event) => {
          onClick?.(event);
          event.preventBaseUIHandler();
          if (!event.defaultPrevented) void copyText(event.currentTarget);
        }}
      />
    );
  },
);

export interface MessageActionRetryOwnProps {
  /** Has the answer written anew. If it returns a promise, the button is busy until that settles. */
  onRetry?: (() => unknown) | undefined;
  /** What it does: its name, and the words of its tooltip. Default `"Try again"`. */
  label?: string | undefined;
  /**
   * Items of a menu for other ways to try again, such as with another model. A press then opens the
   * menu, which begins with the plain one if there is an `onRetry`.
   */
  children?: ReactNode | undefined;
}

export type MessageActionRetryProps = MessageActionRetryOwnProps &
  Omit<
    MessageActionProps,
    | keyof MessageActionRetryOwnProps
    | "pressed"
    | "defaultPressed"
    | "onPressedChange"
    | "render"
    | "onClick"
  >;

/** Asks for another answer, the same way or, from its menu, another. */
export const MessageActionRetry = forwardRef<HTMLButtonElement, MessageActionRetryProps>(
  function MessageActionRetry(
    {
      onRetry,
      label = "Try again",
      icon = <RotateCcwIcon aria-hidden="true" />,
      loading = false,
      children,
      ...props
    },
    ref,
  ) {
    const [isBusy, setBusy] = useState(false);
    const retry = () => {
      const answer = onRetry?.();
      if (typeof (answer as PromiseLike<unknown> | undefined)?.then !== "function") return;
      setBusy(true);
      // A rejection goes on to whoever watches for errors that nobody caught, as without us.
      void Promise.resolve(answer).finally(() => setBusy(false));
    };
    const action = { ref, label, icon, loading: loading || isBusy, ...props };
    if (!children) return <MessageAction {...action} onClick={retry} />;
    return (
      <Menu>
        <MessageAction {...action} render={<MenuTrigger />} />
        <MenuContent align="start">
          {onRetry && (
            <>
              <MenuItem onClick={retry}>
                {icon}
                {label}
              </MenuItem>
              <MenuSeparator />
            </>
          )}
          {children}
        </MenuContent>
      </Menu>
    );
  },
);

export interface MessageActionRatingOwnProps {
  /** Which thumb is pressed, `null` for none. Use it with `onValueChange`. */
  value?: "up" | "down" | null | undefined;
  /** The one that is pressed at first. Default `null`. */
  defaultValue?: "up" | "down" | null | undefined;
  /** Called with the thumb that was pressed, or with `null` when it was the pressed one. */
  onValueChange?: ((value: "up" | "down" | null) => void) | undefined;
  /** The name of the two for screen readers. Default `"Rate this answer"`. */
  label?: string | undefined;
  /** Default `"Good answer"`. */
  upLabel?: string | undefined;
  /** Default `"Bad answer"`. */
  downLabel?: string | undefined;
}

export type MessageActionRatingProps = MessageActionRatingOwnProps &
  Omit<ToolbarToggleGroupProps, keyof MessageActionRatingOwnProps | "multiple" | "children">;

const listOf = <T,>(value: T | null) => (value === null ? [] : [value]);

/** Two thumbs, one of them pressed or none. Pressing it again takes it back. */
export const MessageActionRating = forwardRef<HTMLDivElement, MessageActionRatingProps>(
  function MessageActionRating(
    {
      value,
      defaultValue = null,
      onValueChange,
      label = "Rate this answer",
      upLabel = "Good answer",
      downLabel = "Bad answer",
      className,
      ...props
    },
    ref,
  ) {
    const chosen = "data-pressed:[&_svg]:fill-current";
    const up = useAction("MessageActionRating", {
      label: upLabel,
      icon: <ThumbsUpIcon aria-hidden="true" />,
      className: chosen,
    });
    const down = useAction("MessageActionRating", {
      label: downLabel,
      icon: <ThumbsDownIcon aria-hidden="true" />,
      className: chosen,
    });
    return (
      <ToolbarToggleGroup<"up" | "down">
        ref={ref}
        data-slot="message-action-rating"
        label={label}
        value={value === undefined ? undefined : listOf(value)}
        defaultValue={listOf(defaultValue)}
        onValueChange={([next = null]) => onValueChange?.(next)}
        className={mergeClassName("gap-1", className)}
        {...props}
      >
        <ToolbarToggle {...up} value="up" />
        <ToolbarToggle {...down} value="down" />
      </ToolbarToggleGroup>
    );
  },
);
