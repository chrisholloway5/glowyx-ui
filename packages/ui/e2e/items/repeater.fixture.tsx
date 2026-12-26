import {
  Button,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Form,
  Input,
  Repeater,
  RepeaterItem,
  type RepeaterOwnProps,
} from "glowyx-ui";
import { useState } from "react";

const names = ["Ada", "Bo", "Cleo"];

function People(props: Partial<Omit<RepeaterOwnProps<string>, "children">>) {
  return (
    <Repeater
      name="people"
      itemLabel="Person"
      createItem={() => ""}
      defaultValue={names}
      {...props}
    >
      {(person, { name, index }) => (
        <RepeaterItem>
          <Field name={name("name")} invalid={person === "Bo" || undefined}>
            <FieldLabel>Name</FieldLabel>
            <Input defaultValue={person} />
            {index === 2 && <FieldDescription>As in the passport.</FieldDescription>}
            <FieldError>Bo is not on the list.</FieldError>
          </Field>
          <Field name={name("photo")}>
            <FieldLabel>Photo</FieldLabel>
            <Input type="file" />
          </Field>
        </RepeaterItem>
      )}
    </Repeater>
  );
}

export const Cards = () => <People order="handle" />;
export const Rows = () => <People layout="row" order="buttons" />;
/** Three fields need more room to stand in a line. */
export const ThreeColumns = () => <People layout="row" columns={[1, 1, 1]} />;

/** Shows what was sent. */
export function Sent() {
  const [sent, setSent] = useState("");
  return (
    <Form onFormSubmit={(values) => setSent(JSON.stringify(values))}>
      <Repeater name="tags" createItem={() => ""} defaultValue={["a", "b", "c"]}>
        {(tag, { name }) => (
          <RepeaterItem>
            <Field name={name()}>
              <FieldLabel>Tag</FieldLabel>
              <Input defaultValue={tag} required />
              <FieldError />
            </Field>
          </RepeaterItem>
        )}
      </Repeater>
      <Button type="submit">Send</Button>
      <output>{sent}</output>
    </Form>
  );
}
