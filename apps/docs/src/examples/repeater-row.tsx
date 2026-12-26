"use client";

import { Field, FieldLabel, Input, Repeater, RepeaterItem } from "glowyx-ui";

const variables = [
  { key: "REGION", value: "eu-west" },
  { key: "LOG_LEVEL", value: "warn" },
  { key: "MAX_UPLOAD", value: "25 MB" },
];

export default function RepeaterRow() {
  return (
    <Repeater
      layout="row"
      name="variables"
      itemLabel="Variable"
      addLabel="Add a variable"
      empty="No variables yet."
      createItem={() => ({ key: "", value: "" })}
      defaultValue={variables}
      className="max-w-xl"
    >
      {(variable, { name }) => (
        <RepeaterItem>
          <Field name={name("key")}>
            <FieldLabel>Key</FieldLabel>
            <Input autoComplete="off" spellCheck={false} defaultValue={variable.key} />
          </Field>
          <Field name={name("value")}>
            <FieldLabel>Value</FieldLabel>
            <Input autoComplete="off" spellCheck={false} defaultValue={variable.value} />
          </Field>
        </RepeaterItem>
      )}
    </Repeater>
  );
}
