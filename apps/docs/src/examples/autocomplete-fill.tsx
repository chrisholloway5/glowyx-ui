"use client";

import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
  Field,
  FieldLabel,
  Input,
} from "glowyx-ui";
import { useState } from "react";

interface Customer {
  id: string;
  name: string;
  street: string;
  town: string;
}

const customers: Customer[] = [
  { id: "c1", name: "Anna Schmidt", street: "Elm Street 4", town: "Leeds" },
  { id: "c2", name: "Anna Schmidt", street: "Oak Road 12", town: "York" },
  { id: "c3", name: "Omar Haddad", street: "Mill Lane 7", town: "Leeds" },
  { id: "c4", name: "Priya Nair", street: "Station Road 31", town: "Bath" },
];

export default function AutocompleteFill() {
  const [address, setAddress] = useState({ street: "", town: "" });

  return (
    <div className="grid w-full max-w-md gap-4 sm:grid-cols-2">
      <Field name="customer" className="sm:col-span-2">
        <FieldLabel>Customer</FieldLabel>
        <Autocomplete
          items={customers}
          itemToStringValue={(customer: Customer) => customer.name}
          onItemSelect={({ street, town }: Customer) => setAddress({ street, town })}
        >
          <AutocompleteInput placeholder="A new name, or one you know" />
          <AutocompleteContent>
            <AutocompleteList>
              {(customer: Customer) => (
                <AutocompleteItem key={customer.id} value={customer}>
                  <span className="grid">
                    <span>{customer.name}</span>
                    <span className="text-muted-foreground text-xs">
                      {customer.street}, {customer.town}
                    </span>
                  </span>
                </AutocompleteItem>
              )}
            </AutocompleteList>
          </AutocompleteContent>
        </Autocomplete>
      </Field>
      <Field name="street">
        <FieldLabel>Street</FieldLabel>
        <Input
          value={address.street}
          onChange={(event) => setAddress({ ...address, street: event.target.value })}
        />
      </Field>
      <Field name="town">
        <FieldLabel>Town</FieldLabel>
        <Input
          value={address.town}
          onChange={(event) => setAddress({ ...address, town: event.target.value })}
        />
      </Field>
    </div>
  );
}
