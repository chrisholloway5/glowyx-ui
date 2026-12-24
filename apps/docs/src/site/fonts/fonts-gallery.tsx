"use client";

import {
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Slider,
  Toggle,
  ToggleGroup,
} from "glowyx-ui";
import {
  type CSSProperties,
  type ReactNode,
  useCallback,
  useDeferredValue,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { withBasePath } from "../base-path";
import { chipClass } from "../chosen";
import { findPieces, type NameRow } from "../find-pieces";
import { useListQuery } from "../list-query";
import { TextLink } from "../prose";
import { loadRows } from "../search/rows";
import { type Gallery, GalleryContext, type Row } from "./gallery-context";
import { readSigns, type Signs } from "./signs";
import { LINE, LONGEST } from "./specimens";

const NAMES = ["text", "class", "script", "size"] as const;
/** The sizes one can ask for, in kB. */
const SIZES = ["20", "30", "40"];
/** Nobody reads a line that is smaller. Then the words take several. */
const SMALLEST = 18;

/** What each font can write: one small file, asked for with the first word that somebody types. */
function useSigns(wanted: boolean) {
  const [signs, setSigns] = useState<ReadonlyMap<string, Signs> | null>(null);
  useEffect(() => {
    if (!wanted || signs) return;
    let current = true;
    fetch(withBasePath("/fonts/signs.json"))
      .then((answer) => answer.json() as Promise<Record<string, string>>)
      .then((all) => {
        if (!current) return;
        setSigns(new Map(Object.entries(all).map(([id, text]) => [id, readSigns(text)])));
      })
      // Without it no line can say what its font lacks. All else works.
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [wanted, signs]);
  return signs;
}

/** The names that the site's search knows for fonts, asked for with the first word somebody looks for. */
function useNames(wanted: boolean, all: readonly Row[]) {
  const [names, setNames] = useState<readonly NameRow[] | null>(null);
  useEffect(() => {
    if (!wanted || names) return;
    let current = true;
    loadRows("fonts").then(
      (rows) => current && setNames(rows),
      // Without them the titles have to do.
      () => current && setNames(all.map(({ id, title }) => [id, title, "", "", ""])),
    );
    return () => {
      current = false;
    };
  }, [wanted, names, all]);
  return names;
}

/** How large the words can be, and in how many lines, for this width and number of signs. */
export function fitOf(width: number, signs: number, size: number, root = 16) {
  const wanted = (size / 16) * root;
  // A sign is about half as wide as it is high, and two thirds in a wide font.
  const line = Math.max((SMALLEST / 16) * root, Math.min(wanted, (1.9 * width) / signs));
  const all = signs * line * 0.65;
  return { line, rows: line < wanted && all > width * 1.3 ? Math.ceil(all / width) : 1 };
}

/** As the classes of the list have it, before script runs. */
const sizeFor = (width: number) => (width >= 700 ? 48 : width >= 440 ? 36 : 28);

export interface FontsGalleryProps {
  classes: readonly { id: string; title: string }[];
  scripts: readonly string[];
  /** The lines and pairings, drawn by the server. */
  children: ReactNode;
}

/** The gallery's words, size and filters, over lines that the server has drawn. */
export function FontsGallery({ classes, scripts, children }: FontsGalleryProps) {
  const id = useId();
  const [{ q, values }, change] = useListQuery(NAMES);
  const set = (name: (typeof NAMES)[number], value: string) =>
    change({ values: { [name]: value } });
  const typed = (values.text ?? "").slice(0, LONGEST);
  const text = useDeferredValue(typed.trim());

  const [size, setSize] = useState<number>();
  const [width, setWidth] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = list.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      const line = element.querySelector<HTMLElement>("li:not([hidden]) > [data-sample]");
      if (line) setWidth(line.clientWidth);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const rows = useRef(new Map<string, Row>());
  const [all, setAll] = useState<readonly Row[]>([]);
  const tell = useCallback((row: Row) => {
    rows.current.set(row.id, row);
  }, []);
  // The lines have told by now: the effects of what is inside run first.
  useEffect(() => setAll([...rows.current.values()]), []);

  // What the address asks for and nobody knows is left out.
  const kind = classes.find((each) => each.id === values.class)?.id;
  const script = scripts.find((each) => each === values.script);
  const most = SIZES.find((each) => each === values.size);
  const words = useDeferredValue(q).trim();
  const names = useNames(words !== "" && all.length > 0, all);
  const shown = useMemo(() => {
    // Until the names are there, the list stays as it is.
    const found = words && names ? new Set(findPieces(names, words).map(([id]) => id)) : null;
    if (all.length === 0 || !(found || kind || script || most)) return null;
    return new Set(
      all
        .filter(({ id, family }) => {
          if (found && !found.has(id)) return false;
          // A pairing is several fonts, so what is asked of one font leaves it out.
          if (!family) return !(kind || script || most);
          return (
            (!kind || family.class === kind) &&
            (!script || family.scripts.includes(script)) &&
            (!most || family.kb <= Number(most))
          );
        })
        .map(({ id }) => id),
    );
  }, [all, names, words, kind, script, most]);

  const families = all.filter(({ family }) => family);
  const pairings = all.length - families.length;
  const count = (rows: readonly Row[]) =>
    shown ? rows.filter(({ id }) => shown.has(id)).length : rows.length;
  const shownFonts = count(families);
  const shownPairings = shown ? shown.size - shownFonts : pairings;
  const status = [
    shown ? `${shownFonts} of ${families.length} fonts` : `${families.length} fonts`,
    ...(shownPairings > 0
      ? [`${shownPairings} ${shownPairings === 1 ? "pairing" : "pairings"}`]
      : []),
  ].join(", ");

  const now = size ?? (width ? sizeFor(width) : 48);
  const measured = Boolean(text || size) && width > 0;
  const root = measured
    ? Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
    : 16;
  const { line, rows: lines } = fitOf(width, [...(text || LINE)].length, now, root);
  const gallery = useMemo<Gallery>(
    () => ({ text, signs: null, shown, fit: `${width} ${line}`, rows: measured ? lines : 1, tell }),
    [text, shown, width, line, lines, measured, tell],
  );
  const signs = useSigns(text !== "");
  const value = useMemo(() => ({ ...gallery, signs }), [gallery, signs]);

  const nothing = shown?.size === 0;
  const clear = () => change({ q: "", values: { class: "", script: "", size: "" } });

  return (
    <GalleryContext value={value}>
      <div className="flex flex-col [--primary:var(--foreground)]">
        <div
          data-needs-script=""
          className="sticky top-(--head) z-20 -mx-4 flex items-end gap-6 border-border border-b bg-background px-4 pt-3 pb-4 sm:-mx-6 sm:px-6 md:mx-0 md:px-0"
        >
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Label htmlFor={`${id}-text`}>Your words</Label>
            <Input
              id={`${id}-text`}
              size="lg"
              value={typed}
              onValueChange={(next) => set("text", next)}
              maxLength={LONGEST}
              placeholder={LINE}
              autoComplete="off"
              spellCheck={false}
              dir="auto"
              className="text-lg"
            />
          </div>
          <Slider
            value={now}
            onValueChange={setSize}
            min={16}
            max={96}
            step={2}
            aria-label="Size of the words, in pixels"
            className="mb-1 hidden w-40 sm:flex"
          >
            <span aria-hidden="true" className="font-medium text-sm">
              Size
            </span>
            <span aria-hidden="true" className="text-muted-foreground text-sm tabular-nums">
              {now} px
            </span>
          </Slider>
        </div>

        <div
          data-needs-script=""
          className="flex flex-wrap items-center gap-3 border-border border-b py-3"
        >
          <ToggleGroup
            aria-label="Class"
            size="sm"
            variant="outline"
            value={[kind ?? "all"]}
            onValueChange={([next]) => set("class", !next || next === "all" ? "" : next)}
            className="max-sm:-mx-4 max-sm:w-[calc(100%+2rem)] max-sm:max-w-none max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:px-4 max-sm:py-1"
          >
            {[{ id: "all", title: "All" }, ...classes].map((each) => (
              <Toggle key={each.id} value={each.id} className={chipClass}>
                {each.title}
              </Toggle>
            ))}
          </ToggleGroup>
          <div className="flex min-w-0 grow gap-2 max-sm:w-full xl:justify-end">
            <Input
              type="search"
              size="sm"
              aria-label="Name or use"
              placeholder="Find"
              autoComplete="off"
              value={q}
              onValueChange={(next) => change({ q: next })}
              className="w-0 min-w-0 grow sm:w-40 sm:grow-0"
            />
            <Select
              value={script ?? ""}
              onValueChange={(next) => set("script", next ?? "")}
              items={[
                { value: "", label: "Script" },
                ...scripts.map((each) => ({ value: each, label: each })),
              ]}
            >
              <SelectTrigger size="sm" aria-label="Script" className="w-auto min-w-0 shrink-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Any script</SelectItem>
                {scripts.map((each) => (
                  <SelectItem key={each} value={each}>
                    {each}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={most ?? ""}
              onValueChange={(next) => set("size", next ?? "")}
              items={[
                { value: "", label: "File size" },
                ...SIZES.map((each) => ({ value: each, label: `Up to ${each} kB` })),
              ]}
            >
              <SelectTrigger size="sm" aria-label="File size" className="w-auto min-w-0 shrink-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Any file size</SelectItem>
                {SIZES.map((each) => (
                  <SelectItem key={each} value={each}>
                    Up to {each} kB
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <p role="status" className="pt-3 pb-1 text-muted-foreground text-sm tabular-nums">
          {all.length > 0 ? status : null}
        </p>

        {nothing ? (
          <div className="flex flex-col items-start gap-2 py-10">
            <p className="font-medium text-lg">No font here fits that.</p>
            <p className="text-muted-foreground">
              Try a shorter word, such as “serif” or “code”, or{" "}
              <button
                type="button"
                onClick={clear}
                className="cursor-pointer rounded-sm text-foreground underline underline-offset-4 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
              >
                show all {families.length}
              </button>
              . One that should be here can be{" "}
              <TextLink href="https://github.com/chrisholloway5/glowyx-ui/issues/new/choose">
                asked for on GitHub
              </TextLink>
              .
            </p>
          </div>
        ) : null}

        <div ref={list} className="@container">
          <div
            className="[--line:1.75rem] [--rows:1] @md:[--line:2.25rem] @4xl:[--line:3rem]"
            {...(measured && {
              style: { "--line": `${line}px`, "--rows": lines } as CSSProperties,
            })}
          >
            {children}
          </div>
        </div>
      </div>
    </GalleryContext>
  );
}
