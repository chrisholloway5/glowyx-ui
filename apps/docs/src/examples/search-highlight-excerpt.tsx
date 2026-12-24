import { SearchHighlight } from "glowyx-ui";

const results = [
  {
    title: "The harbour of Lindvik",
    text: "The first harbour was built of oak. A storm took it in the winter of 1821, and the second one, of granite from the island, has stood ever since. Boats still leave from it for the island each morning.",
  },
  {
    title: "Building with stone",
    text: "Granite is heavy to move and slow to cut, which is why the walls of the old town stand on it, and the houses above are of brick.",
  },
];

export default function SearchHighlightExcerpt() {
  return (
    <ul className="grid max-w-md gap-5">
      {results.map(({ title, text }) => (
        <li key={title}>
          <h3 className="font-medium">{title}</h3>
          <SearchHighlight
            render={<p />}
            query="granite"
            excerpt={110}
            className="mt-1 text-muted-foreground text-sm"
          >
            {text}
          </SearchHighlight>
        </li>
      ))}
    </ul>
  );
}
