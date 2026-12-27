"use client";

import { Popover as BasePopover } from "@base-ui/react/popover";
import { cn } from "cn";
import { CircleHelpIcon, TriangleAlertIcon } from "lucide-react";
import {
  createContext,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  type MutableRefObject,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { isFocusable, tabbableIn } from "../../lib/tabbable.js";
import { Button } from "./button.js";
import {
  Popover,
  PopoverClose,
  PopoverContent,
  type PopoverContentProps,
  PopoverDescription,
  type PopoverProps,
  PopoverTitle,
  PopoverTrigger,
  type PopoverTriggerProps,
} from "./popover.js";
import { PopoverArrow, PopoverFooter } from "./popover-layout.js";

export interface ConfirmPopoverOwnProps {
  /**
   * Does it. With a promise the popover stays and its button loads until that settles. If it rejects,
   * the popover says the error's message, and people can try again.
   */
  onConfirm: () => unknown;
  /**
   * Whether to do it at once, without a question, as when there is nothing to lose. A function is asked
   * at each press. Default `false`.
   */
  skip?: boolean | (() => boolean) | undefined;
  /** Whether the trigger is out of use. Default `false`. */
  disabled?: boolean | undefined;
  /**
   * What gets the focus when the trigger has gone with its row. Default: the same control in the next
   * row, or in the one before, or else what is nearest.
   */
  returnFocus?: (() => HTMLElement | null | undefined) | undefined;
}

export type ConfirmPopoverProps = ConfirmPopoverOwnProps &
  Pick<PopoverProps, "open" | "defaultOpen" | "onOpenChange" | "onOpenChangeComplete" | "children">;

/** What went wrong. The number tells the same message from an earlier one, so that it is read again. */
interface Failure {
  error: unknown;
  count: number;
}

interface Confirming {
  disabled: boolean;
  pending: boolean;
  failure: Failure | null;
  answer: () => void;
  trigger: MutableRefObject<HTMLElement | null>;
  giveFocus: () => HTMLElement | boolean;
}

const ConfirmContext = createContext<Confirming | null>(null);

function useConfirming(part: string): Confirming {
  const confirming = useContext(ConfirmContext);
  if (!confirming) throw new Error(`Glowyx UI: ${part} must be inside a ConfirmPopover.`);
  return confirming;
}

const LISTS =
  "table,ul,ol,[role=list],[role=table],[role=grid],[role=treegrid],[role=listbox],[role=tree]";
const ROWS = "tr,li,[role=row],[role=listitem],[role=option],[role=treeitem]";
const CONTROLS = "a[href],button,input,select,textarea";

/** Where the trigger stood, for the time when it is gone. */
interface Place {
  /** The rows after its own, then those before it, each time the nearest first. */
  rows: Element[];
  /** Which of its row's controls it was. */
  at: number;
  /** What was around it, from the list outwards. */
  around: HTMLElement[];
}

function placeOf(trigger: Element): Place {
  const row = trigger.closest(ROWS);
  const rows: Element[] = [];
  for (let next = row?.nextElementSibling; next; next = next.nextElementSibling) rows.push(next);
  for (let last = row?.previousElementSibling; last; last = last.previousElementSibling) {
    rows.push(last);
  }
  const around: HTMLElement[] = [];
  const list = trigger.closest<HTMLElement>(LISTS) ?? trigger.parentElement;
  for (let box = list; box && box !== box.ownerDocument.body; box = box.parentElement) {
    around.push(box);
  }
  return { rows, at: row ? [...row.querySelectorAll(CONTROLS)].indexOf(trigger) : -1, around };
}

/** The same control in the nearest row that is still there, else something else beside it. */
function nearest({ rows, at, around }: Place): HTMLElement | undefined {
  for (const row of rows) {
    if (!row.isConnected) continue;
    const same = row.querySelectorAll<HTMLElement>(CONTROLS)[at];
    const found = same && isFocusable(same) ? same : tabbableIn(row)[0];
    if (found) return found;
  }
  const box = around.find((element) => element.isConnected);
  if (!box) return undefined;
  const [list] = around;
  const first = box === list ? tabbableIn(box)[0] : undefined;
  if (first) return first;
  if (!box.hasAttribute("tabindex")) {
    // Only for now, or a press on any text in it would focus all of it.
    box.tabIndex = -1;
    box.addEventListener("blur", () => box.removeAttribute("tabindex"), { once: true });
  }
  return box;
}

const isPromise = (value: unknown): value is PromiseLike<unknown> =>
  typeof (value as PromiseLike<unknown> | null | undefined)?.then === "function";

const activeBeside = (element: Element) => {
  const root = element.isConnected ? element.getRootNode() : element.ownerDocument;
  return (root as Document | ShadowRoot).activeElement ?? null;
};

/**
 * Holds a small question that opens beside the button that was pressed, for frequent steps such as
 * removing one row. For what can't be undone, or touches more than one thing, use ConfirmDialog.
 */
export function ConfirmPopover({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  onOpenChangeComplete,
  onConfirm,
  skip = false,
  disabled = false,
  returnFocus,
  children,
  ...props
}: ConfirmPopoverProps) {
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = openProp ?? ownOpen;
  const [handle] = useState(() => BasePopover.createHandle<unknown>());
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const trigger = useRef<HTMLElement | null>(null);
  /** Known at once, and not after a render: two presses can come before that. */
  const isWorking = useRef(false);
  /** Set by the first run. Whatever happens to the trigger before that isn't our doing. */
  const place = useRef<Place | null>(null);
  const isLeaving = useRef(false);
  const latest = useRef({ returnFocus });
  useIsomorphicLayoutEffect(() => {
    latest.current = { returnFocus };
  });

  const findNext = useCallback(
    () => latest.current.returnFocus?.() ?? (place.current ? nearest(place.current) : undefined),
    [],
  );

  /** For Base UI, as the popover goes: `true` is the trigger, `false` leaves the focus where it is. */
  const giveFocus = useCallback(() => {
    const element = trigger.current;
    if (!element) return true;
    if (place.current && (isLeaving.current || !element.isConnected)) return findNext() ?? false;
    const active = activeBeside(element);
    return (
      !active ||
      active === element.ownerDocument.body ||
      active.closest("[data-slot=confirm-popover-content]") !== null
    );
  }, [findNext]);

  // The row may also go later, when its popover has long been closed and the trigger has the focus.
  useIsomorphicLayoutEffect(() => {
    isLeaving.current = false;
    return () => {
      isLeaving.current = true;
      const element = trigger.current;
      if (!element || !place.current) return;
      // The page is still whole here: the rows round it are those of now.
      if (element.isConnected) place.current = placeOf(element);
      setTimeout(() => {
        const page = element.ownerDocument;
        if (element.isConnected || (page.activeElement && page.activeElement !== page.body)) return;
        findNext()?.focus({ preventScroll: true });
      }, 0);
    };
  }, [findNext]);

  async function run() {
    if (isWorking.current) return;
    isWorking.current = true;
    if (trigger.current) place.current = placeOf(trigger.current);
    try {
      const result = onConfirm();
      if (isPromise(result)) {
        setPending(true);
        await result;
      }
      isWorking.current = false;
      handle.close();
    } catch (error) {
      isWorking.current = false;
      setFailure((last) => ({ error, count: (last?.count ?? 0) + 1 }));
      // It was done without a question, and now there is something to say.
      if (!isLeaving.current && trigger.current?.isConnected) handle.open(trigger.current.id);
    } finally {
      isWorking.current = false;
      setPending(false);
    }
  }

  /** While it fades out its button is still there: the second press of a double click ends up on it. */
  const answer = () => {
    if (open) void run();
  };

  return (
    <ConfirmContext.Provider value={{ disabled, pending, failure, answer, trigger, giveFocus }}>
      <Popover
        handle={handle}
        open={open}
        // Tab stays inside until there is an answer, and the page can still be scrolled and pressed.
        modal="trap-focus"
        onOpenChange={(next, details) => {
          // Closing it now would look as if that had been stopped.
          if (isWorking.current) {
            details.cancel();
            return;
          }
          if (next && details.reason === "trigger-press") {
            setFailure(null);
            if (typeof skip === "function" ? skip() : skip) {
              details.cancel();
              void run();
              return;
            }
          }
          onOpenChange?.(next, details);
          if (!details.isCanceled) setOwnOpen(next);
        }}
        onOpenChangeComplete={(next) => {
          // Opened from outside, the next question doesn't begin with this answer either.
          if (!next) setFailure(null);
          onOpenChangeComplete?.(next);
        }}
        {...props}
      >
        {children}
      </Popover>
    </ConfirmContext.Provider>
  );
}

export type ConfirmPopoverTriggerProps = PopoverTriggerProps;

/** The button that asks. It has no classes of its own: render a Button through `render`. */
export const ConfirmPopoverTrigger = forwardRef<HTMLButtonElement, ConfirmPopoverTriggerProps>(
  function ConfirmPopoverTrigger({ disabled, ...props }, ref) {
    const { disabled: allDisabled, pending, trigger } = useConfirming("ConfirmPopoverTrigger");
    const setTrigger = useMergedRefs<HTMLButtonElement>(
      ref,
      trigger as RefObject<HTMLButtonElement>,
    );
    return (
      <PopoverTrigger
        ref={setTrigger}
        data-slot="confirm-popover-trigger"
        disabled={disabled ?? allDisabled}
        aria-busy={pending || undefined}
        {...props}
      />
    );
  },
);

/** What the popover says by itself. */
export interface ConfirmPopoverLabels {
  /** Said when `onConfirm` fails without a message. Default `"Something went wrong."`. */
  failed: string;
  /** The text of the action button after that. Default `"Try again"`. */
  retry: string;
}

const words: ConfirmPopoverLabels = { failed: "Something went wrong.", retry: "Try again" };

export interface ConfirmPopoverContentOwnProps {
  /** The question, which names the popover. */
  title: ReactNode;
  /** What will happen. Read out after the title. */
  description?: ReactNode | undefined;
  /** The text of the button that goes ahead: a verb, such as "Remove". Default `"Confirm"`. */
  action?: ReactNode | undefined;
  /** The text of the button that doesn't. Default `"Cancel"`. */
  cancel?: ReactNode | undefined;
  /** `"destructive"` for what takes something away: a red button, and the focus starts on Cancel. Default `"default"`. */
  variant?: "default" | "destructive" | undefined;
  /** Stands before the title. Default a question mark, or a warning sign if it is destructive. `null` for none. */
  icon?: ReactNode | undefined;
  /** The popover's own words, for another language. */
  labels?: Partial<ConfirmPopoverLabels> | undefined;
}

export type ConfirmPopoverContentProps = ConfirmPopoverContentOwnProps &
  Omit<PopoverContentProps, "title" | "children" | "initialFocus" | "finalFocus" | "padding">;

const icons = {
  default: <CircleHelpIcon />,
  destructive: <TriangleAlertIcon />,
};

/** `false` and an empty text come from a condition. */
const isShown = (node: ReactNode) => node != null && node !== false && node !== "";

/** On a phone a finger needs more than the 32px that suit a mouse. */
const buttonSize = "pointer-coarse:h-11 pointer-coarse:px-5";

/** The question with its two buttons. */
export const ConfirmPopoverContent = forwardRef<HTMLDivElement, ConfirmPopoverContentProps>(
  function ConfirmPopoverContent(
    {
      title,
      description,
      action = "Confirm",
      cancel = "Cancel",
      variant = "default",
      icon = icons[variant],
      labels,
      side = "top",
      className,
      onClick,
      onKeyDown,
      ...props
    },
    ref,
  ) {
    const { pending, failure, answer, giveFocus } = useConfirming("ConfirmPopoverContent");
    const say = { ...words, ...labels };
    const cancelButton = useRef<HTMLButtonElement>(null);
    const actionButton = useRef<HTMLElement>(null);
    const message = failure?.error instanceof Error ? failure.error.message : failure?.error;

    return (
      <PopoverContent
        ref={ref}
        data-slot="confirm-popover-content"
        data-variant={variant}
        side={side}
        initialFocus={variant === "destructive" ? cancelButton : actionButton}
        finalFocus={giveFocus}
        className={mergeClassName(
          // It goes out of sight with its trigger, or it would float over a table's head.
          "gap-3 p-(--glowyx-confirm-popover-pad,--spacing(3)) in-data-anchor-hidden:pointer-events-none in-data-anchor-hidden:opacity-0",
          className,
        )}
        onClick={(event: MouseEvent<HTMLDivElement>) => {
          onClick?.(event as Parameters<NonNullable<typeof onClick>>[0]);
          // React hands it on to the row around the trigger, which may open something on a click.
          event.stopPropagation();
        }}
        onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
          onKeyDown?.(event as Parameters<NonNullable<typeof onKeyDown>>[0]);
          // The Enter that opened it, still held down, must not answer as well.
          if (event.repeat && event.key === "Enter") event.preventDefault();
        }}
        {...props}
      >
        <PopoverArrow />
        <div data-slot="confirm-popover-question" className="flex min-w-0 gap-2">
          {isShown(icon) && (
            <span
              aria-hidden="true"
              data-slot="confirm-popover-icon"
              // As high as the title's first line.
              className={cn(
                "flex h-[1.375em] shrink-0 items-center text-sm [&>svg]:size-4",
                variant === "destructive" ? "text-destructive" : "text-primary",
              )}
            >
              {icon}
            </span>
          )}
          <div data-slot="confirm-popover-text" className="flex min-w-0 flex-1 flex-col gap-1">
            <PopoverTitle>{title}</PopoverTitle>
            {failure ? (
              <PopoverDescription
                key={failure.count}
                render={<div role="alert" />}
                className="wrap-anywhere text-destructive"
              >
                {typeof message === "string" && message ? message : say.failed}
              </PopoverDescription>
            ) : (
              isShown(description) && (
                // Not a paragraph, so that a list can stand in it.
                <PopoverDescription render={<div />}>{description}</PopoverDescription>
              )
            )}
          </div>
        </div>
        <PopoverFooter>
          <PopoverClose
            ref={cancelButton as RefObject<HTMLButtonElement>}
            render={
              <Button
                size="sm"
                variant="outline"
                disabled={pending}
                focusableWhenDisabled
                className={buttonSize}
              />
            }
          >
            {cancel}
          </PopoverClose>
          <Button
            ref={actionButton as RefObject<HTMLElement>}
            size="sm"
            variant={variant}
            loading={pending}
            className={buttonSize}
            onClick={answer}
          >
            {failure ? say.retry : action}
          </Button>
        </PopoverFooter>
      </PopoverContent>
    );
  },
);
