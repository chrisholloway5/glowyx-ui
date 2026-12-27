/**
 * What the site's own frame draws many times on a page. A tab, a Toggle or a Button of the library has
 * 2 kB of class names, so that a caller can change every part of it. The frame draws the same ones on
 * every page, and forty of them were a quarter of a piece's. So each stands here once with what it is
 * given, and the page carries its name.
 *
 * scripts/docs/write-looks.ts draws each with the library's own component and writes the classes that it
 * gets there under that name into generated/looks.css. A look so follows the library, and the theme that a
 * visitor wears. To change one, change it here. Plain Node reads this file.
 */
import { createElement, type HTMLAttributes, type ReactElement, type Ref } from "react";
import { chipClass } from "./chosen.ts";

/** What each part is drawn on. */
const tags = {
  Button: "button",
  CollapsibleTrigger: "button",
  Input: "input",
  Kbd: "kbd",
  Switch: "span",
  TabsContent: "div",
  TabsList: "div",
  TabsTrigger: "button",
  Toggle: "button",
} as const;

/** The library's component, and what gives it its look. */
export interface Look {
  readonly part: keyof typeof tags;
  readonly variant?: string;
  readonly size?: string;
  readonly className?: string;
}

export const looks = {
  /** The header: its two kinds of button with an icon, and search with its shortcut. */
  "look-icon": { part: "Button", variant: "ghost", size: "icon" },
  "look-icon-toggle": { part: "Toggle", size: "icon" },
  "look-search": {
    part: "Button",
    variant: "outline",
    className:
      "w-10 shrink-0 px-0 max-sm:border-transparent max-sm:bg-transparent max-sm:shadow-none text-muted-foreground hover:text-foreground sm:w-52 lg:w-44 sm:justify-start sm:gap-2 sm:ps-3 sm:pe-1.5",
  },
  "look-search-key": { part: "Kbd", className: "ms-auto max-sm:hidden" },
  /**
   * The links of the page for an address that isn't there, by these classes alone. On a small screen with
   * large text a button is higher rather than wider than its place.
   */
  "look-door": {
    part: "Button",
    className: "h-auto min-h-9 max-w-full whitespace-normal text-center py-1",
  },
  "look-other-door": {
    part: "Button",
    variant: "outline",
    className: "h-auto min-h-9 max-w-full whitespace-normal text-center py-1",
  },
  /** The heading of a group in the sidebar. app/styles/nav.css has the rest of it. */
  "look-nav-group": { part: "CollapsibleTrigger" },
  "look-key": { part: "Kbd" },
  "look-tabs": { part: "TabsList" },
  "look-tab": { part: "TabsTrigger" },
  "look-tab-panel": { part: "TabsContent", className: "rounded-lg" },
  /** Copies the code of the box that it stands in the corner of. */
  "look-copy": {
    part: "Button",
    variant: "ghost",
    size: "icon",
    className:
      "absolute end-1.5 top-1.5 size-8 bg-muted text-muted-foreground hover:bg-background hover:text-foreground",
  },
  /** The same at the end of a line that has a grey of its own under the pointer. */
  "look-copy-file": {
    part: "Button",
    variant: "ghost",
    size: "icon",
    className:
      "absolute end-1.5 top-1.5 size-8 bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground",
  },
  /** Copies a command, beside it. As wide with either of its words. */
  "look-copy-command": {
    part: "Button",
    variant: "outline",
    size: "sm",
    className: "w-20 shrink-0 px-0",
  },
  /** One of the package managers over a command. */
  "look-manager": {
    part: "Toggle",
    size: "sm",
    className: `${chipClass} h-7 rounded-md border border-transparent px-2.5 font-mono font-normal text-code data-pressed:bg-background data-pressed:hover:bg-background`,
  },
  /** The panel's controls: one value of a few, on or off, and a text. */
  "look-chip": {
    part: "Toggle",
    size: "sm",
    className: `${chipClass} h-7 rounded-md border px-2 font-mono font-normal text-code`,
  },
  "look-switch": { part: "Switch" },
  "look-field": { part: "Input", size: "sm" },
  /** Plays, pauses, tries again. */
  "look-small": { part: "Button", variant: "outline", size: "sm" },
  /** Takes the controls back to how they were. */
  "look-reset": {
    part: "Button",
    variant: "ghost",
    size: "sm",
    className: "absolute end-2 top-2.5 h-7 px-2.5 text-muted-foreground",
  },
  /** Unfolds the rest of the controls, of the code, and of the variants. */
  "look-more": { part: "Button", variant: "outline", size: "sm", className: "self-start" },
  "look-all-lines": {
    part: "Button",
    variant: "ghost",
    size: "sm",
    className:
      "h-auto min-h-8 whitespace-normal text-start text-muted-foreground hover:bg-background hover:text-foreground",
  },
  "look-all-variants": {
    part: "Button",
    variant: "outline",
    className: "h-auto min-h-10 max-w-full self-start whitespace-normal py-2",
  },
  /** On the page of a font: the field for the visitor's own words, and one of its weights, or its italics. */
  "look-words": { part: "Input", size: "lg", className: "text-lg" },
  "look-weight": { part: "Toggle", variant: "outline", size: "sm", className: chipClass },
  /** Sets the site in a font. */
  "look-use-fonts": {
    part: "Button",
    variant: "outline",
    size: "sm",
    className: "shrink-0 gap-1.5",
  },
  /** One of the styles of an icon, under its drawing. */
  "look-icon-style": {
    part: "Toggle",
    className: `${chipClass} h-14 min-w-0 flex-col gap-1 rounded-md px-0 text-[0.6875rem] sm:text-xs`,
  },
  /** Puts a theme on the site: one on the card of each theme, in that theme's colours. */
  "look-use-theme": { part: "Button", className: "gap-1.5" },
} as const satisfies Readonly<Record<string, Look>>;

export type LookName = keyof typeof looks;
type Given = HTMLAttributes<HTMLElement> & { disabled?: boolean; ref?: Ref<HTMLElement> };

/**
 * Classes that others look for by name: parts of the library beside or inside this one, and the mode with
 * more contrast, which draws an edge round what is grey.
 */
const SOUGHT = /^(?:(?:group|peer)(?:\/.+)?|bg-(?:muted|secondary|accent))$/;

/**
 * The same mode gives what is out of use more of its colour, and finds it by a class with these words in
 * it. The class itself would win over others of the look. With "is-" before it, it says nothing to Tailwind.
 */
const FADED = /disabled:(?:not-aria-busy:)?opacity-50/;

function drawnAs(name: LookName) {
  const tag = tags[looks[name].part];
  return (given: Given): ReactElement => {
    const { className = "", disabled } = given;
    const isOut = disabled || String(given["aria-disabled"]) === "true";
    const kept = className.split(" ").filter((each) => SOUGHT.test(each));
    const [faded] = (isOut && FADED.exec(className)) || [];
    if (faded) kept.push(`is-${faded}`);
    return createElement(tag, {
      ...(tag === "button" && { type: "button" }),
      ...given,
      // While it loads it has classes that aren't in its look.
      className: given["aria-busy"] ? className : [name, ...kept].join(" "),
    });
  };
}

type Worn = {
  [Name in LookName]: Omit<(typeof looks)[Name], "part"> & { render: ReturnType<typeof drawnAs> };
};
const worn = Object.fromEntries(
  Object.entries(looks).map(([name, { part: _, ...props }]) => [
    name,
    { ...props, render: drawnAs(name as LookName) },
  ]),
) as unknown as Worn;

/** For the library's component: `<TabsTrigger {...wear("look-tab")}>`. */
export const wear = <Name extends LookName>(name: Name): Worn[Name] => worn[name];
