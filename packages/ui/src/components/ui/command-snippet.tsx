"use client";

import type { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { cn } from "cn";
import { type CSSProperties, forwardRef, useState } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useRemembered } from "../../hooks/use-remembered.js";
import { CopyButton } from "./copy-button.js";
import { ScrollFade } from "./scroll-fade.js";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs.js";

/** One line, or several that are run in this order. */
type Command = string | readonly string[];

/** The words a CommandSnippet writes. */
export interface CommandSnippetLabels {
  /** The copy button's name, from the text it copies. Default: "Copy command: npm install …". */
  copy: (command: string) => string;
  /** Said and shown once it is copied. Default `"Copied"`. */
  copied: string;
  /** The same when the browser refuses. Default `"Not copied"`. */
  notCopied: string;
  /** Names the row of tabs. Default `"Package manager"`, or `"Ways to run it"` for `commands`. */
  tabs: string;
}

export interface CommandSnippetOwnProps {
  /** The command. Several lines are a list of texts. */
  command?: Command | undefined;
  /** The same thing for several tools, by the names of their tabs. */
  commands?: Readonly<Record<string, Command>> | undefined;
  /** Packages to add: writes the commands of npm, pnpm, yarn and bun. */
  packages?: string | readonly string[] | undefined;
  /** Adds the `packages` for development only. Default `false`. */
  dev?: boolean | undefined;
  /** A package to run once without adding it, with its arguments: writes the same four commands. */
  run?: string | undefined;
  /** The tab that is shown. */
  value?: string | undefined;
  /** The tab that is shown at first, unless the reader has chosen one before. Default: the first. */
  defaultValue?: string | undefined;
  onValueChange?: ((value: string, details: BaseTabs.Root.ChangeEventDetails) => void) | undefined;
  /**
   * Snippets with the same key switch together, on all pages, and the choice is kept on the device. `false`
   * leaves each to itself. Default `"package-manager"` when the tabs are package managers, else `false`.
   */
  syncKey?: string | false | undefined;
  /** Stands before each line and is never copied. `false` for none. Default `"$"`. */
  prompt?: string | false | undefined;
  /** How high a single line is: 32, 40 or 44px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** What it lies on. Default `"card"`. */
  surface?: "card" | "muted" | "outline" | undefined;
  /** Whether there is a button that copies. Default `true`. */
  showCopyButton?: boolean | undefined;
  /** Leaves lines that begin with `#` out of what is copied. Default `false`. */
  skipComments?: boolean | undefined;
  /** What the command is, read out for the box while it scrolls. Default `"Command"`. */
  label?: string | undefined;
  /** The words it writes itself, for another language. */
  labels?: Partial<CommandSnippetLabels> | undefined;
}

export type CommandSnippetProps = CommandSnippetOwnProps &
  Omit<PartProps<"div">, keyof CommandSnippetOwnProps | "children">;

/** A tooltip and a screen reader need to know which command it is, and not every flag of it. */
const LONG = 60;

const words: Omit<CommandSnippetLabels, "tabs"> = {
  copy: (command) => {
    const [line = "", ...others] = command.split("\n");
    const isCut = line.length > LONG || others.length > 0;
    return `Copy command: ${line.slice(0, LONG).trimEnd()}${isCut ? " …" : ""}`;
  },
  copied: "Copied",
  notCopied: "Not copied",
};

const managers = ["npm", "pnpm", "yarn", "bun"];

function toAdd(packages: string | readonly string[], dev: boolean): Record<string, Command> {
  const names = (typeof packages === "string" ? [packages] : packages).join(" ");
  const flag = (name: string) => (dev ? `${name} ` : "");
  return {
    npm: `npm install ${flag("-D")}${names}`,
    pnpm: `pnpm add ${flag("-D")}${names}`,
    yarn: `yarn add ${flag("-D")}${names}`,
    // The only one that writes it small.
    bun: `bun add ${flag("-d")}${names}`,
  };
}

const toRun = (command: string): Record<string, Command> => ({
  npm: `npx ${command}`,
  pnpm: `pnpm dlx ${command}`,
  yarn: `yarn dlx ${command}`,
  bun: `bunx ${command}`,
});

const linesOf = (command: Command) =>
  typeof command === "string" ? command.split(/\r?\n/) : command;
const isComment = (line: string) => /^\s*#/.test(line);

const surfaces = {
  card: "border-border bg-card text-card-foreground shadow-foreground/6 shadow-xs",
  muted: "border-transparent bg-muted text-foreground forced-colors:border-[CanvasText]",
  outline: "border-border text-foreground",
};

/** With the border, one line is as high as a Button of the size. */
const sizes = {
  sm: {
    text: "text-[0.8125rem]/5",
    box: "py-[5px] ps-2.5 pe-3",
    tab: "h-7 px-2 text-xs",
    copy: "m-[3px]",
  },
  md: { text: "text-sm/6", box: "py-[7px] ps-3 pe-4", tab: "h-8 px-2.5", copy: "m-[3px]" },
  lg: { text: "text-base/6", box: "py-[9px] ps-4 pe-5", tab: "h-10 px-3", copy: "m-[5px]" },
};

const isText = (raw: unknown) => (typeof raw === "string" ? raw : undefined);

/**
 * A command to copy into a terminal, or the same one for several tools behind tabs. Give it `command`,
 * `commands`, `packages` or `run`.
 */
export const CommandSnippet = forwardRef<HTMLElement, CommandSnippetProps>(function CommandSnippet(
  {
    command = "",
    commands,
    packages,
    dev = false,
    run,
    value,
    defaultValue,
    onValueChange,
    syncKey,
    prompt = "$",
    size = "md",
    surface = "card",
    showCopyButton = true,
    skipComments = false,
    label = "Command",
    labels,
    ...props
  },
  ref,
) {
  const isWritten = !commands && (packages !== undefined || run !== undefined);
  const all =
    commands ??
    (packages !== undefined ? toAdd(packages, dev) : run !== undefined ? toRun(run) : undefined);
  const names = Object.keys(all ?? {});
  const say = { ...words, tabs: isWritten ? "Package manager" : "Ways to run it", ...labels };

  // One with other tabs, such as "macOS", would overwrite the choice that all the others follow.
  const shared = syncKey ?? (names.some((name) => managers.includes(name)) && "package-manager");
  const { value: chosen, setValue: setChosen } = useRemembered<string | null>(
    shared && names.length > 0 ? `glowyx-${shared}` : undefined,
    { defaultValue: null, parse: isText },
  );
  const [own, setOwn] = useState(defaultValue);
  // A tab that this one doesn't have was chosen elsewhere: then it stays where it is.
  if (chosen !== null && chosen !== own && names.includes(chosen)) setOwn(chosen);
  const wanted = value ?? own;
  const shown = wanted !== undefined && names.includes(wanted) ? wanted : (names[0] ?? "");

  const lines = linesOf(all?.[shown] ?? command);
  const copied = (skipComments ? lines.filter((line) => !isComment(line)) : lines).join("\n");
  const look = sizes[size];
  // All of them take the room of the longest, so that a tab moves nothing below it.
  const most = Math.max(1, ...Object.values(all ?? {}).map((one) => linesOf(one).length));

  const box = (
    <ScrollFade
      axis="x"
      size={6}
      role="group"
      aria-label={label}
      data-slot="command-snippet-box"
      className={cn(
        "flex-1 rounded-[inherit] focus-visible:ring-inset [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        look.box,
      )}
    >
      <code
        data-slot="command-snippet-code"
        translate="no"
        className="block min-h-[calc(var(--glowyx-command-snippet-lines)*1lh)] w-max min-w-full whitespace-pre font-mono [font-size:inherit]"
      >
        {lines.map((line, at) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: lines have no state, and two may be alike.
            key={at}
            data-slot="command-snippet-line"
            className={cn(
              // One press takes the line, which is what people want of it.
              "block select-all",
              isComment(line) && "text-muted-foreground",
            )}
          >
            {prompt !== false && !isComment(line) && (
              // Drawn by CSS: what isn't in the text can't be pasted into a terminal.
              <span
                aria-hidden="true"
                data-slot="command-snippet-prompt"
                data-prompt={prompt}
                className="me-[1ch] select-none text-muted-foreground before:content-[attr(data-prompt)]"
              />
            )}
            {line || "\u200b"}
          </span>
        ))}
      </code>
    </ScrollFade>
  );

  const row = (
    <div
      data-slot="command-snippet-row"
      // Commands read from left to right on every page.
      dir="ltr"
      className="flex min-w-0 items-start rounded-[inherit]"
    >
      {names.length > 0 ? (
        names.map((name) => (
          <TabsContent
            key={name}
            value={name}
            // Without a stop of its own: the box in it is one while it scrolls.
            tabIndex={-1}
            className="flex rounded-[inherit]"
          >
            {box}
          </TabsContent>
        ))
      ) : (
        <div data-slot="command-snippet-content" className="flex min-w-0 flex-1 rounded-[inherit]">
          {box}
        </div>
      )}
      {showCopyButton && (
        <CopyButton
          value={copied}
          label={say.copy(copied)}
          copiedLabel={say.copied}
          errorLabel={say.notCopied}
          size={size === "sm" ? "xs" : "sm"}
          className={cn("shrink-0 text-muted-foreground", look.copy)}
        />
      )}
    </div>
  );

  return usePart(
    "div",
    "command-snippet",
    cn(
      "w-full min-w-0 rounded-(--glowyx-command-snippet-radius,--theme(--radius-lg)) border",
      surfaces[surface],
      look.text,
    ),
    {
      ...props,
      style: { "--glowyx-command-snippet-lines": most, ...props.style } as CSSProperties,
      children:
        names.length > 0 ? (
          <Tabs
            value={shown}
            onValueChange={(next: string, details) => {
              onValueChange?.(next, details);
              if (details.isCanceled) return;
              setOwn(next);
              setChosen(next);
            }}
            className="gap-0 rounded-[inherit]"
          >
            <div
              data-slot="command-snippet-header"
              className="flex min-w-0 border-border border-b px-1 forced-colors:border-[CanvasText]"
            >
              <TabsList
                aria-label={say.tabs}
                className="gap-0 rounded-none bg-transparent p-0 forced-colors:border-0 forced-colors:p-0"
              >
                {names.map((name) => (
                  <TabsTrigger
                    key={name}
                    value={name}
                    className={cn(
                      "rounded-md font-medium after:inset-x-2 after:bottom-0 focus-visible:ring-inset data-active:bg-transparent data-active:shadow-none",
                      look.tab,
                    )}
                  >
                    {name}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>
            {row}
          </Tabs>
        ) : (
          row
        ),
    },
    ref,
    { "data-size": size, "data-surface": surface },
  );
});
