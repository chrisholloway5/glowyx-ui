"use client";

import { formatMoney, InlineMessage } from "glowyx-ui";
import { SettingsBilling } from "@/components/settings-billing/settings-billing";
import { hrefs } from "@/components/settings-billing/settings-billing-data";
import { inside } from "@/content/site";
import type { DataOf } from "@/lib/acts";
import { useFormats } from "@/lib/formats";
import { useChange, useSession } from "./session";

export function Billing({ data: { bills } }: { data: DataOf<"billing"> }) {
  const change = useChange();
  const { locale } = useFormats();
  const { me } = useSession();
  // The frame round the page says whom to ask.
  if (!bills) return null;
  const { subscription, payment, billTo, usage, last, isUnderWay } = bills;
  // The plan has ended or ends, and says so. The bill is still to be paid.
  const missing = subscription.status !== "failed" && !isUnderWay && me?.missing;
  return (
    <>
      {isUnderWay && (
        <InlineMessage tone="info" role="status">
          Your bank hasn’t answered yet. This page looks again by itself, and nothing has to be paid
          a second time.
        </InlineMessage>
      )}
      {missing && (
        <InlineMessage tone="warning">
          Bill {missing.number} of{" "}
          {formatMoney(missing.amount, { currency: missing.currency, locale })} isn’t paid yet.{" "}
          <a href={inside.payBill.href} className="font-medium underline underline-offset-4">
            Pay it
          </a>
        </InlineMessage>
      )}
      <SettingsBilling
        locale={locale}
        subscription={subscription}
        payment={payment}
        billTo={billTo}
        usage={usage}
        bills={last}
        {...(!me?.rights.includes("plan") && {
          hrefs: { ...hrefs, plan: null, seats: null, cancel: null },
        })}
        actions={{
          replaceCard: async () => {
            const said = await change(
              "startCard",
              { back: inside.billing.href },
              { action: "change the card" },
            );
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
