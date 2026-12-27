import { createRoot } from "react-dom/client";
import {
  CustomerCard,
  CustomerCardFacts,
  CustomerCardSection,
} from "../../src/components/ui/customer-card.js";

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <div style={{ width: "16rem" }}>
      <CustomerCard
        name="Anastasia Maximiliane von Hohenstein-Ruiz"
        detail="Nordwind Bakery and Sons · Team plan since 2023"
        notice="Payment overdue"
        locale="en-US"
      >
        <CustomerCardFacts
          items={[
            {
              label: "Email",
              value: "anastasia.maximiliane.hohenstein@nordwind-bakery.example",
              copy: "x",
            },
            { label: "Plan", value: "Team" },
          ]}
        />
        <CustomerCardSection title="Open cases" count={12} status="error" onRetry={() => {}}>
          x
        </CustomerCardSection>
      </CustomerCard>
    </div>,
  );
