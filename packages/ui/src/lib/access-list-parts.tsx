import { Field } from "../components/ui/field.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select.js";
import type {
  AccessEntry,
  AccessListLabels,
  AccessRight,
  AccessSize,
} from "./access-list-rules.js";
import { runsScript } from "./script-address.js";

export interface AccessRightSelectProps {
  /** What a screen reader calls it. */
  name: string;
  /** The id of what says more, such as the address of a person whose name another one has too. */
  describedBy?: string | undefined;
  value: string;
  rights: readonly AccessRight[];
  size: AccessSize;
  onChange: (right: string) => void;
  /** A first choice that stands for no right, with the value "". */
  none?: string | undefined;
  /** The one right that can still be chosen. */
  only?: string | undefined;
  disabled?: boolean | undefined;
}

/** The select of a right. Only client components import it, so it has no "use client" of its own. */
export function AccessRightSelect({
  name,
  describedBy,
  value,
  rights,
  size,
  onChange,
  none,
  only,
  disabled,
}: AccessRightSelectProps) {
  const items = [
    ...(none === undefined ? [] : [{ value: "", label: none, hint: undefined }]),
    ...rights.map(({ id, label, hint }) => ({ value: id, label, hint })),
  ];
  return (
    // A field of its own: one round the list would give its name and its id to every select in it.
    <Field render={<span />} className="contents">
      <Select
        items={items}
        value={value}
        disabled={disabled}
        onValueChange={(next) => onChange(next as string)}
      >
        <SelectTrigger
          size={size}
          aria-label={name}
          aria-describedby={describedBy}
          className="w-auto min-w-0 max-w-full"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem
              key={item.value}
              value={item.value}
              disabled={only !== undefined && item.value !== only}
            >
              <span data-slot="access-list-choice" className="flex flex-col">
                {item.label}
                {item.hint !== undefined && (
                  <span data-slot="access-list-hint" className="text-muted-foreground text-xs">
                    {item.hint}
                  </span>
                )}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

export interface AccessRightFixedProps {
  /** The words of the right. */
  label: string;
  inherited: AccessEntry["inherited"];
  words: AccessListLabels;
}

/** A right as text, with where it comes from. */
export function AccessRightFixed({ label, inherited, words }: AccessRightFixedProps) {
  const name = <bdi data-slot="access-list-text">{inherited?.from}</bdi>;
  return (
    <span data-slot="access-list-fixed" className="text-end">
      {label}
      {inherited && (
        <span data-slot="access-list-from" className="block text-muted-foreground text-xs">
          {words.from(
            inherited.href && !runsScript(inherited.href) ? (
              <a
                data-slot="access-list-link"
                href={inherited.href}
                className="inline-block min-h-6 rounded-sm underline underline-offset-4 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
              >
                {name}
              </a>
            ) : (
              name
            ),
          )}
        </span>
      )}
    </span>
  );
}
