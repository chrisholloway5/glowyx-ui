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
  useInsertionEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import type { AsyncOptionsPage, AsyncOptionsRequest } from "../../hooks/use-async-options.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { clearDraft, useDraft } from "../../hooks/use-draft.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { ContactLogKinds } from "../../lib/contact-log-kinds.js";
import {
  ContactLogNext,
  type ContactLogNextProps,
  ContactLogWhen,
  type ContactNextStep,
} from "../../lib/contact-log-next.js";
import type { TimeZoneId } from "../../lib/time-zone.js";
import { Button } from "./button.js";
import { ChoiceChip, ChoiceChips } from "./choice-chips.js";
import { Field, FieldLabel } from "./field.js";
import { PeoplePicker, type PickerPerson } from "./people-picker.js";
import { Textarea } from "./textarea.js";

export type { ContactNextStep };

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
  /** The words. Default: English. */
  labels?: Partial<ContactLogLabels> | undefined;
  /** The words of the lists of people. Default: English. */
  peopleLabels?: ContactLogNextProps["peopleLabels"] | undefined;
  /** The words of the fields for a date. Default: English. */
  dateLabels?: ContactLogNextProps["dateLabels"] | undefined;
}

export type ContactLogProps = ContactLogOwnProps &
  Omit<React.FormHTMLAttributes<HTMLFormElement>, keyof ContactLogOwnProps | "onSubmit">;

/** Outside the component: a press asks the reader's clock. */
const clock = () => Date.now();

const nobody: readonly PickerPerson[] = [];

const blank = (kind: string): ContactLogValue => ({ kind, people: [], note: "" });

/** What is written for one customer, for an answer that comes when another one may be open. */
interface Sheet {
  key: string | undefined;
  text: string;
  /** Since when it is open. 0 while it isn't. */
  since: number;
}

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
    labels: words,
    peopleLabels,
    dateLabels,
    className,
    onKeyDown,
    ...props
  },
  ref,
) {
  const labels = { ...english, ...words };
  const { locale, timeZone } = useDateSettings({ locale: ownLocale, timeZone: ownZone });
  const id = useId();
  const nothing = blank(kinds[0]?.id ?? "");
  const start = defaultValue ?? nothing;
  const [own, setOwn] = useState(start);
  /** Whoever was chosen, for their names. */
  const [met, setMet] = useState(nobody);
  const [nextOpen, setNextOpen] = useState(false);
  const [lacking, setLacking] = useState(false);
  const [restored, setRestored] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  // How often it was emptied: the fields begin anew, with what is half typed in them.
  const [round, setRound] = useState(0);
  const begin = (value: ContactLogValue) => {
    setOwn(value);
    setMet(nobody);
    setNextOpen(false);
    setLacking(false);
    setRestored(false);
    setRefusal(null);
    setRound(round + 1);
  };
  // What was written for one customer isn't shown for the next.
  const [key, setKey] = useState(draftKey);
  if (key !== draftKey) {
    setKey(draftKey);
    begin(start);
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

  const text = JSON.stringify(current);
  const sheet = useRef<Sheet>({ key: draftKey, text, since: 0 });
  useInsertionEffect(() => {
    if (sheet.current.key !== draftKey) sheet.current = { key: draftKey, text, since: 0 };
    sheet.current.text = text;
  });

  // An empty form is no draft, whatever it began with.
  const { found, restore } = useDraft({
    key: draftKey,
    values:
      text === JSON.stringify(nothing) ? { entry: start, met: nobody } : { entry: current, met },
  });
  const bring = useCallback(() => {
    const back = restore();
    setOwn(back.entry);
    setMet(back.met);
    setRestored(true);
    onValueChange?.(back.entry);
  }, [restore, onValueChange]);
  useEffect(() => {
    // Not what another tab writes meanwhile: it would take the place of what is written here.
    if (found && found.savedAt <= sheet.current.since) bring();
  }, [found, bring]);

  const form = useRef<HTMLFormElement>(null);
  const firstKind = useRef<HTMLInputElement>(null);
  const whatField = useRef<HTMLInputElement>(null);
  const dayField = useRef<HTMLInputElement>(null);
  const { announce, region } = useAnnounce();
  // Every draw: a kind, the next step or the offer to discard may have gone.
  useFocusHandover(form, {}, () => form.current?.querySelector<HTMLElement>("input:checked"));

  const known = [...people, ...met];
  const meet = (more: readonly PickerPerson[]) => setMet((all) => [...all, ...more]);

  const search =
    load ??
    (async ({ query }: AsyncOptionsRequest): Promise<AsyncOptionsPage<PickerPerson>> => ({
      items: people.filter((person) =>
        person.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
      ),
    }));

  const empty = useStableCallback(() => {
    begin(nothing);
    onValueChange?.(nothing);
    const active = document.activeElement;
    // Not away from where somebody has gone meanwhile.
    if (!active || active === document.body || form.current?.contains(active)) {
      firstKind.current?.focus();
    }
  });

  const save = useAsyncAction(
    async (_context, entry: ContactEntry, mine: Sheet, sent: string, said: string) => {
      await onSave(entry);
      const now = sheet.current;
      // Still open, or open again. Another customer's form has nothing to do with it.
      const isOpen = now.since > 0 && now.key === mine.key;
      // What was written while it was on its way stays.
      const isSame = (isOpen ? now : mine).text === sent;
      if (isSame && mine.key) clearDraft(mine.key);
      if (!isOpen) return;
      announce(said);
      if (isSame) empty();
    },
    {
      onError: (error) => {
        const message =
          (error instanceof Error ? error.message : String(error ?? "")) || labels.failed;
        setRefusal(message);
        announce(message);
      },
    },
  );
  const cancel = save.cancel;
  // biome-ignore lint/correctness/useExhaustiveDependencies: it ends what was sent for this key
  useEffect(() => {
    const mine = sheet.current;
    mine.since = Date.now();
    return () => {
      mine.since = 0;
      cancel();
    };
  }, [cancel, draftKey]);

  const send = () => {
    if (disabled || save.pending || !kind) return;
    const step = current.next;
    if (showNext && (needsNext || step) && !(step?.what.trim() && step.day)) {
      setLacking(true);
      announce(labels.nextNeeded);
      (step?.what.trim() ? dayField : whatField).current?.focus();
      return;
    }
    // A time that can't be read isn't the time of now. The field says so itself, once it is left.
    const wrong = form.current?.querySelector<HTMLElement>("input:invalid");
    if (wrong) {
      setTimeout(() => wrong.focus());
      return;
    }
    const entry: ContactEntry = {
      kind: kind.id,
      people: current.people,
      at: current.at ?? clock(),
      note: current.note.trim(),
      ...(current.minutes !== undefined && { minutes: current.minutes }),
      ...(outcome && { outcome: outcome.id }),
      ...(showNext && step && { next: { ...step, what: step.what.trim(), person: step.person } }),
    };
    const named = current.people
      .map((one) => known.find((person) => person.id === one)?.name)
      .filter((one) => one !== undefined);
    const list = named.length
      ? new Intl.ListFormat(locale, { type: "conjunction" }).format(named)
      : undefined;
    setRefusal(null);
    setLacking(false);
    void save.run(entry, sheet.current, text, labels.saved(kind.label, list));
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

  const shortcutId = `${id}-shortcut`;
  const shared = { size, disabled, locale, timeZone, dateLabels };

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
        key={round}
        data-slot="contact-log-group"
        disabled={disabled}
        className="flex min-w-0 flex-col gap-3"
      >
        <ContactLogKinds
          title={labels.kind}
          kinds={kinds}
          value={kind?.id}
          name={`${id}-kind`}
          chosenRef={firstKind}
          onChange={(chosen) => change({ kind: chosen, outcome: undefined })}
        />

        <Field>
          <FieldLabel>{labels.people}</FieldLabel>
          <PeoplePicker
            multiple
            load={search}
            recent={people}
            knownPeople={known}
            labels={peopleLabels}
            value={current.people}
            size={size}
            disabled={disabled}
            onValueChange={(chosen, details) => {
              meet(details.people);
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

        <ContactLogWhen
          at={current.at}
          minutes={current.minutes}
          labels={labels}
          {...shared}
          onChange={change}
        />

        {showNext ? (
          <ContactLogNext
            next={next}
            needed={needsNext}
            lacking={lacking}
            labels={labels}
            people={people}
            known={known}
            load={search}
            peopleLabels={peopleLabels}
            onPeople={meet}
            {...shared}
            whatRef={whatField}
            dayRef={dayField}
            onChange={(step) => change({ next: step })}
            onRemove={() => {
              setNextOpen(false);
              setLacking(false);
              change({ next: undefined });
            }}
          />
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
                if (draftKey) clearDraft(draftKey);
                empty();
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
