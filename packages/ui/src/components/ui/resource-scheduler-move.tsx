"use client";

import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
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
import type { ScheduleLine } from "../../lib/resource-schedule.js";
import { Alert } from "./alert.js";
import { Button } from "./button.js";
import { DatePicker, DatePickerContent, DatePickerField } from "./date-picker.js";
import { DateTimePicker, DateTimePickerContent, DateTimePickerField } from "./date-time-picker.js";
import type { UseEventCalendarReturn } from "./event-calendar.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { NativeSelect } from "./native-select.js";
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

interface Row {
  id: string;
  label: string;
  children?: readonly Row[] | undefined;
}

interface MoveProps {
  event: CalendarEvent;
  calendar: UseEventCalendarReturn;
  /** All rows, those of folded groups too. */
  lines: readonly ScheduleLine<Row>[];
  labels: ResourceSchedulerMoveLabels;
  onDone: () => void;
}

const isPromise = (value: unknown): value is PromiseLike<unknown> =>
  typeof (value as PromiseLike<unknown> | null)?.then === "function";

/** What dragging does, with fields and a button. */
function MoveForm({ event, calendar, lines, labels, onDone }: MoveProps) {
  const { settings, dragOptions, size } = calendar;
  const { locale, timeZone, hourCycle, weekStartsOn } = settings;
  const around = { timeZone, zoned: false };
  const [draft, setDraft] = useState(() => draftOf(event, around, 60));
  const [resourceId, setResourceId] = useState(event.resourceId ?? "");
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
  const isLate = isBackwards(draft);

  const submit = (cause: FormEvent<HTMLFormElement>) => {
    cause.preventDefault();
    // The panel stands in the page's own form for React, if there is one around the calendar.
    cause.stopPropagation();
    if (isLate || blank || state.busy) return;
    const { start, end } = resultOf(event, draft, null, around).event;
    if (start === event.start && end === event.end && resourceId === event.resourceId) {
      onDone();
      return;
    }
    const change = { start, end, resourceId };
    const isStretched = start === event.start && resourceId === event.resourceId;
    const reason = isStretched ? "resize" : "move";
    const slot = { date: draft.start.day, resourceId };
    const answer =
      dragOptions.canDrop?.({ ...event, ...change }, { reason, slot, from: event }) ?? true;
    if (answer !== true) {
      setState({ busy: false, error: typeof answer === "string" ? answer : labels.refused });
      return;
    }
    let isOver = false;
    const revert = () => {
      if (isOver) return;
      isOver = true;
      if (isOpen.current) setState({ busy: false, error: labels.failed });
    };
    const reply = dragOptions.onCommit?.(event, change, {
      ...{ reason, event: cause.nativeEvent, revert },
    });
    if (isOver) return;
    if (!isPromise(reply)) {
      isOver = true;
      onDone();
      return;
    }
    setState({ busy: true, error: null });
    reply.then(
      () => {
        if (isOver) return;
        isOver = true;
        if (isOpen.current) onDone();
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
        setDraft((now) => (which === "start" ? withStart(now, next) : { ...now, end: next }));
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

  /** The rows as a list, under the name of the innermost group they are in. */
  const groups: { name: string | null; key: string; rows: Row[] }[] = [];
  const path: string[] = [];
  for (const { resource, depth, count } of lines) {
    path.length = depth;
    if (count !== null) path.push(resource.label);
    else {
      const name = path.join(", ") || null;
      const last = groups.at(-1);
      if (last?.name === name) last.rows.push(resource);
      else groups.push({ name, key: resource.id, rows: [resource] });
    }
  }
  const optionsOf = (rows: readonly Row[]) =>
    rows.map((row) => (
      <option key={row.id} value={row.id}>
        {row.label}
      </option>
    ));

  return (
    <form
      noValidate
      data-slot="resource-scheduler-move"
      onSubmit={submit}
      className="flex flex-col gap-3 border-border border-t pt-3"
    >
      <Field>
        <FieldLabel>{labels.row}</FieldLabel>
        <NativeSelect
          size={size}
          value={resourceId}
          disabled={state.busy}
          onValueChange={(next) => setResourceId(next ?? "")}
        >
          {groups.map(({ name, key, rows }) =>
            name === null ? (
              optionsOf(rows)
            ) : (
              <optgroup key={key} label={name}>
                {optionsOf(rows)}
              </optgroup>
            ),
          )}
        </NativeSelect>
      </Field>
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
  /** Your own content, between the times and the fields. */
  children?: ReactNode | undefined;
}

/** What opens beside an event that was pressed: all of its title, its times, and the fields to move it. */
export function ResourceSchedulerPanel({
  event,
  anchor,
  children,
  ...move
}: ResourceSchedulerPanelProps) {
  const { calendar, lines, onDone } = move;
  const { locale, timeZone, hourCycle, labels } = calendar.settings;
  // While it closes, it still shows the one it was for.
  const [last, setLast] = useState(event);
  if (event && event !== last) setLast(event);
  const shown = event ?? last;
  const row = lines.find(({ resource }) => resource.id === shown?.resourceId)?.resource.label;
  const when =
    shown &&
    eventTimeText(shown, {
      ...{ timeZone, locale, hourCycle, range: labels.range },
      allDay: calendar.labels.allDay,
    });
  return (
    <Popover open={event !== null} onOpenChange={(open) => !open && onDone()}>
      <PopoverContent
        anchor={anchor}
        align="start"
        finalFocus={() => anchor() ?? true}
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
            {calendar.canEdit(shown) && <MoveForm key={shown.id} event={shown} {...move} />}
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}
