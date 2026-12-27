"use client";

import { cn } from "cn";
import { PlusIcon } from "lucide-react";
import {
  type FormEvent,
  forwardRef,
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import type { AsyncOptionsPage, AsyncOptionsRequest } from "../../hooks/use-async-options.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useDraft } from "../../hooks/use-draft.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type InstantLike, type TimeZoneId, toInstant, toWallTime } from "../../lib/time-zone.js";
import { Button } from "./button.js";
import { ChoiceChip, ChoiceChips } from "./choice-chips.js";
import { DateTextInput } from "./date-text-input.js";
import { DurationField } from "./duration-field.js";
import { Field, FieldLabel } from "./field.js";
import { Input } from "./input.js";
import { PeoplePicker, type PickerPerson } from "./people-picker.js";
import { Textarea } from "./textarea.js";

export interface ContactNextStep {
  what: string;
  /** A plain day, "2027-03-05". */
  day: string;
  /** The id of who does it. */
  person?: string | undefined;
}

/** What is saved of one call, visit or mail. */
export interface ContactEntry {
  kind: string;
  /** The ids of who it was with. */
  people: string[];
  /** When, in milliseconds. */
  at: number;
  minutes?: number | undefined;
  outcome?: string | undefined;
  note: string;
  next?: ContactNextStep | undefined;
}

/** What is being written. Without `at` it is the time of saving. */
export type ContactLogValue = Omit<ContactEntry, "at"> & { at?: number | undefined };

export interface ContactKind {
  id: string;
  label: string;
  icon?: ReactNode | undefined;
  /** What can come of it. `wantsNext` asks for a next step. */
  outcomes?: readonly { id: string; label: string; wantsNext?: boolean | undefined }[] | undefined;
}

export interface ContactLogLabels {
  /** The name of the form. Default "Log a contact". */
  form: string;
  kind: string;
  people: string;
  outcome: string;
  note: string;
  when: string;
  /** In the empty field for when. Default "Now". */
  now: string;
  minutes: string;
  addNext: string;
  removeNext: string;
  nextWhat: string;
  nextDay: string;
  nextPerson: string;
  nextNeeded: string;
  save: string;
  /** What describes the button. Default "Ctrl or Cmd+Enter saves." */
  shortcut: string;
  /** "Call with Ana saved". `people` is `undefined` when nobody was chosen. */
  saved: (kind: string, people: string | undefined) => string;
  /** When no reason came with the refusal. */
  failed: string;
  /** Says that what was written before is back. */
  restored: string;
  discard: string;
}

const english: ContactLogLabels = {
  form: "Log a contact",
  kind: "Kind",
  people: "With",
  outcome: "Outcome",
  note: "Note",
  when: "When",
  now: "Now",
  minutes: "Minutes",
  addNext: "Add a next step",
  removeNext: "No next step",
  nextWhat: "Next step",
  nextDay: "Day",
  nextPerson: "Who does it",
  nextNeeded: "The next step needs what and a day.",
  save: "Save",
  shortcut: "Ctrl or Cmd+Enter saves.",
  saved: (kind, people) => (people ? `${kind} with ${people} saved` : `${kind} saved`),
  failed: "Could not be saved.",
  restored: "What you had written is back.",
  discard: "Discard it",
};

export interface ContactLogOwnProps {
  /** The kinds of contact, such as call, visit and mail. */
  kinds: readonly ContactKind[];
  /** The people offered first, such as those of the customer. */
  people?: readonly PickerPerson[] | undefined;
  /** Searches all people. Default: searches `people`. */
  load?: ((request: AsyncOptionsRequest) => Promise<AsyncOptionsPage<PickerPerson>>) | undefined;
  /** What is being written. */
  value?: ContactLogValue | undefined;
  /** What it starts with. Default empty, with the first kind. */
  defaultValue?: ContactLogValue | undefined;
  /** Called with each change. */
  onValueChange?: ((value: ContactLogValue) => void) | undefined;
  /** Saves it. A promise keeps the button busy; a refusal keeps everything. */
  onSave: (entry: ContactEntry) => unknown;
  /** Where what is written is kept until it is saved. Put the customer's id into it. */
  draftKey?: string | undefined;
  /** Default "md". */
  size?: "sm" | "md" | "lg" | undefined;
  /** Default false. */
  disabled?: boolean | undefined;
  /** For dates and names. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** The zone the time is typed in. Default: the reader's own. */
  timeZone?: TimeZoneId | undefined;
  /** What "tomorrow" in the fields is counted from. Default: the clock. */
  now?: InstantLike | undefined;
  /** The words. Default: English. */
  labels?: Partial<ContactLogLabels> | undefined;
}

export type ContactLogProps = ContactLogOwnProps &
  Omit<React.FormHTMLAttributes<HTMLFormElement>, keyof ContactLogOwnProps | "onSubmit">;

/** Outside the component: a press asks the reader's clock. */
const clock = () => Date.now();

const nobody: readonly PickerPerson[] = [];

const blank = (kind: string): ContactLogValue => ({ kind, people: [], note: "" });

const ring =
  "rounded-md focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring";

/** Writes down a call, a visit or a mail: with whom, what came of it and what is next. */
export const ContactLog = forwardRef<HTMLFormElement, ContactLogProps>(function ContactLog(
  {
    kinds,
    people = nobody,
    load,
    value,
    defaultValue,
    onValueChange,
    onSave,
    draftKey,
    size = "md",
    disabled = false,
    locale: ownLocale,
    timeZone: ownZone,
    now,
    labels: words,
    className,
    onKeyDown,
    ...props
  },
  ref,
) {
  const labels = { ...english, ...words };
  const { locale, timeZone } = useDateSettings({ locale: ownLocale, timeZone: ownZone });
  const id = useId();
  const first = kinds[0]?.id ?? "";
  const [own, setOwn] = useState(() => defaultValue ?? blank(first));
  const [nextOpen, setNextOpen] = useState(false);
  const [lacking, setLacking] = useState(false);
  const [restored, setRestored] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  // What was written for one customer isn't shown for the next.
  const [key, setKey] = useState(draftKey);
  if (key !== draftKey) {
    setKey(draftKey);
    setOwn(defaultValue ?? blank(first));
    setNextOpen(false);
    setLacking(false);
    setRestored(false);
    setRefusal(null);
  }
  const current = value ?? own;
  const change = (patch: Partial<ContactLogValue>) => {
    const next = { ...current, ...patch };
    setOwn(next);
    setRefusal(null);
    onValueChange?.(next);
  };

  // Only what is offered now is shown and sent.
  const kind = kinds.find((one) => one.id === current.kind) ?? kinds[0];
  const outcomes = kind?.outcomes ?? [];
  const outcome = outcomes.find((one) => one.id === current.outcome);
  const needsNext = outcome?.wantsNext === true;
  const showNext = needsNext || nextOpen || current.next !== undefined;
  const next = current.next ?? { what: "", day: "" };

  const draft = useDraft<ContactLogValue>({ key: draftKey, values: current });
  const { found, restore } = draft;
  const bring = useCallback(() => {
    const back = restore();
    setOwn(back);
    setRestored(true);
    onValueChange?.(back);
  }, [restore, onValueChange]);
  useEffect(() => {
    if (found) bring();
  }, [found, bring]);

  const form = useRef<HTMLFormElement>(null);
  const firstKind = useRef<HTMLInputElement>(null);
  const whatField = useRef<HTMLInputElement>(null);
  const dayField = useRef<HTMLInputElement>(null);
  const { announce, region } = useAnnounce();
  // Every draw: a kind, the next step or the offer to discard may have gone.
  useFocusHandover(form, {}, () => form.current?.querySelector<HTMLElement>("input:checked"));

  // The names of whoever was chosen, for what is said.
  const names = useRef(new Map<string, string>());
  const known = (all: readonly PickerPerson[]) => {
    for (const person of all) names.current.set(person.id, person.name);
  };

  const search =
    load ??
    (async ({ query }: AsyncOptionsRequest): Promise<AsyncOptionsPage<PickerPerson>> => ({
      items: people.filter((person) =>
        person.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
      ),
    }));

  // What is here now, for when the answer comes.
  const latest = useRef({ text: "", key: draftKey });
  latest.current = { text: JSON.stringify(current), key: draftKey };

  const save = useAsyncAction(
    async (_context, entry: ContactEntry, _sent: string, _of: string | undefined, _said: string) =>
      onSave(entry),
    {
      failedMessage: labels.failed,
      onSuccess: (_, _entry, sent, of, said) => {
        // Another customer's form is nothing to do with it.
        if (latest.current.key !== of) return;
        announce(said);
        // What was typed while it was on its way stays.
        if (latest.current.text !== sent) return;
        draft.clear();
        const empty = blank(first);
        setOwn(empty);
        setNextOpen(false);
        setRestored(false);
        onValueChange?.(empty);
        const active = document.activeElement;
        // Not away from where somebody has gone meanwhile.
        if (!active || active === document.body || form.current?.contains(active)) {
          firstKind.current?.focus();
        }
      },
      onError: (error, _entry, _sent, of) => {
        if (latest.current.key !== of) return;
        const message =
          (error instanceof Error ? error.message : String(error ?? "")) || labels.failed;
        setRefusal(message);
        announce(message);
      },
    },
  );
  const cancel = save.cancel;
  // biome-ignore lint/correctness/useExhaustiveDependencies: it ends what was sent for this key
  useEffect(() => cancel, [cancel, draftKey]);

  const send = () => {
    if (disabled || save.pending || !kind) return;
    const step = current.next;
    if (showNext && (needsNext || step) && !(step?.what.trim() && step.day)) {
      setLacking(true);
      announce(labels.nextNeeded);
      (step?.what.trim() ? dayField : whatField).current?.focus();
      return;
    }
    const chosen = current.people;
    const entry: ContactEntry = {
      kind: kind.id,
      people: chosen,
      at: current.at ?? clock(),
      note: current.note.trim(),
      ...(current.minutes !== undefined && { minutes: current.minutes }),
      ...(outcome && { outcome: outcome.id }),
      ...(showNext && step && { next: { ...step, what: step.what.trim(), person: step.person } }),
    };
    known(people);
    const named = chosen.map((one) => names.current.get(one)).filter((one) => one !== undefined);
    const list = named.length
      ? new Intl.ListFormat(locale, { type: "conjunction" }).format(named)
      : undefined;
    setRefusal(null);
    setLacking(false);
    void save.run(entry, latest.current.text, draftKey, labels.saved(kind.label, list));
  };

  const keys = (event: KeyboardEvent<HTMLFormElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.key !== "Enter" || !(event.ctrlKey || event.metaKey))
      return;
    // Enter that ends a word of an input method is not a press of the button.
    if (event.nativeEvent.isComposing || event.keyCode === 229 || event.repeat) return;
    event.preventDefault();
    send();
  };

  const wall = current.at === undefined ? null : toWallTime(current.at, timeZone);
  const shortcutId = `${id}-shortcut`;

  return (
    <form
      {...props}
      ref={useMergedRefs(form, ref)}
      data-slot="contact-log"
      data-size={size}
      aria-label={props["aria-label"] ?? labels.form}
      noValidate
      className={cn("flex min-w-0 flex-col gap-3 text-sm", className)}
      onKeyDown={keys}
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        send();
      }}
    >
      <fieldset
        data-slot="contact-log-group"
        disabled={disabled}
        className="flex min-w-0 flex-col gap-3"
      >
        <fieldset data-slot="contact-log-kinds" className="flex min-w-0 flex-wrap gap-2">
          <legend data-slot="contact-log-legend" className="mb-1 font-medium">
            {labels.kind}
          </legend>
          {kinds.map((one) => (
            <label
              data-slot="contact-log-choice"
              key={one.id}
              className={cn(
                "flex min-h-8 items-center gap-1.5 rounded-md border px-2.5 py-1",
                one.id === kind?.id ? "border-2 border-primary bg-primary/10" : "border-border",
              )}
            >
              <input
                data-slot="contact-log-radio"
                ref={one.id === kind?.id ? firstKind : undefined}
                type="radio"
                name={`${id}-kind`}
                value={one.id}
                checked={one.id === kind?.id}
                onChange={() => change({ kind: one.id, outcome: undefined })}
                className={ring}
              />
              {one.icon && (
                <span data-slot="contact-log-text" aria-hidden="true" className="[&>svg]:size-4">
                  {one.icon}
                </span>
              )}
              <span data-slot="contact-log-text" className="min-w-0 wrap-anywhere">
                {one.label}
              </span>
            </label>
          ))}
        </fieldset>

        <Field>
          <FieldLabel>{labels.people}</FieldLabel>
          <PeoplePicker
            multiple
            load={search}
            recent={people}
            knownPeople={people}
            value={current.people}
            size={size}
            disabled={disabled}
            onValueChange={(chosen, details) => {
              known(details.people);
              change({ people: chosen });
            }}
          />
        </Field>

        {outcomes.length > 0 && (
          <div data-slot="contact-log-outcome" className="flex min-w-0 flex-col gap-1">
            <span data-slot="contact-log-text" id={`${id}-outcome`} className="font-medium">
              {labels.outcome}
            </span>
            <ChoiceChips
              key={kind?.id}
              aria-labelledby={`${id}-outcome`}
              clearable
              size="sm"
              disabled={disabled}
              value={outcome?.id ?? null}
              onValueChange={(chosen) => change({ outcome: chosen ?? undefined })}
            >
              {outcomes.map((one) => (
                <ChoiceChip key={one.id} value={one.id}>
                  {one.label}
                </ChoiceChip>
              ))}
            </ChoiceChips>
          </div>
        )}

        <Field>
          <FieldLabel>{labels.note}</FieldLabel>
          <Textarea
            autoGrow
            rows={3}
            value={current.note}
            onChange={(event) => change({ note: event.target.value })}
          />
        </Field>

        <div data-slot="contact-log-line" className="flex flex-wrap gap-3">
          <Field className="min-w-0 flex-auto">
            <FieldLabel>{labels.when}</FieldLabel>
            <DateTextInput
              withTime
              size={size}
              placeholder={labels.now}
              locale={locale}
              timeZone={timeZone}
              disabled={disabled}
              value={wall}
              onValueChange={(typed) =>
                change({
                  at: typed
                    ? Date.parse(
                        toInstant(typed.includes("T") ? typed : `${typed}T00:00`, timeZone),
                      )
                    : undefined,
                })
              }
            />
          </Field>
          <Field className="min-w-0 flex-auto">
            <FieldLabel>{labels.minutes}</FieldLabel>
            <DurationField
              unit="minute"
              units={["minute"]}
              size={size}
              locale={locale}
              disabled={disabled}
              value={current.minutes ?? null}
              onValueChange={(minutes) => change({ minutes: minutes ?? undefined })}
            />
          </Field>
        </div>

        {showNext ? (
          <fieldset
            data-slot="contact-log-next"
            className="flex min-w-0 flex-col gap-2 rounded-md border border-border p-3"
          >
            <legend data-slot="contact-log-legend" className="px-1 font-medium">
              {labels.nextWhat}
            </legend>
            <Field>
              <FieldLabel>{labels.nextWhat}</FieldLabel>
              <Input
                ref={whatField}
                size={size}
                required={needsNext}
                aria-invalid={(lacking && !next.what.trim()) || undefined}
                value={next.what}
                onChange={(event) => change({ next: { ...next, what: event.target.value } })}
              />
            </Field>
            <Field>
              <FieldLabel>{labels.nextDay}</FieldLabel>
              <DateTextInput
                ref={dayField}
                size={size}
                required={needsNext}
                locale={locale}
                timeZone={timeZone}
                disabled={disabled}
                invalid={lacking && !next.day}
                value={next.day || null}
                onValueChange={(day) => change({ next: { ...next, day: day ?? "" } })}
              />
            </Field>
            <Field>
              <FieldLabel>{labels.nextPerson}</FieldLabel>
              <PeoplePicker
                load={search}
                recent={people}
                knownPeople={people}
                size={size}
                disabled={disabled}
                value={next.person ?? null}
                onValueChange={(person, details) => {
                  known(details.people);
                  change({ next: { ...next, person: person ?? undefined } });
                }}
              />
            </Field>
            {!needsNext && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="self-start"
                onClick={() => {
                  setNextOpen(false);
                  setLacking(false);
                  change({ next: undefined });
                }}
              >
                {labels.removeNext}
              </Button>
            )}
          </fieldset>
        ) : (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="self-start"
            onClick={() => setNextOpen(true)}
          >
            <PlusIcon aria-hidden="true" />
            {labels.addNext}
          </Button>
        )}

        {lacking && (
          <p data-slot="contact-log-lacking" className="font-medium">
            {labels.nextNeeded}
          </p>
        )}
        {refusal !== null && (
          <p data-slot="contact-log-refused" className="font-medium wrap-anywhere">
            {refusal}
          </p>
        )}
        {restored && (
          <p data-slot="contact-log-restored" className="flex flex-wrap items-center gap-2">
            <span>{labels.restored}</span>
            <Button
              type="button"
              variant="link"
              size="sm"
              onClick={() => {
                draft.clear();
                const empty = blank(first);
                setOwn(empty);
                setRestored(false);
                setNextOpen(false);
                onValueChange?.(empty);
                firstKind.current?.focus();
              }}
            >
              {labels.discard}
            </Button>
          </p>
        )}

        <div data-slot="contact-log-line" className="flex flex-wrap items-center gap-3">
          <Button type="submit" size={size} loading={save.pending} aria-describedby={shortcutId}>
            {labels.save}
          </Button>
          <span
            data-slot="contact-log-text"
            id={shortcutId}
            className="text-muted-foreground text-xs"
          >
            {labels.shortcut}
          </span>
        </div>
      </fieldset>
      {region}
    </form>
  );
});
