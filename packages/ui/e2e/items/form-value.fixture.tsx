// Controls drawn by hand, in Form and in a plain form.
import { Button, Field, FieldError, FieldLabel, Form, FormValue } from "glowyx-ui";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";

function Stars({ name, required }: { name?: string; required?: boolean }) {
  const first = useRef<HTMLButtonElement>(null);
  const [value, setValue] = useState<string | null>(null);
  return (
    <FormValue name={name} value={value} required={required} focusRef={first}>
      {({ invalid: _, "aria-required": __, ...field }) => (
        <fieldset aria-label="Stars" {...field}>
          {["1", "2", "3"].map((star, i) => (
            <button
              key={star}
              ref={i === 0 ? first : undefined}
              type="button"
              aria-pressed={star === value}
              onClick={() => setValue(star)}
            >
              {star}
            </button>
          ))}
        </fieldset>
      )}
    </FormValue>
  );
}

function Page() {
  const [sent, setSent] = useState("");
  return (
    <>
      <Form data-testid="form" onFormSubmit={(values) => setSent(JSON.stringify(values))}>
        <Field name="stars">
          <FieldLabel>Rating</FieldLabel>
          <Stars required />
          <FieldError>Give at least one star.</FieldError>
        </Field>
        <Button type="submit">Send the form</Button>
      </Form>
      <form
        data-testid="plain"
        style={{ position: "relative" }}
        onSubmit={(event) => {
          event.preventDefault();
          setSent(new URLSearchParams([...new FormData(event.currentTarget)] as never).toString());
        }}
      >
        <Stars name="stars" required />
        <button type="submit">Send the plain form</button>
      </form>
      <output>{sent}</output>
      <div data-testid="scroller" style={{ height: 100, overflow: "auto" }}>
        <div style={{ height: 3000 }} />
        <Field name="far">
          <FieldLabel>Far down</FieldLabel>
          <Stars />
        </Field>
      </div>
    </>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Page />);
