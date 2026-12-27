"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { cn } from "cn";
import { ChevronDown, Ellipsis, Lock } from "lucide-react";
import {
  forwardRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type SyntheticEvent,
  useCallback,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { type UseRememberedOptions, useRemembered } from "../../hooks/use-remembered.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import type { DataTableState } from "../../lib/table-model.js";
import { Button } from "./button.js";
import { ConfirmDialog } from "./confirm.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Input } from "./input.js";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "./menu.js";
import { OverflowList } from "./overflow-list.js";
import { Popover, PopoverContent, PopoverTitle } from "./popover.js";

/** The parts of a table's state that a view can hold. The page and the selection never belong to one. */
export type TableViewSlice =
  "search" | "filters" | "sort" | "hidden" | "order" | "pinned" | "widths" | "pageSize";

/** A named way to look at a table. */
export interface TableView {
  id: string;
  /** Two views may have the same. */
  name: string;
  icon?: ReactNode | undefined;
  /**
   * What the view sets. What it doesn't name stays as it is, so a view that shows everything says
   * `filters: []` and not nothing.
   */
  state: Partial<DataTableState>;
  /** Nobody can change, rename or delete it. A changed one can still be saved as another. */
  locked?: boolean | undefined;
  /** How many rows it shows. */
  count?: number | undefined;
}

/** Every text that DataTableViews writes itself. */
export interface DataTableViewsLabels {
  /** Names the views together. Default "Views". */
  views: string;
  /** Read before the view's name on the button of `display="menu"`. Default "View:". */
  view: string;
  /** On the button for the views that don't fit. Default "3 more". */
  more: (count: number) => string;
  /** Said of a view that the table differs from. Default "changed". */
  changed: string;
  /** Said of a view that can't be changed. Default "locked". */
  locked: string;
  /** Names the button beside the current view. Default "Options for Late". */
  options: (name: string) => string;
  save: string;
  saveAs: string;
  undo: string;
  rename: string;
  moveEarlier: string;
  moveLater: string;
  delete: string;
  /** Asks before a view is deleted. Default "Delete “Late”?". */
  deleteTitle: (name: string) => string;
  /** Default "The rows of the table stay.". */
  deleteText: string;
  cancel: string;
  /** The title of the popover for a new view. Default "New view". */
  newView: string;
  /** The label of the field. Default "Name". */
  name: string;
  /** The button beside it. Default "Save". */
  submit: string;
  /** Said of an empty name. Default "Give it a name.". */
  nameMissing: string;
  /** Said when a handler fails without a message. Default "Something went wrong. Try again.". */
  failed: string;
}

const english: DataTableViewsLabels = {
  views: "Views",
  view: "View:",
  more: (count) => `${count} more`,
  changed: "changed",
  locked: "locked",
  options: (name) => `Options for ${name}`,
  save: "Save changes",
  saveAs: "Save as new",
  undo: "Undo changes",
  rename: "Rename",
  moveEarlier: "Move earlier",
  moveLater: "Move later",
  delete: "Delete",
  deleteTitle: (name) => `Delete “${name}”?`,
  deleteText: "The rows of the table stay.",
  cancel: "Cancel",
  newView: "New view",
  name: "Name",
  submit: "Save",
  nameMissing: "Give it a name.",
  failed: "Something went wrong. Try again.",
};

interface ColumnLike {
  id: string;
  columns?: readonly ColumnLike[] | undefined;
}

/** What DataTableViews needs of a table. What `useDataTable` returns has it. */
export interface ViewedTable {
  state: DataTableState;
  setState: (state: Partial<DataTableState>) => void;
  columns: readonly ColumnLike[];
}

export interface DataTableViewsOwnProps {
  /** What `useDataTable` returns. */
  table: ViewedTable;
  views: readonly TableView[];
  /** The id of the current view, when you hold it yourself. */
  value?: string | undefined;
  /** Default: the first view. The table isn't changed at first: begin it with the state of that view. */
  defaultValue?: string | undefined;
  onValueChange?: ((value: string) => void) | undefined;
  /**
   * Makes a view out of the table as it is. Return its id, or a promise of it, and it becomes the
   * current one. Without this handler nobody can make one, and so it is with the others.
   */
  onCreate?: // biome-ignore lint/suspicious/noConfusingVoidType: a handler that returns nothing fits too.
    | ((name: string, state: Partial<DataTableState>) => string | void | Promise<string | void>)
    | undefined;
  /** Gives a view another state. It gets the parts that the view has, as they are in the table. */
  onUpdate?: ((id: string, state: Partial<DataTableState>) => unknown) | undefined;
  onRename?: ((id: string, name: string) => unknown) | undefined;
  onDelete?: ((id: string) => unknown) | undefined;
  /** Called with the ids of all views in their new order. */
  onReorder?: ((ids: string[]) => unknown) | undefined;
  /**
   * The parts of the table that a new view holds. Default: the search, the filters, the sort, and
   * which columns there are, in which order and which are pinned.
   */
  slices?: readonly TableViewSlice[] | undefined;
  /** Side by side, or behind one button where there is little room or many views. Default `"tabs"`. */
  display?: "tabs" | "menu" | undefined;
  /** 32, 40 or 44px high, as Button. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The language of the counts. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The texts, for another language. */
  labels?: Partial<DataTableViewsLabels> | undefined;
}

export type DataTableViewsProps = DataTableViewsOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof DataTableViewsOwnProps | "children">;

// ---- What a view holds.

const isText = (value: unknown): value is string => typeof value === "string";
const isTexts = (value: unknown): boolean => Array.isArray(value) && value.every(isText);
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** What each part has to look like. Something stored by an older version of an app can hold anything. */
const fits: Record<TableViewSlice, (value: unknown) => boolean> = {
  search: isText,
  filters: (value) =>
    Array.isArray(value) &&
    value.every((each) => isRecord(each) && isText(each.field) && isText(each.operator)),
  sort: (value) =>
    Array.isArray(value) &&
    value.every(
      (each) =>
        isRecord(each) &&
        isText(each.column) &&
        (each.direction === "ascending" || each.direction === "descending"),
    ),
  hidden: isTexts,
  order: isTexts,
  pinned: (value) => isRecord(value) && isTexts(value.start) && isTexts(value.end),
  widths: (value) => isRecord(value) && Object.values(value).every(Number.isFinite),
  pageSize: (value) => value === "all" || (Number.isInteger(value) && (value as number) >= 1),
};
const allSlices = Object.keys(fits) as TableViewSlice[];
const usualSlices: readonly TableViewSlice[] = [
  "search",
  "filters",
  "sort",
  "hidden",
  "order",
  "pinned",
];

/** The parts of a state that are there and make sense, out of `slices`. */
function pick(state: unknown, slices: readonly TableViewSlice[] = allSlices) {
  const from = isRecord(state) ? state : {};
  const good = slices.filter((slice) => from[slice] !== undefined && fits[slice](from[slice]));
  return Object.fromEntries(good.map((slice) => [slice, from[slice]])) as Partial<DataTableState>;
}

const idsOf = (columns: readonly ColumnLike[]): string[] =>
  columns.flatMap((column) => (column.columns ? idsOf(column.columns) : [column.id]));

/** Two states that make the same table give the same text, whatever way people came to them. */
function textOf(state: Partial<DataTableState>, columns: readonly string[]): string {
  const { filters, hidden, order, widths } = state;
  const placed = order && [...new Set(order)].filter((id) => columns.includes(id));
  // A column that isn't named stands behind the one it follows by itself, as in the table.
  if (placed) {
    columns.forEach((id, i) => {
      if (!placed.includes(id))
        placed.splice(i ? placed.indexOf(columns[i - 1] ?? "") + 1 : 0, 0, id);
    });
  }
  return JSON.stringify([
    state.search,
    filters?.map(({ field, operator, value }) => [field, operator, value]),
    state.sort?.map(({ column, direction }) => [column, direction]),
    hidden && [...new Set(hidden)].sort(),
    placed,
    state.pinned && [state.pinned.start, state.pinned.end],
    widths && Object.entries(widths).sort(([a], [b]) => (a < b ? -1 : 1)),
    state.pageSize,
  ]);
}

/** The parts of the table that a view has a say in, as they are now. */
const nowOf = (table: ViewedTable, view: TableView) =>
  pick(table.state, Object.keys(pick(view.state)) as TableViewSlice[]);

// ---- The looks.

const heights = {
  sm: "h-(--glowyx-control-sm,--spacing(8)) gap-1.5 px-2 text-[0.8125rem]",
  md: "h-(--glowyx-control-md,--spacing(10)) gap-2 px-2.5 text-sm",
  lg: "h-(--glowyx-control-lg,--spacing(11)) gap-2 px-3 text-base",
};

/** Yellow alone is lost on white. */
const dotClasses =
  "size-2 shrink-0 rounded-full bg-[color-mix(in_oklab,--theme(--color-warning)_70%,--theme(--color-foreground))] [print-color-adjust:exact] forced-colors:bg-current forced-colors:forced-color-adjust-none";

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

const stop = (event: SyntheticEvent) => event.stopPropagation();

const messageOf = (error: unknown, fallback: string) =>
  error instanceof Error && error.message ? error.message : fallback;

const isPromise = (value: unknown): value is PromiseLike<unknown> =>
  typeof (value as PromiseLike<unknown> | null)?.then === "function";

interface Naming {
  /** The view that gets another name. Without it a new one is made. */
  view?: TableView | undefined;
  anchor: Element | null;
}

/**
 * The named views of a table: sets of filters, sorting and columns to come back to. When people change
 * the table, the current view says so, and they decide whether to save that, as this view or another.
 */
export const DataTableViews = forwardRef<HTMLDivElement, DataTableViewsProps>(
  function DataTableViews(
    {
      table,
      views,
      value,
      defaultValue,
      onValueChange,
      onCreate,
      onUpdate,
      onRename,
      onDelete,
      onReorder,
      slices = usualSlices,
      display = "tabs",
      size = "md",
      locale,
      labels: ownLabels,
      className,
      ...props
    },
    forwardedRef,
  ) {
    const labels = { ...english, ...ownLabels };
    const root = useRef<HTMLDivElement>(null);
    useImperativeHandle(forwardedRef, () => root.current as HTMLDivElement, []);
    const actions = useRef<HTMLDivElement>(null);
    const [chosen, setChosen] = useControllableState<string>({
      value,
      defaultValue: defaultValue ?? "",
      onValueChange,
    });
    /** What people did to a view and haven't saved, for when they come back to it. */
    const [drafts, setDrafts] = useState<Readonly<Record<string, Partial<DataTableState>>>>({});
    const [isMenuOpen, setMenuOpen] = useState(false);
    const [naming, setNaming] = useState<Naming | null>(null);
    const [isNaming, setIsNaming] = useState(false);
    const [nameProblem, setNameProblem] = useState<string | null>(null);
    const [doomed, setDoomed] = useState<TableView | null>(null);
    const [isAsking, setIsAsking] = useState(false);
    const [pending, setPending] = useState<"save" | "name" | "move" | null>(null);
    const [problem, setProblem] = useState<string | null>(null);
    const numbers = new Intl.NumberFormat(useFormatLocale(locale));

    const current = chosen ? views.find(({ id }) => id === chosen) : views[0];
    const columns = idsOf(table.columns);
    const differs = (view: TableView, state: Partial<DataTableState>) =>
      textOf(state, columns) !== textOf(pick(view.state), columns);
    const isChanged = (view: TableView) => {
      if (view === current) return differs(view, nowOf(table, view));
      const draft = drafts[view.id];
      return draft !== undefined && differs(view, draft);
    };
    const changed = current !== undefined && isChanged(current);

    const dropDraft = (id: string) =>
      setDrafts((last) => Object.fromEntries(Object.entries(last).filter(([each]) => each !== id)));

    /** Where the focus goes when what had it is gone. */
    const home = () =>
      root.current?.querySelector<HTMLElement>(
        "[data-slot=data-table-views-item][data-checked],[data-slot=data-table-views-trigger]",
      ) ?? null;
    /** Set while a menu closes for a popup, which has the focus then: the menu doesn't take it back. */
    const leadsOn = useRef(false);
    const afterMenu = () => !leadsOn.current;
    const onMenuOpenChange = (open: boolean) => {
      if (open) leadsOn.current = false;
    };
    const openOptions = () => {
      leadsOn.current = false;
      setMenuOpen(true);
    };
    /** Before the buttons go. Somebody who has moved on meanwhile stays there. */
    const leaveActions = () => {
      if (actions.current?.contains(actions.current.ownerDocument.activeElement)) home()?.focus();
    };

    function show(view: TableView) {
      if (view === current) return;
      if (current) {
        const { id } = current;
        if (changed) setDrafts((last) => ({ ...last, [id]: nowOf(table, current) }));
        else dropDraft(id);
      }
      setProblem(null);
      table.setState({ ...pick(view.state), ...drafts[view.id] });
      setChosen(view.id);
    }

    /** Runs a handler of the app's, and goes on when it is done, at once if it can. */
    function run(
      what: "save" | "name" | "move",
      act: () => unknown,
      done: (result: unknown) => void,
      fail: (message: string) => void,
    ) {
      const lose = (error: unknown) => fail(messageOf(error, labels.failed));
      try {
        const result = act();
        if (!isPromise(result)) return done(result);
        setPending(what);
        result.then(done, lose).then(() => setPending(null));
      } catch (error) {
        lose(error);
      }
    }

    function save() {
      if (!current || !onUpdate) return;
      const { id } = current;
      setProblem(null);
      const state = nowOf(table, current);
      run(
        "save",
        () => onUpdate(id, state),
        () => {
          leaveActions();
          dropDraft(id);
        },
        setProblem,
      );
    }

    function undo() {
      if (!current) return;
      setProblem(null);
      leaveActions();
      table.setState(pick(current.state));
    }

    function askName(anchor: Element | null, view?: TableView) {
      setNaming({ anchor, view });
      setNameProblem(null);
      setIsNaming(true);
    }

    function askNameFromMenu(view?: TableView) {
      leadsOn.current = true;
      askName(home(), view);
    }

    /** Goes to a view that was just made, unless somebody has picked another one meanwhile. */
    const goOnTo = useStableCallback((id: string, from: TableView | undefined) => {
      if (current?.id === from?.id) setChosen(id);
    });

    function submitName(name: string) {
      if (!naming) return;
      if (!name) return setNameProblem(labels.nameMissing);
      setNameProblem(null);
      const { view } = naming;
      const state = pick(table.state, slices);
      run(
        "name",
        () => (view ? onRename?.(view.id, name) : onCreate?.(name, state)),
        (id) => {
          if (!view && isText(id) && id) {
            // What was changed is in the new view now, and the old one is as it was saved.
            if (current) dropDraft(current.id);
            setProblem(null);
            goOnTo(id, current);
          }
          setIsNaming(false);
        },
        setNameProblem,
      );
    }

    async function remove(view: TableView) {
      const at = views.indexOf(view);
      const next = views[at + 1] ?? views[at - 1];
      await onDelete?.(view.id);
      dropDraft(view.id);
      if (view !== current) return;
      if (next) {
        table.setState({ ...pick(next.state), ...drafts[next.id] });
        setChosen(next.id);
      }
    }

    // ---- What can be done to the current view.

    const canSave = changed && onUpdate !== undefined && !current.locked;
    const canSaveAs = onCreate !== undefined && (changed || !current);
    const at = current ? views.indexOf(current) : -1;
    const isTheirs = current !== undefined && !current.locked;
    const move = (by: number) => {
      const ids = views.map(({ id }) => id);
      ids.splice(at + by, 0, ...ids.splice(at, 1));
      setProblem(null);
      run(
        "move",
        () => onReorder?.(ids),
        () => {},
        setProblem,
      );
    };
    const entries: ReactNode[] = [];
    if (current && isTheirs && onRename) {
      entries.push(
        <MenuItem key="rename" onClick={() => askNameFromMenu(current)}>
          {labels.rename}
        </MenuItem>,
      );
    }
    if (onReorder && at > 0) {
      entries.push(
        <MenuItem key="earlier" onClick={() => move(-1)}>
          {labels.moveEarlier}
        </MenuItem>,
      );
    }
    if (onReorder && at >= 0 && at < views.length - 1) {
      entries.push(
        <MenuItem key="later" onClick={() => move(1)}>
          {labels.moveLater}
        </MenuItem>,
      );
    }
    if (current && isTheirs && onDelete) {
      entries.push(
        <MenuItem
          key="delete"
          variant="destructive"
          onClick={() => {
            leadsOn.current = true;
            setDoomed(current);
            setIsAsking(true);
          }}
        >
          {labels.delete}
        </MenuItem>,
      );
    }

    /** What stands behind a view's name. */
    const marksOf = (view: TableView) => {
      // Without a way to change any view, all are fixed, and there is nothing to say.
      const showsLock = view.locked && view === current && (onUpdate || onRename || onDelete);
      return (
        <>
          {view.count !== undefined && (
            <span
              data-slot="data-table-views-count"
              className="shrink-0 font-normal text-muted-foreground tabular-nums forced-colors:text-inherit"
              suppressHydrationWarning
            >
              {numbers.format(view.count)}
            </span>
          )}
          {showsLock && (
            <>
              <Lock
                aria-hidden="true"
                data-slot="data-table-views-lock"
                className="size-3.5 shrink-0 text-muted-foreground forced-colors:text-inherit"
              />
              <span data-slot="data-table-views-hidden" className="sr-only">
                {`, ${labels.locked}`}
              </span>
            </>
          )}
          {isChanged(view) && (
            <>
              <span aria-hidden="true" data-slot="data-table-views-dot" className={dotClasses} />
              <span data-slot="data-table-views-hidden" className="sr-only">
                {`, ${labels.changed}`}
              </span>
            </>
          )}
        </>
      );
    };
    const nameOf = (view: TableView) => (
      <>
        {view.icon}
        <span data-slot="data-table-views-name" className="min-w-0 truncate">
          {view.name}
        </span>
      </>
    );

    const small = size === "lg" ? "md" : "sm";
    const saveAs = (event: SyntheticEvent) => askName(event.currentTarget);

    return (
      <div
        ref={root}
        data-slot="data-table-views"
        data-display={display}
        data-size={size}
        data-changed={changed ? "" : undefined}
        className={cn(
          "relative flex min-w-0 max-w-full flex-wrap items-center gap-x-4 gap-y-1",
          display === "tabs" && "border-border border-b",
          className,
        )}
        {...props}
      >
        {display === "menu" ? (
          <Menu onOpenChange={onMenuOpenChange}>
            <MenuTrigger
              data-slot="data-table-views-trigger"
              render={<Button variant="outline" size={size} className="min-w-0 max-w-full" />}
            >
              {current && (
                <span data-slot="data-table-views-hidden" className="sr-only">
                  {labels.view}{" "}
                </span>
              )}
              {current ? nameOf(current) : labels.views}
              {current && marksOf(current)}
              <ChevronDown
                aria-hidden="true"
                data-slot="data-table-views-arrow"
                className="text-muted-foreground forced-colors:text-inherit"
              />
            </MenuTrigger>
            <MenuContent align="start" className="max-w-80" finalFocus={afterMenu}>
              <MenuRadioGroup aria-label={labels.views} value={current?.id ?? null}>
                {views.map((view) => (
                  <MenuRadioItem
                    key={view.id}
                    value={view.id}
                    closeOnClick
                    onClick={() => show(view)}
                  >
                    <span
                      data-slot="data-table-views-line"
                      className="flex min-w-0 flex-1 items-center gap-2 [&_svg]:size-4 [&_svg]:shrink-0"
                    >
                      {nameOf(view)}
                      {marksOf(view)}
                    </span>
                  </MenuRadioItem>
                ))}
              </MenuRadioGroup>
              {(changed || canSaveAs) && <MenuSeparator />}
              {canSave && <MenuItem onClick={save}>{labels.save}</MenuItem>}
              {canSaveAs && <MenuItem onClick={() => askNameFromMenu()}>{labels.saveAs}</MenuItem>}
              {changed && <MenuItem onClick={undo}>{labels.undo}</MenuItem>}
              {entries.length > 0 && <MenuSeparator />}
              {entries}
            </MenuContent>
          </Menu>
        ) : (
          <BaseRadioGroup
            aria-label={labels.views}
            data-slot="data-table-views-list"
            value={current?.id ?? null}
            onValueChange={(id) => {
              const view = views.find((each) => each.id === id);
              if (view) show(view);
            }}
            // From under its own width the buttons for changes go to a line of their own.
            className="-mb-px min-w-0 flex-[1_1_16rem]"
          >
            <OverflowList
              items={views}
              getKey={({ id }) => id}
              // The current view is always there.
              getPriority={(view) => (view === current ? Number.POSITIVE_INFINITY : 0)}
              gap={1}
              more={(rest) => (
                // biome-ignore lint/a11y/noStaticElementInteractions: the keys of the menu aren't the group's
                <span data-slot="data-table-views-more" onKeyDown={stop}>
                  <Menu>
                    <MenuTrigger
                      render={<Button variant="ghost" size={size} />}
                      className="px-2.5 text-muted-foreground"
                    >
                      {labels.more(rest.length)}
                      <ChevronDown aria-hidden="true" />
                    </MenuTrigger>
                    <MenuContent align="end" className="max-w-80">
                      {rest.map((view) => (
                        <MenuItem key={view.id} onClick={() => show(view)}>
                          {nameOf(view)}
                          {marksOf(view)}
                        </MenuItem>
                      ))}
                    </MenuContent>
                  </Menu>
                </span>
              )}
            >
              {(view, { hidden }) => (
                <span
                  data-slot="data-table-views-tab"
                  className={cn(
                    "relative flex min-w-0 items-center",
                    view === current &&
                      "after:pointer-events-none after:absolute after:inset-x-1 after:bottom-0 after:h-0.5 after:rounded-full after:bg-(--glowyx-data-table-views-fill,--theme(--color-primary)) after:[print-color-adjust:exact] forced-colors:after:bg-[Highlight]",
                  )}
                >
                  {/* In a Field, Base UI would name every radio after it. */}
                  <BaseField.Root render={contentsOnly}>
                    <BaseRadio.Root
                      value={view.id}
                      // Where the arrow keys can't take the focus, they pass by.
                      disabled={hidden}
                      nativeButton
                      render={<button type="button" />}
                      data-slot="data-table-views-item"
                      onContextMenu={(event) => {
                        if (view !== current || entries.length === 0) return;
                        event.preventDefault();
                        openOptions();
                      }}
                      onKeyDown={(event: KeyboardEvent) => {
                        // A Mac sends no contextmenu for it.
                        if (event.key !== "F10" || !event.shiftKey) return;
                        if (view !== current || entries.length === 0) return;
                        event.preventDefault();
                        openOptions();
                      }}
                      className={cn(
                        "relative inline-flex min-w-0 max-w-64 cursor-(--glowyx-cursor-action,pointer) select-none items-center rounded-md font-medium text-muted-foreground transition-[color,box-shadow] duration-150 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset data-checked:cursor-default data-checked:text-foreground motion-reduce:transition-none [&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0",
                        heights[size],
                        view === current && entries.length > 0 && "pe-1",
                      )}
                    >
                      {nameOf(view)}
                      {marksOf(view)}
                    </BaseRadio.Root>
                  </BaseField.Root>
                  {view === current && entries.length > 0 && (
                    // biome-ignore lint/a11y/noStaticElementInteractions: the same
                    <span
                      data-slot="data-table-views-options"
                      className="shrink-0"
                      onKeyDown={stop}
                    >
                      <Menu
                        open={isMenuOpen}
                        onOpenChange={(open) => {
                          onMenuOpenChange(open);
                          setMenuOpen(open);
                        }}
                      >
                        <MenuTrigger
                          render={<Button variant="ghost" size="icon-xs" />}
                          aria-label={labels.options(view.name)}
                          className="text-muted-foreground"
                        >
                          <Ellipsis aria-hidden="true" />
                        </MenuTrigger>
                        <MenuContent align="start" finalFocus={afterMenu}>
                          {entries}
                        </MenuContent>
                      </Menu>
                    </span>
                  )}
                </span>
              )}
            </OverflowList>
          </BaseRadioGroup>
        )}

        {display === "tabs" && (changed || canSaveAs) && (
          <div
            ref={actions}
            data-slot="data-table-views-actions"
            className="flex max-w-full flex-wrap items-center gap-1"
          >
            {changed && (
              <Button variant="ghost" size={small} className="px-2.5" onClick={undo}>
                {labels.undo}
              </Button>
            )}
            {canSaveAs && (
              <Button variant="ghost" size={small} className="px-2.5" onClick={saveAs}>
                {labels.saveAs}
              </Button>
            )}
            {canSave && (
              <Button
                variant="secondary"
                size={small}
                className="px-3"
                loading={pending === "save"}
                onClick={save}
              >
                {labels.save}
              </Button>
            )}
          </div>
        )}
        {problem !== null && (
          <p
            role="alert"
            data-slot="data-table-views-problem"
            className="basis-full pb-1 text-destructive text-sm"
          >
            {problem}
          </p>
        )}

        <Popover
          open={isNaming}
          onOpenChange={(open) => {
            // It says how it ended first.
            if (!open && pending !== "name") setIsNaming(false);
          }}
        >
          <PopoverContent
            anchor={naming?.anchor ?? null}
            align="start"
            finalFocus={home}
            className="w-72"
            onKeyDown={stop}
          >
            <PopoverTitle>{naming?.view ? labels.rename : labels.newView}</PopoverTitle>
            <form
              noValidate
              data-slot="data-table-views-form"
              className="flex flex-col gap-3"
              onSubmit={(event) => {
                event.preventDefault();
                // Not that of a form around the table.
                event.stopPropagation();
                const name = new FormData(event.currentTarget).get("name");
                submitName(String(name ?? "").trim());
              }}
            >
              <Field invalid={nameProblem !== null}>
                <FieldLabel>{labels.name}</FieldLabel>
                <Input
                  name="name"
                  size="sm"
                  autoComplete="off"
                  defaultValue={naming?.view?.name ?? ""}
                  readOnly={pending === "name"}
                  onFocus={(event) => event.currentTarget.select()}
                />
                {nameProblem !== null && <FieldError match>{nameProblem}</FieldError>}
              </Field>
              <Button type="submit" size="sm" className="self-end" loading={pending === "name"}>
                {labels.submit}
              </Button>
            </form>
          </PopoverContent>
        </Popover>

        <ConfirmDialog
          open={isAsking}
          onOpenChange={setIsAsking}
          title={doomed && labels.deleteTitle(doomed.name)}
          description={labels.deleteText}
          action={labels.delete}
          cancel={labels.cancel}
          labels={{ failed: labels.failed }}
          variant="destructive"
          finalFocus={home}
          onConfirm={() => doomed && remove(doomed)}
        />
      </div>
    );
  },
);

// ---- Views on the device.

export interface UseSavedViewsOptions {
  /** Where they are stored in this browser. Another one for each table. */
  storageKey: string;
  /** The views that everybody begins with. A newer version of your app may bring others. */
  defaults: readonly TableView[];
  /** Default `"local"`, for good. See `useRemembered`. */
  store?: UseRememberedOptions<unknown>["store"] | undefined;
}

/** The props of DataTableViews that `useSavedViews` returns. */
export interface UseSavedViewsReturn {
  views: readonly TableView[];
  /** Returns the id of the new view. */
  onCreate: (name: string, state: Partial<DataTableState>) => string;
  onUpdate: (id: string, state: Partial<DataTableState>) => void;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
  onReorder: (ids: string[]) => void;
}

/** A view of somebody's own, or what they changed in one of the app's. */
interface StoredView {
  id: string;
  name?: string | undefined;
  state?: Partial<DataTableState> | undefined;
}
interface StoredViews {
  /** In their order. */
  views: readonly StoredView[];
  /** The app's own that were deleted. */
  gone: readonly string[];
}
const nothingStored: StoredViews = { views: [], gone: [] };

function readViews(raw: unknown): StoredViews | undefined {
  if (!isRecord(raw) || !Array.isArray(raw.views)) return undefined;
  return {
    views: raw.views.flatMap((each: unknown) => {
      if (!isRecord(each) || !isText(each.id)) return [];
      return {
        id: each.id,
        ...(isText(each.name) && each.name && { name: each.name }),
        ...(isRecord(each.state) && { state: pick(each.state) }),
      };
    }),
    gone: Array.isArray(raw.gone) ? raw.gone.filter(isText) : [],
  };
}

/** The app's views and somebody's own, in the order that they were put in. */
function joinViews(defaults: readonly TableView[], { views, gone }: StoredViews): TableView[] {
  const joined = views.flatMap(({ id, name, state }): TableView[] => {
    const own = defaults.find((view) => view.id === id);
    if (own)
      return [own.locked ? own : { ...own, name: name ?? own.name, state: state ?? own.state }];
    return name && state ? [{ id, name, state }] : [];
  });
  defaults.forEach((view, i) => {
    if (joined.some(({ id }) => id === view.id) || (gone.includes(view.id) && !view.locked)) return;
    // One that came with a newer version stands behind the one it follows there.
    const before = joined.findIndex(({ id }) => id === defaults[i - 1]?.id);
    joined.splice(before + 1, 0, view);
  });
  return joined;
}

/**
 * Keeps the views of a table in this browser: those people make, and what they change in yours. Pass
 * what it returns to DataTableViews. For views on a server write these handlers yourself.
 */
export function useSavedViews({
  storageKey,
  defaults,
  store,
}: UseSavedViewsOptions): UseSavedViewsReturn {
  const { value, setValue } = useRemembered<StoredViews>(storageKey, {
    defaultValue: nothingStored,
    parse: readViews,
    store,
  });
  const views = useMemo(() => joinViews(defaults, value), [defaults, value]);

  /** Changes the list as it is shown, so that an order of the app's is written down with it. */
  const change = (edit: (views: StoredView[], gone: readonly string[]) => StoredViews) =>
    setValue((last) => {
      const list = joinViews(defaults, last).map(({ id }) => {
        return last.views.find((view) => view.id === id) ?? { id };
      });
      return edit(list, last.gone);
    });
  const patch = (id: string, part: Partial<StoredView>) =>
    change((list, gone) => ({
      views: list.map((view) => (view.id === id ? { ...view, ...part } : view)),
      gone,
    }));

  return {
    views,
    onCreate(name, state) {
      // No randomUUID, which a page without https doesn't have.
      const id = `view-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
      change((list, gone) => ({ views: [...list, { id, name, state: pick(state) }], gone }));
      return id;
    },
    onUpdate: (id, state) => patch(id, { state: pick(state) }),
    onRename: (id, name) => patch(id, { name }),
    onDelete: (id) =>
      change((list, gone) => ({
        views: list.filter((view) => view.id !== id),
        gone: defaults.some((view) => view.id === id) ? [...gone, id] : gone,
      })),
    onReorder: (ids) =>
      change((list, gone) => ({
        // Another tab may have made one that this one hasn't heard of.
        views: [
          ...ids.flatMap((id) => list.find((view) => view.id === id) ?? []),
          ...list.filter(({ id }) => !ids.includes(id)),
        ],
        gone,
      })),
  };
}

// ---- A table as it was left.

export interface UseStoredTableOptions {
  /** Where it is stored in this browser. Another one for each table. */
  storageKey: string;
  /** What is kept. Default: the columns that are hidden, moved, pinned and resized, and the page size. */
  slices?: readonly TableViewSlice[] | undefined;
  /** Default `"local"`, for good. See `useRemembered`. */
  store?: UseRememberedOptions<unknown>["store"] | undefined;
}

export interface UseStoredTableReturn {
  /** For `useDataTable`, with `onStateChange`. */
  state: Partial<DataTableState>;
  onStateChange: (next: DataTableState) => void;
}

const lookOfTable: readonly TableViewSlice[] = ["hidden", "order", "pinned", "widths", "pageSize"];
const untouched: Partial<DataTableState> = {};

/**
 * Keeps how people arrange a table, so that it looks the way it was left. Spread what it returns into
 * the options of `useDataTable`.
 */
export function useStoredTable({
  storageKey,
  slices = lookOfTable,
  store,
}: UseStoredTableOptions): UseStoredTableReturn {
  const { value, setValue } = useRemembered<Partial<DataTableState>>(storageKey, {
    defaultValue: untouched,
    parse: (raw) => (isRecord(raw) ? pick(raw, slices) : undefined),
    store,
  });
  const onStateChange = useCallback(
    (next: DataTableState) =>
      setValue((last) => {
        const kept = pick(next, slices);
        // Another page is no news.
        return JSON.stringify(kept) === JSON.stringify(last) ? last : kept;
      }),
    [setValue, slices],
  );
  return { state: value, onStateChange };
}
