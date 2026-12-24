import {
  Checkbox,
  CheckboxGroup,
  Field,
  FieldItem,
  FieldLabel,
  Fieldset,
  FieldsetLegend,
} from "glowyx-ui";

const notifications = ["comments", "mentions", "releases"];

export default function CheckboxGroupExample() {
  return (
    <Field name="notifications" className="w-full max-w-sm">
      <Fieldset render={<CheckboxGroup allValues={notifications} defaultValue={["comments"]} />}>
        <FieldsetLegend>Email notifications</FieldsetLegend>
        <FieldItem>
          <FieldLabel>
            <Checkbox parent /> All notifications
          </FieldLabel>
        </FieldItem>
        <FieldItem>
          <FieldLabel>
            <Checkbox value="comments" /> Comments
          </FieldLabel>
        </FieldItem>
        <FieldItem>
          <FieldLabel>
            <Checkbox value="mentions" /> Mentions
          </FieldLabel>
        </FieldItem>
        <FieldItem>
          <FieldLabel>
            <Checkbox value="releases" /> New releases
          </FieldLabel>
        </FieldItem>
      </Fieldset>
    </Field>
  );
}
