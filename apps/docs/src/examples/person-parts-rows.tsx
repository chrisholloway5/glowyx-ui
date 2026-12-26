import {
  type Person,
  PersonCard,
  PersonLinks,
  PersonName,
  PersonRole,
  SamplePortrait,
} from "glowyx-ui";

const people: readonly Person[] = [
  { id: "ada", name: "Ada Marsh", role: "Orders", place: "Leeds", seed: 11 },
  { id: "bruno", name: "Bruno Reyes", role: "Repairs", place: "Porto", seed: 6 },
  { id: "chen", name: "Chen Wei", role: "Repairs", place: "Leeds", seed: 8 },
  { id: "dilan", name: "Dilan Aydın", role: "Returns and refunds", place: "Porto", seed: 1 },
].map(({ seed, ...person }) => ({
  ...person,
  links: [
    { kind: "email", href: `${person.id}@workshop.example` },
    { kind: "phone", href: "+44 113 496 0133" },
  ],
  picture: <SamplePortrait seed={seed} crop="head" />,
}));

export default function PersonPartsRows() {
  return (
    <ul className="w-full max-w-lg divide-y divide-border">
      {people.map((person) => (
        <PersonCard
          key={person.id}
          person={person}
          layout="start"
          size="sm"
          shape="circle"
          // A heading for each would be a long list of headings.
          headingLevel={null}
          render={<li />}
          className="py-3"
        >
          <div className="flex items-center gap-4">
            <div className="min-w-0 flex-1">
              <PersonName />
              <PersonRole>
                {person.role}, {person.place}
              </PersonRole>
            </div>
            <PersonLinks />
          </div>
        </PersonCard>
      ))}
    </ul>
  );
}
