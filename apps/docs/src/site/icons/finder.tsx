"use client";

import {
  Button,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "glowyx-ui";
import { Search } from "lucide-react";
import {
  type ComponentType,
  useDeferredValue,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { iconWord } from "../../content/icon-word.ts";
import { icons } from "../../generated/icons";
import { iconGroups } from "../../lists/groups";
import { findPieces } from "../find-pieces";
import { focusFilter, type Press } from "../focus-on-navigate";
import { useListQuery } from "../list-query";
import { LoadFailed } from "../load-failed";
import { TextLink } from "../prose";
import { readHex } from "../read-color";
import {
  type Art,
  DEFAULT_LOOK,
  type IconStyle,
  isIconStyle,
  isTheme,
  type Look,
  type Shapes,
  SIZES,
} from "./art";
import { IconGrid, type IconGroup } from "./icon-grid";
import type { IconSheetProps } from "./icon-sheet";
import { loadTags } from "./load";
import { ColorSettings, SizeSlider, StyleSwitch } from "./look-settings";
import { type IconName, iconRow, suggestions, type Tags } from "./rows";
import { useOpened } from "./use-opened";
import { useShapes } from "./use-shapes";

const NAMES = ["category", "style", "size", "color", "tone", "icon"] as const;
const isCategory = (text: string | undefined): text is string =>
  text !== undefined && Object.hasOwn(iconGroups, text);
const titleOf = (category: string) => iconGroups[category]?.title ?? category;

/** Each icon by its id, with its category. */
const byId = new Map(
  icons.flatMap(([category, names]) =>
    names.map((icon): [string, { icon: IconName; category: string }] => [
      icon[0],
      { icon, category },
    ]),
  ),
);

const partsOf = ({ icon: [id] }: { icon: IconName }) => id.split("-").length;
/** Of icons that fit equally well, the plain thing comes first: Trash before File with minus. */
const plainFirst = [...byId.values()].sort((a, b) => partsOf(a) - partsOf(b));

/** Under what stays at the top, the list fades out. */
const FADE =
  "after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-2 after:bg-linear-to-b after:from-background after:to-transparent";

const ALL = "all";
const choices = [
  { value: ALL, label: "All categories" },
  ...icons.map(([category]) => ({ value: category, label: titleOf(category) })),
];

/** A number of the address between two others, or 0. */
const numberOf = (text: string | undefined, min: number, max: number) => {
  const value = Math.round(Number(text));
  return value >= min && value <= max ? value : 0;
};

/** What the address says of the looks. What it can't mean is left out. */
function lookOf(values: Readonly<Record<string, string>>): Look {
  const { size, color = "", tone } = values;
  return {
    size: numberOf(size, SIZES[0], SIZES[1]) || DEFAULT_LOOK.size,
    color: isTheme(color) ? color : (readHex(color) ?? ""),
    tone: numberOf(tone, 1, 100),
  };
}

/** The tags of all icons, a moment after the page has woken up. Names are found without them. */
function useTags(): { tags?: Tags; settled: boolean } {
  const [state, setState] = useState<{ tags?: Tags; settled: boolean }>({ settled: false });
  useEffect(() => {
    let current = true;
    loadTags().then(
      (loaded) => {
        if (current) setState({ tags: loaded, settled: true });
      },
      () => {
        if (current) setState({ settled: true });
      },
    );
    return () => {
      current = false;
    };
  }, []);
  return state;
}

/** The part that shows one icon, which is fetched when somebody is about to open one. */
function useSheet() {
  const [Sheet, setSheet] = useState<ComponentType<IconSheetProps>>();
  const [failed, setFailed] = useState(false);
  const asked = useRef(false);
  const load = () => {
    if (asked.current) return;
    asked.current = true;
    setFailed(false);
    import("./icon-sheet").then(
      (file) => setSheet(() => file.IconSheet),
      () => {
        asked.current = false;
        setFailed(true);
      },
    );
  };
  return { Sheet, load, failed };
}

export interface IconFinderProps {
  /** The page of one category. Without it, all icons and a way to choose. */
  category?: string;
  /** Shapes that stand in the HTML, in outline: those a visitor sees first. */
  first: Shapes;
  /** One icon in all its styles, for the switch between them. */
  sample: Readonly<Record<IconStyle, Art>> | undefined;
  /** Whether the version on npm has the icons. */
  onNpm: boolean;
}

/**
 * All drawn icons, to find one by its name or its use, see all of them in a style, size and colour,
 * and open one to copy it. Everything that is chosen stands in the address.
 */
export function IconFinder({ category: only, first, sample, onNpm }: IconFinderProps) {
  const inputId = useId();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, change] = useListQuery(NAMES);
  const { q, values } = query;
  const { open, close } = useOpened(query, NAMES, change);
  const { tags, settled } = useTags();
  const { Sheet, load: loadSheet, failed: sheetFailed } = useSheet();

  const chosen = isCategory(values.category) ? values.category : undefined;
  const category = only ?? chosen;
  const style = isIconStyle(values.style) ? values.style : "outline";
  const look = lookOf(values);
  const opened = byId.get(values.icon ?? "");
  // It stays while its sheet closes.
  const [last, setLast] = useState(opened);
  if (opened && opened !== last) setLast(opened);
  const shown = opened ?? last;
  const words = useDeferredValue(q.trim());

  const rows = useMemo(
    () => plainFirst.map(({ icon, category }) => iconRow(icon, titleOf(category), tags?.[icon[0]])),
    [tags],
  );
  const { groups, elsewhere } = useMemo(() => {
    const within = icons.filter(([id]) => !category || id === category);
    if (!words) {
      const all = within.map(
        ([id, names]): IconGroup => ({
          id,
          title: titleOf(id),
          icons: names,
          // The page of one category has its name already.
          ...(only ? { quiet: true } : { href: `/docs/icons/${id}/` }),
        }),
      );
      return { groups: all, elsewhere: 0 };
    }
    const found = findPieces(rows, words).flatMap(([id]) => byId.get(id) ?? []);
    const here = found.filter((one) => !category || one.category === category);
    const best: IconGroup = {
      id: "found",
      title: `Best matches for “${words}”`,
      icons: here.map(({ icon }) => icon),
    };
    return { groups: here.length > 0 ? [best] : [], elsewhere: found.length - here.length };
  }, [words, category, rows, only]);
  const count = groups.reduce((sum, group) => sum + group.icons.length, 0);
  const total = category ? (iconGroups[category]?.count ?? 0) : byId.size;

  const jump = useRef(false);
  const start = useRef<HTMLDivElement>(null);
  // Somebody who looks for another thing from far down the list wants its first icons.
  // biome-ignore lint/correctness/useExhaustiveDependencies: another list is what it waits for
  useLayoutEffect(() => {
    if (!jump.current || !start.current) return;
    jump.current = false;
    const { scrollMarginTop } = getComputedStyle(start.current);
    if (start.current.getBoundingClientRect().top < Number.parseFloat(scrollMarginTop))
      start.current.scrollIntoView({ block: "start", behavior: "instant" });
  }, [groups]);

  const shapes = useShapes(root, { style, category, first, list: groups });
  const isOpen = opened !== undefined;
  useEffect(() => {
    if (isOpen) loadSheet();
  });

  const set = (name: (typeof NAMES)[number], value: string) =>
    change({ values: { [name]: value } });
  const seek = (given: Parameters<typeof change>[0]) => {
    jump.current = true;
    change(given);
  };
  const setLook = ({ size, color, tone }: Partial<Look>) =>
    change({
      values: {
        ...(size !== undefined && { size: size === DEFAULT_LOOK.size ? "" : `${size}` }),
        ...(color !== undefined && { color: color.replace("#", "") }),
        ...(tone !== undefined && { tone: tone ? `${tone}` : "" }),
      },
    });
  const setCategory = (next: string) => seek({ values: { category: next } });

  // The icons before and after the open one, in the order of the list and round its ends.
  const inList = groups.flatMap(({ icons: names }) => names);
  const at = inList.findIndex(([id]) => id === shown?.icon[0]);
  const beside = (by: number) => {
    const next = inList[(at + by + inList.length) % inList.length];
    return at >= 0 && inList.length > 1 && next ? byId.get(next[0]) : undefined;
  };

  return (
    <div className="@container flex flex-col">
      <div
        className={`${FADE} sticky top-(--head) z-10 -mx-1 flex gap-3 bg-background px-1 pt-2 pb-1 [@media(scripting:none)]:hidden`}
      >
        <div className="relative min-w-0 flex-1">
          <label htmlFor={inputId} className="sr-only">
            Find an icon
          </label>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute start-3 top-1/2 z-10 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            ref={input}
            id={inputId}
            type="search"
            size="lg"
            autoComplete="off"
            spellCheck={false}
            placeholder="A thing or a job, such as delete"
            value={q}
            onValueChange={(next) => seek({ q: next })}
            onKeyDown={(event) => {
              const cell = root.current?.querySelector<HTMLElement>("[data-icon]");
              if (event.key === "ArrowDown" && cell) {
                event.preventDefault();
                cell.focus();
              } else if (event.key === "Enter" && q.trim()) {
                // The list may still be a letter behind.
                const [best] = findPieces(rows, q).filter(
                  ([id]) => !category || byId.get(id)?.category === category,
                );
                if (best) open(best[0]);
              }
            }}
            className="ps-9"
          />
        </div>
        {only ? null : (
          <CategorySelect
            value={chosen}
            onValueChange={setCategory}
            size="lg"
            className="w-48 @max-2xl:hidden"
          />
        )}
      </div>
      {/* In a high and wide window it stays too: a look is chosen while looking at any of the icons. */}
      <div
        className={`${FADE} -mx-1 flex flex-wrap items-center gap-x-6 gap-y-2 bg-background px-1 pt-2 pb-2 [@media(scripting:none)]:hidden [@media(min-height:44rem)]:@2xl:sticky [@media(min-height:44rem)]:@2xl:top-[calc(var(--head)+3.75rem)] [@media(min-height:44rem)]:@2xl:z-10 @max-2xl:after:hidden [@media(max-height:43.99rem)]:after:hidden`}
      >
        <StyleSwitch
          value={style}
          onValueChange={(next) => set("style", next === "outline" ? "" : next)}
          arts={sample}
          className="@2xl:w-96"
        />
        <SizeSlider
          value={look.size}
          onValueChange={(size) => setLook({ size })}
          className={`w-auto min-w-32 flex-1 @2xl:max-w-48 ${only ? "" : "@max-2xl:hidden"}`}
        />
        <ColorSettings
          look={look}
          duotone={style === "duotone"}
          onChange={setLook}
          className={only ? "" : "@max-2xl:hidden"}
        />
        {/* On a phone one row holds both, so that the first icons are in the window. */}
        {only ? null : (
          <div className="flex w-full gap-2 @2xl:hidden">
            <CategorySelect value={chosen} onValueChange={setCategory} className="min-w-0 flex-1" />
            <ColorSettings look={look} duotone={style === "duotone"} withSize onChange={setLook} />
          </div>
        )}
        <p
          role="status"
          className="sr-only text-muted-foreground text-sm tabular-nums @4xl:not-sr-only @4xl:ms-auto"
        >
          {words
            ? `${count} of ${total.toLocaleString("en")} icons`
            : `${total.toLocaleString("en")} icons`}
        </p>
      </div>
      <div
        ref={start}
        className="scroll-mt-[calc(var(--head)+3.75rem)] pt-4 [@media(min-height:44rem)]:@2xl:scroll-mt-[calc(var(--head)+8.25rem)]"
      />
      {shapes.failed || (sheetFailed && opened) ? (
        <div className="pb-6">
          <LoadFailed what="style" retry={shapes.failed ? shapes.retry : loadSheet} />
        </div>
      ) : null}
      {count === 0 && settled ? (
        <NothingFound
          words={words}
          where={category ? titleOf(category) : undefined}
          elsewhere={elsewhere}
          hints={suggestions(rows, words)}
          onWords={(next) => {
            seek({ q: next, values: only ? {} : { category: "" } });
            input.current?.focus();
          }}
          {...(!only && {
            onEverywhere: (press: Press) => {
              seek({ values: { category: "" } });
              focusFilter(press);
            },
          })}
        />
      ) : null}
      <IconGrid
        root={root}
        groups={groups}
        first={first}
        look={look}
        waiting={shapes.waiting}
        onOpen={open}
        onWarm={loadSheet}
      />
      {Sheet && shown ? (
        <Sheet
          open={isOpen}
          id={shown.icon[0]}
          title={shown.icon[1]}
          mirror={shown.icon[2] === 1}
          category={shown.category}
          word={iconWord(titleOf(shown.category))}
          tags={tags?.[shown.icon[0]] ?? []}
          style={style}
          look={look}
          onNpm={onNpm}
          onStyle={(next) => set("style", next === "outline" ? "" : next)}
          onWords={(next) => {
            jump.current = true;
            close({ q: next, ...(!only && { values: { category: "" } }) });
          }}
          previous={beside(-1)}
          next={beside(1)}
          onMove={open}
          onClose={close}
          focusAfter={(id) =>
            root.current?.querySelector<HTMLElement>(`[data-icon="${id}"]`) ?? input.current
          }
        />
      ) : null}
    </div>
  );
}

function CategorySelect({
  value,
  onValueChange,
  size,
  className,
}: {
  value: string | undefined;
  /** "" for all. */
  onValueChange: (category: string) => void;
  size?: "lg";
  className?: string;
}) {
  return (
    <Select
      items={choices}
      value={value ?? ALL}
      onValueChange={(next) => onValueChange(next && next !== ALL ? next : "")}
    >
      <SelectTrigger aria-label="Category" size={size} className={className}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {choices.map(({ value, label }) => (
          <SelectItem key={value} value={value}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Says so, and gives something that does find one. */
function NothingFound({
  words,
  where,
  elsewhere,
  hints,
  onWords,
  onEverywhere,
}: {
  words: string;
  /** The category that is searched. */
  where: string | undefined;
  /** How many fit in other categories. */
  elsewhere: number;
  hints: readonly string[];
  onWords: (words: string) => void;
  onEverywhere?: (press: Press) => void;
}) {
  const more = `Show ${elsewhere} ${elsewhere === 1 ? "icon" : "icons"} in other categories`;
  return (
    <div className="flex flex-col items-start gap-4 rounded-lg border border-border border-dashed p-6 sm:p-10">
      <p className="font-semibold text-lg">
        No icon{where ? ` in ${where}` : ""} fits “{words}”.
      </p>
      {elsewhere > 0 ? (
        onEverywhere ? (
          <Button variant="outline" onClick={onEverywhere}>
            {more}
          </Button>
        ) : (
          <TextLink href={`/docs/icons/?q=${encodeURIComponent(words)}`}>{more}</TextLink>
        )
      ) : hints.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-muted-foreground">Look for</span>
          {hints.map((hint) => (
            <Button key={hint} variant="outline" size="sm" onClick={() => onWords(hint)}>
              {hint}
            </Button>
          ))}
        </div>
      ) : null}
      <p className="text-muted-foreground text-sm">
        Logos of brands aren’t among these icons:{" "}
        <TextLink href="https://simpleicons.org">Simple Icons</TextLink> has them. Is something else
        missing?{" "}
        <TextLink href="https://github.com/chrisholloway5/glowyx-ui/issues/new/choose">
          Ask for it on GitHub
        </TextLink>
        .
      </p>
    </div>
  );
}
