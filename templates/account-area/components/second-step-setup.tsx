"use client";

import { Button, InlineMessage } from "glowyx-ui";
import { useState } from "react";
import { inside } from "@/content/site";
import { refresh } from "@/lib/answers";
import { useGo } from "@/lib/use-go";
import { usePart } from "@/lib/use-part";
import { silent, wordsOf } from "@/lib/words";
import { AtTheDoor, Waiting, wide } from "./at-the-door";
import { useAnswer, useChange, useSession } from "./session";

const setup = () =>
  import("@/components/two-step-setup/two-step-setup").then((file) => file.TwoStepSetup);

/** Whether there is a second step as the page opens. What is done on it then changes nothing about what it shows. */
function useAtFirst() {
  const { me, problem, again } = useSession();
  const security = useAnswer("security");
  const { part: TwoStepSetup, isLost, again: load } = usePart(setup);
  const [first, setFirst] = useState<boolean>();
  const isKnown = me !== undefined && security.data !== undefined;
  if (first === undefined && isKnown) setFirst(security.data?.protection.secondStep !== null);
  return {
    email: me?.email ?? "",
    has: first,
    TwoStepSetup,
    problem: problem ?? security.problem ?? (isLost ? silent : undefined),
    again: () => {
      if (problem) again();
      if (isLost) load();
      security.again();
    },
  };
}

const back = { label: "Back to Security", href: inside.security.href };

export function SecondStepSetup() {
  const { email, has, TwoStepSetup, problem, again } = useAtFirst();
  const change = useChange();
  const go = useGo();
  if (has === undefined || !TwoStepSetup) {
    return <Waiting title={inside.secondStepSetup.title} problem={problem} onAgain={again} />;
  }
  if (has) return <TurnOff />;
  return (
    <TwoStepSetup
      account={email}
      onStart={() =>
        change("startSecondStep", null, { action: "add a second step", isQuiet: true })
      }
      onConfirm={({ code }) =>
        change("confirmSecondStep", { code }, { action: "add a second step", isQuiet: true })
      }
      home={inside.security.href}
      next={inside.security.href}
      onDone={(href) => {
        refresh();
        go(href);
      }}
    />
  );
}

/** For whoever has one: another phone means turning it off and on again. */
function TurnOff() {
  const change = useChange();
  const [isOff, setIsOff] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [isBusy, setIsBusy] = useState(false);
  const turnOff = async () => {
    setIsBusy(true);
    setProblem(undefined);
    try {
      const answer = await change("endSecondStep", null, { action: "turn off your second step" });
      if (answer.ok) setIsOff(true);
      else if (!answer.canceled) setProblem(wordsOf(answer));
    } catch {
      setProblem(silent);
    }
    setIsBusy(false);
  };
  if (isOff) {
    return (
      <AtTheDoor title="Your second step is off" action={back}>
        Your password alone opens your account now, and your recovery codes are worth nothing any
        more. To use another phone, set it up again.
      </AtTheDoor>
    );
  }
  return (
    <AtTheDoor
      title="You have a second step"
      action={back}
      below={
        <>
          {problem && (
            <InlineMessage tone="error" role="alert">
              {problem}
            </InlineMessage>
          )}
          <Button variant="outline" loading={isBusy} onClick={turnOff} className={wide}>
            Turn it off
          </Button>
        </>
      }
    >
      We ask for a code from your app after your password. If you have a new phone, turn the second
      step off here and set it up again with that one.
    </AtTheDoor>
  );
}

export function RecoveryCodes() {
  const { email, has, TwoStepSetup, problem, again } = useAtFirst();
  const change = useChange();
  const go = useGo();
  if (has === undefined || !TwoStepSetup) {
    return <Waiting title={inside.recoveryCodes.title} problem={problem} onAgain={again} />;
  }
  if (!has) {
    const { title, href } = inside.secondStepSetup;
    return (
      <AtTheDoor title="You need no codes yet" action={{ label: title, href }}>
        Recovery codes stand in for your phone. You get ten of them as soon as you have a second
        step.
      </AtTheDoor>
    );
  }
  return (
    <TwoStepSetup
      only="codes"
      title={inside.recoveryCodes.title}
      account={email}
      onMakeCodes={() =>
        change("makeRecoveryCodes", null, { action: "make new recovery codes", isQuiet: true })
      }
      home={inside.security.href}
      next={inside.security.href}
      onDone={(href) => {
        refresh();
        go(href);
      }}
    />
  );
}
