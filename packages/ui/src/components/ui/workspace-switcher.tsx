"use client";

import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import { ChevronsUpDownIcon, LayoutGridIcon, PlusIcon } from "lucide-react";
import {
  Children,
  type ComponentPropsWithoutRef,
  createContext,
  type ForwardedRef,
  forwardRef,
  isValidElement,
  type MouseEvent,
  memo,
  type ReactElement,
  type ReactNode,
  useContext,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useOptimisticValue } from "../../hooks/use-optimistic-value.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useSteadyPending } from "../../hooks/use-steady-pending.js";
import { initialsOf } from "../../lib/avatar-initials.js";
import { changeDetails } from "../../lib/change-details.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { NavCollapsedContext } from "../../lib/nav-collapsed.js";
import { runsScript, withoutScript } from "../../lib/script-address.js";
import { hueClasses, hueFor } from "../../lib/text-hue.js";
import { isLink, typeOf, unwrapElement } from "../../lib/unwrap-element.js";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.js";
import {
  Combobox,
  ComboboxContent,
  type ComboboxContentProps,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxItem,
  type ComboboxItemProps,
  ComboboxList,
} from "./combobox.js";
import { ComboboxFooter, ComboboxSearch, ComboboxTrigger } from "./searchable-select.js";
import { Skeleton } from "./skeleton.js";
import { Spinner } from "./spinner.js";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip.js";

/** From so many entries on there is a search field, unless `search` says otherwise. */
const SEARCH_FROM = 8;

/** A team, a project, an account: whatever people switch between. */
export interface WorkspaceSwitcherEntry {
  /** What `onValueChange` gets. The colour behind the first letters comes from it too. */
  id: string;
  name: string;
  /** A short second line, such as the plan. It tells two of one name apart. */
  detail?: string | undefined;
  /** The address of a picture, or a mark of your own. Without it the first letters of the name show. */
  image?: ReactNode | undefined;
  /** Its page, for an app in which a workspace is an address. The entry is a link then. */
  href?: string | undefined;
  disabled?: boolean | undefined;
}

export interface WorkspaceSwitcherGroup<
  Entry extends WorkspaceSwitcherEntry = WorkspaceSwitcherEntry,
> {
  /** Its name, which no other group has. */
  label: string;
  items: readonly Entry[];
}

export type WorkspaceSwitcherChangeDetails<
  Entry extends WorkspaceSwitcherEntry = WorkspaceSwitcherEntry,
> = BaseCombobox.Root.ChangeEventDetails & {
  /** The whole entry that was chosen. */
  item: Entry;
};

export interface WorkspaceSwitcherLabels {
  /** What is switched. It names the button and its panel. Default "Workspace". */
  trigger: string;
  /** Shows while none is chosen. Default "Choose a workspace". */
  placeholder: string;
  /** The search field. Default "Search". */
  search: string;
  /** Shows when there is no entry, or none that fits what was typed. Default "Nothing found". */
  empty: string;
  /** What screen readers hear once people stop typing. Default `(count) => "5 results"`. */
  results: (count: number) => string;
}

const words: WorkspaceSwitcherLabels = {
  trigger: "Workspace",
  placeholder: "Choose a workspace",
  search: "Search",
  empty: "Nothing found",
  results: (count) => `${count} ${count === 1 ? "result" : "results"}`,
};

export interface WorkspaceSwitcherProps<
  Entry extends WorkspaceSwitcherEntry = WorkspaceSwitcherEntry,
> {
  /** The entries, or groups of them. */
  items: readonly Entry[] | readonly WorkspaceSwitcherGroup<Entry>[];
  /** The id of the one people are in, or `null`. */
  value?: string | null | undefined;
  /** The one at first, when the switcher keeps the value by itself. Default `null`. */
  defaultValue?: string | null | undefined;
  /**
   * Called with the id somebody chose, and `details.item`. Return a promise, and the new name shows
   * with a spinner until it settles. If it is rejected, the former name comes back.
   */
  onValueChange?:
    | ((value: string, details: WorkspaceSwitcherChangeDetails<Entry>) => void | Promise<void>)
    | undefined;
  /** Runs with what `onValueChange` was rejected with. Without this handler it goes to the console. */
  onError?: ((error: unknown) => void) | undefined;
  /**
   * Whether the app is on its way to another one, such as `isPending` of the `useTransition` that
   * goes there: the one that was chosen shows with a spinner meanwhile. Default `false`.
   */
  switching?: boolean | undefined;
  /**
   * The entries are still on their way: a skeleton of the same size stands in, until the current one
   * is among `items`. Default `false`.
   */
  loading?: boolean | undefined;
  /**
   * The search field: "auto" has it from eight entries on. Below that, letters that are typed bring
   * it up. Default "auto".
   */
  search?: "auto" | boolean | undefined;
  /** Shows the picture only, with the name in a tooltip. Default: what the Sidebar around it says, or false. */
  collapsed?: boolean | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  onOpenChange?:
    | ((open: boolean, details: BaseCombobox.Root.ChangeEventDetails) => void)
    | undefined;
  /** The words it writes itself. */
  labels?: Partial<WorkspaceSwitcherLabels> | undefined;
  /** A `WorkspaceSwitcherTrigger` and a `WorkspaceSwitcherContent`. */
  children?: ReactNode | undefined;
}

interface Switcher {
  items: readonly WorkspaceSwitcherEntry[] | readonly WorkspaceSwitcherGroup[];
  /** The one to show: the current one, or the one that people are on the way to. */
  shown: WorkspaceSwitcherEntry | null;
  /** On the way to another one. */
  busy: boolean;
  waiting: boolean;
  /** One entry and nothing to do besides: there is nothing to open. */
  alone: boolean;
  collapsed: boolean;
  open: boolean;
  /** Whether the search field is in sight. */
  searchable: boolean;
  labels: WorkspaceSwitcherLabels;
}
const SwitcherContext = createContext<Switcher | null>(null);

/** Apart from the rest and always the same, so that nothing draws the entries again. */
interface Actions {
  /** Says whether the page has kept the switcher where it is, by `details.cancel()`. */
  choose: (item: WorkspaceSwitcherEntry, event: Event) => boolean;
  close: (event: Event) => void;
}
const ActionsContext = createContext<Actions | null>(null);

function usePartOf<T>(context: T | null, part: string): T {
  if (!context) throw new Error(`${part} goes inside a <WorkspaceSwitcher>.`);
  return context;
}

const drawItem = (item: WorkspaceSwitcherEntry) => <WorkspaceSwitcherItem item={item} />;

const isGroup = (
  item: WorkspaceSwitcherEntry | WorkspaceSwitcherGroup,
): item is WorkspaceSwitcherGroup => "items" in item;

const isPromise = (answer: unknown): answer is Promise<unknown> =>
  typeof (answer as Promise<unknown> | undefined)?.then === "function";

const idOf = (item: WorkspaceSwitcherEntry) => item.id;
const nameOf = (item: WorkspaceSwitcherEntry) => item.name;
const textOf = (item: WorkspaceSwitcherEntry) => `${item.name} ${item.detail ?? ""}`;
const isSame = (a: WorkspaceSwitcherEntry, b: WorkspaceSwitcherEntry) => a.id === b.id;

/** Whether the panel holds more than the entries. Nobody knows while it is in a part of the caller's own. */
function hasActions(children: ReactNode): boolean {
  let actions = true;
  Children.forEach(children, (child) => {
    const part = unwrapElement(child);
    if (!isValidElement<WorkspaceSwitcherContentProps>(part)) return;
    if (typeOf(part) !== WorkspaceSwitcherContent) return;
    actions = Children.toArray(part.props.children).length > 0;
  });
  return actions;
}

/**
 * Shows the team, the project or the account one is in, and switches to another. Put a
 * `WorkspaceSwitcherTrigger` and a `WorkspaceSwitcherContent` in it.
 */
export function WorkspaceSwitcher<Entry extends WorkspaceSwitcherEntry = WorkspaceSwitcherEntry>({
  items,
  value,
  defaultValue = null,
  onValueChange,
  onError,
  switching = false,
  loading = false,
  search = "auto",
  collapsed: ownCollapsed,
  disabled = false,
  open,
  defaultOpen = false,
  onOpenChange,
  labels: ownLabels,
  children,
}: WorkspaceSwitcherProps<Entry>): ReactElement {
  type Details = BaseCombobox.Root.ChangeEventDetails;
  const collapsed = useContext(NavCollapsedContext);
  const entries = useMemo(
    () =>
      (items as readonly (Entry | WorkspaceSwitcherGroup<Entry>)[]).flatMap((item) =>
        isGroup(item) ? (item.items as readonly Entry[]) : [item],
      ),
    [items],
  );

  const [ownValue, setOwnValue] = useState(defaultValue);
  const saved = value === undefined ? ownValue : value;
  const press = useRef<{ item: Entry; details: Details } | undefined>(undefined);
  // The one chosen last, while the app is on its way there. Arriving, or giving up, ends it.
  const [heading, setHeading] = useState<string | null>(null);
  const giveUp = (id: string) => setHeading((last) => (last === id ? null : last));
  const optimistic = useOptimisticValue<string | null>({
    value: saved,
    onCommit(id) {
      if (id === null || !press.current) return { value: saved };
      const { item, details } = press.current;
      const answer: unknown = onValueChange?.(id, Object.assign(details, { item }));
      if (details.isCanceled) {
        giveUp(id);
        return { value: saved };
      }
      if (isPromise(answer)) {
        return answer.then(
          () => setOwnValue(id),
          (error: unknown) => {
            giveUp(id);
            if (onError) onError(error);
            else console.error(error);
            throw error;
          },
        );
      }
      setOwnValue(id);
      // The page has the last word at once: without a promise there is nothing to wait for.
      return value === undefined ? undefined : { value: saved };
    },
  });

  const [before, setBefore] = useState({ saved, switching });
  if (before.saved !== saved || before.switching !== switching) {
    setBefore({ saved, switching });
    if (before.saved !== saved || !switching) setHeading(null);
  }
  const shownId = switching && heading !== null ? heading : optimistic.value;
  const shown = entries.find((item) => item.id === shownId) ?? null;

  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const waiting = loading && !shown;
  const alone = !waiting && !!shown && entries.length === 1 && !hasActions(children);
  const isOpen = (open ?? ownOpen) && !waiting && !alone;
  const changeOpen = (next: boolean, details: Details) => {
    onOpenChange?.(next, details);
    if (!details.isCanceled) setOwnOpen(next);
  };

  const change = (item: Entry | null, details: Details) => {
    // The same one again only closes the panel.
    if (!item || item.id === shownId) return;
    press.current = { item, details };
    setHeading(item.id);
    optimistic.set(item.id);
  };
  const choose = useStableCallback((item: WorkspaceSwitcherEntry, event: Event) => {
    const details = changeDetails<Details>("item-press", event);
    change(item as Entry, details);
    return details.isCanceled;
  });
  const close = useStableCallback((event: Event) =>
    changeOpen(false, changeDetails<Details>("close-press", event)),
  );
  const actions = useMemo<Actions>(() => ({ choose, close }), [choose, close]);

  const [typed, setTyped] = useState("");
  const wanted = search === "auto" ? entries.length >= SEARCH_FROM || typed !== "" : search;
  const { contains } = BaseCombobox.useFilter({ multiple: true });
  const switcher: Switcher = {
    items,
    shown,
    busy: switching || optimistic.pending,
    waiting,
    alone,
    collapsed: ownCollapsed ?? collapsed,
    open: isOpen,
    searchable: wanted,
    labels: { ...words, ...ownLabels },
  };

  return (
    <SwitcherContext.Provider value={switcher}>
      <ActionsContext.Provider value={actions}>
        <Combobox<Entry>
          items={items as readonly Entry[]}
          value={shown}
          onValueChange={change}
          isItemEqualToValue={isSame}
          itemToStringLabel={nameOf}
          // Or a hidden field would hold the whole entry, its picture too.
          itemToStringValue={idOf}
          filter={(item, query) => contains(item, query, textOf)}
          onInputValueChange={setTyped}
          // Without a search field letters do nothing, or entries would go away and nobody knew why.
          {...(search === false && { inputValue: "" })}
          disabled={disabled}
          open={isOpen}
          onOpenChange={changeOpen}
        >
          {children}
        </Combobox>
      </ActionsContext.Provider>
    </SwitcherContext.Provider>
  );
}

/** The picture of an entry. It says nothing that the name beside it doesn't. */
function Picture({
  item,
  size,
  className,
}: {
  item: WorkspaceSwitcherEntry | null;
  size: "xs" | "sm" | "md";
  className?: string | undefined;
}) {
  const image = item?.image;
  const own = image != null && typeof image !== "string" && typeof image !== "boolean";
  return (
    <Avatar size={size} shape="square" aria-hidden="true" className={className}>
      {typeof image === "string" && image !== "" ? <AvatarImage src={image} alt="" /> : null}
      <AvatarFallback
        className={cn(
          own || !item
            ? "text-foreground [&>:is(img,picture)]:size-full [&>img]:object-cover [&>svg]:size-[60%]"
            : hueClasses[hueFor(item.id)].soft,
        )}
      >
        {own ? image : (item && initialsOf(item.name)) || <LayoutGridIcon />}
      </AvatarFallback>
    </Avatar>
  );
}

export interface WorkspaceSwitcherTriggerOwnProps {
  /**
   * "row" fills the width of a sidebar and has a fill under the mouse, "outline" is a box as wide as
   * its text, and "plain" text without a box, for a top bar. Default "row".
   */
  variant?: "row" | "outline" | "plain" | undefined;
  /** The smallest height: sm 36px with everything in one line, md 48px, lg 56px. Default "md". */
  size?: "sm" | "md" | "lg" | undefined;
}

export type WorkspaceSwitcherTriggerProps = WorkspaceSwitcherTriggerOwnProps &
  Omit<ComponentPropsWithoutRef<"button">, "children" | "disabled">;

const variantClasses = {
  row: "w-full",
  outline: "w-fit max-w-full border border-input bg-background",
  plain: "w-fit max-w-full",
};

const pressClasses = {
  base: [
    "cursor-(--glowyx-cursor-action,pointer) transition-[color,background-color,box-shadow] duration-150 motion-reduce:transition-none",
    "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-inset focus-visible:ring-ring",
    "data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50 forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:opacity-100",
  ].join(" "),
  row: "not-data-disabled:hover:bg-muted data-popup-open:bg-muted",
  outline: "not-data-disabled:hover:bg-muted data-popup-open:bg-muted",
  plain:
    "not-data-disabled:hover:[&_[data-slot=workspace-switcher-arrow]]:text-foreground data-popup-open:[&_[data-slot=workspace-switcher-arrow]]:text-foreground",
};

const sizes = {
  sm: {
    box: "min-h-9 gap-2 px-2 py-1 pointer-coarse:min-h-11",
    text: "flex-row items-baseline gap-x-2",
    name: "text-sm/5",
    detail: "shrink-4 text-xs/5",
    picture: "xs",
    square: "size-6",
  },
  md: {
    box: "min-h-12 gap-2.5 px-1.5 py-1",
    text: "flex-col items-start",
    name: "text-sm/5",
    detail: "text-xs/4",
    picture: "sm",
    square: "size-8",
  },
  lg: {
    box: "min-h-14 gap-3 px-2 py-1",
    text: "flex-col items-start",
    name: "text-base/6",
    detail: "text-sm/5",
    picture: "md",
    square: "size-10",
  },
} as const;

/**
 * Shows the current entry and opens the panel. With a single entry and no actions it is plain text,
 * since there is nothing to open.
 */
export const WorkspaceSwitcherTrigger = forwardRef<
  HTMLButtonElement,
  WorkspaceSwitcherTriggerProps
>(function WorkspaceSwitcherTrigger({ variant = "row", size = "md", className, ...props }, ref) {
  const switcher = usePartOf(useContext(SwitcherContext), "WorkspaceSwitcherTrigger");
  const { shown, busy, waiting, alone, collapsed, open, labels } = switcher;
  const spins = useSteadyPending(busy);
  const hintId = useId();
  const look = sizes[size];
  const classes = cn(
    "relative box-border flex min-w-0 items-center rounded-md text-start text-foreground",
    look.box,
    variantClasses[variant],
    collapsed &&
      "size-[calc(var(--glowyx-sidebar-icons,3.25rem)-1rem)] min-h-0 shrink-0 justify-center p-0 pointer-coarse:min-h-0",
    !waiting && !alone && [pressClasses.base, pressClasses[variant]],
    className,
  );
  const own = {
    "data-slot": "workspace-switcher-trigger",
    "data-variant": variant,
    "data-size": size,
    "data-collapsed": collapsed ? "" : undefined,
    "aria-label": labels.trigger,
  };

  const spinner = <Spinner decorative />;
  const inside = waiting ? (
    <>
      <Skeleton className={cn("shrink-0 rounded-[25%]", look.square, collapsed && "size-8")} />
      {!collapsed && (
        <span
          data-slot="workspace-switcher-text"
          className={cn("flex w-40 min-w-0 max-w-full gap-1.5", look.text)}
        >
          <Skeleton className="h-3.5 w-3/5" />
          <Skeleton className="h-3 w-2/5" />
        </span>
      )}
    </>
  ) : (
    <>
      <Picture
        item={shown}
        size={collapsed && size !== "sm" ? "sm" : look.picture}
        className={cn(collapsed && spins && "opacity-30")}
      />
      <span
        data-slot="workspace-switcher-text"
        className={cn("flex min-w-0 flex-1", look.text, collapsed && "sr-only")}
      >
        {shown ? (
          <>
            <span
              data-slot="workspace-switcher-name"
              dir="auto"
              className={cn("block max-w-full truncate font-medium", look.name)}
            >
              {shown.name}
            </span>{" "}
            {shown.detail && (
              <span
                data-slot="workspace-switcher-detail"
                dir="auto"
                className={cn("block max-w-full truncate text-muted-foreground", look.detail)}
              >
                {shown.detail}
              </span>
            )}
          </>
        ) : (
          // Not the value, so it is read as the button's description only.
          <span
            data-slot="workspace-switcher-placeholder"
            aria-hidden="true"
            id={hintId}
            className={cn("block max-w-full truncate text-muted-foreground", look.name)}
          >
            {labels.placeholder}
          </span>
        )}
      </span>
      {collapsed
        ? spins && (
            <span
              data-slot="workspace-switcher-arrow"
              className="absolute inset-0 flex items-center justify-center"
            >
              {spinner}
            </span>
          )
        : !alone && (
            <span
              data-slot="workspace-switcher-arrow"
              className="flex size-4 shrink-0 items-center justify-center text-muted-foreground transition-colors duration-150 motion-reduce:transition-none [&>svg]:size-4"
            >
              {spins ? spinner : <ChevronsUpDownIcon aria-hidden="true" />}
            </span>
          )}
    </>
  );

  const text = usePart(
    "div",
    "workspace-switcher-trigger",
    classes,
    { ...own, ...props, children: inside } as PartProps<"div">,
    ref as ForwardedRef<HTMLElement>,
    {
      role: "group",
      "aria-busy": waiting || undefined,
      title: collapsed ? shown?.name : undefined,
    },
  );
  if (waiting || alone) return text;

  return (
    // Always there, so that the button is the same one when the sidebar folds, and keeps the focus.
    <Tooltip disabled={!collapsed || open}>
      <TooltipTrigger
        data-slot={undefined}
        render={
          <ComboboxTrigger
            {...own}
            aria-busy={busy || undefined}
            aria-describedby={shown ? undefined : hintId}
            {...props}
            ref={ref}
            render={<button type="button" />}
            className={classes}
          >
            {inside}
          </ComboboxTrigger>
        }
      />
      <TooltipContent side="inline-end">{shown?.name ?? labels.placeholder}</TooltipContent>
    </Tooltip>
  );
});

export interface WorkspaceSwitcherContentOwnProps<
  Entry extends WorkspaceSwitcherEntry = WorkspaceSwitcherEntry,
> {
  /**
   * Draws an entry, for a router's link or something at the end of the row. Return a
   * `WorkspaceSwitcherItem` with the entry as its `item`.
   */
  renderItem?: ((item: Entry) => ReactElement) | undefined;
  /** What stands below the entries: `WorkspaceSwitcherAction`s. */
  children?: ReactNode | undefined;
}

export type WorkspaceSwitcherContentProps<
  Entry extends WorkspaceSwitcherEntry = WorkspaceSwitcherEntry,
> = WorkspaceSwitcherContentOwnProps<Entry> &
  Omit<ComboboxContentProps, keyof WorkspaceSwitcherContentOwnProps>;

/** The field is there with few entries too, out of sight: it has the focus, and letters bring it up. */
const unseen =
  "absolute m-0 h-px w-px gap-0 overflow-hidden border-0 p-0 [clip-path:inset(50%)] pointer-coarse:h-px";

/** The panel: a search, the entries, and below them the actions. In a folded sidebar it opens beside it. */
export const WorkspaceSwitcherContent = forwardRef<HTMLDivElement, WorkspaceSwitcherContentProps>(
  function WorkspaceSwitcherContent({ renderItem = drawItem, children, className, ...props }, ref) {
    const switcher = usePartOf(useContext(SwitcherContext), "WorkspaceSwitcherContent");
    const { items, collapsed, searchable, labels } = switcher;
    const grouped = items.length > 0 && items.every(isGroup);
    const actions = Children.toArray(children);
    const draw = (item: WorkspaceSwitcherEntry) => (
      <Row key={item.id} item={item} renderItem={renderItem} />
    );
    return (
      <ComboboxContent
        ref={ref}
        aria-label={labels.trigger}
        side={collapsed ? "inline-end" : "bottom"}
        align="start"
        {...props}
        className={mergeClassName(
          // Before it has its place it lies in the corner of the page, where the button often is. The
          // pointer would mark an entry there and leave it again, and no entry would be marked then.
          "min-w-[min(var(--glowyx-workspace-switcher-width,16rem),var(--available-width))] data-starting-style:pointer-events-none",
          className,
        )}
      >
        <ComboboxSearch
          placeholder={labels.search}
          resultsLabel={labels.results}
          className={cn(!searchable && unseen)}
        />
        <ComboboxEmpty>{labels.empty}</ComboboxEmpty>
        <ComboboxList aria-label={labels.trigger}>
          {grouped
            ? (group: WorkspaceSwitcherGroup) => (
                <ComboboxGroup key={group.label} items={group.items}>
                  <ComboboxGroupLabel>{group.label}</ComboboxGroupLabel>
                  <BaseCombobox.Collection>{draw}</BaseCombobox.Collection>
                </ComboboxGroup>
              )
            : draw}
        </ComboboxList>
        {actions.length > 0 && <ComboboxFooter>{children}</ComboboxFooter>}
      </ComboboxContent>
    );
  },
) as <Entry extends WorkspaceSwitcherEntry = WorkspaceSwitcherEntry>(
  props: WorkspaceSwitcherContentProps<Entry> & { ref?: ForwardedRef<HTMLDivElement> },
) => ReactElement;

/** Remembers what it drew, so that a letter in the search doesn't draw a thousand entries again. */
const Row = memo(function Row({
  item,
  renderItem,
}: {
  item: WorkspaceSwitcherEntry;
  renderItem: (item: WorkspaceSwitcherEntry) => ReactElement;
}) {
  return renderItem(item);
});

export interface WorkspaceSwitcherItemOwnProps {
  /** The entry, as `renderItem` gets it. */
  item: WorkspaceSwitcherEntry;
  /** What stands at the end of the row, such as a Badge. */
  children?: ReactNode | undefined;
}

export type WorkspaceSwitcherItemProps = WorkspaceSwitcherItemOwnProps &
  Omit<ComboboxItemProps, keyof WorkspaceSwitcherItemOwnProps | "value" | "index">;

/** An entry of the panel. With an `href` it is a link, which also opens in a new tab. */
export const WorkspaceSwitcherItem = forwardRef<HTMLDivElement, WorkspaceSwitcherItemProps>(
  function WorkspaceSwitcherItem({ item, className, children, render: asked, ...props }, ref) {
    const { choose, close } = usePartOf(useContext(ActionsContext), "WorkspaceSwitcherItem");
    // An entry whose address runs a script is no link, a router's neither: it is only chosen.
    const href = runsScript(item.href) ? undefined : item.href;
    const render = withoutScript({ render: asked }).render === asked ? asked : undefined;
    const linked = href !== undefined || isLink(render);
    const pressed = useRef(false);
    const link = {
      href,
      // The arrow keys lead through the entries, from the search field.
      tabIndex: -1,
      draggable: false,
      onMouseDown: () => {
        pressed.current = true;
      },
      // Pressed on the button, let go here: a press for an entry, but no click for a link.
      onMouseUp(event: MouseEvent<HTMLElement>) {
        const began = pressed.current;
        pressed.current = false;
        if (began || event.button !== 0) return;
        if (event.currentTarget.hasAttribute("data-highlighted")) event.currentTarget.click();
      },
      onClick(event: MouseEvent<HTMLElement> & { preventBaseUIHandler?: () => void }) {
        // It would close the panel a second time, or for another tab, where the address begins with "#".
        event.preventBaseUIHandler?.();
        // Another tab: this page stays where it is.
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        // Told to stay, it doesn't go to the address either.
        if (choose(item, event.nativeEvent)) event.preventDefault();
        else close(event.nativeEvent);
      },
    };
    // biome-ignore lint/a11y/useAnchorContent: the entry puts its name in it
    const anchor = <a href={href} />;
    const works = linked && !item.disabled;
    // Out of use it is no link, a router's neither: Enter would follow it.
    const drawn = works ? (render ?? anchor) : isLink(render) ? undefined : render;
    const given = props as ComponentPropsWithoutRef<"div">;
    const own = works
      ? // eslint-disable-next-line -- the handlers read the ref, and not the render
        mergeProps<"div">(link as ComponentPropsWithoutRef<"div">, given)
      : given;
    return (
      <ComboboxItem
        ref={ref}
        data-slot="workspace-switcher-item"
        value={item}
        disabled={item.disabled ?? false}
        {...own}
        render={drawn}
        className={mergeClassName(
          cn("pointer-coarse:min-h-11", linked && "text-inherit no-underline"),
          className,
        )}
      >
        <Picture item={item} size="xs" />
        {/* In a column, a name of the other direction still begins beside its picture. */}
        <span
          data-slot="workspace-switcher-item-text"
          className="flex min-w-0 flex-1 flex-col items-start"
        >
          <span data-slot="workspace-switcher-item-name" dir="auto" className="block max-w-full">
            {item.name}
          </span>{" "}
          {item.detail && (
            <span
              data-slot="workspace-switcher-item-detail"
              dir="auto"
              className="block max-w-full text-muted-foreground text-xs"
            >
              {item.detail}
            </span>
          )}
        </span>
        {children}
      </ComboboxItem>
    );
  },
);

export interface WorkspaceSwitcherActionOwnProps {
  /** Default a plus. `null` for none. */
  icon?: ReactNode | undefined;
  /** Makes it a link. */
  href?: string | undefined;
  /** Whether a press closes the panel. Default `true`. */
  closeOnClick?: boolean | undefined;
}

export type WorkspaceSwitcherActionProps = WorkspaceSwitcherActionOwnProps & PartProps<"button">;

/** Something to do below the entries, such as "New team". A button, or a link with `href`. */
export const WorkspaceSwitcherAction = forwardRef<HTMLElement, WorkspaceSwitcherActionProps>(
  function WorkspaceSwitcherAction(
    { icon = <PlusIcon />, href, closeOnClick = true, onClick, children, ...props },
    ref,
  ) {
    const { close } = usePartOf(useContext(ActionsContext), "WorkspaceSwitcherAction");
    const own = href === undefined ? { type: "button" } : { href };
    return usePart(
      (href === undefined ? "button" : "a") as "button",
      "workspace-switcher-action",
      cn(
        "flex w-full min-w-0 cursor-(--glowyx-cursor-action,pointer) items-center gap-2 px-2 py-(--glowyx-pad-item,--spacing(1.5)) text-start text-foreground text-sm no-underline wrap-anywhere pointer-coarse:min-h-11",
        "rounded-(--glowyx-radius-item,max(0px,var(--glowyx-radius-popup,--theme(--radius-sm)_+_var(--glowyx-pad-popup,--spacing(1)))_-_var(--glowyx-pad-popup,--spacing(1))))",
        "transition-[color,background-color,box-shadow] duration-150 hover:bg-muted motion-reduce:transition-none",
        "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-inset focus-visible:ring-ring",
        "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) disabled:opacity-50 forced-colors:disabled:text-[GrayText] forced-colors:disabled:opacity-100",
      ),
      {
        ...props,
        onClick(event) {
          onClick?.(event);
          if (closeOnClick) close(event.nativeEvent);
        },
        children: (
          <>
            {icon != null && typeof icon !== "boolean" && (
              <span
                aria-hidden="true"
                data-slot="workspace-switcher-action-icon"
                className="flex size-6 shrink-0 items-center justify-center rounded-[25%] border border-input border-dashed text-muted-foreground [&_svg]:size-3.5"
              >
                {icon}
              </span>
            )}
            <span data-slot="workspace-switcher-action-text" className="min-w-0 flex-1">
              {children}
            </span>
          </>
        ),
      },
      ref,
      own,
    );
  },
);
