"use client";

import { formatDate, formatMoney, InlineMessage } from "glowyx-ui";
import { SettingsBilling } from "@/components/settings-billing/settings-billing";
import { hrefs } from "@/components/settings-billing/settings-billing-data";
import { labels } from "@/components/settings-plans/settings-plans-data";
import { planOf } from "@/content/plans";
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
  const { subscription, payment, billTo, usage, last, coming, credit, isUnderWay } = bills;
  const { next, currency } = subscription;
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
      {coming && (
        <InlineMessage tone="info">
          {labels.coming(
            planOf(coming.plan)?.name ?? "",
            coming.seats,
            coming.period,
            formatDate(coming.date as `${number}-${number}-${number}`, {
              locale,
              dateStyle: "long",
            }),
          )}{" "}
          {me?.rights.includes("plan") && (
            <a href={inside.plan.href} className="font-medium underline underline-offset-4">
              Look at it again
            </a>
          )}
        </InlineMessage>
      )}
      {next && Number(credit) > 0 && (
        <InlineMessage tone="info">
          {formatMoney(credit, { currency, locale })} is left over from before, and is taken off
          what comes next.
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
