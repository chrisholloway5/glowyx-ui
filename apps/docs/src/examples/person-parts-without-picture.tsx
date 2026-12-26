import { type Person, PersonCard, SamplePortrait } from "glowyx-ui";

const nurses: readonly Person[] = [
  {
    id: "leila",
    name: "Leila Haddad",
    role: "Head nurse",
    picture: <SamplePortrait seed={3} />,
  },
  // Started on Monday, and the photographer comes on Friday.
  { id: "sam", name: "Sam Okafor", role: "Nurse" },
  {
    id: "petra",
    name: "Petra Vogel",
    role: "Nurse, Tuesdays and Wednesdays",
    picture: <SamplePortrait seed={12} />,
  },
];

export default function PersonPartsWithoutPicture() {
  return (
    <div className="@container w-full">
      <ul className="grid @lg:grid-cols-3 @xs:grid-cols-2 gap-x-6 gap-y-8">
        {nurses.map((person) => (
          <PersonCard key={person.id} person={person} shape="circle" render={<li />} />
        ))}
      </ul>
    </div>
  );
}
