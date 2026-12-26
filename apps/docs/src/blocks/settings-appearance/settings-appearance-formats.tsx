"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SettingsList,
  SettingsPanel,
  SettingsPanelBody,
  SettingsPanelDescription,
  SettingsPanelHeader,
  SettingsPanelTitle,
  SettingsRow,
  SettingsRowControl,
  SettingsRowDescription,
  SettingsRowLabel,
  TimeZoneSelect,
} from "glowyx-ui";
import type {
  Appearance,
  Formats,
  example as ourExample,
  labels as ourLabels,
  languages as ourLanguages,
} from "./settings-appearance-data";

interface FormatsPanelProps {
  formats: Formats;
  onChange: (change: Partial<Appearance>) => void;
  languages: typeof ourLanguages;
  example: typeof ourExample;
  labels: typeof ourLabels;
  Heading: "h2";
}

/** One of a few, as a list that opens. */
function Choice({
  value,
  options,
  onChange,
}: {
  value: string;
  options: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <Select
      items={options}
      value={value}
      onValueChange={(next: string | null) => next !== null && onChange(next)}
    >
      <SelectTrigger className="w-full sm:w-56">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

const optionsOf = (names: Readonly<Record<string, string>>, order: readonly string[]) =>
  order.map((value) => ({ value, label: names[value] ?? value }));

/** How dates and numbers are written, with a line that shows it. */
export function FormatsPanel({
  formats,
  onChange,
  languages,
  example,
  labels,
  Heading,
}: FormatsPanelProps) {
  const { language, timeZone, clock, weekStartsOn } = formats;
  const date = new Intl.DateTimeFormat(language, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone,
    hourCycle: clock === "12" ? "h12" : clock === "24" ? "h23" : undefined,
  }).format(new Date(example.at));
  const sum = new Intl.NumberFormat(language, {
    style: "currency",
    currency: example.currency,
  }).format(example.sum);
  return (
    <SettingsPanel id="formats">
      <SettingsPanelHeader>
        <SettingsPanelTitle render={<Heading />}>{labels.formats}</SettingsPanelTitle>
        <SettingsPanelDescription>{labels.looksLike(date, sum)}</SettingsPanelDescription>
      </SettingsPanelHeader>
      <SettingsPanelBody>
        <SettingsList variant="separated">
          <SettingsRow name="language">
            <SettingsRowLabel>{labels.language}</SettingsRowLabel>
            <SettingsRowControl>
              <Choice
                value={language}
                options={languages}
                onChange={(next) => onChange({ language: next })}
              />
            </SettingsRowControl>
          </SettingsRow>
          <SettingsRow name="timeZone">
            <SettingsRowLabel>{labels.zone}</SettingsRowLabel>
            <SettingsRowDescription>{labels.zoneText}</SettingsRowDescription>
            <SettingsRowControl>
              <TimeZoneSelect
                value={timeZone}
                onValueChange={(next) => next !== null && onChange({ timeZone: next })}
                at={example.at}
                locale={language}
                showTime={false}
                placeholder={labels.findZone}
                triggerLabel={labels.openZones}
                className="w-full sm:w-56"
              />
            </SettingsRowControl>
          </SettingsRow>
          <SettingsRow name="clock">
            <SettingsRowLabel>{labels.clock}</SettingsRowLabel>
            <SettingsRowControl>
              <Choice
                value={clock ?? "auto"}
                options={optionsOf(labels.clocks, ["auto", "12", "24"])}
                onChange={(next) =>
                  onChange({ clock: next === "auto" ? null : (next as Formats["clock"]) })
                }
              />
            </SettingsRowControl>
          </SettingsRow>
          <SettingsRow name="weekStartsOn">
            <SettingsRowLabel>{labels.week}</SettingsRowLabel>
            <SettingsRowControl>
              <Choice
                value={weekStartsOn === null ? "auto" : String(weekStartsOn)}
                options={optionsOf(labels.weeks, ["auto", "1", "6", "0"])}
                onChange={(next) =>
                  onChange({
                    weekStartsOn: next === "auto" ? null : (Number(next) as 0 | 1 | 6),
                  })
                }
              />
            </SettingsRowControl>
          </SettingsRow>
        </SettingsList>
      </SettingsPanelBody>
    </SettingsPanel>
  );
}
