"use client";

import { cn } from "cn";
import { CircleHelpIcon, TriangleAlertIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ReactNode,
  useEffect,
  useId,
  useRef,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useRemembered } from "../../hooks/use-remembered.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import {
  type Allergen,
  type AllergenChoice,
  type AllergenDiet,
  type AllergenFacts,
  allergenCode,
  allergenFit,
  euAllergens,
} from "../../lib/allergen-facts.js";
import { type Tone, toneSurfaces } from "../../lib/tone-styles.js";
import { Button } from "./button.js";
import { CheckboxList } from "./checkbox-list.js";
import { ChoiceChip, ChoiceChips } from "./choice-chips.js";

/** The words that the filter writes itself. */
export interface AllergenFilterLabels {
  /** Above the allergens. Default "Leave out". */
  allergens: string;
  /** Above the diets. Default "Diet". */
  diets: string;
  /** Takes everything off. Default "Clear". */
  clear: string;
  /**
   * The line below, from `count`. Default "12 of 30 dishes fit, and 18 are hidden. 4 don't say enough to
   * tell."
   */
  result: (count: {
    all: number;
    fit: number;
    /** How many of the others say too little. */
    unknown: number;
    /** Whether anything is chosen. */
    isChosen: boolean;
    mode: "mark" | "hide";
  }) => string;
  /** With a `storageKey`. Default "Kept on this device only." */
  kept: string;
}

const dishes = (count: number) => (count === 1 ? "1 dish" : `${count} dishes`);

const english: AllergenFilterLabels = {
  allergens: "Leave out",
  diets: "Diet",
  clear: "Clear",
  result: ({ all, fit, unknown, isChosen, mode }) => {
    if (!isChosen) return dishes(all);
    const rest = all - fit;
    const hidden =
      mode === "hide" && rest > 0 ? `, and ${rest} ${rest === 1 ? "is" : "are"} hidden` : "";
    const open =
      unknown === 1
        ? " 1 doesn't say enough to tell."
        : unknown > 0
          ? ` ${unknown} don't say enough to tell.`
          : "";
    return `${fit} of ${dishes(all)} ${fit === 1 ? "fits" : "fit"}${hidden}.${open}`;
  },
  kept: "Kept on this device only.",
};

const nothing: AllergenChoice = { without: [], diets: [] };
const isText = (each: unknown): each is string => typeof each === "string";
const sameItems = (a: readonly string[] = [], b: readonly string[] = []) =>
  a.length === b.length && a.every((item) => b.includes(item));
const sameChoice = (a: AllergenChoice, b: AllergenChoice) =>
  sameItems(a.without, b.without) && sameItems(a.diets, b.diets);
const isEmpty = (choice: AllergenChoice) => sameChoice(choice, nothing);

/** What was stored, if it is a choice. */
function parseChoice(raw: unknown): AllergenChoice | undefined {
  const { without, diets } = (raw ?? {}) as Partial<AllergenChoice>;
  if (!Array.isArray(without)) return undefined;
  return {
    without: without.filter(isText),
    diets: Array.isArray(diets) ? diets.filter(isText) : [],
  };
}

export interface AllergenFilterOwnProps {
  /** What can be left out. Default: the fourteen that food is labelled with in the EU and the UK. */
  allergens?: readonly Allergen[] | undefined;
  /** The diets that a dish can suit, such as vegan. Default none. */
  diets?: readonly AllergenDiet[] | undefined;
  /** What is chosen, when you control it. */
  value?: AllergenChoice | undefined;
  /** What is chosen at the start. Default nothing. */
  defaultValue?: AllergenChoice | undefined;
  /** Runs with each choice, and with one that `storageKey` has brought back. */
  onValueChange?: ((value: AllergenChoice) => void) | undefined;
  /**
   * What your page does with the dishes that don't fit: it marks them or it hides them. The line below says
   * how many are hidden. Default `"mark"`.
   */
  mode?: "mark" | "hide" | undefined;
  /** Chips, or checkboxes with their words in columns. Default `"chips"`. */
  view?: "chips" | "list" | undefined;
  /** Chips of 28, 32 or 40px, and rows to match. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** How many dishes there are and fit, as `allergenCount` gives it. Without it no line says so. */
  count?: { all: number; fit: number; unknown?: number | undefined } | undefined;
  /**
   * Keeps the choice under this name in the visitor's own browser, and nowhere else. Not together with
   * `value`.
   */
  storageKey?: string | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<AllergenFilterLabels> | undefined;
  /** What stands below, such as a sentence for people with an allergy. */
  children?: ReactNode | undefined;
}

export type AllergenFilterProps = AllergenFilterOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, keyof AllergenFilterOwnProps>;

/**
 * Asks what somebody can't eat. It judges no dish: `allergenFit` does, and your page marks or hides those
 * that don't fit. A form around it sends nothing of it.
 */
export const AllergenFilter = forwardRef<HTMLDivElement, AllergenFilterProps>(
  function AllergenFilter(
    {
      allergens = euAllergens,
      diets = [],
      value: givenValue,
      defaultValue = nothing,
      onValueChange,
      mode = "mark",
      view = "chips",
      size = "md",
      count,
      storageKey,
      disabled,
      labels,
      className,
      children,
      ...props
    },
    forwardedRef,
  ) {
    const words = { ...english, ...labels };
    const root = useRef<HTMLDivElement>(null);
    const ref = useMergedRefs(root, forwardedRef);
    const id = useId();
    const { announce, region } = useAnnounce();
    const key = givenValue === undefined ? storageKey : undefined;
    const kept = useRemembered(key, { defaultValue, parse: parseChoice });
    const value = givenValue ?? kept.value;
    const isChosen = !isEmpty(value);

    /** What the page has heard of last. */
    const told = useRef(defaultValue);
    const tell = useStableCallback((next: AllergenChoice) => {
      if (sameChoice(told.current, next)) return;
      told.current = next;
      onValueChange?.(next);
    });
    // What was stored, or chosen in another tab.
    const { known, value: found } = kept;
    useEffect(() => {
      if (key && known) tell(found);
    }, [key, known, found, tell]);

    const hasActed = useRef(false);
    const change = (next: AllergenChoice) => {
      hasActed.current = true;
      told.current = next;
      if (givenValue === undefined) {
        // It tells about somebody's health, so nothing is left behind once it is empty.
        if (isEmpty(next) && isEmpty(defaultValue)) kept.forget();
        else kept.setValue(next);
      }
      onValueChange?.(next);
    };

    const result =
      count === undefined
        ? ""
        : words.result({
            ...{ all: count.all, fit: count.fit, unknown: count.unknown ?? 0 },
            ...{ isChosen, mode },
          });
    const heard = useRef(result);
    useEffect(() => {
      if (heard.current === result) return;
      heard.current = result;
      if (hasActed.current) announce(result);
    }, [announce, result]);

    const group = (
      part: "without" | "diets",
      title: string,
      options: readonly Allergen[],
      chosen: readonly string[],
    ) => {
      // One that is chosen and gone from the list still leaves dishes out, so it has to be seen.
      const lost = chosen.filter((each) => !options.some((option) => option.id === each));
      const all = [...options, ...lost.map((each) => ({ id: each, label: each }) as Allergen)];
      const shared = {
        "aria-labelledby": `${id}${part}`,
        size,
        disabled,
        value: chosen,
        onValueChange: (next: string[]) =>
          change({ without: value.without, diets: value.diets ?? [], [part]: next }),
      };
      return (
        <div data-slot={`allergen-filter-${part}`} className="flex min-w-0 flex-col gap-2">
          <p
            data-slot="allergen-filter-title"
            // The button beside it is as high as this.
            className="flex min-h-7 items-center gap-3 font-medium text-sm"
          >
            <span
              id={`${id}${part}`}
              data-slot="allergen-filter-title-text"
              className="min-w-0 flex-1 wrap-anywhere"
            >
              {title}
            </span>
            {part === "without" && (
              // As wide as the button, whatever its word is in another language.
              <span
                aria-hidden="true"
                data-slot="allergen-filter-room"
                className="invisible h-0 shrink-0 px-3"
              >
                {words.clear}
              </span>
            )}
          </p>
          {view === "chips" ? (
            <ChoiceChips multiple {...shared}>
              {all.map((each) => (
                <ChoiceChip key={each.id} value={each.id} icon={each.icon}>
                  <bdi>{each.label}</bdi>
                </ChoiceChip>
              ))}
            </ChoiceChips>
          ) : (
            <CheckboxList
              {...shared}
              columns={3}
              search={false}
              options={all.map((each) => ({ value: each.id, label: each.label }))}
            />
          )}
        </div>
      );
    };

    return (
      <div
        {...props}
        ref={ref}
        data-slot="allergen-filter"
        data-view={view}
        className={cn(
          "relative flex w-full min-w-0 flex-col gap-3 text-foreground text-sm",
          className,
        )}
      >
        {group("without", words.allergens, allergens, value.without)}
        {/* Diets that another page has kept under the same name still leave dishes out. */}
        {(diets.length > 0 || Boolean(value.diets?.length)) &&
          group("diets", words.diets, diets, value.diets ?? [])}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={disabled}
          data-slot="allergen-filter-clear"
          // Its place is kept, so that no chip moves when the first one is pressed.
          className={cn("absolute end-0 top-0 h-7 px-3", !isChosen && "invisible")}
          onClick={() => {
            change({ without: [], diets: [] });
            // It goes, and the focus with it.
            root.current?.querySelector<HTMLElement>("[role=checkbox]")?.focus();
          }}
        >
          {words.clear}
        </Button>
        {result && (
          <p data-slot="allergen-filter-result" className="font-medium tabular-nums">
            {result}
          </p>
        )}
        {(storageKey || (children !== undefined && children !== null)) && (
          <div
            data-slot="allergen-filter-note"
            className="flex flex-col gap-1 text-muted-foreground text-xs/5"
          >
            {children}
            {storageKey && <p data-slot="allergen-filter-kept">{words.kept}</p>}
          </div>
        )}
        {region}
      </div>
    );
  },
);

/** The words that the marks write themselves. */
export interface AllergenMarksLabels {
  /** The name of the list. Default "Allergens". */
  name: string;
  /** Something that may be in it in traces. Default "Traces of nuts". */
  traces: (label: string) => string;
  /** A diet of theirs that it doesn't suit. Default "Not vegan". */
  unsuited: (label: string) => string;
  /** Read after what they leave out. Default "you leave this out". */
  avoided: string;
  /** Where nobody has said what is in it. Default "Allergens not stated". */
  unknown: string;
  /** Where nobody has said whether it suits their diet. Default "Diet not stated". */
  unknownDiet: string;
  /** Where none of them are in it. Default "None of the 14 allergens". */
  none: (count: number) => string;
}

const markWords: AllergenMarksLabels = {
  name: "Allergens",
  traces: (label) => `Traces of ${label.toLowerCase()}`,
  unsuited: (label) => `Not ${label.toLowerCase()}`,
  avoided: "you leave this out",
  unknown: "Allergens not stated",
  unknownDiet: "Diet not stated",
  none: (count) => `None of the ${count} allergens`,
};

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const said = new Set<string>();

/** Somebody who leaves out nuts isn't warned by a dish that says "almonds". */
function warnOfStrangers(ids: readonly string[], known: readonly Allergen[]): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  for (const id of ids) {
    if (said.has(id) || known.some((each) => each.id === id)) continue;
    said.add(id);
    console.warn(
      `Glowyx UI: AllergenMarks: "${id}" is none of the allergens, so nobody can leave it out. Name the dish by their ids, or add it to them.`,
    );
  }
}

const markSizes = {
  sm: {
    mark: "min-h-5 px-1.5 text-[0.6875rem]/4",
    code: "min-w-6 min-h-5 px-1 text-[0.6875rem]/4",
  },
  md: { mark: "min-h-6 px-2 text-xs/4", code: "min-w-7 min-h-6 px-1 text-xs/4" },
};

const markClasses =
  "relative inline-flex max-w-full items-center gap-1 rounded-[min(calc(var(--radius)/2),0.375rem)] py-px font-medium wrap-anywhere [&_svg]:size-3 [&_svg]:shrink-0";

export interface AllergenMarksOwnProps extends AllergenFacts {
  /** What the reader leaves out: those marks stand out. The value of an AllergenFilter. */
  avoid?: AllergenChoice | undefined;
  /** Whether traces of what they leave out stand out as well. Default `true`. */
  strict?: boolean | undefined;
  /** The names. Default: the fourteen of the EU and the UK. */
  allergens?: readonly Allergen[] | undefined;
  /** The names of the diets in `suits`. */
  diets?: readonly AllergenDiet[] | undefined;
  /** Words, or letters for a dense menu, which AllergenKey explains. Default `"words"`. */
  view?: "words" | "letters" | undefined;
  /** 20 or 24px high. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The words, for another language. */
  labels?: Partial<AllergenMarksLabels> | undefined;
}

export type AllergenMarksProps = AllergenMarksOwnProps &
  Omit<PartProps<"ul">, keyof AllergenMarksOwnProps | "children">;

interface Mark {
  id: string;
  tone: Tone;
  text: string;
  /** Letters in place of the text. */
  code?: string | undefined;
  /** It is something that they leave out. */
  isAvoided?: boolean | undefined;
  /** Nobody has said, or it is only traces. */
  isVague?: boolean | undefined;
}

/** What is in a dish, what may be in it, and that nobody has said. */
export const AllergenMarks = forwardRef<HTMLElement, AllergenMarksProps>(function AllergenMarks(
  {
    contains,
    traces,
    suits,
    avoid = nothing,
    strict = true,
    allergens = euAllergens,
    diets = [],
    view = "words",
    size = "md",
    labels,
    ...props
  },
  ref,
) {
  const words = { ...markWords, ...labels };
  const fit = allergenFit({ contains, traces, suits }, avoid, { strict });
  // Each once, however often a list names it.
  const has = [...new Set(contains)];
  const near = [...new Set(traces)].filter((id) => !has.includes(id));
  const strangers = [...has, ...near].filter((id) => !allergens.some((each) => each.id === id));
  useEffect(() => warnOfStrangers(strangers, allergens));

  // In the order of the list, so that two dishes can be compared, and what isn't in it as it was written.
  const all = [...allergens, ...strangers.map((id): Allergen => ({ id, label: id }))];
  const markOf = (each: Allergen, isTrace: boolean): Mark => {
    const isAvoided = avoid.without.includes(each.id) && (strict || !isTrace);
    return {
      id: `${isTrace ? "trace" : "has"} ${each.id}`,
      tone: isAvoided ? "error" : "default",
      text: isTrace ? words.traces(each.label) : each.label,
      code: view === "letters" ? allergenCode(each) : undefined,
      isAvoided,
      isVague: isTrace,
    };
  };
  const nameOf = (id: string) => diets.find((each) => each.id === id)?.label ?? id;
  const marks: Mark[] = [
    ...[...new Set(suits)].map(
      (id): Mark => ({ id: `suits ${id}`, tone: "success", text: nameOf(id) }),
    ),
    ...fit.diets.map(
      (id): Mark => ({
        ...{ id: `unsuited ${id}`, tone: "error", isAvoided: true },
        text: words.unsuited(nameOf(id)),
      }),
    ),
    ...all.filter(({ id }) => has.includes(id)).map((each) => markOf(each, false)),
    ...all.filter(({ id }) => near.includes(id)).map((each) => markOf(each, true)),
  ];
  const vague = (id: string, text: string, isAsked: boolean): Mark => ({
    ...{ id, text, isVague: true, tone: isAsked ? "warning" : "default" },
  });
  if (!contains) marks.push(vague("unknown", words.unknown, avoid.without.length > 0));
  if (!suits && avoid.diets?.length) marks.push(vague("unknown diet", words.unknownDiet, true));
  const isFree = contains?.length === 0 && near.length === 0;

  return usePart(
    "ul",
    "allergen-marks",
    "flex min-w-0 list-none flex-wrap items-center gap-1",
    {
      ...props,
      children: (
        <>
          {marks.map(({ id, tone, text, code, isAvoided, isVague }) => (
            <li
              key={id}
              data-slot="allergen-mark"
              data-avoided={isAvoided ? "" : undefined}
              className={cn(
                markClasses,
                toneSurfaces[code && isAvoided ? "solid" : tone === "default" ? "outline" : "soft"][
                  tone
                ],
                isVague && "border-dashed",
                tone === "default" && isVague && "text-muted-foreground",
                code ? [markSizes[size].code, "justify-center tabular-nums"] : markSizes[size].mark,
                // A fill is taken away there, and the line stays.
                isAvoided && "forced-colors:border-2",
              )}
            >
              {!code && isAvoided && <TriangleAlertIcon aria-hidden="true" />}
              {id.startsWith("unknown") && <CircleHelpIcon aria-hidden="true" />}
              {code && (
                <span aria-hidden="true" data-slot="allergen-mark-code">
                  {code}
                </span>
              )}
              <span data-slot="allergen-mark-text" className={code ? "sr-only" : "min-w-0"}>
                <bdi>{text}</bdi>
                {isAvoided && (
                  <span data-slot="allergen-mark-avoided" className="sr-only">
                    {`, ${words.avoided}`}
                  </span>
                )}
              </span>
            </li>
          ))}
          {isFree && (
            <li data-slot="allergen-mark-none" className="text-muted-foreground text-xs/5">
              {words.none(allergens.length)}
            </li>
          )}
        </>
      ),
    },
    ref,
    // Safari takes the role from a list without bullets.
    { role: "list", "aria-label": words.name },
  );
});

export interface AllergenKeyOwnProps {
  /** What the letters stand for. Default: the fourteen of the EU and the UK. */
  allergens?: readonly Allergen[] | undefined;
  /** 20 or 24px high, as the marks. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** What a dashed frame means. `null` leaves it out. Default "Traces". */
  traces?: ReactNode | undefined;
}

export type AllergenKeyProps = AllergenKeyOwnProps &
  Omit<PartProps<"dl">, keyof AllergenKeyOwnProps | "children">;

/** What the letters of the marks mean, once for a menu. */
export const AllergenKey = forwardRef<HTMLElement, AllergenKeyProps>(function AllergenKey(
  { allergens = euAllergens, size = "md", traces = "Traces", ...props },
  ref,
) {
  const row = (id: string, code: ReactNode, text: ReactNode, look = "") => (
    <div key={id} data-slot="allergen-key-row" className="flex min-w-0 items-center gap-2">
      <dt
        data-slot="allergen-key-code"
        className={cn(
          markClasses,
          toneSurfaces.outline.default,
          markSizes[size].code,
          "shrink-0 justify-center",
          look,
        )}
      >
        {code}
      </dt>
      <dd data-slot="allergen-key-text" className="min-w-0 wrap-anywhere">
        {text}
      </dd>
    </div>
  );
  return usePart(
    "dl",
    "allergen-key",
    cn(
      "grid grid-cols-[repeat(auto-fill,minmax(min(100%,8rem),1fr))] gap-x-4 gap-y-1.5 text-muted-foreground",
      size === "sm" ? "text-xs" : "text-sm",
    ),
    {
      ...props,
      children: (
        <>
          {allergens.map((each) => row(each.id, allergenCode(each), each.label))}
          {traces !== null &&
            row("traces", "\u2026", traces, "border-dashed text-muted-foreground")}
        </>
      ),
    },
    ref,
  );
});
