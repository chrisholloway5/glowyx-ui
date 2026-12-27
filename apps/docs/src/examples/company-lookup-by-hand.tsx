"use client";

import { type Company, CompanyLookup, Field, FieldLabel, Input } from "glowyx-ui";

const companies: Company[] = [
  {
    id: "1",
    name: "Nordwind GmbH",
    form: "GmbH",
    number: "1234",
    numberLabel: "HRB",
    address: ["Hafenstraße 1", "Hamburg"],
    state: "active",
  },
  {
    id: "2",
    name: "Nordwind GmbH",
    form: "GmbH",
    number: "99",
    numberLabel: "HRB",
    address: ["Marktplatz 2", "Bremen"],
    state: "closed",
    since: "2024",
  },
  {
    id: "3",
    name: "Quill and Fern Ltd",
    number: "08812",
    address: ["4 Mill Lane", "Leeds"],
    state: "closing",
    since: "2027-02-01",
  },
];

// Stands in for your register.
async function findCompanies({ query }: { query: string }) {
  const wanted = query.toLowerCase();
  return {
    items: companies.filter(({ name, number }) =>
      `${name} ${number}`.toLowerCase().includes(wanted),
    ),
  };
}

export default function CompanyLookupByHand() {
  return (
    <Field className="w-full max-w-md">
      <FieldLabel>Company</FieldLabel>
      <CompanyLookup
        load={findCompanies}
        name="company"
        byHand={(typed) => (
          <Input aria-label="Company name" name="companyName" defaultValue={typed} />
        )}
      />
    </Field>
  );
}
