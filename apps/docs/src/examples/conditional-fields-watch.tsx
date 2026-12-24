import {
  Button,
  ConditionalFields,
  Field,
  FieldError,
  FieldLabel,
  Form,
  Input,
  NativeSelect,
} from "glowyx-ui";

export default function ConditionalFieldsWatch() {
  return (
    <Form aria-label="Order" className="w-full max-w-sm">
      <Field name="reason">
        <FieldLabel>Why do you send it back?</FieldLabel>
        <NativeSelect defaultValue="other">
          <option value="size">It doesn’t fit</option>
          <option value="broken">It arrived broken</option>
          <option value="other">Something else</option>
        </NativeSelect>
      </Field>
      <ConditionalFields name="reason" is="other" defaultShown variant="plain">
        <Field name="reason-text">
          <FieldLabel>What was it?</FieldLabel>
          <Input required />
          <FieldError match="valueMissing">Tell us in a few words.</FieldError>
        </Field>
      </ConditionalFields>
      <div className="flex gap-2">
        <Button type="submit">Send</Button>
        <Button type="reset" variant="outline">
          Start again
        </Button>
      </div>
    </Form>
  );
}
