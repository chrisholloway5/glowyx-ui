import {
  AddOnGroup,
  AddOnOption,
  AddOnPicker,
  Button,
  Field,
  FieldError,
  FieldLabel,
  Form,
  Input,
} from "glowyx-ui";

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

const names = ["Tomato", "Garlic", "Pepper", "Walnut", "Basil", "Lemon", "Mustard", "Herb"];

/** The same with a group of choices, of which one is needed and none is a Field's own control. */
const Choices = ({ most, count = 3 }: { most?: number; count?: number }) => (
  <Form style={{ width: 280 }}>
    <div style={{ height: 300 }} />
    <AddOnPicker currency="EUR">
      <AddOnGroup name="sauce" label="Sauce" min={1} max={most}>
        {names.slice(0, count).map((name) => (
          <AddOnOption key={name} value={name} label={name} />
        ))}
      </AddOnGroup>
    </AddOnPicker>
    <div style={{ height: 2000 }} />
    <Button type="submit">Send</Button>
  </Form>
);
export const One = () => <Choices most={1} />;
export const Some = () => <Choices />;
export const OneOfMany = () => <Choices most={1} count={8} />;
