import { type Person, PersonCard, SamplePortrait } from "glowyx-ui";

const teachers: readonly Person[] = [
  {
    id: "mei",
    name: "Mei Tanaka",
    role: "Cello",
    href: "#mei-tanaka",
    picture: <SamplePortrait seed={7} crop="half" />,
  },
  {
    id: "jonas",
    name: "Jonas Birk",
    role: "Piano and theory",
    href: "#jonas-birk",
    picture: <SamplePortrait seed={4} crop="half" />,
  },
  {
    id: "ruta",
    name: "Rūta Vaitkienė",
    role: "Singing, and the choir on Thursdays",
    href: "#ruta-vaitkiene",
    picture: <SamplePortrait seed={11} crop="half" />,
  },
];

export default function PersonPartsOver() {
  return (
    <div className="@container w-full">
      <ul className="grid @2xl:grid-cols-3 @sm:grid-cols-2 gap-4">
        {teachers.map((person) => (
          <PersonCard key={person.id} person={person} layout="over" ratio="3/4" render={<li />} />
        ))}
      </ul>
    </div>
  );
}
