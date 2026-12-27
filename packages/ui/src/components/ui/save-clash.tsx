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
import {
  type ClashField,
  choicesOf,
  type MadeChoices,
  overtake,
  partsOf,
  type SaveClashChoices,
  type SaveClashLabels,
  type SaveClashSide,
  same,
  saveClashWords,
  textsOf,
  valuesOf,
  written,
} from "../../lib/save-clash-fields.js";
import { tabbableIn } from "../../lib/tabbable.js";
import type { InstantLike, TimeZoneId } from "../../lib/time-zone.js";
import { Button } from "./button.js";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.js";
import { RadioGroup, RadioGroupItem } from "./radio-group.js";
import { RelativeTime, type RelativeTimeProps } from "./relative-time.js";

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
const sides = ["mine", "theirs", "base", "own"] as const;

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
  const words = { ...saveClashWords, ...labels };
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

  const [made, setMade] = useState<MadeChoices>(new Map());
  const { isOvertaken, fits } = choicesOf(chosen, made);
  /** What one has typed for a field, kept while one tries another side. */
  const [typed, setTyped] = useState<ReadonlyMap<string, unknown>>(new Map());

  /** Where they have overtaken a choice: these are asked again, also what would join by itself. */
  const [moved, setMoved] = useState<readonly string[]>([]);
  const { joined, asks } = partsOf(fields, moved);
  const open = asks.filter((field) => !fits(field));
  const first = open[0] ?? asks.find(isOvertaken);

  const signature = written(
    fields.map(({ name, base, mine, theirs }) => [name, base, mine, theirs]),
  );
  const [asked, setAsked] = useState(false);
  const [again, setAgain] = useState<string | null>(null);
  const [save, setSave] = useState<{ pending: boolean; failure?: string }>({ pending: false });
  const turn = useRef(0);

  const heading = () => root.current?.querySelector<HTMLElement>("[data-slot=save-clash-title]");
  // A second clash while this one is decided: what still fits stays.
  const state = `${deleted} ${signature}`;
  const before = useRef({ state, signature, fields, chosen });
  const came = useRef(Number.NEGATIVE_INFINITY);
  // biome-ignore lint/correctness/useExhaustiveDependencies: only another clash, not another drawing
  useEffect(() => {
    const last = before.current;
    if (last.state === state) return;
    came.current = performance.now();
    turn.current += 1;
    setSave({ pending: false });
    setAsked(false);
    let news = deleted ? words.deleted(their.name) : "";
    if (last.signature !== signature) {
      const next = overtake(last, { fields, chosen }, made);
      setMade(next.made);
      setMoved((all) => [...all, ...next.lost]);
      if (Object.keys(next.kept).length < Object.keys(chosen).length) setChosen(next.kept);
      const again = words.again(their.name, next.lost.length);
      setAgain(again);
      if (!deleted) news = again;
    }
    announce(news);
    // Under the button that has the focus: to the heading, so that it is read first.
    const active = document.activeElement;
    if (active?.hasAttribute("data-first") && root.current?.contains(active)) heading()?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only another clash, not another drawing
  }, [state]);
  useEffect(() => {
    before.current = { state, signature, fields, chosen };
  });
  /** A press this soon was meant for what stood there before. It leads to the news instead. */
  const isMeantForNow = () => {
    if (performance.now() - came.current > 700) return true;
    heading()?.focus();
    return false;
  };

  // Never to Save or to "Keep mine": a held Enter would run it on what nobody has read.
  useFocusHandover(
    root,
    `${state} ${moved}`,
    () =>
      root.current?.querySelector<HTMLElement>("[data-slot=save-clash-open] [role=radio]") ??
      heading(),
  );
  const choose = (field: ClashField, side: SaveClashSide, own?: unknown) => {
    const { name } = field;
    const choice = { side, value: side === "own" ? own : field[side] };
    setMade((all) => new Map(all).set(name, { field, choice }));
    setMoved((all) => all.filter((one) => one !== name));
    if (side === "own") setTyped((all) => new Map(all).set(name, own));
    setChosen((all) => ({ ...all, [name]: choice }));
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
    if (first) {
      setAsked(true);
      const at = root.current?.querySelector(`[data-field="${CSS.escape(first.name)}"]`);
      const choice = fits(first);
      if (choice) {
        // One's own value, written before theirs changed: once more, and then it counts.
        setMade((all) => new Map(all).set(first.name, { field: first, choice }));
        announce(`${first.label}: ${words.moved(their.name)}`);
        tabbableIn(at?.querySelector("[data-editor]") as Element)[0]?.focus();
        return;
      }
      announce(words.still(open.map(({ label }) => label)));
      at?.querySelector<HTMLElement>("[role=radio]")?.focus();
      return;
    }
    resolve(valuesOf(fields, fits));
  };

  const fieldChoice = (field: ClashField, from: SaveClashSide | null) => {
    const { name } = field;
    const choice = fits(field);
    const side = choice?.side ?? from;
    const label = `${id}-${name}`;
    const own = typed.has(name) ? typed.get(name) : field.mine;
    const values = [field.mine, field.theirs, field.base, own];
    const texts = textsOf(values, { locale, timeZone, words });
    const isMoved = moved.includes(name);
    return (
      <div
        data-slot="save-clash-field"
        key={name}
        data-field={name}
        className="flex min-w-0 flex-col gap-2"
      >
        <span data-slot="save-clash-label" id={label} className="wrap-anywhere font-medium">
          {field.label}
        </span>
        {isMoved && (
          <span data-slot="save-clash-moved" id={`${label}-moved`} className="wrap-anywhere">
            {words.moved(their.name)}
          </span>
        )}
        <RadioGroup<SaveClashSide | null>
          aria-labelledby={label}
          aria-describedby={isMoved ? `${label}-moved` : undefined}
          value={side}
          disabled={save.pending}
          onValueChange={(next) => {
            if (!next) return;
            if (next === "own") into.current = name;
            choose(field, next, own);
          }}
          className="flex flex-col gap-1.5"
        >
          {sides.map((one, at) => {
            // One's own is in the editor while it is chosen.
            const isShown = one !== "own" || (side !== "own" && !same(field, own, field.mine));
            return one === "own" && !field.edit ? null : (
              <label
                data-slot="save-clash-choice"
                key={one}
                className="wrap-anywhere flex min-h-6 min-w-0 cursor-(--glowyx-cursor-action,pointer) items-start gap-2 whitespace-pre-wrap rounded-md border border-input p-2 has-data-checked:border-primary has-data-checked:inset-ring has-data-checked:inset-ring-primary"
              >
                <RadioGroupItem
                  value={one}
                  aria-invalid={(asked && !side) || undefined}
                  className="mt-0.5"
                />
                <span data-slot="save-clash-choice-text" className="min-w-0">
                  <span data-slot="save-clash-side" className="font-medium">
                    {one === "theirs" ? words.theirs(their.name) : words[one]}
                    {isShown && ":"}
                  </span>
                  {isShown && " "}
                  {isShown && (
                    <bdi suppressHydrationWarning>
                      {texts[at] === null ? (
                        <span data-slot="save-clash-empty" className="text-muted-foreground italic">
                          {words.empty}
                        </span>
                      ) : field.render ? (
                        field.render(values[at])
                      ) : (
                        texts[at]
                      )}
                    </bdi>
                  )}
                </span>
              </label>
            );
          })}
        </RadioGroup>
        {side === "own" && choice && (
          <div data-slot="save-clash-editor" data-editor={name} className="min-w-0">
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
  const still = asked && open.length > 0;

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
                // By its own direction a line of its own would stand at the other side.
                className="self-start"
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
                      {fields.map((field) => {
                        const from = joined.find(({ name }) => name === field.name)?.from;
                        return from && fieldChoice(field, from === "both" ? "mine" : from);
                      })}
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              )}
              {asks.length > 0 && (
                <div data-slot="save-clash-open" className="flex min-w-0 flex-col gap-4">
                  {asks.map((field) => fieldChoice(field, null))}
                </div>
              )}
            </>
          )}
          {still && !deleted && (
            <p data-slot="save-clash-still" className="wrap-anywhere m-0 text-destructive">
              {words.still(open.map(({ label }) => label))}
            </p>
          )}
          {save.failure !== undefined && (
            <p data-slot="save-clash-error" className="wrap-anywhere m-0 text-destructive">
              {save.failure}
            </p>
          )}
          <div data-slot="save-clash-actions" className="flex flex-wrap items-center gap-2">
            <Button
              data-first=""
              loading={save.pending}
              focusableWhenDisabled
              className="h-auto min-h-10 whitespace-normal py-1"
              onClick={(event) => {
                // The second half of a double press may stand on the next clash.
                if (event.detail > 1 || !isMeantForNow()) return;
                if (deleted) resolve(Object.fromEntries(fields.map((one) => [one.name, one.mine])));
                else submit();
              }}
            >
              {deleted ? words.keep : words.save}
            </Button>
            {onCancel && (
              <Button variant="outline" disabled={save.pending} onClick={onCancel}>
                {deleted ? words.drop : words.cancel}
              </Button>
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
