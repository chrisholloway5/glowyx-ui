"use client";

import { cn } from "cn";
import { forwardRef, type ReactNode, useEffect, useRef } from "react";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import type { PartProps } from "../../hooks/use-part.js";
import { messageFormLinks, messageFormSentLabels } from "../../lib/message-form-parts.js";
import { Button } from "./button.js";
import { Result, ResultActions, ResultDescription, ResultIcon, ResultTitle } from "./result.js";

export interface MessageFormSentLabels {
  /** The title of the answer. Default `"We have your message"`. */
  sent: string;
  /** Default "The answer goes to ines@example.com." */
  answer: (email: ReactNode) => ReactNode;
  /** The button that brings an empty form. Default `"Send another"`. */
  again: string;
}

export interface MessageFormSentOwnProps {
  /** The address the answer goes to. Without it that sentence isn't there. */
  email?: string | undefined;
  /** What happens next, and when. */
  reply?: ReactNode | undefined;
  /** Brings an empty form. Without it there is no button. */
  onAgain?: (() => void) | undefined;
  /**
   * Moves the focus to the title once it is there, so that it is read out. For an answer that takes the
   * place of a form. Leave it off on a page that was loaded. Default `false`.
   */
  focusOnMount?: boolean | undefined;
  /** The level of its title as a heading. Default `2`. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  /** The words, for another language: `sent`, `answer` and `again`. */
  labels?: Partial<MessageFormSentLabels> | undefined;
  /** More under the sentences, such as the text that was sent. */
  children?: ReactNode | undefined;
}

export type MessageFormSentProps = MessageFormSentOwnProps &
  Omit<PartProps<"div">, keyof MessageFormSentOwnProps>;

/** Says that the message has arrived, where the answer goes to and what comes next. */
export const MessageFormSent = forwardRef<HTMLElement, MessageFormSentProps>(
  function MessageFormSent(
    {
      email,
      reply,
      onAgain,
      focusOnMount,
      headingLevel = 2,
      labels,
      className,
      children,
      ...props
    },
    ref,
  ) {
    const words: MessageFormSentLabels = { ...messageFormSentLabels, ...labels };
    const Heading = `h${headingLevel}` as "h2";
    const answer = useRef<HTMLElement>(null);
    // The button was at the foot of the form, and the answer is where the form began.
    // biome-ignore lint/correctness/useExhaustiveDependencies: only once, as it appears
    useEffect(() => {
      if (!focusOnMount) return;
      const frame = requestAnimationFrame(() =>
        answer.current?.scrollIntoView?.({ block: "nearest" }),
      );
      return () => cancelAnimationFrame(frame);
      // eslint-disable-next-line -- what it depends on is chosen on purpose
    }, []);
    return (
      <Result
        ref={useMergedRefs(answer, ref)}
        data-slot="message-form-sent"
        size="md"
        // The title says it already.
        statusLabel={null}
        focusOnMount={focusOnMount}
        className={cn("mx-0 max-w-none items-start text-start", className)}
        {...props}
      >
        <ResultIcon />
        <ResultTitle render={<Heading />} className="mt-4 px-0">
          {words.sent}
        </ResultTitle>
        {(email || reply) && (
          <ResultDescription className={messageFormLinks}>
            {email &&
              words.answer(
                <bdi data-slot="message-form-email" className="wrap-anywhere text-foreground">
                  {email}
                </bdi>,
              )}
            {email && reply && " "}
            {reply}
          </ResultDescription>
        )}
        {children && (
          <div data-slot="message-form-details" className="mt-4 w-full min-w-0 text-sm">
            {children}
          </div>
        )}
        {onAgain && (
          <ResultActions className="mt-5 justify-start">
            <Button variant="outline" onClick={onAgain}>
              {words.again}
            </Button>
          </ResultActions>
        )}
      </Result>
    );
  },
);
