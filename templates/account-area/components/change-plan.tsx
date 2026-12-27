"use client";

import { useState } from "react";
import { SettingsPlans } from "@/components/settings-plans/settings-plans";
import { mostPeople, plans } from "@/content/plans";
import { inside } from "@/content/site";
import type { DataOf, Refusal } from "@/lib/acts";
import { useFormats } from "@/lib/formats";
import { silent } from "@/lib/words";
import { BankSays } from "./bank-says";
import { useChange, useSession } from "./session";

/** So long it waits before it asks again what became of a payment, in milliseconds. */
const AGAIN = 2000;

export function ChangePlan({ data: { bills } }: { data: DataOf<"billing"> }) {
  const change = useChange();
  const { locale } = useFormats();
  const { send } = useSession();
  const [hasHeard, setHasHeard] = useState(false);
  // The frame round the page says whom to ask.
  if (!bills) return null;
  const { choice, coming, people } = bills;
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
              if (said.ok || !(said as Refusal).underWay) {
                // The section says it beside the button.
                setHasHeard(true);
                return said;
              }
              // The bank is still thinking. The same key again only asks what came of it.
              await new Promise((resolve) => setTimeout(resolve, AGAIN));
              signal.throwIfAborted();
            }
          },
        }}
      />
      <BankSays isUnderWay={bills.isUnderWay} wasRefused={bills.wasRefused && !hasHeard} />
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
