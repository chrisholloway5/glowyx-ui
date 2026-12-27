import { Field, FieldLabel, PeoplePicker, type PickerPerson } from "glowyx-ui";

const people: PickerPerson[] = [
  { id: "design", name: "Design", members: [{ id: "ana", name: "Ana Silva", role: "Designer" }] },
  { id: "ben", name: "Ben Okoro", role: "Engineer", away: { until: "2027-05-03" } },
  { id: "long", name: "Konstantinopoulos-Vanderbilt-Oyelaran", role: "Coordinator", guest: true },
];

const load = async () => ({ items: people });

export function Several() {
  return (
    <form data-testid="form" style={{ fontFamily: "Arial", padding: 16, maxWidth: 420 }}>
      <Field>
        <FieldLabel>Reviewers</FieldLabel>
        <PeoplePicker<true>
          multiple
          load={load}
          knownPeople={people}
          name="who"
          locale="en-GB"
          delay={0}
        />
      </Field>
    </form>
  );
}
