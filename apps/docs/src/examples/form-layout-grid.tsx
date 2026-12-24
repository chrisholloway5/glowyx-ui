import { Field, FieldDescription, FieldLabel, FormGrid, FormGridItem, Input } from "glowyx-ui";

export default function FormLayoutGrid() {
  return (
    <FormGrid columns={6} minField="9rem" className="max-w-2xl">
      <FormGridItem span="full">
        <Field name="street">
          <FieldLabel>Street and number</FieldLabel>
          <Input autoComplete="street-address" />
        </Field>
      </FormGridItem>
      <FormGridItem span={2}>
        <Field name="postcode">
          <FieldLabel>Postcode</FieldLabel>
          <Input autoComplete="postal-code" />
        </Field>
      </FormGridItem>
      <FormGridItem span={4}>
        <Field name="city">
          <FieldLabel>Town or city</FieldLabel>
          <Input autoComplete="address-level2" />
        </Field>
      </FormGridItem>
      <FormGridItem span={3}>
        <Field name="phone">
          <FieldLabel>Phone</FieldLabel>
          <Input type="tel" autoComplete="tel" />
          <FieldDescription>Only for questions about the delivery.</FieldDescription>
        </Field>
      </FormGridItem>
      <FormGridItem span={3}>
        <Field name="note">
          <FieldLabel>Where to leave the parcel if nobody opens the door</FieldLabel>
          <Input />
        </Field>
      </FormGridItem>
    </FormGrid>
  );
}
