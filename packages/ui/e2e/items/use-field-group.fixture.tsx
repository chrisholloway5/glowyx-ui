// A control of two inputs, in Form, in a plain form and far down in a box that scrolls.
import { Field, FieldError, FieldGroupInput, FieldLabel, Form, useFieldGroup } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Time() {
  const { value, setValue, rootProps, partProps, inputProps } = useFieldGroup({
    name: ["hours", "minutes"],
    required: true,
  });
  return (
    <div {...rootProps} style={{ position: "relative" }}>
      {["Hours", "Minutes"].map((name, i) => (
        <input
          key={name}
          aria-label={name}
          {...partProps}
          value={value[i] ?? ""}
          onChange={(event) =>
            setValue(value.map((old, at) => (at === i ? event.target.value : old)))
          }
        />
      ))}
      <FieldGroupInput {...inputProps} />
    </div>
  );
}

function Page() {
  const [sent, setSent] = useState<string[]>([]);
  const send = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new URLSearchParams([...new FormData(event.currentTarget)] as [string, string][]);
    setSent((before) => [...before, data.toString()]);
  };
  return (
    <>
      <Form data-testid="form" onSubmit={send}>
        <Field name="start" validationMode="onBlur">
          <FieldLabel>Starts at</FieldLabel>
          <Time />
          <FieldError />
        </Field>
        <button type="submit">Send the form</button>
      </Form>
      <form data-testid="plain" onSubmit={send}>
        <Time />
        <button type="submit">Send the plain form</button>
      </form>
      <form data-testid="bare" onSubmit={send}>
        <Time />
      </form>
      <output>{sent.join(" ")}</output>
      <div style={{ height: 100, overflow: "auto" }}>
        <div style={{ height: 3000 }} />
        <Time />
      </div>
    </>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Page />);
