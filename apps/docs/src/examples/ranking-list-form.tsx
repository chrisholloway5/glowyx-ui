"use client";

import {
  Button,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Form,
  RankingList,
} from "glowyx-ui";
import { useState } from "react";

const topics = [
  { value: "search", label: "A faster search" },
  { value: "offline", label: "Working offline" },
  { value: "shortcuts", label: "More shortcuts" },
  { value: "export", label: "Export as a table" },
];

export default function RankingListForm() {
  const [order, setOrder] = useState<string[]>([]);

  return (
    <Form
      aria-label="Survey"
      className="w-full max-w-sm"
      onSubmit={(event) => {
        event.preventDefault();
        setOrder(new FormData(event.currentTarget).getAll("topics").map(String));
      }}
    >
      <Field name="topics">
        <FieldLabel>What should we build next?</FieldLabel>
        <FieldDescription>The most important first.</FieldDescription>
        <RankingList required items={topics} />
        <FieldError match="valueMissing">Move something, or keep this order.</FieldError>
      </Field>
      <Button type="submit" className="self-start">
        Send
      </Button>
      <p role="status" className="text-sm empty:-mt-6">
        {order.length > 0 && `Sent: ${order.join(", ")}`}
      </p>
    </Form>
  );
}
