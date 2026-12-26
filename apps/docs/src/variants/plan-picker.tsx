import { PlanPicker, type PlanPickerOption } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type planPicker from "../content/items/plan-picker.ts";

const plan = (id: string, name: string, month: number, year?: number): PlanPickerOption => ({
  id,
  name,
  description: "For a small team.",
  currency: "EUR",
  prices: { month, year },
  features: [],
  action: { label: "Talk to us", href: "#talk" },
});

export default function PlanPickerVariant({
  layout,
  size,
  state,
}: CombinationOf<typeof planPicker>) {
  return (
    <div className="w-full min-w-0 overflow-x-auto p-1">
      <PlanPicker
        layout={layout}
        size={size}
        plans={[
          plan("starter", "Starter", 9, 90),
          state === "not in this period"
            ? plan("studio", "Studio", 24)
            : plan("studio", "Studio", 24, 240),
        ]}
        defaultPeriod={state === "not in this period" ? "year" : "month"}
        defaultValue={state === "chosen" ? "studio" : null}
        current={state === "current" ? { plan: "studio", period: "month" } : undefined}
        recommended={
          state === "recommended"
            ? { plan: "studio", reason: "It holds all of your projects." }
            : undefined
        }
        disabledPlans={
          state === "too small" ? { starter: "You have 12 people, this holds 5." } : undefined
        }
        className={layout === "cards" ? "w-[41rem]" : undefined}
      />
    </div>
  );
}
