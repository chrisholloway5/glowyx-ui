"use client";

import { Button, InlineMessage } from "glowyx-ui";
import { type ReactNode, useState } from "react";
import { pages } from "@/content/site";
import type { ConfirmLink, Dead } from "@/lib/acts";
import { ask } from "@/lib/ask";
import { useMailLink } from "@/lib/mail-link";
import { silent, wordsOf } from "@/lib/words";
import { AtTheDoor, Waiting } from "./at-the-door";
import { ProofForm } from "./proof-form";

const dead: Record<Dead, { title: string; text: string }> = {
  expired: {
    title: "This link has run out",
    text: "It worked for one day. We can send you a new one, to the same address.",
  },
  used: {
    title: "That is done already",
    text: "The address was confirmed with this link before. Sign in, and go on.",
  },
  replaced: {
    title: "There is a newer mail",
    text: "Only the link in the last one works. Look for it in your inbox.",
  },
  unknown: {
    title: "This link is not whole",
    text: "Open it once more from the mail, or copy all of it. Some programs break long links in two.",
  },
};

/**
 * Says whose address it is, and waits for a press: programs that look through mails open every link in them, and
 * would else confirm an address that somebody has only typed.
 */
export function Confirm() {
  const { link, problem, again } = useMailLink("confirm");
  if (link === undefined) {
    return <Waiting title={pages.confirm.title} problem={problem} onAgain={again} />;
  }
  if (link === null) {
    return (
      <AtTheDoor
        title="Open the link in our mail"
        action={{ label: pages.signIn.title, href: pages.signIn.href }}
      >
        This page belongs to a mail. It begins with “Confirm”, and may lie among the junk.
      </AtTheDoor>
    );
  }
  if ("dead" in link) {
    const { title, text } = dead[link.dead];
    if (link.dead === "expired") return <SendAgain title={title}>{text}</SendAgain>;
    return (
      <AtTheDoor title={title} action={{ label: pages.signIn.title, href: pages.signIn.href }}>
        {text}
      </AtTheDoor>
    );
  }
  return <Ready key={link.address} link={link} />;
}

function Ready({ link: { of, address, by, asksPassword } }: { link: ConfirmLink }) {
  const [problem, setProblem] = useState<string>();
  const [isBusy, setIsBusy] = useState(false);
  const confirm = async (password: string | null) => {
    const answer = await ask("confirm", { password });
    if (!answer.ok) return wordsOf(answer, "password");
    // Loaded anew: whoever is signed in from here on is somebody else than before.
    window.location.assign(answer.data.href);
  };
  const press = async () => {
    setIsBusy(true);
    setProblem(await confirm(null).catch(() => silent));
    setIsBusy(false);
  };
  const isNew = of === "account";
  const words = (
    <>
      <strong className="wrap-anywhere font-semibold text-foreground">{address}</strong>{" "}
      {isNew ? "gets an account with it." : `is added to the account of ${by} with it.`}
    </>
  );
  const label = isNew ? "Yes, open my account" : "Yes, it is mine";
  return (
    <AtTheDoor
      title="Is this your address?"
      below={
        asksPassword ? (
          <ProofForm
            email={address}
            ways={["password"]}
            onCheck={(_, value) => confirm(value)}
            actions={(submit) => (
              <Button {...submit} className="w-full">
                {label}
              </Button>
            )}
          >
            <p className="text-pretty text-sm">
              You signed up with another browser. Enter the password that you chose there, so that
              nobody opens an account for you with one of theirs.
            </p>
          </ProofForm>
        ) : (
          <>
            {problem && (
              <InlineMessage tone="error" role="alert">
                {problem}
              </InlineMessage>
            )}
            <Button loading={isBusy} onClick={press} className="w-full">
              {label}
            </Button>
          </>
        )
      }
    >
      {words}
    </AtTheDoor>
  );
}

function SendAgain({ title, children }: { title: string; children: ReactNode }) {
  const [said, setSaid] = useState<{ isSent: boolean; text: string }>();
  const [isBusy, setIsBusy] = useState(false);
  const send = async () => {
    setIsBusy(true);
    try {
      const answer = await ask("sendLinkAgain", { kind: "confirm" });
      setSaid(
        answer.ok
          ? { isSent: true, text: "A new link is on its way to the same address." }
          : { isSent: false, text: wordsOf(answer) },
      );
    } catch {
      setSaid({ isSent: false, text: silent });
    }
    setIsBusy(false);
  };
  return (
    <AtTheDoor
      title={title}
      below={
        <>
          <div role="status" className="empty:hidden">
            {said && (
              <InlineMessage tone={said.isSent ? "success" : "error"}>{said.text}</InlineMessage>
            )}
          </div>
          <Button loading={isBusy} disabled={said?.isSent} onClick={send} className="w-full">
            Send a new link
          </Button>
        </>
      }
    >
      {children}
    </AtTheDoor>
  );
}
