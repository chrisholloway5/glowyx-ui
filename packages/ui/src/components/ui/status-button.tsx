"use client";

import { cn } from "cn";
import { forwardRef, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useSteadyPending } from "../../hooks/use-steady-pending.js";
import { within } from "../../lib/effect-numbers.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { TaskStatusIcon } from "../icons/task-status-icon.js";
import { Button, type ButtonProps } from "./button.js";

export type StatusButtonStatus = "idle" | "pending" | "success" | "error";

export interface StatusButtonOwnProps {
  /**
   * What a press does. Return the promise of your request: until it settles another press does
   * nothing, and then the button shows by itself how it went.
   */
  action?: (() => unknown) | undefined;
  /** Where the work stands, when you keep it yourself, as for a form. Wins over what `action` says. */
  status?: StatusButtonStatus | undefined;
  /** Called with each new status: those of `action`, and `"idle"` when `resetAfter` is over. */
  onStatusChange?: ((status: StatusButtonStatus) => void) | undefined;
  /** Called with what `action` threw. Without it the error goes to the console. */
  onError?: ((error: unknown) => void) | undefined;
  /** What it says while it works. Default the children. */
  pendingLabel?: ReactNode | undefined;
  /** What it says when it is done. Default the children. */
  successLabel?: ReactNode | undefined;
  /** What it says when it has failed. Default the children. */
  errorLabel?: ReactNode | undefined;
  /** What a screen reader is told when it is done. Default the text of `successLabel`, else `"Done"`. */
  successMessage?: string | undefined;
  /** What a screen reader is told when it has failed. Default the text of `errorLabel`, else `"Failed"`. */
  errorMessage?: string | undefined;
  /** How long success shows, in milliseconds. `Infinity` keeps it until the next press. Default `2000`. */
  resetAfter?: number | undefined;
  /** How much of the work is done, from 0 to 1. While it is pending it fills the button. */
  progress?: number | undefined;
  /** What a screen reader reads for `progress` on the button. Default `"40%"`. */
  progressLabel?: ((percent: number) => string) | undefined;
  /** How long the work has to last before the spinner shows, in milliseconds. Default `200`. */
  delay?: number | undefined;
  /** How long the spinner then stays at least, in milliseconds. Default `400`. */
  minimum?: number | undefined;
  /** How much the button stands out. Default `"default"`. */
  variant?: "default" | "secondary" | "outline" | "ghost" | "destructive" | undefined;
  /** The height: 32, 40 or 44px, and more when the words need two lines. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
}

export type StatusButtonProps = StatusButtonOwnProps &
  Omit<ButtonProps, keyof StatusButtonOwnProps | "loading">;

const heights = {
  sm: "min-h-(--glowyx-status-button-height,--spacing(8)) py-1",
  md: "min-h-(--glowyx-status-button-height,--spacing(10)) py-1.5",
  lg: "min-h-(--glowyx-status-button-height,--spacing(11)) py-1.5",
};

/** The same modifier as Button's own, so that this fill takes the place of the one it has there. */
const filled = {
  success:
    "[--glowyx-status-button-fill:color-mix(in_oklab,--theme(--color-success)_calc(12%_+_8%_*_var(--glow-dark,0)),--theme(--color-background))]",
  error:
    "[--glowyx-status-button-fill:color-mix(in_oklab,--theme(--color-destructive)_calc(12%_+_8%_*_var(--glow-dark,0)),--theme(--color-background))]",
};
const fill =
  "bg-(--glowyx-status-button-fill) [:where(&:not(:disabled,[data-disabled]))]:hover:bg-(--glowyx-status-button-fill)";
const lines = {
  success: "border-success/50 [:where(&:not(:disabled,[data-disabled]))]:hover:border-success",
  error:
    "border-destructive/50 [:where(&:not(:disabled,[data-disabled]))]:hover:border-destructive",
};

/**
 * The part that is done moves away from the label's colour, so the words on it stay readable. In a
 * filled button that is towards the page's text colour, in both modes.
 */
const progressFills = {
  default: "bg-foreground/25",
  destructive: "bg-foreground/25",
  secondary: "bg-primary/20",
  outline: "bg-primary/20",
  ghost: "",
};

/** A timer that waits longer runs out at once. */
const LONGEST = 2 ** 31 - 1;

/**
 * A button that says in its own place that its work is running, done or has failed. It is as wide in
 * every status, keeps the focus, and a quick answer never flashes a spinner. The props and `ref` go to
 * the button.
 */
export const StatusButton = forwardRef<HTMLElement, StatusButtonProps>(function StatusButton(
  {
    action,
    status: givenStatus,
    onStatusChange,
    onError,
    pendingLabel,
    successLabel,
    errorLabel,
    successMessage,
    errorMessage,
    resetAfter = 2000,
    progress,
    progressLabel = (percent) => `${percent}%`,
    delay = 200,
    minimum = 400,
    variant = "default",
    size = "md",
    disabled,
    focusableWhenDisabled,
    className,
    onClick,
    children,
    "aria-describedby": describedBy,
    ...props
  },
  ref,
) {
  const id = useId();
  const polite = useAnnounce({ delay: 200 });
  const urgent = useAnnounce({ delay: 100, politeness: "assertive" });

  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const tell = (next: StatusButtonStatus) => {
    if (mounted.current) onStatusChange?.(next);
  };

  /** How the last run ended. One that is over at once is never drawn as pending, so they are counted. */
  const [ended, setEnded] = useState({ times: 0, status: "idle" as StatusButtonStatus });
  const end = (status: StatusButtonStatus) => {
    setEnded(({ times }) => ({ times: times + 1, status }));
    tell(status);
  };
  const { run, pending } = useAsyncAction(
    () => {
      tell("pending");
      return action?.();
    },
    {
      onSuccess: () => end("success"),
      onError(error) {
        end("error");
        if (onError) onError(error);
        else console.error(error);
      },
    },
  );

  const asked = givenStatus ?? (pending ? "pending" : ended.status);
  /** Two in a row can end alike, also with a status of the caller's: each counts and is said. */
  const [last, setLast] = useState({ asked, times: 0 });
  if (last.asked !== asked) {
    setLast({ asked, times: last.times + (last.asked === "pending" ? 1 : 0) });
  }
  const turn = `${ended.times} ${last.times}`;
  const result = `${asked} ${turn}`;
  /** The success that has been shown for long enough. */
  const [over, setOver] = useState<string | null>(null);
  if (over !== null && over !== result) setOver(null);
  const status = over === result ? "idle" : asked;

  // Until the spinner comes the button goes on saying what it said.
  const [settled, setSettled] = useState<StatusButtonStatus>(
    status === "pending" ? "idle" : status,
  );
  if (status !== "pending" && status !== settled) setSettled(status);
  const spins = useSteadyPending(status === "pending", {
    // After an error something has to change at once, or a press that fails again seems to do nothing.
    delay: settled === "error" ? 0 : delay,
    minimum,
  });
  const face = spins ? "pending" : status === "pending" ? settled : status;
  const busy = spins || status === "pending";

  /** What it said last leaves upwards. All else waits below, unseen. */
  const [seen, setSeen] = useState({ now: face, before: null as StatusButtonStatus | null });
  if (seen.now !== face) setSeen({ now: face, before: seen.now });

  // Counted from when it can be read, which is later than when the work was done.
  const goBack = useStableCallback(() => {
    setOver(result);
    tell("idle");
  });
  const shown = `${face} ${turn}`;
  // biome-ignore lint/correctness/useExhaustiveDependencies: a second success in a row counts anew.
  useEffect(() => {
    if (face !== "success" || !(resetAfter <= LONGEST)) return;
    const timer = setTimeout(goBack, Math.max(0, resetAfter));
    return () => clearTimeout(timer);
  }, [face, shown, resetAfter, goBack]);

  const words = useRef<HTMLSpanElement>(null);
  const say = useStableCallback(() => {
    const read = (label: ReactNode) => (label == null ? "" : words.current?.textContent?.trim());
    if (face === "success") polite.announce(successMessage ?? (read(successLabel) || "Done"));
    else if (face === "error") urgent.announce(errorMessage ?? (read(errorLabel) || "Failed"));
  });
  const said = useRef(shown);
  useEffect(() => {
    if (said.current === shown) return;
    said.current = shown;
    say();
  }, [shown, say]);

  const done =
    face === "pending" && progress !== undefined && Number.isFinite(progress)
      ? within(progress, 0, 1, 0)
      : undefined;
  const percent = done === undefined ? undefined : progressLabel(Math.floor(done * 100));

  const isFilled = variant !== "outline" && variant !== "ghost";
  const tone = face === "success" || face === "error" ? face : undefined;

  /**
   * All that the button can say, all of it in the page and in one place, so that its width stays.
   * `sign` names the icon where the words are the same as before and don't say how it went.
   */
  const faces = [
    { name: "idle", label: children, sign: undefined },
    { name: "pending", label: pendingLabel, sign: undefined },
    { name: "success", label: successLabel, sign: successMessage || "Done" },
    { name: "error", label: errorLabel, sign: errorMessage || "Failed" },
  ] as const;

  return (
    <>
      <Button
        ref={ref}
        variant={tone && isFilled ? "outline" : variant}
        size={size}
        disabled={disabled || busy}
        // Out of use, but not out of reach: the focus stays where it is.
        focusableWhenDisabled={busy || focusableWhenDisabled}
        aria-busy={busy || undefined}
        aria-describedby={cn(describedBy, percent !== undefined && `${id}-progress`) || undefined}
        {...props}
        data-slot="status-button"
        data-variant={variant}
        data-status={status}
        className={mergeClassName(
          [
            // A line in every status, since the one of the last two would make the button wider.
            "h-auto max-w-full whitespace-normal border border-transparent text-center hover:forced-colors:border-[Highlight] forced-colors:before:hidden",
            heights[size],
            // Only then, because it also draws the button over a sticky header.
            done === undefined ? "" : "relative",
            variant === "outline" ? "border-input" : "",
            tone && variant !== "ghost" ? lines[tone] : "",
            tone && isFilled ? cn(filled[tone], fill, "shadow-none") : "",
          ],
          className,
        )}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented || !action) return;
          event.preventDefault();
          void run();
        }}
      >
        {done !== undefined && variant !== "ghost" && (
          <span
            aria-hidden="true"
            data-slot="status-button-progress"
            className="pointer-events-none absolute -inset-px overflow-hidden rounded-[inherit]"
          >
            <span
              data-slot="status-button-progress-fill"
              className={cn(
                "absolute inset-0 origin-left transition-[scale] duration-200 ease-out motion-reduce:transition-none rtl:origin-right",
                // A line along the foot there, since the words have the button's own ground.
                "forced-colors:top-auto forced-colors:h-1 forced-colors:bg-[Highlight]",
                progressFills[variant],
              )}
              style={{ scale: `${done} 1` }}
            />
          </span>
        )}
        <span
          data-slot="status-button-labels"
          className={cn("inline-grid min-w-0", done !== undefined && "relative")}
        >
          {faces.map(({ name, label, sign }) => {
            const isShown = name === face;
            const isLast = name === seen.before;
            return (
              <span
                key={name}
                ref={isShown ? words : undefined}
                data-slot="status-button-label"
                data-status={name}
                aria-hidden={!isShown || undefined}
                className={cn(
                  "col-start-1 row-start-1 inline-flex min-w-0 items-center justify-center",
                  size === "sm" ? "gap-1.5" : "gap-2",
                  isShown || isLast
                    ? "transition-[opacity,translate,visibility] duration-200 ease-out motion-reduce:transition-none"
                    : "transition-none",
                  !isShown && "invisible opacity-0 motion-safe:translate-y-2",
                  !isShown && isLast && "motion-safe:-translate-y-2",
                )}
              >
                {name !== "idle" && (
                  <TaskStatusIcon
                    state={isShown ? name : "idle"}
                    idle="none"
                    value={name === "pending" ? done : undefined}
                    colored={name !== "pending"}
                    label={isShown && label == null ? sign : undefined}
                  />
                )}
                {/* For the button's name. Between two boxes in a row it isn't drawn. */}
                {name !== "idle" && " "}
                <span
                  data-slot="status-button-text"
                  className={cn(
                    "inline-flex min-w-0 items-center justify-center wrap-anywhere [gap:inherit]",
                    // The icon of the status takes the place of theirs.
                    name !== "idle" && label == null && "[&>svg]:hidden",
                  )}
                >
                  {label ?? children}
                </span>
              </span>
            );
          })}
        </span>
      </Button>
      {/* Beside the button, since nothing is announced inside one. Out of the flow, so that a row with a
          gap gets no more room, and fixed, so that it can't make a box scroll. */}
      <span data-slot="status-button-messages" style={{ position: "fixed", top: 0, left: 0 }}>
        {polite.region}
        {urgent.region}
        {percent !== undefined && (
          <span id={`${id}-progress`} hidden>
            {percent}
          </span>
        )}
      </span>
    </>
  );
});
