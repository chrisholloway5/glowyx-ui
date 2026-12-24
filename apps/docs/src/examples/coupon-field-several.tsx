"use client";

import { type CouponCode, CouponField } from "glowyx-ui";
import { useState } from "react";

/** What your server knows. FREESHIP and WELCOME5 can be used together. */
const known: Record<string, CouponCode> = {
  FREESHIP: { code: "FREESHIP", label: "Free delivery", saving: "4.90" },
  WELCOME5: { code: "WELCOME5", label: "For new customers", saving: "5.00" },
};

export default function CouponFieldSeveral() {
  const [codes, setCodes] = useState<CouponCode[]>([
    { code: "Two mugs", label: "10% off", saving: "3.20", automatic: true },
    { code: "FREESHIP", label: "Free delivery", saving: "4.90" },
  ]);
  return (
    <CouponField
      className="max-w-sm"
      currency="EUR"
      locale="en-IE"
      defaultOpen
      codes={codes}
      onApply={(code) => {
        const coupon = known[code];
        if (!coupon) return { error: `${code} is not known. Try WELCOME5.` };
        setCodes((now) => [...now, coupon]);
      }}
      onRemove={(code) => setCodes((now) => now.filter((one) => one.code !== code))}
    />
  );
}
