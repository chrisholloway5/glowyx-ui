import { InlineMessage } from "glowyx-ui";
import type { Bills } from "@/lib/acts";

/** What became of a change of the plan, for whoever has left the page that waited for the bank. */
export function BankSays({ isUnderWay, wasRefused }: Pick<Bills, "isUnderWay" | "wasRefused">) {
  if (isUnderWay) {
    return (
      <InlineMessage tone="info" role="status">
        Your bank hasn’t answered yet. This page looks again by itself, and nothing has to be paid a
        second time.
      </InlineMessage>
    );
  }
  if (!wasRefused) return null;
  return (
    <InlineMessage tone="warning" role="status">
      Your bank has refused the payment for the change of your plan. Nothing was charged, and the
      plan is as it was. Ask your bank why, or take another card.
    </InlineMessage>
  );
}
