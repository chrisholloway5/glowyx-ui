"use client";

import { Button, type FormResult, InlineMessage, secondsToWait, useFormSubmit } from "glowyx-ui";
import { type ReactNode, useState } from "react";
import type { labels as ourLabels } from "./settings-billing-data";

type Labels = typeof ourLabels;

interface Options {
  /** Aborted once nobody waits for the answer. */
  signal: AbortSignal;
}
/** What your server said. Nothing in return counts as a success. */
// biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing is a success
export type Answer<Data = never> = Promise<FormResult<Data> | void>;

const breaks = "wrap-anywhere h-auto min-h-8 max-w-full whitespace-normal";

/** Why it didn't work, in words. Only what came with none at all counts as no answer. */
const whyNot = (
  { message, errors, retryAfter }: Extract<FormResult, { ok: false }>,
  labels: Labels,
) =>
  message ||
  Object.values(errors ?? {})[0] ||
  (secondsToWait(retryAfter) === undefined ? labels.offline : labels.wait);

/** What was changed here counts until the page hands in something else, and is over then for good. */
export function useKept<Value>(given: Value) {
  const handed = JSON.stringify(given);
  const [kept, setKept] = useState<{ of: string; is?: Value }>({ of: handed });
  if (kept.of !== handed) setKept({ of: handed });
  return [
    kept.of === handed ? kept.is : undefined,
    (is: Value) => setKept(({ of }) => ({ of, is })),
  ] as const;
}

/** Does one thing on the server at a time, whichever button it was pressed with. */
export function useAct<Data = never>(
  run: (options: Options) => Answer<Data>,
  labels: Labels,
  onDone: (data: Data | undefined) => void,
) {
  const { submit, pending, message } = useFormSubmit<null, Data>(
    async (_, options) => {
      const answer = await run(options);
      if (!answer || answer.ok || answer.canceled) return answer;
      return { ok: false, message: whyNot(answer, labels) };
    },
    { offlineMessage: labels.offline, onDone },
  );
  return { act: () => submit(null), pending, message };
}

interface ActButtonProps {
  act: () => void;
  pending: boolean;
  /** What went wrong. */
  message?: string | null;
  /** What came of it. */
  said?: string;
  isMain?: boolean;
  isSample: boolean;
  labels: Labels;
  children: ReactNode;
}

/** A button that says beside itself what came of it. */
export function ActButton(props: ActButtonProps) {
  const { act, pending, message, said = "", isMain, isSample, labels, children } = props;
  return (
    <div className="flex min-w-0 max-w-full flex-col items-start gap-2">
      <Button
        variant={isMain ? "default" : "outline"}
        size="sm"
        loading={pending}
        onClick={act}
        className={breaks}
      >
        {children}
      </Button>
      <InlineMessage
        size="md"
        tone={message ? "error" : isSample ? "info" : "success"}
        toneLabel={message ? labels.error : undefined}
        live="polite"
      >
        {message ?? said}
      </InlineMessage>
    </div>
  );
}
