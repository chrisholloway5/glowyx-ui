"use client";

import { type FormResult, secondsToWait, useFormSubmit } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";
import type { PlanActions } from "./settings-plans";
import type {
  ComingChange,
  labels as ourLabels,
  PlanChoice,
  PlanQuote,
} from "./settings-plans-data";

type Labels = typeof ourLabels;

/** After this long nobody waits for a sum any more. Asking for one again changes nothing. */
const LONGEST = 20_000;
/** From here on a payment says that it takes long. It is never given up. */
const SLOW = 8000;

export const isSame = (one: PlanChoice, other: PlanChoice) =>
  one.plan === other.plan && one.period === other.period && one.seats === other.seats;

/** Why it didn't work, in words. Only what came with none at all counts as no answer. */
const whyNot = (
  { message, errors, retryAfter }: Extract<FormResult, { ok: false }>,
  labels: Labels,
) =>
  message ||
  Object.values(errors ?? {})[0] ||
  (secondsToWait(retryAfter) === undefined ? labels.offline : labels.wait);

interface Has {
  current: PlanChoice;
  coming: ComingChange | null;
}
/** What is paid for: the choice and the sum as they stood on the button that was pressed. */
interface Order {
  choice: PlanChoice;
  quote: PlanQuote;
  /** What the sum was asked for. */
  question: string;
  /** What the page had said by then. */
  handed: string;
}

interface Options extends Has {
  people: number;
  actions: PlanActions;
  labels: Labels;
  onDone: (now: Has, order: Order) => void;
}

/** What somebody has and wants, the sum for that, and the one press that pays it. */
export function usePlanChange({ people, actions, labels, onDone, ...given }: Options) {
  // What was changed here counts until the page hands in something else, and is over then for good.
  const handed = JSON.stringify([given.current, given.coming]);
  const [kept, setKept] = useState({ of: handed, is: given as Has });
  /** A try that got no answer, until one comes, or the page says how it ended. */
  const [unsure, setUnsure] = useState<string>();
  if (kept.of !== handed) {
    setKept({ of: handed, is: given });
    setUnsure(undefined);
  }
  const { current, coming } = kept.of === handed ? kept.is : given;
  /** What goes on by itself when nobody does anything. */
  const standing = coming ?? current;

  /** Only what was chosen here: the rest is what the page says, also when that is something newer. */
  const [own, setOwn] = useState<Partial<PlanChoice>>({});
  const wanted: PlanChoice = {
    plan: own.plan ?? standing.plan,
    period: own.period ?? standing.period,
    seats: own.seats === undefined ? standing.seats : Math.max(own.seats, people),
  };
  // The sum depends on what one has, too.
  const asking = JSON.stringify([wanted, current, coming, people]);

  const [tries, setTries] = useState(0);
  const [asked, setAsked] = useState<{ of: string; tries: number; quote?: PlanQuote }>();
  /** The same for each try of one change, until your server has said yes or no to it. */
  const key = useRef<{ of: string; is: string }>(undefined);
  const [sent, setSent] = useState<Order>();

  const { submit, pending, message, reset } = useFormSubmit<Order, never>(
    async ({ choice, quote, question }, options) => {
      if (key.current?.of !== question) key.current = { of: question, is: crypto.randomUUID() };
      const { plan, period, seats } = choice;
      const order = { plan, period, seats, dueNow: quote.dueNow, key: key.current.is };
      setUnsure(question);
      const answer = await actions.change(order, options);
      setUnsure(undefined);
      // That try is over. The next one is a new one, and its sum may be another.
      key.current = undefined;
      if (!answer || answer.ok || answer.canceled) return answer;
      return { ok: false, message: whyNot(answer, labels) };
    },
    {
      offlineMessage: labels.offline,
      onDone: (_, order) => {
        const { startsAt } = order.quote;
        const now: Has =
          startsAt === "now"
            ? { current: order.choice, coming: null }
            : { current, coming: { ...order.choice, date: startsAt } };
        setKept({ of: handed, is: now });
        setOwn({});
        onDone(now, order);
      },
    },
  );

  // While one is under way it stays as it was pressed, whatever the page hands in.
  const order = pending ? sent : undefined;
  const choice = order?.choice ?? wanted;
  const isNothing = !order && isSame(choice, standing);
  const isReady = asked?.of === asking;
  const quote = order?.quote ?? (isReady ? asked.quote : undefined);

  const latest = useRef({ actions, wanted });
  useEffect(() => {
    latest.current = { actions, wanted };
  });
  useEffect(() => {
    if (isNothing || pending) return;
    const request = new AbortController();
    const { signal } = request;
    // Somebody who presses plus five times asks once.
    const start = setTimeout(async () => {
      try {
        const quote = await latest.current.actions.quote(latest.current.wanted, { signal });
        if (!signal.aborted) setAsked({ of: asking, tries, quote });
      } catch {
        if (!signal.aborted) setAsked({ of: asking, tries });
      }
    }, 300);
    const end = setTimeout(() => {
      request.abort();
      setAsked((last) =>
        last?.of === asking && last.tries === tries ? last : { of: asking, tries },
      );
    }, LONGEST);
    return () => {
      clearTimeout(start);
      clearTimeout(end);
      request.abort();
    };
  }, [asking, isNothing, pending, tries]);

  const [isSlow, setIsSlow] = useState(false);
  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => setIsSlow(true), SLOW);
    return () => {
      clearTimeout(timer);
      setIsSlow(false);
    };
  }, [pending]);

  return {
    current,
    coming,
    choice,
    isNothing,
    quote,
    /** No sum came. `isAsking` while it is asked for once more. */
    failed: !order && isReady && !asked.quote ? { isAsking: asked.tries !== tries } : null,
    askAgain: () => setTries((count) => count + 1),
    pending,
    isSlow,
    // What was said of a try is over, too, once the page knows more.
    message:
      (sent?.handed === handed ? message : null) ??
      (!pending && unsure !== undefined && unsure !== asking ? labels.unsure : null),
    choose: (change: Partial<PlanChoice>) => {
      if (pending) return;
      reset();
      // Back at what one has, nothing is chosen any more.
      setOwn(isSame({ ...choice, ...change }, standing) ? {} : { ...own, ...change });
    },
    pay: () => {
      if (!quote) return;
      const next = { choice, quote, question: asking, handed };
      setSent(next);
      submit(next);
    },
  };
}
