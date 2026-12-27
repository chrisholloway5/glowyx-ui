"use client";

import { cn } from "cn";
import {
  cloneElement,
  createContext,
  type ForwardedRef,
  forwardRef,
  isValidElement,
  type ReactElement,
  type ReactNode,
  type SyntheticEvent,
  useContext,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { tabbableIn } from "../../lib/tabbable.js";
import { unwrapElement } from "../../lib/unwrap-element.js";
import { Button } from "./button.js";
import { Skeleton } from "./skeleton.js";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip.js";

/** `true` for yes. `false` or a text, which is the reason, for no. */
export type AccessAnswer = boolean | string;

export type AccessCheck = (can: string, on?: unknown) => AccessAnswer | Promise<AccessAnswer>;

interface Known {
  status: "pending" | "yes" | "no" | "failed";
  reason?: string | undefined;
}

/** The answers that are known, each asked once. */
function createStore(first: AccessCheck) {
  const known = new Map<string, Known>();
  const listeners = new Set<() => void>();
  let stamp = 0;
  let check = first;
  const store = {
    /** The check of this render. */
    use(next: AccessCheck) {
      check = next;
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    stamp: () => stamp,
    read(key: string, can: string, on: unknown): Known {
      const have = known.get(key);
      if (have) return have;
      const keep = (answer: Known) => {
        known.set(key, answer);
        return answer;
      };
      const from = (answer: AccessAnswer): Known =>
        answer === true
          ? { status: "yes" }
          : { status: "no", reason: answer === false ? undefined : answer };
      const later = (answer: Known) => {
        keep(answer);
        stamp += 1;
        for (const listener of listeners) listener();
      };
      try {
        const answer = check(can, on);
        if (typeof answer !== "object") return keep(from(answer));
        answer.then(
          (value) => later(from(value)),
          () => later({ status: "failed" }),
        );
        return keep({ status: "pending" });
      } catch {
        return keep({ status: "failed" });
      }
    },
    forget(keys: readonly string[]) {
      for (const key of keys) {
        if (known.get(key)?.status === "failed") known.delete(key);
      }
      stamp += 1;
      for (const listener of listeners) listener();
    },
  };
  return store;
}

const StoreContext = createContext<ReturnType<typeof createStore> | null>(null);

export interface AccessProviderProps {
  /** Answers whether somebody may. Its answers are kept: change `version` to ask again. */
  check: AccessCheck;
  /** Asks everything again when it changes, such as the id of who is signed in. Default none. */
  version?: string | number | undefined;
  children?: ReactNode | undefined;
}

/** Gives the gates below it the way to ask. */
export function AccessProvider({ check, version, children }: AccessProviderProps) {
  // biome-ignore lint/correctness/useExhaustiveDependencies: the check of now is given below
  const store = useMemo(() => createStore(check), [version]); // eslint-disable-line -- as above
  useIsomorphicLayoutEffect(() => store.use(check));
  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

/** What tells one thing from another: its id where it has one. */
function nameOf(on: unknown): string {
  const id = (on as { id?: unknown } | null | undefined)?.id;
  return String(JSON.stringify(id ?? on));
}

export interface Access {
  allowed: boolean;
  pending: boolean;
  reason?: string | undefined;
}

function useAnswers(can: readonly string[], on: unknown) {
  const store = useContext(StoreContext);
  if (!store) throw new Error("Glowyx UI: a gate on rights must stand inside an AccessProvider.");
  useSyncExternalStore(store.subscribe, store.stamp, store.stamp);
  const keys = can.map((each) => `${each} ${nameOf(on)}`);
  const answers = can.map((each, at) => store.read(keys[at] as string, each, on));
  return { answers, retry: () => store.forget(keys) };
}

function combine(answers: readonly Known[], need: "all" | "one"): Known {
  const yes = answers.filter((each) => each.status === "yes").length;
  if (need === "one" ? yes > 0 : yes === answers.length) return { status: "yes" };
  const refused = answers.find((each) => each.status === "no" || each.status === "failed");
  const pending = answers.some((each) => each.status === "pending");
  // With "all" one no is enough. With "one" the others may still say yes.
  return pending && (need === "one" || !refused) ? { status: "pending" } : (refused as Known);
}

/** Whether somebody may, for what an AccessGate can't draw. */
export function useAccess(can: string, on?: unknown): Access {
  const [answer] = useAnswers([can], on).answers as [Known];
  return {
    allowed: answer.status === "yes",
    pending: answer.status === "pending",
    reason: answer.reason,
  };
}

export interface AccessGateLabels {
  refused: string;
  failed: string;
  retry: string;
  ask: string;
  asked: string;
  askFailed: string;
  loading: string;
}

const defaultLabels: AccessGateLabels = {
  refused: "You can't do this",
  failed: "It couldn't be checked whether you can",
  retry: "Try again",
  ask: "Ask for access",
  asked: "Access was asked for",
  askFailed: "That didn't work",
  loading: "Checking your rights",
};

export interface AccessGateOwnProps {
  /** What is asked for, such as "invoice.delete". */
  can: string | readonly string[];
  /** The thing it is about. Its `id` tells it from others. Default none. */
  on?: unknown | undefined;
  /** Whether all of `can` are needed, or one is enough. Default `"all"`. */
  need?: "all" | "one" | undefined;
  /** What becomes of the part when the answer is no. Default `"hide"`. */
  refused?: "hide" | "disable" | "replace" | undefined;
  /** In place of the words with `refused="replace"`. Default none. */
  fallback?: ReactNode | undefined;
  /** While the answer is on its way. Default a skeleton. */
  pending?: ReactNode | undefined;
  /** Asks for the access. It shows a button with `refused="replace"`. Default none. */
  onAsk?: ((can: string | readonly string[]) => unknown) | undefined;
  /** The words, for another language. */
  labels?: Partial<AccessGateLabels> | undefined;
  children?: ReactNode | undefined;
}

export type AccessGateProps = Omit<PartProps<"span">, keyof AccessGateOwnProps> &
  AccessGateOwnProps;

/** Stops what would set the part off, before it hears of it. */
const stop = (event: SyntheticEvent) => {
  event.preventDefault();
  event.stopPropagation();
};
const KEYS = ["Enter", " ", "ArrowDown", "ArrowUp"];

function Disabled({
  child,
  reason,
  retry,
  words,
}: {
  child: ReactNode;
  reason: string;
  retry: (() => void) | undefined;
  words: AccessGateLabels;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const element = unwrapElement(child);
  if (!isValidElement(element)) return null;
  const off = cloneElement(element as ReactElement<Record<string, unknown>>, {
    "aria-disabled": true,
    "aria-describedby": id,
  });
  return (
    <>
      <span
        data-slot="access-gate-disabled"
        className="contents [&>*]:cursor-(--glowyx-cursor-disabled,not-allowed) [&>*]:opacity-50"
        onClickCapture={(event) => {
          stop(event);
          // A finger can't hover.
          setOpen(true);
        }}
        onMouseDownCapture={stop}
        onPointerDownCapture={stop}
        onKeyDownCapture={(event) => {
          if (KEYS.includes(event.key)) stop(event);
        }}
        onKeyUpCapture={(event) => {
          if (event.key === " ") stop(event);
        }}
      >
        <Tooltip open={open} onOpenChange={setOpen}>
          <TooltipTrigger render={off} closeOnClick={false} />
          <TooltipContent>{reason}</TooltipContent>
        </Tooltip>
      </span>
      <span id={id} data-slot="access-gate-reason" className="sr-only">
        {reason}
      </span>
      {retry && (
        <Button variant="link" size="sm" data-slot="access-gate-retry" onClick={retry}>
          {words.retry}
        </Button>
      )}
    </>
  );
}

/**
 * Shows, greys out or replaces a part of a page by the rights of whoever is signed in. It protects
 * nothing: what is hidden is in the app, and the server has to refuse.
 */
export const AccessGate = forwardRef<HTMLSpanElement, AccessGateProps>(function AccessGate(
  {
    can,
    on,
    need = "all",
    refused = "hide",
    fallback,
    pending,
    onAsk,
    labels,
    children,
    className,
    ...props
  },
  forwardedRef,
) {
  const words = { ...defaultLabels, ...labels };
  const asked = typeof can === "string" ? [can] : can;
  const { answers, retry } = useAnswers(asked, on);
  const { status, reason } = combine(answers, need);
  const root = useRef<HTMLSpanElement>(null);
  const ref = useMergedRefs(root, forwardedRef);
  const [sentFor, setSentFor] = useState<string | null>(null);
  const about = `${asked.join()} ${nameOf(on)}`;
  const action = useAsyncAction(async () => {
    await onAsk?.(can);
  });

  // A late answer to a question about something else says nothing.
  useIsomorphicLayoutEffect(
    () => () => {
      action.cancel();
      action.reset();
    },
    [about],
  );

  // What had the focus may be gone: what is here now takes it, else what follows.
  useFocusHandover(root, `${status} ${refused} ${!onAsk}`, () => {
    const box = root.current as HTMLSpanElement;
    const here =
      tabbableIn(box)[0] ?? box.querySelector<HTMLElement>("[data-slot=access-gate-instead]");
    if (here) return here;
    const all = tabbableIn(box.ownerDocument.body);
    const after = all.find(
      (element) => box.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING,
    );
    return after ?? all.at(-1);
  });

  const failed = status === "failed";
  const why = failed ? words.failed : (reason ?? words.refused);

  let content: ReactNode = null;
  if (status === "yes") content = children;
  else if (status === "pending") {
    content = pending ?? (
      <span data-slot="access-gate-pending" className="inline-block">
        <Skeleton className="h-9 w-28" />
        <span data-slot="access-gate-hidden-text" className="sr-only">
          {words.loading}
        </span>
      </span>
    );
  } else if (refused === "disable") {
    content = (
      <Disabled child={children} reason={why} retry={failed ? retry : undefined} words={words} />
    );
  } else if (refused === "replace") {
    content = (
      <span
        data-slot="access-gate-instead"
        tabIndex={-1}
        className="flex flex-col items-start gap-2 rounded-sm wrap-anywhere focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
      >
        {fallback ?? <span data-slot="access-gate-text">{why}</span>}
        {failed && (
          <Button variant="outline" size="sm" onClick={retry}>
            {words.retry}
          </Button>
        )}
        {!failed && onAsk && (
          <Button
            variant="outline"
            size="sm"
            loading={action.pending}
            disabled={sentFor === about}
            focusableWhenDisabled
            onClick={async () => {
              const result = await action.run();
              if (result.ok) setSentFor(about);
            }}
          >
            {words.ask}
          </Button>
        )}
        <span data-slot="access-gate-asked" role="status" className="text-muted-foreground text-sm">
          {sentFor === about ? words.asked : ""}
        </span>
        {action.error !== null && (
          <span data-slot="access-gate-failed" role="alert" className="text-destructive text-sm">
            {(action.error as Error).message || words.askFailed}
          </span>
        )}
      </span>
    );
  }

  return usePart(
    "span",
    "access-gate",
    cn("contents"),
    { className, ...props, children: content },
    ref as ForwardedRef<HTMLElement>,
    { "data-state": status },
  );
});
