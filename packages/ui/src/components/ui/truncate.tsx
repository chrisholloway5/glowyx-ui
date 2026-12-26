"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  Fragment,
  forwardRef,
  type PointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useIsCut } from "../../hooks/use-is-cut.js";
import { rightToLeft, type TextChildren, textOf } from "../../lib/text-pieces.js";
import { Tooltip, TooltipContent, type TooltipContentProps, TooltipTrigger } from "./tooltip.js";

export interface TruncateOwnProps {
  /** The text. Line breaks in it are shown as spaces. */
  children?: TextChildren | undefined;
  /**
   * Where the dots go when there is no room: `end`; `middle`, for names whose end tells them apart; `start`,
   * for paths. Default `"end"`.
   */
  at?: "end" | "middle" | "start" | undefined;
  /**
   * With `at="middle"`, how many characters stay at the end. `"extension"` keeps the ending of a file's
   * name, and three characters before it. Default 8.
   */
  keepEnd?: number | "extension" | undefined;
  /** Shows the whole text in a tooltip when some of it is cut. Default `true`. */
  tooltip?: boolean | undefined;
  /** The side of the text that the tooltip prefers. Default `"top"`. */
  side?: TooltipContentProps["side"] | undefined;
  /**
   * Whether Tab stops at it, so that the tooltip opens by keyboard. `"auto"` does so only when something is
   * cut and no link, button or other control is around it. Default `"auto"`.
   */
  focusable?: "auto" | boolean | undefined;
}

export type TruncateProps = TruncateOwnProps &
  Omit<ComponentPropsWithoutRef<"span">, keyof TruncateOwnProps>;

/** The direction of the first letter, as `dir="auto"` finds it. "/usr" is left to right on every page. */
function directionOf(text: string): "ltr" | "rtl" {
  const [first = ""] = /\p{L}/u.exec(text) ?? [];
  return rightToLeft.test(first) ? "rtl" : "ltr";
}

const plain = /^[\x20-\x7e]*$/;
/** Letters that join in Arabic scripts. */
const joined = /[\u0620-\u06ff\u0750-\u077f\u08a0-\u08c9]/;

/** The two halves of a text that is cut in the middle, or nothing for one too short for it. */
function halves(text: string, keepEnd: number | "extension"): [head: string, tail: string] | null {
  const ending =
    keepEnd === "extension" ? /[^./\\](\.tar)?\.[^./\\\s]{1,10}$/.exec(text)?.[0] : undefined;
  // What people see as one sign counts as one, and is never cut: an emoji, a letter with its accent.
  const count = (part: string) => (plain.test(part) ? part.length : signs(part).length);
  const wanted = keepEnd === "extension" ? (ending ? count(ending) + 2 : 8) : keepEnd;
  const keep = wanted >= 1 ? Math.floor(wanted) : 8;
  // With less than three before it, the dots would take more room than they save.
  if (text.length < keep + 3) return null;
  let cut = text.length - keep;
  if (!plain.test(text)) {
    const all = signs(text);
    if (all.length < keep + 3) return null;
    cut = all.slice(0, -keep).join("").length;
  }
  const [head, tail] = [text.slice(0, cut), text.slice(cut)];
  // Two letters that join would turn into two endings here. A joiner, which has no width, keeps their form.
  if (joined.test(head.slice(-1)) && joined.test(tail.charAt(0)))
    return [`${head}\u200d`, `\u200d${tail}`];
  return [head, tail];
}

/** Firefox before 125 has no Segmenter. There only halves of a character are kept together. */
function signs(text: string): string[] {
  if (typeof Intl.Segmenter !== "function") return Array.from(text);
  const segments = new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text);
  return Array.from(segments, ({ segment }) => segment);
}

/** What takes the focus itself, or has it by its role: the text in it needs no stop of its own. */
const controls =
  "a[href],button,summary,select,input,textarea,[role=button],[role=link],[role=option],[role=tab],[role=menuitem],[role=menuitemradio],[role=menuitemcheckbox],[role=treeitem],[role=gridcell][tabindex],[role=radio],[role=checkbox],[role=switch]";

/** How long a finger has to rest on the text, in milliseconds: as long as phones ask for it themselves. */
const LONG_PRESS = 500;

// Clipped and not hidden: a hidden one would lose its base line, and scroll when somebody selects in it.
const boxClasses =
  "relative inline-block max-w-full overflow-x-clip whitespace-pre [text-decoration:inherit]";

/**
 * What one sees of a text that is cut in the middle. The first half gives way and the second doesn't, by
 * CSS alone: so it is right before any script runs, in every frame of a drag, and with every font.
 */
const halvesClasses =
  "pointer-events-none absolute inset-0 flex before:min-w-0 before:overflow-x-clip before:text-ellipsis before:whitespace-pre before:content-[attr(data-head)] after:max-w-full after:shrink-0 after:overflow-x-clip after:text-ellipsis after:whitespace-pre after:content-[attr(data-tail)]";

/** The text itself lies under it, unseen but there: to be found, selected, copied and read aloud whole. */
const underClasses =
  "pe-[0.08em] text-transparent forced-color-adjust-none selection:bg-[color-mix(in_srgb,Highlight_35%,transparent)] selection:text-transparent";

/** A long path may break after each slash, as if a space stood there. */
const withBreaks = (text: string) =>
  text.split(/(?<=[/\\])(?=[^/\\])/).map((part, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: parts of one text, which have no state.
    <Fragment key={i}>
      {i > 0 && <wbr />}
      {part}
    </Fragment>
  ));

/** One line of text that ends in dots where the room does, and shows all of itself in a tooltip. */
export const Truncate = forwardRef<HTMLSpanElement, TruncateProps>(function Truncate(
  {
    children,
    at = "end",
    keepEnd = 8,
    tooltip = true,
    side,
    focusable = "auto",
    className,
    ...props
  },
  ref,
) {
  const { ref: measure, cut } = useIsCut({ axis: "inline", disabled: !tooltip });
  const box = useRef<HTMLElement | null>(null);
  const setBox = useCallback(
    (element: HTMLElement | null) => {
      box.current = element;
      measure(element);
    },
    [measure],
  );
  const [open, setOpen] = useState(false);
  /** Whether it is cut and in no control, or was when the focus came to it. */
  const [alone, setAlone] = useState(false);
  const [button, setButton] = useState<HTMLElement | null>(null);
  const [held, setHeld] = useState(false);
  const press = useRef<{ timer: number; x: number; y: number } | null>(null);
  const release = useCallback(() => {
    if (press.current) window.clearTimeout(press.current.timer);
    press.current = null;
  }, []);

  // In a control the text is no stop of its own: it answers to the control's focus.
  useEffect(() => {
    const root = box.current?.parentElement;
    if (!cut || !root) return;
    const control = root.parentElement?.closest<HTMLElement>(controls);
    setAlone(!control);
    // Beside a button and not beside the text in it, where the tooltip would lie on the button's ring.
    setButton(control?.matches("button,[role=button]") ? control : null);
    if (!control)
      return () => {
        if (!root.matches(":focus")) return setAlone(false);
        // Without its tab stop it would lose the focus, and the reader the place in the page.
        const left = () => root.hasAttribute("data-cut") || setAlone(false);
        root.addEventListener("blur", left, { once: true });
      };
    const show = () => {
      // One tooltip at a time: that of the first text that is cut.
      const first = control.querySelector("[data-slot=truncate][data-cut]");
      if (first === root && control.matches(":focus-visible")) setOpen(true);
    };
    const hide = () => setOpen(false);
    control.addEventListener("focus", show);
    control.addEventListener("blur", hide);
    return () => {
      control.removeEventListener("focus", show);
      control.removeEventListener("blur", hide);
    };
  }, [cut]);

  // Or it would open by itself when the text is cut the next time.
  useEffect(() => {
    if (cut) return;
    setOpen(false);
    setHeld(false);
  }, [cut]);

  // A tooltip that a finger has opened stays when it is lifted, until the next touch.
  useEffect(() => {
    if (!held) return;
    const { ownerDocument } = box.current ?? { ownerDocument: document };
    const close = () => {
      setHeld(false);
      setOpen(false);
    };
    ownerDocument.addEventListener("pointerdown", close, true);
    ownerDocument.addEventListener("scroll", close, true);
    return () => {
      ownerDocument.removeEventListener("pointerdown", close, true);
      ownerDocument.removeEventListener("scroll", close, true);
    };
  }, [held]);
  useEffect(() => release, [release]);

  const text = textOf(children).replace(/\s+/g, (space) =>
    /[\r\n\u2028\u2029]/.test(space) ? " " : space,
  );
  const dir = directionOf(text);
  const cutAt = at === "middle" ? halves(text, keepEnd) : null;
  const stops = focusable === "auto" ? tooltip && alone : focusable;

  const root = {
    "data-slot": "truncate",
    "data-at": at,
    "data-cut": cut ? "" : undefined,
    // What takes the focus needs a name, which a plain span can't have.
    ...(stops && { tabIndex: 0, role: "group", "aria-label": text }),
    className: cn(
      "inline-block min-w-0 max-w-full rounded-sm [text-decoration:inherit] focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
      className,
    ),
    children: (
      <span
        ref={setBox}
        dir={at === "start" ? undefined : dir}
        translate={cutAt ? "no" : undefined}
        data-slot="truncate-box"
        className={cn(
          boxClasses,
          !cutAt && "text-ellipsis",
          // The browser puts the dots where a line ends. So for the start, the line is turned round.
          at === "start" && (dir === "rtl" ? "[direction:ltr]" : "[direction:rtl]"),
        )}
      >
        {cutAt ? (
          <>
            <span data-slot="truncate-text" className={underClasses}>
              {text}
            </span>
            <span
              aria-hidden="true"
              // Another version of Unicode may know another emoji, and cut in another place.
              suppressHydrationWarning
              data-slot="truncate-halves"
              data-head={cutAt[0]}
              data-tail={cutAt[1]}
              className={halvesClasses}
            />
          </>
        ) : at === "start" ? (
          // On its own inside the box that was turned round, or a full stop would jump to the other side.
          <bdi dir={dir}>{text}</bdi>
        ) : (
          text
        )}
      </span>
    ),
  };
  if (!tooltip) return <span ref={ref} {...root} {...props} />;

  const touch = {
    onPointerDown(event: PointerEvent) {
      release();
      if (event.pointerType !== "touch" || !cut) return;
      const timer = window.setTimeout(() => {
        press.current = null;
        setHeld(true);
        setOpen(true);
      }, LONG_PRESS);
      press.current = { timer, x: event.clientX, y: event.clientY };
    },
    onPointerMove(event: PointerEvent) {
      const from = press.current;
      if (from && Math.hypot(event.clientX - from.x, event.clientY - from.y) > 10) release();
    },
    onPointerUp: release,
    onPointerCancel: release,
  };

  return (
    <Tooltip
      open={open && cut}
      onOpenChange={(next, { reason }) => {
        // The lifted finger still clicks, and a click would close it.
        if (held && reason !== "escape-key") return;
        setHeld(false);
        setOpen(next);
      }}
      disabled={!cut}
    >
      <TooltipTrigger
        ref={ref as never}
        render={<span />}
        {...root}
        {...(mergeProps<"span">(touch, props) as object)}
      />
      <TooltipContent
        anchor={button ?? undefined}
        side={side}
        dir={dir}
        className={cn(
          "max-w-[min(var(--glowyx-truncate-width,24rem),var(--available-width))] wrap-anywhere",
          at === "start" && "font-mono",
        )}
      >
        {withBreaks(text)}
      </TooltipContent>
    </Tooltip>
  );
});
