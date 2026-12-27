/** What of each piece the kit shows, and which pieces it leaves out. Whatever isn't named here goes by the rule. */
import type { DrawnItem } from "../../apps/docs/src/content/item.ts";
import { type Combination, combinations } from "../../apps/docs/src/content/variants.ts";

/** A page of the pieces app, and what on it goes into one component set. */
export interface Take {
  /** "button", or "select/list" for a part that is drawn by itself. */
  id: string;
  /** "Button", "Select list". */
  name: string;
  /** Each page with the values of what is on it, in the page's own order. */
  pages: readonly {
    show: string;
    /** What is done to the first trigger on the page before it is read. */
    open?: Opening;
    /** The place of the variant whose trigger that is, on a page of variants. */
    within?: number;
    /** The elements that are variants. */
    select: string;
    /** By the place of the element among those that the selector finds. Null for one that is left out. */
    values: readonly (Values | null)[];
  }[];
  /** Properties whose values are only shown one by one. */
  alone?: readonly string[];
}

export type Values = Readonly<Record<string, string>>;
/** What is done to the first trigger. A page whose last button opens it says "last". */
export type Opening = "press" | "last" | "hover" | "right";

/** What isn't there for somebody who asks for less motion. */
export const moving: ReadonlySet<string> = new Set(["pause-motion"]);

export const VARIANTS = ".piece-variants > [data-variant]";
const EXAMPLE = ".piece-example";

/** What opens over the page: how, and the part that holds all of it. */
const opened: Readonly<Record<string, readonly [Opening, slot: string]>> = {
  "alert-dialog": ["press", "alert-dialog-content"],
  confirm: ["press", "alert-dialog-content"],
  "context-menu": ["right", "context-menu-content"],
  dialog: ["press", "dialog-content"],
  drawer: ["press", "drawer-content"],
  menu: ["press", "menu-content"],
  popover: ["press", "popover-content"],
  "preview-card": ["hover", "preview-card-content"],
  "shortcuts-help": ["press", "shortcuts-help-content"],
  "dialog-host": ["press", "dialog-content"],
  toast: ["press", "toast"],
  "toast-extras": ["press", "toast"],
  tooltip: ["hover", "tooltip-content"],
  // Its other buttons are what the tour shows.
  tour: ["last", "tour-content"],
  "undo-toast": ["press", "toast"],
};

/** The same for those whose variants are all closed on their page, for they can't be open at once. */
const openedEach: Readonly<Record<string, readonly [Opening, ...slots: string[]]>> = {
  "action-sheet": ["press", "menu-content", "bottom-sheet-content"],
  // Its arrow lies beside it, in the box that places both.
  "anchored-toast": ["press", "anchored-toast-positioner"],
  "bottom-sheet": ["press", "bottom-sheet-content"],
  "confirm-popover": ["press", "popover-positioner"],
  "dialog-layout": ["press", "dialog-content"],
  "drawer-layout": ["press", "drawer-content"],
  "expanding-card": ["press", "expanding-card-content"],
  "hover-card": ["press", "hover-card-content"],
  "mobile-nav": ["press", "mobile-nav-content"],
  "responsive-dialog": ["press", "dialog-content", "bottom-sheet-content"],
  "responsive-popover": ["press", "popover-positioner", "bottom-sheet-content"],
  "session-timeout": ["press", "alert-dialog-content"],
};
/** Each of them is a page of its own to open and to read. */
const MOST_OPENED = 24;

/** Parts that only show when something is opened, beside the component itself. */
const parts: Readonly<Record<string, { id: string; name: string; show: string; slot: string }>> = {
  "add-to-calendar": {
    ...{ id: "menu", name: "Add to calendar menu", show: "add-to-calendar-menu" },
    slot: "menu-content",
  },
  "ask-selection": {
    ...{ id: "bar", name: "Ask selection bar", show: "ask-selection-ask" },
    slot: "ask-selection-bar",
  },
  "async-combobox": {
    ...{ id: "list", name: "Async combobox list", show: "async-combobox-basic" },
    slot: "combobox-content",
  },
  "avatar-group": {
    ...{ id: "people", name: "Avatar group people", show: "avatar-group-basic" },
    slot: "avatar-group-popover-content",
  },
  "breadcrumbs-menu": {
    ...{ id: "menu", name: "Breadcrumbs menu list", show: "breadcrumbs-menu-fold" },
    slot: "menu-content",
  },
  "chart-export": {
    ...{ id: "menu", name: "Chart export menu", show: "chart-export-basic" },
    slot: "chart-export-menu",
  },
  combobox: { id: "list", name: "Combobox list", show: "combobox-basic", slot: "combobox-content" },
  "command-palette": {
    ...{ id: "panel", name: "Command palette panel", show: "command-palette-basic" },
    slot: "command-palette-content",
  },
  "country-select": {
    ...{ id: "list", name: "Country select list", show: "country-select-basic" },
    slot: "combobox-content",
  },
  "data-table-filters": {
    ...{ id: "panel", name: "Data table filters panel", show: "data-table-filters-buttons" },
    slot: "popover-content",
  },
  "date-picker": {
    ...{ id: "calendar", name: "Date picker calendar", show: "date-picker-basic" },
    slot: "date-picker-content",
  },
  "date-range-picker": {
    ...{ id: "calendar", name: "Date range picker calendar", show: "date-range-picker-basic" },
    slot: "date-range-picker-content",
  },
  "date-time-picker": {
    ...{ id: "calendar", name: "Date time picker calendar", show: "date-time-picker-basic" },
    slot: "date-time-picker-content",
  },
  "edit-notice": {
    ...{ id: "conflict", name: "Edit notice conflict", show: "edit-notice-conflict" },
    slot: "dialog-content",
  },
  "filter-bar": {
    ...{ id: "choices", name: "Filter bar choices", show: "filter-bar-basic" },
    slot: "popover-content",
  },
  "generated-label": {
    ...{ id: "details", name: "Generated label details", show: "generated-label-details" },
    slot: "generated-label-content",
  },
  "language-switcher": {
    ...{ id: "menu", name: "Language switcher menu", show: "language-switcher-menu" },
    slot: "menu-content",
  },
  "mega-menu": {
    ...{ id: "panel", name: "Mega menu panel", show: "mega-menu-columns" },
    slot: "navigation-menu-popup",
  },
  menubar: { id: "menu", name: "Menubar menu", show: "menubar-basic", slot: "menu-content" },
  "model-picker": {
    ...{ id: "list", name: "Model picker list", show: "model-picker-basic" },
    slot: "combobox-content",
  },
  "month-picker": {
    ...{ id: "months", name: "Month picker months", show: "month-picker-basic" },
    slot: "popover-content",
  },
  "notification-center": {
    ...{ id: "list", name: "Notification center list", show: "notification-center-basic" },
    slot: "notification-center-content",
  },
  "navigation-menu": {
    ...{ id: "panel", name: "Navigation menu panel", show: "navigation-menu-basic" },
    slot: "navigation-menu-popup",
  },
  "period-picker": {
    ...{ id: "calendar", name: "Period picker calendar", show: "period-picker-dashboard" },
    slot: "period-picker-content",
  },
  "searchable-select": {
    ...{ id: "list", name: "Searchable select list", show: "searchable-select-basic" },
    slot: "combobox-content",
  },
  select: { id: "list", name: "Select list", show: "select-basic", slot: "select-content" },
  "share-actions": {
    ...{ id: "menu", name: "Share actions menu", show: "share-actions-menu" },
    slot: "menu-content",
  },
  "speed-dial": {
    ...{ id: "actions", name: "Speed dial actions", show: "speed-dial-basic" },
    slot: "speed-dial-content",
  },
  "theme-toggle": {
    ...{ id: "menu", name: "Theme toggle menu", show: "theme-toggle-menu" },
    slot: "menu-content",
  },
  "time-picker": {
    ...{ id: "list", name: "Time picker list", show: "time-picker-basic" },
    slot: "popover-content",
  },
  "time-zone-select": {
    ...{ id: "list", name: "Time zone select list", show: "time-zone-select-basic" },
    slot: "combobox-content",
  },
  "tool-picker": {
    ...{ id: "list", name: "Tool picker list", show: "tool-picker-basic" },
    slot: "tool-picker-content",
  },
  "tree-select": {
    ...{ id: "tree", name: "Tree select tree", show: "tree-select-basic" },
    slot: "popover-content",
  },
  "user-menu": {
    ...{ id: "menu", name: "User menu list", show: "user-menu-basic" },
    slot: "user-menu-content",
  },
  "voice-picker": {
    ...{ id: "list", name: "Voice picker list", show: "voice-picker-basic" },
    slot: "popover-content",
  },
  "week-picker": {
    ...{ id: "calendar", name: "Week picker calendar", show: "week-picker-basic" },
    slot: "week-picker-content",
  },
  "workspace-switcher": {
    ...{ id: "list", name: "Workspace switcher list", show: "workspace-switcher-basic" },
    slot: "combobox-content",
  },
};

/** Every component that one of the lists above names, and the example that shows its part. */
export const named: readonly { id: string; show?: string }[] = [
  ...[opened, openedEach].flatMap((list) => Object.keys(list).map((id) => ({ id }))),
  ...Object.entries(parts).map(([id, { show }]) => ({ id, show })),
  ...[...moving].map((id) => ({ id })),
];

const word = (value: string | number | boolean) => String(value);

/** What each axis is when nobody sets it, from the table of the component's props. */
function defaults(item: DrawnItem, axes: Readonly<Record<string, readonly unknown[]>>) {
  const rows = item.props.flatMap(({ rows }) =>
    Object.entries(rows as Record<string, { default?: string }>),
  );
  return Object.fromEntries(
    Object.entries(axes).flatMap(([axis, values]) => {
      const said = rows.find(([name]) => name === axis)?.[1].default?.replace(/^"(.*)"$/, "$1");
      return said !== undefined && values.map((value) => String(value)).includes(said)
        ? [[axis, said]]
        : [];
    }),
  );
}

/**
 * The order in which Figma gets the variants: what is there when nothing is set comes first, for the
 * first one is what a designer gets.
 */
export function ordered<T extends { values: Readonly<Record<string, string>> }>(
  variants: readonly T[],
  first: Readonly<Record<string, string>>,
): T[] {
  const axes = Object.keys(variants[0]?.values ?? {});
  const places = axes.map((axis) => {
    const values = [...new Set(variants.map(({ values }) => values[axis] ?? ""))];
    const start = first[axis];
    return start === undefined ? values : [start, ...values.filter((value) => value !== start)];
  });
  const place = ({ values }: T) =>
    axes.map((axis, at) => places[at]?.indexOf(values[axis] ?? "") ?? 0);
  return [...variants].sort((a, b) => {
    const [left, right] = [place(a), place(b)];
    const at = left.findIndex((each, index) => each !== right[index]);
    return at < 0 ? 0 : (left[at] ?? 0) - (right[at] ?? 0);
  });
}

/** The most variants of one set. Figma has no limit of its own, but nobody finds anything among more. */
export const MOST = 144;

/**
 * Leaves out what makes a set too large. The property with the most values is then shown by itself: each
 * of its values once, with everything else as it is when nobody sets it.
 */
export function thinned(
  all: readonly Values[],
  first: Values,
  most = MOST,
  weigh: (values: Values) => number = () => 1,
): { kept: ReadonlySet<Values>; alone: string[] } {
  const axes = Object.keys(all[0] ?? {});
  const usual = (axis: string) => first[axis] ?? all[0]?.[axis];
  const valuesOf = (axis: string) => new Set(all.map((values) => values[axis] ?? ""));
  const queue = [...axes].sort((a, b) => valuesOf(b).size - valuesOf(a).size);
  const alone: string[] = [];
  let kept = new Set(all);
  const weight = () => [...kept].reduce((sum, values) => sum + weigh(values), 0);
  while (weight() > most && queue.length > 0) {
    alone.push(queue.shift() as string);
    kept = new Set(
      all.filter((values) => {
        const off = axes.filter((axis) => values[axis] !== usual(axis));
        return off.length <= 1 || !off.some((axis) => alone.includes(axis));
      }),
    );
    // A value that never comes with the usual ones is there in the first combination that has it.
    for (const axis of axes)
      for (const value of valuesOf(axis))
        if (![...kept].some((values) => values[axis] === value)) {
          const one = all.find((values) => values[axis] === value);
          if (one) kept.add(one);
        }
  }
  return { kept, alone };
}

export interface Recipe {
  takes: readonly Take[];
  /** What each property is when nobody sets it. */
  first: Readonly<Record<string, string>>;
}

export function recipeFor(item: DrawnItem): Recipe {
  const { id, title, variants, examples } = item;
  const [open, slot] = opened[id] ?? [];
  const part = parts[id];
  const extra: Take[] = part
    ? [
        {
          id: `${id}/${part.id}`,
          name: part.name,
          pages: [
            { show: part.show, open: "press", select: `[data-slot="${part.slot}"]`, values: [{}] },
          ],
        },
      ]
    : [];
  if (variants && !slot) {
    const all = combinations(variants).map((combination: Combination) =>
      Object.fromEntries(Object.entries(combination).map(([axis, value]) => [axis, word(value)])),
    );
    const first = defaults(item, variants.axes);
    const [how, ...slots] = openedEach[id] ?? [];
    const { kept, alone } = thinned(all, first, how && MOST_OPENED);
    const select = slots.map((each) => `[data-slot="${each}"]`).join(",");
    const pages: Take["pages"] = how
      ? all.flatMap((one, within) =>
          kept.has(one) ? [{ show: "variants", open: how, within, select, values: [one] }] : [],
        )
      : [
          {
            show: "variants",
            select: VARIANTS,
            values: all.map((one) => (kept.has(one) ? one : null)),
          },
        ];
    return {
      takes: [{ id, name: title, pages, ...(alone.length > 0 && { alone }) }, ...extra],
      first,
    };
  }
  // A piece without a table of variants shows its examples, each as a value of one property.
  const shown = examples.map((example) => example.slice(id.length + 1));
  return {
    takes: [
      {
        id,
        name: title,
        pages: examples.map((show, at) => ({
          show,
          ...(open && { open }),
          select: slot ? `[data-slot="${slot}"]` : EXAMPLE,
          values: [(examples.length > 1 ? { example: shown[at] ?? show } : {}) as Values],
        })),
      },
      ...extra,
    ],
    first: {},
  };
}
