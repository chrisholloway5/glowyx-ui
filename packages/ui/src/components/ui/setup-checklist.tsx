"use client";

import { cn } from "cn";
import { CheckIcon, ChevronDownIcon, LockIcon, XIcon } from "lucide-react";
import {
  Children,
  cloneElement,
  createContext,
  type ForwardedRef,
  Fragment,
  forwardRef,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useRemembered } from "../../hooks/use-remembered.js";
import { buttonVariants } from "../../lib/button-variants.js";
import { edgeInsetStyle } from "../../lib/edge-inset.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { typeOf } from "../../lib/unwrap-element.js";
import {
  Accordion,
  AccordionContent,
  type AccordionContentProps,
  AccordionItem,
  AccordionTrigger,
} from "./accordion.js";
import { Button, type ButtonProps } from "./button.js";
import { Checkbox } from "./checkbox.js";
import { CircularProgress } from "./circular-progress.js";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.js";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "./popover.js";
import { Progress } from "./progress.js";

/** The words of SetupChecklist. */
export interface SetupChecklistLabels {
  /** How far one has got. Default `"3 of 5 done"`. */
  count: (done: number, total: number) => string;
  /** Read after the title of an item that is done. Default `"Done"`. */
  done: string;
  /** Beside the title of an optional item. Default `"Optional"`. */
  optional: string;
  /** Why an item of a `sequential` list waits, with the title of the first one before it. */
  locked: (title: string) => string;
  /** Names the checkbox of an item that a person ticks. */
  tick: (title: string) => string;
  /** Names the button that folds the list. Default `"Steps"`. */
  toggle: string;
  /** Names the button that takes the list away. Default `"Close"`. */
  close: string;
  /** Said aloud when an item gets done. */
  itemDone: (title: string, done: number, total: number) => string;
  /** Said aloud when the last one gets done. Default `"All done"`. */
  allDone: string;
}

const words: SetupChecklistLabels = {
  count: (done, total) => `${done} of ${total} done`,
  done: "Done",
  optional: "Optional",
  locked: (title) => `Comes after “${title}”`,
  tick: (title) => `Mark “${title}” as done`,
  toggle: "Steps",
  close: "Close",
  itemDone: (title, done, total) => `${title}: done. ${done} of ${total} done`,
  allDone: "All done",
};

export interface SetupChecklistItemDetails {
  /**
   * `item-done`: the open one got done. `trigger-press`: somebody did it. `none`: find in page did, or
   * the items came only now.
   */
  reason: "trigger-press" | "item-done" | "none";
  /** The browser's event, when there was one. */
  event: Event | undefined;
}

export interface SetupChecklistExpandedDetails {
  /** What folded or unfolded it, such as `trigger-press` or `escape-key`. */
  reason: string;
  event: Event;
}

export interface SetupChecklistOpenDetails {
  reason: "close-press";
  event: Event;
}

export interface SetupChecklistOwnProps {
  /** The ids of the items that are done. Your app knows them: nothing about them is stored here. */
  value?: readonly string[] | undefined;
  /** The id of the item that is open, when you decide that. `null` for none. */
  item?: string | null | undefined;
  /** The one that is open at first. Default the first that isn't done. */
  defaultItem?: string | null | undefined;
  /** Called when another item opens, or none, also when that happens because the open one got done. */
  onItemChange?: ((item: string | null, details: SetupChecklistItemDetails) => void) | undefined;
  /** Whether the list is unfolded, when you decide that. For `floating`, whether it is open. */
  expanded?: boolean | undefined;
  /** Whether it is unfolded at first. Default `true`, and `false` for `floating`. */
  defaultExpanded?: boolean | undefined;
  onExpandedChange?:
    | ((expanded: boolean, details: SetupChecklistExpandedDetails) => void)
    | undefined;
  /** The key under which this browser remembers whether it is folded. Not for `floating`. */
  rememberAs?: string | undefined;
  /** A cross that takes the whole list away. Default `false`. */
  closable?: boolean | undefined;
  /** Whether it is there at all, when you decide that. */
  open?: boolean | undefined;
  /** Whether it is there at first. Default `true`. */
  defaultOpen?: boolean | undefined;
  /** Called when somebody takes it away. Store it: on the next visit it would be there again. */
  onOpenChange?: ((open: boolean, details: SetupChecklistOpenDetails) => void) | undefined;
  /** Stands in its place once somebody has taken it away, and says where to find it again. */
  restoreHint?: ReactNode | undefined;
  /** A card, only its content, or a button in the corner that opens it. Default `"card"`. */
  variant?: "card" | "plain" | "floating" | undefined;
  /** How the header shows how far one has got. Default `"bar"`. */
  progress?: "bar" | "ring" | "count" | undefined;
  /** Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** Whether each item waits for those before it, but not for optional ones. Default `false`. */
  sequential?: boolean | undefined;
  /** The level of the heading in the header. Those of the items are one lower. Default `2`. */
  headingLevel?: 2 | 3 | 4 | 5 | undefined;
  /** The corner of a `floating` one. Default `"bottom-end"`. */
  position?: "bottom-end" | "bottom-start" | undefined;
  /** For `floating`: `fixed` in the window, or `absolute` in a positioned box. Default `"fixed"`. */
  strategy?: "fixed" | "absolute" | undefined;
  /** The words, for another language. */
  labels?: Partial<SetupChecklistLabels> | undefined;
  /** A SetupChecklistHeader, the items, and a SetupChecklistDone. */
  children?: ReactNode | undefined;
}

export type SetupChecklistProps = SetupChecklistOwnProps & PartProps<"section">;

export interface SetupChecklistItemOwnProps {
  /** Its name in `value`. It isn't put on the element. */
  id: string;
  title: string;
  /** Whether it is done. Default: whether its id is in `value`. */
  done?: boolean | undefined;
  /** Puts a checkbox before the title, for what only the person knows. Called when it is pressed. */
  onDoneChange?: ((done: boolean) => void) | undefined;
  /** Doesn't count, and nothing waits for it. Default `false`. */
  optional?: boolean | undefined;
  /** Locks the item, and says why below its title. */
  disabledReason?: ReactNode | undefined;
  /** A SetupChecklistContent. An item without one is a plain row. */
  children?: ReactNode | undefined;
}

export type SetupChecklistItemProps = SetupChecklistItemOwnProps &
  Omit<PartProps<"li">, "title" | "render">;

interface Item {
  id: string;
  title: string;
  isDone: boolean;
  isOptional: boolean;
  /** Undefined while it isn't locked. */
  lockedBy: ReactNode | undefined;
  canOpen: boolean;
}

interface List {
  words: SetupChecklistLabels;
  value: readonly string[];
  items: Item[];
  done: number;
  total: number;
  size: "sm" | "md";
  progress: "bar" | "ring" | "count";
  headingLevel: 2 | 3 | 4 | 5;
  isFloating: boolean;
  closable: boolean;
  titleId: string;
  close: (event: Event) => void;
}

const ListContext = createContext<List | null>(null);

function useList(part: string): List {
  const list = useContext(ListContext);
  if (!list) throw new Error(`Glowyx UI: ${part} must be inside a SetupChecklist.`);
  return list;
}

/** The children without the fragments around them, each with a key of its own. */
function flat(children: ReactNode): ReactNode[] {
  return Children.toArray(children).flatMap((node) =>
    isValidElement<{ children?: ReactNode }>(node) && node.type === Fragment
      ? flat(node.props.children).map((inner) =>
          isValidElement(inner) ? cloneElement(inner, { key: `${node.key}${inner.key}` }) : inner,
        )
      : [node],
  );
}

const isPart = (node: ReactNode, part: unknown): node is ReactElement<{ children?: ReactNode }> =>
  isValidElement(node) && typeOf(node) === part;

/** An item, or a component of the app that takes an item's props and hands them on. */
const isItem = (node: ReactNode): node is ReactElement<SetupChecklistItemProps> =>
  isValidElement<{ id?: unknown; title?: unknown }>(node) &&
  typeof node.type !== "string" &&
  typeof node.props.id === "string" &&
  typeof node.props.title === "string";

const hasChildren = (children: ReactNode) => Children.toArray(children).length > 0;

/** The next one to do, after the item `from` and then from the start. */
function nextOf(items: Item[], from?: string): string | null {
  const at = items.findIndex(({ id }) => id === from);
  const order = [...items.slice(at + 1), ...items.slice(0, at + 1)];
  const isNext = (item: Item) => !item.isDone && item.lockedBy === undefined && item.canOpen;
  // An optional one is no reason to stop while others are left.
  return (order.find((item) => isNext(item) && !item.isOptional) ?? order.find(isNext))?.id ?? null;
}

const variantClasses = {
  card: "rounded-(--glowyx-setup-checklist-radius,--theme(--radius-xl)) border border-border bg-card text-card-foreground shadow-foreground/6 shadow-xs",
  plain: "",
};
const paddingClasses = {
  sm: "p-(--glowyx-setup-checklist-pad,--spacing(4))",
  md: "p-(--glowyx-setup-checklist-pad,--spacing(5))",
};

const cornerClasses = {
  "bottom-end": "end-0",
  "bottom-start": "start-0",
};

/**
 * The first things to do in a new account, with how far one has got. It opens the first that isn't done,
 * and goes on to the next when that one is. What is done is your app's to know: pass it as `value`.
 *
 * It reads the `id`, `title`, `done` and `optional` of the elements in it. Your own component around a
 * SetupChecklistItem is read too when it takes those props.
 */
export const SetupChecklist = forwardRef<HTMLElement, SetupChecklistProps>(function SetupChecklist(
  {
    value = [],
    item: itemProp,
    defaultItem,
    onItemChange,
    expanded: expandedProp,
    defaultExpanded,
    onExpandedChange,
    rememberAs,
    closable = false,
    open: openProp,
    defaultOpen = true,
    onOpenChange,
    restoreHint,
    variant = "card",
    progress = "bar",
    size = "md",
    sequential = false,
    headingLevel = 2,
    position = "bottom-end",
    strategy = "fixed",
    labels,
    children,
    ...props
  },
  ref,
) {
  const say = { ...words, ...labels };
  const titleId = useId();
  const isFloating = variant === "floating";

  const above: ReactNode[] = [];
  const rows: ReactNode[] = [];
  const others: ReactNode[] = [];
  const below: ReactNode[] = [];
  const items: Item[] = [];
  let title: ReactNode;
  let first: string | undefined;
  for (const node of flat(children)) {
    if (isPart(node, SetupChecklistHeader)) {
      title = node.props.children;
      above.push(node);
    } else if (isPart(node, SetupChecklistDone)) below.push(node);
    else if (isItem(node)) {
      const { id, optional = false, disabledReason } = node.props;
      const isDone = node.props.done ?? value.includes(id);
      const waitsFor = sequential && first !== undefined ? say.locked(first) : undefined;
      items.push({
        id,
        title: node.props.title,
        isDone,
        isOptional: optional,
        lockedBy: isDone ? undefined : (disabledReason ?? waitsFor),
        // What a component of the app will draw can't be known here.
        canOpen: typeOf(node) !== SetupChecklistItem || hasChildren(node.props.children),
      });
      if (!isDone && !optional) first ??= node.props.title;
      rows.push(node);
    } else others.push(node);
  }
  const required = items.filter(({ isOptional }) => !isOptional);
  const counted = required.length > 0 ? required : items;
  const total = counted.length;
  const done = counted.filter(({ isDone }) => isDone).length;
  const isAllDone = total > 0 && done === total;

  const [item, setItem] = useControllableState<string | null, [SetupChecklistItemDetails]>({
    value: itemProp,
    defaultValue: () => (defaultItem === undefined ? nextOf(items) : defaultItem),
    onValueChange: onItemChange,
    name: "item",
  });

  const kept = useRemembered<boolean | null>(isFloating ? undefined : rememberAs, {
    defaultValue: null,
    parse: (raw) => (typeof raw === "boolean" ? raw : undefined),
  });
  const isExpanded = expandedProp ?? kept.value ?? defaultExpanded ?? !isFloating;
  const setExpanded = (
    next: boolean,
    details: SetupChecklistExpandedDetails & { isCanceled: boolean },
  ) => {
    onExpandedChange?.(next, details);
    if (!details.isCanceled) kept.setValue(next);
  };

  const [isOpen, setOpen] = useControllableState<boolean, [SetupChecklistOpenDetails]>({
    value: openProp,
    defaultValue: defaultOpen,
    onValueChange: onOpenChange,
    name: "open",
  });
  // Only for who has just taken it away, and not on the next visit.
  const [hasHint, setHasHint] = useState(false);
  if (isOpen && hasHint) setHasHint(false);
  const hint = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    // The focus was on the cross, and says at the same time what stands here.
    if (!isOpen && hasHint) hint.current?.focus({ preventScroll: true });
  }, [isOpen, hasHint]);

  const { announce, region } = useAnnounce();
  const list = useRef<HTMLDivElement>(null);
  const before = useRef<Item[]>(items);
  // No dependencies: it compares by itself, and the lists are new at each render.
  useEffect(() => {
    const last = before.current;
    before.current = items;
    if (last.length === 0 && items.length > 0 && item === null && defaultItem === undefined) {
      // At first there was none to open. An owner of `item` has said null, and means it.
      if (itemProp === undefined) setItem(nextOf(items), { reason: "none", event: undefined });
      return;
    }
    // One that comes into the list and is done already is no news.
    const news = items.filter(
      ({ id, isDone }) => isDone && last.some((each) => each.id === id && !each.isDone),
    );
    if (news.length === 0) return;
    const [one] = news;
    if (isAllDone && news.some((each) => counted.includes(each))) announce(say.allDone);
    else if (news.length === 1 && one) announce(say.itemDone(one.title, done, total));
    else announce(say.count(done, total));

    if (item === null || !news.some(({ id }) => id === item)) return;
    // What had the focus in there is about to be hidden.
    const root = list.current?.getRootNode() as Document | ShadowRoot | undefined;
    const row = root?.activeElement?.closest("[data-slot=setup-checklist-content]");
    if (row && list.current?.contains(row)) {
      row.parentElement
        ?.querySelector<HTMLElement>("[data-slot=accordion-trigger]")
        ?.focus({ preventScroll: true });
    }
    setItem(nextOf(items, item), { reason: "item-done", event: undefined });
  });

  const context: List = {
    words: say,
    value,
    items,
    done,
    total,
    size,
    progress,
    headingLevel,
    isFloating,
    closable,
    titleId,
    close: (event) => {
      setHasHint(true);
      setOpen(false, { reason: "close-press", event });
    },
  };

  const hasEnd = isAllDone && below.length > 0;
  const end = hasEnd && below;
  const steps = (
    <>
      {rows.length > 0 && (
        <Accordion<string>
          ref={list}
          data-slot="setup-checklist-items"
          // Safari takes a list without the browser's own numbers for no list.
          // biome-ignore lint/a11y/noRedundantRoles: see above
          render={<ol role="list" />}
          className={cn(
            "list-none",
            above.length > 0 && (size === "sm" ? "mt-3" : "mt-4"),
            above.length > 0 && "border-border border-t",
            // The last row brings room of its own.
            variant !== "plain" && !hasEnd && "-mb-2",
          )}
          value={item === null ? [] : [item]}
          onValueChange={([next = null], { reason, event }) =>
            setItem(next, { reason: reason === "trigger-press" ? reason : "none", event })
          }
        >
          {rows}
        </Accordion>
      )}
      {others}
    </>
  );
  const voice = (
    <span data-slot="setup-checklist-voice" className="absolute size-0 overflow-hidden">
      {region}
    </span>
  );

  const corner = cn(
    "z-40 m-4 max-w-[calc(100%-2rem)]",
    strategy === "fixed" ? "fixed print:hidden" : "absolute bottom-0",
    cornerClasses[position],
  );
  const cornerStyle = strategy === "fixed" ? edgeInsetStyle("bottom") : undefined;

  const { style, ...rest } = props;
  const root = usePart(
    "section",
    "setup-checklist",
    isFloating
      ? corner
      : cn("relative min-w-0 text-foreground", variantClasses[variant], {
          [paddingClasses[size]]: variant === "card",
        }),
    {
      ...rest,
      style: isFloating ? { ...cornerStyle, ...style } : style,
      children: isFloating ? (
        <>
          <Popover open={isExpanded} onOpenChange={setExpanded}>
            <PopoverTrigger
              render={<Button variant="outline" />}
              data-slot="setup-checklist-trigger"
              className={cn(
                "h-auto min-h-10 max-w-full whitespace-normal rounded-full bg-popover py-1.5 ps-2 pe-4 text-start text-popover-foreground hover:bg-muted",
                popupClasses.shadow,
              )}
            >
              {/* The words beside it say the same. */}
              <span aria-hidden="true" className="flex shrink-0" data-slot="setup-checklist-ring">
                <CircularProgress
                  size="sm"
                  aria-label={say.toggle}
                  value={done}
                  max={Math.max(1, total)}
                  status={isAllDone ? "complete" : "running"}
                  completeLabel=""
                />
              </span>
              <span data-slot="setup-checklist-trigger-title" className="min-w-0 wrap-anywhere">
                {title ?? say.toggle}
              </span>
              <span
                data-slot="setup-checklist-count"
                className="shrink-0 font-normal text-muted-foreground tabular-nums"
              >
                {say.count(done, total)}
              </span>
            </PopoverTrigger>
            <PopoverContent
              data-slot="setup-checklist-popup"
              side="top"
              align={position === "bottom-end" ? "end" : "start"}
              sideOffset={8}
              collisionPadding={8}
              aria-label={title === undefined ? say.toggle : undefined}
              className={cn(
                size === "sm"
                  ? "w-(--glowyx-setup-checklist-list-width,--spacing(80))"
                  : "w-(--glowyx-setup-checklist-list-width,--spacing(96))",
                "gap-0",
                paddingClasses[size],
              )}
            >
              {above}
              {steps}
              {end}
            </PopoverContent>
          </Popover>
          {voice}
        </>
      ) : (
        <>
          {above}
          <CollapsibleContent
            hiddenUntilFound
            data-slot="setup-checklist-list"
            className="in-data-restoring:duration-0"
          >
            {steps}
          </CollapsibleContent>
          {end}
          {voice}
        </>
      ),
    },
    ref,
    {
      "data-variant": variant,
      "data-size": size,
      "aria-labelledby":
        title === undefined || isFloating || props["aria-label"] ? undefined : titleId,
    },
  );

  if (!isOpen) {
    if (!hasHint || restoreHint == null) return null;
    return (
      <p
        ref={hint}
        data-slot="setup-checklist-hint"
        tabIndex={-1}
        className={cn(
          "text-muted-foreground text-sm wrap-break-word focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
          isFloating
            ? cn(
                corner,
                popupClasses.shadow,
                "rounded-lg border border-border bg-popover px-4 py-3",
              )
            : "rounded-md",
        )}
        style={isFloating ? cornerStyle : undefined}
        // Over the page it stays no longer than somebody looks at it.
        onBlur={isFloating ? () => setHasHint(false) : undefined}
      >
        {restoreHint}
      </p>
    );
  }
  return (
    <ListContext.Provider value={context}>
      {isFloating ? (
        root
      ) : (
        <Collapsible open={isExpanded} onOpenChange={setExpanded} render={root} />
      )}
    </ListContext.Provider>
  );
});

export interface SetupChecklistHeaderOwnProps {
  /** A line below the title. */
  description?: ReactNode | undefined;
  /** The title. It names the list. */
  children?: ReactNode | undefined;
}

export type SetupChecklistHeaderProps = SetupChecklistHeaderOwnProps & PartProps<"div">;

/** The title, with how far one has got, and the button that folds the list. */
export const SetupChecklistHeader = forwardRef<HTMLDivElement, SetupChecklistHeaderProps>(
  function SetupChecklistHeader({ description, children, ...props }, ref) {
    const list = useList("SetupChecklistHeader");
    const { words, done, total, size, progress, headingLevel, isFloating, closable } = list;
    const Heading = `h${headingLevel}` as const;
    const titleClasses = cn(
      "min-w-0 font-semibold leading-snug tracking-tight wrap-anywhere",
      size === "sm" ? "text-base" : "text-lg",
    );
    const count = words.count(done, total);
    const isDrawn = progress !== "count";
    // The bar and the ring have it as their value, and once is enough.
    const figure = total > 0 && (
      <p
        data-slot="setup-checklist-count"
        aria-hidden={isDrawn || undefined}
        className="shrink-0 text-muted-foreground text-sm tabular-nums"
      >
        {count}
      </p>
    );
    return usePart(
      "div",
      "setup-checklist-header",
      "min-w-0",
      {
        ...props,
        children: (
          <>
            <div data-slot="setup-checklist-top" className="flex items-start gap-3">
              <div data-slot="setup-checklist-text" className="flex min-w-0 flex-1 flex-col gap-1">
                {isFloating ? (
                  <PopoverTitle render={<Heading />} className={titleClasses}>
                    {children}
                  </PopoverTitle>
                ) : (
                  <Heading
                    id={list.titleId}
                    data-slot="setup-checklist-title"
                    className={titleClasses}
                  >
                    {children}
                  </Heading>
                )}
                {description != null && (
                  <p
                    data-slot="setup-checklist-description"
                    className="text-muted-foreground text-sm wrap-break-word"
                  >
                    {description}
                  </p>
                )}
                {!isDrawn && figure}
              </div>
              {progress === "ring" && total > 0 && (
                <CircularProgress
                  aria-label={words.toggle}
                  value={done}
                  max={total}
                  status={done === total ? "complete" : "running"}
                  // The list says it itself.
                  completeLabel=""
                  getAriaValueText={() => count}
                >
                  {done < total && (
                    <span
                      data-slot="setup-checklist-figure"
                      className="font-medium tabular-nums"
                    >{`${done}/${total}`}</span>
                  )}
                </CircularProgress>
              )}
              {(!isFloating || closable) && (
                <div data-slot="setup-checklist-buttons" className="-me-1.5 -mt-0.5 flex shrink-0">
                  {!isFloating && (
                    <CollapsibleTrigger
                      render={<Button variant="ghost" size="icon-sm" />}
                      aria-label={words.toggle}
                      className="text-muted-foreground data-panel-open:[&_svg]:rotate-180"
                    >
                      <ChevronDownIcon
                        aria-hidden="true"
                        data-slot="setup-checklist-chevron"
                        className="transition-transform duration-150 motion-reduce:transition-none"
                      />
                    </CollapsibleTrigger>
                  )}
                  {closable && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={words.close}
                      className="text-muted-foreground"
                      onClick={(event) => list.close(event.nativeEvent)}
                    >
                      <XIcon aria-hidden="true" />
                    </Button>
                  )}
                </div>
              )}
            </div>
            {progress === "bar" && total > 0 && (
              <div data-slot="setup-checklist-progress" className="mt-2 flex items-center gap-3">
                <Progress
                  aria-label={words.toggle}
                  value={done}
                  max={total}
                  getAriaValueText={() => count}
                  className="min-w-0 flex-1 [&>[data-slot=progress-track]]:h-1.5"
                />
                {figure}
              </div>
            )}
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

/** Whether the item around it is done. */
const DoneContext = createContext(false);

const textClasses = { sm: "py-2.5 text-[0.8125rem]/5", md: "py-3.5 text-sm/5" };

function Mark({ isDone, isLocked }: { isDone: boolean; isLocked: boolean }) {
  const Icon = isLocked ? LockIcon : CheckIcon;
  return (
    <span
      aria-hidden="true"
      data-slot="setup-checklist-mark"
      className={cn(
        "flex size-5 shrink-0 items-center justify-center rounded-full [print-color-adjust:exact]",
        isDone
          ? "bg-primary text-primary-foreground forced-colors:border [&>svg]:size-3"
          : isLocked
            ? "text-muted-foreground [&>svg]:size-3.5"
            : "border-2 border-input border-dashed",
      )}
    >
      {(isDone || isLocked) && <Icon strokeWidth={isLocked ? 2 : 3} />}
    </span>
  );
}

/** One thing to do. With a SetupChecklistContent in it, its title is a button that opens that. */
export const SetupChecklistItem = forwardRef<HTMLLIElement, SetupChecklistItemProps>(
  function SetupChecklistItem(
    {
      id,
      title,
      done,
      onDoneChange,
      optional = false,
      disabledReason,
      className,
      children,
      ...props
    },
    ref,
  ) {
    const { words, value, items, size, headingLevel } = useList("SetupChecklistItem");
    const read = items.find((item) => item.id === id);
    const isDone = done ?? value.includes(id);
    const lockedBy = isDone ? undefined : (disabledReason ?? read?.lockedBy);
    const isLocked = lockedBy !== undefined;
    const canTick = onDoneChange !== undefined && !isLocked;
    const level = (headingLevel + 1) as 3 | 4 | 5 | 6;
    const Heading = `h${level}` as const;

    const line = (
      <span data-slot="setup-checklist-line" className="flex min-w-0 flex-1 items-start gap-3">
        {!canTick && <Mark isDone={isDone} isLocked={isLocked} />}
        <span
          data-slot="setup-checklist-name"
          className={cn(
            "relative flex min-w-0 flex-1 flex-wrap gap-x-2",
            (isDone || isLocked) && "font-normal text-muted-foreground",
          )}
        >
          <span data-slot="setup-checklist-item-title" className="min-w-0 wrap-anywhere">
            {title}
            {isDone && (
              <span data-slot="setup-checklist-state" className="sr-only">{`, ${words.done}`}</span>
            )}
          </span>
          {optional && (
            <span
              data-slot="setup-checklist-optional"
              className="font-normal text-muted-foreground text-xs/5"
            >
              <span data-slot="setup-checklist-state" className="sr-only">
                ,{" "}
              </span>
              {words.optional}
            </span>
          )}
          {isLocked && (
            <span
              data-slot="setup-checklist-reason"
              className="basis-full font-normal text-muted-foreground text-xs/5 wrap-break-word"
            >
              <span data-slot="setup-checklist-state" className="sr-only">
                ,{" "}
              </span>
              {lockedBy}
            </span>
          )}
        </span>
      </span>
    );

    return (
      <DoneContext.Provider value={isDone}>
        <AccordionItem
          data-slot="setup-checklist-item"
          data-done={isDone ? "" : undefined}
          data-locked={isLocked ? "" : undefined}
          value={id}
          {...(props as object)}
          ref={ref as ForwardedRef<HTMLDivElement>}
          render={<li />}
          className={cn(
            canTick &&
              "grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3 [&>:not([data-slot=setup-checklist-tick])]:col-start-2",
            className,
          )}
        >
          {canTick && (
            <span
              data-slot="setup-checklist-tick"
              className={cn("row-start-1 flex h-fit justify-center", textClasses[size])}
            >
              <Checkbox
                aria-label={words.tick(title)}
                checked={isDone}
                onCheckedChange={(next) => onDoneChange(next)}
                // A finger needs more than its 16px.
                className="relative my-0.5 after:absolute after:-inset-2.5"
              />
            </span>
          )}
          {hasChildren(children) && !isLocked ? (
            <>
              <AccordionTrigger headingLevel={level} className={textClasses[size]}>
                {line}
              </AccordionTrigger>
              {children}
            </>
          ) : (
            <Heading
              data-slot="setup-checklist-row"
              className={cn("flex font-medium", textClasses[size])}
            >
              {line}
            </Heading>
          )}
        </AccordionItem>
      </DoneContext.Provider>
    );
  },
);

export interface SetupChecklistContentOwnProps {
  /** A picture. It stands at the end where there is room, else below. */
  media?: ReactNode | undefined;
  /** A text, and a SetupChecklistAction. */
  children?: ReactNode | undefined;
}

export type SetupChecklistContentProps = SetupChecklistContentOwnProps & AccordionContentProps;

/** What an open item shows: why it is worth doing, and the button that leads there. */
export const SetupChecklistContent = forwardRef<HTMLDivElement, SetupChecklistContentProps>(
  function SetupChecklistContent({ media, children, className, ...props }, ref) {
    useList("SetupChecklistContent");
    return (
      <AccordionContent
        ref={ref}
        data-slot="setup-checklist-content"
        // As far in as the title, but not beside a checkbox, whose column has done that.
        className={mergeClassName("ps-8 [[data-slot=setup-checklist-tick]~&]:ps-0", className)}
        {...props}
      >
        <div data-slot="setup-checklist-inside" className="@container">
          <div data-slot="setup-checklist-columns" className="flex flex-col gap-4 @sm:flex-row">
            <div
              data-slot="setup-checklist-body"
              className="flex min-w-0 flex-1 flex-col items-start gap-3 text-muted-foreground"
            >
              {children}
            </div>
            {media != null && (
              <div
                data-slot="setup-checklist-media"
                className="w-full max-w-60 shrink-0 overflow-hidden rounded-md @sm:w-36 [&_:is(img,video)]:w-full"
              >
                {media}
              </div>
            )}
          </div>
        </div>
      </AccordionContent>
    );
  },
);

export interface SetupChecklistActionOwnProps {
  /** Where it leads. It is then a link. For your router's own link pass `render` too. */
  href?: string | undefined;
}

export type SetupChecklistActionProps = SetupChecklistActionOwnProps &
  Omit<ButtonProps, "render"> &
  Pick<PartProps<"a">, "render" | "target" | "rel" | "download">;

/** The button that leads to where the thing is done. It steps back once the item is done. */
export const SetupChecklistAction = forwardRef<HTMLElement, SetupChecklistActionProps>(
  function SetupChecklistAction({ variant: variantProp, size = "sm", ...props }, ref) {
    const isDone = useContext(DoneContext);
    const variant = variantProp ?? (isDone ? "outline" : "default");
    const link = usePart(
      "a",
      "setup-checklist-action",
      buttonVariants({ variant, size }),
      props as PartProps<"a">,
      ref,
      { "data-variant": variant, "data-size": size },
    );
    if (props.href !== undefined) return link;
    return (
      <Button
        ref={ref}
        data-slot="setup-checklist-action"
        variant={variant}
        size={size}
        {...(props as ButtonProps)}
      />
    );
  },
);

export type SetupChecklistDoneProps = PartProps<"div">;

/** Stands below the items once all are done, but for optional ones. */
export const SetupChecklistDone = forwardRef<HTMLDivElement, SetupChecklistDoneProps>(
  function SetupChecklistDone(props, ref) {
    useList("SetupChecklistDone");
    return usePart(
      "div",
      "setup-checklist-done",
      // Below a folded list it stands right under the header.
      "flex min-w-0 flex-col items-start gap-3 border-border border-t pt-4 text-sm wrap-break-word [[data-slot=setup-checklist-list][data-closed]~&]:mt-4",
      props,
      ref as ForwardedRef<HTMLElement>,
    );
  },
);
