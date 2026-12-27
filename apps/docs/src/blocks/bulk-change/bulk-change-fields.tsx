import { cn } from "cn";
import {
  Button,
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxSearch,
  ComboboxTrigger,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  MultiSelect,
  MultiSelectContent,
  MultiSelectField,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "glowyx-ui";
import { XIcon } from "lucide-react";
import { countsOf, verbsOf } from "./bulk-change-apply";
import type {
  BulkField,
  BulkRecord,
  Change,
  labels as ourLabels,
  Value,
  Verb,
} from "./bulk-change-data";

interface Option {
  value: string;
  label: string;
}

/** One of a few, in a field with a name. */
function Choice({
  label,
  options,
  value,
  onChange,
  placeholder,
  wrong,
}: {
  label: string;
  options: readonly Option[];
  value: string | null;
  onChange: (value: string) => void;
  placeholder?: string;
  wrong?: string | null;
}) {
  return (
    <Field className="min-w-0" invalid={Boolean(wrong)}>
      <FieldLabel>{label}</FieldLabel>
      <Select
        items={options}
        value={value}
        onValueChange={(next) => next !== null && onChange(String(next))}
      >
        <SelectTrigger>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map(({ value, label }) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {wrong && <FieldError match>{wrong}</FieldError>}
    </Field>
  );
}

export interface ChangeRowProps {
  change: Change;
  onChange: (change: Change) => void;
  /** Takes the row away. Without it the row is the only one. */
  onRemove: (() => void) | null;
  /** The fields that no other row has. */
  fields: readonly BulkField[];
  /** The records, for what they have at present. Without any it says nothing of that. */
  records: readonly BulkRecord[];
  /** What is missing here, said once somebody has pressed Change. */
  wrong: string | null;
  labels: typeof ourLabels;
  locale: string;
}

/** One thing to do: which field, how, and with what. The second and third come with the first. */
export function ChangeRow(props: ChangeRowProps) {
  const { change, onChange, onRemove, fields, records, wrong, labels, locale } = props;
  const field = fields.find(({ id }) => id === change.field);
  const verbs = field ? verbsOf(field) : [];
  const value = change.verb === "clear" ? null : change.value;
  const written = typeof value === "string" ? value : value?.join(", ");
  const name = field
    ? labels.change(field.label, labels.verbs[change.verb], written ?? "")
    : labels.noChange;

  return (
    <fieldset
      aria-label={name}
      className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-4 rounded-lg border border-border p-4"
    >
      <div className={cn("grid min-w-0 grid-cols-2 gap-3", !onRemove && "col-span-full")}>
        <div className={verbs.length > 1 ? "min-w-0" : "col-span-2 min-w-0"}>
          <Choice
            label={labels.field}
            placeholder={labels.chooseField}
            options={fields.map(({ id, label }) => ({ value: id, label }))}
            value={field ? field.id : null}
            onChange={(id) => {
              const next = fields.find((one) => one.id === id);
              if (next && next !== field) {
                onChange({ field: id, verb: verbsOf(next)[0] ?? "set", value: null });
              }
            }}
            wrong={field ? null : wrong}
          />
        </div>
        {verbs.length > 1 && (
          <Choice
            label={labels.how}
            options={verbs.map((verb) => ({ value: verb, label: labels.verbs[verb] }))}
            value={change.verb}
            onChange={(verb) => onChange({ ...change, verb: verb as Verb })}
          />
        )}
      </div>
      {onRemove && (
        <Button
          variant="ghost"
          size="icon-sm"
          className="-me-2 -mt-2"
          aria-label={field ? `${labels.removeChange}: ${field.label}` : labels.removeChange}
          onClick={onRemove}
        >
          <XIcon aria-hidden="true" />
        </Button>
      )}
      {field && (
        <div className="col-span-full min-w-0">
          {change.verb === "clear" ? (
            <p className="text-muted-foreground text-sm">
              <Present {...{ field, records, labels, locale }} />
            </p>
          ) : (
            <Field className="min-w-0" invalid={Boolean(wrong)}>
              <FieldLabel>{labels.value}</FieldLabel>
              <ValueControl
                field={field}
                value={change.value}
                onChange={(value) => onChange({ ...change, value })}
                labels={labels}
              />
              <FieldDescription>
                <Present {...{ field, records, labels, locale }} />
              </FieldDescription>
              {wrong && <FieldError match>{wrong}</FieldError>}
            </Field>
          )}
        </div>
      )}
    </fieldset>
  );
}

/** What the records have now, the most frequent first: nobody has to guess what is behind it. */
function Present({
  field,
  records,
  labels,
  locale,
}: Pick<ChangeRowProps, "records" | "labels" | "locale"> & { field: BulkField }) {
  const number = new Intl.NumberFormat(locale);
  const counts = countsOf(records, field.id);
  if (counts.length === 0) return null;
  const parts = counts
    .slice(0, 3)
    .map(([value, count]) => labels.nowOne(value ?? labels.nothing, number.format(count)));
  if (counts.length > 3) parts.push(labels.andMore(number.format(counts.length - 3)));
  return <span className="wrap-anywhere">{labels.now(parts.join(", "))}</span>;
}

/** More options than this get a search. */
const few = 8;

function ValueControl({
  field,
  value,
  onChange,
  labels,
}: {
  field: BulkField;
  value: Value;
  onChange: (value: Value) => void;
  labels: typeof ourLabels;
}) {
  const { kind, options } = field;
  if (kind === "tags") {
    return (
      <MultiSelect
        items={options}
        value={typeof value === "string" ? [value] : [...(value ?? [])]}
        onValueChange={(next) => onChange(next as string[])}
        labels={{
          open: labels.options,
          remove: labels.removeTag,
          chosen: labels.tagsChosen,
          added: labels.tagAdded,
          removed: labels.tagRemoved,
        }}
      >
        <MultiSelectField placeholder={labels.chooseValue} />
        <MultiSelectContent />
      </MultiSelect>
    );
  }
  const one = typeof value === "string" ? value : null;
  if (options.length <= few) {
    return (
      <Select value={one} onValueChange={(next) => onChange(next as string | null)}>
        <SelectTrigger>
          <SelectValue placeholder={labels.chooseValue} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }
  return (
    <Combobox items={options} value={one} onValueChange={(next) => onChange(next as string | null)}>
      <ComboboxTrigger placeholder={labels.chooseValue} />
      <ComboboxContent>
        <ComboboxSearch placeholder={labels.search} resultsLabel={() => ""} />
        <ComboboxEmpty>{labels.noneFound}</ComboboxEmpty>
        <ComboboxList>
          {(option: string) => (
            <ComboboxItem key={option} value={option}>
              {option}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
