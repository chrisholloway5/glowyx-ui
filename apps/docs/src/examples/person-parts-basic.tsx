import { type Person, PersonCard, SamplePortrait } from "glowyx-ui";

const ines: Person = {
  id: "ines",
  name: "Ines Farrow",
  role: "Head of boats",
  text: "Learned to bend planks from her aunt, and still uses her steam box.",
  links: [
    { kind: "email", href: "ines@kelpworth.example" },
    { kind: "phone", href: "+44 20 7946 0018" },
  ],
  picture: <SamplePortrait seed={5} crop="half" />,
};

export default function PersonPartsBasic() {
  return <PersonCard person={ines} className="w-full max-w-64" />;
}
