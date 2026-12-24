import { CouponField, type CouponFieldProps } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type couponField from "../content/items/coupon-field.ts";

const states: Record<CombinationOf<typeof couponField>["state"], CouponFieldProps> = {
  collapsed: {},
  open: { defaultOpen: true },
  checking: { defaultCode: "SPRING", pending: true },
  refused: { defaultCode: "OLD", error: "This code expired on 3 May." },
  applied: {
    maxCodes: 1,
    codes: [{ code: "SPRING", label: "10% off", saving: "9.80" }],
    onRemove: () => {},
  },
  automatic: {
    maxCodes: 0,
    codes: [{ code: "Two mugs", label: "10% off", saving: "3.20", automatic: true }],
  },
  "no longer valid": {
    maxCodes: 1,
    codes: [{ code: "SPRING", label: "10% off", error: "Needs goods for €50." }],
    onRemove: () => {},
  },
};

export default function CouponFieldVariant({ size, state }: CombinationOf<typeof couponField>) {
  return (
    <CouponField
      size={size}
      currency="EUR"
      locale="en-IE"
      className="w-72 max-w-full"
      {...states[state]}
    />
  );
}
