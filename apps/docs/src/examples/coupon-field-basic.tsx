"use client";

import { type CouponCode, CouponField } from "glowyx-ui";
import { useState } from "react";

/** Stands for your server. Try SPRING and OLD. */
async function check(code: string): Promise<{ error?: string }> {
  await new Promise((resolve) => setTimeout(resolve, 700));
  if (code.toUpperCase() === "SPRING") return {};
  return { error: code.toUpperCase() === "OLD" ? "This code expired on 3 May." : "" };
}

export default function CouponFieldBasic() {
  const [codes, setCodes] = useState<CouponCode[]>([]);
  return (
    <CouponField
      className="max-w-sm"
      currency="EUR"
      locale="en-IE"
      codes={codes}
      maxCodes={1}
      onApply={async (code) => {
        const answer = await check(code);
        if (answer.error === undefined) setCodes([{ code, label: "10% off", saving: "9.80" }]);
        return answer;
      }}
      onRemove={() => setCodes([])}
    />
  );
}
