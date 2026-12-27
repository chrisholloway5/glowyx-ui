"use client";

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  Field,
  FieldLabel,
  OrgChart,
  OrgChartNode,
} from "glowyx-ui";
import { useState } from "react";

const people = [
  { id: "vera", name: "Vera Lindqvist", role: "Head of the hospital", lead: null },
  { id: "amir", name: "Amir Rahimi", role: "Surgery", lead: "vera" },
  { id: "joan", name: "Joan Pereira", role: "Nursing", lead: "vera" },
  { id: "karl", name: "Karl Weiss", role: "House and kitchen", lead: "vera" },
  { id: "nina", name: "Nina Kovac", role: "Theatre 1", lead: "amir" },
  { id: "paul", name: "Paul Mensah", role: "Theatre 2", lead: "amir" },
  { id: "rosa", name: "Rosa Delgado", role: "Ward 1", lead: "joan" },
  { id: "finn", name: "Finn Murphy", role: "Ward 2", lead: "joan" },
  { id: "aiko", name: "Aiko Mori", role: "Night nurse", lead: "finn" },
  { id: "emil", name: "Emil Larsen", role: "Day nurse", lead: "finn" },
  { id: "lucy", name: "Lucy Grant", role: "Kitchen", lead: "karl" },
];
type Person = (typeof people)[number];

export default function OrgChartFind() {
  const [found, setFound] = useState<Person | null>(null);

  return (
    <div className="flex w-full flex-col gap-6">
      <Field className="w-full max-w-xs">
        <FieldLabel>Find somebody</FieldLabel>
        <Combobox
          items={people}
          value={found}
          onValueChange={setFound}
          itemToStringLabel={(person: Person) => person.name}
        >
          <ComboboxInput placeholder="e.g. Aiko" />
          <ComboboxContent>
            <ComboboxEmpty>Nobody with this name.</ComboboxEmpty>
            <ComboboxList>
              {(person: Person) => (
                <ComboboxItem key={person.id} value={person}>
                  {person.name}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </Field>
      <OrgChart
        label="Hospital"
        nodes={people}
        getParentId={(person) => person.lead}
        getLabel={(person) => person.name}
        focusId={found?.id}
      >
        {(person) => <OrgChartNode description={person.role} />}
      </OrgChart>
    </div>
  );
}
