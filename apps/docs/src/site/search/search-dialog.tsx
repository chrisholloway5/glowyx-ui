"use client";

import { cn } from "cn";
import {
  Button,
  Command,
  CommandEmpty,
  CommandFooter,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandItemText,
  CommandList,
  CommandStatus,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  isApple,
  Kbd,
} from "glowyx-ui";
import { ArrowRight, X } from "lucide-react";
import {
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { GITHUB_URL } from "../../content/site";
import { doors } from "../../generated/search";
import { withBasePath } from "../base-path";
import { focusPage } from "../focus-on-navigate";
import { SiteLink } from "../site-link";
import { IconDrawing, Outline } from "./drawing";
import { BROWSE, type Entry, type EntryGroup, entriesOf, sayCount, start, TRY } from "./entries";
import { CopyKeys, InstallButton, useInstall } from "./install";
import { noteOn } from "./notes";
import { Preview } from "./preview";
import { rank } from "./rank";
import type { Texts } from "./rows";
import { useLibrary } from "./use-library";
import { inFigures } from "./words";

/** A way into the site. scripts/docs/pages/search.ts writes them. */
export interface Door {
  title: string;
  href: string;
  /** What is behind it. */
  what: string;
  count: number;
  icon: readonly [lines: string, filled: string];
}

export interface SearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /**
   * What was typed before the dialog was there. It may still change until `onReady`. Each opening has
   * its own `id`.
   */
  begin: { id: number; query: string; enter: boolean };
  /** The field has the focus, and takes the keys itself. */
  onReady: () => void;
}

const ASK = `${GITHUB_URL}/issues/new?template=component_request.yml`;
const link =
  "font-medium text-foreground underline underline-offset-4 rounded-sm focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring";

const isModified = (event: MouseEvent) =>
  event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;

/** A link in the text, which closes the dialog when it opens in this tab. */
function TextLink({
  href,
  onChosen,
  children,
}: {
  href: string;
  onChosen: (href: string) => void;
  children: ReactNode;
}) {
  return (
    <SiteLink
      href={href}
      onClick={(event) => {
        if (!isModified(event)) onChosen(href);
      }}
      className={link}
    >
      {children}
    </SiteLink>
  );
}

function DoorRow({ entry }: { entry: Extract<Entry, { kind: "door" }> }) {
  const { title, what, count, icon } = entry.door;
  return (
    <CommandItem
      render={<SiteLink href={entry.href} />}
      data-entry={entry.id}
      className="gap-3 sm:py-3"
    >
      <Outline drawing={icon} className="size-5 text-muted-foreground @max-3xs:hidden" />
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{title} </span>
        <span className="block text-muted-foreground text-xs @max-3xs:hidden">{what} </span>
      </span>
      <span className="text-muted-foreground text-xs tabular-nums @max-[9rem]:hidden">
        {inFigures(count)}
      </span>
    </CommandItem>
  );
}

function HitRow({
  entry,
  texts,
}: {
  entry: Extract<Entry, { kind: "hit" }>;
  texts: Texts | undefined;
}) {
  const { row, folder, via, section, detail } = entry.hit;
  const [id, title, , tag] = row;
  // A drawing has no sentence. Until the sentences are here, their line is.
  const text = detail ?? (folder === "icons" ? undefined : (texts?.[id] ?? "\u00a0"));
  return (
    <CommandItem render={<SiteLink href={entry.href} />} data-entry={entry.id} className="gap-3">
      {folder === "icons" && <IconDrawing id={id} category={tag} className="size-5" />}
      <span className="min-w-0 flex-1">
        <span className="block">
          <CommandItemText className="font-medium">{title}</CommandItemText>
          {section && <span className="text-muted-foreground">› {section} </span>}
          {via && !section && via !== tag && (
            <span className="ms-1.5 text-muted-foreground text-xs">{via} </span>
          )}
        </span>
        {text !== undefined && (
          <span
            className={cn("block truncate text-muted-foreground text-xs", !detail && "lg:sr-only")}
          >
            {text}{" "}
          </span>
        )}
      </span>
      <span className="text-muted-foreground text-xs max-sm:hidden">{tag}</span>
    </CommandItem>
  );
}

function Row({ entry, texts }: { entry: Entry; texts: Texts | undefined }) {
  if (entry.kind === "door") return <DoorRow entry={entry} />;
  if (entry.kind === "hit") return <HitRow entry={entry} texts={texts} />;
  if (entry.kind === "try") {
    return (
      <CommandItem data-entry={entry.id} className="min-h-8 border border-input px-3 py-1">
        <span>{entry.label}</span>
      </CommandItem>
    );
  }
  return (
    <CommandItem
      render={<SiteLink href={entry.href} />}
      data-entry={entry.id}
      className="text-muted-foreground"
    >
      <span>{entry.label}</span>
      <ArrowRight aria-hidden="true" className="rtl:-scale-x-100" />
    </CommandItem>
  );
}

function renderGroup({ label }: EntryGroup | { label?: string | undefined }, rows: ReactNode) {
  if (label === BROWSE) {
    return (
      // Down goes down a column, and then to the top of the next.
      <CommandGroup
        className="sm:grid sm:grid-flow-col sm:grid-cols-2 sm:grid-rows-(--rows) sm:gap-x-1.5"
        style={{ "--rows": `repeat(${Math.ceil(doors.length / 2)}, auto)` } as CSSProperties}
      >
        {rows}
      </CommandGroup>
    );
  }
  return (
    <CommandGroup
      className={label === TRY ? "flex flex-wrap items-center gap-1.5 sm:mt-auto!" : undefined}
    >
      <CommandGroupLabel />
      {rows}
    </CommandGroup>
  );
}

/** What to say when nothing fits. */
function Nothing({ query, onChosen }: { query: string; onChosen: (href: string) => void }) {
  return (
    <>
      <p className="text-foreground">Nothing matches “{query}”.</p>
      <p className="mt-3">
        <TextLink href="/docs/components/" onChosen={onChosen}>
          See all components
        </TextLink>
        , or{" "}
        <a href={ASK} className={link}>
          ask for one on GitHub
        </a>
        .
      </p>
    </>
  );
}

function Search({
  begin,
  onReady,
  onChosen,
}: Pick<SearchDialogProps, "begin" | "onReady"> & {
  /** Somebody follows a link in here, which opens in this tab. */
  onChosen: (href: string) => void;
}) {
  const { library, named, pending, failed, retry } = useLibrary();
  const [query, setQuery] = useState(begin.query);
  const field = useRef<HTMLInputElement>(null);
  const isReady = useRef(false);
  /** For which words Enter was pressed before their answer was here. */
  const entered = useRef<string>(undefined);

  const typed = query.trim();
  const groups = useMemo(
    () => (typed && named ? rank(library, typed) : []),
    [library, named, typed],
  );
  const found = useMemo(() => entriesOf(groups), [groups]);
  const waiting = typed !== "" && pending && groups.length === 0;
  const list = typed ? found : start;
  const note = useMemo(
    () => (typed && named && !waiting ? noteOn(library, groups, typed) : undefined),
    [library, groups, typed, named, waiting],
  );

  // Which row the arrow keys are on is told by the field alone.
  const [current, setCurrent] = useState<string>();
  // biome-ignore lint/correctness/useExhaustiveDependencies: another list may give the row's id to another entry
  useEffect(() => {
    const input = field.current;
    if (!input) return;
    const look = () => {
      const row = document.getElementById(input.getAttribute("aria-activedescendant") ?? "");
      setCurrent(row?.dataset.entry);
    };
    look();
    const observer = new MutationObserver(look);
    observer.observe(input, { attributeFilter: ["aria-activedescendant"] });
    return () => observer.disconnect();
  }, [list]);
  const entry = typed
    ? found.flatMap(({ items }) => items).find(({ id }) => id === current)
    : undefined;
  const install = useInstall(entry);

  useEffect(() => {
    if (waiting || entered.current === undefined) return;
    const same = entered.current === typed;
    entered.current = undefined;
    const id = field.current?.getAttribute("aria-activedescendant");
    if (same && id) document.getElementById(id)?.click();
  }, [waiting, typed]);

  return (
    <Command<Entry>
      label="Search the docs"
      items={list}
      filter={null}
      query={query}
      onQueryChange={(next) => {
        entered.current = undefined;
        setQuery(next);
      }}
      onItemClick={(chosen, event) => {
        if (chosen.kind === "try") setQuery(chosen.label);
        else if (!isModified(event)) onChosen(chosen.href);
      }}
      loading={waiting}
      highlight={typed && !waiting ? "first" : "none"}
      labels={{ results: () => (typed ? sayCount(groups) : "") }}
      error={
        failed && (!named || (typed && groups.length === 0)) ? (
          <span className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            {named
              ? "Props and headings couldn’t load, so only names were searched."
              : "The list of pages couldn’t load."}
            <Button size="sm" variant="outline" onClick={retry}>
              Try again
            </Button>
          </span>
        ) : undefined
      }
      className="flex-1"
    >
      <CommandInput
        ref={field}
        placeholder="A name, a prop or a job"
        className="h-14 pe-16"
        {...(install.command && { "aria-keyshortcuts": isApple() ? "Meta+C" : "Control+C" })}
        onFocus={() => {
          if (isReady.current) return;
          isReady.current = true;
          setQuery(begin.query);
          if (begin.enter) entered.current = begin.query.trim();
          onReady();
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && waiting && !event.repeat && !event.nativeEvent.isComposing) {
            entered.current = typed;
          }
          install.onKeyDown(event);
        }}
      />
      {note && (
        <p className="shrink-0 border-border border-b bg-muted/50 px-3.5 py-3 text-sm">
          {note.text}{" "}
          <TextLink href={note.href} onChosen={onChosen}>
            {note.link}
          </TextLink>
        </p>
      )}
      <div className="flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col">
          <CommandList<Entry>
            renderGroup={renderGroup}
            className={cn(
              "@container max-h-none p-1.5 empty:flex-none",
              !typed && "flex flex-col sm:p-2.5",
            )}
          >
            {(item) => <Row entry={item} texts={library.texts} />}
          </CommandList>
          <CommandEmpty className="text-pretty py-14">
            {(words) => <Nothing query={words} onChosen={onChosen} />}
          </CommandEmpty>
        </div>
        {typed && found.length > 0 && (
          <div
            aria-hidden="true"
            className="flex w-80 shrink-0 flex-col border-border border-s bg-muted/40 max-lg:hidden"
          >
            <div className="min-h-0 flex-1 overflow-hidden">
              <Preview entry={entry} texts={library.texts} />
            </div>
            {install.command && (
              <div className="border-border border-t p-2">
                <InstallButton install={install} />
              </div>
            )}
          </div>
        )}
      </div>
      <CommandFooter className="min-h-9 max-sm:hidden">
        <span aria-hidden="true" className="flex items-center gap-1.5">
          <Kbd>↑</Kbd>
          <Kbd>↓</Kbd> to move, <Kbd>Enter</Kbd>
          <span>
            to open
            {install.command && (
              <span className="lg:hidden">
                , <CopyKeys /> {install.status === "copied" ? "copied" : "to copy its command"}
              </span>
            )}
          </span>
        </span>
        <span role="status" className="sr-only">
          {install.status === "copied" && `Copied: ${install.command}`}
          {install.status === "failed" && "The command couldn’t be copied."}
        </span>
        <CommandStatus className="ms-auto" />
      </CommandFooter>
    </Command>
  );
}

/** Search over everything the site has. The header's button loads it when it is asked for. */
export function SearchDialog({ open, onOpenChange, begin, onReady }: SearchDialogProps) {
  /** The address of the link that closed it. */
  const chosen = useRef<string>(undefined);
  useEffect(() => {
    if (open) chosen.current = undefined;
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        // On another page the focus goes along with the visitor. On this one it goes to the place.
        finalFocus={() => {
          if (chosen.current === undefined) return true;
          const { pathname, hash } = new URL(withBasePath(chosen.current), location.href);
          if (pathname === location.pathname) focusPage(hash);
          return false;
        }}
        className="max-h-[calc(100dvh-2rem)] max-w-xl gap-0 self-start overflow-hidden p-0 sm:mt-[6dvh] sm:h-[min(33rem,calc(94dvh-3rem))] lg:max-w-4xl"
      >
        <DialogTitle className="sr-only">Search the docs</DialogTitle>
        <Search
          // Asked for again while it still closes, it starts anew, as it does once it is closed.
          key={begin.id}
          begin={begin}
          onReady={onReady}
          onChosen={(href) => {
            chosen.current = href;
            onOpenChange(false);
          }}
        />
        <DialogClose
          render={
            <Button variant="outline" size="sm" className="absolute end-3 top-3 px-2 text-xs" />
          }
        >
          <span className="sr-only">Close search</span>
          <span className="pointer-coarse:hidden">Esc</span>
          <X aria-hidden="true" className="hidden pointer-coarse:block" />
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
