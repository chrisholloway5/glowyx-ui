"use client";

import { InlineMessage, useInterval } from "glowyx-ui";
import type { DataOf } from "@/lib/acts";
import { useFormats } from "@/lib/formats";
import { Panels } from "./panels";
import { useAnswer, useChange } from "./session";
import { SettingsBilling } from "./settings-billing/settings-billing";

export function Billing() {
  const answer = useAnswer("billing");
  const isUnderWay = answer.data?.bills?.isUnderWay ?? false;
  useInterval(answer.again, isUnderWay ? 3000 : null);
  return <Panels answer={answer}>{(data) => <Forms {...data} />}</Panels>;
}

function Forms({ bills }: DataOf<"billing">) {
  const change = useChange();
  const { locale } = useFormats();
  // The frame round the page says whom to ask.
  if (!bills) return null;
  const { subscription, payment, billTo, usage, last, isUnderWay } = bills;
  return (
    <>
      {isUnderWay && (
        <InlineMessage tone="info" role="status">
          Your bank hasn’t answered yet. This page looks again by itself, and nothing has to be paid
          a second time.
        </InlineMessage>
      )}
      <SettingsBilling
        locale={locale}
        subscription={subscription}
        payment={payment}
        billTo={billTo}
        usage={usage}
        bills={last}
        actions={{
          replaceCard: async () => {
            const said = await change("startCard", null, { action: "change the card" });
            if (!said.ok || !said.data) return said.ok ? { ok: true } : said;
            window.location.assign(said.data.href);
            // The button waits until the page of the payment service is there.
            return new Promise(() => {});
          },
          saveBillTo: (values) => change("saveBillTo", values),
          keepPlan: () => change("keepPlan", null),
        }}
      />
    </>
  );
}
