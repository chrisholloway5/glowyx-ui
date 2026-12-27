"use client";

import {
  Button,
  Checkbox,
  CheckboxGroup,
  Field,
  FieldError,
  FieldItem,
  FieldLabel,
  Fieldset,
  FieldsetLegend,
  Form,
  Input,
} from "glowyx-ui";

export default function FieldSeveral() {
  return (
    <Form aria-label="Newsletter" className="w-full max-w-sm" onFormSubmit={() => {}}>
      <Field name="email">
        <FieldLabel>Email</FieldLabel>
        <Input type="email" autoComplete="email" required />
        <FieldError />
      </Field>
      <Field name="topics">
        <Fieldset render={<CheckboxGroup />}>
          <FieldsetLegend>Topics</FieldsetLegend>
          <FieldItem>
            <FieldLabel>
              <Checkbox value="tips" /> Tips
            </FieldLabel>
          </FieldItem>
          <FieldItem>
            <FieldLabel>
              <Checkbox value="offers" /> Offers
            </FieldLabel>
          </FieldItem>
        </Fieldset>
      </Field>
      <Field name="adult">
        <FieldLabel>
          <Checkbox required /> I am 16 or older
        </FieldLabel>
        <FieldError />
      </Field>
      <Button type="submit" className="self-start">
        Subscribe
      </Button>
    </Form>
  );
}
