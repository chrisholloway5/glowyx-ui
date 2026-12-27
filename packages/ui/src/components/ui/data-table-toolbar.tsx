"use client";

import { cn } from "cn";
import { EllipsisIcon, LoaderCircleIcon, RotateCwIcon, SearchIcon } from "lucide-react";
import {
  Children,
  cloneElement,
  createContext,
  type ForwardedRef,
  forwardRef,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useHotkey } from "../../hooks/use-hotkey.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useOverflowItems } from "../../hooks/use-overflow-items.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { focusInBar } from "../../lib/focus-in-bar.js";
import type { InstantLike } from "../../lib/time-zone.js";
import { isLink, typeOf } from "../../lib/unwrap-element.js";
import { Button, type ButtonProps } from "./button.js";
import { IconButton, type IconButtonProps } from "./icon-button.js";
import { Menu, MenuContent, MenuItem, MenuLinkItem, MenuTrigger } from "./menu.js";
import { RelativeTime } from "./relative-time.js";
import { SearchField, type SearchFieldProps } from "./search-field.js";

type Size = "sm" | "md" | "lg";

const SizeContext = createContext<Size>("md");

export interface DataTableToolbarOwnProps {
  /** The height of what is in it: 32, 40 or 44px. Give it the table's. Default `"md"`. */
  size?: Size | undefined;
  /**
   * Keeps it in sight while the page or the box around it scrolls. What follows it in the same element, such
   * as a table with `stickyHeader="page"`, then sticks below it. Default `false`.
   */
  sticky?: boolean | undefined;
}

export type DataTableToolbarProps = DataTableToolbarOwnProps & PartProps<"div">;

const TOP = "--glowyx-data-table-toolbar-top";
const HEIGHT = "--glowyx-data-table-toolbar-height";

/**
 * Tells what stands after the toolbar how high it is. A variable can't be read and set on one element, so
 * where the toolbar sticks goes on the element around both, and its class adds the two up for the others.
 */
function useRoomBelow(root: { current: HTMLElement | null }, sticky: boolean) {
  useIsomorphicLayoutEffect(() => {
    const bar = root.current;
    const around = bar?.parentElement;
    if (!sticky || !bar || !around) return;
    const write = () => around.style.setProperty(HEIGHT, `${bar.offsetHeight}px`);
    around.style.setProperty(TOP, "var(--glowyx-sticky-top, var(--glowyx-inset-top, 0px))");
    write();
    const sizes = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(write);
    sizes?.observe(bar, { box: "border-box" });
    return () => {
      sizes?.disconnect();
      around.style.removeProperty(TOP);
      around.style.removeProperty(HEIGHT);
    };
  }, [root, sticky]);
}

/**
 * The bar above a table: a search, filters and buttons in one row, or on a phone with the search on a line
 * of its own. It goes by its own width and not by the window's.
 */
export const DataTableToolbar = forwardRef<HTMLDivElement, DataTableToolbarProps>(
  function DataTableToolbar({ size = "md", sticky = false, children, ...props }, ref) {
    const root = useRef<HTMLElement>(null);
    useRoomBelow(root, sticky);
    return usePart(
      "div",
      "data-table-toolbar",
      cn(
        "@container/data-table-toolbar w-full min-w-0 print:hidden",
        sticky && [
          // Above a table's header, which is at 20.
          "sticky top-[var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))] z-30 bg-background py-2",
          // For whatever stands behind it. A browser asks this of all that is added to a page, so what
          // can't be there, and what a page may have thousands of, is left out by its tag.
          "[&~:where(:not(tr,td,th,li,option,path,g,rect,circle,line,text))]:[--glowyx-sticky-top:calc(var(--glowyx-data-table-toolbar-top,0px)+var(--glowyx-data-table-toolbar-height,0px))]",
        ],
      ),
      {
        ...props,
        children: (
          <div
            data-slot="data-table-toolbar-row"
            className="flex min-w-0 flex-wrap items-center gap-2"
          >
            <SizeContext.Provider value={size}>{children}</SizeContext.Provider>
          </div>
        ),
      },
      useMergedRefs<HTMLElement>(root, ref as ForwardedRef<HTMLElement>),
      { "data-size": size, "data-sticky": sticky ? "" : undefined },
    );
  },
);

// ---- The search.

export interface DataTableSearchOwnProps {
  /** What `useDataTable` returns: the search it holds is the one of this field. */
  table?:
    | {
        readonly state: { readonly search: string };
        setSearch: (search: string) => void;
      }
    | undefined;
  /** What is searched for, when there is no `table` and you hold it yourself. */
  value?: string | undefined;
  /** What is searched for at the start, when nobody holds it. Default `""`. */
  defaultValue?: string | undefined;
  /** Called with what to search for: after `delay`, on Enter, or when the field is emptied. */
  onValueChange?: ((value: string) => void) | undefined;
  /** How long people have to stop typing until it searches, in milliseconds. `0` waits for Enter. Default `200`. */
  delay?: number | undefined;
  /** The name of the field. Default `"Search"`. */
  label?: string | undefined;
  /** What stands in the field while it is empty. Default: its name. */
  placeholder?: string | undefined;
  /** Shows only a button with a magnifier until it is pressed or something is searched for. Default `false`. */
  collapsible?: boolean | undefined;
  /** Default: the toolbar's. */
  size?: Size | undefined;
  /** Styles the element around the field. */
  className?: string | undefined;
}

export type DataTableSearchProps = DataTableSearchOwnProps &
  Omit<SearchFieldProps, keyof DataTableSearchOwnProps | "onSearch" | "aria-label">;

/**
 * Whether a field that can fold up is open. It folds when it is left, but not before a press has ended:
 * what was pressed would move away from under the pointer, and the click with it.
 */
function useUnfolded(root: { current: HTMLElement | null }, collapsible: boolean) {
  const [unfolded, setUnfolded] = useState(false);
  useEffect(() => {
    const box = root.current;
    if (!collapsible || !unfolded || !box) return;
    const page = box.ownerDocument;
    let pressed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const foldSoon = () => {
      clearTimeout(timer);
      if (pressed) return;
      timer = setTimeout(() => {
        // Another window takes the focus from the page, but not from the field in it.
        const { activeElement } = box.getRootNode() as Document | ShadowRoot;
        if (!box.contains(activeElement)) setUnfolded(false);
      });
    };
    const press = () => {
      pressed = true;
    };
    const release = () => {
      pressed = false;
      foldSoon();
    };
    page.addEventListener("pointerdown", press, true);
    page.addEventListener("pointerup", release, true);
    page.addEventListener("pointercancel", release, true);
    box.addEventListener("focusout", foldSoon);
    return () => {
      clearTimeout(timer);
      page.removeEventListener("pointerdown", press, true);
      page.removeEventListener("pointerup", release, true);
      page.removeEventListener("pointercancel", release, true);
      box.removeEventListener("focusout", foldSoon);
    };
  }, [root, collapsible, unfolded]);
  return [unfolded, setUnfolded] as const;
}

/** Searches a table. Each letter shows at once, and the table hears of them when people stop typing. */
export const DataTableSearch = forwardRef<HTMLInputElement, DataTableSearchProps>(
  function DataTableSearch(
    {
      table,
      value: valueProp,
      defaultValue = "",
      onValueChange,
      delay = 200,
      label = "Search",
      placeholder = label,
      collapsible = false,
      size: sizeProp,
      shortcut,
      className,
      onKeyDown,
      ...props
    },
    ref,
  ) {
    const toolbar = useContext(SizeContext);
    const size = sizeProp ?? toolbar;
    const [value, setValue] = useControllableState({
      value: table ? table.state.search : valueProp,
      defaultValue,
      onValueChange: (next: string) => {
        table?.setSearch(next);
        onValueChange?.(next);
      },
    });

    const [text, setText] = useState(value);
    /** What was sent and hasn't come back yet. An owner that takes its time, such as an address, brings old ones late. */
    const sent = useRef<string[]>([]);
    const known = useRef(value);
    useEffect(() => {
      // At the start nothing has changed, and somebody may have typed before a server's page woke up.
      if (known.current === value) return;
      known.current = value;
      const place = sent.current.indexOf(value);
      sent.current = place < 0 ? [] : sent.current.slice(place + 1);
      // Nobody typed this here. The owner wants it, such as nothing after "Clear all".
      if (place < 0) setText(value);
    }, [value]);
    const search = (query: string) => {
      if (query === (sent.current[sent.current.length - 1] ?? value)) return;
      sent.current.push(query);
      setValue(query);
    };

    const root = useRef<HTMLDivElement>(null);
    const [unfolded, setUnfolded] = useUnfolded(root, collapsible);
    const open = !collapsible || unfolded || text !== "";
    const field = useRef<HTMLInputElement>(null);
    const button = useRef<HTMLElement>(null);
    /** Where the focus goes once the one has made room for the other. */
    const next = useRef<"field" | "button" | null>(null);
    useIsomorphicLayoutEffect(() => {
      if (next.current === "field") focusInBar(field.current);
      if (next.current === "button") focusInBar(button.current);
      next.current = null;
    }, [open]);
    const unfold = () => {
      next.current = "field";
      setUnfolded(true);
    };
    // While the field is there, it listens itself.
    useHotkey(open || props.disabled ? null : (shortcut ?? null), unfold, { inDialogs: true });
    const fieldRef = useMergedRefs(field, ref);

    return (
      // biome-ignore lint/a11y/useSemanticElements: React 18 doesn't know <search> where the browser doesn't
      <div
        ref={root}
        role="search"
        data-slot="data-table-search"
        data-open={collapsible && open ? "" : undefined}
        // Emptied, it stays open as long as the focus is in it.
        onFocus={collapsible && open ? () => setUnfolded(true) : undefined}
        className={cn(
          "min-w-0",
          open
            ? // A line of its own while the bar is narrow, but for a single button after it that fits beside it.
              "grow basis-full has-[+:is([data-single],[data-slot=data-table-refresh],button):last-child]:basis-40 @xl/data-table-toolbar:max-w-80 @xl/data-table-toolbar:basis-50"
            : "flex-none",
          className,
        )}
      >
        {open ? (
          <SearchField
            {...props}
            ref={fieldRef}
            size={size}
            shortcut={shortcut}
            aria-label={label}
            placeholder={placeholder}
            delay={delay}
            value={text}
            onValueChange={setText}
            onSearch={search}
            onKeyDown={(event) => {
              onKeyDown?.(event);
              if (!collapsible || event.key !== "Escape" || text !== "") return;
              if (event.nativeEvent.isComposing || event.defaultPrevented) return;
              // Not for the dialog around it, which the next one closes.
              event.preventDefault();
              event.stopPropagation();
              next.current = "button";
              setUnfolded(false);
            }}
          />
        ) : (
          <IconButton
            ref={button}
            label={label}
            size={size}
            variant="outline"
            shortcut={shortcut}
            aria-expanded={false}
            disabled={props.disabled}
            onClick={unfold}
          >
            <SearchIcon aria-hidden="true" />
          </IconButton>
        )}
      </div>
    );
  },
);

// ---- The actions.

export interface DataTableActionsOwnProps {
  /**
   * The buttons. Those that have no room go into a menu, the last one first and a primary one last. Only
   * a Button, an IconButton, a link and what has an `onClick` can go there: a popover stays in the row.
   */
  children?: ReactNode | undefined;
  /** The most that are shown, however much room there is. The others are in the menu. */
  max?: number | undefined;
  /** The name of the button that opens the menu. Default `"More actions"`. */
  moreLabel?: string | undefined;
}

export type DataTableActionsProps = DataTableActionsOwnProps &
  Omit<PartProps<"div">, keyof DataTableActionsOwnProps>;

type ActionProps = Partial<Omit<ButtonProps, "size"> & Omit<IconButtonProps, "size">> & {
  size?: string | undefined;
};
type Action = ReactElement<ActionProps>;

const isButton = (child: Action) => [Button, IconButton].includes(typeOf(child) as typeof Button);

/** What names it in a menu. A button with only an icon has its name in a prop. */
function nameOf({ props }: Action): string | undefined {
  return props.label ?? (props.size?.startsWith("icon") ? props["aria-label"] : undefined);
}

/** Whether an item of a menu could do the same: not for what submits a form, or opens something of its own. */
function isFoldable(child: ReactNode): child is Action {
  if (!isValidElement<ActionProps>(child)) return false;
  const { props } = child;
  if (props.type === "submit" || props.type === "reset") return false;
  if (props.render !== undefined && !isLink(props.render)) return false;
  const does = isButton(child) || isLink(child) || typeof props.onClick === "function";
  return does && Boolean(props.children || nameOf(child));
}

/** Says in the menu what the button says in the row, with its state. */
function FoldedAction({ action }: { action: Action }) {
  const { children, disabled, loading, variant, render } = action.props;
  // Their events differ in nothing but the element.
  const onClick = action.props.onClick as (() => void) | undefined;
  if (isLink(render) || isLink(action)) {
    // A link that was made to look like a button must not look like one in the menu.
    const link = isLink(render) ? render : cloneElement(action, { className: undefined });
    return (
      <MenuLinkItem render={link} onClick={isLink(render) ? onClick : undefined}>
        {children}
        {nameOf(action)}
      </MenuLinkItem>
    );
  }
  return (
    <MenuItem
      variant={variant === "destructive" ? "destructive" : "default"}
      disabled={Boolean(disabled || loading)}
      aria-busy={loading || undefined}
      // The spinner stands in the place of the icon, as it does in the button.
      className={loading ? "[&>svg:where(:not(:first-of-type))]:hidden" : undefined}
      onClick={onClick}
    >
      {loading && (
        <LoaderCircleIcon
          aria-hidden="true"
          data-slot="data-table-actions-spinner"
          className="animate-spin motion-reduce:animate-none"
        />
      )}
      {children}
      {nameOf(action)}
    </MenuItem>
  );
}

/** The buttons at the end of the bar. Those that have no room are in a menu, with their state. */
export const DataTableActions = forwardRef<HTMLDivElement, DataTableActionsProps>(
  function DataTableActions({ children, max, moreLabel = "More actions", ...props }, ref) {
    const size = useContext(SizeContext);
    const all = Children.toArray(children).map((child) => {
      // As high as the rest of the bar, unless it says otherwise.
      const plain = isValidElement<ActionProps>(child) && isButton(child) && !child.props.size;
      return plain ? cloneElement(child, { size }) : child;
    });
    /** What goes first has the lowest. */
    const rankOf = (child: ReactNode) => {
      if (!isFoldable(child)) return Number.POSITIVE_INFINITY;
      const { variant = typeOf(child) === Button ? "default" : undefined } = child.props;
      return isButton(child) && variant === "default" ? 1 : 0;
    };
    const keep = Math.max(0, max ?? all.length);
    const kept = new Set(
      [...all]
        .sort((a, b) => (rankOf(a) < rankOf(b) ? 1 : rankOf(a) > rankOf(b) ? -1 : 0))
        .slice(0, keep),
    );
    const row = all.filter((child) => kept.has(child) || !isFoldable(child));
    /** Some are in the menu however wide the bar is, so its button never goes. */
    const always = row.length < all.length;
    const single = all.length === 1 && !always;
    const {
      ref: rowRef,
      itemRef,
      moreRef,
      hidden,
    } = useOverflowItems({
      count: row.length,
      // A menu for one button would take as much room as the button.
      priority: (index) => (single ? Number.POSITIVE_INFINITY : rankOf(row[index])),
      reserve: always ? 0 : undefined,
    });
    const hydrated = useHydrated();

    const folded = all.filter((child) => !row.includes(child) || hidden.has(row.indexOf(child)));
    const more = folded.length > 0 && (
      <div
        ref={always ? undefined : moreRef}
        data-slot="data-table-actions-more"
        className="flex-none"
      >
        <Menu>
          <MenuTrigger
            render={
              <IconButton label={moreLabel} size={size} variant="outline">
                <EllipsisIcon aria-hidden="true" />
              </IconButton>
            }
          />
          <MenuContent align="end">
            {folded.map(
              (child) => isFoldable(child) && <FoldedAction key={child.key} action={child} />,
            )}
          </MenuContent>
        </Menu>
      </div>
    );
    return usePart(
      "div",
      "data-table-actions",
      cn(
        "flex items-center justify-end gap-2",
        single ? "ms-auto max-w-full flex-none" : "min-w-11 flex-[3_1_0%]",
      ),
      {
        ...props,
        children: (
          <>
            <div
              ref={rowRef}
              data-slot="data-table-actions-row"
              className={cn(
                "relative flex min-w-0 flex-1 items-center justify-end gap-2 [overflow-clip-margin:6px] noscript:flex-wrap noscript:overflow-visible",
                // What sticks out for a frame must not make the page scroll. Six pixels are left for the
                // ring of what has the focus, in the browsers that can.
                hydrated ? "supports-[overflow-clip-margin:6px]:overflow-clip" : "overflow-clip",
              )}
            >
              {row.map((child, index) => (
                <div
                  key={isValidElement(child) ? child.key : `text ${index}`}
                  ref={itemRef(index)}
                  data-slot="data-table-actions-item"
                  className="flex-none empty:hidden"
                >
                  {child}
                </div>
              ))}
              {!always && more}
            </div>
            {always && more}
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
      { "data-single": single ? "" : undefined },
    );
  },
);

// ---- Loading again.

export interface DataTableRefreshOwnProps {
  /** Loads the rows again. Until the promise that it returns has settled, the button spins. */
  onRefresh: () => void | Promise<void>;
  /** Whether they are loading now, when something else knows it. Default `false`. */
  refreshing?: boolean | undefined;
  /** When the rows were loaded. It stands beside the button while the bar is wide. */
  updatedAt?: InstantLike | null | undefined;
  /** The name of the button. Default `"Refresh"`. */
  label?: string | undefined;
  /** The words around the time. Default: Updated 2 minutes ago. */
  updatedLabel?: ((time: ReactNode) => ReactNode) | undefined;
  /** What screen readers hear when the rows that people asked for are there. Default `"Refreshed"`. */
  refreshedLabel?: string | undefined;
  /** Styles the element around the time and the button. */
  className?: string | undefined;
}

export type DataTableRefreshProps = DataTableRefreshOwnProps &
  Omit<IconButtonProps, keyof DataTableRefreshOwnProps | "loading" | "children">;

const updated = (time: ReactNode) => <>Updated {time}</>;

/** Loads the rows of a table again, and says how old they are. The button keeps its place and the focus. */
export const DataTableRefresh = forwardRef<HTMLElement, DataTableRefreshProps>(
  function DataTableRefresh(
    {
      onRefresh,
      refreshing,
      updatedAt,
      label = "Refresh",
      updatedLabel = updated,
      refreshedLabel = "Refreshed",
      size: sizeProp,
      variant = "outline",
      className,
      onClick,
      ...props
    },
    ref,
  ) {
    const toolbar = useContext(SizeContext);
    const { announce, region } = useAnnounce();
    /** People asked for it. What a page loads by itself, every minute perhaps, isn't told. */
    const asked = useRef(false);
    const { run, pending } = useAsyncAction(async () => onRefresh(), {
      onSuccess: () => {
        if (refreshing === undefined) announce(refreshedLabel);
      },
      onError: (error) => {
        asked.current = false;
        announce("");
        // Nobody else hears of it: the promise was given to us.
        if (typeof reportError === "function") reportError(error);
        else console.error(error);
      },
    });
    useEffect(() => {
      if (refreshing !== false || !asked.current) return;
      asked.current = false;
      announce(refreshedLabel);
    }, [announce, refreshing, refreshedLabel]);

    return (
      <div
        data-slot="data-table-refresh"
        className={cn("flex flex-none items-center gap-2", className)}
      >
        {updatedAt != null && (
          <span
            data-slot="data-table-refresh-time"
            className="hidden whitespace-nowrap text-muted-foreground text-xs @3xl/data-table-toolbar:inline"
          >
            {updatedLabel(<RelativeTime value={updatedAt} />)}
          </span>
        )}
        <IconButton
          {...props}
          ref={ref}
          label={label}
          size={sizeProp ?? toolbar}
          variant={variant}
          loading={pending || refreshing === true}
          onClick={(event) => {
            onClick?.(event);
            if (event.defaultPrevented) return;
            asked.current = true;
            void run();
          }}
        >
          <RotateCwIcon aria-hidden="true" />
        </IconButton>
        {region}
      </div>
    );
  },
);
