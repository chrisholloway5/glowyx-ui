"use client";

import { cn } from "cn";
import {
  BellIcon,
  CalendarIcon,
  ClockIcon,
  MapPinIcon,
  RepeatIcon,
  TextIcon,
  Trash2Icon,
} from "lucide-react";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefAttributes,
  useContext,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { type DateSettings, useDateSettings } from "../../hooks/use-date-settings.js";
import { type FormResult, useFormSubmit } from "../../hooks/use-form-submit.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import {
  draftOf,
  type EventDraft,
  type EventFormAround,
  type EventFormEvent,
  type EventFormResult,
  type EventMoment,
  isBackwards,
  type RepeatScope,
  resultOf,
  ruleZoneOf,
  scopesOf,
  wallOf,
  withAllDay,
  withStart,
  withTimeZone,
} from "../../lib/event-form-draft.js";
import { eventTimeText } from "../../lib/event-time-text.js";
import { describeRecurrence, parseRecurrence } from "../../lib/recurrence.js";
import { timeZoneLabel, toInstant } from "../../lib/time-zone.js";
import { toneRing } from "../../lib/tone-styles.js";
import { Alert } from "./alert.js";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  type AlertDialogContentProps,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  type AlertDialogProps,
  AlertDialogTitle,
} from "./alert-dialog.js";
import { Button } from "./button.js";
import { ConfirmDialog } from "./confirm.js";
import { DatePicker, DatePickerContent, DatePickerField } from "./date-picker.js";
import { DateTimePicker, DateTimePickerContent, DateTimePickerField } from "./date-time-picker.js";
import type { EventCalendarSource, EventCalendarTone } from "./event-calendar.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form, type FormProps } from "./form.js";
import { Input } from "./input.js";
import { Label } from "./label.js";
import { NativeSelect } from "./native-select.js";
import { RadioGroup, RadioGroupItem } from "./radio-group.js";
import { type RecurrenceEditorLabels, RecurrenceSelect } from "./recurrence-editor.js";
import { Switch } from "./switch.js";
import { Textarea } from "./textarea.js";
import { TimeZoneSelect } from "./time-zone-select.js";

export type { EventFormEvent, RepeatScope } from "../../lib/event-form-draft.js";

/** The words of a Repeat Scope Dialog. */
export interface RepeatScopeLabels {
  /** Default "Change an event that repeats". */
  changeTitle: string;
  /** Default "Delete an event that repeats". */
  deleteTitle: string;
  /** Default "Only this one". */
  this: string;
  /** Default "This one and all that follow". */
  following: string;
  /** Default "All of them". */
  all: string;
  /** Default "Save". */
  change: string;
  /** Default "Delete". */
  delete: string;
  /** Default "Cancel". */
  cancel: string;
}

const scopeWords: RepeatScopeLabels = {
  changeTitle: "Change an event that repeats",
  deleteTitle: "Delete an event that repeats",
  this: "Only this one",
  following: "This one and all that follow",
  all: "All of them",
  change: "Save",
  delete: "Delete",
  cancel: "Cancel",
};

const everyScope = ["this", "following", "all"] as const;

export interface RepeatScopeDialogOwnProps
  extends Pick<AlertDialogProps, "open" | "defaultOpen" | "onOpenChange"> {
  /** What is about to happen to the event. Default `"change"`. */
  purpose?: "change" | "delete" | undefined;
  /** What can be answered, the first one to begin with. Default: all three. */
  scopes?: readonly RepeatScope[] | undefined;
  /** Below the title, such as what the event is called. */
  description?: ReactNode | undefined;
  /** Runs with the answer, and the dialog closes. Cancel and Escape only close it. */
  onConfirm?: ((scope: RepeatScope) => void) | undefined;
  /** The words, for another language. */
  labels?: Partial<RepeatScopeLabels> | undefined;
}

export type RepeatScopeDialogProps = RepeatScopeDialogOwnProps &
  Omit<AlertDialogContentProps, keyof RepeatScopeDialogOwnProps | "children">;

/** Lives as long as the dialog is open, so that the next event is asked about from the start. */
function ScopeQuestion({
  purpose = "change",
  scopes = everyScope,
  description,
  onConfirm,
  labels,
}: RepeatScopeDialogOwnProps) {
  const words = { ...scopeWords, ...labels };
  const [scope, setScope] = useState<RepeatScope>(scopes[0] ?? "all");
  const titleId = useId();
  const isDelete = purpose === "delete";
  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle id={titleId}>
          {isDelete ? words.deleteTitle : words.changeTitle}
        </AlertDialogTitle>
        {description != null && <AlertDialogDescription>{description}</AlertDialogDescription>}
      </AlertDialogHeader>
      <RadioGroup
        aria-labelledby={titleId}
        value={scope}
        onValueChange={(next) => setScope(next as RepeatScope)}
      >
        {scopes.map((each) => (
          <Label key={each} className="min-h-6 items-center gap-2.5 font-normal">
            <RadioGroupItem value={each} />
            {words[each]}
          </Label>
        ))}
      </RadioGroup>
      <AlertDialogFooter>
        <AlertDialogClose render={<Button variant="outline" />}>{words.cancel}</AlertDialogClose>
        <AlertDialogClose
          render={<Button variant={isDelete ? "destructive" : "default"} />}
          onClick={() => onConfirm?.(scope)}
        >
          {isDelete ? words.delete : words.change}
        </AlertDialogClose>
      </AlertDialogFooter>
    </>
  );
}

/** Asks what a change to an event that repeats is for. It also works alone, such as after a drag. */
export const RepeatScopeDialog = forwardRef<HTMLDivElement, RepeatScopeDialogProps>(
  function RepeatScopeDialog(
    { open, defaultOpen, onOpenChange, purpose, scopes, description, onConfirm, labels, ...props },
    ref,
  ) {
    return (
      <AlertDialog open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
        <AlertDialogContent size="sm" {...props} ref={ref}>
          <ScopeQuestion {...{ purpose, scopes, description, onConfirm, labels }} />
        </AlertDialogContent>
      </AlertDialog>
    );
  },
);

/** The words of an Event Form. Dates and times are written already. */
export interface EventFormLabels {
  /** Default "Title". */
  title: string;
  /** Shown while there is none. Default "Add a title". */
  titlePlaceholder: string;
  /** Default "Enter a title." */
  titleMissing: string;
  /** What an event without one is saved as, with `allowUntitled`. Default "(No title)". */
  untitled: string;
  /** Default "All day". */
  allDay: string;
  /** Default "Starts". */
  starts: string;
  /** Default "Ends". */
  ends: string;
  /** Default "It ends before it begins." */
  backwards: string;
  /** Default "Time zone". */
  timeZone: string;
  /** Below the times, when the event has another zone than the calendar. Default "Thursday, 24 December, 14:00 to 15:00 (Central European Time)". */
  inZone: (time: string, zone: string) => string;
  /** Default "Repeats". */
  repeats: string;
  /** Default "Calendar". */
  calendar: string;
  /** Default "Place". */
  place: string;
  /** Default "Add a place". */
  placePlaceholder: string;
  /** Default "Notes". */
  notes: string;
  /** Default "Add notes". */
  notesPlaceholder: string;
  /** Default "Reminder". */
  reminder: string;
  /** Default "No reminder". */
  noReminder: string;
  /** Default "When it begins". */
  atStart: string;
  /** Default "10 minutes before". */
  before: (time: string) => string;
  /** Default "Save". */
  save: string;
  /** When no answer came. Default "That didn't work. What you entered is still here." */
  failed: string;
  /** Default "Delete". */
  delete: string;
  /** Default "Cancel". */
  cancel: string;
  /** In place of Cancel, when nothing can be changed. Default "Close". */
  close: string;
  /** Asked of somebody who leaves with changes. Default "Leave without saving?". */
  leaveTitle: string;
  /** Default "What you have changed will be lost." */
  leaveText: string;
  /** Default "Leave". */
  leave: string;
  /** Default "Go on editing". */
  stay: string;
  /** The question what a change is for. */
  scope: Partial<RepeatScopeLabels>;
  /** The select for how it repeats, and its dialog. */
  recurrence: Partial<RecurrenceEditorLabels>;
}

const english: EventFormLabels = {
  title: "Title",
  titlePlaceholder: "Add a title",
  titleMissing: "Enter a title.",
  untitled: "(No title)",
  allDay: "All day",
  starts: "Starts",
  ends: "Ends",
  backwards: "It ends before it begins.",
  timeZone: "Time zone",
  inZone: (time, zone) => `${time} (${zone})`,
  repeats: "Repeats",
  calendar: "Calendar",
  place: "Place",
  placePlaceholder: "Add a place",
  notes: "Notes",
  notesPlaceholder: "Add notes",
  reminder: "Reminder",
  noReminder: "No reminder",
  atStart: "When it begins",
  before: (time) => `${time} before`,
  save: "Save",
  failed: "That didn't work. What you entered is still here.",
  delete: "Delete",
  cancel: "Cancel",
  close: "Close",
  leaveTitle: "Leave without saving?",
  leaveText: "What you have changed will be lost.",
  leave: "Leave",
  stay: "Go on editing",
  scope: {},
  recurrence: {},
};

/** What has to be saved beside the event itself. */
export interface EventFormDetails {
  /** What the change is for. `null` for an event that didn't repeat. */
  scope: RepeatScope | null;
  /** The day of the date that was opened, before the change. With "this", the series leaves it out. */
  occurrence: string;
  /** With "following", the rule of the old series, which ends the day before. The event is a new one then. */
  before: string | null;
  /** What the form sends, for fields of your own. */
  data: FormData;
}

export interface EventFormActions {
  /** What Cancel does: asks first when something has been changed, and then runs `onCancel`. */
  leave: () => void;
}

// biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing is a success.
type Reply = Promise<FormResult | undefined | void> | FormResult | undefined | void;

export interface EventFormOwnProps<Data = unknown>
  extends Pick<DateSettings, "locale" | "timeZone" | "weekStartsOn" | "hourCycle" | "now"> {
  /** The event to change, or a new one: `{ start }` is enough. */
  event: EventFormEvent<Data>;
  /**
   * Runs with the event to save. While its promise is under way the fields rest. If it fails, or gives
   * `{ ok: false, message, errors }`, that is said and everything typed stays.
   */
  onSubmit?:
    | ((event: EventFormResult<Data>["event"], details: EventFormDetails) => Reply)
    | undefined;
  /** Shows a button that deletes an event with an `id`. It gets the event as it was. */
  onDelete?:
    | ((event: EventFormEvent<Data>, details: Omit<EventFormDetails, "data">) => Reply)
    | undefined;
  /** Shows a button to leave, which asks first when something has been changed. */
  onCancel?: (() => void) | undefined;
  /** Gets `leave()`, for a dialog that somebody closes with Escape. */
  actionsRef?: Ref<EventFormActions> | undefined;
  /** The calendars to choose from. With one or none there is no row for them. */
  calendars?: readonly EventCalendarSource[] | undefined;
  /** Lets people choose the event's zone. Default `false`. */
  showTimeZone?: boolean | undefined;
  /** How long an event is that has no `end` yet. Default `60`. */
  defaultMinutes?: number | undefined;
  /** Saves an event without a title. Default `false`. */
  allowUntitled?: boolean | undefined;
  /** Shows the event as text. Default: the event's own `readOnly`. */
  readOnly?: boolean | undefined;
  /** `"quick"` has the title and the times, for a popover. Default `"full"`. */
  density?: "quick" | "full" | undefined;
  /** The words, for another language. */
  labels?: { [Name in keyof EventFormLabels]?: EventFormLabels[Name] | undefined } | undefined;
  /** The rows you want, with fields of your own among them. Default: all that `density` has. */
  children?: ReactNode | undefined;
}

export type EventFormProps<Data = unknown> = EventFormOwnProps<Data> &
  Omit<FormProps, keyof EventFormOwnProps | "onFormSubmit" | "errors" | "action">;

interface Inside {
  event: EventFormEvent;
  draft: EventDraft;
  edit: (change: (draft: EventDraft) => EventDraft) => void;
  words: EventFormLabels;
  settings: ReturnType<typeof useDateSettings>;
  place: EventFormAround;
  calendars: readonly EventCalendarSource[];
  size: "sm" | "md";
  isReadOnly: boolean;
  isBusy: boolean;
  message: string | null;
  allowUntitled: boolean;
  showTimeZone: boolean;
  onDelete: (() => void) | undefined;
  onLeave: (() => void) | undefined;
}

const EventFormContext = createContext<Inside | null>(null);

function useInside(part: string): Inside {
  const form = useContext(EventFormContext);
  if (!form) throw new Error(`Glowyx UI: ${part} must be inside an EventForm.`);
  return form;
}

type Question = { purpose: "change" | "delete"; scopes: RepeatScope[] };

function EventFormFrame(
  {
    event,
    onSubmit,
    onDelete,
    onCancel,
    actionsRef,
    calendars = [],
    showTimeZone = false,
    defaultMinutes = 60,
    allowUntitled = false,
    readOnly = event.readOnly ?? false,
    density = "full",
    labels,
    children,
    locale,
    timeZone,
    weekStartsOn,
    hourCycle,
    now,
    className,
    ...props
  }: EventFormProps,
  forwardedRef: ForwardedRef<HTMLFormElement>,
) {
  const settings = useDateSettings({ locale, timeZone, weekStartsOn, hourCycle, now });
  const said = Object.entries(labels ?? {}).filter(([, word]) => word !== undefined);
  const words: EventFormLabels = { ...english, ...Object.fromEntries(said) };
  const place = { timeZone: settings.timeZone, zoned: timeZone !== undefined };

  const base = draftOf(event, place, defaultMinutes);
  const [edited, setEdited] = useState<EventDraft | null>(null);
  const draft = edited ?? base;
  const isDirty = edited !== null && JSON.stringify(edited) !== JSON.stringify(base);

  const form = useRef<HTMLFormElement>(null);
  const ref = useMergedRefs(form, forwardedRef);
  // What was asked stays while the dialog fades out.
  const [question, setQuestion] = useState<Question>({ purpose: "change", scopes: [] });
  const [isAsking, setIsAsking] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);

  /** What the form began with when it was last sent. */
  const sent = useRef("");
  const { submit, pending, errors, message, done, reset } = useFormSubmit(
    async (send: () => Reply) => (await send()) ?? undefined,
    {
      offlineMessage: words.failed,
      onDone: () => {
        // The app may have the saved event back already, and then it is what the form shows.
        if (JSON.stringify(base) !== sent.current) setEdited(null);
      },
    },
  );
  // What was saved comes back as `event`. Another event has nothing to do with what was typed.
  const [seen, setSeen] = useState({ id: event.id, base });
  if (seen.id !== event.id || JSON.stringify(seen.base) !== JSON.stringify(base)) {
    setSeen({ id: event.id, base });
    if (done || seen.id !== event.id) setEdited(null);
  }

  const save = (scope: RepeatScope | null) => {
    const data = new FormData(form.current ?? undefined);
    const result = resultOf(event, draft, scope, place);
    sent.current = JSON.stringify(base);
    const title = result.event.title || words.untitled;
    const { occurrence, before } = result;
    submit(() => onSubmit?.({ ...result.event, title }, { scope, occurrence, before, data }));
  };
  const remove = (scope: RepeatScope | null) => {
    sent.current = JSON.stringify(base);
    const { occurrence, before } = resultOf(event, base, scope, place);
    submit(() => onDelete?.(event, { scope, occurrence, before }));
  };
  const answer = (purpose: Question["purpose"], scope: RepeatScope | null) =>
    purpose === "delete" ? remove(scope) : save(scope);
  /** Asks only where there is more than one answer. */
  const ask = (purpose: Question["purpose"]) => {
    const isNew = event.id === undefined;
    const all = isNew ? [] : scopesOf(event, purpose === "delete" ? base : draft, place);
    if (all.length > 1) {
      setQuestion({ purpose, scopes: all });
      setIsAsking(true);
    } else answer(purpose, all[0] ?? null);
  };

  const leave = useStableCallback(() => {
    if (isDirty) setIsLeaving(true);
    else onCancel?.();
  });
  useImperativeHandle(actionsRef, () => ({ leave: () => void leave() }), [leave]);

  const inside: Inside = {
    event,
    draft,
    // Two changes at once, such as a day and what it takes along, both count.
    edit: (change) => setEdited((last) => change(last ?? base)),
    words,
    settings,
    place,
    calendars,
    size: density === "quick" ? "sm" : "md",
    isReadOnly: readOnly,
    isBusy: pending,
    message,
    allowUntitled,
    showTimeZone,
    onDelete: onDelete && event.id !== undefined ? () => ask("delete") : undefined,
    onLeave: onCancel && leave,
  };
  return (
    <EventFormContext.Provider value={inside}>
      <Form
        {...props}
        ref={ref}
        data-slot="event-form"
        data-density={density}
        data-readonly={readOnly ? "" : undefined}
        className={cn("@container/event-form w-full min-w-0 gap-4", className as string)}
        errors={errors}
        onFormSubmit={() => {
          if (!pending && !isBackwards(draft)) ask("change");
        }}
      >
        {children ?? (
          <>
            <EventFormTitle />
            <EventFormTime />
            {density === "full" && (
              <>
                <EventFormRepeat />
                <EventFormCalendar />
                <EventFormPlace />
                <EventFormReminder />
                <EventFormNotes />
              </>
            )}
            <EventFormFooter />
          </>
        )}
      </Form>
      <RepeatScopeDialog
        {...question}
        open={isAsking}
        onOpenChange={setIsAsking}
        description={draft.title.trim() || undefined}
        labels={words.scope}
        onConfirm={(scope) => answer(question.purpose, scope)}
      />
      <ConfirmDialog
        open={isLeaving}
        onOpenChange={setIsLeaving}
        title={words.leaveTitle}
        description={words.leaveText}
        action={words.leave}
        cancel={words.stay}
        variant="destructive"
        onConfirm={() => {
          reset();
          onCancel?.();
        }}
      />
    </EventFormContext.Provider>
  );
}

/**
 * Makes or changes an event of a calendar: its title, its times, how it repeats and what a change is
 * for. It stands in a popover, a dialog or a drawer of yours. Other props go to the form.
 */
export const EventForm = forwardRef(EventFormFrame) as unknown as <Data = unknown>(
  props: EventFormProps<Data> & RefAttributes<HTMLFormElement>,
) => ReactElement;

export interface EventFormRowOwnProps {
  /** At its start, in a quiet colour. */
  icon?: ReactNode | undefined;
}

export type EventFormRowProps = EventFormRowOwnProps & PartProps<"div">;

/** A row with an icon, for a Field of your own. */
export const EventFormRow = forwardRef<HTMLElement, EventFormRowProps>(function EventFormRow(
  { icon, children, ...props },
  ref,
) {
  const { size, isReadOnly } = useInside("EventFormRow");
  const height = isReadOnly ? "min-h-5" : size === "sm" ? "min-h-8" : "min-h-10";
  return usePart(
    "div",
    "event-form-row",
    "grid min-w-0 gap-x-3 @3xs/event-form:grid-cols-[1rem_minmax(0,1fr)]",
    {
      ...props,
      children: (
        <>
          <span
            aria-hidden="true"
            data-slot="event-form-icon"
            className={cn(
              "hidden items-center self-start text-muted-foreground @3xs/event-form:flex [&_svg]:size-4",
              height,
            )}
          >
            {icon}
          </span>
          <div
            data-slot="event-form-content"
            className="flex min-w-0 flex-col justify-center gap-2 text-foreground text-sm"
          >
            {children}
          </div>
        </>
      ),
    },
    ref,
  );
});

export type EventFormTitleProps = PartProps<"div">;

/** The title, in large letters. */
export const EventFormTitle = forwardRef<HTMLElement, EventFormTitleProps>(
  function EventFormTitle(props, ref) {
    const { draft, edit, words, isReadOnly, isBusy, allowUntitled } = useInside("EventFormTitle");
    return usePart(
      "div",
      "event-form-title",
      "min-w-0 text-foreground",
      {
        ...props,
        children: isReadOnly ? (
          <p data-slot="event-form-name" className="m-0 font-semibold text-lg wrap-break-word">
            {draft.title || words.untitled}
          </p>
        ) : (
          <Field
            name="title"
            validate={(value) =>
              allowUntitled || String(value ?? "").trim() ? null : words.titleMissing
            }
          >
            <FieldLabel className="sr-only">{words.title}</FieldLabel>
            <Input
              variant="plain"
              className="-ms-3 w-[calc(100%+0.75rem)] max-w-none font-semibold text-lg md:text-lg"
              placeholder={words.titlePlaceholder}
              autoComplete="off"
              aria-required={!allowUntitled || undefined}
              readOnly={isBusy}
              value={draft.title}
              onValueChange={(title) => edit((now) => ({ ...now, title }))}
            />
            <FieldError />
          </Field>
        ),
      },
      ref,
    );
  },
);

const rowGrid =
  "grid min-w-0 items-start gap-x-3 gap-y-1 @xs/event-form:grid-cols-[4rem_minmax(0,1fr)]";

export type EventFormTimeProps = PartProps<"div">;

/** All day or not, the start and the end, and the zone where `showTimeZone` is set. */
export const EventFormTime = forwardRef<HTMLElement, EventFormTimeProps>(
  function EventFormTime(props, ref) {
    const form = useInside("EventFormTime");
    const { draft, edit, words, settings, place, size, isReadOnly, isBusy, showTimeZone } = form;
    const { allDay, zoned, timeZone, start, end } = draft;
    const { locale, hourCycle, weekStartsOn } = settings;
    /** Emptied, or half typed. The draft keeps the last whole one meanwhile. */
    const [blank, setBlank] = useState<"start" | "end" | null>(null);

    const isWrong = isBackwards(draft);
    const at = (moment: EventMoment) => {
      if (allDay) return moment.day;
      return zoned ? toInstant(wallOf(moment), timeZone) : wallOf(moment);
    };
    const text = (zone: string) => {
      const event = { id: "", title: "", start: at(start), end: at(end) };
      const range = settings.labels.range;
      const options = {
        timeZone: zone,
        locale,
        hourCycle,
        allDay: words.allDay.toLowerCase(),
        range,
      };
      return eventTimeText(event, options);
    };
    const zoneName = (zone: string) => timeZoneLabel(at(start), zone, locale, "generic");
    const isElsewhere = zoned && !allDay && !isWrong && timeZone !== place.timeZone;

    const picker = (which: "start" | "end", label: string) => {
      const moment = draft[which];
      const change = (text: string | null) => {
        setBlank(text === null ? which : null);
        if (text === null) return;
        const next = { day: text.slice(0, 10), time: text.slice(11, 16) || moment.time };
        edit((now) => (which === "start" ? withStart(now, next) : { ...now, end: next }));
      };
      const shared = {
        ...{ locale, weekStartsOn, readOnly: isBusy, required: true, onValueChange: change },
        value: blank === which ? null : allDay ? moment.day : wallOf(moment),
      };
      const isLate = which === "end" && isWrong;
      return (
        <Field name={which} invalid={isLate || undefined} className={rowGrid}>
          <FieldLabel
            className={cn("text-muted-foreground", size === "sm" ? "min-h-8" : "min-h-10")}
          >
            {label}
          </FieldLabel>
          <div data-slot="event-form-picker" className="flex min-w-0 flex-col gap-1.5">
            {allDay ? (
              <DatePicker {...shared}>
                <DatePickerField size={size} />
                <DatePickerContent />
              </DatePicker>
            ) : (
              <DateTimePicker {...shared} hourCycle={hourCycle}>
                <DateTimePickerField size={size} />
                <DateTimePickerContent />
              </DateTimePicker>
            )}
            <FieldError>{isLate ? words.backwards : undefined}</FieldError>
          </div>
        </Field>
      );
    };

    return (
      <EventFormRow icon={<ClockIcon />} {...props} data-slot="event-form-time" ref={ref}>
        {isReadOnly ? (
          <span data-slot="event-form-text" suppressHydrationWarning>
            {isElsewhere ? words.inZone(text(timeZone), zoneName(timeZone)) : text(timeZone)}
          </span>
        ) : (
          <>
            <Label
              className={cn(
                "items-center self-start font-normal",
                size === "sm" ? "min-h-8" : "min-h-10",
              )}
            >
              <Switch
                checked={allDay}
                disabled={isBusy}
                onCheckedChange={(next) => {
                  setBlank(null);
                  edit((now) => withAllDay(now, next));
                }}
              />
              {words.allDay}
            </Label>
            {picker("start", words.starts)}
            {picker("end", words.ends)}
            {showTimeZone && zoned && !allDay && (
              <Field name="timeZone">
                <FieldLabel className="sr-only">{words.timeZone}</FieldLabel>
                <TimeZoneSelect
                  size={size}
                  locale={locale}
                  at={at(start)}
                  readOnly={isBusy}
                  value={timeZone}
                  onValueChange={(zone) => {
                    if (zone) edit((now) => withTimeZone(now, zone));
                  }}
                />
              </Field>
            )}
          </>
        )}
        {isElsewhere && (
          <span
            data-slot="event-form-elsewhere"
            className="text-muted-foreground"
            suppressHydrationWarning
          >
            {words.inZone(text(place.timeZone), zoneName(place.timeZone))}
          </span>
        )}
      </EventFormRow>
    );
  },
);

export type EventFormRepeatProps = PartProps<"div">;

/** How it repeats. */
export const EventFormRepeat = forwardRef<HTMLElement, EventFormRepeatProps>(
  function EventFormRepeat(props, ref) {
    const { draft, edit, words, settings, size, isReadOnly, isBusy } = useInside("EventFormRepeat");
    const { locale, weekStartsOn } = settings;
    const { rule, allDay, start } = draft;
    const timeZone = ruleZoneOf(draft);
    if (isReadOnly && !rule) return null;
    const first = allDay ? start.day : wallOf(start);
    const say = (text: string) => {
      const read = parseRecurrence(text, { timeZone });
      return "unsupported" in read
        ? text
        : describeRecurrence(read, { locale, start: first, labels: words.recurrence.sentences });
    };
    return (
      <EventFormRow icon={<RepeatIcon />} {...props} data-slot="event-form-repeat" ref={ref}>
        {isReadOnly && rule ? (
          <span data-slot="event-form-text" suppressHydrationWarning>
            {say(rule)}
          </span>
        ) : (
          <Field name="rule">
            <FieldLabel className="sr-only" nativeLabel={false} render={<div />}>
              {words.repeats}
            </FieldLabel>
            <RecurrenceSelect
              {...{ locale, weekStartsOn, size, timeZone }}
              start={first}
              disabled={isBusy}
              labels={words.recurrence}
              value={rule}
              onValueChange={(next) => edit((now) => ({ ...now, rule: next }))}
            />
            <FieldError />
          </Field>
        )}
      </EventFormRow>
    );
  },
);

const tones: Record<EventCalendarTone, string> = {
  ...toneRing,
  "chart-1": "[--glowyx-tone:--theme(--color-chart-1)]",
  "chart-2": "[--glowyx-tone:--theme(--color-chart-2)]",
  "chart-3": "[--glowyx-tone:--theme(--color-chart-3)]",
  "chart-4": "[--glowyx-tone:--theme(--color-chart-4)]",
  "chart-5": "[--glowyx-tone:--theme(--color-chart-5)]",
};

export type EventFormCalendarProps = PartProps<"div">;

/** The calendar it is in, with that one's colour. Nothing with fewer than two `calendars`. */
export const EventFormCalendar = forwardRef<HTMLElement, EventFormCalendarProps>(
  function EventFormCalendar(props, ref) {
    const { draft, edit, words, calendars, size, isReadOnly, isBusy } =
      useInside("EventFormCalendar");
    const chosen = calendars.find(({ id }) => id === draft.calendarId);
    if (isReadOnly ? !chosen : calendars.length < 2) return null;
    const icon = chosen ? (
      <span
        data-slot="event-form-tone"
        className={cn(
          "mx-0.5 size-3 rounded-[3px] bg-(--glowyx-tone) [print-color-adjust:exact] forced-colors:forced-color-adjust-none",
          tones[chosen.tone ?? "brand"],
        )}
      />
    ) : (
      <CalendarIcon />
    );
    return (
      <EventFormRow icon={icon} {...props} data-slot="event-form-calendar" ref={ref}>
        {isReadOnly ? (
          chosen?.label
        ) : (
          <Field name="calendar">
            <FieldLabel className="sr-only">{words.calendar}</FieldLabel>
            <NativeSelect
              size={size}
              disabled={isBusy}
              placeholder={words.calendar}
              value={draft.calendarId}
              onValueChange={(calendarId) => edit((now) => ({ ...now, calendarId }))}
            >
              {calendars.map(({ id, label }) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </NativeSelect>
            <FieldError />
          </Field>
        )}
      </EventFormRow>
    );
  },
);

export type EventFormPlaceProps = PartProps<"div">;

/** Where it is. */
export const EventFormPlace = forwardRef<HTMLElement, EventFormPlaceProps>(
  function EventFormPlace(props, ref) {
    const { draft, edit, words, size, isReadOnly, isBusy } = useInside("EventFormPlace");
    if (isReadOnly && !draft.place) return null;
    return (
      <EventFormRow icon={<MapPinIcon />} {...props} data-slot="event-form-place" ref={ref}>
        {isReadOnly ? (
          <span data-slot="event-form-text" className="wrap-anywhere">
            {draft.place}
          </span>
        ) : (
          <Field name="place">
            <FieldLabel className="sr-only">{words.place}</FieldLabel>
            <Input
              size={size}
              placeholder={words.placePlaceholder}
              readOnly={isBusy}
              value={draft.place}
              onValueChange={(where) => edit((now) => ({ ...now, place: where }))}
            />
            <FieldError />
          </Field>
        )}
      </EventFormRow>
    );
  },
);

export type EventFormNotesProps = PartProps<"div">;

/** Whatever else there is to say. */
export const EventFormNotes = forwardRef<HTMLElement, EventFormNotesProps>(
  function EventFormNotes(props, ref) {
    const { draft, edit, words, isReadOnly, isBusy } = useInside("EventFormNotes");
    if (isReadOnly && !draft.notes) return null;
    return (
      <EventFormRow icon={<TextIcon />} {...props} data-slot="event-form-notes" ref={ref}>
        {isReadOnly ? (
          <p data-slot="event-form-text" className="m-0 whitespace-pre-line wrap-anywhere">
            {draft.notes}
          </p>
        ) : (
          <Field name="notes">
            <FieldLabel className="sr-only">{words.notes}</FieldLabel>
            <Textarea
              rows={2}
              autoGrow
              className="min-h-16"
              placeholder={words.notesPlaceholder}
              readOnly={isBusy}
              value={draft.notes}
              onChange={({ target }) => edit((now) => ({ ...now, notes: target.value }))}
            />
            <FieldError />
          </Field>
        )}
      </EventFormRow>
    );
  },
);

const usualReminders = [0, 5, 10, 15, 30, 60, 1440];

export type EventFormReminderProps = PartProps<"div">;

/** When somebody is told of it. Nothing for an event without `reminders`. */
export const EventFormReminder = forwardRef<HTMLElement, EventFormReminderProps>(
  function EventFormReminder(props, ref) {
    const { event, draft, edit, words, settings, size, isReadOnly, isBusy } =
      useInside("EventFormReminder");
    const { reminder } = draft;
    if (!event.reminders || (isReadOnly && reminder === null)) return null;
    const say = (minutes: number) => {
      if (minutes === 0) return words.atStart;
      const [unit, count] =
        minutes % 1440 === 0
          ? ["day", minutes / 1440]
          : minutes % 60 === 0
            ? ["hour", minutes / 60]
            : ["minute", minutes];
      const format = { style: "unit", unit: unit as string, unitDisplay: "long" } as const;
      return words.before(new Intl.NumberFormat(settings.locale, format).format(count as number));
    };
    const offered = new Set([...usualReminders, ...(reminder === null ? [] : [reminder])]);
    return (
      <EventFormRow icon={<BellIcon />} {...props} data-slot="event-form-reminder" ref={ref}>
        {isReadOnly && reminder !== null ? (
          <span data-slot="event-form-text" suppressHydrationWarning>
            {say(reminder)}
          </span>
        ) : (
          <Field name="reminder">
            <FieldLabel className="sr-only">{words.reminder}</FieldLabel>
            <NativeSelect
              size={size}
              disabled={isBusy}
              value={reminder === null ? "none" : String(reminder)}
              onValueChange={(next) =>
                edit((now) => ({ ...now, reminder: next === "none" ? null : Number(next) }))
              }
            >
              <option value="none">{words.noReminder}</option>
              {[...offered]
                .sort((one, other) => one - other)
                .map((minutes) => (
                  <option key={minutes} value={String(minutes)} suppressHydrationWarning>
                    {say(minutes)}
                  </option>
                ))}
            </NativeSelect>
            <FieldError />
          </Field>
        )}
      </EventFormRow>
    );
  },
);

export type EventFormFooterProps = PartProps<"div">;

/** What went wrong, and the buttons: Delete at the start, Cancel and Save at the end. */
export const EventFormFooter = forwardRef<HTMLElement, EventFormFooterProps>(
  function EventFormFooter(props, ref) {
    const { words, message, isReadOnly, isBusy, onDelete, onLeave, size } =
      useInside("EventFormFooter");
    const isEmpty = isReadOnly && !onLeave;
    const element = usePart(
      "div",
      "event-form-footer",
      "flex min-w-0 flex-col gap-3",
      {
        ...props,
        children: (
          <>
            {message && <Alert variant="error">{message}</Alert>}
            <div
              data-slot="event-form-buttons"
              className="flex min-w-0 flex-wrap items-center justify-end gap-2"
            >
              {onDelete && !isReadOnly && (
                <Button
                  type="button"
                  variant="ghost"
                  size={size}
                  disabled={isBusy}
                  className={cn("me-auto text-destructive", size === "sm" ? "-ms-3" : "-ms-4")}
                  onClick={onDelete}
                >
                  <Trash2Icon />
                  {words.delete}
                </Button>
              )}
              {onLeave && (
                <Button type="button" variant="outline" size={size} onClick={onLeave}>
                  {isReadOnly ? words.close : words.cancel}
                </Button>
              )}
              {!isReadOnly && (
                <Button type="submit" size={size} loading={isBusy}>
                  {words.save}
                </Button>
              )}
            </div>
          </>
        ),
      },
      ref,
    );
    return isEmpty ? null : element;
  },
);
