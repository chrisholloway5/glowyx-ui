import {
  Button,
  Checkbox,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Field,
  FieldDescription,
  FieldItem,
  FieldLabel,
  Fieldset,
  FieldsetLegend,
  RadioGroup,
  RadioGroupItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SortableHandle,
  SortableItem,
  SortableList,
} from "glowyx-ui";
import { ChevronDownIcon, LockIcon } from "lucide-react";
import { type SetStateAction, useState } from "react";
import type { ExportColumn, labels as ourLabels, SavedForm, Scope } from "./export-dialog-data";
import { decimalOf, type FileFormat } from "./export-dialog-file";

export interface ExportChoicesProps {
  scopes: readonly Scope[];
  scope: string;
  setScope: (scope: string) => void;
  columns: readonly ExportColumn[];
  forms: readonly SavedForm[];
  form: SavedForm;
  setForm: (next: SetStateAction<SavedForm>) => void;
  labels: typeof ourLabels;
  locale: string;
}

interface Option {
  value: string;
  label: string;
  hint?: string;
  disabled?: boolean;
}

/** A question with a few answers, each with a line about it. */
function Question({
  legend,
  value,
  options,
  onChange,
}: {
  legend: string;
  value: string;
  options: readonly Option[];
  onChange: (value: string) => void;
}) {
  return (
    <Field className="min-w-0">
      <Fieldset
        render={<RadioGroup value={value} onValueChange={(next) => onChange(String(next))} />}
      >
        <FieldsetLegend>{legend}</FieldsetLegend>
        {options.map(({ value, label, hint, disabled }) => (
          <FieldItem key={value} disabled={disabled}>
            <FieldLabel className="font-normal">
              <RadioGroupItem value={value} />
              <span className="wrap-anywhere min-w-0">{label}</span>
            </FieldLabel>
            {hint && <FieldDescription>{hint}</FieldDescription>}
          </FieldItem>
        ))}
      </Fieldset>
    </Field>
  );
}

/** Which rows, what kind of file, and which columns in which order. */
export function ExportChoices(props: ExportChoicesProps) {
  const { scopes, scope, setScope, columns, forms, form, setForm, labels, locale } = props;
  const number = new Intl.NumberFormat(locale);
  const free = columns.filter(({ locked }) => !locked);
  const locked = columns.filter(({ locked }) => locked);
  /** Every column, also one without a tick: it keeps its place in the list. */
  const [order, setOrder] = useState(() => orderOf(form.columns, free));
  const labelOf = (id: string) => columns.find((column) => column.id === id)?.label ?? id;
  const separator = decimalOf(locale) === "," ? labels.semicolon : labels.comma;
  const known = forms.some(({ name }) => name === form.name);
  const items = [
    { value: "", label: labels.noForm },
    ...forms.map(({ name }) => ({ value: name, label: name })),
    ...(known || !form.name ? [] : [{ value: form.name, label: form.name }]),
  ];

  /** Another choice than that of the saved form is no longer that form. */
  const change = (next: Partial<SavedForm>) => setForm((last) => ({ ...last, name: "", ...next }));
  const inOrder = (ids: readonly string[], chosen: readonly string[]) =>
    ids.filter((id) => chosen.includes(id));

  return (
    <>
      {forms.length > 0 && (
        <Field>
          <FieldLabel>{labels.form}</FieldLabel>
          <Select
            items={items}
            value={form.name}
            onValueChange={(name) => {
              const saved = forms.find((one) => one.name === name);
              if (!saved) return change({});
              setOrder(orderOf(saved.columns, free));
              setForm(saved);
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {items.map(({ value, label }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      )}
      <Question
        legend={labels.rows}
        value={scope}
        onChange={setScope}
        options={scopes.map(({ value, label, count }) => ({
          value,
          label: labels.rowsOf(label, number.format(count)),
          disabled: count === 0,
        }))}
      />
      <Question
        legend={labels.format}
        value={form.format}
        onChange={(format) => change({ format: format as FileFormat })}
        options={[
          {
            value: "spreadsheet",
            label: labels.spreadsheet,
            hint: labels.spreadsheetText(separator),
          },
          { value: "programs", label: labels.programs, hint: labels.programsText },
          { value: "json", label: labels.json, hint: labels.jsonText },
        ]}
      />
      <Collapsible className="min-w-0">
        <CollapsibleTrigger
          render={<Button variant="outline" className="group w-full justify-between" />}
        >
          {labels.columnsOf(
            number.format(form.columns.filter((id) => free.some((one) => one.id === id)).length),
            number.format(columns.length),
          )}
          <ChevronDownIcon
            aria-hidden="true"
            className="transition-transform group-data-panel-open:rotate-180 motion-reduce:transition-none"
          />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <p className="py-2 text-muted-foreground">{labels.columnsHint}</p>
          <SortableList
            label={labels.columns}
            size="sm"
            value={order}
            onValueChange={(next) => {
              setOrder(next);
              change({ columns: inOrder(next, form.columns) });
            }}
            getItemLabel={labelOf}
            labels={labels.move}
          >
            {(id) => (
              <SortableItem value={id}>
                <SortableHandle />
                <label className="flex min-w-0 flex-1 items-center gap-2 py-1">
                  <Checkbox
                    checked={form.columns.includes(id)}
                    onCheckedChange={(checked) =>
                      change({
                        columns: checked
                          ? inOrder(order, [...form.columns, id])
                          : form.columns.filter((one) => one !== id),
                      })
                    }
                  />
                  <span className="wrap-anywhere min-w-0">{labelOf(id)}</span>
                </label>
              </SortableItem>
            )}
          </SortableList>
          {locked.length > 0 && (
            <ul className="mt-2 flex list-none flex-col gap-1.5 text-muted-foreground">
              {locked.map(({ id, label, locked }) => (
                <li key={id} className="flex min-w-0 items-start gap-2">
                  <LockIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                  <span className="wrap-anywhere min-w-0">
                    {label}: {locked}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CollapsibleContent>
      </Collapsible>
    </>
  );
}

/** The ticked ones first, in their order, and then the others in the order of the table. */
export function orderOf(chosen: readonly string[], columns: readonly ExportColumn[]): string[] {
  const ids = columns.map(({ id }) => id);
  return [...chosen.filter((id) => ids.includes(id)), ...ids.filter((id) => !chosen.includes(id))];
}
