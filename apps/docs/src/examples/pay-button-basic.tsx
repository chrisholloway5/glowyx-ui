"use client";

import { PayButton } from "glowyx-ui";

/** Stands for your payment provider. */
async function pay() {
  await new Promise((resolve) => setTimeout(resolve, 2000));
}

export default function PayButtonBasic() {
  return (
    <div className="w-full max-w-sm">
      <PayButton amount="64.90" currency="EUR" locale="en-IE" onPay={pay} />
    </div>
  );
}
