import { Button, Field, FieldError, FieldLabel, Form, Input } from "glowyx-ui";

/** Longer than a window, so that its button is far from the first field. */
export const Long = () => (
  <Form style={{ width: 280 }}>
    <Field name="name">
      <FieldLabel>Name</FieldLabel>
      <Input required />
      <FieldError>Enter your name.</FieldError>
    </Field>
    <div style={{ height: 2000 }} />
    <Button type="submit">Send</Button>
  </Form>
);
