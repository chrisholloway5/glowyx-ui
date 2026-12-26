import { type Person, PersonCard, SamplePortrait } from "glowyx-ui";

const partners: readonly Person[] = [
  {
    id: "harpreet",
    name: "Harpreet Gill",
    role: "Building permits",
    text: "Reads the plans before the neighbours do.",
    // The whole card opens this page, and the icons above it go their own way.
    href: "#harpreet-gill",
    links: [
      { kind: "email", href: "gill@office.example" },
      { kind: "profile", href: "https://register.example/gill", label: "Bar register" },
    ],
    picture: <SamplePortrait seed={10} />,
  },
  {
    id: "nadia",
    name: "Nadia Brandt",
    role: "Leases",
    text: "Has rented out shops for twenty years, and rented three herself.",
    href: "#nadia-brandt",
    links: [
      { kind: "email", href: "brandt@office.example" },
      { kind: "profile", href: "https://register.example/brandt", label: "Bar register" },
    ],
    picture: <SamplePortrait seed={1} />,
  },
];

export default function PersonPartsLinked() {
  return (
    <ul className="grid w-full max-w-2xl gap-8">
      {partners.map((person) => (
        <PersonCard key={person.id} person={person} layout="start" size="lg" render={<li />} />
      ))}
    </ul>
  );
}
