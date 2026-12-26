"use client";

import {
  ConfirmDialog,
  Field,
  FieldError,
  FieldLabel,
  formatMoney,
  minorDigits,
  NumberField,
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
  toMinor,
} from "glowyx-ui";
import { useRef, useState } from "react";
import type { UsageActions } from "./settings-usage";
import type { Limits, labels as ourLabels } from "./settings-usage-data";

interface LimitsPanelProps {
  limits: Limits;
  onSave: UsageActions["saveLimits"];
  /** What is refused at the stop: "requests". */
  unit: string;
  canStop: boolean;
  /** What this month has cost on top so far. */
  spent: string;
  isSample: boolean;
  currency: string;
  labels: typeof ourLabels;
  locale: string;
  Heading: "h2";
}

interface Draft {
  tells: boolean;
  tellAt: number | null;
  stops: boolean;
  stopAt: number | null;
}

const draftOf = ({ tellAt, stopAt }: Limits): Draft => ({
  tells: tellAt !== null,
  tellAt: tellAt ?? 80,
  stops: stopAt !== null,
  stopAt: stopAt === null ? 20 : Number(stopAt),
});

/** When to hear of it, and where it ends. A stop breaks what others have built on it, so it asks first. */
export function LimitsPanel({
  limits: given,
  onSave,
  unit,
  canStop,
  spent,
  isSample,
  currency,
  labels,
  locale,
  Heading,
}: LimitsPanelProps) {
  // What was saved here counts until the page hands in something else than before.
  const key = JSON.stringify([given.tellAt, given.stopAt]);
  const [known, setKnown] = useState(key);
  const [limits, setLimits] = useState(given);
  const [draft, setDraft] = useState(() => draftOf(given));
  if (known !== key) {
    setKnown(key);
    setLimits(given);
    setDraft(draftOf(given));
  }
  const write = (change: Partial<Draft>) => setDraft((now) => ({ ...now, ...change }));

  const [question, setQuestion] = useState({ title: "", description: "" });
  const [isAsking, setIsAsking] = useState(false);
  const decide = useRef<(yes: boolean) => void>(() => {});
  const settle = (yes: boolean) => {
    decide.current(yes);
    decide.current = () => {};
    setIsAsking(false);
  };
  /** Once, for a stop that is new or that would hold at once. Another sum further up needs no question. */
  const ask = async (next: Limits) => {
    if (next.stopAt === null || next.stopAt === limits.stopAt) return true;
    const isReached = toMinor(spent, currency) >= toMinor(next.stopAt, currency);
    const holdsNow = isReached && toMinor(spent, currency) > 0;
    if (limits.stopAt !== null && !holdsNow) return true;
    const money = (sum: string) => formatMoney(sum, { currency, locale });
    setQuestion({
      title: labels.askTitle(money(next.stopAt)),
      description: holdsNow ? labels.askNowText(unit, money(spent)) : labels.askText(unit),
    });
    setIsAsking(true);
    return new Promise<boolean>((resolve) => {
      decide.current = resolve;
    });
  };

  return (
    <>
      <SettingsForm
        id="limits"
        labels={{
          ...labels.form,
          error: labels.error,
          saved: isSample ? labels.sample : labels.form.saved,
        }}
        onReset={() => setDraft(draftOf(limits))}
        action={async (_, options) => {
          const next: Limits = {
            tellAt: draft.tells ? draft.tellAt : null,
            stopAt:
              canStop && draft.stops && draft.stopAt !== null
                ? draft.stopAt.toFixed(minorDigits(currency))
                : null,
          };
          if (!(await ask(next))) return { ok: false, canceled: true };
          const answer = await onSave(next, options);
          if (answer && !answer.ok) return answer;
          setLimits({ ...next, ...answer?.data });
          return { ok: true };
        }}
      >
        <SettingsPanelHeader>
          <SettingsPanelTitle render={<Heading />}>{labels.limits}</SettingsPanelTitle>
          <SettingsPanelDescription>{labels.limitsText}</SettingsPanelDescription>
        </SettingsPanelHeader>
        <SettingsPanelBody>
          <SettingsList variant="separated">
            <SettingsRow name="tells">
              <SettingsRowLabel>{labels.tell}</SettingsRowLabel>
              <SettingsRowDescription>{labels.tellText}</SettingsRowDescription>
              <SettingsRowControl>
                <Switch checked={draft.tells} onCheckedChange={(tells) => write({ tells })} />
              </SettingsRowControl>
              <SettingsRowDetails open={draft.tells}>
                <Field
                  name="tellAt"
                  className="max-w-56"
                  validate={(value) => (value === null || value === "" ? labels.noTellAt : null)}
                >
                  <FieldLabel>{labels.tellAt}</FieldLabel>
                  <NumberField
                    aria-required
                    value={draft.tellAt}
                    onValueChange={(tellAt) => write({ tellAt })}
                    min={10}
                    max={100}
                    format={{ style: "unit", unit: "percent" }}
                    locale={locale}
                    incrementLabel={labels.increase}
                    decrementLabel={labels.decrease}
                  />
                  <FieldError />
                </Field>
              </SettingsRowDetails>
            </SettingsRow>
            {canStop && (
              <SettingsRow name="stops">
                <SettingsRowLabel>{labels.stop}</SettingsRowLabel>
                <SettingsRowDescription>{labels.stopText}</SettingsRowDescription>
                <SettingsRowControl>
                  <Switch checked={draft.stops} onCheckedChange={(stops) => write({ stops })} />
                </SettingsRowControl>
                <SettingsRowDetails open={draft.stops}>
                  <Field
                    name="stopAt"
                    className="max-w-56"
                    validate={(value) => (value === null || value === "" ? labels.noStopAt : null)}
                  >
                    <FieldLabel>{labels.stopAt}</FieldLabel>
                    <NumberField
                      aria-required
                      value={draft.stopAt}
                      onValueChange={(stopAt) => write({ stopAt })}
                      min={0}
                      // A sum with cents is as good as a round one.
                      step="any"
                      format={{ style: "currency", currency }}
                      locale={locale}
                      incrementLabel={labels.increase}
                      decrementLabel={labels.decrease}
                    />
                    <FieldError />
                  </Field>
                </SettingsRowDetails>
              </SettingsRow>
            )}
          </SettingsList>
        </SettingsPanelBody>
        <SettingsPanelFooter />
      </SettingsForm>
      <ConfirmDialog
        {...question}
        action={labels.ask}
        cancel={labels.cancel}
        open={isAsking}
        onOpenChange={(open) => !open && settle(false)}
        onConfirm={() => settle(true)}
      />
    </>
  );
}
