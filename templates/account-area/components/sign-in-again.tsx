"use client";

import { AlertDialogDescription, Button } from "glowyx-ui";
import { useState } from "react";
import { ask } from "@/lib/ask";
import { wordsOf } from "@/lib/words";
import { ProofForm, type Way } from "./proof-form";

interface SignInAgainProps {
  email: string;
  /** Goes on with the page. `endsAt` is the new end of the session. */
  onIn: (endsAt: string) => void;
  /** Gives the page up for the one where anybody can sign in. */
  onLeave: () => void;
}

/** In the window over a page whose session has ended: a password, and the code if there is a second step. */
export function SignInAgain({ email, onIn, onLeave }: SignInAgainProps) {
  const [way, setWay] = useState<Way>("password");
  return (
    <ProofForm
      email={email}
      ways={[way]}
      onCheck={async (way, value) => {
        const answer = await ask("signInAgain", { [way]: value });
        if (!answer.ok) return wordsOf(answer, way);
        if ("asksCode" in answer.data) setWay("code");
        else onIn(answer.data.endsAt);
      }}
      actions={(submit) => (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button type="button" variant="ghost" onClick={onLeave}>
            Use another account
          </Button>
          <Button {...submit}>Sign in again</Button>
        </div>
      )}
    >
      <AlertDialogDescription>
        This page is as you left it. Sign in again as{" "}
        <strong className="wrap-anywhere font-semibold text-foreground">{email}</strong> to go on.
      </AlertDialogDescription>
    </ProofForm>
  );
}
