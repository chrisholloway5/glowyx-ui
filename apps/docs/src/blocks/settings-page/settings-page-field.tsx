"use client";

import {
  Button,
  Field,
  FieldDescription,
  FieldError,
  FieldItem,
  FieldLabel,
  Fieldset,
  FieldsetLegend,
  formatTimeOfDay,
  InlineMessage,
  Input,
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
  NumberField,
  RadioGroup,
  RadioGroupItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Textarea,
  TimeField,
  Toggle,
  ToggleGroup,
} from "glowyx-ui";
import { LockIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { labels as ourLabels, Setting, Value, Values } from "./settings-page-data";

type Labels = typeof ourLabels;

interface SettingFieldProps {
  setting: Setting;
  value: Value;
  /** All of them, for a time that has to come after another. */
  values: Values;
  onChange: (value: Value) => void;
  /** What somebody else has saved here, while this person has changed it too. */
  clash: { by: string | null; value: Value; take: () => void } | null;
  /** Nothing can be changed by whoever is signed in. */
  isLocked: boolean;
  labels: Labels;
  locale: string;
}

/** One setting: its words, what it is changed with, and what is wrong with it. */
export function SettingField({
  setting,
  value,
  values,
  onChange,
  clash,
  isLocked,
  labels,
  locale,
}: SettingFieldProps) {
  const { name, label, description, locked } = setting;
  const disabled = isLocked || locked !== undefined;
  const about = (
    <>
      {description && <FieldDescription>{description}</FieldDescription>}
      {locked && (
        <p className="flex min-w-0 items-start gap-1.5 text-muted-foreground text-sm">
          <LockIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span className="min-w-0">{locked}</span>
        </p>
      )}
      {clash && (
        <InlineMessage tone="warning" className="mt-0.5">
          {labels.clash(clash.by, written(setting, clash.value, labels, locale))}{" "}
          <Button
            variant="link"
            onClick={({ currentTarget }) => {
              // It goes, and the focus with it would be nowhere.
              currentTarget
                .closest("[data-slot=field]")
                ?.querySelector<HTMLElement>(
                  "input:not([type=hidden],[aria-hidden=true],[tabindex='-1']),textarea,button:not([tabindex='-1']),[tabindex='0']",
                )
                ?.focus();
              clash.take();
            }}
          >
            {labels.takeTheirs}
          </Button>
        </InlineMessage>
      )}
    </>
  );
  // A field that gets the focus stops below the row of links and above the bar.
  const place = "min-w-0 scroll-mt-24 scroll-mb-24";

  if (setting.kind === "switch") {
    return (
      <Field name={name} disabled={disabled} className={place}>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-x-6">
          <FieldLabel className="py-0.5">{label}</FieldLabel>
          <Switch checked={value === true} onCheckedChange={onChange} />
        </div>
        {about}
      </Field>
    );
  }

  if (setting.kind === "choice" || setting.kind === "several") {
    const { kind, options } = setting;
    const legend = <FieldsetLegend>{label}</FieldsetLegend>;
    return (
      <Field name={name} disabled={disabled} className={place}>
        {kind === "choice" ? (
          <Fieldset
            render={
              <RadioGroup
                value={typeof value === "string" ? value : null}
                onValueChange={(next) => onChange(next as string)}
              />
            }
          >
            {legend}
            <div className="flex min-w-0 flex-wrap gap-x-6 gap-y-3">
              {options.map((option) => (
                <FieldItem key={option.value}>
                  <FieldLabel>
                    <RadioGroupItem value={option.value} />
                    {option.color && (
                      <span
                        aria-hidden="true"
                        className="size-3.5 shrink-0 rounded-full forced-color-adjust-none"
                        style={{ background: option.color }}
                      />
                    )}
                    {option.label}
                  </FieldLabel>
                </FieldItem>
              ))}
            </div>
          </Fieldset>
        ) : (
          <Fieldset disabled={disabled}>
            {legend}
            <ToggleGroup
              multiple
              variant="outline"
              size="sm"
              aria-label={label}
              disabled={disabled}
              value={Array.isArray(value) ? (value as string[]) : []}
              onValueChange={(next) =>
                // In the order in which they stand, whatever the order of the presses.
                onChange(options.map((one) => one.value).filter((one) => next.includes(one)))
              }
              className="flex-wrap"
            >
              {options.map((option) => (
                <Toggle key={option.value} value={option.value}>
                  {option.label}
                </Toggle>
              ))}
            </ToggleGroup>
          </Fieldset>
        )}
        {about}
      </Field>
    );
  }

  return (
    <Field
      name={name}
      disabled={disabled}
      className={place}
      validate={(given) => problemOf(setting, given)}
    >
      <FieldLabel>{label}</FieldLabel>
      {controlOf()}
      <FieldError />
      {about}
    </Field>
  );

  function controlOf(): ReactNode {
    switch (setting.kind) {
      case "area":
        return (
          <Textarea
            rows={3}
            maxLength={setting.maxLength}
            value={String(value ?? "")}
            onChange={(event) => onChange(event.target.value)}
          />
        );
      case "number":
        return (
          <NumberField
            min={setting.min}
            max={setting.max}
            format={setting.format}
            locale={locale}
            incrementLabel={labels.more}
            decrementLabel={labels.less}
            value={typeof value === "number" ? value : null}
            onValueChange={onChange}
            className="w-44"
          />
        );
      case "time":
        return (
          <TimeField
            locale={locale}
            min={setting.after ? (values[setting.after] as string | null) : undefined}
            labels={labels.time}
            value={typeof value === "string" ? value : null}
            onValueChange={onChange}
            className="w-44"
          />
        );
      case "select":
        return (
          <Select
            items={setting.options}
            value={typeof value === "string" ? value : null}
            onValueChange={onChange}
          >
            <SelectTrigger className="w-full max-w-72">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {setting.options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      case "text":
      case "email":
      case "url":
      case "tel": {
        const { kind, prefix, required, autoComplete, maxLength } = setting;
        const isCode = kind !== "text" || prefix !== undefined;
        const props = {
          // Not type="email": the browser would say what is wrong with it in words of its own.
          type: kind === "tel" ? "tel" : "text",
          inputMode: kind,
          autoComplete,
          maxLength,
          "aria-required": required !== undefined || undefined,
          // Nobody wants a capital letter or a red line in an address.
          ...(isCode && { autoCapitalize: "none", spellCheck: false }),
          value: String(value ?? ""),
          onChange: (event: { target: { value: string } }) => onChange(event.target.value),
        };
        return prefix ? (
          <InputGroup dir="ltr">
            <InputGroupAddon>
              <InputGroupText>{prefix}</InputGroupText>
            </InputGroupAddon>
            <InputGroupInput {...props} />
          </InputGroup>
        ) : (
          <Input {...props} />
        );
      }
      default:
        return null;
    }
  }
}

/** No more than what is surely wrong. Whether an address is there, only a message to it can tell. */
const patterns = { text: "", tel: "", email: "[^\\s@]+@[^\\s@]+\\.[^\\s@]+", url: "https?://\\S+" };

/** What is wrong with it, in the words of the setting. */
export function problemOf(setting: Setting, given: unknown): string | null {
  const { kind } = setting;
  if (kind !== "text" && kind !== "email" && kind !== "url" && kind !== "tel") return null;
  const text = String(given ?? "").trim();
  if (text === "") return setting.required ?? null;
  const pattern = setting.pattern ?? patterns[kind];
  return pattern && !new RegExp(`^(?:${pattern})$`, "u").test(text)
    ? (setting.wrong ?? null)
    : null;
}

/** A value in words, for the sentence that tells what somebody else has saved. */
export function written(setting: Setting, value: Value, labels: Labels, locale: string): string {
  if (value === null || value === undefined || value === "") return labels.nothing;
  switch (setting.kind) {
    case "switch":
      return value ? labels.on : labels.off;
    case "number":
      return new Intl.NumberFormat(locale, setting.format).format(Number(value));
    case "time":
      return formatTimeOfDay(String(value), { locale });
    case "select":
    case "choice":
    case "several": {
      const all = Array.isArray(value) ? value : [value];
      const names = setting.options.filter((one) => all.includes(one.value));
      if (names.length === 0) return labels.nothing;
      return new Intl.ListFormat(locale).format(names.map(({ label }) => label));
    }
    default:
      return String(value);
  }
}
