import {
  type Person,
  PersonCard,
  PersonLinks,
  PersonName,
  PersonRole,
  PersonText,
  SamplePortrait,
} from "glowyx-ui";

const owner: Person = {
  id: "ines",
  name: "Ines Farrow",
  pronouns: "she/her",
  role: "Head of boats",
  bio: "Ines came to the yard for a summer and stayed for nineteen years. She decides which boats we take on, and says no more often than we would like.",
  links: [
    { kind: "email", href: "ines@kelpworth.example" },
    { kind: "phone", href: "+44 20 7946 0018", label: "workshop" },
    { kind: "website", href: "https://www.kelpworth.example/ines" },
  ],
  picture: <SamplePortrait seed={5} crop="half" />,
};

export default function PersonPartsOne() {
  return (
    <PersonCard person={owner} layout="start" size="lg" ratio="4/5" className="max-w-2xl">
      <PersonName />
      <PersonRole />
      <PersonText className="mt-4">{owner.bio}</PersonText>
      <PersonLinks show="text" className="mt-5" />
    </PersonCard>
  );
}
