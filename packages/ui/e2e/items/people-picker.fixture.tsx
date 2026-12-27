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

/** Pages of twenty, each of which ends with a team. */
const page = (at: number): PickerPerson[] => [
  ...Array.from({ length: 19 }, (_, i) => ({ id: `p${at}-${i}`, name: `Person ${at}-${i}` })),
  { id: `t${at}`, name: `Team ${at}`, members: [{ id: `m${at}`, name: `Member ${at}` }] },
];

export function Pages() {
  return (
    <div style={{ fontFamily: "Arial", padding: 16, maxWidth: 420 }}>
      <Field>
        <FieldLabel>Reviewers</FieldLabel>
        <PeoplePicker<true>
          multiple
          load={async ({ cursor }) => {
            const at = Number(cursor ?? 0);
            return { items: page(at), cursor: at < 2 ? `${at + 1}` : null };
          }}
          delay={0}
        />
      </Field>
    </div>
  );
}
