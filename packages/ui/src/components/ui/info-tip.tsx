"use client";

import { useDirection } from "@base-ui/react/direction-provider";
import { mergeProps } from "@base-ui/react/merge-props";
import { Popover as BasePopover } from "@base-ui/react/popover";
import { cn } from "cn";
import { InfoIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  isValidElement,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useThemeScope } from "../../hooks/use-theme-scope.js";
import { keepOpenOnToastPress } from "../../lib/keep-open-on-toast-press.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { unwrapElement } from "../../lib/unwrap-element.js";
import { ScrollBox } from "./scroll-box.js";

interface InfoTipBaseProps
  extends Pick<
      BasePopover.Root.Props,
      "open" | "defaultOpen" | "onOpenChange" | "onOpenChangeComplete"
    >,
    Pick<BasePopover.Positioner.Props, "side" | "sideOffset" | "align" | "collisionPadding">,
    Pick<BasePopover.Portal.Props, "container"> {
  /** The explanation: text, a link or a short list. */
  children: ReactNode;
  /** How long a mouse rests on it before it opens, in milliseconds. Default `300`. */
  delay?: number | undefined;
}

interface InfoTipIconProps {
  /** What the button explains, such as `"About the tax number"`: its name, and the popup's. */
  label: string;
  text?: undefined | undefined;
  /** Another icon in place of the i in a circle. */
  icon?: ReactNode | undefined;
  /** The colour of the icon. Default `"muted"`. */
  tone?: "muted" | "primary" | undefined;
  /** The icon's size, 14 or 16px. Around it 24px take the press. Default `"md"`. */
  size?: "sm" | "md" | undefined;
}

interface InfoTipWordProps {
  /** The word itself, for a term within a text. It has a dotted line in place of an icon. */
  text: string;
  /** Names the popup for screen readers. Default: the word. */
  label?: string | undefined;
  icon?: undefined | undefined;
  tone?: undefined | undefined;
  size?: undefined | undefined;
}

export type InfoTipOwnProps = InfoTipBaseProps & (InfoTipIconProps | InfoTipWordProps);

export type InfoTipProps = InfoTipOwnProps &
  Omit<
    BasePopover.Trigger.Props,
    | keyof InfoTipBaseProps
    | "aria-label"
    | "closeDelay"
    | "handle"
    | "nativeButton"
    | "openOnHover"
    | "payload"
    | "render"
  >;

const triggerClasses = {
  icon: [
    // Out of the line, which it would make higher, and which could break before it.
    "absolute start-0 top-1/2 inline-flex size-6 -translate-y-1/2 cursor-(--glowyx-cursor-action,pointer) select-none items-center justify-center rounded-full",
    "transition-[color,background-color] duration-150 motion-reduce:transition-none",
    "hover:bg-muted data-popup-open:bg-muted",
    // An i in a circle on paper says that something is missing.
    "print:hidden",
  ].join(" "),
  tone: {
    muted: "text-muted-foreground hover:text-foreground data-popup-open:text-foreground",
    primary: "text-primary",
  },
  size: { sm: "[&>svg]:size-3.5", md: "[&>svg]:size-4" },
  word: [
    "cursor-(--glowyx-cursor-action,pointer) rounded-xs underline decoration-dotted decoration-from-font underline-offset-4",
    "hover:decoration-solid data-popup-open:decoration-solid",
  ].join(" "),
  shared: [
    "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
    "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) disabled:opacity-50 data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50",
    "forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:opacity-100",
  ].join(" "),
};

const rootClasses = {
  // An inline box that holds no more than a joiner: a line never breaks before it, so it stays with
  // the last word of what it stands behind. A box of its own, such as inline-flex, could go alone
  // onto the next line. The padding is the place of the button: at its
  // start, since a line does break before the padding at an end. In a flex row it is a box, one line high.
  icon: String.raw`relative ms-0.5 min-h-[1lh] ps-6 before:content-['\2060']`,
  word: "relative",
};

/** Drawn pointing down, for a popup above. Measured from inside the popup's border, which it covers. */
const arrowSides = {
  top: "[bottom:-6px]",
  bottom: "[top:-6px] rotate-180",
  left: "[right:-8px] -rotate-90",
  right: "[left:-8px] rotate-90",
};

/** The words of an explanation. It is short, so a component of the app's own in it is a rare thing. */
function wordsOf(given: ReactNode): string {
  const node = unwrapElement(given);
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(wordsOf).join("");
  if (!isValidElement<{ children?: ReactNode }>(node)) return "";
  const words = wordsOf(node.props.children);
  // What stands on lines of its own there stands in one line here.
  return typeof node.type === "string" && /^(p|li|div|ul|ol|dt|dd|br)$/.test(node.type)
    ? ` ${words} `
    : words;
}

/** The one that was opened last, so that it closes when another opens. */
let last: BasePopover.Handle<unknown> | undefined;

/**
 * Explains a term: a small button to stand behind a label, or with `text` a word within a sentence. It
 * opens by a press, and after a moment under the mouse. What everybody has to know belongs in a
 * FieldDescription, where nobody has to look for it.
 *
 * It stands beside a label and never in it, best in an `InfoTipLabel`. `ref`, `className` and every
 * other prop go to the button.
 */
export const InfoTip = forwardRef<HTMLButtonElement, InfoTipProps>(function InfoTip(
  {
    children,
    label,
    text,
    icon,
    tone = "muted",
    size = "md",
    delay = 300,
    side = "top",
    sideOffset = 8,
    align,
    collisionPadding,
    container,
    open,
    defaultOpen,
    onOpenChange,
    onOpenChangeComplete,
    className,
    ...props
  },
  ref,
) {
  const [handle] = useState(() => BasePopover.createHandle());
  // `"mouse"` has opened it, so it goes when the mouse does, unless a press has `"kept"` it since.
  const how = useRef<"mouse" | "kept" | "press">("press");
  const popup = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLElement>(null);
  const { announce, region } = useAnnounce({ delay: 100 });
  const isWord = text !== undefined;
  // Base UI places the popup by this direction, not by the one of the page's CSS.
  const inline =
    useDirection() === "rtl" ? (["right", "left"] as const) : (["left", "right"] as const);

  const change = (next: boolean, details: BasePopover.Root.ChangeEventDetails) => {
    const byMouse = details.reason === "trigger-hover";
    // The mouse closes only what it has opened, and coming back to an open one changes nothing.
    if (byMouse && (next ? handle.isOpen : how.current !== "mouse")) {
      details.cancel();
      return;
    }
    // Nothing opens when a press keeps what the mouse has opened.
    const isKept = next && how.current === "mouse" && handle.isOpen;
    if (!isKept) onOpenChange?.(next, details);
    if (details.isCanceled) return;
    how.current = byMouse ? "mouse" : isKept ? "kept" : "press";
    if (next) {
      if (last !== handle && last?.isOpen) last.close();
      last = handle;
    } else {
      announce("");
      if (last === handle) last = undefined;
    }
  };

  // One that is open from the start opens without a word, and one that goes from the page closes so.
  useEffect(() => {
    if (handle.isOpen) last ??= handle;
    return () => {
      if (last === handle) last = undefined;
    };
  }, [handle]);

  /** Where the focus goes. It stays on the button, unless there is something to do in the popup. */
  const enter: BasePopover.Popup.Props["initialFocus"] = (openedBy) => {
    const box = body.current;
    if (!box || !openedBy) return false;
    if (openedBy === "keyboard") {
      // It scrolls, and the arrow keys do that from here. ScrollBox makes it a stop as well, but with React 18
      // only after this has been asked.
      if (box.scrollHeight - box.clientHeight > 1) {
        box.tabIndex = 0;
        return box;
      }
      if (box.querySelector("a[href], button")) return popup.current;
    }
    // Unlike `textContent` it has a space where a line ends. jsdom doesn't know it.
    // biome-ignore lint/performance/useDomNodeTextContent: two list items would run into one word
    announce(box.innerText ?? box.textContent ?? "");
    return false;
  };

  const trigger = (
    <BasePopover.Trigger
      ref={ref}
      data-slot="info-tip-trigger"
      openOnHover
      delay={delay}
      closeDelay={150}
      className={mergeClassName(
        [
          triggerClasses.shared,
          isWord
            ? triggerClasses.word
            : cn(triggerClasses.icon, triggerClasses.tone[tone], triggerClasses.size[size]),
        ],
        className,
      )}
      // A button can't break over two lines, and a term of three words has to.
      {...(isWord ? { nativeButton: false, render: <span /> } : { "aria-label": label })}
      {...mergeProps<"button">(
        {
          onClick: (event) => {
            if (how.current === "press" || !handle.isOpen) return;
            // Base UI goes by the time since the mouse came: a first press after half a second would
            // close it, and a second one before that would not.
            event.preventBaseUIHandler();
            if (how.current === "kept") handle.close();
            else handle.open(event.currentTarget.id);
          },
        },
        props as ComponentPropsWithoutRef<"button">,
      )}
    >
      {isWord ? text : (icon ?? <InfoIcon aria-hidden="true" />)}
    </BasePopover.Trigger>
  );

  return (
    <BasePopover.Root
      handle={handle}
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={keepOpenOnToastPress(change)}
      onOpenChangeComplete={onOpenChangeComplete}
    >
      <span
        data-slot="info-tip"
        data-size={isWord ? undefined : size}
        data-print={` (${wordsOf(children).replace(/\s+/g, " ").trim()})`}
        className={cn(
          isWord ? rootClasses.word : rootClasses.icon,
          "print:ps-0 print:after:content-[attr(data-print)]",
        )}
      >
        {trigger}
        {region}
      </span>
      <BasePopover.Portal container={container} className={useThemeScope()}>
        <BasePopover.Positioner
          data-slot="info-tip-positioner"
          className={cn(popupClasses.positioner, "print:hidden")}
          side={side}
          sideOffset={sideOffset}
          align={align}
          collisionPadding={collisionPadding}
        >
          <BasePopover.Popup
            ref={popup}
            data-slot="info-tip-content"
            aria-label={label ?? text}
            initialFocus={enter}
            className={cn(
              popupClasses.surface,
              "w-max max-w-[min(18rem,var(--available-width))] p-0 text-[0.8125rem] leading-normal",
            )}
          >
            <BasePopover.Arrow
              data-slot="info-tip-arrow"
              className={({ side: at }) => {
                const place =
                  at === "inline-start" ? inline[0] : at === "inline-end" ? inline[1] : at;
                return cn("h-[6px] w-[10px]", arrowSides[place]);
              }}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 10 6"
                data-slot="info-tip-arrow-shape"
                className="block size-full overflow-visible fill-popover"
              >
                <path d="M0 -1H10V0L5.7 5.2a.9.9 0 0 1-1.4 0L0 0Z" />
                <path
                  d="M0 0L4.3 5.2a.9.9 0 0 0 1.4 0L10 0"
                  data-slot="info-tip-arrow-edge"
                  className="fill-none stroke-border forced-colors:stroke-[CanvasText]"
                />
              </svg>
            </BasePopover.Arrow>
            <BasePopover.Description
              render={
                <ScrollBox
                  ref={body}
                  axis="y"
                  label={label ?? text ?? ""}
                  data-slot="info-tip-body"
                  className={cn(
                    "max-h-[min(60vh,var(--available-height))] rounded-[inherit] px-3 py-2",
                    "[&_a]:rounded-xs [&_a]:font-medium [&_a]:underline [&_a]:underline-offset-4",
                    "[&_ul]:list-disc [&_ul]:ps-4 [&_ol]:list-decimal [&_ol]:ps-4 [&>:where(:not(:first-child))]:mt-1.5",
                  )}
                />
              }
            >
              {children}
            </BasePopover.Description>
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
});

export type InfoTipLabelProps = PartProps<"div">;

/**
 * Lays out a label with its InfoTip behind the last word: a FieldLabel, a Label or a FieldsetLegend,
 * and then the InfoTip. A press on the InfoTip does nothing to the control.
 */
export const InfoTipLabel = forwardRef<HTMLElement, InfoTipLabelProps>(
  function InfoTipLabel(props, ref) {
    return usePart(
      "div",
      "info-tip-label",
      [
        "min-w-0 text-sm leading-snug wrap-break-word",
        // In the line, so that what comes after the label comes after its last word.
        "[&>:is(label,[data-slot=fieldset-legend]):not(:has(input,button,[role]))]:inline",
        // A label with its checkbox in it is laid out in columns, and stays so.
        "has-[>label_:is(input,button,[role])]:flex has-[>label_:is(input,button,[role])]:items-end",
        "[&>label:has(input,button,[role])]:min-w-0 [&>[data-slot=info-tip]]:shrink-0",
      ].join(" "),
      props,
      ref,
    );
  },
);
