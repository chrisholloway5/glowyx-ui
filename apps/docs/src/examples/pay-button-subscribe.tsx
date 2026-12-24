"use client";

import { Link, type PayAnswer, PayButton } from "glowyx-ui";

/** Stands for a card that is refused. */
async function subscribe(): Promise<PayAnswer> {
  await new Promise((resolve) => setTimeout(resolve, 1500));
  return { error: "Your card has expired.", notCharged: true };
}

export default function PayButtonSubscribe() {
  return (
    <div className="w-full max-w-sm">
      <PayButton
        action="subscribe"
        amount={12}
        currency="EUR"
        locale="en-IE"
        labels={{ subscribe: (total) => `Subscribe for ${total} a month` }}
        terms={
          <>
            It renews every month until you cancel. By subscribing you agree to the{" "}
            <Link href="#terms">terms</Link>.
          </>
        }
        onPay={subscribe}
      />
    </div>
  );
}
