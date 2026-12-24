import { InlineList, Link } from "glowyx-ui";

const people = ["Ana Silva", "Ben Okafor", "Chen Wei", "Dina Haddad", "Emil Berg"];

export default function InlineListPeople() {
  return (
    <p className="text-sm">
      <InlineList
        max={2}
        items={people.map((name) => (
          <Link key={name} href={`#${name.toLowerCase().replace(" ", "-")}`} variant="quiet">
            {name}
          </Link>
        ))}
      />{" "}
      liked your photo.
    </p>
  );
}
