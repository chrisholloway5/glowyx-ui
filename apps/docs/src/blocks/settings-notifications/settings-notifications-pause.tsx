"use client";

import {
  Button,
  type FormResult,
  InlineMessage,
  SettingsPanel,
  SettingsPanelBody,
  SettingsPanelDescription,
  SettingsPanelHeader,
  SettingsPanelTitle,
  useDeadline,
  useFormSubmit,
} from "glowyx-ui";
import { useEffect, useRef, useState } from "react";
import type { NotificationActions } from "./settings-notifications";
import type { labels as ourLabels, pauses as ourPauses } from "./settings-notifications-data";
import { whyNot } from "./settings-notifications-known";

interface PausePanelProps {
  until: string | null;
  /** The time it is, for a page that stands still. */
  now: string | undefined;
  pauses: typeof ourPauses;
  actions: Pick<NotificationActions, "pause" | "goOn">;
  onChange: (until: string | null) => void;
  isSample: boolean;
  labels: typeof ourLabels;
  Heading: "h2";
  locale: string;
  timeZone: string | undefined;
}

/** Holds everything back for a while. Once it is over, the page says so without being loaded again. */
export function PausePanel({
  until,
  now,
  pauses,
  actions,
  onChange,
  isSample,
  labels,
  Heading,
  locale,
  timeZone,
}: PausePanelProps) {
  const title = useRef<HTMLHeadingElement>(null);
  const [said, setSaid] = useState<{ text: string }>();
  const end = until === null ? null : Date.parse(until);
  const { expired } = useDeadline(now === undefined ? end : null);
  const isPaused = end !== null && (now === undefined ? !expired : end > Date.parse(now));

  /** `null` goes on. */
  const { submit, pending, message, reset } = useFormSubmit<string | null, { until: string }>(
    async (id, options): Promise<FormResult<{ until: string }> | undefined> => {
      const answer = await (id === null ? actions.goOn(options) : actions.pause(id, options));
      if (!answer || answer.ok || answer.canceled) return answer ?? undefined;
      return { ok: false, message: whyNot(answer, labels, labels.offline) };
    },
    {
      offlineMessage: labels.offline,
      onDone: (data, id) => {
        const newEnd = id === null || !data?.until ? null : data.until;
        onChange(newEnd);
        // The title says until when. Without that, a pause that has begun would look like none.
        const news = id === null ? labels.wentOn : newEnd ? "" : labels.pausedUnknown;
        setSaid({ text: isSample ? labels.sample : news });
      },
    },
  );
  /** What was pressed, so that only this button shows that it is under way. */
  const [pressed, setPressed] = useState<string | null>(null);
  const press = (id: string | null) => {
    setSaid(undefined);
    reset();
    setPressed(id);
    submit(id);
  };
  // The button that was pressed is gone by then, unless somebody is elsewhere already.
  useEffect(() => {
    const { activeElement, body } = document;
    if (said && (!activeElement || activeElement === body)) title.current?.focus();
  }, [said]);

  const write = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone }).format(end ?? 0);
  const breaks = "wrap-anywhere h-auto min-h-8 max-w-full whitespace-normal";
  return (
    <SettingsPanel>
      <SettingsPanelHeader>
        <SettingsPanelTitle render={<Heading />} ref={title} tabIndex={-1}>
          {isPaused ? (
            <time dateTime={until ?? undefined} suppressHydrationWarning>
              {labels.paused(
                write({ weekday: "long", month: "long", day: "numeric" }),
                write({ hour: "numeric", minute: "2-digit" }),
              )}
            </time>
          ) : (
            labels.pause
          )}
        </SettingsPanelTitle>
        <SettingsPanelDescription>
          {isPaused ? labels.pausedText : labels.pauseText}
        </SettingsPanelDescription>
      </SettingsPanelHeader>
      <SettingsPanelBody>
        <div className="flex min-w-0 flex-wrap gap-2">
          {isPaused ? (
            <Button size="sm" loading={pending} onClick={() => press(null)} className={breaks}>
              {labels.goOn}
            </Button>
          ) : (
            pauses.map(({ id, label }) => (
              <Button
                key={id}
                variant="outline"
                size="sm"
                loading={pending && pressed === id}
                disabled={pending && pressed !== id}
                focusableWhenDisabled
                onClick={() => press(id)}
                className={breaks}
              >
                {label}
              </Button>
            ))
          )}
        </div>
        <InlineMessage
          size="md"
          tone={message ? "error" : isSample ? "info" : "success"}
          toneLabel={message ? labels.error : undefined}
          live="polite"
        >
          {message ?? said?.text}
        </InlineMessage>
      </SettingsPanelBody>
    </SettingsPanel>
  );
}
