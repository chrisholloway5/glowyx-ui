"use client";

import {
  Button,
  Field,
  FieldDescription,
  FieldLabel,
  SortableHandle,
  SortableItem,
  SortableList,
} from "glowyx-ui";
import { type FormEvent, useState } from "react";

const channels: Record<string, string> = {
  email: "Email",
  phone: "Phone call",
  text: "Text message",
};

export default function SortableListInAForm() {
  const [sent, setSent] = useState("");
  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSent(new FormData(event.currentTarget).getAll("contact").join(", "));
  };
  return (
    <form onSubmit={send} className="flex w-full max-w-sm flex-col gap-4">
      <Field>
        <FieldLabel>How may we reach you?</FieldLabel>
        <SortableList
          name="contact"
          label="How may we reach you?"
          defaultValue={["email", "phone", "text"]}
          getItemLabel={(id) => channels[id] ?? id}
          numbered
        >
          {(id) => (
            <SortableItem value={id}>
              <SortableHandle />
              {channels[id]}
            </SortableItem>
          )}
        </SortableList>
        <FieldDescription>Put the best way first.</FieldDescription>
      </Field>
      <div className="flex gap-2">
        <Button type="submit">Save</Button>
        <Button type="reset" variant="outline">
          Reset
        </Button>
      </div>
      <p role="status" className="text-muted-foreground text-sm">
        {sent && `Sent: ${sent}`}
      </p>
    </form>
  );
}
