"use client";

import {
  Field,
  FieldError,
  FieldLabel,
  SettingsForm,
  SettingsList,
  SettingsPanelBody,
  SettingsPanelDescription,
  SettingsPanelFooter,
  SettingsPanelHeader,
  SettingsPanelTitle,
  SettingsRow,
  SettingsRowControl,
  SettingsRowDescription,
  SettingsRowDetails,
  SettingsRowLabel,
  Switch,
  TimeField,
  TimeRangeField,
  WeekdayPicker,
} from "glowyx-ui";
import { useState } from "react";
import type { NotificationActions } from "./settings-notifications";
import type { NotificationTimes, labels as ourLabels } from "./settings-notifications-data";
import { merged } from "./settings-notifications-known";

interface TimesPanelProps {
  times: NotificationTimes;
  onSave: NotificationActions["saveTimes"];
  onSaved: (times: NotificationTimes) => void;
  isSample: boolean;
  labels: typeof ourLabels;
  Heading: "h2";
  locale: string;
}

/** Times are typed, so they wait for a button. A switch that is off keeps its times. */
export function TimesPanel({
  times,
  onSave,
  onSaved,
  isSample,
  labels,
  Heading,
  locale,
}: TimesPanelProps) {
  const [of, setOf] = useState(times);
  const [draft, setDraft] = useState(times);
  // Something newer has come from the server. What somebody is entering here stays.
  if (of !== times) {
    setOf(times);
    setDraft(merged(draft, of, times));
  }
  const write = (change: Partial<NotificationTimes>) => setDraft((now) => ({ ...now, ...change }));

  return (
    <SettingsForm
      id="quiet"
      labels={{
        ...labels.form,
        error: labels.error,
        saved: isSample ? labels.sample : labels.form.saved,
      }}
      onReset={() => setDraft(times)}
      action={async (_, options) => {
        const answer = await onSave(draft, options);
        if (!answer || answer.ok) onSaved(draft);
        return answer;
      }}
    >
      <SettingsPanelHeader>
        <SettingsPanelTitle render={<Heading />}>{labels.times}</SettingsPanelTitle>
        <SettingsPanelDescription>{labels.timesText}</SettingsPanelDescription>
      </SettingsPanelHeader>
      <SettingsPanelBody>
        <SettingsList variant="separated">
          <SettingsRow name="isQuiet">
            <SettingsRowLabel>{labels.quiet}</SettingsRowLabel>
            <SettingsRowDescription>{labels.quietText}</SettingsRowDescription>
            <SettingsRowControl>
              <Switch checked={draft.isQuiet} onCheckedChange={(isQuiet) => write({ isQuiet })} />
            </SettingsRowControl>
            <SettingsRowDetails open={draft.isQuiet}>
              <Field name="quiet" className="max-w-xs">
                <FieldLabel>{labels.quietTimes}</FieldLabel>
                <TimeRangeField
                  value={draft.quiet}
                  onValueChange={(quiet) => write({ quiet })}
                  names={["quietFrom", "quietTo"]}
                  allowOvernight
                  required
                  minuteStep={15}
                  locale={locale}
                  labels={{
                    start: labels.quietFrom,
                    end: labels.quietTo,
                    nextDay: labels.nextDay,
                    choose: labels.chooseQuiet,
                    missing: () => labels.noQuiet,
                    empty: labels.noQuiet,
                  }}
                />
                <FieldError />
              </Field>
            </SettingsRowDetails>
          </SettingsRow>
          <SettingsRow name="isQuietAtWeekends">
            <SettingsRowLabel>{labels.weekends}</SettingsRowLabel>
            <SettingsRowDescription>{labels.weekendsText}</SettingsRowDescription>
            <SettingsRowControl>
              <Switch
                checked={draft.isQuietAtWeekends}
                onCheckedChange={(isQuietAtWeekends) => write({ isQuietAtWeekends })}
              />
            </SettingsRowControl>
          </SettingsRow>
          <SettingsRow name="hasSummary">
            <SettingsRowLabel>{labels.summary}</SettingsRowLabel>
            <SettingsRowDescription>{labels.summaryText}</SettingsRowDescription>
            <SettingsRowControl>
              <Switch
                checked={draft.hasSummary}
                onCheckedChange={(hasSummary) => write({ hasSummary })}
              />
            </SettingsRowControl>
            <SettingsRowDetails open={draft.hasSummary}>
              <div className="flex min-w-0 flex-wrap gap-x-6 gap-y-4">
                <Field name="summaryAt" className="w-36">
                  <FieldLabel>{labels.summaryAt}</FieldLabel>
                  <TimeField
                    value={draft.summaryAt}
                    onValueChange={(summaryAt) => write({ summaryAt })}
                    required
                    minuteStep={15}
                    locale={locale}
                    labels={{ empty: labels.noSummaryAt }}
                  />
                  <FieldError />
                </Field>
                <Field name="summaryDays" className="min-w-0 flex-1 basis-64">
                  <FieldLabel>{labels.summaryDays}</FieldLabel>
                  <WeekdayPicker
                    value={draft.summaryDays}
                    onValueChange={(summaryDays) => write({ summaryDays })}
                    required
                    locale={locale}
                    labels={{ lastDay: labels.noSummaryDays }}
                  />
                  <FieldError />
                </Field>
              </div>
            </SettingsRowDetails>
          </SettingsRow>
        </SettingsList>
      </SettingsPanelBody>
      <SettingsPanelFooter />
    </SettingsForm>
  );
}
