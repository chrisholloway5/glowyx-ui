"use client";

import { type ForwardedRef, forwardRef, useId } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { type UseResendOptions, useResend } from "../../hooks/use-resend.js";
import { formatDuration } from "../../lib/duration-format.js";
import { Button, type ButtonOwnProps } from "./button.js";

export interface AuthResendLabels {
  /** The button. Default `"Send again"`. */
  again: string;
  /** Beside it while it is too early, to look at. `time` is a clock. Default `"in 0:24"`. */
  left: (time: string, seconds: number) => string;
  /**
   * The same for a screen reader, as a sentence. `time` is in words, such as "24 seconds", and from two
   * minutes on in minutes, hours and days. Default `"You can send it again in 24 seconds."`
   */
  wait: (time: string, seconds: number) => string;
  /** Said once it has gone. Default `"Sent again. Only the newest one works."` */
  sent: string;
}

const words: AuthResendLabels = {
  again: "Send again",
  left: (time) => `in ${time}`,
  wait: (time) => `You can send it again in ${time}.`,
  sent: "Sent again. Only the newest one works.",
};

/** Nobody counts along with "3 minutes 20 seconds" for the ear, and what is rounded up is never too short. */
const inWords = (seconds: number, locale: string) =>
  formatDuration(seconds, {
    units: seconds < 120 ? ["second"] : ["day", "hour", "minute"],
    round: "up",
    locale,
  });

export interface AuthResendOwnProps extends UseResendOptions {
  /** How much the button stands out. Default `"outline"`. */
  variant?: ButtonOwnProps["variant"] | undefined;
  /** The language in which the length of the wait is written. Default `"en"`, as the words are. */
  locale?: string | undefined;
  /** The words, for another language. */
  labels?: Partial<AuthResendLabels> | undefined;
}

export type AuthResendProps = AuthResendOwnProps &
  Omit<PartProps<"div">, keyof AuthResendOwnProps | "children">;

/**
 * The button that sends a mail or a code again. While it is too early it keeps the focus and says how long
 * it takes. That it was sent, or why it wasn't, is read once.
 */
export const AuthResend = forwardRef<HTMLElement, AuthResendProps>(function AuthResend(
  {
    send,
    wait,
    waits,
    id,
    startWaiting,
    onError,
    offlineMessage,
    variant = "outline",
    locale = "en",
    labels,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const say = { ...words, ...labels };
  const waitId = useId();
  const { resend, pending, waiting, seconds, sent, message } = useResend({
    send,
    wait,
    waits,
    id,
    startWaiting,
    onError,
    offlineMessage,
  });
  return usePart(
    "div",
    "auth-resend",
    "relative flex min-w-0 flex-col gap-2 text-sm leading-5",
    {
      ...props,
      children: (
        <>
          <div data-slot="auth-resend-row" className="flex min-w-0 flex-wrap items-center gap-3">
            <Button
              variant={variant}
              loading={pending}
              disabled={waiting}
              focusableWhenDisabled
              aria-describedby={waiting ? waitId : undefined}
              onClick={resend}
              className="wrap-anywhere h-auto min-h-10 min-w-0 max-w-full whitespace-normal py-2"
            >
              {say.again}
            </Button>
            {waiting && (
              <>
                {/* The name of the button stays, or a screen reader would read it each second. */}
                <span
                  aria-hidden="true"
                  data-slot="auth-resend-left"
                  className="text-muted-foreground tabular-nums"
                >
                  {say.left(formatDuration(seconds, { style: "clock" }), seconds)}
                </span>
                <span
                  id={waitId}
                  data-slot="auth-resend-wait"
                  className="sr-only"
                  suppressHydrationWarning
                >
                  {say.wait(inWords(seconds, locale), seconds)}
                </span>
              </>
            )}
          </div>
          <p role="status" data-slot="auth-resend-sent" className="empty:sr-only">
            {sent > 0 && !pending && message === null ? say.sent : ""}
          </p>
          <p
            role="alert"
            data-slot="auth-resend-problem"
            className="text-destructive empty:sr-only forced-colors:font-semibold"
          >
            {message}
          </p>
        </>
      ),
    },
    ref,
  );
});
