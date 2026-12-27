"use client";

import {
  Badge,
  Button,
  CopyButton,
  type FormResult,
  formatRelativeTime,
  InlineMessage,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  secondsToWait,
  useFormSubmit,
} from "glowyx-ui";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { MemberActions } from "./settings-members";
import type { Invitation, JoinRequest, labels as ourLabels } from "./settings-members-data";
import { Email, Picture, usePeople } from "./settings-members-person";
import { manages, rolesFor } from "./settings-members-rules";

const breaks = "wrap-anywhere h-auto min-h-8 max-w-full whitespace-normal";

interface RowsProps<One> {
  label: string;
  empty: ReactNode;
  rows: readonly One[];
  /** What was done last. */
  said: string;
  tone: "info" | "success";
  children: (row: One, onGone: () => void) => ReactNode;
}

/** A list whose rows go once they are dealt with. The focus then goes to the next one. */
export function Rows<One extends { id: string }>(props: RowsProps<One>) {
  const { label, empty, rows, said, tone, children } = props;
  const box = useRef<HTMLDivElement>(null);
  const [next, setNext] = useState<{ id: string | undefined }>();
  useEffect(() => {
    if (!next) return;
    const { activeElement, body } = document;
    // Somebody may be at another button by the time the answer is there, and press Enter just then.
    if (activeElement && activeElement !== body) return;
    const all = [...(box.current?.querySelectorAll<HTMLElement>("[data-row]") ?? [])];
    const row = all.find(({ dataset }) => dataset.row === next.id);
    (row?.querySelector<HTMLElement>("button") ?? box.current)?.focus();
  }, [next]);
  return (
    <div
      ref={box}
      tabIndex={-1}
      className="flex min-w-0 flex-col gap-4 rounded-sm focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4"
    >
      {rows.length === 0 ? (
        <p className="py-2 text-muted-foreground text-sm">{empty}</p>
      ) : (
        <ul
          aria-label={label}
          className="@container/rows flex min-w-0 flex-col divide-y divide-border"
        >
          {rows.map((row, at) => (
            <li
              key={row.id}
              data-row={row.id}
              className="flex min-w-0 flex-col gap-3 py-4 first:pt-1"
            >
              {children(row, () => setNext({ id: (rows[at + 1] ?? rows[at - 1])?.id }))}
            </li>
          ))}
        </ul>
      )}
      <InlineMessage size="md" tone={tone} live="polite">
        {said}
      </InlineMessage>
    </div>
  );
}

const line =
  "flex min-w-0 flex-col items-start gap-3 text-sm @md/rows:flex-row @md/rows:items-center";

interface InvitedRowProps {
  invitation: Invitation;
  actions: Pick<MemberActions, "sendAgain" | "withdraw">;
  onSent: (expiresAt: string | undefined) => void;
  onWithdrawn: () => void;
}

export function InvitedRow({ invitation, actions, onSent, onWithdrawn }: InvitedRowProps) {
  const people = usePeople();
  const { labels, locale, timeZone, now, roles } = people;
  const { id, email, invitedBy, expiresAt, link } = invitation;
  const [isSent, setIsSent] = useState(false);
  const { submit, pending, values, message } = useAction<
    "again" | "withdraw",
    { expiresAt?: string }
  >(
    (what, options) => (what === "again" ? actions.sendAgain : actions.withdraw)(id, options),
    (data, what) => {
      if (what === "withdraw") return onWithdrawn();
      setIsSent(true);
      onSent(data?.expiresAt);
    },
  );
  const isOver = !isSent && Date.parse(expiresAt) <= now;
  const day = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone });
  return (
    <>
      <div className={line}>
        <div className="flex min-w-0 max-w-full flex-col gap-0.5 @md/rows:flex-1">
          <p className="font-medium">
            <Email>{email}</Email>
          </p>
          <p className="text-muted-foreground">
            {roles.find((role) => role.id === invitation.role)?.name} · {labels.by(invitedBy)}
          </p>
          {isOver ? (
            <Badge
              variant="warning"
              className="wrap-anywhere mt-1 h-auto max-w-full whitespace-normal"
            >
              {labels.expired(day.format(new Date(expiresAt)))}
            </Badge>
          ) : (
            <p className="text-muted-foreground" suppressHydrationWarning>
              {Date.parse(expiresAt) <= now
                ? labels.sentNow
                : labels.expires(formatRelativeTime(expiresAt, { now, locale, timeZone }))}
            </p>
          )}
        </div>
        {manages(people) && (
          <div className="flex min-w-0 max-w-full flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              loading={pending && values === "again"}
              aria-label={labels.sendAgainTo(email)}
              onClick={() => submit("again")}
              className={breaks}
            >
              {labels.sendAgain}
            </Button>
            {link && !isOver && (
              <CopyButton
                value={link}
                label={labels.copyLinkOf(email)}
                copiedLabel={labels.copied}
                errorLabel={labels.notCopied}
                shape="link"
                size="sm"
                variant="outline"
              />
            )}
            <Button
              variant="ghost"
              size="sm"
              loading={pending && values === "withdraw"}
              aria-label={labels.withdrawOf(email)}
              onClick={() => submit("withdraw")}
              className={breaks}
            >
              {labels.withdraw}
            </Button>
          </div>
        )}
      </div>
      <Problem>{message}</Problem>
    </>
  );
}

interface RequestRowProps {
  request: JoinRequest;
  firstRole: string;
  answer: MemberActions["answer"];
  /** `role` is `null` when they were declined. */
  onAnswered: (role: string | null, data: RequestAnswer | undefined) => void;
}

/** Why it didn't work, in words. Only what came with none at all counts as no answer. */
export const whyNot = (
  { message, errors, retryAfter }: Extract<FormResult, { ok: false }>,
  labels: Pick<typeof ourLabels, "offline" | "wait">,
) =>
  message ||
  Object.values(errors ?? {})[0] ||
  (secondsToWait(retryAfter) === undefined ? labels.offline : labels.wait);

/** What the server says to an answer. */
export interface RequestAnswer {
  /** Another admin was faster: their name, and whether they have let them in. */
  answeredBy?: string;
  isLetIn?: boolean;
}

export function RequestRow({ request, firstRole, answer, onAnswered }: RequestRowProps) {
  const people = usePeople();
  const { labels, locale, timeZone, now } = people;
  const { id, name, email, askedAt, note } = request;
  const options = rolesFor(people);
  const [chosen, setRole] = useState(firstRole);
  // Nobody gives a role above their own, and the first one may be one of those: then the least.
  const role = options.some(({ id }) => id === chosen)
    ? chosen
    : ([...options].sort((one, other) => one.rank - other.rank)[0]?.id ?? chosen);
  const { submit, pending, values, message } = useAction<{ role: string | null }, RequestAnswer>(
    ({ role }, options) => answer({ id, role }, options),
    (data, { role }) => onAnswered(role, data),
  );
  return (
    <>
      <div className="flex min-w-0 items-start gap-3 text-sm">
        <Picture {...request} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="font-medium">{name}</p>
          <p className="text-muted-foreground">
            <Email>{email}</Email>
          </p>
          <p className="text-muted-foreground" suppressHydrationWarning>
            {labels.asked(formatRelativeTime(askedAt, { now, locale, timeZone }))}
          </p>
          {note && <p className="mt-1 text-pretty">{note}</p>}
        </div>
      </div>
      {options.length > 0 && (
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Select
            items={options.map(({ id, name }) => ({ value: id, label: name }))}
            value={role}
            onValueChange={(next: string | null) => next !== null && setRole(next)}
          >
            <SelectTrigger size="sm" aria-label={labels.roleFor(name)} className="w-40 max-w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {options.map(({ id, name }) => (
                <SelectItem key={id} value={id}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            size="sm"
            loading={pending && values?.role !== null}
            aria-label={labels.letInOf(name)}
            onClick={() => submit({ role })}
            className={breaks}
          >
            {labels.letIn}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            loading={pending && values?.role === null}
            aria-label={labels.declineOf(name)}
            onClick={() => submit({ role: null })}
            className={breaks}
          >
            {labels.decline}
          </Button>
        </div>
      )}
      <Problem>{message}</Problem>
    </>
  );
}

/** Sends one thing at a time, and knows which one that is. */
function useAction<Values, Data>(
  send: (
    values: Values,
    options: { signal: AbortSignal },
    // biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing is a success
  ) => Promise<FormResult<Data> | void>,
  onDone: (data: Data | undefined, values: Values) => void,
) {
  const { labels } = usePeople();
  const [values, setValues] = useState<Values>();
  const form = useFormSubmit<Values, Data>(
    async (values, options) => {
      const answer = await send(values, options);
      if (!answer || answer.ok || answer.canceled) return answer;
      return { ok: false, message: whyNot(answer, labels) };
    },
    { offlineMessage: labels.offline, onDone },
  );
  return {
    ...form,
    values,
    submit: (next: Values) => {
      if (form.pending) return;
      setValues(next);
      form.submit(next);
    },
  };
}

function Problem({ children }: { children: ReactNode }) {
  const { labels } = usePeople();
  return (
    <InlineMessage size="md" tone="error" toneLabel={labels.error} live="assertive">
      {children}
    </InlineMessage>
  );
}
