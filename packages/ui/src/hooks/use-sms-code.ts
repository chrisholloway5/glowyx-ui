"use client";

import { useEffect, useState } from "react";
import { useHydrated } from "./use-hydrated.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseSmsCodeOptions {
  /** Whether to wait for a message. Begin at the latest when you ask for it to be sent. Default `true`. */
  enabled?: boolean | undefined;
  /**
   * Which message it is. Count it up when you send another one: the wait then begins anew. Default `1`.
   */
  attempt?: number | undefined;
  /** How long to wait, in milliseconds. Default `300_000`, which is five minutes. */
  timeout?: number | undefined;
}

export interface UseSmsCodeReturn {
  /**
   * Whether this browser can do it: Chrome, on Android and on a computer, where it also needs the phone.
   * `false` until the page is hydrated.
   */
  supported: boolean;
  /** Whether it waits for a message now. No promise: Chrome on a computer waits without a phone too. */
  waiting: boolean;
}

/** The longest a browser's timer waits. A longer one would run out at once. */
const LONGEST = 2 ** 31 - 1;

/** TypeScript doesn't know this kind of question yet. */
type SmsRequest = CredentialRequestOptions & { otp: { transport: ["sms"] } };

/**
 * Takes the one-time code out of a text message in Chrome, on Android or on a computer with the same Google
 * account as the phone: the browser asks whether the page may have it, and `onCode` gets it. Anywhere else
 * nothing happens, and people type the code or let their keyboard fill it, so the field stays.
 *
 * The message's last line has to be `@example.com #123456`, with your own domain.
 */
export function useSmsCode(
  onCode: (code: string) => void,
  { enabled = true, attempt = 1, timeout = 300_000 }: UseSmsCodeOptions = {},
): UseSmsCodeReturn {
  const hydrated = useHydrated();
  const supported = hydrated && "OTPCredential" in window;
  const wanted = supported && enabled;
  /** By a code, a refusal or the time. */
  const [isOver, setIsOver] = useState(false);
  const take = useStableCallback(onCode);

  // biome-ignore lint/correctness/useExhaustiveDependencies: another attempt asks again.
  useEffect(() => {
    if (!wanted) return;
    const request = new AbortController();
    const end = () => {
      clearTimeout(timer);
      if (!request.signal.aborted) setIsOver(true);
      request.abort();
    };
    const timer = setTimeout(end, Math.min(timeout, LONGEST));
    const question: SmsRequest = { otp: { transport: ["sms"] }, signal: request.signal };
    navigator.credentials.get(question).then(
      (answer) => {
        if (request.signal.aborted) return;
        end();
        const { code } = (answer ?? {}) as { code?: string };
        if (code) take(code);
      },
      // They said no, another part of the page asks, or this one may not. The field is still there.
      end,
    );
    return () => {
      clearTimeout(timer);
      request.abort();
      // The next wait begins with the next attempt, or when it is enabled again.
      setIsOver(false);
    };
  }, [wanted, attempt, timeout, take]);

  return { supported, waiting: wanted && !isOver };
}
