import { type Company, CompanyLookup, Field, FieldLabel } from "glowyx-ui";

const companies: Company[] = [
  {
    id: "1",
    name: "Nordwind Schifffahrtsversicherungsgesellschaft mbH",
    number: "1234",
    numberLabel: "HRB",
    address: ["Hafenstraße 1", "Hamburg"],
    state: "active",
  },
  { id: "2", name: "Nordwind GmbH", address: ["Bremen"], state: "closed", since: "2024" },
];

export function Single() {
  return (
    <form data-testid="form" style={{ fontFamily: "Arial", padding: 16, maxWidth: 480 }}>
      <Field>
        <FieldLabel>Company</FieldLabel>
        <CompanyLookup load={async () => ({ items: companies })} name="firm" delay={0} />
      </Field>
      <button type="button">After</button>
    </form>
  );
}
