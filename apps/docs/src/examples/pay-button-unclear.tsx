"use client";

import { type PayAnswer, PayButton, type PayCheck } from "glowyx-ui";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Stands for a provider whose answer got lost on the way. */
async function pay(): Promise<PayAnswer> {
  await wait(1500);
  return { status: "unclear" };
}

/** Asks your server, which has heard of the payment by now. */
async function check(): Promise<PayCheck> {
  await wait(1500);
  return "paid";
}

export default function PayButtonUnclear() {
  return (
    <div className="w-full max-w-sm">
      <PayButton amount="64.90" currency="EUR" locale="en-IE" onPay={pay} onCheck={check} />
    </div>
  );
}
