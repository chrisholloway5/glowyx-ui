"use client";

import { Button, formatDate, InlineMessage } from "glowyx-ui";
import { useState } from "react";
import { planOf } from "@/content/plans";
import { inside } from "@/content/site";
import { useFormats } from "@/lib/formats";
import { silent, wordsOf } from "@/lib/words";
import { AtTheDoor, Waiting } from "./at-the-door";
import { useAnswer, useChange, useSession } from "./session";

const back = { label: `Back to ${inside.billing.title}`, href: inside.billing.href };

/** The way out of a plan: what is different afterwards, one button, and no question why. */
export function EndPlan() {
  const { me } = useSession();
  const answer = useAnswer("billing");
  const change = useChange();
  const { locale } = useFormats();
  const [problem, setProblem] = useState<string>();
  const [isBusy, setIsBusy] = useState(false);

  if (!answer.data || !me) {
    return <Waiting title={inside.endPlan.title} problem={answer.problem} onAgain={answer.again} />;
  }
  const { bills, plan } = answer.data;
  if (!bills || !me.rights.includes("plan")) {
    return (
      <AtTheDoor
        title="Only owners can end the plan"
        action={{ label: `Write to ${me.keeper.name}`, href: me.keeper.href }}
      >
        Ask {me.keeper.name}, who looks after it.
      </AtTheDoor>
    );
  }
  const { subscription, people } = bills;
  const day = (date: string) =>
    formatDate(date as `${number}-${number}-${number}`, { locale, dateStyle: "long" });
  if (subscription.status === "free") {
    return (
      <AtTheDoor title="There is nothing to end" action={back}>
        {me.place} has {plan}, which costs nothing.
      </AtTheDoor>
    );
  }
  const last = day(subscription.until ?? subscription.next?.date ?? "");
  if (subscription.status === "ending") {
    return (
      <AtTheDoor title={`${plan} ends on ${last}`} action={back}>
        Nothing is charged any more. Until then you can still take it back.
      </AtTheDoor>
    );
  }

  const most = planOf("cottage")?.most ?? 0;
  const end = async () => {
    setProblem(undefined);
    setIsBusy(true);
    try {
      const said = await change("endPlan", null, { action: "end the plan" });
      if (!said.ok && !said.canceled) setProblem(wordsOf(said));
    } catch {
      setProblem(silent);
    }
    setIsBusy(false);
  };
  return (
    <AtTheDoor
      title={`End ${plan}?`}
      below={
        <>
          {problem && (
            <InlineMessage tone="error" role="alert">
              {problem}
            </InlineMessage>
          )}
          <Button variant="destructive" loading={isBusy} onClick={end} className="w-full">
            End it on {last}
          </Button>
          <a href={back.href} className="self-center text-sm underline underline-offset-4">
            {back.label}
          </a>
        </>
      }
    >
      <ul className="list-disc space-y-1.5 ps-5">
        <li>
          Until {last} everything goes on.{" "}
          {me.missing
            ? `After that nothing new is charged. Bill ${me.missing.number} still has to be paid.`
            : "After that nothing is charged."}
        </li>
        <li>
          From then on {me.place} has Cottage, which is free for {most} people and 10 keys.
          {people > most &&
            ` You are ${people}, so nobody can take a key until ${people - most} have left.`}
        </li>
        <li>Nothing is deleted: who had which key, and all bills, stay here.</li>
      </ul>
    </AtTheDoor>
  );
}
