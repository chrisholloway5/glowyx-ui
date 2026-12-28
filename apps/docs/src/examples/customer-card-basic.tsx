import { CustomerCard, CustomerCardFacts, CustomerCardSection } from "glowyx-ui";

export default function CustomerCardBasic() {
  return (
    <CustomerCard
      name="Ana Ruiz"
      detail="Nordwind Bakery · Team plan since 2023"
      notice="Payment overdue since 3 May"
      locale="en-US"
    >
      <CustomerCardFacts
        items={[
          { label: "Email", value: "ana.ruiz@nordwind.example", copy: "ana.ruiz@nordwind.example" },
          { label: "Phone", value: "+1 555 0134", copy: "+15550134" },
        ]}
      />
      <CustomerCardSection title="Open cases" count={2} href="#cases">
        <ul className="flex flex-col gap-1">
          <li>Oven thermostat sends no readings</li>
          <li>Invoice for April is wrong</li>
        </ul>
      </CustomerCardSection>
      <CustomerCardSection title="Last orders" defaultOpen={false}>
        <ul className="flex flex-col gap-1">
          <li>Flour, 25 kg · 2 May</li>
          <li>Baking trays · 18 April</li>
        </ul>
      </CustomerCardSection>
      <CustomerCardSection title="Notes">
        <p>Calls before the shop opens. Prefers a call to an email.</p>
      </CustomerCardSection>
    </CustomerCard>
  );
}
