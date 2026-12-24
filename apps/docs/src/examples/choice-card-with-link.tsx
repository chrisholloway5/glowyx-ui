"use client";

import {
  Button,
  ChoiceCardDescription,
  ChoiceCardGroup,
  ChoiceCardMeta,
  ChoiceCardTitle,
  Field,
  FieldError,
  FieldLabel,
  Form,
  Link,
  RadioCard,
  RadioGroup,
} from "glowyx-ui";
import { useState } from "react";

const regions = [
  { value: "eu", title: "Europe", text: "Kept in Ireland and Sweden.", href: "#europe" },
  { value: "us", title: "United States", text: "Kept in Ohio and Oregon.", href: "#united-states" },
];

export default function ChoiceCardWithLink() {
  const [sent, setSent] = useState("");

  return (
    <Form<{ region: string }>
      aria-label="New workspace"
      className="w-full max-w-md"
      onFormSubmit={({ region }) => setSent(`Your data will be kept in: ${region}.`)}
    >
      <Field name="region">
        <FieldLabel>Where to keep your data</FieldLabel>
        <RadioGroup required>
          <ChoiceCardGroup>
            {regions.map(({ value, title, text, href }) => (
              <RadioCard key={value} value={value}>
                <ChoiceCardTitle>{title}</ChoiceCardTitle>
                <ChoiceCardDescription>{text}</ChoiceCardDescription>
                <ChoiceCardMeta interactive>
                  <Link href={href} aria-label={`Details on ${title}`}>
                    Details
                  </Link>
                </ChoiceCardMeta>
              </RadioCard>
            ))}
          </ChoiceCardGroup>
        </RadioGroup>
        <FieldError match="valueMissing">Choose a region.</FieldError>
      </Field>
      <Button type="submit" className="self-start">
        Create workspace
      </Button>
      <p role="status" className="text-sm empty:-mt-6">
        {sent}
      </p>
    </Form>
  );
}
