"use client";

import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import {
  draftOf,
  type EventMoment,
  isBackwards,
  resultOf,
  wallOf,
  withStart,
} from "../../lib/event-form-draft.js";
import type { CalendarEvent } from "../../lib/event-layout.js";
import { eventTimeText } from "../../lib/event-time-text.js";
import { Alert } from "./alert.js";
import { Button } from "./button.js";
import { DatePicker, DatePickerContent, DatePickerField } from "./date-picker.js";
import { DateTimePicker, DateTimePickerContent, DateTimePickerField } from "./date-time-picker.js";
import type { EventCalendarResources, UseEventCalendarReturn } from "./event-calendar.js";
import { EventCalendarRowField } from "./event-calendar-row-field.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Popover, PopoverContent, PopoverTitle } from "./popover.js";

/** What the panel of an event writes, part of the words of a Resource Scheduler. */
export interface ResourceSchedulerMoveLabels {
  /** The field for whose row it is in. Default "Row". */
  row: string;
  /** Default "Starts". */
  starts: string;
  /** Default "Ends". */
  ends: string;
  /** Default "It ends before it begins.". */
  backwards: string;
  /** Default "Move". */
  move: string;
  /** Default "Cancel". */
  cancel: string;
  /** Where it can't be, when `canDrop` gives no reason. Default "It can't be moved there.". */
  refused: string;
  /** The promise failed. Default "That didn't work. Nothing has been changed.". */
  failed: string;
}

interface MoveProps {
  event: CalendarEvent;
  calendar: UseEventCalendarReturn;
  /** All rows, those of folded groups too. */
  resources: EventCalendarResources;
  labels: ResourceSchedulerMoveLabels;
  onDone: () => void;
}

/** What was typed. The rest keeps up with the event, which somebody else may move meanwhile. */
interface Typed {
  start?: EventMoment | undefined;
  end?: EventMoment | undefined;
  resourceId?: string | undefined;
}

const isPromise = (value: unknown): value is PromiseLike<unknown> =>
  typeof (value as PromiseLike<unknown> | null)?.then === "function";

/** What dragging does, with fields and a button. */
function MoveForm({
  event,
  calendar,
  resources,
  labels,
  onDone,
  onLate,
}: MoveProps & {
  /** It didn't work, and the panel is closed already. */
  onLate: (title: string) => void;
}) {
  const { settings, dragOptions, size, events, range } = calendar;
  const { locale, timeZone, hourCycle, weekStartsOn } = settings;
  const around = { timeZone, zoned: false };
  const [typed, setTyped] = useState<Typed>({});
  const draftWith = ({ start, end }: Typed) => {
    const now = draftOf(event, around, 60);
    return { ...now, start: start ?? now.start, end: end ?? now.end };
  };
  const draft = draftWith(typed);
  const { resourceId = event.resourceId ?? "" } = typed;
  const [blank, setBlank] = useState<"start" | "end" | null>(null);
  const [state, setState] = useState<{ busy: boolean; error: string | null }>({
    ...{ busy: false, error: null },
  });
  /** The panel may be gone before the answer is there. */
  const isOpen = useRef(false);
  useEffect(() => {
    isOpen.current = true;
    return () => {
      isOpen.current = false;
    };
  }, []);
  // In the night when the clocks go back an end can read earlier than its start, and be right.
  const isLate = typed.end !== undefined && isBackwards(draft);

  const submit = (cause: FormEvent<HTMLFormElement>) => {
    cause.preventDefault();
    // The panel stands in the page's own form for React, if there is one around the calendar.
    cause.stopPropagation();
    if (isLate || blank || state.busy) return;
    const written = resultOf(event, draft, null, around).event;
    const start = typed.start ? written.start : event.start;
    const end = typed.end ? written.end : event.end;
    if (start === event.start && end === event.end && resourceId === event.resourceId) {
      onDone();
      return;
    }
    const change = { start, end, resourceId };
    const isStretched = start === event.start && resourceId === event.resourceId;
    const reason = isStretched ? "resize" : "move";
    const slot = { date: draft.start.day, resourceId };
    const answer =
      dragOptions.canDrop?.({ ...event, ...change }, { reason, slot, from: event, events }) ?? true;
    if (answer !== true) {
      setState({ busy: false, error: typeof answer === "string" ? answer : labels.refused });
      return;
    }
    let isOver = false;
    const revert = () => {
      if (isOver) return;
      isOver = true;
      if (isOpen.current) setState({ busy: false, error: labels.failed });
      else onLate(event.title);
    };
    const finish = () => {
      isOver = true;
      if (!isOpen.current) return;
      // It would be gone from sight.
      const { day } = draft.start;
      if (range && (day > range.end || draft.end.day < range.start)) calendar.setDate(day);
      onDone();
    };
    const reply = dragOptions.onCommit?.(event, change, {
      ...{ reason, event: cause.nativeEvent, revert },
    });
    if (isOver) return;
    if (!isPromise(reply)) {
      finish();
      return;
    }
    setState({ busy: true, error: null });
    reply.then(
      () => {
        if (!isOver) finish();
      },
      // The error goes on to whoever listens for those that nobody has caught.
      (error: unknown) => {
        revert();
        throw error;
      },
    );
  };

  const picker = (which: "start" | "end", label: string) => {
    const moment = draft[which];
    const isWrong = which === "end" && isLate;
    const shared = {
      ...{ locale, weekStartsOn, readOnly: state.busy, required: true },
      value: blank === which ? null : draft.allDay ? moment.day : wallOf(moment),
      onValueChange: (text: string | null) => {
        setBlank(text === null ? which : null);
        if (text === null) return;
        const next: EventMoment = {
          day: text.slice(0, 10),
          time: text.slice(11, 16) || moment.time,
        };
        setTyped((now) => {
          if (which === "end") return { ...now, end: next };
          // It stays as long as it is.
          const { start, end } = withStart(draftWith(now), next);
          return { ...now, start, end };
        });
      },
    };
    return (
      <Field invalid={isWrong || undefined}>
        <FieldLabel>{label}</FieldLabel>
        {draft.allDay ? (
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
        <FieldError>{isWrong ? labels.backwards : undefined}</FieldError>
      </Field>
    );
  };

  return (
    <form
      noValidate
      data-slot="resource-scheduler-move"
      onSubmit={submit}
      className="flex flex-col gap-3 border-border border-t pt-3"
    >
      <EventCalendarRowField
        {...{ resources, size }}
        value={resourceId}
        disabled={state.busy}
        onValueChange={(row) => setTyped((now) => ({ ...now, resourceId: row }))}
      />
      {picker("start", labels.starts)}
      {picker("end", labels.ends)}
      {state.error !== null && (
        <Alert variant="error" size="sm">
          {state.error}
        </Alert>
      )}
      <div
        data-slot="resource-scheduler-move-actions"
        className="flex flex-wrap items-center justify-end gap-2"
      >
        <Button type="button" variant="ghost" size={size} onClick={onDone}>
          {labels.cancel}
        </Button>
        <Button type="submit" size={size} loading={state.busy}>
          {labels.move}
        </Button>
      </div>
    </form>
  );
}

export interface ResourceSchedulerPanelProps extends Omit<MoveProps, "event"> {
  /** The one that was pressed. `null` while none is open. */
  event: CalendarEvent | null;
  /** The element of the event as it is now: it may have been drawn anew in another row. */
  anchor: () => HTMLElement | null;
  /** Has the focus when the event is gone. */
  home: () => HTMLElement | null;
  /** Your own content, between the times and the fields. */
  children?: ReactNode | undefined;
}

/** What opens beside an event that was pressed: all of its title, its times, and the fields to move it. */
export function ResourceSchedulerPanel({
  event,
  anchor,
  home,
  children,
  ...move
}: ResourceSchedulerPanelProps) {
  const { calendar, resources, onDone } = move;
  const { announce, region } = useAnnounce({ delay: 100 });
  const onLate = (title: string) =>
    announce(
      calendar.dragOptions.labels?.failed?.(title) ?? `${title} couldn't be saved and was put back`,
    );
  const { locale, timeZone, hourCycle, labels } = calendar.settings;
  // While it closes, it still shows the one it was for.
  const [last, setLast] = useState(event);
  if (event && event !== last) setLast(event);
  const shown = event ?? last;
  const row = resources.list.find(({ id }) => id === shown?.resourceId)?.label;
  const when =
    shown &&
    eventTimeText(shown, {
      ...{ timeZone, locale, hourCycle, range: labels.range },
      allDay: calendar.labels.allDay,
    });
  return (
    <>
      <Popover open={event !== null} onOpenChange={(open) => !open && onDone()}>
        <PopoverContent
          anchor={anchor}
          align="start"
          finalFocus={() => anchor() ?? home() ?? true}
          data-slot="resource-scheduler-panel"
        >
          {shown && (
            <>
              <div data-slot="resource-scheduler-panel-head" className="grid gap-1">
                <PopoverTitle className="wrap-anywhere">{shown.title}</PopoverTitle>
                <p
                  data-slot="resource-scheduler-panel-when"
                  className="wrap-anywhere m-0 text-muted-foreground text-sm"
                >
                  {[row, when].filter(Boolean).join(", ")}
                </p>
              </div>
              {children}
              {calendar.canEdit(shown) && (
                <MoveForm key={shown.id} event={shown} onLate={onLate} {...move} />
              )}
            </>
          )}
        </PopoverContent>
      </Popover>
      {region}
    </>
  );
}
