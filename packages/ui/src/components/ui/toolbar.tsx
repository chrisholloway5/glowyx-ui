"use client";

import { Toolbar as BaseToolbar } from "@base-ui/react/toolbar";
import { cn } from "cn";
import { EllipsisIcon } from "lucide-react";
import {
  Children,
  createContext,
  type ForwardedRef,
  Fragment,
  forwardRef,
  isValidElement,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useOverflowItems } from "../../hooks/use-overflow-items.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { fieldClasses } from "../../lib/field-styles.js";
import { hasFocusGoneOn } from "../../lib/focus-after-menu.js";
import { hotkeyAria, hotkeyParts, isApple } from "../../lib/hotkey.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { withoutScript } from "../../lib/script-address.js";
import { unwrapElement } from "../../lib/unwrap-element.js";
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuLinkItem,
  MenuSeparator,
  MenuShortcut,
  MenuTrigger,
} from "./menu.js";
import { ScrollFade } from "./scroll-fade.js";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip.js";
import { TooltipShortcut } from "./tooltip-extras.js";

export interface ToolbarOwnProps {
  /** What the tools are for, such as "Text": the name that screen readers read. */
  label: string;
  /** `"vertical"` stands upright: the up and down arrow keys move, tooltips open beside it. Default `"horizontal"`. */
  orientation?: "horizontal" | "vertical" | undefined;
  /** The height of a tool: 28, 36 or 44px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /**
   * `"framed"` has a hairline and the surface of a card, `"floating"` that of a popup with its shadow.
   * Default `"plain"`.
   */
  variant?: "plain" | "framed" | "floating" | undefined;
  /**
   * What tools do that have no room: they go on in the next line, the row scrolls, or they move into a
   * menu at its end. An upright bar scrolls instead of having a menu. Default `"wrap"`.
   */
  overflow?: "wrap" | "scroll" | "menu" | undefined;
  /** Whether the arrow keys go on from the last tool to the first. Default `true`. */
  loopFocus?: boolean | undefined;
  /** For editors: pressing a tool with the pointer leaves the focus and the selection in the text. Default `false`. */
  keepSelection?: boolean | undefined;
  /** Puts all tools out of use but links. They can still be reached and read. Default `false`. */
  disabled?: boolean | undefined;
  /** The name of the button that opens the tools without room. Default `"More tools"`. */
  moreLabel?: string | undefined;
}
export type ToolbarProps = ToolbarOwnProps &
  Omit<BaseToolbar.Root.Props, keyof ToolbarOwnProps | "aria-label">;

type Size = "sm" | "md" | "lg";

/** What the tools know of their toolbar, and of the group around them. */
interface Look {
  size: Size;
  isVertical: boolean;
  isWrapping: boolean;
  loopFocus: boolean;
  disabled: boolean;
}
const LookContext = createContext<Look>({
  size: "md",
  isVertical: false,
  isWrapping: true,
  loopFocus: true,
  disabled: false,
});

/** A tool or a group, as the menu draws it that holds what has no room. */
interface Entry {
  kind: "button" | "toggle" | "link" | "input" | "group";
  element: HTMLElement | null;
  /** The icon and the words. Of a group only its name. */
  text: ReactNode;
  priority: number | undefined;
  disabled?: boolean | undefined;
  isPressed?: boolean | undefined;
  shortcut?: string | undefined;
  menuItem?: ReactNode | undefined;
}

/** One child of a toolbar with a menu, with the tools that it turned out to hold. */
interface Unit {
  element: HTMLElement | null;
  entries: Map<string, Entry>;
  put: (id: string, entry: Entry) => void;
  drop: (id: string) => void;
}
const UnitContext = createContext<Unit | null>(null);

/** Tells the toolbar what this is, for its menu. After every render, as the words may be new ones. */
function useEntry(element: RefObject<HTMLElement | null>, entry: Omit<Entry, "element">) {
  const unit = useContext(UnitContext);
  const id = useId();
  useIsomorphicLayoutEffect(() => unit?.put(id, { ...entry, element: element.current }));
  useIsomorphicLayoutEffect(() => () => unit?.drop(id), [unit, id]);
}

const slotIn = (unit: Unit | undefined) =>
  (unit?.element?.firstElementChild as HTMLElement | undefined)?.dataset.slot;
const isLine = (unit: Unit | undefined) => slotIn(unit) === "toolbar-separator";

/**
 * The children of a toolbar as they stand in the page, and how they leave the row. By their keys: while
 * rendering, the place of one may still be that of another.
 */
function createUnits() {
  const units = new Map<string, Unit>();
  const listeners = new Set<() => void>();
  const tell = () => {
    for (const listener of listeners) listener();
  };
  return {
    get: (key: string) => units.get(key),
    at(key: string) {
      let unit = units.get(key);
      if (!unit) {
        const entries = new Map<string, Entry>();
        unit = {
          element: null,
          entries,
          put(id, entry) {
            entries.set(id, entry);
            tell();
          },
          drop(id) {
            entries.delete(id);
            tell();
          },
        };
        units.set(key, unit);
      }
      return unit;
    },
    listen(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    /** The key of the child that holds a tool. */
    keyOf: (tool: Element | null) =>
      tool ? [...units].find(([, { element }]) => element?.contains(tool))?.[0] : undefined,
    /** The rank of each child for useOverflowItems: the lowest leaves first. `stop` holds the Tab stop. */
    ranks(keys: readonly string[], stop: string | undefined): Map<string, number> {
      const all = keys.map((key) => {
        if (key === stop) return Infinity;
        const entries = [...(units.get(key)?.entries.values() ?? [])];
        const group = entries.find(({ kind }) => kind === "group");
        if (group?.priority !== undefined) return group.priority;
        const own = entries.map((entry) => {
          // The menu can't do what these do, unless the app says how.
          const stays =
            entry.kind === "input" || (entry.element?.hasAttribute("aria-haspopup") ?? false);
          return stays && entry.menuItem === undefined ? Infinity : (entry.priority ?? 0);
        });
        return Math.max(...own, own.length > 0 ? -Infinity : 0);
      });
      // A line leaves with the last tool on one of its sides.
      const lines = keys.flatMap((key, index) => (isLine(units.get(key)) ? [index] : []));
      lines.forEach((line, place) => {
        const before = all.slice((lines[place - 1] ?? -1) + 1, line);
        const after = all.slice(line + 1, lines[place + 1]);
        all[line] = Math.min(Math.max(0, ...before), Math.max(0, ...after));
      });
      return new Map(keys.map((key, index) => [key, all[index] ?? 0]));
    },
  };
}
type Units = ReturnType<typeof createUnits>;

const px = {
  sm: "min-w-7 px-1.5 text-[0.8125rem]",
  md: "min-w-9 px-2.5 text-sm",
  lg: "min-w-11 px-3 text-base",
};
const heights = {
  sm: "h-(--glowyx-toolbar-height,--spacing(7))",
  md: "h-(--glowyx-toolbar-height,--spacing(9))",
  lg: "h-(--glowyx-toolbar-height,--spacing(11))",
};
const icons = {
  sm: "[&_svg:not([class*='size-'])]:size-4",
  md: "[&_svg:not([class*='size-'])]:size-4",
  lg: "[&_svg:not([class*='size-'])]:size-5",
};

const toolClasses = [
  // Marks a tool that is drawn as an element of the caller's own, for styles.css, as in Button.
  "glowyx",
  "inline-flex shrink-0 cursor-(--glowyx-cursor-action,pointer) select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-[calc(var(--radius)*0.5)] font-medium text-foreground no-underline",
  // Holds hidden text, which would otherwise escape a scrolling container. Only then, as in Button.
  "[:where(&:has(.sr-only))]:relative",
  "transition-[color,background-color,box-shadow] duration-150 motion-reduce:transition-none",
  // Inside, as the next tool is only 2px away and a row that scrolls would cut it off.
  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset",
  // No specificity of its own, so that the caller's hover: and active: win.
  "[:where(&:not([data-disabled]))]:hover:bg-muted [:where(&:not([data-disabled]))]:active:bg-[color-mix(in_oklab,var(--muted)_90%,var(--foreground))]",
  "data-popup-open:bg-muted",
  "data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50",
  "forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:opacity-100",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0",
].join(" ");

const pressedClasses = [
  "data-pressed:bg-primary/12 data-pressed:text-[color-mix(in_oklab,--theme(--color-primary)_75%,--theme(--color-foreground))]",
  "[:where(&:not([data-disabled]))]:data-pressed:hover:bg-primary/18 [:where(&:not([data-disabled]))]:data-pressed:active:bg-primary/24",
  // Forced colours take a fill away, so a pressed tool keeps its own, in system colours. Important, as
  // the hover and active ones come after it in the CSS.
  "forced-colors:data-pressed:bg-[Highlight]! forced-colors:data-pressed:text-[HighlightText] forced-colors:data-pressed:forced-color-adjust-none",
  "forced-colors:data-pressed:**:text-inherit! forced-colors:data-pressed:**:bg-transparent!",
  "forced-colors:data-pressed:focus-visible:ring-[CanvasText]",
  "forced-colors:data-disabled:data-pressed:bg-[GrayText]! forced-colors:data-disabled:data-pressed:text-[Canvas]",
].join(" ");

const frames = {
  plain: "",
  framed:
    "rounded-(--glowyx-toolbar-radius,calc(var(--radius)*0.75)) border border-border bg-card p-(--glowyx-toolbar-pad,--spacing(1)) text-card-foreground",
  floating: `rounded-(--glowyx-toolbar-radius,calc(var(--radius)*0.75)) border border-border bg-popover p-(--glowyx-toolbar-pad,--spacing(1)) text-popover-foreground ${popupClasses.shadow}`,
};

/** The children, out of their fragments. In each of those the keys begin anew, so theirs goes before. */
function flatten(children: ReactNode, around = ""): { key: string; child: ReactNode }[] {
  return Children.toArray(children).flatMap((child, at) => {
    const key = `${around}${isValidElement(child) ? child.key : at}`;
    return isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
      ? flatten(child.props.children, key)
      : [{ key, child }];
  });
}

/** Whether there are words in it. An icon has none, and what a component draws isn't known here. */
function holdsWords(given: ReactNode): boolean {
  const node = unwrapElement(given);
  if (typeof node === "string") return node.trim() !== "";
  if (Array.isArray(node)) return node.some(holdsWords);
  return (
    typeof node === "number" ||
    (isValidElement<{ children?: ReactNode }>(node) && holdsWords(node.props.children))
  );
}

/** A row of tools with one Tab stop. Which tool holds it stays the same until another one is used. */
export const Toolbar = forwardRef<HTMLDivElement, ToolbarProps>(function Toolbar(
  {
    label,
    orientation = "horizontal",
    size = "md",
    variant = "plain",
    overflow = "wrap",
    loopFocus = true,
    keepSelection = false,
    disabled = false,
    moreLabel = "More tools",
    className,
    onMouseDown,
    onKeyDown,
    children,
    ...props
  },
  ref,
) {
  const isVertical = orientation === "vertical";
  const mode = isVertical && overflow === "menu" ? "scroll" : overflow;
  const look = useMemo<Look>(
    () => ({ size, isVertical, isWrapping: mode === "wrap", loopFocus, disabled }),
    [size, isVertical, mode, loopFocus, disabled],
  );
  return (
    <LookContext.Provider value={look}>
      <TooltipProvider>
        <BaseToolbar.Root
          ref={ref}
          data-slot="toolbar"
          data-variant={variant}
          data-size={size}
          data-overflow={mode}
          aria-label={label}
          orientation={orientation}
          loopFocus={loopFocus}
          // Not Base UI's own: the button of the menu has to go on opening it.
          data-disabled={disabled ? "" : undefined}
          className={mergeClassName(
            cn(
              "flex max-w-full items-center gap-0.5",
              isVertical
                ? "max-h-full w-fit flex-col has-[[data-slot=toolbar-spacer]]:h-full"
                : "w-fit has-[[data-slot=toolbar-spacer]]:w-full",
              mode === "wrap" && "flex-wrap",
              mode === "menu" && "w-full",
              frames[variant],
            ),
            className,
          )}
          onMouseDown={(event) => {
            onMouseDown?.(event);
            // Popups are drawn elsewhere, but their events come by here too.
            if (!keepSelection || !event.currentTarget.contains(event.target as Node)) return;
            if (!(event.target as Element).closest("input,textarea,select,[contenteditable]")) {
              event.preventDefault();
            }
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (!event.defaultPrevented) goToEnd(event);
          }}
          {...props}
        >
          {mode === "wrap" && children}
          {mode === "scroll" && (
            <ScrollFade
              axis={isVertical ? "y" : "x"}
              size={6}
              data-slot="toolbar-row"
              className={cn(
                "flex flex-1 items-center gap-0.5 [scrollbar-width:none]",
                isVertical && "flex-col",
              )}
            >
              {children}
            </ScrollFade>
          )}
          {mode === "menu" && (
            <MenuRow moreLabel={moreLabel} keepSelection={keepSelection}>
              {children}
            </MenuRow>
          )}
        </BaseToolbar.Root>
      </TooltipProvider>
    </LookContext.Provider>
  );
});

/** What the arrow keys stop at. */
const toolsIn = (bar: Element) =>
  [...bar.querySelectorAll<HTMLElement>("[data-toolbar-item]")].filter(
    (tool) => !tool.matches(":disabled") && getComputedStyle(tool).visibility !== "hidden",
  );

/** In an upright bar the up and down keys move on, where a menu or a select would open with them. */
function passPopup(
  event: KeyboardEvent<HTMLElement> & { preventBaseUIHandler: () => void },
  loops: boolean,
) {
  const { key, currentTarget: tool } = event;
  const bar = tool.closest("[role=toolbar]");
  if ((key !== "ArrowDown" && key !== "ArrowUp") || !bar || !tool.hasAttribute("aria-haspopup")) {
    return;
  }
  // The toolbar itself doesn't hear of the key after this.
  event.preventBaseUIHandler();
  event.preventDefault();
  const tools = toolsIn(bar);
  const next = tools.indexOf(tool) + (key === "ArrowDown" ? 1 : -1);
  (tools[next] ?? (loops ? tools[next < 0 ? tools.length - 1 : 0] : undefined))?.focus();
}

/** Home and End, which Base UI's toolbar leaves out. In a text field they are the caret's. */
function goToEnd(event: KeyboardEvent<HTMLElement>) {
  const { key, currentTarget: bar, target } = event;
  if ((key !== "Home" && key !== "End") || !bar.contains(target as Node)) return;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if ((target as Element).closest("input,textarea,select,[contenteditable]")) return;
  const tools = toolsIn(bar);
  const tool = key === "Home" ? tools[0] : tools[tools.length - 1];
  if (!tool) return;
  event.preventDefault();
  tool.focus();
}

/** The row of a toolbar whose last tools move into a menu. */
function MenuRow({
  moreLabel,
  keepSelection,
  children,
}: {
  moreLabel: string;
  keepSelection: boolean;
  children: ReactNode;
}) {
  const all = flatten(children);
  const [units] = useState(createUnits);
  const row = useRef<HTMLDivElement>(null);
  /** Which child holds the Tab stop. It stays, or Tab would find no way in. */
  const [stop, setStop] = useState<string | undefined>(undefined);
  const [ranks, setRanks] = useState<ReadonlyMap<string, number>>(() => new Map());
  const { ref, itemRef, moreRef, hidden } = useOverflowItems({
    count: all.length,
    priority: (index) => ranks.get(all[index]?.key ?? "") ?? 0,
  });

  // What the children are is known only once they stand there.
  useIsomorphicLayoutEffect(() => {
    const next = units.ranks(
      all.map(({ key }) => key),
      stop,
    );
    setRanks((now) => ([...now].join() === [...next].join() ? now : next));
  });
  // From the page itself, because Base UI tells nobody but its own parts which tool it is.
  useIsomorphicLayoutEffect(() => {
    const bar = row.current;
    if (!bar) return;
    const find = () => setStop(units.keyOf(bar.querySelector('[data-toolbar-item][tabindex="0"]')));
    find();
    if (typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver(find);
    observer.observe(bar, { attributeFilter: ["tabindex"], subtree: true });
    return () => observer.disconnect();
  }, [units]);

  const useless = new Set<number>();
  if (hidden.size > 0) {
    // A line with nothing left on one of its sides.
    let last: number | undefined = -1;
    all.forEach(({ key }, index) => {
      if (hidden.has(index)) return;
      if (!isLine(units.get(key))) {
        last = undefined;
      } else if (last === undefined) {
        last = index;
      } else {
        useless.add(index);
      }
    });
    if (last !== undefined && last >= 0) useless.add(last);
  }

  return (
    <div
      ref={useMergedRefs<HTMLDivElement>(row, ref)}
      data-slot="toolbar-row"
      // It scrolls before the script has run, when all tools stand in it, and where those that stay need
      // more than there is: the button of the menu would be out of reach.
      className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto [scrollbar-width:none]"
    >
      {all.map(({ key, child }, index) => (
        <UnitPlaceProvider
          // Its own, so that it keeps its state and the focus when a tool before it comes or goes.
          key={key}
          id={key}
          units={units}
          itemRef={itemRef(index)}
          isUseless={useless.has(index)}
        >
          {child}
        </UnitPlaceProvider>
      ))}
      {hidden.size > 0 && (
        <span ref={moreRef} data-slot="toolbar-more-box" className="flex flex-none print:hidden">
          <MoreMenu
            label={moreLabel}
            keepSelection={keepSelection}
            units={units}
            places={all.map(({ key }, index) => ({ key, isHidden: hidden.has(index) }))}
          />
        </span>
      )}
    </div>
  );
}

function UnitPlaceProvider({
  id,
  units,
  itemRef,
  isUseless,
  children,
}: {
  id: string;
  units: Units;
  itemRef: (element: HTMLElement | null) => void;
  isUseless: boolean;
  children: ReactNode;
}) {
  // The same function each time, or the row would be measured again and again.
  const ref = useCallback(
    (element: HTMLElement | null) => {
      const unit = units.at(id);
      unit.element = element;
      // A spacer takes what is left over, so its width says nothing of the room that is needed.
      if (!element || slotIn(unit) !== "toolbar-spacer") itemRef(element);
    },
    [id, units, itemRef],
  );
  return (
    <span
      ref={ref}
      data-slot="toolbar-place"
      className={cn(
        "flex flex-none items-center",
        // Its gap isn't counted either.
        "has-[>[data-slot=toolbar-spacer]]:-me-0.5 has-[>[data-slot=toolbar-spacer]]:flex-1",
        "has-[>[data-slot=toolbar-separator]]:self-stretch",
        isUseless && "invisible",
        // On paper there is no menu to open. The hook hides them by their style.
        "print:static! print:visible!",
      )}
    >
      <UnitContext.Provider value={units.at(id)}>{children}</UnitContext.Provider>
    </span>
  );
}

/** A child of the toolbar, by its key. */
interface Place {
  key: string;
  isHidden: boolean;
}

function MoreMenu({
  label,
  keepSelection,
  ...list
}: {
  label: string;
  keepSelection: boolean;
  units: Units;
  places: readonly Place[];
}) {
  const before = useRef<HTMLElement | null>(null);
  // In a toolbar out of use, too, people can open it and read what there is.
  const look = useContext(LookContext);
  const own = useMemo(() => ({ ...look, disabled: false }), [look]);
  return (
    <Menu
      onOpenChange={(open) => {
        // The editor, which the press has left the focus.
        if (open) before.current = document.activeElement as HTMLElement | null;
      }}
    >
      <LookContext.Provider value={own}>
        <ToolbarButton data-slot="toolbar-more" tooltip={label} render={<MenuTrigger />}>
          <EllipsisIcon
            aria-hidden="true"
            data-slot="toolbar-more-icon"
            className="in-data-[orientation=vertical]:rotate-90"
          />
        </ToolbarButton>
      </LookContext.Provider>
      <MenuContent
        align="end"
        finalFocus={() => {
          if (hasFocusGoneOn()) return false;
          const last = before.current;
          return keepSelection && last?.isConnected && last !== document.body ? last : true;
        }}
      >
        <MoreItems {...list} />
      </MenuContent>
    </Menu>
  );
}

/** Drawn while the menu is open, from what the tools in the row have told. */
function MoreItems({ units, places }: { units: Units; places: readonly Place[] }) {
  const [, redraw] = useReducer((times: number) => times + 1, 0);
  useEffect(() => {
    redraw();
    return units.listen(redraw);
  }, [units]);

  const rows: ReactNode[] = [];
  /** Whether something parts the next tools from those before them. */
  let parted = false;
  for (const { key, isHidden } of places) {
    const unit = units.get(key);
    if (isLine(unit)) parted = true;
    if (!unit || !isHidden) continue;
    const entries = [...unit.entries].sort(([, a], [, b]) =>
      a.element && b.element && a.element.compareDocumentPosition(b.element) & 4 ? -1 : 1,
    );
    const inGroup = new Set<string>();
    for (const [id, entry] of entries) {
      if (inGroup.has(id)) continue;
      const isGroup = entry.kind === "group";
      const own = isGroup
        ? entries.filter(([other, { element }]) => other !== id && entry.element?.contains(element))
        : [];
      if ((parted || isGroup) && rows.length > 0) rows.push(<MenuSeparator key={`${id}-line`} />);
      parted = isGroup;
      if (!isGroup) {
        rows.push(<MoreItem key={id} entry={entry} />);
        continue;
      }
      for (const [other] of own) inGroup.add(other);
      rows.push(
        <MenuGroup key={id}>
          <MenuGroupLabel>{entry.text}</MenuGroupLabel>
          {own.map(([other, tool]) => (
            <MoreItem key={other} entry={tool} />
          ))}
        </MenuGroup>,
      );
    }
  }
  return rows;
}

function MoreItem({ entry }: { entry: Entry }) {
  const { kind, element, text, disabled, isPressed, shortcut, menuItem } = entry;
  if (menuItem !== undefined) return menuItem;
  // The tool itself does it, with its own handlers and its own state.
  const press = () => element?.click();
  const content = (
    <>
      {text}
      {shortcut && <MenuShortcut>{keysOf(shortcut)}</MenuShortcut>}
    </>
  );
  if (kind === "toggle") {
    return (
      <MenuCheckboxItem
        data-slot="toolbar-menu-item"
        checked={isPressed ?? false}
        disabled={disabled}
        onCheckedChange={press}
      >
        {content}
      </MenuCheckboxItem>
    );
  }
  if (kind === "link") {
    return (
      <MenuLinkItem
        data-slot="toolbar-menu-item"
        href={(element as HTMLAnchorElement | null)?.href || undefined}
        target={(element as HTMLAnchorElement | null)?.target || undefined}
        onClick={(event) => {
          // Another tab or window is the browser's part.
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          press();
        }}
      >
        {content}
      </MenuLinkItem>
    );
  }
  return (
    <MenuItem data-slot="toolbar-menu-item" disabled={disabled} onClick={press}>
      {content}
    </MenuItem>
  );
}

const keysOf = (shortcut: string) => hotkeyParts(shortcut).join(isApple() ? "" : " ");

/** What every tool can say of itself. */
interface ToolProps {
  /** What it does, in a word or two, shown in a tooltip. It is also the name of a tool with only an icon. */
  tooltip?: string | undefined;
  /**
   * The keys that do the same, such as `"mod+b"`. They are shown and told to screen readers. Listening
   * for them is your part.
   */
  shortcut?: string | undefined;
  /**
   * With `overflow="menu"`: the tools with the lowest leave the row first, those with the same from the
   * end on. Default `0`.
   */
  priority?: number | undefined;
  /**
   * With `overflow="menu"`: what stands for it in the menu, such as a MenuSub. Default: an item with its
   * icon and its words. A tool with a popup of its own has none, and stays in the row without this.
   */
  menuItem?: ReactNode | undefined;
}

interface ToolShellProps extends ToolProps {
  kind: "button" | "toggle" | "link";
  disabled: boolean;
  isPressed?: boolean | undefined;
  id: string | undefined;
  names: { "aria-label"?: string | undefined; "aria-labelledby"?: string | undefined };
  describedBy: string | undefined;
  children: ReactNode;
  /** The tool on its own, from what the shell adds to it. */
  control: (added: Record<string, unknown>) => ReactElement;
}

/** The name, the tooltip and the place in the menu, which all kinds of tools share. */
const ToolShell = forwardRef<HTMLElement, ToolShellProps>(function ToolShell(
  {
    kind,
    tooltip,
    shortcut,
    priority,
    menuItem,
    disabled,
    isPressed,
    id,
    names,
    describedBy,
    children,
    control,
  },
  forwardedRef,
) {
  const { isVertical } = useContext(LookContext);
  const element = useRef<HTMLElement>(null);
  const ref = useMergedRefs<HTMLElement>(element, forwardedRef);
  const hintId = useId();
  const own = names["aria-label"];
  const hasWords = holdsWords(children);
  const isNamed = hasWords || Boolean(own || names["aria-labelledby"]);
  // Screen readers don't read a tooltip, so what only the tooltip says is told as a description.
  const hint = isNamed && tooltip !== own ? tooltip : undefined;
  useEntry(element, {
    kind,
    text: hasWords ? (
      children
    ) : (
      <>
        {children}
        <span data-slot="toolbar-menu-text">{own ?? tooltip}</span>
      </>
    ),
    priority,
    disabled,
    isPressed: isPressed ?? false,
    shortcut,
    menuItem,
  });
  return (
    <Tooltip
      disabled={!tooltip}
      onOpenChange={(open, details) => {
        // Its own menu is open, and would lie under it.
        if (open && element.current?.getAttribute("aria-expanded") === "true") details.cancel();
      }}
    >
      <TooltipTrigger
        ref={ref as unknown as ForwardedRef<HTMLButtonElement>}
        // The tooltip knows its trigger by the id, so it has to hear of the caller's.
        id={id}
        render={control({
          ...names,
          "aria-label": isNamed ? own : tooltip,
          "aria-describedby": [describedBy, hint && hintId].filter(Boolean).join(" ") || undefined,
          "aria-keyshortcuts": shortcut && hotkeyAria(shortcut),
          "data-toolbar-item": "",
          children: hint ? (
            <>
              {children}
              <span hidden id={hintId}>
                {hint}
              </span>
            </>
          ) : (
            children
          ),
        })}
      />
      <TooltipContent
        side={isVertical ? "inline-end" : "top"}
        // Clear of the frame.
        sideOffset={isVertical ? 12 : 8}
      >
        {tooltip}
        {/* Only the browser draws a tooltip, so the keys are those of the reader's own computer. */}
        {shortcut && <TooltipShortcut>{keysOf(shortcut)}</TooltipShortcut>}
      </TooltipContent>
    </Tooltip>
  );
});

export type ToolbarButtonOwnProps = ToolProps;
export type ToolbarButtonProps = ToolbarButtonOwnProps & BaseToolbar.Button.Props;

/**
 * A tool that does something. With `render` it is the trigger of a Menu, a Select, a Popover or a Dialog:
 * `disabled` then goes here and not on the trigger, or the arrow keys would pass it by.
 */
export const ToolbarButton = forwardRef<HTMLElement, ToolbarButtonProps>(function ToolbarButton(
  {
    tooltip,
    shortcut,
    priority,
    menuItem,
    disabled = false,
    className,
    onKeyDown,
    id,
    "aria-label": label,
    "aria-labelledby": labelledBy,
    "aria-describedby": describedBy,
    children,
    ...props
  },
  ref,
) {
  const look = useContext(LookContext);
  return (
    <ToolShell
      ref={ref}
      kind="button"
      {...{ tooltip, shortcut, priority, menuItem, id, describedBy }}
      names={{ "aria-label": label, "aria-labelledby": labelledBy }}
      disabled={disabled || look.disabled}
      control={(added) => (
        <BaseToolbar.Button
          data-slot="toolbar-button"
          disabled={disabled || look.disabled}
          className={mergeClassName(
            cn(toolClasses, heights[look.size], px[look.size], icons[look.size]),
            className,
          )}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (look.isVertical) passPopup(event, look.loopFocus);
          }}
          {...added}
          {...props}
        />
      )}
    >
      {children}
    </ToolShell>
  );
});

interface Choice {
  values: readonly string[];
  toggle: (value: string, isPressed: boolean) => void;
}
const ChoiceContext = createContext<Choice | null>(null);

export interface ToolbarToggleOwnProps<Value extends string = string> extends ToolProps {
  /** Whether it is pressed. Use it with `onPressedChange`. */
  pressed?: boolean | undefined;
  /** Whether it is pressed at first. Default `false`. */
  defaultPressed?: boolean | undefined;
  onPressedChange?: ((pressed: boolean) => void) | undefined;
  /** What it stands for in a ToolbarToggleGroup, which then knows whether it is pressed. */
  value?: Value | undefined;
}
export type ToolbarToggleProps<Value extends string = string> = ToolbarToggleOwnProps<Value> &
  Omit<BaseToolbar.Button.Props, keyof ToolbarToggleOwnProps>;

/** A tool that stays pressed. Its words stay the same in both states: "Bold", not "Remove bold". */
export const ToolbarToggle = forwardRef<HTMLElement, ToolbarToggleProps>(function ToolbarToggle(
  {
    pressed: ownPressed,
    defaultPressed = false,
    onPressedChange,
    value,
    tooltip,
    shortcut,
    priority,
    menuItem,
    disabled = false,
    className,
    onClick,
    id,
    "aria-label": label,
    "aria-labelledby": labelledBy,
    "aria-describedby": describedBy,
    children,
    ...props
  },
  ref,
) {
  const look = useContext(LookContext);
  const choice = useContext(ChoiceContext);
  const isChoice = choice !== null && value !== undefined;
  const [pressed, setPressed] = useControllableState({
    value: isChoice ? choice.values.includes(value) : ownPressed,
    defaultValue: defaultPressed,
    onValueChange(next) {
      onPressedChange?.(next);
      if (isChoice) choice.toggle(value, next);
    },
    name: "pressed",
  });
  return (
    <ToolShell
      ref={ref}
      kind="toggle"
      {...{ tooltip, shortcut, priority, menuItem, id, describedBy }}
      names={{ "aria-label": label, "aria-labelledby": labelledBy }}
      disabled={disabled || look.disabled}
      isPressed={pressed}
      control={(added) => (
        <BaseToolbar.Button
          data-slot="toolbar-toggle"
          data-pressed={pressed ? "" : undefined}
          aria-pressed={pressed}
          disabled={disabled || look.disabled}
          className={mergeClassName(
            cn(toolClasses, pressedClasses, heights[look.size], px[look.size], icons[look.size]),
            className,
          )}
          onClick={(event) => {
            onClick?.(event);
            if (!event.defaultPrevented) setPressed(!pressed);
          }}
          {...added}
          {...props}
        />
      )}
    >
      {children}
    </ToolShell>
  );
  // forwardRef drops the type parameter, which checks `value` against the group's values. Base UI's props
  // have a ref too, and beside it only a ref for a button would do.
}) as <Value extends string = string>(
  props: Omit<ToolbarToggleProps<Value>, "ref"> & RefAttributes<HTMLElement>,
) => ReactElement;

export type ToolbarLinkOwnProps = ToolProps;
export type ToolbarLinkProps = ToolbarLinkOwnProps & BaseToolbar.Link.Props;

/** A tool that goes to another page. */
export const ToolbarLink = forwardRef<HTMLElement, ToolbarLinkProps>(function ToolbarLink(
  {
    tooltip,
    shortcut,
    priority,
    menuItem,
    className,
    id,
    "aria-label": label,
    "aria-labelledby": labelledBy,
    "aria-describedby": describedBy,
    children,
    ...props
  },
  ref,
) {
  const { size } = useContext(LookContext);
  return (
    <ToolShell
      ref={ref}
      kind="link"
      {...{ tooltip, shortcut, priority, menuItem, id, describedBy }}
      names={{ "aria-label": label, "aria-labelledby": labelledBy }}
      disabled={false}
      control={(added) => (
        <BaseToolbar.Link
          data-slot="toolbar-link"
          className={mergeClassName(
            cn(toolClasses, heights[size], px[size], icons[size]),
            className,
          )}
          {...added}
          {...withoutScript(props)}
        />
      )}
    >
      {children}
    </ToolShell>
  );
});

export interface ToolbarInputOwnProps {
  /** What people write there, such as "Filter by name": its name for screen readers. */
  label: string;
  /** With `overflow="menu"`: its rank, once it has a `menuItem`. Default `0`. */
  priority?: number | undefined;
  /**
   * With `overflow="menu"`: what stands for it in the menu, such as an item that opens a dialog.
   * Without this the field always stays in the row.
   */
  menuItem?: ReactNode | undefined;
}
export type ToolbarInputProps = ToolbarInputOwnProps &
  Omit<BaseToolbar.Input.Props, keyof ToolbarInputOwnProps | "size" | "aria-label">;

/**
 * A text field among the tools. The arrow keys move the caret, and leave only from the end of the text.
 * One is enough for a toolbar, and it goes last.
 */
export const ToolbarInput = forwardRef<HTMLInputElement, ToolbarInputProps>(function ToolbarInput(
  { label, priority, menuItem, disabled = false, className, ...props },
  forwardedRef,
) {
  const look = useContext(LookContext);
  const element = useRef<HTMLInputElement>(null);
  const ref = useMergedRefs<HTMLInputElement>(element, forwardedRef);
  useEntry(element, {
    kind: "input",
    text: label,
    priority,
    disabled: disabled || look.disabled,
    menuItem,
  });
  return (
    <BaseToolbar.Input
      ref={ref}
      data-slot="toolbar-input"
      data-toolbar-item=""
      aria-label={label}
      disabled={disabled || look.disabled}
      className={mergeClassName(
        cn(
          fieldClasses.box,
          fieldClasses.text[look.size],
          fieldClasses.typing,
          fieldClasses.states,
          heights[look.size],
          "w-40 rounded-[calc(var(--radius)*0.5)] px-2.5 py-0 shadow-none focus-visible:ring-inset",
          !look.isVertical && "mx-0.5",
        ),
        className,
      )}
      {...props}
    />
  );
});

/** What both groups have. */
interface GroupProps {
  /** What its tools have in common, such as "Alignment": its name, and a heading in the menu. */
  label: string;
  /** Puts its tools out of use. They can still be reached. Default `false`. */
  disabled?: boolean | undefined;
  /**
   * With `overflow="menu"`: the group's rank. It leaves as a whole. Default: the highest of its tools.
   */
  priority?: number | undefined;
}
export type ToolbarGroupOwnProps = GroupProps;
export type ToolbarGroupProps = ToolbarGroupOwnProps &
  Omit<BaseToolbar.Group.Props, keyof ToolbarGroupOwnProps | "aria-label">;

/** Tools that belong together. */
export const ToolbarGroup = forwardRef<HTMLDivElement, ToolbarGroupProps>(function ToolbarGroup(
  { label, disabled = false, priority, className, ...props },
  forwardedRef,
) {
  const look = useContext(LookContext);
  const element = useRef<HTMLDivElement>(null);
  const ref = useMergedRefs<HTMLDivElement>(element, forwardedRef);
  useEntry(element, { kind: "group", text: label, priority });
  const isDisabled = disabled || look.disabled;
  const inside = useMemo(() => ({ ...look, disabled: isDisabled }), [look, isDisabled]);
  return (
    <LookContext.Provider value={inside}>
      <BaseToolbar.Group
        ref={ref}
        data-slot="toolbar-group"
        aria-label={label}
        disabled={isDisabled}
        className={mergeClassName(
          cn(
            "flex items-center gap-0.5",
            look.isVertical && "flex-col",
            look.isWrapping ? "max-w-full flex-wrap" : "flex-none",
          ),
          className,
        )}
        {...props}
      />
    </LookContext.Provider>
  );
});

export interface ToolbarToggleGroupOwnProps<Value extends string = string> extends GroupProps {
  /** The values of the toggles that are pressed. Use it with `onValueChange`. */
  value?: readonly Value[] | undefined;
  /** Those that are pressed at first. */
  defaultValue?: readonly Value[] | undefined;
  onValueChange?: ((value: Value[]) => void) | undefined;
  /** Whether several can be pressed. Default `false`: pressing one releases the other. */
  multiple?: boolean | undefined;
}
export type ToolbarToggleGroupProps<Value extends string = string> =
  ToolbarToggleGroupOwnProps<Value> &
    Omit<ToolbarGroupProps, keyof ToolbarToggleGroupOwnProps | "defaultValue">;

const nothing: readonly string[] = [];

/** ToolbarToggles that belong together, one or several pressed. */
export const ToolbarToggleGroup = forwardRef<HTMLDivElement, ToolbarToggleGroupProps>(
  function ToolbarToggleGroup(
    { value, defaultValue = nothing, onValueChange, multiple = false, ...props },
    ref,
  ) {
    const [values, setValues] = useControllableState<readonly string[]>({
      value,
      defaultValue,
      onValueChange: (next) => onValueChange?.([...next]),
    });
    const choice = useMemo<Choice>(
      () => ({
        values,
        toggle: (changed, isPressed) =>
          setValues((now) => {
            const others = multiple ? now.filter((each) => each !== changed) : [];
            return isPressed ? [...others, changed] : others;
          }),
      }),
      [values, setValues, multiple],
    );
    return (
      <ChoiceContext.Provider value={choice}>
        <ToolbarGroup ref={ref} data-slot="toolbar-toggle-group" {...props} />
      </ChoiceContext.Provider>
    );
  },
  // forwardRef drops the type parameter, which ties the values to what onValueChange is called with.
) as <Value extends string = string>(
  props: ToolbarToggleGroupProps<Value> & RefAttributes<HTMLDivElement>,
) => ReactElement;

export type ToolbarSeparatorProps = BaseToolbar.Separator.Props;

/** A short line between tools. With `overflow="menu"` it goes when nothing is left on one of its sides. */
export const ToolbarSeparator = forwardRef<HTMLDivElement, ToolbarSeparatorProps>(
  function ToolbarSeparator({ className, ...props }, ref) {
    const { isVertical } = useContext(LookContext);
    return (
      <BaseToolbar.Separator
        ref={ref}
        data-slot="toolbar-separator"
        className={mergeClassName(
          cn(
            "flex-none self-center bg-border [print-color-adjust:exact] forced-colors:bg-[CanvasText]",
            isVertical ? "my-1 h-px w-5" : "mx-1 h-5 w-px",
          ),
          className,
        )}
        {...props}
      />
    );
  },
);

export type ToolbarSpacerProps = PartProps<"div">;

/** Pushes what follows to the end of the toolbar, which then takes all the room there is. */
export const ToolbarSpacer = forwardRef<HTMLElement, ToolbarSpacerProps>(
  function ToolbarSpacer(props, ref) {
    return usePart("div", "toolbar-spacer", "flex-1", props, ref, { "aria-hidden": true });
  },
);
