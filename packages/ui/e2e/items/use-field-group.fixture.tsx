// A control of two inputs, in Form, in a plain form and far down in a box that scrolls.
import { Field, FieldError, FieldGroupInput, FieldLabel, Form, useFieldGroup } from "glowyx-ui";
import { useState } from "react";
import { createPortal } from "react-dom";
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

/** A day whose calendar stands elsewhere in the page. */
function Picker() {
  const { rootProps, partProps, inputProps } = useFieldGroup({ defaultValue: "2026-12-24" });
  return (
    <div {...rootProps} style={{ position: "relative" }}>
      <input aria-label="Day" {...partProps} defaultValue="24" />
      <FieldGroupInput {...inputProps} />
      {createPortal(<input aria-label="In the popup" />, document.body)}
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
      <Field data-testid="picker">
        <Picker />
      </Field>
      <div style={{ height: 100, overflow: "auto" }}>
        <div style={{ height: 3000 }} />
        <Time />
      </div>
    </>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Page />);
