"use client";

import { InlineMessage, useNow } from "glowyx-ui";
import { OrderConfirmation } from "@/components/order-confirmation/order-confirmation";
import { orderLinks } from "@/content/order-words";
import { pages } from "@/content/pages";
import { pretendWords } from "@/content/till-words";
import { changeEmail, isPretend } from "@/lib/server";
import { useShownOrder } from "@/lib/use-shown-order";
import { OrderState } from "./order-state";

/** The end of the till, and the page that the letter leads to. */
export function Thanks() {
  const { shown, find, add } = useShownOrder();
  const now = useNow();
  if (shown.state !== "there")
    return <OrderState title={pages.thanks.title} {...{ shown, find }} />;

  const { order, email, mayFocus, again } = shown;
  const { number, changeUntil } = order;
  const isPacked = !changeUntil || (now !== null && now >= Date.parse(changeUntil));
  const onChangeEmail = async (next: string) => {
    const answer = await changeEmail({ number, email }, next);
    if (answer) return answer;
    add({ number, email: next });
    again();
    return undefined;
  };
  return (
    <>
      <OrderConfirmation
        order={{
          ...order,
          ...(changeUntil && {
            changeAddress: { href: orderLinks.ask.replace("{number}", number), until: changeUntil },
          }),
        }}
        account={false}
        focusTitle={mayFocus}
        // From then on only somebody in the shop can.
        onChangeEmail={isPacked ? null : onChangeEmail}
      />
      {isPretend && (
        <div className="mx-auto max-w-3xl px-4 pb-12">
          <InlineMessage tone="info" size="md">
            {pretendWords.placed}
          </InlineMessage>
        </div>
      )}
    </>
  );
}
