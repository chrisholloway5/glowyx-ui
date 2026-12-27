"use client";

import {
  Button,
  Checkbox,
  Field,
  FieldLabel,
  Form,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
  useEnterToNext,
} from "glowyx-ui";
import { useRef, useState } from "react";

const depots = { north: "North gate", south: "South gate", quay: "The quay" };

export default function UseEnterToNextAddress() {
  const form = useRef<HTMLFormElement>(null);
  const [sent, setSent] = useState(0);
  useEnterToNext(form);

  return (
    <Form
      ref={form}
      className="w-full max-w-sm"
      onSubmit={(event) => {
        event.preventDefault();
        setSent(sent + 1);
      }}
    >
      <Field name="plate">
        <FieldLabel>Number plate</FieldLabel>
        <Input defaultValue="KA 204" />
      </Field>
      <Field name="depot">
        <FieldLabel>Gate</FieldLabel>
        <Select items={depots} defaultValue="north">
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(depots).map(([id, name]) => (
              <SelectItem key={id} value={id}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field name="load">
        <FieldLabel>Load, one per line</FieldLabel>
        <Textarea rows={2} />
      </Field>
      <Field name="cooled" className="flex-row items-center">
        <Checkbox />
        <FieldLabel>Has to be cooled</FieldLabel>
      </Field>
      <Button type="submit">Let it in</Button>
      <p role="status" className="min-h-5 text-muted-foreground text-sm">
        {sent > 0 && `Sent ${sent === 1 ? "once" : `${sent} times`}.`}
      </p>
    </Form>
  );
}
