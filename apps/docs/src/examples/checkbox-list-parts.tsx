import { CheckboxList, CheckboxListAll, CheckboxListItem, Field, FieldLabel } from "glowyx-ui";

export default function CheckboxListParts() {
  return (
    <Field name="alerts" className="w-full max-w-sm">
      <FieldLabel>What may we write to you about?</FieldLabel>
      <CheckboxList defaultValue={["security"]}>
        <CheckboxListAll label="Everything" />
        <CheckboxListItem
          value="security"
          label="Sign-ins and passwords"
          description="Always sent, as they protect your account."
          disabled
        />
        <CheckboxListItem value="invoices" label="Invoices" />
        <CheckboxListItem value="news" label="News, once a month" />
      </CheckboxList>
    </Field>
  );
}
