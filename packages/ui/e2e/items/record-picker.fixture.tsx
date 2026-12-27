import { Field, FieldLabel, RecordPicker } from "glowyx-ui";

const records = [
  { id: "1", name: "Aster Bakery of the Northern Harbour Quarter", town: "Hamburg" },
  { id: "2", name: "Cove Logistics", town: "Porto" },
];

export function Several() {
  return (
    <form data-testid="form" style={{ fontFamily: "Arial", padding: 16, maxWidth: 640 }}>
      <Field>
        <FieldLabel>Customers</FieldLabel>
        <RecordPicker<(typeof records)[number], true>
          multiple
          load={async () => ({ items: records })}
          getId={({ id }) => id}
          getTitle={({ name }) => name}
          getHref={({ id }) => `#c${id}`}
          kindLabel={{ one: "customer", other: "customers" }}
          fields={[{ id: "town", label: "Town", value: ({ town }) => town }]}
          onCreate={async (name) => ({ id: name, name, town: "Oslo" })}
          name="customers"
          delay={0}
        />
      </Field>
    </form>
  );
}
