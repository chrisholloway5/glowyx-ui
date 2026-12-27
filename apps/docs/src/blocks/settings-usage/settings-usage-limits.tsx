"use client";

import {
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
  /** Whether a stop at this sum would refuse the next one already. */
  isReached: (stopAt: string) => boolean;
  /** What is saved from now on. */
  onSaved: (limits: Limits) => void;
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

/** What somebody has changed of `before`, and nothing else. */
const changedOf = (now: Draft, before: Draft): Partial<Draft> =>
  Object.fromEntries(
    Object.entries(now).filter(([name, value]) => before[name as keyof Draft] !== value),
  );

/** When to hear of it, and where it ends. A stop breaks what others have built on it, so it asks first. */
export function LimitsPanel({
  limits,
  onSave,
  unit,
  canStop,
  spent,
  isReached,
  onSaved,
  isSample,
  currency,
  labels,
  locale,
  Heading,
}: LimitsPanelProps) {
  const [known, setKnown] = useState(limits);
  const [draft, setDraft] = useState(() => draftOf(limits));
  if (known.tellAt !== limits.tellAt || known.stopAt !== limits.stopAt) {
    setKnown(limits);
    // Another tab has saved something. What is being typed here stays.
    setDraft({ ...draftOf(limits), ...changedOf(draft, draftOf(known)) });
  }
  const write = (change: Partial<Draft>) => setDraft((now) => ({ ...now, ...change }));

  const [question, setQuestion] = useState({ title: "", description: "" });
  const [isAsking, setIsAsking] = useState(false);
  const [dialog, setDialog] = useState<typeof import("./settings-usage-ask")>();
  const decide = useRef<(yes: boolean) => void>(() => {});
  const settle = (yes: boolean) => {
    decide.current(yes);
    decide.current = () => {};
    setIsAsking(false);
  };
  /** Once, for a stop that is new or that would hold at once. Another sum further up needs no question. */
  const ask = async (next: Limits) => {
    if (!canStop || next.stopAt === null) return true;
    const isSame =
      limits.stopAt !== null && toMinor(next.stopAt, currency) === toMinor(limits.stopAt, currency);
    const holdsNow = isReached(next.stopAt);
    if (isSame || (limits.stopAt !== null && !holdsNow)) return true;
    const money = (sum: string) => formatMoney(sum, { currency, locale });
    setQuestion({
      title: labels.askTitle(money(next.stopAt)),
      description: holdsNow ? labels.askNowText(unit, money(spent)) : labels.askText(unit),
    });
    // Without it nothing is asked, so nothing is saved: the form says that it failed.
    setDialog(await import("./settings-usage-ask"));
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
            // One that isn't shown isn't taken away in passing either.
            stopAt: !canStop
              ? limits.stopAt
              : draft.stops && draft.stopAt !== null
                ? draft.stopAt.toFixed(minorDigits(currency))
                : null,
          };
          if (!(await ask(next))) return { ok: false, canceled: true };
          const answer = await onSave(next, options);
          if (answer && !answer.ok) return answer;
          const kept = { ...next, ...answer?.data };
          const shown = draftOf(kept);
          setKnown(kept);
          setDraft((now) => ({ ...shown, ...changedOf(now, draft) }));
          onSaved(kept);
          // The form compares with what your server keeps, and not with what was sent.
          return { ok: true, data: { ...shown } };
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
                      // Above some trillions a number can't hold every cent, and no such sum could be saved.
                      max={1_000_000_000}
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
      {dialog && (
        <dialog.ConfirmDialog
          {...question}
          action={labels.ask}
          cancel={labels.cancel}
          open={isAsking}
          onOpenChange={(open) => !open && settle(false)}
          onConfirm={() => settle(true)}
        />
      )}
    </>
  );
}
