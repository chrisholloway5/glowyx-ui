"use client";

import { useStableCallback } from "glowyx-ui";
import { useEffect, useState } from "react";
import { CheckInbox } from "@/components/check-inbox/check-inbox";
import { pages } from "@/content/site";
import type { Inbox as Mail } from "@/lib/acts";
import { ask } from "@/lib/ask";
import { silent } from "@/lib/words";
import { AtTheDoor, Waiting } from "./at-the-door";

/** After a sign-up. The address comes from the server and stands in no address bar. */
export function Inbox() {
  const [mail, setMail] = useState<Mail | null>();
  const [problem, setProblem] = useState<string>();
  const load = useStableCallback(async () => {
    setProblem(undefined);
    try {
      const answer = await ask("inbox", null, { isReading: true });
      if (answer.ok) setMail(answer.data);
      else setProblem(answer.message ?? silent);
    } catch {
      setProblem(silent);
    }
  });
  useEffect(() => void load(), [load]);

  if (mail === undefined) {
    return <Waiting title={pages.inbox.title} problem={problem} onAgain={load} />;
  }
  if (mail === null) {
    return (
      <AtTheDoor
        title="Nobody has signed up here"
        action={{ label: pages.signUp.title, href: pages.signUp.href }}
      >
        If you did it with another browser, the mail is under way all the same. Its link works
        everywhere.
      </AtTheDoor>
    );
  }
  return (
    <CheckInbox
      email={mail.email}
      resendId={mail.id}
      defaultStatus={mail.status}
      home={pages.keys.href}
      onResend={() => ask("sendInboxAgain", null)}
      onChangeAddress={async (email) => {
        const answer = await ask("changeSignUp", { email });
        return answer.ok ? { ok: true, resendId: answer.data.id } : answer;
      }}
      onCheck={async ({ signal }) => {
        const answer = await ask("inbox", null, { signal, isReading: true });
        return (answer.ok && answer.data?.status) || "sent";
      }}
    />
  );
}
