"use client";

import { InlineMessage, useInterval } from "glowyx-ui";
import { mostPeople, plans } from "@/content/plans";
import { inside } from "@/content/site";
import type { DataOf, Refusal } from "@/lib/acts";
import { useFormats } from "@/lib/formats";
import { silent } from "@/lib/words";
import { Panels } from "./panels";
import { useAnswer, useChange, useSession } from "./session";
import { SettingsPlans } from "./settings-plans/settings-plans";

/** So long it waits before it asks again what became of a payment, in milliseconds. */
const AGAIN = 2000;

export function ChangePlan() {
  const answer = useAnswer("billing");
  const isUnderWay = answer.data?.bills?.isUnderWay ?? false;
  useInterval(answer.again, isUnderWay ? 3000 : null);
  return <Panels answer={answer}>{(data) => <Forms {...data} />}</Panels>;
}

function Forms({ bills }: DataOf<"billing">) {
  const change = useChange();
  const { locale } = useFormats();
  const { send } = useSession();
  // The frame round the page says whom to ask.
  if (!bills) return null;
  const { choice, coming, people, isUnderWay } = bills;
  return (
    <>
      <SettingsPlans
        locale={locale}
        plans={plans}
        current={choice}
        coming={coming}
        people={people}
        peopleHref={inside.members.href}
        maxSeats={mostPeople}
        actions={{
          quote: async ({ plan, period, seats }) => {
            const said = await send("quotePlan", { plan, period, seats });
            if (!said.ok || !said.data) throw new Error(said.ok ? silent : said.message);
            return said.data;
          },
          change: async ({ plan, period, seats, dueNow, key }, { signal }) => {
            const order = { plan, period, seats, dueNow, key };
            for (;;) {
              const said = await change("changePlan", order, { action: "change the plan" });
              if (said.ok || !(said as Refusal).underWay) return said;
              // The bank is still thinking. The same key again only asks what came of it.
              await new Promise((resolve) => setTimeout(resolve, AGAIN));
              signal.throwIfAborted();
            }
          },
        }}
      />
      {isUnderWay && (
        <InlineMessage tone="info" role="status">
          Your bank hasn’t answered yet. This page looks again by itself, and nothing has to be paid
          a second time.
        </InlineMessage>
      )}
      {/* As easy to find as the way in. */}
      <p className="text-muted-foreground text-sm">
        Don’t you need it any more?{" "}
        <a
          href={inside.endPlan.href}
          className="font-medium text-foreground underline underline-offset-4"
        >
          End the plan
        </a>
      </p>
    </>
  );
}
