"use client";

import { useStableCallback } from "glowyx-ui";
import { useEffect, useState } from "react";
import { TwoStepChallenge } from "@/components/two-step-challenge/two-step-challenge";
import { VerifyCode } from "@/components/verify-code/verify-code";
import { pages } from "@/content/site";
import type { SecondStep as Step } from "@/lib/acts";
import { ask } from "@/lib/ask";
import { silent } from "@/lib/words";
import { AtTheDoor, Waiting } from "./at-the-door";

/** Between the password and the door. The server knows how far somebody is, so a reload changes nothing. */
export function SecondStep() {
  const [step, setStep] = useState<Step | null>();
  const [problem, setProblem] = useState<string>();
  const load = useStableCallback(async () => {
    setProblem(undefined);
    try {
      const answer = await ask("secondStep", null, { isReading: true });
      if (answer.ok) setStep(answer.data);
      else setProblem(answer.message ?? silent);
    } catch {
      setProblem(silent);
    }
  });
  useEffect(() => void load(), [load]);

  if (step === undefined) {
    return <Waiting title={pages.secondStep.title} problem={problem} onAgain={load} />;
  }
  if (step === null) {
    return (
      <AtTheDoor
        title="Sign in first"
        action={{ label: pages.signIn.title, href: pages.signIn.href }}
      >
        Nothing is waiting for a code here. It may have taken too long, or somebody has gone on
        already.
      </AtTheDoor>
    );
  }
  const { id, by, account, left, of, expiresIn } = step;
  if (by === "mail") {
    return (
      <VerifyCode
        focusOnLoad
        to={account}
        expiresIn={expiresIn}
        resendId={id}
        home={pages.keys.href}
        errand="Your password was right. We don’t know this device yet."
        onVerify={(code) => ask("checkCode", { way: "mail", code, remember: false })}
        onResend={async () => {
          const answer = await ask("sendCode", null);
          return answer.ok ? { ok: true, expiresIn: answer.data.expiresIn } : answer;
        }}
      />
    );
  }
  return (
    <TwoStepChallenge
      focusOnLoad
      account={account}
      ways={[
        { id: "app", kind: "app" },
        ...(left > 0 ? [{ id: "recovery", kind: "recovery" as const, left, of }] : []),
      ]}
      home={pages.keys.href}
      onCheck={({ way, code, remember }) =>
        ask("checkCode", { way: way === "recovery" ? "recovery" : "app", code, remember })
      }
    />
  );
}
