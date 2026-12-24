import {
  Checkbox,
  ConditionalFields,
  Field,
  FieldLabel,
  Form,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const lands = { de: "Germany", ch: "Switzerland" };

createRoot(document.getElementById("root") as HTMLElement).render(
  <Form style={{ width: 320, padding: 24 }}>
    <Field name="other">
      <FieldLabel>
        <Checkbox /> Another address
      </FieldLabel>
    </Field>
    <ConditionalFields name="other" submitHidden>
      <Field name="street">
        <FieldLabel>Street</FieldLabel>
        <Input defaultValue="Elm Road 4" />
      </Field>
      <Field name="land">
        <FieldLabel>Country</FieldLabel>
        <Select items={lands} defaultValue="de">
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(lands).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <ConditionalFields name="land" is="ch">
        <Field name="canton">
          <FieldLabel>Canton</FieldLabel>
          <Input />
        </Field>
      </ConditionalFields>
    </ConditionalFields>
    <Field name="note">
      <FieldLabel>Note</FieldLabel>
      <Input />
    </Field>
  </Form>,
);
