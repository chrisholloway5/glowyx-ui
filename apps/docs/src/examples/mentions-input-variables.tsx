"use client";

import { Field, FieldDescription, FieldLabel, MentionsInput } from "glowyx-ui";

const variables = [
  { id: "customer.name", label: "Customer's name", description: "Mina Sato" },
  { id: "order.number", label: "Order number", description: "20418" },
  { id: "order.date", label: "Date of the order", description: "3 June" },
  // Somebody who knows its name can write it out.
].map((variable) => ({ ...variable, keywords: [variable.id] }));

export default function MentionsInputVariables() {
  return (
    <Field name="template" className="w-full max-w-md">
      <FieldLabel>Order confirmation</FieldLabel>
      <MentionsInput
        rows={5}
        triggers={[
          {
            char: "{",
            label: "Variables",
            items: variables,
            insert: ({ id }) => `{${id}}`,
          },
        ]}
        defaultValue={"Dear {customer.name},\n\nthank you for your order of {order.date}."}
      />
      <FieldDescription>{"Type { to put in something of the order."}</FieldDescription>
    </Field>
  );
}
