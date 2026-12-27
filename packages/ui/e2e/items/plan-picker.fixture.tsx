import {
  PlanFeatures,
  PlanPicker,
  PlanPickerChange,
  type PlanPickerOption,
  PlanPickerPlan,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const action = { label: "Talk to us", href: "#talk" };

const plan = (
  id: string,
  name: string,
  month: number,
  more: Partial<PlanPickerOption> = {},
): PlanPickerOption =>
  ({
    id,
    name,
    description: "For a small team.",
    currency: "EUR",
    prices: { month, year: month * 10 },
    features: [{ text: `Everything in ${name}` }],
    action,
    ...more,
  }) as PlanPickerOption;

const starter = plan("starter", "Starter", 9);
const studio = plan("studio", "Studio", 24);
const agency = plan("agency", "Agency", 79);
const group = plan("group", "Group", 0, { price: "custom", prices: undefined });

function Chosen() {
  const [value, setValue] = useState<string | null>(null);
  const [calls, setCalls] = useState(0);
  return (
    <>
      <PlanPicker
        locale="en-IE"
        plans={[starter, studio, agency, group]}
        current={{ plan: "agency", period: "month" }}
        value={value}
        onValueChange={(next) => {
          setValue(next);
          setCalls((last) => last + 1);
        }}
        renderPlan={(each) => (
          <PlanPickerPlan plan={each}>
            <PlanFeatures features={each.features} />
            <a href={`#more-${each.id}`}>More</a>
          </PlanPickerPlan>
        )}
      >
        <PlanPickerChange startsAt="now" dueNow="12.00" />
      </PlanPicker>
      <output id="chosen-value">{`${value} ${calls}`}</output>
    </>
  );
}

/** One word of forty wide letters. */
const wide = "W".repeat(40);

createRoot(document.getElementById("root") as HTMLElement).render(
  <div style={{ display: "grid", gap: 32 }}>
    <section id="chosen">
      <Chosen />
    </section>
    <section id="long" style={{ width: 220 }}>
      <PlanPicker
        locale="en-IE"
        plans={[
          plan("a", wide, 1_234_567.89, { description: wide, unit: "person" }),
          plan("b", "شركة", 24),
          group,
        ]}
        quantity={12}
        defaultValue="a"
        current={{ plan: "b", period: "month" }}
        recommended={{ plan: "a", reason: wide }}
        disabledPlans={{ b: wide }}
      >
        <PlanPickerChange
          startsAt="now"
          credit="1234567.89"
          dueNow="1234567.89"
          next={{ amount: "1234567.89", date: "2027-12-26" }}
          losses={[wide]}
        />
      </PlanPicker>
    </section>
  </div>,
);
