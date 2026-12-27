"use client";

import { Button, Checkbox, Field, FieldItem, FieldLabel, InlineMessage } from "glowyx-ui";
import { useState } from "react";
import { front, inside, site } from "@/content/site";
import { ask } from "@/lib/ask";
import { silent, wordsOf } from "@/lib/words";
import { AtTheDoor, Waiting } from "./at-the-door";
import { useAnswer, useChange, useSession } from "./session";

/** The last page of an account. What can't be taken back is said before, and the server asks who it is. */
export function CloseAccount() {
  const { me } = useSession();
  const answer = useAnswer("profile");
  const change = useChange();
  const [isSure, setIsSure] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [isBusy, setIsBusy] = useState(false);
  const [isClosed, setIsClosed] = useState(false);
  const { title } = inside.closeAccount;
  const back = { label: `Back to ${inside.profile.title}`, href: inside.profile.href };

  if (isClosed) {
    return (
      <AtTheDoor
        title="Your account is closed"
        action={{ label: `Leave ${site.name}`, href: front.start.href }}
      >
        We have written to you once more, for the case that it was a mistake. Until 30 days from now{" "}
        {site.email} can open it again.
      </AtTheDoor>
    );
  }
  if (!answer.data || !me) {
    return <Waiting title={title} problem={answer.problem} onAgain={answer.again} />;
  }
  const { closeBlocked } = answer.data;
  if (closeBlocked) {
    return (
      <AtTheDoor
        title="You can’t leave yet"
        action={{ label: "Choose another owner", href: inside.members.href }}
      >
        {closeBlocked}
      </AtTheDoor>
    );
  }

  const close = async () => {
    setProblem(undefined);
    if (!isSure) {
      setProblem("Tick the box first.");
      return;
    }
    setIsBusy(true);
    try {
      const said = await change("closeAccount", null, {
        action: "close your account",
        isQuiet: true,
      });
      if (said.ok) setIsClosed(true);
      else if (!said.canceled) setProblem(wordsOf(said));
    } catch {
      // It may be closed all the same. Then nobody is signed in any more.
      const now = await ask("me", null, { isReading: true }).catch(() => null);
      if (now && !now.ok && now.signedOut) setIsClosed(true);
      else setProblem(silent);
    }
    setIsBusy(false);
  };
  return (
    <AtTheDoor
      title={`${title}?`}
      below={
        <>
          <Field name="sure" invalid={problem !== undefined && !isSure}>
            <FieldItem>
              <FieldLabel>
                <Checkbox checked={isSure} onCheckedChange={setIsSure} />
                <span className="wrap-anywhere min-w-0">
                  I want to close the account of {me.email}
                </span>
              </FieldLabel>
            </FieldItem>
          </Field>
          {problem && (
            <InlineMessage tone="error" role="alert">
              {problem}
            </InlineMessage>
          )}
          <Button variant="destructive" loading={isBusy} onClick={close} className="w-full">
            Close it for good
          </Button>
          <a href={back.href} className="self-center text-sm underline underline-offset-4">
            {back.label}
          </a>
        </>
      }
    >
      <ul className="list-disc space-y-1.5 ps-5">
        <li>You are signed out everywhere at once.</li>
        <li>Your name, your picture and your addresses are deleted within 30 days.</li>
        {me.people > 1 ? (
          <li>Who had which key, and when, stays with {me.place}, but without your name.</li>
        ) : (
          <li>
            You are alone in {me.place}, so it goes with you, with its keys and its plan. Nothing is
            charged any more.
          </li>
        )}
      </ul>
    </AtTheDoor>
  );
}
