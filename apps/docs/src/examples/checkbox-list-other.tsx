import { CheckboxList, CheckboxListOther, Field, FieldLabel } from "glowyx-ui";

const sources = [
  { value: "friend", label: "A friend or colleague" },
  { value: "search", label: "A search engine" },
  { value: "podcast", label: "A podcast" },
  { value: "event", label: "A talk or an event" },
];

export default function CheckboxListOtherExample() {
  return (
    <Field name="source" className="w-full max-w-sm">
      <FieldLabel>How did you hear about us?</FieldLabel>
      <CheckboxList options={sources} defaultValue={["podcast", "other"]}>
        <CheckboxListOther
          inputName="source-text"
          inputRequired
          defaultText="A poster at the station"
        />
      </CheckboxList>
    </Field>
  );
}
