"use client";

import type { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { Combobox as ComboboxParts } from "@base-ui/react/combobox";
import type { Select as BaseSelect } from "@base-ui/react/select";
import { cn } from "cn";
import { ChevronDownIcon, PlusIcon, UserRoundPlusIcon } from "lucide-react";
import {
  type ClipboardEvent,
  type ComponentPropsWithoutRef,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type ReactElement,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useToday } from "../../hooks/use-now.js";
import { formatDate } from "../../lib/date-format.js";
import { daysBetween, isPlainDate, type PlainDate } from "../../lib/date-utils.js";
import { type FieldSize, fieldClasses } from "../../lib/field-styles.js";
import {
  type TaskPriority,
  type TaskState,
  taskPriorities,
  taskStates,
} from "../../lib/sample-tasks.js";
import { epochOf, type InstantLike, type TimeZoneId, toWallTime } from "../../lib/time-zone.js";
import { AvatarGroup } from "./avatar.js";
import { Button } from "./button.js";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
} from "./combobox.js";
import { PersonLine, type PersonLineProps } from "./sample-people.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.js";

/**
 * The marks, pickers and fields for tasks that lists, boards and project pages share, so that "In
 * progress" looks and reads the same in all of them. The tasks and their types are in sample-tasks,
 * which a server can read: from here it can't, as this is a client file.
 */
export {
  type SampleProject,
  sampleProjects,
  sampleTasks,
  type Task,
  type TaskPriority,
  type TaskState,
  taskPriorities,
  taskStates,
} from "../../lib/sample-tasks.js";

export type TaskStateLabels = Record<TaskState, string>;
export type TaskPriorityLabels = Record<TaskPriority, string>;

/** For the heads of columns and groups too. */
export const taskStateLabels: TaskStateLabels = {
  todo: "To do",
  doing: "In progress",
  review: "In review",
  done: "Done",
  dropped: "Dropped",
};

export const taskPriorityLabels: TaskPriorityLabels = {
  urgent: "Urgent",
  high: "High priority",
  normal: "Normal priority",
  low: "Low priority",
};

/* ---------------------------------------------------------------- marks */

type MarkSize = "sm" | "md";

interface MarkOwnProps<Labels> {
  /** Whether the word stands beside the shape. Hidden, a screen reader still reads it. Default `"hidden"`. */
  label?: "visible" | "hidden" | undefined;
  /** 14px, or 16px. Default `"md"`. */
  size?: MarkSize | undefined;
  /** Your own words. Those left out stay English. */
  labels?: Partial<Labels> | undefined;
}

type MarkElementProps = Omit<ComponentPropsWithoutRef<"span">, "children">;

export type TaskStateMarkProps = MarkOwnProps<TaskStateLabels> & {
  state: TaskState;
} & MarkElementProps;

export type PriorityMarkProps = MarkOwnProps<TaskPriorityLabels> & {
  priority: TaskPriority;
} & MarkElementProps;

const ring = <circle cx="8" cy="8" r="6.25" />;
/** What is cut out of a filled shape. Forced colours keep an svg's colours, so it takes theirs by name. */
const cutOut = "stroke-background forced-colors:stroke-[Canvas]";

/** Told apart by their shapes alone, in one colour too: an empty ring, a half one, a dot, a tick, a cross. */
const stateShapes = {
  todo: { color: "text-muted-foreground", shape: ring },
  doing: {
    color: "text-chart-1",
    shape: (
      <>
        {ring}
        <path d="M8 4.25a3.75 3.75 0 0 1 0 7.5z" fill="currentColor" stroke="none" />
      </>
    ),
  },
  review: {
    color: "text-chart-2",
    shape: (
      <>
        {ring}
        <circle cx="8" cy="8" r="2.5" fill="currentColor" stroke="none" />
      </>
    ),
  },
  done: {
    color: "text-success",
    shape: (
      <>
        <circle cx="8" cy="8" r="7" fill="currentColor" stroke="none" />
        <path d="m5 8.25 2.1 2.1L11 6.25" data-slot="task-mark-cut-out" className={cutOut} />
      </>
    ),
  },
  dropped: {
    color: "text-muted-foreground",
    shape: (
      <>
        {ring}
        <path d="m5.9 5.9 4.2 4.2m0-4.2-4.2 4.2" />
      </>
    ),
  },
} as const satisfies Record<TaskState, unknown>;

const bars = (lit: number) =>
  [0, 1, 2].map((bar) => (
    <rect
      key={bar}
      x={2 + bar * 4.5}
      y={10 - bar * 4}
      width="3"
      height={4 + bar * 4}
      rx="1"
      fill="currentColor"
      stroke="none"
      opacity={bar < lit ? 1 : 0.3}
    />
  ));

const priorityShapes = {
  urgent: {
    color: "text-destructive",
    shape: (
      <>
        <rect x="1" y="1" width="14" height="14" rx="3.5" fill="currentColor" stroke="none" />
        <path
          d="M8 4.5v4M8 11.25v.01"
          data-slot="task-mark-cut-out"
          className={cutOut}
          strokeWidth="2"
        />
      </>
    ),
  },
  high: { color: "text-foreground", shape: bars(3) },
  normal: { color: "text-foreground", shape: bars(2) },
  low: { color: "text-foreground", shape: bars(1) },
} as const satisfies Record<TaskPriority, unknown>;

interface DrawnMark {
  slot: string;
  word: string;
  kind: { color: string; shape: ReactElement | ReactElement[] };
  label: "visible" | "hidden" | undefined;
  size: MarkSize | undefined;
}

function drawMark(
  { slot, word, kind, label = "hidden", size = "md" }: DrawnMark,
  { className, ...props }: MarkElementProps,
  ref: ForwardedRef<HTMLSpanElement>,
) {
  const visible = label === "visible";
  return (
    <span
      ref={ref}
      data-slot={slot}
      data-size={size}
      className={cn("inline-flex min-w-0 max-w-full items-center gap-2 align-middle", className)}
      {...props}
    >
      <svg
        data-slot={`${slot}-shape`}
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        role={visible ? undefined : "img"}
        aria-label={visible ? undefined : word}
        aria-hidden={visible || undefined}
        className={cn(
          // An svg keeps its colour in forced colours, and could be black on black.
          "shrink-0 [print-color-adjust:exact] forced-colors:text-inherit",
          size === "sm" ? "size-3.5" : "size-4",
          kind.color,
        )}
      >
        {kind.shape}
      </svg>
      {visible && (
        <span data-slot={`${slot}-word`} className="min-w-0 wrap-break-word">
          {word}
        </span>
      )}
    </span>
  );
}

/** Where a task is, as a shape and a word. */
export const TaskStateMark = forwardRef<HTMLSpanElement, TaskStateMarkProps>(function TaskStateMark(
  { state, label, size, labels, ...props },
  ref,
) {
  const word = labels?.[state] ?? taskStateLabels[state];
  const mark = { slot: "task-state-mark", word, kind: stateShapes[state], label, size };
  return drawMark(mark, { "data-state": state, ...props } as MarkElementProps, ref);
});

/** How pressing a task is, as one to three bars or a filled square, and a word. */
export const PriorityMark = forwardRef<HTMLSpanElement, PriorityMarkProps>(function PriorityMark(
  { priority, label, size, labels, ...props },
  ref,
) {
  const word = labels?.[priority] ?? taskPriorityLabels[priority];
  const mark = { slot: "priority-mark", word, kind: priorityShapes[priority], label, size };
  return drawMark(mark, { "data-priority": priority, ...props } as MarkElementProps, ref);
});

/* -------------------------------------------------------------- selects */

/** The button of a picker that stands in a row: only its mark, on a round fill under the pointer. */
const quietButton = {
  sm: "min-h-6 min-w-6",
  md: "min-h-7 min-w-7",
  lg: "min-h-8 min-w-8",
} as const satisfies Record<FieldSize, string>;

interface PickOwnProps<Value extends string> {
  value?: Value | undefined;
  defaultValue?: Value | undefined;
  onValueChange?: ((value: Value, details: BaseSelect.Root.ChangeEventDetails) => void) | undefined;
  /** `mark` is a small button for a row, `field` a field for a form. Default `"mark"`. */
  variant?: "mark" | "field" | undefined;
  /** The height: 24, 28 or 32px for a mark, 32, 40 or 44px for a field. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The task's key, such as "KIT-42", for the name of a mark: a list has many of them. */
  taskKey?: string | undefined;
  /** The name it is submitted under. */
  name?: string | undefined;
  readOnly?: boolean | undefined;
  disabled?: boolean | undefined;
}

type TriggerProps = Omit<
  ComponentPropsWithoutRef<"button">,
  keyof PickOwnProps<string> | "children" | "type"
>;

export interface TaskStateSelectLabels extends TaskStateLabels {
  /** What a field without a FieldLabel is called. Default "State". */
  field: string;
  /** The name of a mark. Default "State: in progress, KIT-42". */
  mark: (state: string, taskKey: string | undefined) => string;
}

export interface PrioritySelectLabels extends TaskPriorityLabels {
  /** What a field without a FieldLabel is called. Default "Priority". */
  field: string;
  /** The name of a mark. Default "Priority: high priority, KIT-42". */
  mark: (priority: string, taskKey: string | undefined) => string;
}

export type TaskStateSelectProps = PickOwnProps<TaskState> & {
  /** Your own words. Those left out stay English. */
  labels?: Partial<TaskStateSelectLabels> | undefined;
} & TriggerProps;

export type PrioritySelectProps = PickOwnProps<TaskPriority> & {
  /** Your own words. Those left out stay English. */
  labels?: Partial<PrioritySelectLabels> | undefined;
} & TriggerProps;

const nameWith = (what: string) => (word: string, taskKey: string | undefined) =>
  `${what}: ${word.toLowerCase()}${taskKey ? `, ${taskKey}` : ""}`;

interface PickSetup<Value extends string> {
  options: readonly Value[];
  words: Record<Value, string>;
  field: string;
  mark: (word: string, taskKey: string | undefined) => string;
  draw: (value: Value, label: "visible" | "hidden") => ReactElement;
}

function TaskPick<Value extends string>({
  setup,
  triggerRef,
  value,
  defaultValue,
  onValueChange,
  variant = "mark",
  size = "md",
  taskKey,
  name,
  readOnly,
  disabled,
  className,
  ...props
}: PickOwnProps<Value> &
  TriggerProps & { setup: PickSetup<Value>; triggerRef: ForwardedRef<HTMLButtonElement> }) {
  const { options, words, draw } = setup;
  const isField = variant === "field";
  const wordOf = (value: Value) => words[value];
  const nameId = useId();
  return (
    <Select<Value>
      items={options.map((option) => ({ value: option, label: wordOf(option) }))}
      {...(value === undefined ? { defaultValue: defaultValue ?? null } : { value })}
      onValueChange={(next, details) => {
        if (next !== null) onValueChange?.(next, details);
      }}
      name={name}
      readOnly={readOnly}
      disabled={disabled}
    >
      <SelectTrigger
        ref={triggerRef}
        size={size}
        variant={isField ? undefined : "plain"}
        // A mark's name holds its value, which after a reset only the Select knows. So it stands inside.
        {...(isField || props["aria-label"] !== undefined
          ? { "aria-label": setup.field }
          : { "aria-labelledby": nameId })}
        className={cn(
          !isField && [
            "relative h-auto w-fit shrink-0 cursor-(--glowyx-cursor-action,pointer) justify-center rounded-full p-0",
            "hover:[--field-bg:var(--muted)] data-popup-open:[--field-bg:var(--muted)]",
            "data-readonly:cursor-default data-readonly:[--field-bg:transparent] [&>[data-slot=select-icon]]:hidden",
            quietButton[size],
          ],
          className,
        )}
        {...props}
      >
        <SelectValue className={isField ? undefined : "flex"}>
          {(current: Value | null) => (
            <>
              {!isField && (
                <span id={nameId} data-slot="task-pick-name" className="sr-only">
                  {setup.mark(current === null ? "" : wordOf(current), taskKey)}
                </span>
              )}
              {current !== null && (
                <span
                  data-slot="task-pick-value"
                  aria-hidden={isField ? undefined : true}
                  className="flex min-w-0"
                >
                  {draw(current, isField ? "visible" : "hidden")}
                </span>
              )}
            </>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} className="min-w-44">
        {options.map((option) => (
          <SelectItem key={option} value={option} label={wordOf(option)}>
            {draw(option, "visible")}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Changes a task's state, from its mark in a row or from a field in a form. */
export const TaskStateSelect = forwardRef<HTMLButtonElement, TaskStateSelectProps>(
  function TaskStateSelect({ labels, ...props }, ref) {
    const words = { ...taskStateLabels, ...labels };
    return (
      <TaskPick
        {...props}
        triggerRef={ref}
        setup={{
          options: taskStates,
          words,
          field: labels?.field ?? "State",
          mark: labels?.mark ?? nameWith("State"),
          draw: (state, label) => <TaskStateMark state={state} label={label} labels={words} />,
        }}
      />
    );
  },
);

/** Changes a task's priority, from its mark in a row or from a field in a form. */
export const PrioritySelect = forwardRef<HTMLButtonElement, PrioritySelectProps>(
  function PrioritySelect({ labels, ...props }, ref) {
    const words = { ...taskPriorityLabels, ...labels };
    return (
      <TaskPick
        {...props}
        triggerRef={ref}
        setup={{
          options: taskPriorities,
          words,
          field: labels?.field ?? "Priority",
          mark: labels?.mark ?? nameWith("Priority"),
          draw: (priority, label) => (
            <PriorityMark priority={priority} label={label} labels={words} />
          ),
        }}
      />
    );
  },
);

/* ------------------------------------------------------------ assignees */

/** Whom a task can be given to. Somebody with a `leftOn` can be taken off a task and not put on one. */
export type Assignee = NonNullable<PersonLineProps["person"]> & { id: string };

export interface AssigneePickerLabels {
  /** The button's name. Default "Assigned to: Ada Berg, KIT-42". */
  trigger: (names: readonly string[], taskKey: string | undefined) => string;
  /** What a field shows for several people. Default "Ada Berg and 2 others". */
  several: (names: readonly string[]) => string;
  /** Default "Nobody". */
  nobody: string;
  /** Stands beside the reader's own name. Default "Me". */
  me: string;
  /** The name of the popup. Default "Assigned to". */
  popup: string;
  /** Default "Search people". */
  search: string;
  /** Default "Nobody has that name." */
  empty: string;
  /** Said of somebody who has left. Default "no longer here". */
  left: string;
  /** The name of somebody whose account is gone. Default "Somebody who left". */
  missing: string;
}

const assigneeLabels: AssigneePickerLabels = {
  trigger: (names, taskKey) =>
    `Assigned to: ${names.join(", ") || "nobody"}${taskKey ? `, ${taskKey}` : ""}`,
  several: ([first, ...others]) =>
    others.length === 1 ? `${first} and 1 other` : `${first} and ${others.length} others`,
  nobody: "Nobody",
  me: "Me",
  popup: "Assigned to",
  search: "Search people",
  empty: "Nobody has that name.",
  left: "no longer here",
  missing: "Somebody who left",
};

export interface AssigneePickerOwnProps {
  /** The people to choose from, in the order in which they are listed. */
  people: readonly Assignee[];
  /** The ids of those who have the task. None is an empty list. */
  value?: readonly string[] | undefined;
  /** The ids at the start. */
  defaultValue?: readonly string[] | undefined;
  onValueChange?:
    | ((value: string[], details: BaseCombobox.Root.ChangeEventDetails) => void)
    | undefined;
  /** Whether several can have the task. Without it a choice takes the other's place and closes the list. Default `true`. */
  multiple?: boolean | undefined;
  /** The reader's own id, who stands first in the list. */
  meId?: string | undefined;
  /** `mark` is a small button with the avatars for a row, `field` a field for a form. Default `"mark"`. */
  variant?: "mark" | "field" | undefined;
  /** The height: 24, 28 or 32px for a mark, 32, 40 or 44px for a field. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The task's key, such as "KIT-42", for the button's name: a list has many of them. */
  taskKey?: string | undefined;
  readOnly?: boolean | undefined;
  disabled?: boolean | undefined;
  /** Your own words. Those left out stay English. */
  labels?: Partial<AssigneePickerLabels> | undefined;
}

export type AssigneePickerProps = AssigneePickerOwnProps &
  Omit<ComponentPropsWithoutRef<"button">, keyof AssigneePickerOwnProps | "children" | "type">;

/** The row that takes everybody off. Not an id that somebody could have. */
const NOBODY = "\0nobody";
const none: readonly string[] = [];
/** More avatars than this are a number. */
const SHOWN = 3;

/** Gives a task to people: a button with their avatars, and a list one can search. */
export const AssigneePicker = forwardRef<HTMLButtonElement, AssigneePickerProps>(
  function AssigneePicker(
    {
      people,
      value,
      defaultValue = none,
      onValueChange,
      multiple = true,
      meId,
      variant = "mark",
      size = "md",
      taskKey,
      readOnly,
      disabled,
      labels,
      className,
      ...props
    },
    ref,
  ) {
    const words = { ...assigneeLabels, ...labels };
    const [chosen, setChosen] = useControllableState<
      readonly string[],
      [BaseCombobox.Root.ChangeEventDetails]
    >({
      value,
      defaultValue,
      onValueChange: (next, details) => onValueChange?.([...next], details),
    });
    const isField = variant === "field";
    const byId = new Map(people.map((person) => [person.id, person]));
    const isHere = (id: string) => byId.has(id) && !byId.get(id)?.leftOn;
    const nameOf = (id: string) => byId.get(id)?.name ?? words.missing;

    // Whoever has left is listed only while they have the task: they can be taken off, and are gone.
    const items = [
      NOBODY,
      ...chosen.filter((id) => !isHere(id)),
      ...(meId !== undefined && isHere(meId) ? [meId] : []),
      ...people.map(({ id }) => id).filter((id) => id !== meId && isHere(id)),
    ];

    const change = (
      next: string | null | readonly string[],
      details: BaseCombobox.Root.ChangeEventDetails,
    ) => {
      const ids = next === null ? [] : typeof next === "string" ? [next] : next;
      // "Nobody" is marked while nobody has the task, so it counts only when it has just been chosen.
      const cleared = ids.includes(NOBODY) && chosen.length > 0;
      const wanted = cleared ? [] : ids.filter((id) => id !== NOBODY);
      if (wanted.length === 0 && chosen.length === 0) return;
      setChosen(wanted, details);
    };

    const names = chosen.map(nameOf);
    const root = {
      items,
      itemToStringLabel: (id: string) => {
        if (id === NOBODY) return words.nobody;
        const native = byId.get(id)?.nativeName;
        return [nameOf(id), native, id === meId && words.me].filter(Boolean).join(" ");
      },
      onValueChange: change,
      readOnly,
      disabled,
    };
    const avatars = (
      <AvatarGroup aria-hidden="true">
        {chosen.slice(0, chosen.length > SHOWN ? SHOWN - 1 : SHOWN).map((id) => (
          <PersonLine
            key={id}
            size="sm"
            person={byId.get(id)}
            showName={false}
            className={cn("shrink-0", !isHere(id) && "[&>[data-slot=avatar]]:grayscale")}
          />
        ))}
        {chosen.length > SHOWN && (
          <span
            data-slot="assignee-picker-rest"
            dir="ltr"
            className="flex size-6 shrink-0 items-center justify-center bg-muted font-medium text-[0.625rem] text-foreground tabular-nums forced-colors:border"
          >
            {`+${chosen.length - SHOWN + 1}`}
          </span>
        )}
      </AvatarGroup>
    );
    const empty = (
      <span
        data-slot="assignee-picker-nobody"
        className="flex size-6 shrink-0 items-center justify-center rounded-full border border-input border-dashed text-muted-foreground"
      >
        <UserRoundPlusIcon data-slot="assignee-picker-icon" aria-hidden="true" className="size-3" />
      </span>
    );

    const inside = (
      <>
        <ComboboxParts.Trigger
          ref={ref}
          data-slot="assignee-picker"
          aria-label={words.trigger(names, taskKey)}
          className={cn(
            "inline-flex shrink-0 cursor-(--glowyx-cursor-action,pointer) items-center text-start",
            isField
              ? [
                  "gap-2 py-1",
                  fieldClasses.box,
                  fieldClasses.states,
                  fieldClasses.height[size],
                  fieldClasses.padding[size],
                  fieldClasses.text[size],
                ]
              : [
                  "justify-center rounded-full bg-transparent transition-shadow duration-150 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring motion-reduce:transition-none",
                  "hover:ring-2 hover:ring-input data-popup-open:ring-2 data-popup-open:ring-input",
                  "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) disabled:opacity-50 data-readonly:cursor-default data-readonly:hover:ring-0",
                  quietButton[size],
                ],
            className,
          )}
          {...props}
        >
          {chosen.length > 0 ? avatars : empty}
          {isField && (
            <span
              data-slot="assignee-picker-names"
              className={cn("min-w-0 truncate", chosen.length === 0 && "text-muted-foreground")}
            >
              {names.length > 1 ? words.several(names) : (names[0] ?? words.nobody)}
            </span>
          )}
          {isField && (
            <ChevronDownIcon
              data-slot="assignee-picker-arrow"
              aria-hidden="true"
              className="ms-auto size-4 shrink-0 text-muted-foreground"
            />
          )}
        </ComboboxParts.Trigger>
        <ComboboxContent
          aria-label={words.popup}
          align="start"
          sideOffset={4}
          className="w-72 min-w-(--anchor-width)"
        >
          <div data-slot="assignee-picker-head" className="p-1">
            <ComboboxParts.Input
              data-slot="assignee-picker-search"
              aria-label={words.search}
              placeholder={words.search}
              className={cn(
                fieldClasses.box,
                fieldClasses.height.sm,
                fieldClasses.padding.sm,
                fieldClasses.text.sm,
                fieldClasses.states,
                fieldClasses.typing,
              )}
            />
          </div>
          <ComboboxEmpty>{words.empty}</ComboboxEmpty>
          <ComboboxList>
            {(id: string) => (
              <ComboboxItem key={id} value={id}>
                {id === NOBODY ? (
                  <span data-slot="assignee-picker-row" className="flex min-w-0 items-center gap-2">
                    {empty}
                    {words.nobody}
                  </span>
                ) : (
                  <>
                    <PersonLine
                      size="sm"
                      person={byId.get(id)}
                      missingLabel={words.missing}
                      className={cn(
                        !isHere(id) && "text-muted-foreground [&>[data-slot=avatar]]:grayscale",
                      )}
                    />
                    {(id === meId || !isHere(id)) && (
                      <span
                        data-slot="assignee-picker-note"
                        className="ms-auto shrink-0 text-muted-foreground text-xs"
                      >
                        {isHere(id) ? words.me : words.left}
                      </span>
                    )}
                  </>
                )}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </>
    );
    return multiple ? (
      <Combobox<string, true> multiple value={chosen.length ? [...chosen] : [NOBODY]} {...root}>
        {inside}
      </Combobox>
    ) : (
      <Combobox<string> value={chosen[0] ?? NOBODY} {...root}>
        {inside}
      </Combobox>
    );
  },
);

/* ------------------------------------------------------------------ due */

export interface DueLabelLabels {
  /** Default "Today". */
  today: string;
  /** Default "Tomorrow". */
  tomorrow: string;
  /** Default "1 day late", "3 days late". */
  late: (days: number) => string;
}

const dueLabels: DueLabelLabels = {
  today: "Today",
  tomorrow: "Tomorrow",
  late: (days) => (days === 1 ? "1 day late" : `${days} days late`),
};

export interface DueLabelOwnProps {
  /** The last day on which it is in time. Without one nothing is drawn. */
  due: PlainDate | null | undefined;
  /** The task's state: a done or a dropped one is never late. */
  state?: TaskState | undefined;
  /**
   * What time it is: a moment with its zone, milliseconds or a Date. It stands still. Default: the
   * reader's clock, and the day changes at midnight by itself.
   */
  now?: InstantLike | undefined;
  /** Where the day ends. Default: where the reader is, or what a DateSettingsProvider says. */
  timeZone?: TimeZoneId | undefined;
  /** The language of the date. Default: the reader's own, or what a DateSettingsProvider says. */
  locale?: Intl.LocalesArgument | undefined;
  /** Your own words. Those left out stay English. */
  labels?: Partial<DueLabelLabels> | undefined;
}

export type DueLabelProps = DueLabelOwnProps & Omit<ComponentPropsWithoutRef<"time">, "children">;

/** When a task is due, in days and not in hours: what is due today isn't late at nine in the evening. */
export const DueLabel = forwardRef<HTMLTimeElement, DueLabelProps>(function DueLabel(
  { due, state, now, timeZone, locale: ownLocale, labels, className, ...props },
  ref,
) {
  const settings = useDateSettings({ locale: ownLocale, timeZone });
  const { locale } = settings;
  const clock = useToday({ timeZone: settings.timeZone, now: settings.now });
  if (!due) return null;

  const today = now == null ? clock : toWallTime(epochOf(now), settings.timeZone).slice(0, 10);
  const real = isPlainDate(due);
  const ended = state === "done" || state === "dropped";
  const words = { ...dueLabels, ...labels };
  const away = real && today !== null ? daysBetween(today, due) : null;
  const late = away !== null && away < 0 && !ended;

  let text: string = due;
  if (late) text = words.late(-away);
  else if (away === 0) text = words.today;
  else if (away === 1) text = words.tomorrow;
  else if (real) {
    const sameYear = today === null || today.slice(0, 4) === due.slice(0, 4);
    const parts = { weekday: "short", day: "numeric", month: "short" } as const;
    text = formatDate(due, { locale, parts: sameYear ? parts : { ...parts, year: "numeric" } });
  }
  return (
    <time
      ref={ref}
      data-slot="due-label"
      data-late={late ? "" : undefined}
      dateTime={due}
      // "3 days late" isn't turned round in a page that reads from right to left.
      dir="auto"
      className={cn(
        "whitespace-nowrap tabular-nums",
        late
          ? "font-medium text-destructive"
          : away === 0 && !ended
            ? "font-medium text-foreground"
            : "text-muted-foreground",
        className,
      )}
      {...props}
    >
      {text}
    </time>
  );
});

/* ------------------------------------------------------------ quick add */

export interface TaskQuickAddLabels {
  /** The field's name and placeholder. Default "Add a task". */
  field: string;
  /** Default "Add". */
  add: string;
  /** Asked after several lines were pasted. Default "Add 3 tasks, one for each line?" */
  question: (count: number) => string;
  /** Below the first lines. Default "and 4 more". */
  more: (count: number) => string;
  /** Default "Add 3 tasks". */
  addAll: (count: number) => string;
  /** Default "Add as one". */
  addAsOne: string;
  /** Default "Cancel". */
  cancel: string;
  /** Said to screen readers. Default "Added: Buy the paint", "3 tasks added". */
  added: (titles: readonly string[]) => string;
  /** Shown when `onAdd` was refused. Default "That couldn't be added. Your text is still here." */
  failed: string;
}

const quickAddLabels: TaskQuickAddLabels = {
  field: "Add a task",
  add: "Add",
  question: (count) => `Add ${count} tasks, one for each line?`,
  more: (count) => `and ${count} more`,
  addAll: (count) => `Add ${count} tasks`,
  addAsOne: "Add as one",
  cancel: "Cancel",
  added: (titles) => (titles.length === 1 ? `Added: ${titles[0]}` : `${titles.length} tasks added`),
  failed: "That couldn't be added. Your text is still here.",
};

export interface TaskQuickAddOwnProps {
  /**
   * Gets the titles, one or several. With a promise the text stays in the field until it is kept, and
   * after a refusal too.
   */
  onAdd: (titles: string[]) => unknown;
  /** The field's height: 32, 40 or 44px. Default `"md"`. */
  size?: FieldSize | undefined;
  disabled?: boolean | undefined;
  /** Your own words. Those left out stay English. */
  labels?: Partial<TaskQuickAddLabels> | undefined;
}

export type TaskQuickAddProps = TaskQuickAddOwnProps &
  Omit<
    ComponentPropsWithoutRef<"input">,
    keyof TaskQuickAddOwnProps | "value" | "defaultValue" | "type" | "readOnly"
  >;

/** What a list copied from a note or a mail has before its words: "- ", "2. ", "[ ] ". */
const bullet = /^\s*(?:[-*•–]\s+|\d{1,3}[.)]\s+)?(?:\[[ xX]?\]\s+)?/;
const linesOf = (text: string) =>
  text
    .split(/[\r\n\u2028\u2029]+/)
    .map((line) => line.replace(bullet, "").trim())
    .filter(Boolean);
/** So many lines of a pasted text are shown before the question is answered. */
const PREVIEW = 4;

/**
 * One field that adds tasks: Enter adds what stands in it, and several pasted lines become several
 * tasks once that is confirmed. `className` goes to the root, every other prop to the input.
 */
export const TaskQuickAdd = forwardRef<HTMLInputElement, TaskQuickAddProps>(function TaskQuickAdd(
  { onAdd, size = "md", disabled, labels, className, onChange, onKeyDown, onPaste, ...props },
  ref,
) {
  const words = { ...quickAddLabels, ...labels };
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const setInput = useMergedRefs(input, ref);
  const [text, setText] = useState("");
  const [lines, setLines] = useState<string[] | null>(null);
  const { announce, region } = useAnnounce({ delay: 100 });
  const { run, pending, error, reset } = useAsyncAction(async (_, titles: string[]) => {
    await onAdd(titles);
  });

  const add = async (titles: string[]) => {
    const { ok } = await run(titles);
    if (!ok) return;
    setText("");
    setLines(null);
    // The button that was pressed goes with the question, and the next task is typed here. Whoever has
    // gone elsewhere meanwhile stays there. Safari gives a pressed button no focus: then nothing has it.
    const { activeElement } = document;
    if (!activeElement || activeElement === document.body || root.current?.contains(activeElement))
      input.current?.focus();
    announce(words.added(titles));
  };
  const addText = () => {
    const title = text.trim();
    if (title && !pending) void add([title]);
  };
  const cancel = () => {
    setLines(null);
    reset();
    input.current?.focus();
  };

  const paste = (event: ClipboardEvent<HTMLInputElement>) => {
    onPaste?.(event);
    if (event.defaultPrevented || pending) return;
    const pasted = event.clipboardData.getData("text");
    if (linesOf(pasted).length < 2) return;
    // An input would run the lines together. They join what stands there already where they are pasted.
    event.preventDefault();
    const { selectionStart, selectionEnd } = event.currentTarget;
    const [from, to] = [selectionStart ?? text.length, selectionEnd ?? text.length];
    reset();
    setLines(linesOf(text.slice(0, from) + pasted + text.slice(to)));
  };
  const keyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    // The Enter that ends a Japanese or Chinese word adds nothing. Safari tells only by 229.
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.defaultPrevented || event.key !== "Enter") return;
    // A form around it isn't what Enter sends here.
    event.preventDefault();
    addText();
  };

  const failed = error !== null && !pending;
  return (
    <div
      ref={root}
      data-slot="task-quick-add"
      className={cn("relative flex w-full min-w-0 flex-col gap-2", className)}
    >
      <div
        data-slot="task-quick-add-frame"
        className={cn(
          "flex items-center gap-2 ps-3 pe-1",
          fieldClasses.box,
          fieldClasses.frameStates,
          fieldClasses.height[size],
        )}
      >
        <PlusIcon
          data-slot="task-quick-add-icon"
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground"
        />
        <input
          ref={setInput}
          data-slot="task-quick-add-input"
          type="text"
          enterKeyHint="done"
          autoComplete="off"
          aria-label={words.field}
          placeholder={words.field}
          {...props}
          aria-describedby={cn(props["aria-describedby"], failed && `${id}-failed`) || undefined}
          value={text}
          disabled={disabled}
          // It keeps the focus while the task is on its way, and what is typed then isn't lost.
          readOnly={pending || lines !== null}
          aria-busy={pending || undefined}
          onChange={(event) => {
            onChange?.(event);
            setText(event.currentTarget.value);
            if (failed) reset();
          }}
          onKeyDown={keyDown}
          onPaste={paste}
          className={cn(
            "h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-ellipsis text-foreground outline-none disabled:cursor-(--glowyx-cursor-disabled,not-allowed) forced-colors:disabled:text-[GrayText]",
            fieldClasses.text[size],
            fieldClasses.typing,
          )}
        />
        {text.trim() !== "" && lines === null && (
          <Button
            size="sm"
            variant="ghost"
            className="h-[calc(100%-0.25rem)] min-h-6"
            loading={pending}
            disabled={disabled}
            onClick={addText}
          >
            {words.add}
          </Button>
        )}
      </div>
      {lines && (
        // biome-ignore lint/a11y/useSemanticElements: a fieldset has a border and a legend of its own, and holds fields
        <div
          role="group"
          aria-labelledby={`${id}-question`}
          data-slot="task-quick-add-question"
          className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 text-card-foreground text-sm"
          onKeyDown={(event) => {
            if (event.key !== "Escape" || pending) return;
            // A dialog around it stays open.
            event.stopPropagation();
            cancel();
          }}
        >
          <p data-slot="task-quick-add-title" id={`${id}-question`} className="m-0 font-medium">
            {words.question(lines.length)}
          </p>
          <ul
            data-slot="task-quick-add-lines"
            className="m-0 flex list-none flex-col gap-1 p-0 text-muted-foreground"
          >
            {lines.slice(0, PREVIEW).map((line, at) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: two lines can say the same, and none moves.
              <li key={at} data-slot="task-quick-add-line" className="truncate">
                {line}
              </li>
            ))}
            {lines.length > PREVIEW && <li>{words.more(lines.length - PREVIEW)}</li>}
          </ul>
          <div data-slot="task-quick-add-actions" className="flex flex-wrap gap-2">
            <Button
              size="sm"
              autoFocus
              loading={pending}
              disabled={disabled}
              onClick={() => void add(lines)}
            >
              {words.addAll(lines.length)}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={disabled || pending}
              onClick={() => void add([lines.join(" ")])}
            >
              {words.addAsOne}
            </Button>
            <Button size="sm" variant="ghost" disabled={pending} onClick={cancel}>
              {words.cancel}
            </Button>
          </div>
        </div>
      )}
      <div data-slot="task-quick-add-alert" role="alert" className="contents">
        {failed && (
          <p
            data-slot="task-quick-add-failed"
            id={`${id}-failed`}
            className="m-0 text-destructive text-sm"
          >
            {words.failed}
          </p>
        )}
      </div>
      {region}
    </div>
  );
});
