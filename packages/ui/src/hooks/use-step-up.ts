"use client";

import {
  type ComponentType,
  createContext,
  createElement,
  type ReactElement,
  type ReactNode,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { FormResult } from "./use-form-submit.js";

/** A way to show who one is. */
export type StepUpMethod = "password" | "passkey" | "code" | "provider";

/** Who has to confirm it, for the dialog to show. */
export interface StepUpAccount {
  name?: string | undefined;
  email?: string | undefined;
  /** The address of a picture. */
  image?: string | undefined;
}

type Verify = (method: StepUpMethod, value?: string) => Promise<FormResult>;

/** What the dialog of a StepUpProvider gets. */
export interface ConfirmIdentityProps {
  open: boolean;
  /** Closing it calls the action off. */
  onOpenChange: (open: boolean) => void;
  /** What happens next, in words that follow "to": "delete the key Backup script". */
  action: string | undefined;
  /** The ways this account has, the one to offer first at the start. */
  methods: readonly StepUpMethod[];
  account: StepUpAccount | undefined;
  /**
   * Sends the proof to your server: the password, the code, or a passkey's answer as JSON. After a
   * success the dialog closes by itself and the action goes on; anything else is for the dialog to show.
   */
  verify: Verify;
}

export interface StepUpProviderProps {
  /** The ways this account has to confirm it, the one to offer first at the start. */
  methods: readonly StepUpMethod[];
  /** Asks your server whether the password, the code or the passkey's answer is right. */
  verify: Verify;
  /** Who is signed in, for the dialog to show. */
  account?: StepUpAccount | undefined;
  /** The dialog that asks. One made with `lazy` is loaded when it is needed. */
  dialog: ComponentType<ConfirmIdentityProps>;
  /**
   * The message when the server refuses again right after a confirmation. Default `"The server still
   * wants to know that it's you. Nothing was changed. Try again in a moment."`
   */
  refusedMessage?: string | undefined;
  children?: ReactNode | undefined;
}

/**
 * Runs an action that answers with a FormResult. When the server wants to know first who is there, it
 * asks, and runs the action once more. An action that nobody confirmed gives `canceled`.
 */
export type Protect = <Data = unknown>(
  // biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing is a success
  run: () => Promise<FormResult<Data> | void>,
  options?: {
    /** What it does, for the dialog, in words that follow "to": "delete the key Backup script". */
    action?: string | undefined;
  },
) => Promise<FormResult<Data>>;

const REFUSED =
  "The server still wants to know that it's you. Nothing was changed. Try again in a moment.";

const ProtectContext = createContext<Protect | null>(null);

/** The focused element, also inside a shadow root. */
function focused(): Element | null {
  let element = document.activeElement;
  while (element?.shadowRoot?.activeElement) element = element.shadowRoot.activeElement;
  return element === document.body ? null : element;
}

/**
 * The control that was used just now. Safari gives a pressed button no focus, so the event says it.
 * An item goes with its menu: the control is the one that opened the menu.
 */
function starter(): Element | null {
  const pressed = window.event?.target;
  let element =
    focused() ??
    (pressed instanceof Element ? pressed.closest("a,button,input,select,[tabindex]") : null);
  const seen = new Set<Element>();
  while (element && !seen.has(element)) {
    seen.add(element);
    const menu = element.closest("[role=menu]");
    if (!menu) break;
    const trigger = menu.getAttribute("aria-labelledby");
    element = trigger
      ? (menu.getRootNode() as Document | ShadowRoot).getElementById(trigger)
      : null;
  }
  return element;
}

/** Puts the focus where the dialog should give it back to: it remembers what had it when it opened. */
function focusStarter(control: Element | null) {
  const now = focused();
  if (now && !now.closest("[role=menu]")) return;
  if (control?.isConnected) (control as HTMLElement).focus({ preventScroll: true });
}

/** One question. Every action that needs the answer waits for the same one. */
interface Question {
  key: number;
  action: string | undefined;
  open: boolean;
  answer: Promise<boolean>;
  settle: (confirmed: boolean) => void;
}

/** Starts closed, so that the dialog opens with its animation. */
function Asked({
  dialog,
  open,
  ...props
}: ConfirmIdentityProps & { dialog: StepUpProviderProps["dialog"] }): ReactElement {
  const [started, setStarted] = useState(false);
  // eslint-disable-next-line -- only an effect knows it
  useEffect(() => setStarted(true), []);
  return createElement(dialog, { ...props, open: started && open });
}

/**
 * Asks "is it still you?" for every `useStepUp` inside it, in the dialog you give it. Put one around
 * your settings, or around the app. The server decides when to ask; nothing here protects anything.
 */
export function StepUpProvider({
  methods,
  verify,
  account,
  dialog,
  refusedMessage = REFUSED,
  children,
}: StepUpProviderProps): ReactElement {
  const [question, setQuestion] = useState<Question | null>(null);
  /** The question on the screen. In a ref, since two answers can come before React renders. */
  const asking = useRef<Question | null>(null);
  const lastKey = useRef(0);
  /** How often somebody has confirmed it here. */
  const confirmed = useRef(0);
  const refused = useRef(refusedMessage);
  useEffect(() => {
    refused.current = refusedMessage;
  }, [refusedMessage]);

  const finish = useCallback((asked: Question | null, yes: boolean) => {
    if (!asked || asking.current !== asked) return;
    asking.current = null;
    if (yes) confirmed.current += 1;
    setQuestion({ ...asked, open: false });
    asked.settle(yes);
  }, []);

  // Nobody can answer any more, and no action may wait for ever.
  useEffect(() => () => finish(asking.current, false), [finish]);

  const ask = useCallback((action: string | undefined, control: Element | null) => {
    if (asking.current) return asking.current.answer;
    let settle: Question["settle"] = () => {};
    const answer = new Promise<boolean>((resolve) => {
      settle = resolve;
    });
    focusStarter(control);
    lastKey.current += 1;
    asking.current = { key: lastKey.current, action, open: true, answer, settle };
    setQuestion(asking.current);
    return answer;
  }, []);

  const protect = useCallback<Protect>(
    async (run, { action } = {}) => {
      const control = starter();
      const before = confirmed.current;
      const first = (await run()) ?? { ok: true };
      if (first.ok || !first.stepUp) return first;
      // Somebody may have confirmed it for another action while this one was on its way.
      if (confirmed.current === before && !(await ask(action, control))) {
        return { ok: false, canceled: true };
      }
      const second = (await run()) ?? { ok: true };
      if (second.ok || !second.stepUp) return second;
      return { ...second, stepUp: undefined, message: second.message || refused.current };
    },
    [ask],
  );

  return createElement(
    ProtectContext.Provider,
    // eslint-disable-next-line -- it wants what an earlier render or an event left there
    { value: protect },
    children,
    question &&
      // A dialog that is still loading must not hide the page behind a fallback of the app's.
      createElement(
        Suspense,
        { fallback: null },
        // eslint-disable-next-line -- it wants what an earlier render or an event left there
        createElement(Asked, {
          // Another question starts anew: a password typed for the last one is gone.
          key: question.key,
          dialog,
          open: question.open,
          onOpenChange: (open) => {
            if (!open && asking.current?.key === question.key) finish(asking.current, false);
          },
          action: question.action,
          methods,
          account,
          verify: async (method, value) => {
            const result = await verify(method, value);
            if (result.ok && asking.current?.key === question.key) finish(asking.current, true);
            return result;
          },
        }),
      ),
  );
}

/**
 * Gives `protect`, which runs a sensitive action, asks who is there if the server wants it, and then
 * runs it again. It needs a StepUpProvider around it.
 */
export function useStepUp(): Protect {
  const protect = useContext(ProtectContext);
  if (!protect) throw new Error("useStepUp needs a <StepUpProvider> around it.");
  return protect;
}
