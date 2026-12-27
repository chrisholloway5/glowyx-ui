"use client";

import type { PayAnswer } from "glowyx-ui";
import { type How, PaymentFailed } from "@/components/payment-failed/payment-failed";
import { labels } from "@/components/payment-failed/payment-failed-data";
import { inside } from "@/content/site";
import type { Me, Refusal } from "@/lib/acts";
import { refresh } from "@/lib/answers";
import { useFormats } from "@/lib/formats";
import { silent, wordsOf } from "@/lib/words";
import { AtTheDoor, Waiting } from "./at-the-door";
import { useAnswer, useChange, useSession, useUntilAnswered } from "./session";

const { title } = inside.payBill;
const back = { label: `Back to ${inside.billing.title}`, href: inside.billing.href };

/**
 * Where the mail about a payment and the notice in Plan and bills lead. The link in the mail opens nothing by itself:
 * whoever isn't signed in does that first.
 */
export function PayBill() {
  const { me, problem, again } = useSession();
  if (!me) return <Waiting title={title} problem={problem} onAgain={again} />;
  if (me.rights.includes("bills")) return <TheBill me={me} />;
  return (
    <AtTheDoor
      title="Only owners and bookkeeping see the bills"
      action={{ label: `Write to ${me.keeper.name}`, href: me.keeper.href }}
    >
      If you think that one isn’t paid, ask {me.keeper.name}, who looks after it.
    </AtTheDoor>
  );
}

function TheBill({ me }: { me: Me }) {
  const { data, problem, again } = useAnswer("openBill");
  const change = useChange();
  const { send } = useSession();
  const { locale } = useFormats();
  useUntilAnswered(again, data?.bill?.status === "checking");
  if (!data) return <Waiting title={title} problem={problem} onAgain={again} />;
  const { bill, today, comesBack } = data;
  if (!bill) {
    return (
      <AtTheDoor title="There is nothing to pay" action={back}>
        No payment of {me.place} is missing.
      </AtTheDoor>
    );
  }
  const { number, amount } = bill;

  /** The page of the payment service takes the card, charges it for this bill, and leads back here. */
  const withAnother = async (): Promise<PayAnswer> => {
    try {
      const said = await change(
        "startCard",
        { back: inside.payBill.href },
        { action: "pay with another card" },
      );
      if (said.ok && said.data) {
        window.location.assign(said.data.href);
        // The button waits until that page is there.
        return new Promise(() => {});
      }
      const why = !said.ok && said.canceled ? "Another card needs your password or a code." : null;
      return { error: why ?? wordsOf(said.ok ? {} : said), notCharged: true };
    } catch {
      return { error: silent, notCharged: true };
    }
  };

  const pay = async (how: How) => {
    if (how === "another") return withAnother();
    const said = await change("payBill", { number, amount });
    if (said.ok)
      return { status: "paid" as const, ...(said.data?.before && { before: true as const }) };
    if ((said as Refusal).underWay) return { status: "unclear" as const };
    return { error: wordsOf(said), notCharged: true };
  };

  const check = async () => {
    const said = await send("openBill", null);
    if (!said.ok || !said.data) throw new Error(silent);
    refresh();
    const now = said.data.bill;
    // Another one is missing by now, so this one is paid.
    if (now?.number !== number || now.status === "paid") return "paid";
    return now.status === "checking" ? "unclear" : "failed";
  };

  return (
    <PaymentFailed
      bill={bill}
      today={today}
      locale={locale}
      account={{ name: me.place, billHref: `${inside.bills.href}?number=${number}`, home: back }}
      actions={{ pay, check }}
      // No fields: a page of the payment service takes the number.
      cardFields={<p className="text-pretty">{labels.elsewhere}</p>}
      labels={
        comesBack
          ? { ended: (day) => `${labels.ended(day)} ${labels.goesOnOnce(bill.plan)}` }
          : { worksAgain: labels.staysStopped }
      }
    />
  );
}
