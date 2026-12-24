"use client";

import { type CouponCode, CouponField } from "glowyx-ui";
import { useState } from "react";

export default function CouponFieldFromALink() {
  // From the address of the page, as in /cart?code=AUTUMN15.
  const code = "AUTUMN15";
  const [codes, setCodes] = useState<CouponCode[]>([]);
  return (
    <CouponField
      className="max-w-sm"
      currency="EUR"
      locale="en-IE"
      defaultCode={code}
      codes={codes}
      maxCodes={1}
      onApply={async (typed) => {
        await new Promise((resolve) => setTimeout(resolve, 700));
        if (typed !== code) return { error: "" };
        setCodes([{ code, label: "15% off", saving: "14.70" }]);
      }}
      onRemove={() => setCodes([])}
    />
  );
}
