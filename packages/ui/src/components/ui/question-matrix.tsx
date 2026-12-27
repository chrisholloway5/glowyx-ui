"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type Dispatch,
  Fragment,
  forwardRef,
  type ReactNode,
  type SetStateAction,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import { seedOf } from "../../lib/seeded-random.js";
import { Checkbox } from "./checkbox.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { FormValue } from "./form-value.js";
import { Input } from "./input.js";
import { NativeSelect, NativeSelectOption } from "./native-select.js";
import { NumberField } from "./number-field.js";
import { RadioGroup, RadioGroupItem } from "./radio-group.js";

/** One statement. */
export interface QuestionMatrixRow {
  /** What the value holds its answer under, and its name in the form. */
  value: string;
  /** The statement. */
  label: string;
  /** A line below it. */
  description?: ReactNode | undefined;
}

/** One answer of the scale, or one field of each row. */
export interface QuestionMatrixColumn {
  value: string;
  label: string;
  /** The least a number may be. Only with `type="number"`. */
  min?: number | undefined;
  /** The most a number may be. Only with `type="number"`. */
  max?: number | undefined;
  /** What the arrow keys add to a number. Only with `type="number"`. Default `1`. */
  step?: number | undefined;
}

/** What a change comes with. */
export interface QuestionMatrixChangeDetails {
  /** The row that was answered. */
  row: string;
  /** The column that was pressed or typed in. */
  column: string;
  event: Event;
  /** Leaves everything as it was. */
  cancel: () => void;
  readonly isCanceled: boolean;
}

/** The words that the matrix writes itself. */
export interface QuestionMatrixLabels {
  /** Below a row that isn't answered, once the form was sent. Default "This needs an answer". */
  missing: string;
  /** Below all rows, and said aloud. Default "3 of 8 still need an answer". */
  summary: (missing: number, rows: number) => string;
  /** In a select before anything is chosen. Default "Choose". */
  choose: string;
  /** The name of a field with `"text"` and `"number"`. Default "Hours, Monday". */
  field: (column: string, row: string) => string;
  /** Said when `uniqueColumns` took an answer from another row. Default "First was taken from Price". */
  moved: (column: string, row: string) => string;
}

export interface QuestionMatrixCommonProps {
  /** The statements. No two have the same value. */
  rows: readonly QuestionMatrixRow[];
  /** The scale, or with `"text"` and `"number"` the fields of each row. */
  columns: readonly QuestionMatrixColumn[];
  /** Holds the form back until all rows are answered, or those with these values. Default `false`. */
  required?: boolean | readonly string[] | undefined;
  /** Keeps the head in view as the page scrolls, below what sets `--glowyx-inset-top`. Default `false`. */
  stickyHeader?: boolean | undefined;
  /** Shows the head again after this many rows. `0` never does, and neither does `stickyHeader`. Default `8`. */
  repeatHeader?: number | undefined;
  /**
   * Mixes the rows, for a survey where the first ones would get more thought. Pass what stays the same
   * for one person, such as the id of the response: each gets an order that server and browser agree on.
   */
  shuffle?: string | number | undefined;
  /** What the names in the form start with, as `name.row`, or a function. Default the row's value alone. */
  name?: string | ((row: string) => string) | undefined;
  /** What is wrong with a row, by its value. It is shown as long as it is here. */
  errors?: Readonly<Record<string, ReactNode>> | undefined;
  /** Takes all of it out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** Shows the answers with full contrast. They are submitted, but can't be changed. Default `false`. */
  readOnly?: boolean | undefined;
  /** Rows of 40 or 48px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** Tints every other row of the table. Default `false`. */
  stripes?: boolean | undefined;
  /**
   * `"auto"` draws a table where there is room for one, and a card for each row where there isn't:
   * from 576px on, or from 768px with more than five columns. Default `"auto"`.
   */
  layout?: "auto" | "table" | "cards" | undefined;
  /** The words, for another language. */
  labels?: Partial<QuestionMatrixLabels> | undefined;
}

interface Answers<Value, Given = Value> {
  /** The answers by row, when you control them. A row that isn't in it has no answer. */
  value?: Readonly<Record<string, Given>> | undefined;
  /** The answers at the start, and after a form's reset. Default none. */
  defaultValue?: Readonly<Record<string, Given>> | undefined;
  /** Runs with all answers. */
  onValueChange?:
    | ((value: Record<string, Value>, details: QuestionMatrixChangeDetails) => void)
    | undefined;
}

interface Away {
  /** Adds an answer for whom a row doesn't concern. It is `"not-applicable"`, unless it has a value. */
  notApplicable?: { label: string; value?: string | undefined } | undefined;
}

export interface QuestionMatrixOneProps extends Answers<string>, Away {
  /**
   * How a row is answered: with one column (`"radio"`), several (`"checkbox"`), one from a list
   * (`"select"`), or a field in each column (`"text"`, `"number"`). Default `"radio"`.
   */
  type?: "radio" | "select" | undefined;
  /** Lets each answer be given once, for a ranking: another row that has it loses it. Default `false`. */
  uniqueColumns?: boolean | undefined;
}

export interface QuestionMatrixSeveralProps extends Answers<string[], readonly string[]>, Away {
  type: "checkbox";
  uniqueColumns?: undefined | undefined;
}

export interface QuestionMatrixTextProps
  extends Answers<Record<string, string>, Readonly<Record<string, string>>> {
  type: "text";
  notApplicable?: undefined | undefined;
  uniqueColumns?: undefined | undefined;
}

export interface QuestionMatrixNumberProps
  extends Answers<Record<string, number>, Readonly<Record<string, number>>> {
  type: "number";
  notApplicable?: undefined | undefined;
  uniqueColumns?: undefined | undefined;
}

type OwnProps = QuestionMatrixCommonProps &
  (
    | QuestionMatrixOneProps
    | QuestionMatrixSeveralProps
    | QuestionMatrixTextProps
    | QuestionMatrixNumberProps
  );

export type QuestionMatrixProps = OwnProps &
  Omit<
    ComponentPropsWithoutRef<"div">,
    | keyof QuestionMatrixCommonProps
    | keyof QuestionMatrixOneProps
    | "children"
    | "onChange"
    | "aria-invalid"
  >;

type Fields = Readonly<Record<string, string | number>>;
type Answer = string | readonly string[] | Fields;
type BaseDetails = Omit<QuestionMatrixChangeDetails, "row" | "column">;

const defaultLabels: QuestionMatrixLabels = {
  missing: "This needs an answer",
  summary: (missing, rows) =>
    `${missing} of ${rows} still ${missing === 1 ? "needs" : "need"} an answer`,
  choose: "Choose",
  field: (column, row) => `${column}, ${row}`,
  moved: (column, row) => `${column} was taken from ${row}`,
};

const nothing = {};
const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

/** Counts a row as missing for as long as it is on the page. */
function Missing({ count }: { count: Dispatch<SetStateAction<number>> }) {
  useEffect(() => {
    count((all) => all + 1);
    return () => count((all) => all - 1);
  }, [count]);
  return null;
}

/**
 * What turns the cards into a table: always, from 576px or from 768px on. Both are the same elements,
 * so turning a phone keeps the focus. Written out, because Tailwind has to find every class.
 */
const tables = {
  table: {
    head: "grid",
    rows: "gap-0 border-b",
    row: "grid min-h-(--glowyx-question-matrix-row) rounded-none border-x-0 border-b-0 bg-transparent shadow-none has-data-invalid:before:inset-y-0",
    hover: "hover:bg-muted/50",
    stripe: "bg-muted/40 hover:bg-muted/70",
    statement: "justify-center py-2 ps-3 pe-4",
    text: "font-normal",
    choices:
      "grid grid-cols-[repeat(var(--glowyx-question-matrix-columns),minmax(0,1fr))] items-stretch",
    choice: "min-h-0 justify-center border-t-0 px-1 py-0",
    away: "border-s",
    word: "sr-only",
    fields:
      "grid grid-cols-[repeat(var(--glowyx-question-matrix-columns),minmax(0,1fr))] items-center gap-0 p-0",
    field: "flex px-1.5 py-[3px]",
    number: "[&_[data-slot$=crement]]:hidden",
    select: "flex items-center px-1.5 py-[3px]",
  },
  few: {
    head: "@xl/question-matrix:grid",
    rows: "@xl/question-matrix:gap-0 @xl/question-matrix:border-b",
    row: "@xl/question-matrix:grid @xl/question-matrix:min-h-(--glowyx-question-matrix-row) @xl/question-matrix:rounded-none @xl/question-matrix:border-x-0 @xl/question-matrix:border-b-0 @xl/question-matrix:bg-transparent @xl/question-matrix:shadow-none @xl/question-matrix:has-data-invalid:before:inset-y-0",
    hover: "@xl/question-matrix:hover:bg-muted/50",
    stripe: "@xl/question-matrix:bg-muted/40 @xl/question-matrix:hover:bg-muted/70",
    statement:
      "@xl/question-matrix:justify-center @xl/question-matrix:py-2 @xl/question-matrix:ps-3 @xl/question-matrix:pe-4",
    text: "@xl/question-matrix:font-normal",
    choices:
      "@xl/question-matrix:grid @xl/question-matrix:grid-cols-[repeat(var(--glowyx-question-matrix-columns),minmax(0,1fr))] @xl/question-matrix:items-stretch",
    choice:
      "@xl/question-matrix:min-h-0 @xl/question-matrix:justify-center @xl/question-matrix:border-t-0 @xl/question-matrix:px-1 @xl/question-matrix:py-0",
    away: "@xl/question-matrix:border-s",
    word: "@xl/question-matrix:sr-only",
    fields:
      "@xl/question-matrix:grid @xl/question-matrix:grid-cols-[repeat(var(--glowyx-question-matrix-columns),minmax(0,1fr))] @xl/question-matrix:items-center @xl/question-matrix:gap-0 @xl/question-matrix:p-0",
    field: "@xl/question-matrix:flex @xl/question-matrix:px-1.5 @xl/question-matrix:py-[3px]",
    number: "@xl/question-matrix:[&_[data-slot$=crement]]:hidden",
    select:
      "@xl/question-matrix:flex @xl/question-matrix:items-center @xl/question-matrix:px-1.5 @xl/question-matrix:py-[3px]",
  },
  many: {
    head: "@3xl/question-matrix:grid",
    rows: "@3xl/question-matrix:gap-0 @3xl/question-matrix:border-b",
    row: "@3xl/question-matrix:grid @3xl/question-matrix:min-h-(--glowyx-question-matrix-row) @3xl/question-matrix:rounded-none @3xl/question-matrix:border-x-0 @3xl/question-matrix:border-b-0 @3xl/question-matrix:bg-transparent @3xl/question-matrix:shadow-none @3xl/question-matrix:has-data-invalid:before:inset-y-0",
    hover: "@3xl/question-matrix:hover:bg-muted/50",
    stripe: "@3xl/question-matrix:bg-muted/40 @3xl/question-matrix:hover:bg-muted/70",
    statement:
      "@3xl/question-matrix:justify-center @3xl/question-matrix:py-2 @3xl/question-matrix:ps-3 @3xl/question-matrix:pe-4",
    text: "@3xl/question-matrix:font-normal",
    choices:
      "@3xl/question-matrix:grid @3xl/question-matrix:grid-cols-[repeat(var(--glowyx-question-matrix-columns),minmax(0,1fr))] @3xl/question-matrix:items-stretch",
    choice:
      "@3xl/question-matrix:min-h-0 @3xl/question-matrix:justify-center @3xl/question-matrix:border-t-0 @3xl/question-matrix:px-1 @3xl/question-matrix:py-0",
    away: "@3xl/question-matrix:border-s",
    word: "@3xl/question-matrix:sr-only",
    fields:
      "@3xl/question-matrix:grid @3xl/question-matrix:grid-cols-[repeat(var(--glowyx-question-matrix-columns),minmax(0,1fr))] @3xl/question-matrix:items-center @3xl/question-matrix:gap-0 @3xl/question-matrix:p-0",
    field: "@3xl/question-matrix:flex @3xl/question-matrix:px-1.5 @3xl/question-matrix:py-[3px]",
    number: "@3xl/question-matrix:[&_[data-slot$=crement]]:hidden",
    select:
      "@3xl/question-matrix:flex @3xl/question-matrix:items-center @3xl/question-matrix:px-1.5 @3xl/question-matrix:py-[3px]",
  },
};
const cards: Partial<(typeof tables)["table"]> = {};

/** The line and the words say that a row is wrong. A glow around each of its marks would shout. */
const markClasses = "not-focus-visible:aria-invalid:ring-0 not-focus-visible:data-invalid:ring-0";

/** The statement and its answers side by side, once the row is a grid. */
const tracks = "grid-cols-[minmax(0,2fr)_minmax(0,3fr)]";

const sizes = {
  sm: "text-[0.8125rem]/5 [--glowyx-question-matrix-row:var(--glowyx-question-matrix-height,--spacing(10))]",
  md: "text-sm/5 [--glowyx-question-matrix-row:var(--glowyx-question-matrix-height,--spacing(12))]",
};

/**
 * Several statements that are answered on one scale. It is a table where there is room, and a card
 * for each statement on a phone. Name it with a `FieldsetLegend` around it, or an `aria-label`.
 */
export const QuestionMatrix = forwardRef<HTMLDivElement, QuestionMatrixProps>(
  function QuestionMatrix(
    {
      rows,
      columns,
      type = "radio",
      value,
      defaultValue = nothing,
      onValueChange,
      required = false,
      notApplicable,
      uniqueColumns = false,
      stickyHeader = false,
      repeatHeader = 8,
      shuffle,
      name = "",
      errors,
      disabled = false,
      readOnly = false,
      size = "md",
      stripes = false,
      layout = "auto",
      labels,
      className,
      style,
      ...props
    },
    forwardedRef,
  ) {
    const id = useId();
    const words = { ...defaultLabels, ...labels };
    const { key: resets, ref } = useFormReset(forwardedRef);
    const [current, setCurrent] = useResetValue<Readonly<Record<string, Answer | undefined>>>(
      resets,
      value,
      defaultValue,
    );
    const { announce, region } = useAnnounce();

    const away = notApplicable && {
      label: notApplicable.label,
      value: notApplicable.value ?? "not-applicable",
    };
    const scale = away ? [...columns, away] : columns;
    const at =
      layout === "cards"
        ? cards
        : tables[layout === "table" ? layout : scale.length > 5 ? "many" : "few"];
    const isStill = disabled || readOnly;
    const hasFields = type === "text" || type === "number";

    // By a number of its own, so that a row that comes later doesn't move the others.
    const order =
      shuffle === undefined
        ? rows
        : rows
            .map((row) => ({ row, at: seedOf(`${shuffle} ${row.value}`) }))
            .sort((a, b) => a.at - b.at)
            .map(({ row }) => row);

    // ---- What isn't answered.

    const [missing, setMissing] = useState(0);
    const summary = missing > 0 ? words.summary(missing, rows.length) : "";
    const said = useRef("");
    useEffect(() => {
      // Once for each submit. After that, everybody sees it count down.
      if (summary && !said.current) announce(summary);
      said.current = summary;
    }, [summary, announce]);

    // ---- The answers.

    const answer = (
      { value: row }: QuestionMatrixRow,
      column: string,
      next: Answer | undefined,
      base: BaseDetails,
    ) => {
      const all = { ...current, [row]: next };
      if (next === undefined) delete all[row];
      const from =
        uniqueColumns && column !== away?.value
          ? rows.find((other) => other.value !== row && all[other.value] === next)
          : undefined;
      if (from) delete all[from.value];
      const details = Object.assign(base, { row, column });
      (
        onValueChange as ((all: object, details: QuestionMatrixChangeDetails) => void) | undefined
      )?.(all, details);
      if (details.isCanceled) return;
      setCurrent(all);
      if (from) {
        const label = columns.find((each) => each.value === column)?.label ?? column;
        announce(words.moved(label, from.label));
      }
    };

    const drawChoice = (wordId: string, column: QuestionMatrixColumn, control: ReactNode) => (
      // The whole cell is the target.
      // biome-ignore lint/a11y/noLabelWithoutControl: the control inside is named by the word beside it
      <label
        key={column.value}
        data-slot="question-matrix-cell"
        className={cn(
          "relative flex min-h-11 cursor-(--glowyx-cursor-action,pointer) items-center gap-3 border-border border-t px-4 py-2 has-data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) has-data-readonly:cursor-default",
          !isStill && "hover:bg-muted",
          column === away && "text-muted-foreground",
          at.choice,
          column === away && at.away,
        )}
      >
        {/* In a Field, Base UI gives every control the Field's own label and id. This keeps them to the group. */}
        <BaseField.Root render={contentsOnly}>{control}</BaseField.Root>
        <span
          id={wordId}
          data-slot="question-matrix-word"
          className={cn(
            "min-w-0 wrap-break-word peer-data-disabled:opacity-50 forced-colors:peer-data-disabled:text-[GrayText] forced-colors:peer-data-disabled:opacity-100",
            at.word,
          )}
        >
          {column.label}
        </span>
      </label>
    );

    /** The controls of a row that is one Field. */
    const drawControl = (row: QuestionMatrixRow, rowId: string, isRequired: boolean) => {
      const given = current[row.value];
      const boxClasses = cn("block gap-0", at.choices);
      if (type === "select") {
        return (
          <div data-slot="question-matrix-answers" className={cn("px-4 pb-4", at.select)}>
            <NativeSelect
              size={size}
              placeholder={words.choose}
              value={(given as string | undefined) ?? null}
              required={isRequired}
              onValueChange={(next, details) => answer(row, next, next, details)}
              className="max-w-sm"
            >
              {scale.map((column) => (
                <NativeSelectOption
                  key={column.value}
                  value={column.value}
                  // A select has no read-only of its own.
                  disabled={readOnly && column.value !== given}
                >
                  {column.label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
        );
      }
      if (type === "radio") {
        return (
          <RadioGroup<string | null>
            data-slot="question-matrix-answers"
            value={(given as string | undefined) ?? null}
            onValueChange={(next, details) => {
              if (next !== null) answer(row, next, next, details);
            }}
            required={isRequired}
            readOnly={readOnly}
            className={boxClasses}
          >
            {scale.map((column, place) =>
              drawChoice(
                `${rowId}-${place}`,
                column,
                <RadioGroupItem
                  value={column.value}
                  aria-labelledby={`${rowId}-${place}`}
                  className={markClasses}
                />,
              ),
            )}
          </RadioGroup>
        );
      }
      const ticked = (given ?? []) as readonly string[];
      const root = { current: null as HTMLDivElement | null };
      return (
        <FormValue
          value={ticked}
          required={isRequired}
          readOnly={readOnly}
          focusRef={{
            get current() {
              return root.current?.querySelector<HTMLElement>("[role=checkbox]") ?? null;
            },
          }}
        >
          {(field) => (
            // biome-ignore lint/a11y/useSemanticElements: a fieldset can't be laid out as a grid everywhere
            <div
              ref={root}
              role="group"
              id={field.id}
              data-slot="question-matrix-answers"
              aria-labelledby={field["aria-labelledby"]}
              aria-describedby={field["aria-describedby"]}
              onFocus={field.onFocus}
              onBlur={field.onBlur}
              className={boxClasses}
            >
              {scale.map((column, place) =>
                drawChoice(
                  `${rowId}-${place}`,
                  column,
                  <Checkbox
                    checked={ticked.includes(column.value)}
                    disabled={field.disabled}
                    data-invalid={field["aria-invalid"]}
                    readOnly={readOnly}
                    aria-labelledby={`${rowId}-${place}`}
                    className={markClasses}
                    onCheckedChange={(isOn, details) => {
                      const others = ticked.filter((each) => each !== column.value);
                      // Whom a row doesn't concern has no other answer to it.
                      const rest =
                        column === away ? [] : others.filter((each) => each !== away?.value);
                      const next = isOn ? [...rest, column.value] : others;
                      answer(row, column.value, next.length > 0 ? next : undefined, details);
                    }}
                  />,
                ),
              )}
            </div>
          )}
        </FormValue>
      );
    };

    const drawRow = (row: QuestionMatrixRow, index: number) => {
      // Not by the values: an id with a space in it is two to whatever refers to it.
      const rowId = `${id}-${index}`;
      const formName =
        typeof name === "function" ? name(row.value) : name ? `${name}.${row.value}` : row.value;
      const error = errors?.[row.value];
      // `errors={{ price: isLow && "Too low" }}` says false where nothing is wrong.
      const isWrong = Boolean(error);
      const isRequired =
        !readOnly && (typeof required === "boolean" ? required : required.includes(row.value));
      const rowClasses = cn(
        "relative flex flex-col gap-0 overflow-clip rounded-(--glowyx-radius-card,--theme(--radius-xl)) border-(length:--glowyx-line,1px) border-border bg-card shadow-foreground/6 shadow-xs",
        "has-data-invalid:before:absolute has-data-invalid:before:z-1 has-data-invalid:before:inset-y-3 has-data-invalid:before:start-0 has-data-invalid:before:border-destructive has-data-invalid:before:border-s-2",
        tracks,
        at.row,
        !isStill && at.hover,
        stripes && index % 2 === 1 && at.stripe,
      );
      const statementClasses = cn("flex min-w-0 flex-col gap-1 px-4 py-3", at.statement);
      const textClasses = cn("block leading-[inherit] font-medium wrap-break-word", at.text);

      if (!hasFields) {
        return (
          <Field name={formName} disabled={disabled} invalid={isWrong} className={rowClasses}>
            <div data-slot="question-matrix-statement" className={statementClasses}>
              <FieldLabel className={cn("text-[length:inherit]", textClasses)}>
                {row.label}
              </FieldLabel>
              {row.description && (
                <FieldDescription className="text-[0.8125rem]">{row.description}</FieldDescription>
              )}
              <BaseField.Validity>
                {({ validity }) => (
                  <>
                    {validity.valueMissing && <Missing count={setMissing} />}
                    <FieldError
                      className="font-medium text-[0.8125rem]"
                      {...((isWrong || validity.valueMissing) && {
                        children: isWrong ? error : words.missing,
                      })}
                    />
                  </>
                )}
              </BaseField.Validity>
            </div>
            {drawControl(row, rowId, isRequired)}
          </Field>
        );
      }
      return (
        <FieldsRow
          row={row}
          rowId={rowId}
          error={isWrong ? error : undefined}
          missing={words.missing}
          count={setMissing}
          className={rowClasses}
          statementClassName={statementClasses}
          textClassName={textClasses}
          answersClassName={cn("flex min-w-0 flex-col gap-3 px-4 pb-4", at.fields)}
        >
          {(report) =>
            columns.map((column) => {
              const fields = (current[row.value] ?? nothing) as Fields;
              const given = fields[column.value];
              const change = (next: string | number | null, details: BaseDetails) => {
                const all = { ...fields, [column.value]: next ?? "" };
                if (all[column.value] === "") delete all[column.value];
                answer(row, column.value, Object.keys(all).length > 0 ? all : undefined, details);
              };
              const shared = {
                size,
                readOnly,
                required: isRequired,
              };
              return (
                <Field
                  key={column.value}
                  name={`${formName}.${column.value}`}
                  disabled={disabled}
                  invalid={isWrong}
                  className={cn(
                    "grid min-w-0 items-center gap-x-3 gap-y-1 *:data-[slot=field-error]:col-start-2",
                    tracks,
                    at.field,
                  )}
                >
                  <FieldLabel className={cn("block font-normal leading-[inherit]", at.word)}>
                    <span aria-hidden="true">{column.label}</span>
                    <span data-slot="question-matrix-name" className="sr-only">
                      {words.field(column.label, row.label)}
                    </span>
                  </FieldLabel>
                  {type === "number" ? (
                    <NumberField
                      {...shared}
                      value={(given as number | undefined) ?? null}
                      onValueChange={change}
                      min={column.min}
                      max={column.max}
                      step={column.step}
                      className={cn(at.number)}
                    />
                  ) : (
                    <Input {...shared} value={given ?? ""} onValueChange={change} />
                  )}
                  <BaseField.Validity>
                    {({ validity }) => {
                      const isSaid = isWrong || validity.valueMissing;
                      return (
                        <>
                          {validity.valueMissing && <Missing count={report} />}
                          {/* The row says it to the eye, once for all its fields. */}
                          <FieldError
                            className={cn("text-[0.8125rem]", isSaid && "sr-only")}
                            {...(isSaid && { children: isWrong ? error : words.missing })}
                          />
                        </>
                      );
                    }}
                  </BaseField.Validity>
                </Field>
              );
            })
          }
        </FieldsRow>
      );
    };

    const hasHead = layout !== "cards" && type !== "select";
    const drawHead = (isFirst: boolean) => (
      // Every cell has its column's name, which screen readers get in both layouts.
      <div
        aria-hidden="true"
        data-slot="question-matrix-head"
        className={cn(
          "hidden text-muted-foreground text-xs/4",
          tracks,
          at.head,
          !isFirst && "border-border border-t pt-4",
          stickyHeader &&
            "sticky top-[var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))] z-10 bg-background",
        )}
      >
        <div data-slot="question-matrix-scale" className={cn("col-start-2", tables.table.choices)}>
          {scale.map((column) => (
            <span
              key={column.value}
              data-slot="question-matrix-column"
              className={cn(
                "flex min-w-0 items-end justify-center border-border px-1 pb-2 text-center text-balance wrap-break-word",
                column === away && at.away,
              )}
            >
              {column.label}
            </span>
          ))}
        </div>
      </div>
    );

    const isNamed = props["aria-label"] !== undefined || props["aria-labelledby"] !== undefined;
    return (
      <div
        // A reset begins anew: nobody has left out anything yet.
        key={resets}
        ref={ref}
        role={isNamed ? "group" : undefined}
        data-slot="question-matrix"
        data-size={size}
        className={cn(
          holdHiddenInputs,
          "@container/question-matrix flex w-full min-w-0 flex-col gap-3 text-foreground",
          // When many rows say at once that they are missing, Safari would hold on to what was in view
          // and scroll away from the first of them, which has just got the focus.
          "[overflow-anchor:none]",
          sizes[size],
          className,
        )}
        style={{ "--glowyx-question-matrix-columns": scale.length, ...style } as CSSProperties}
        {...props}
      >
        <div
          data-slot="question-matrix-rows"
          className={cn(
            "flex min-w-0 flex-col gap-3 border-border",
            // What gets the focus isn't left below the head.
            stickyHeader && "**:scroll-mt-20",
            at.rows,
          )}
        >
          {hasHead && drawHead(true)}
          {order.map((row, index) => (
            <Fragment key={row.value}>
              {hasHead &&
                !stickyHeader &&
                repeatHeader > 0 &&
                index > 0 &&
                index % repeatHeader === 0 &&
                drawHead(false)}
              {drawRow(row, index)}
            </Fragment>
          ))}
        </div>
        {summary && (
          <p
            data-slot="question-matrix-summary"
            className="font-medium text-destructive forced-colors:font-semibold"
          >
            {summary}
          </p>
        )}
        {region}
      </div>
    );
  },
);

interface FieldsRowProps {
  row: QuestionMatrixRow;
  rowId: string;
  error: ReactNode;
  missing: string;
  count: Dispatch<SetStateAction<number>>;
  className: string;
  statementClassName: string;
  textClassName: string;
  answersClassName: string;
  /** Draws the fields. Each says with `report` that it is empty. */
  children: (report: Dispatch<SetStateAction<number>>) => ReactNode;
}

/** A row in which each cell is a Field, so that the row itself is none. */
function FieldsRow({
  row,
  rowId,
  error,
  missing,
  count,
  className,
  statementClassName,
  textClassName,
  answersClassName,
  children,
}: FieldsRowProps) {
  const [empty, setEmpty] = useState(0);
  const text = error ?? (empty > 0 && missing);
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset can't be laid out as a grid everywhere
    <div
      role="group"
      data-slot="question-matrix-row"
      aria-labelledby={`${rowId}-label`}
      aria-describedby={row.description ? `${rowId}-description` : undefined}
      className={className}
    >
      {empty > 0 && <Missing count={count} />}
      <div data-slot="question-matrix-statement" className={statementClassName}>
        <span id={`${rowId}-label`} data-slot="question-matrix-label" className={textClassName}>
          {row.label}
        </span>
        {row.description && (
          <p
            id={`${rowId}-description`}
            data-slot="question-matrix-description"
            className="wrap-break-word text-[0.8125rem] text-muted-foreground"
          >
            {row.description}
          </p>
        )}
        {text && (
          // Each field has the same words for screen readers.
          <p
            aria-hidden="true"
            data-slot="question-matrix-error"
            className="wrap-break-word font-medium text-[0.8125rem] text-destructive forced-colors:font-semibold"
          >
            {text}
          </p>
        )}
      </div>
      <div data-slot="question-matrix-answers" className={answersClassName}>
        {children(setEmpty)}
      </div>
    </div>
  );
}
