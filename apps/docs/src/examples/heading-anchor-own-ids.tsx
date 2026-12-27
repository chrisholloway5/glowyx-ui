import { AnchorHeading, headingId, Text } from "glowyx-ui";

const recipes = [
  { name: "Rye bread", steps: "Mix, wait overnight, bake for an hour." },
  { name: "Flatbread", steps: "Mix, wait an hour, bake for four minutes." },
];

export default function HeadingAnchorOwnIds() {
  // One for the page: each id that is made goes into it.
  const taken = new Set<string>();
  return (
    <article className="grid w-full max-w-lg gap-6">
      {recipes.map(({ name, steps }) => (
        <section key={name} className="grid gap-2">
          <AnchorHeading level={2} id={headingId(name, taken)}>
            {name}
          </AnchorHeading>
          <AnchorHeading level={3} id={headingId("In short", taken)}>
            In short
          </AnchorHeading>
          <Text>{steps}</Text>
        </section>
      ))}
    </article>
  );
}
