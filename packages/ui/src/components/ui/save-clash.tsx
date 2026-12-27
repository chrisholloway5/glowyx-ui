"use client";

import {
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { formatDate } from "../../lib/date-format.js";
import { tabbableIn } from "../../lib/tabbable.js";
import { type InstantLike, type TimeZoneId, toWallTime } from "../../lib/time-zone.js";
import { Button } from "./button.js";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.js";
import { RadioGroup, RadioGroupItem } from "./radio-group.js";
import { RelativeTime, type RelativeTimeProps } from "./relative-time.js";

export interface ClashField {
  name: string;
  label: string;
  /** What it was when one began. */
  base: unknown;
  /** What one has made of it. */
  mine: unknown;
  /** What is on the server now. */
  theirs: unknown;
  /** Draws a value that is more than a text, a number, a date or a list. */
  render?: ((value: unknown) => ReactNode) | undefined;
  /** An editor for a value of one's own. Without it there is none. */
  edit?:
    | ((props: { value: unknown; onValueChange: (value: unknown) => void }) => ReactNode)
    | undefined;
  /** Default: by what is in them, dates by their time. */
  equal?: ((a: unknown, b: unknown) => boolean) | undefined;
}

export type SaveClashSide = "mine" | "theirs" | "base" | "own";
export type SaveClashChoices = Readonly<Record<string, { side: SaveClashSide; value: unknown }>>;

/** The same text for the same content, whatever the order of keys. */
function written(value: unknown): string {
  // A date becomes its time by itself.
  return `${JSON.stringify(value, function (this: Record<string, unknown>, key, after) {
    // Before toJSON has had its turn.
    const raw = this[key];
    if (raw instanceof Set || raw instanceof Map) return [...raw];
    if (after && typeof after === "object" && !Array.isArray(after)) {
      return Object.fromEntries(Object.entries(after).sort(([a], [b]) => (a < b ? -1 : 1)));
    }
    return after;
  })}`;
}

const same = (field: ClashField, a: unknown, b: unknown) =>
  (field.equal ?? ((x, y) => written(x) === written(y)))(a, b);

export interface JoinedFields {
  /** What only one of the two changed, or both to the same. */
  joined: { name: string; value: unknown; from: "mine" | "theirs" | "both" }[];
  /** What both changed, differently. */
  open: string[];
}

/** What fits together by itself, and what somebody has to choose. Unchanged fields are in neither. */
export function joinFields(fields: readonly ClashField[]): JoinedFields {
  const result: JoinedFields = { joined: [], open: [] };
  for (const field of fields) {
    const { name, base, mine, theirs } = field;
    if (same(field, mine, theirs)) {
      if (!same(field, base, mine)) result.joined.push({ name, value: mine, from: "both" });
    } else if (same(field, base, mine)) {
      result.joined.push({ name, value: theirs, from: "theirs" });
    } else if (same(field, base, theirs)) {
      result.joined.push({ name, value: mine, from: "mine" });
    } else result.open.push(name);
  }
  return result;
}

export interface SaveClashLabels {
  /** Default "Ben saved this while you were editing". */
  title: (name: string) => string;
  /** Default "Mine". */
  mine: string;
  /** Default "Ben’s". */
  theirs: (name: string) => string;
  /** Default "Before". */
  base: string;
  /** Default "Another value". */
  own: string;
  /** For a value that is empty. Default "Empty". */
  empty: string;
  /** Default "5 fields joined". */
  joined: (count: number) => string;
  /** Default "2 fields still to choose: Title, Price". */
  still: (labels: readonly string[]) => string;
  /** After a second save by them. Default "Ben saved again. …". */
  again: (name: string, lost: number) => string;
  /** Default "Save". */
  save: string;
  /** Default "Cancel". */
  cancel: string;
  /** Default "Ben deleted this record". */
  deleted: (name: string) => string;
  /** Default "Keep mine as a new record". */
  keep: string;
  /** Default "Let my changes go". */
  drop: string;
  /** Default "That didn’t work. Try again.". */
  failed: string;
}

const english: SaveClashLabels = {
  title: (name) => `${name} saved this while you were editing`,
  mine: "Mine",
  theirs: (name) => `${name}’s`,
  base: "Before",
  own: "Another value",
  empty: "Empty",
  joined: (count) => `${count} ${count === 1 ? "field" : "fields"} joined`,
  still: (labels) =>
    `${labels.length} ${labels.length === 1 ? "field" : "fields"} still to choose: ${labels.join(", ")}`,
  again: (name, lost) =>
    lost === 0
      ? `${name} saved again. Your choices still fit`
      : `${name} saved again. ${lost} ${lost === 1 ? "choice no longer fits" : "choices no longer fit"}`,
  save: "Save",
  cancel: "Cancel",
  deleted: (name) => `${name} deleted this record`,
  keep: "Keep mine as a new record",
  drop: "Let my changes go",
  failed: "That didn’t work. Try again.",
};

// biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing must fit too.
type Answer = void | Promise<unknown>;

export interface SaveClashOwnProps {
  /** Every field of the record, in three states. */
  fields: readonly ClashField[];
  /** Who saved the other version, and when. */
  their: { name: string; at?: string | number | Date | undefined };
  /** The choices, when you hold them yourself. */
  value?: SaveClashChoices | undefined;
  /** The choices at first. Default: none. */
  defaultValue?: SaveClashChoices | undefined;
  /** Called with all choices when one is made. */
  onValueChange?: ((value: SaveClashChoices) => void) | undefined;
  /** Saves, with a value for every field by its name. A rejected promise is shown. */
  onResolve: (values: Record<string, unknown>) => Answer;
  /** Without it there is no "Cancel" and no "Let my changes go". Default: none. */
  onCancel?: (() => void) | undefined;
  /** Their side deleted the record. Default `false`. */
  deleted?: boolean | undefined;
  /** More actions beside Save. */
  children?: ReactNode | undefined;
  /** The level of its heading. Default `2`. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6 | undefined;
  /** Default: that of DateSettingsProvider, else the reader's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Default: that of DateSettingsProvider, else the reader's. */
  timeZone?: TimeZoneId | undefined;
  /** The time on the server. Default: none. */
  now?: InstantLike | undefined;
  /** Its words, for another language. Default: English. */
  labels?: Partial<SaveClashLabels> | undefined;
}

export type SaveClashProps = SaveClashOwnProps & Omit<PartProps<"div">, keyof SaveClashOwnProps>;

const emptyChoices: SaveClashChoices = {};

const isEmpty = (value: unknown) =>
  value === null ||
  value === undefined ||
  (Array.isArray(value) && value.length === 0) ||
  (typeof value === "string" && value.trim() === "");

/**
 * Two people saved the same record. What only one changed is joined; for the rest one takes mine,
 * theirs, the value from before, or types another. It loads and saves nothing.
 */
export const SaveClash = forwardRef<HTMLDivElement, SaveClashProps>(function SaveClash(
  {
    fields,
    their,
    value,
    defaultValue = emptyChoices,
    onValueChange,
    onResolve,
    onCancel,
    deleted = false,
    children,
    headingLevel = 2,
    locale: ownLocale,
    timeZone: ownZone,
    now,
    labels,
    ...props
  },
  forwardedRef,
) {
  const words = { ...english, ...labels };
  const { locale, timeZone } = useDateSettings({ locale: ownLocale, timeZone: ownZone });
  const id = useId();
  const root = useRef<HTMLElement>(null);
  const ref = useMergedRefs(root, forwardedRef);
  const [chosen, setChosen] = useControllableState<SaveClashChoices>({
    value,
    defaultValue,
    onValueChange,
  });
  const { announce, region } = useAnnounce({ delay: 100 });

  /** What theirs was when a value of one's own was chosen. */
  const against = useRef(new Map<string, string>());
  const fits = (field: ClashField) => {
    const choice = chosen[field.name];
    if (!choice) return undefined;
    if (choice.side !== "own") {
      return same(field, choice.value, field[choice.side]) ? choice : undefined;
    }
    const then = against.current.get(field.name);
    return field.edit && (then === undefined || then === written(field.theirs))
      ? choice
      : undefined;
  };

  const { joined, open } = joinFields(fields);
  const fieldNamed = (name: string) => fields.find((field) => field.name === name) as ClashField;
  const unsettled = open.map(fieldNamed).filter((field) => !fits(field));

  const signature = written(
    fields.map(({ name, base, mine, theirs }) => [name, base, mine, theirs]),
  );
  const [asked, setAsked] = useState(false);
  const [again, setAgain] = useState<string | null>(null);
  const [save, setSave] = useState<{ pending: boolean; failure?: string }>({ pending: false });
  const turn = useRef(0);

  // A second clash while this one is decided: what still fits stays.
  const before = useRef(signature);
  // biome-ignore lint/correctness/useExhaustiveDependencies: only another clash, not another drawing
  useEffect(() => {
    if (before.current === signature) return;
    before.current = signature;
    turn.current += 1;
    setSave({ pending: false });
    setAsked(false);
    const kept = Object.fromEntries(
      fields.flatMap((field) => {
        const choice = fits(field);
        return choice ? [[field.name, choice]] : [];
      }),
    );
    const lost = Object.keys(chosen).length - Object.keys(kept).length;
    if (lost > 0) setChosen(kept);
    if (deleted) return;
    const news = words.again(their.name, lost);
    setAgain(news);
    announce(news);
  }, [signature]);

  // Never to Save or to "Keep mine": a held Enter would run it on what nobody has read.
  const heading = () => root.current?.querySelector<HTMLElement>("[data-slot=save-clash-title]");
  useFocusHandover(
    root,
    `${deleted} ${signature}`,
    () =>
      root.current?.querySelector<HTMLElement>("[data-slot=save-clash-open] [role=radio]") ??
      heading(),
  );
  // Another clash under the button that has the focus: to the heading, so that it is read first.
  const last = useRef(`${deleted} ${signature}`);
  useEffect(() => {
    const now = `${deleted} ${signature}`;
    if (last.current === now) return;
    last.current = now;
    const active = document.activeElement;
    if (active?.hasAttribute("data-first") && root.current?.contains(active)) heading()?.focus();
  });

  const choose = (field: ClashField, side: SaveClashSide, own?: unknown) => {
    if (side === "own") against.current.set(field.name, written(field.theirs));
    const next = side === "own" ? (own ?? field.mine) : field[side];
    setChosen((all) => ({ ...all, [field.name]: { side, value: next } }));
    setSave(({ pending }) => ({ pending }));
  };

  /** The editor that was just asked for gets the focus. */
  const into = useRef<string | null>(null);
  useEffect(() => {
    if (into.current === null) return;
    const editor = root.current?.querySelector(`[data-editor="${CSS.escape(into.current)}"]`);
    into.current = null;
    if (editor) tabbableIn(editor)[0]?.focus();
  });

  const resolve = (values: Record<string, unknown>) => {
    const mine = turn.current;
    const done = (error?: unknown) => {
      if (mine !== turn.current) return;
      if (error === undefined) return setSave({ pending: false });
      const message = error instanceof Error ? error.message : error;
      const failure = typeof message === "string" && message ? message : words.failed;
      setSave({ pending: false, failure });
      announce(failure);
    };
    let answer: Answer;
    try {
      answer = onResolve(values);
    } catch (error) {
      return done(error);
    }
    if (!(answer instanceof Promise)) return done();
    setSave({ pending: true });
    answer.then(
      () => done(),
      (error) => done(error ?? true),
    );
  };

  const submit = () => {
    const first = unsettled[0];
    if (first) {
      setAsked(true);
      announce(words.still(unsettled.map(({ label }) => label)));
      root.current
        ?.querySelector<HTMLElement>(`[data-field="${CSS.escape(first.name)}"] [role=radio]`)
        ?.focus();
      return;
    }
    resolve(
      Object.fromEntries(
        fields.map((field) => {
          const choice = fits(field);
          const merged = joined.find(({ name }) => name === field.name);
          return [field.name, choice ? choice.value : merged ? merged.value : field.base];
        }),
      ),
    );
  };

  const text = (field: ClashField, one: unknown): ReactNode => {
    if (isEmpty(one))
      return (
        <span data-slot="save-clash-empty" className="text-muted-foreground italic">
          {words.empty}
        </span>
      );
    if (field.render) return field.render(one);
    if (one instanceof Date && !Number.isNaN(one.getTime())) {
      return formatDate(toWallTime(one, timeZone).slice(0, 10) as `${number}-${number}-${number}`, {
        locale,
      });
    }
    if (Array.isArray(one)) return new Intl.ListFormat(locale).format(one.map(String));
    return String(one);
  };

  const fieldChoice = (field: ClashField, from: SaveClashSide | null) => {
    const choice = fits(field);
    const side = choice?.side ?? from;
    const label = `${id}-${field.name}`;
    const sides = (["mine", "theirs", "base", ...(field.edit ? ["own"] : [])] as const).map(
      (one) => one as SaveClashSide,
    );
    return (
      <div
        data-slot="save-clash-field"
        key={field.name}
        data-field={field.name}
        className="flex min-w-0 flex-col gap-2"
      >
        <span data-slot="save-clash-label" id={label} className="wrap-anywhere font-medium">
          {field.label}
        </span>
        <RadioGroup<SaveClashSide | null>
          aria-labelledby={label}
          value={side}
          disabled={save.pending}
          onValueChange={(next) => {
            if (!next) return;
            if (next === "own") into.current = field.name;
            choose(field, next);
          }}
          className="flex flex-col gap-1.5"
        >
          {sides.map((one) => (
            <label
              data-slot="save-clash-choice"
              key={one}
              className="flex min-h-6 min-w-0 cursor-(--glowyx-cursor-action,pointer) items-start gap-2 rounded-md border border-input p-2 has-data-checked:border-primary has-data-checked:inset-ring has-data-checked:inset-ring-primary"
            >
              <RadioGroupItem
                value={one}
                aria-invalid={(asked && !side) || undefined}
                className="mt-0.5"
              />
              <span
                data-slot="save-clash-choice-text"
                className="wrap-anywhere min-w-0 whitespace-pre-line"
              >
                <span data-slot="save-clash-side" className="font-medium">
                  {one === "mine"
                    ? words.mine
                    : one === "theirs"
                      ? words.theirs(their.name)
                      : one === "base"
                        ? words.base
                        : words.own}
                  {one === "own" ? "" : ":"}
                </span>
                {one !== "own" && (
                  <>
                    {" "}
                    <bdi>{text(field, field[one])}</bdi>
                  </>
                )}
              </span>
            </label>
          ))}
        </RadioGroup>
        {side === "own" && choice && (
          <div data-slot="save-clash-editor" data-editor={field.name} className="min-w-0">
            {field.edit?.({
              value: choice.value,
              onValueChange: (next) => choose(field, "own", next),
            })}
          </div>
        )}
      </div>
    );
  };

  const Heading = `h${headingLevel}` as const;
  const still = asked && unsettled.length > 0;

  return usePart(
    "div",
    "save-clash",
    "flex min-w-0 flex-col gap-4 text-sm",
    {
      ...props,
      children: (
        <>
          {region}
          <div data-slot="save-clash-head" className="flex min-w-0 flex-col gap-1">
            <Heading
              data-slot="save-clash-title"
              id={`${id}-heading`}
              tabIndex={-1}
              className="wrap-anywhere m-0 rounded-sm font-semibold text-lg focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
            >
              {deleted ? words.deleted(their.name) : words.title(their.name)}
            </Heading>
            {their.at !== undefined && (
              <RelativeTime
                value={their.at}
                locale={locale}
                now={now as RelativeTimeProps["now"]}
                tone="muted"
              />
            )}
            {again && !deleted && (
              <p data-slot="save-clash-again" className="m-0 text-muted-foreground">
                {again}
              </p>
            )}
          </div>
          {!deleted && (
            <>
              {joined.length > 0 && (
                <Collapsible>
                  <CollapsibleTrigger>{words.joined(joined.length)}</CollapsibleTrigger>
                  <CollapsibleContent>
                    <div data-slot="save-clash-joined" className="flex flex-col gap-4 pt-2">
                      {joined.map(({ name, from }) =>
                        fieldChoice(fieldNamed(name), from === "both" ? "mine" : from),
                      )}
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              )}
              {open.length > 0 && (
                <div data-slot="save-clash-open" className="flex min-w-0 flex-col gap-4">
                  {open.map((name) => fieldChoice(fieldNamed(name), null))}
                </div>
              )}
            </>
          )}
          {still && !deleted && (
            <p data-slot="save-clash-still" className="wrap-anywhere m-0 text-destructive">
              {words.still(unsettled.map(({ label }) => label))}
            </p>
          )}
          {save.failure !== undefined && (
            <p data-slot="save-clash-error" className="wrap-anywhere m-0 text-destructive">
              {save.failure}
            </p>
          )}
          <div data-slot="save-clash-actions" className="flex flex-wrap items-center gap-2">
            {deleted ? (
              <>
                <Button
                  key="keep"
                  data-first=""
                  loading={save.pending}
                  focusableWhenDisabled
                  className="h-auto min-h-10 whitespace-normal py-1"
                  onClick={(event) => {
                    if (event.detail > 1) return;
                    resolve(Object.fromEntries(fields.map(({ name, mine }) => [name, mine])));
                  }}
                >
                  {words.keep}
                </Button>
                {onCancel && (
                  <Button key="drop" variant="outline" onClick={onCancel}>
                    {words.drop}
                  </Button>
                )}
              </>
            ) : (
              <>
                <Button
                  key="save"
                  data-first=""
                  loading={save.pending}
                  focusableWhenDisabled
                  onClick={(event) => {
                    // The second half of a double press may stand on the next clash.
                    if (event.detail < 2) submit();
                  }}
                >
                  {words.save}
                </Button>
                {onCancel && (
                  <Button key="cancel" variant="outline" disabled={save.pending} onClick={onCancel}>
                    {words.cancel}
                  </Button>
                )}
              </>
            )}
            {children}
          </div>
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      role: "group",
      "aria-labelledby": props["aria-label"] ? undefined : `${id}-heading`,
      "data-status": deleted ? "deleted" : "open",
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault();
      },
    },
  );
});
