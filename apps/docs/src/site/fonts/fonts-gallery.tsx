"use client";

import { cn } from "cn";
import {
  Input,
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
  useMemo,
  useRef,
  useState,
} from "react";
import { withBasePath } from "../base-path";
import { chipClass } from "../chosen";
import { findPieces, type NameRow } from "../find-pieces";
import { focusFilter, type Press } from "../focus-on-navigate";
import { useListQuery } from "../list-query";
import { PartLink, TextLink } from "../prose";
import { loadRows } from "../search/rows";
import { lettersIn } from "./fit";
import { type Gallery, GalleryContext, type Row } from "./gallery-context";
import { missingSigns, readSigns, type Signs } from "./signs";
import { LINE, LONGEST } from "./specimens";
import { WordsField } from "./words";

/** `signs=all`: only the fonts that can write every sign of the visitor's words. */
const NAMES = ["text", "class", "script", "size", "signs"] as const;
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

/** How large the words can be, and in how many lines, for this width and number of letters. */
export function fitOf(width: number, letters: number, size: number, root = 16) {
  const wanted = (size / 16) * root;
  // A letter is about half as wide as it is high, and two thirds in a wide font.
  const line = Math.max((SMALLEST / 16) * root, Math.min(wanted, (1.9 * width) / letters));
  const all = letters * line * 0.65;
  return { line, rows: line < wanted && all > width * 1.3 ? Math.ceil(all / width) : 1 };
}

/** As the classes of the list have it, before script runs. */
const sizeFor = (width: number) => (width >= 700 ? 48 : width >= 440 ? 36 : 28);

export interface FontsGalleryProps {
  classes: readonly { id: string; title: string }[];
  scripts: readonly string[];
  /** What stands below the long list: a heading's id, and the words of the link to it. */
  parts: readonly { id: string; title: string }[];
  /** The lines and pairings, drawn by the server. */
  children: ReactNode;
}

/** The gallery's words, size and filters, over lines that the server has drawn. */
export function FontsGallery({ classes, scripts, parts, children }: FontsGalleryProps) {
  const [{ q, values }, change] = useListQuery(NAMES);
  const set = (name: (typeof NAMES)[number], value: string) =>
    change({ values: { [name]: value } });
  const typed = (values.text ?? "").slice(0, LONGEST);
  const text = useDeferredValue(typed.trim());

  const [size, setSize] = useState<number>();
  const [bold, setBold] = useState(false);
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
  const signs = useSigns(text !== "");
  const missing = useMemo(
    () =>
      text && signs
        ? new Map([...signs].map(([id, has]) => [id, missingSigns(has, text)] as const))
        : null,
    [text, signs],
  );
  const lacks = useCallback(
    ({ id, family }: Row) => !family?.partial && (missing?.get(id)?.length ?? 0) > 0,
    [missing],
  );
  const whole = values.signs === "all" && missing !== null;
  const shown = useMemo(() => {
    // Until the names are there, the list stays as it is.
    const found = words && names ? new Set(findPieces(names, words).map(([id]) => id)) : null;
    if (all.length === 0 || !(found || kind || script || most || whole)) return null;
    return new Set(
      all
        .filter((row) => {
          const { id, family } = row;
          if (found && !found.has(id)) return false;
          // A pairing is several fonts, so what is asked of one font leaves it out.
          if (!family) return !(kind || script || most || whole);
          return (
            (!kind || family.class === kind) &&
            (!script || family.scripts.includes(script)) &&
            // A font in a hundred files has no size that one could ask for.
            (!most || (family.kb !== undefined && family.kb <= Number(most))) &&
            !(whole && lacks(row))
          );
        })
        .map(({ id }) => id),
    );
  }, [all, names, words, kind, script, most, whole, lacks]);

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
  const { line, rows: lines } = fitOf(width, lettersIn(text || LINE), now, root);
  const asked = useMemo<Gallery>(
    () => ({
      text,
      missing,
      weight: bold ? 700 : 400,
      shown,
      fit: `${width} ${line}`,
      rows: measured ? lines : 1,
      tell,
    }),
    [text, missing, bold, shown, width, line, lines, measured, tell],
  );
  // Five hundred lines are drawn anew for it, so what was pressed shows that first and they follow.
  const gallery = useDeferredValue(asked);
  const someLack = missing !== null && families.some(lacks);

  const nothing = shown?.size === 0;
  const clear = (press: Press) => {
    change({ q: "", values: { class: "", script: "", size: "", signs: "" } });
    focusFilter(press);
  };

  return (
    <GalleryContext value={gallery}>
      <div className="@container flex flex-col [--primary:var(--foreground)]">
        <div
          data-needs-script=""
          data-words-bar=""
          className="sticky top-(--head) z-20 -mx-(--gutter) flex items-end gap-3 sm:gap-6 border-border border-b bg-background px-(--gutter) pt-3 pb-4 md:mx-0 md:px-0"
        >
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <WordsField typed={typed} onType={(next) => set("text", next)} own={LINE} />
          </div>
          <Toggle
            variant="outline"
            aria-label="Bold"
            pressed={bold}
            onPressedChange={setBold}
            className={cn("mb-0.5 w-10 shrink-0 font-extrabold", chipClass)}
          >
            B
          </Toggle>
          <Slider
            value={now}
            onValueChange={setSize}
            min={16}
            max={96}
            step={2}
            aria-label="Size of the words, in pixels"
            className="mb-1 hidden w-40 @lg:flex"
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
            className="max-sm:-mx-(--gutter) max-sm:w-[calc(100%+2*var(--gutter))] max-sm:max-w-none max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:px-(--gutter) max-sm:py-1"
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
        <div className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2 pt-2 text-muted-foreground text-sm">
          <p role="status" className="tabular-nums">
            {all.length > 0 ? status : null}
          </p>
          {someLack ? (
            <Toggle
              size="sm"
              variant="outline"
              pressed={whole}
              onPressedChange={(on) => set("signs", on ? "all" : "")}
              className={chipClass}
            >
              Only fonts with all your signs
            </Toggle>
          ) : null}
          {/* The list above them is long: nobody would find them by scrolling. */}
          {shown ? null : (
            <p className="flex gap-4 sm:ms-auto">
              {parts.map(({ id, title }) => (
                <PartLink key={id} to={id}>
                  {title}
                </PartLink>
              ))}
            </p>
          )}
        </div>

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

        <noscript>
          <p className="pt-3 text-muted-foreground">
            Without script these lines stand in the fonts of your own device. The page of each font
            shows the font itself.
          </p>
        </noscript>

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
