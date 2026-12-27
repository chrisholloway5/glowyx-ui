import { Field, FieldLabel, InstitutionPicker } from "glowyx-ui";

const schools = Array.from({ length: 500 }, (_, at) => ({
  id: `${at}`,
  name: `Northfield Interdisciplinary College of Applied Sciences ${at}`,
  town: "Leeds",
}));

export function Remembering() {
  return (
    <div style={{ fontFamily: "Arial", padding: 16, maxWidth: 420 }}>
      <Field>
        <FieldLabel>School</FieldLabel>
        <InstitutionPicker
          institutions={schools}
          rememberKey="school"
          getHref={({ id }) => `#sign-in-${id}`}
        />
      </Field>
    </div>
  );
}

export function Missing() {
  return (
    <div style={{ fontFamily: "Arial", padding: 16, maxWidth: 420 }}>
      <Field>
        <FieldLabel>School</FieldLabel>
        <InstitutionPicker institutions={schools} notListed={<a href="#help">Ask us</a>} />
      </Field>
    </div>
  );
}
