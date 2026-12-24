"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  type AuthenticationResponseJSON,
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON,
  type RegistrationResponseJSON,
  readCreationOptions,
  readRequestOptions,
  writeCredential,
} from "../lib/passkey-json.js";
import type { FormResult } from "./use-form-submit.js";
import { useStableCallback } from "./use-stable-callback.js";

export type PasskeyAction = "sign-in" | "create";

/**
 * What the browser can do. `"unknown"` on a server and until it has been asked, `"none"`: nothing,
 * `"basic"`: passkeys on a phone or a security key, `"platform"`: also on this device,
 * `"suggestions"`: also among the suggestions of the address field.
 */
export type PasskeySupport = "unknown" | "none" | "basic" | "platform" | "suggestions";

export interface PasskeyFailure {
  /**
   * `"canceled"`: the window was closed, or there was no passkey: browsers don't say which.
   * `"timeout"`: nobody answered. `"exists"`: this device has one for the account. `"unsupported"`: the
   * browser or the device can't. `"insecure"`: not on this address. `"refused"`: your server said no.
   * `"unknown"`: all else, such as no connection.
   */
  kind: "canceled" | "timeout" | "exists" | "unsupported" | "insecure" | "refused" | "unknown";
  /** A sentence to show: your server's for a refusal, else the one from `labels`. */
  message: string;
}

/** The sentence for each kind of failure, or a function that gets what was tried. */
export type PasskeyLabels = Record<
  PasskeyFailure["kind"],
  string | ((action: PasskeyAction) => string)
>;

export interface UsePasskeyOptions {
  /** Gets the options for signing in from your server, with a fresh challenge. `signIn` needs it. */
  getSignInOptions?:
    | ((signal: AbortSignal) => Promise<PublicKeyCredentialRequestOptionsJSON>)
    | undefined;
  /** Gets the options for a new passkey from your server, with a fresh challenge. `create` needs it. */
  getCreateOptions?:
    | ((signal: AbortSignal) => Promise<PublicKeyCredentialCreationOptionsJSON>)
    | undefined;
  /**
   * Sends the passkey's answer to your server, which has to check it. Nothing in return counts as a
   * success. What it throws becomes a failure of the kind `"unknown"`.
   */
  onCredential: (
    credential: AuthenticationResponseJSON | RegistrationResponseJSON,
    action: PasskeyAction,
    // biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing is a success
  ) => Promise<FormResult | void>;
  /**
   * Also offers passkeys among the suggestions of the address field, which needs
   * `autoComplete="username webauthn"`. Default `false`.
   */
  suggest?: boolean | undefined;
  /**
   * The domain your passkeys are for, for `forget`. Default: the one in the last options, else the
   * page's own.
   */
  rpId?: string | undefined;
  /** Other sentences for the failures, such as translated ones. */
  labels?: { [Kind in keyof PasskeyLabels]?: PasskeyLabels[Kind] | undefined } | undefined;
  /**
   * Called with an error that isn't the person's doing: no network, a wrong domain, a mistake in the
   * code. Without it, the error goes to the console.
   */
  onError?: ((error: unknown) => void) | undefined;
}

/** What TypeScript 5 doesn't know of a browser. */
interface Signals {
  signalUnknownCredential?:
    | ((options: { rpId: string; credentialId: string }) => Promise<void>)
    | undefined;
}

export interface UsePasskeyReturn {
  /** What this browser can do. `"unknown"` on a server and until it has been asked. */
  support: PasskeySupport;
  /** Opens the browser's window to sign in. Call it in a press. Does nothing while `pending`. */
  signIn: () => void;
  /** Opens the browser's window to make a passkey. Call it in a press. Does nothing while `pending`. */
  create: () => void;
  /**
   * Tells the browser that your server doesn't know this passkey any more, so that it isn't offered
   * again. Resolves with `false` where the browser can't be told.
   */
  forget: (credentialId: string) => Promise<boolean>;
  /** `true` from the press until your server has answered. For Button's `loading`. */
  pending: boolean;
  /** Why the last try led to nothing. `null` without one, and while `pending`. */
  failure: PasskeyFailure | null;
}

const english: PasskeyLabels = {
  canceled: (action) =>
    action === "create"
      ? "No passkey was made. You can try again."
      : "No passkey was used. Try again, or sign in another way.",
  timeout: (action) =>
    action === "create"
      ? "That took too long, and no passkey was made. You can try again."
      : "That took too long, and no passkey was used. Try again, or sign in another way.",
  exists: "This device already has a passkey for your account.",
  unsupported: "Passkeys don't work in this browser or on this device.",
  insecure: "Passkeys don't work on this address.",
  refused: (action) =>
    action === "create"
      ? "The passkey couldn't be saved. Try again."
      : "This passkey wasn't accepted. Try another one, or sign in another way.",
  unknown: "That didn't work. Check your connection and try again.",
};

/** The browser's names for what went wrong. */
const kinds: Record<string, PasskeyFailure["kind"]> = {
  // For a closed window, one that ran out of time and no passkey alike.
  NotAllowedError: "canceled",
  AbortError: "canceled",
  TimeoutError: "timeout",
  InvalidStateError: "exists",
  NotSupportedError: "unsupported",
  ConstraintError: "unsupported",
  SecurityError: "insecure",
};

/** Whether it is for the developer to mend, and not the person's doing or the device's. */
const isOurs = (kind: PasskeyFailure["kind"]) => kind === "unknown" || kind === "insecure";

const missing = () =>
  typeof PublicKeyCredential === "undefined" || !navigator.credentials
    ? // Browsers hide it all from a page without https.
      window.isSecureContext === false
      ? "insecure"
      : "unsupported"
    : // A passkey belongs to a domain, never to a number.
      /^[\d.]+$|:/.test(location.hostname)
      ? "insecure"
      : null;

/** What this browser can do with passkeys. Never rejects. On a server it is `"none"`. */
export async function passkeySupport(): Promise<Exclude<PasskeySupport, "unknown">> {
  if (typeof window === "undefined" || missing()) return "none";
  const can = async (
    question: "isConditionalMediationAvailable" | "isUserVerifyingPlatformAuthenticatorAvailable",
  ) => {
    try {
      return await PublicKeyCredential[question]?.();
    } catch {
      return false;
    }
  };
  if (await can("isConditionalMediationAvailable")) return "suggestions";
  return (await can("isUserVerifyingPlatformAuthenticatorAvailable")) ? "platform" : "basic";
}

// A page may have only one request open, whichever component made it. So all of them are here.

/** The quiet requests of the page. Only the last one is open. */
const quiets: { start: () => void; stop: () => void }[] = [];
/** The request with a window. */
let shown: AbortController | null = null;
/** Settles when the browser is done with the last request. */
let last: Promise<unknown> = Promise.resolve();

/** Closes what is open, for a request with a window. */
function claim(request: AbortController) {
  shown?.abort();
  shown = request;
  quiets.at(-1)?.stop();
}

function release(request: AbortController) {
  if (shown !== request) return;
  shown = null;
  quiets.at(-1)?.start();
}

/** Asks the browser once it is done with the last request: a new one would fail until then. */
async function ask(request: () => Promise<Credential | null>): Promise<PublicKeyCredential> {
  // Some password managers never answer a request that was aborted.
  await Promise.race([last, new Promise((resolve) => setTimeout(resolve, 300))]);
  const answer = request();
  last = answer.catch(() => {});
  const credential = await answer;
  if (!credential) throw new DOMException("No credential", "NotAllowedError");
  return credential as PublicKeyCredential;
}

/** How long options that were fetched for the quiet request are fresh enough for the button. */
const FRESH = 60_000;
/** A quiet request that fails sooner than this would fail again and again. */
const AT_ONCE = 1000;

/**
 * Signs in with a passkey or makes one. It opens the browser's window, carries JSON between it and
 * your server, and turns failures into plain reasons. It checks nothing: your server has to verify the
 * challenge, the origin and the signature.
 */
export function usePasskey(options: UsePasskeyOptions): UsePasskeyReturn {
  const { getSignInOptions, getCreateOptions, onCredential, suggest = false, labels } = options;

  const [support, setSupport] = useState<PasskeySupport>("unknown");
  const [state, setState] = useState<Pick<UsePasskeyReturn, "pending" | "failure">>({
    pending: false,
    failure: null,
  });
  /** What `pending` is about. In a ref, since two presses can come before React renders. */
  const running = useRef<AbortController | null>(null);
  /** The options of the quiet request, which the button can use without a wait. */
  const ready = useRef<{ json: PublicKeyCredentialRequestOptionsJSON; at: number } | null>(null);
  const domain = useRef<string | undefined>(undefined);
  /** Our own place in the row of quiet requests. */
  const leave = useRef<(() => void) | null>(null);

  const report = useStableCallback((error: unknown) => {
    if (options.onError) options.onError(error);
    else console.error(error);
  });

  const fail = useStableCallback(
    (kind: PasskeyFailure["kind"], action: PasskeyAction, message?: string): PasskeyFailure => {
      const label = labels?.[kind] ?? english[kind];
      return { kind, message: message || (typeof label === "string" ? label : label(action)) };
    },
  );

  const fetchSignIn = useStableCallback(async (signal: AbortSignal) => {
    if (!getSignInOptions) throw new Error("usePasskey needs getSignInOptions to sign in.");
    const json = await getSignInOptions(signal);
    domain.current = json.rpId;
    return json;
  });

  const fetchCreate = useStableCallback(async (signal: AbortSignal) => {
    if (!getCreateOptions) throw new Error("usePasskey needs getCreateOptions to make a passkey.");
    const json = await getCreateOptions(signal);
    domain.current = json.rp.id;
    return json;
  });

  /**
   * Hands the answer to the server. Never aborted: a passkey that was made and that the server hasn't
   * heard of would be of no use.
   */
  const deliver = useStableCallback(
    async (credential: PublicKeyCredential, action: PasskeyAction): Promise<typeof state> => {
      const result = await onCredential(writeCredential(credential), action);
      if (!result || result.ok) {
        // Signed in: there is nothing left to suggest.
        leave.current?.();
        return { pending: false, failure: null };
      }
      return {
        pending: false,
        failure: result.canceled ? null : fail("refused", action, result.message),
      };
    },
  );

  const settle = useCallback((request: AbortController, next: typeof state) => {
    if (running.current !== request) return;
    running.current = null;
    setState(next);
  }, []);

  const open = useStableCallback(async (action: PasskeyAction) => {
    if (running.current) return;
    const without = missing();
    if (without) {
      setState({ pending: false, failure: fail(without, action) });
      return;
    }
    const request = new AbortController();
    const { signal } = request;
    running.current = request;
    claim(request);
    setState({ pending: true, failure: null });

    let next: typeof state;
    let asked = Number.POSITIVE_INFINITY;
    let timeout: number | undefined;
    let answered = false;
    const early = ready.current;
    // Used up, or out of date: many servers know only the last challenge they made.
    ready.current = null;
    try {
      let call: () => Promise<Credential | null>;
      if (action === "create") {
        const json = await fetchCreate(signal);
        timeout = json.timeout;
        call = () => navigator.credentials.create({ publicKey: readCreationOptions(json), signal });
      } else {
        // Safari opens its window only soon after the press, so don't wait for the server twice.
        const json =
          early && Date.now() - early.at < FRESH ? early.json : await fetchSignIn(signal);
        timeout = json.timeout;
        call = () => navigator.credentials.get({ publicKey: readRequestOptions(json), signal });
      }
      signal.throwIfAborted();
      const credential = await ask(() => {
        asked = Date.now();
        return call();
      });
      answered = true;
      next = await deliver(credential, action);
    } catch (error) {
      if (signal.aborted && !answered) next = { pending: false, failure: null };
      else {
        // Before the window and after it, an error isn't the browser's, whatever its name.
        const inWindow = asked < Number.POSITIVE_INFINITY && !answered;
        let kind = (inWindow && kinds[(error as Error | undefined)?.name ?? ""]) || "unknown";
        if (kind === "canceled" && timeout && Date.now() - asked >= timeout) kind = "timeout";
        next = { pending: false, failure: fail(kind, action) };
        if (isOurs(kind)) report(error);
      }
    }
    settle(request, next);
    release(request);
  });

  const quiet = suggest && support === "suggestions";
  useEffect(() => {
    if (!quiet) return;
    let request: AbortController | null = null;

    const wait = async (mine: AbortController) => {
      const { signal } = mine;
      let asked = Number.POSITIVE_INFINITY;
      try {
        const json = await fetchSignIn(signal);
        signal.throwIfAborted();
        ready.current = { json, at: Date.now() };
        const credential = await ask(() => {
          asked = Date.now();
          return navigator.credentials.get({
            publicKey: readRequestOptions(json),
            mediation: "conditional",
            signal,
          });
        });
        // Its challenge is used up.
        ready.current = null;
        if (signal.aborted || running.current) return;
        running.current = mine;
        setState({ pending: true, failure: null });
        try {
          settle(mine, await deliver(credential, "sign-in"));
        } catch (error) {
          settle(mine, { pending: false, failure: fail("unknown", "sign-in") });
          report(error);
        }
      } catch (error) {
        if (signal.aborted) return;
        // An error of the server's options isn't the browser's, whatever its name.
        const inBrowser = asked < Number.POSITIVE_INFINITY;
        const kind = (inBrowser && kinds[(error as Error | undefined)?.name ?? ""]) || "unknown";
        // Nobody pressed anything, so there is nothing to show.
        if (isOurs(kind)) report(error);
        if (kind !== "canceled" || Date.now() - asked < AT_ONCE) return;
      }
      // Refused, or closed: it is offered again, unless we have left meanwhile.
      if (request === mine) {
        request = null;
        if (!shown && quiets.at(-1) === own) own.start();
      }
    };

    const own = {
      start: () => {
        if (request) return;
        request = new AbortController();
        void wait(request);
      },
      stop: () => {
        request?.abort();
        request = null;
      },
    };
    const go = () => {
      const at = quiets.indexOf(own);
      if (at < 0) return;
      const top = at === quiets.length - 1;
      quiets.splice(at, 1);
      own.stop();
      ready.current = null;
      if (top && !shown) quiets.at(-1)?.start();
    };
    quiets.at(-1)?.stop();
    quiets.push(own);
    leave.current = go;
    if (!shown) own.start();
    return go;
  }, [quiet, deliver, fail, fetchSignIn, report, settle]);

  // After the effect above, so that leaving the page doesn't start our own quiet request again.
  useEffect(() => {
    let gone = false;
    passkeySupport().then((found) => {
      if (!gone) setSupport(found);
    });
    return () => {
      gone = true;
      const request = running.current;
      running.current = null;
      if (!request) return;
      request.abort();
      release(request);
      // For a page that was only hidden, as React's Activity does.
      setState({ pending: false, failure: null });
    };
  }, []);

  const signIn = useCallback(() => void open("sign-in"), [open]);
  const create = useCallback(() => void open("create"), [open]);
  const { rpId } = options;
  const forget = useCallback(
    async (credentialId: string) => {
      try {
        const { signalUnknownCredential: signal } = PublicKeyCredential as Signals;
        if (!signal) return false;
        await signal.call(PublicKeyCredential, {
          rpId: rpId ?? domain.current ?? location.hostname,
          credentialId,
        });
        return true;
      } catch {
        // An older browser, or one that doesn't take this domain.
        return false;
      }
    },
    [rpId],
  );

  return { support, signIn, create, forget, pending: state.pending, failure: state.failure };
}
