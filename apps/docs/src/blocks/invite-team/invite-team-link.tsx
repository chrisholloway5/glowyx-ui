"use client";

import {
  Button,
  CopyField,
  Field,
  FieldLabel,
  type FormResult,
  InlineMessage,
  SettingsPanel,
  SettingsPanelBody,
  SettingsPanelDescription,
  SettingsPanelHeader,
  type SettingsPanelProps,
  SettingsPanelTitle,
  useFormSubmit,
  useNow,
} from "glowyx-ui";
import { useEffect, useRef, useState } from "react";
import type { InviteActions } from "./invite-team";
import { Choice } from "./invite-team-choice";
import type { InviteLink, InviteRole, labels as ourLabels } from "./invite-team-data";
import { isFocusLost, offered, whyNot } from "./invite-team-state";

interface LinkPanelProps {
  link: InviteLink | null;
  onChange: (link: InviteLink | null) => void;
  actions: Pick<InviteActions, "makeLink" | "endLink">;
  roles: readonly InviteRole[];
  defaultRole: string;
  days: readonly number[];
  layout: SettingsPanelProps["layout"];
  isSample: boolean;
  labels: typeof ourLabels;
  Heading: "h2";
  locale: string;
  timeZone: string | undefined;
}

const breaks = "wrap-anywhere h-auto min-h-8 max-w-full whitespace-normal";

/** A link that lets anybody in who has it: off until somebody makes one, and off again with one press. */
export function LinkPanel({
  link,
  onChange,
  actions,
  roles,
  defaultRole,
  days,
  layout,
  isSample,
  labels,
  Heading,
  locale,
  timeZone,
}: LinkPanelProps) {
  const [chosen, setRole] = useState(defaultRole);
  const role = offered(roles, chosen, defaultRole);
  const [length, setLength] = useState(String(days[1] ?? days[0] ?? 7));
  const [said, setSaid] = useState("");
  const { submit, pending, message, reset } = useFormSubmit<"make" | "end", InviteLink | undefined>(
    async (what, options): Promise<FormResult<InviteLink | undefined>> => {
      const answer = await (what === "make"
        ? actions.makeLink({ role, days: Number(length) }, options)
        : actions.endLink(options));
      if (!answer || answer.ok || answer.canceled) return answer ?? { ok: true };
      return { ok: false, message: whyNot(answer, labels, labels.linkOffline) };
    },
    {
      offlineMessage: labels.linkOffline,
      onDone: (data, what) => {
        const made = what === "make" ? (data ?? null) : null;
        onChange(made);
        const news = what === "end" ? labels.linkEnded : made ? "" : labels.linkUnknown;
        setSaid(isSample ? labels.sample : news);
        setMoved((count) => count + 1);
      },
    },
  );
  // What was pressed has gone, and the title tells what is there now.
  const title = useRef<HTMLHeadingElement>(null);
  const [moved, setMoved] = useState(0);
  useEffect(() => {
    if (moved > 0 && isFocusLost()) title.current?.focus();
  }, [moved]);
  // `null` until the page is there: a server doesn't know the time of the person who looks.
  const now = useNow();
  const isOver = link !== null && now !== null && Date.parse(link.endsAt) <= now;
  const isFull = link !== null && link.used >= link.max;
  const press = (what: "make" | "end") => {
    setSaid("");
    reset();
    submit(what);
  };
  const nameOf = (id: string) => roles.find(({ value }) => value === id)?.label ?? id;

  return (
    <SettingsPanel layout={layout} id="invite-link">
      <SettingsPanelHeader>
        <SettingsPanelTitle render={<Heading />} ref={title} tabIndex={-1}>
          {labels.link}
        </SettingsPanelTitle>
        <SettingsPanelDescription suppressHydrationWarning>
          {link === null
            ? labels.linkText
            : isOver
              ? labels.linkOver
              : isFull
                ? labels.linkFull
                : labels.linkFacts(
                    nameOf(link.role),
                    new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone }).format(
                      new Date(link.endsAt),
                    ),
                    link.used,
                    link.max,
                  )}
        </SettingsPanelDescription>
      </SettingsPanelHeader>
      <SettingsPanelBody>
        {link === null ? (
          <div className="flex min-w-0 flex-wrap items-end gap-4">
            <Field name="linkRole" className="min-w-0 flex-[1_1_12rem]">
              <FieldLabel className="wrap-anywhere">{labels.linkRole}</FieldLabel>
              <Choice options={roles} value={role} onChange={setRole} />
            </Field>
            <Field name="linkDays" className="min-w-0 flex-[1_1_8rem]">
              <FieldLabel className="wrap-anywhere">{labels.linkEnds}</FieldLabel>
              <Choice
                options={days.map((count) => ({
                  value: String(count),
                  label: labels.days(count),
                }))}
                value={length}
                onChange={setLength}
              />
            </Field>
            <Button
              variant="outline"
              loading={pending}
              onClick={() => press("make")}
              className="wrap-anywhere h-auto min-h-10 max-w-full whitespace-normal"
            >
              {labels.makeLink}
            </Button>
          </div>
        ) : (
          <>
            {!isOver && !isFull && (
              <CopyField
                value={link.url}
                aria-label={labels.linkName}
                labels={{
                  copy: () => labels.copy,
                  copied: labels.copied,
                  refused: () => labels.copyFailed,
                }}
              />
            )}
            <Button
              variant="outline"
              size="sm"
              loading={pending}
              onClick={() => press("end")}
              className={`${breaks} self-start`}
            >
              {labels.endLink}
            </Button>
          </>
        )}
        <InlineMessage
          size="md"
          tone={message ? "error" : isSample ? "info" : "success"}
          toneLabel={message ? labels.error : undefined}
          live="polite"
        >
          {message ?? said}
        </InlineMessage>
      </SettingsPanelBody>
    </SettingsPanel>
  );
}
