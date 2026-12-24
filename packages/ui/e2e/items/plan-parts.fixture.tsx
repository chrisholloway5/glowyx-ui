// Plan cards made of the shared parts. plan-parts.spec.ts measures some.
import { Card, CardContent, CardHeader, CardTitle } from "glowyx-ui";
import { createRoot } from "react-dom/client";
import {
  BillingPeriodProvider,
  BillingPeriodSwitch,
  PlanAction,
  PlanFeatures,
  PlanPrice,
} from "../../src/components/ui/plan-parts.js";
import type { Plan } from "../../src/lib/pricing-math.js";

const starter: Plan = {
  id: "starter",
  name: "Starter",
  description: "For one shop",
  currency: "USD",
  prices: { month: 12, year: 115 },
  features: [
    { text: "Rotas for one place" },
    { text: "Storage", value: "10 GB" },
    { text: "Audit log", included: false },
  ],
  action: { label: "Choose", href: "/start?plan=starter" },
};
const studio: Plan = {
  id: "studio",
  name: "Studio",
  description: "For a team in several places",
  currency: "USD",
  unit: "person",
  prices: { month: 24, year: 230 },
  features: [
    { text: "Rotas for ten places" },
    { text: "Storage", value: "200 GB" },
    { text: "Audit log", note: "from March" },
  ],
  action: { label: "Start with 14 days free", href: "/start?plan=studio" },
  recommended: true,
};
const hobby: Plan = {
  ...starter,
  id: "hobby",
  name: "Hobby",
  description: "To try it out",
  prices: undefined,
  price: "free",
  action: { label: "Start", href: "/start?plan=hobby" },
};
const chain: Plan = {
  ...studio,
  id: "chain",
  name: "Chain",
  description: "For fifty places and more",
  prices: undefined,
  price: "custom",
  recommended: false,
  action: { label: "Write to us", href: "mailto:sales@example.com" },
};

function Cards({ plans }: { plans: Plan[] }) {
  return (
    <div
      style={{
        display: "grid",
        gap: 24,
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 17rem), 1fr))",
      }}
    >
      {plans.map((plan) => (
        <Card key={plan.id} data-testid={plan.id}>
          <CardHeader>
            <CardTitle>{plan.name}</CardTitle>
            <p style={{ margin: 0 }}>{plan.description}</p>
          </CardHeader>
          <CardContent style={{ display: "grid", gap: 20 }}>
            <PlanPrice plan={plan} size="lg" locale="en-US" />
            <PlanAction plan={plan} />
            <PlanFeatures
              features={plan.features}
              heading={plan.recommended ? "Everything in Starter, and" : undefined}
            />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function PlanScenes() {
  return (
    <div
      style={{
        display: "grid",
        gap: 48,
        width: "100%",
        boxSizing: "border-box",
        padding: 16,
        maxWidth: 800,
        margin: "0 auto",
      }}
    >
      <BillingPeriodProvider data-testid="switch">
        <BillingPeriodSwitch plans={[starter, studio]} className="mb-6 justify-center" />
        <Cards plans={[starter, studio]} />
      </BillingPeriodProvider>
      <Cards plans={[hobby, chain]} />
      <div>
        <PlanPrice plan={studio} locale="en-US" />
        <PlanFeatures columns={2} features={[...starter.features, ...studio.features]} />
      </div>
    </div>
  );
}

const root = typeof document === "undefined" ? null : document.getElementById("root");
if (root) createRoot(root).render(<PlanScenes />);
