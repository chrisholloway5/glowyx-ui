"use client";

import { cn } from "cn";
import {
  addressField,
  CheckboxCard,
  CheckboxGroup,
  ChoiceCardDescription,
  ChoiceCardMeta,
  ChoiceCardTitle,
  Fieldset,
  FieldsetLegend,
  formatDate,
  Link,
  SignupForm,
  type SignupFormSubscribe,
  StatusButton,
  useAddressState,
} from "glowyx-ui";
import { type ReactNode, useId, useRef, useState } from "react";
import { type Letter, labels as ourLabels, letters as ourLetters } from "./newsletter-topics-data";

/**
 * Stands in for your server, and sends nothing. Put your own request here: `topics` holds the ids of the letters.
 * Return nothing when all is done, `{ confirm: true }` when a link in a mail comes first, and `{ error }` with a
 * sentence for people. Then take `sample` out of the labels.
 */
const subscribe: SignupFormSubscribe = async () => {
  await new Promise((done) => setTimeout(done, 900));
  return { confirm: true };
};

/** The same for somebody whose letters are known. An empty list stops all of them. Throw when it didn't work. */
const save: (letters: readonly string[]) => Promise<void> = async () => {
  await new Promise((done) => setTimeout(done, 700));
};

const fields = { letter: addressField.text() };
const month = Array.from({ length: 28 }, (_, day) => day);

export interface NewsletterTopicsChoiceProps {
  /** Your own. The default ones aren't sent by the server, or the page would hold all of them twice. */
  letters: readonly Letter[] | undefined;
  chosen: readonly string[] | undefined;
  email: string | undefined;
  note: ReactNode;
  privacyHref: string | undefined;
  action: string | undefined;
  locale: string;
  labels: Partial<typeof ourLabels> | undefined;
  onSubscribe?: SignupFormSubscribe;
  onSave?: typeof save;
}

/** The letters, the month that they make, and where they go. */
export function NewsletterTopicsChoice({
  letters = ourLetters,
  chosen,
  email,
  note,
  privacyHref,
  action,
  locale,
  labels: ownLabels,
  onSubscribe = subscribe,
  onSave = save,
}: NewsletterTopicsChoiceProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const own = useId();
  const list = useRef<HTMLDivElement>(null);
  const [address] = useAddressState(fields);
  const [picked, setPicked] = useState(chosen);
  const [isMissing, setIsMissing] = useState(false);
  /** The address that was sent, and how often the form began anew: another choice is another request. */
  const [sent, setSent] = useState({ email: "", isSent: false, round: 0 });
  const [saving, setSaving] = useState<
    "idle" | "saving" | "stopping" | "saved" | "stopped" | "failed"
  >("idle");
  const isSaving = saving === "saving" || saving === "stopping";
  /** The last request. An answer to one before it is about another choice. */
  const request = useRef(0);

  const open = letters.filter(({ closed }) => !closed);
  const asked = address.letter.split(",");
  const ids = picked ?? open.filter(({ id }) => asked.includes(id)).map(({ id }) => id);
  const mine = letters.filter(({ id }) => ids.includes(id));
  const mails = mine.reduce((sum, { days }) => sum + days.length, 0);
  const besides = mine.flatMap(({ besides: words }) => words ?? []);
  const isManaging = email !== undefined;

  const choose = (next: readonly string[]) => {
    setPicked(next);
    setIsMissing(false);
    setSaving("idle");
    request.current++;
    // Also while the request runs, whose answer would be about the choice before.
    if (sent.isSent) setSent({ ...sent, isSent: false, round: sent.round + 1 });
  };
  const send = async (next: readonly string[]) => {
    if (isSaving) return;
    const own = ++request.current;
    setSaving(next === ids ? "saving" : "stopping");
    try {
      await onSave(next);
      if (own !== request.current) return;
      setPicked(next);
      setSaving(next.length > 0 ? "saved" : "stopped");
    } catch (error) {
      console.error(error);
      if (own === request.current) setSaving("failed");
    }
  };

  return (
    // No grid on a phone: the sum sticks to the foot of the window for as long as the letters pass.
    <div className="flex flex-col gap-y-6 @5xl:grid @5xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] @5xl:grid-rows-[auto_1fr] @5xl:gap-x-20">
      <div ref={list} className="min-w-0 @5xl:row-span-2">
        <Fieldset
          render={<CheckboxGroup value={[...ids]} onValueChange={(next) => choose(next)} />}
          aria-describedby={isMissing ? `${own}-missing` : undefined}
          className="flex flex-col gap-0 [--glowyx-choice-card-radius:0px]"
        >
          <FieldsetLegend className="mb-3 scroll-mt-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))+1rem)] text-base">
            {labels.legend}
          </FieldsetLegend>
          {isMissing && (
            <p id={`${own}-missing`} role="alert" className="mb-3 text-destructive text-sm">
              {labels.choose}
            </p>
          )}
          {letters.map(({ id, name, text, rhythm, last, closed }) => (
            <CheckboxCard
              key={id}
              value={id}
              // Who has it already can still take it away.
              disabled={closed !== undefined && !chosen?.includes(id)}
              // The focus is on the box at its top, and all of the letter has to clear the sum below.
              className="border-x-0 border-t-0 first-of-type:border-t @max-5xl:[&_a]:scroll-mb-40 @max-5xl:[&>[data-slot=choice-card-control]]:scroll-mb-48"
            >
              <ChoiceCardTitle>
                {name}
                <span className="block font-normal text-muted-foreground text-sm">
                  <span className="sr-only">, </span>
                  {rhythm}
                </span>
              </ChoiceCardTitle>
              <ChoiceCardDescription>{closed ?? text}</ChoiceCardDescription>
              {last && (
                <ChoiceCardMeta
                  interactive
                  // Beside the words only where they keep enough room.
                  className="min-w-0 font-normal text-sm @max-xl:col-start-3 @max-xl:row-start-3 @max-xl:row-end-4 @max-xl:ms-0 @max-xl:mt-1.5 @max-xl:justify-self-start @max-xl:text-start"
                >
                  <Link href={last.href} className="wrap-anywhere">
                    {last.label}
                  </Link>
                </ChoiceCardMeta>
              )}
            </CheckboxCard>
          ))}
        </Fieldset>
      </div>

      <p
        role="status"
        className={cn(
          "bg-(--glowyx-section-ground,var(--background)) py-3 text-pretty font-medium tabular-nums @5xl:border-foreground @5xl:border-t-2",
          mine.length > 0 &&
            "@max-5xl:z-10 @max-5xl:border-foreground @max-5xl:border-t-2 @max-5xl:pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] @max-5xl:[@media(min-height:30rem)]:sticky @max-5xl:[@media(min-height:30rem)]:bottom-(--glowyx-inset-bottom,0px)",
        )}
      >
        {mine.length === 0 ? labels.nothing : labels.sum(mine.length, mails, besides)}
      </p>

      <div className="min-w-0 max-w-lg">
        {/* What the sentence above says, as a picture. */}
        <div aria-hidden="true" className="mb-8 grid grid-cols-7 gap-1.5 text-center text-xs">
          {month.slice(0, 7).map((day) => (
            <span key={day} className="text-muted-foreground">
              {/* 1 January 2024 was a Monday. */}
              {formatDate(`2024-01-0${day + 1}`, { locale, parts: { weekday: "narrow" } })}
            </span>
          ))}
          {month.map((day) => {
            const many = mine.filter(({ days }) => days.includes(day)).length;
            return (
              <span
                key={day}
                data-mails={many}
                className={cn(
                  "flex h-8 items-center justify-center rounded-md bg-muted font-medium text-primary-foreground tabular-nums transition-colors duration-150 forced-color-adjust-none motion-reduce:transition-none forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
                  many > 0 &&
                    "bg-primary forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]",
                )}
              >
                {many > 1 && many}
              </span>
            );
          })}
        </div>

        {isManaging ? (
          <div className="flex flex-col items-start gap-4">
            <p className="max-w-full wrap-anywhere">
              {labels.managing(<strong className="font-medium">{email}</strong>)}
            </p>
            <div className="flex max-w-full flex-wrap gap-3">
              <StatusButton
                status={saving === "saving" ? "pending" : "idle"}
                onClick={() => send(ids)}
              >
                {labels.save}
              </StatusButton>
              <StatusButton
                variant="outline"
                status={saving === "stopping" ? "pending" : "idle"}
                onClick={() => send([])}
              >
                {labels.stop}
              </StatusButton>
            </div>
            <div className="grid min-h-5 max-w-full text-sm *:col-start-1 *:row-start-1">
              <p role="status">
                {saving === "saved" && `${labels.saved} ${labels.sample}`}
                {saving === "stopped" && `${labels.stopped} ${labels.sample}`}
              </p>
              <p role="alert" className="text-destructive forced-colors:font-semibold">
                {saving === "failed" && labels.notSaved}
              </p>
            </div>
          </div>
        ) : (
          <SignupForm
            key={sent.round}
            size="lg"
            action={action}
            note={note}
            privacyHref={privacyHref}
            onSubmitCapture={(event) => {
              if (ids.length > 0) return;
              // What is missing isn't the address, so the form doesn't get to look at it.
              event.preventDefault();
              event.stopPropagation();
              setIsMissing(true);
              const at = (part: string) => list.current?.querySelector<HTMLElement>(part);
              at("[role=checkbox]:not([data-disabled])")?.focus({ preventScroll: true });
              // The question has to be in sight, and what is said below it: the first box alone isn't enough.
              at("legend, [data-slot=fieldset-legend]")?.scrollIntoView({ block: "nearest" });
            }}
            defaultState={{ email: sent.email }}
            onSubscribe={async (values, details) => {
              const mark = (isSent: boolean) =>
                setSent(({ round }) => ({ email: values.email, isSent, round }));
              mark(true);
              try {
                const answer = await onSubscribe({ ...values, topics: [...ids] }, details);
                if (typeof answer?.error === "string" && !details.signal.aborted) mark(false);
                return answer;
              } catch (error) {
                if (!details.signal.aborted) mark(false);
                throw error;
              }
            }}
            label={labels.email}
            placeholder={labels.example}
            buttonLabel={labels.subscribe}
            labels={{
              empty: labels.empty,
              invalid: labels.invalid,
              failed: labels.failed,
              confirm: (to) => (
                <>
                  {labels.confirm(to)}{" "}
                  <span className="block text-muted-foreground text-xs/4">{labels.sample}</span>
                </>
              ),
              done: labels.done,
              wrong: labels.wrong,
              edit: labels.edit,
              privacy: labels.privacy,
            }}
          />
        )}
      </div>
    </div>
  );
}
