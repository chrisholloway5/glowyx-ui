import { Link } from "glowyx-ui";

const articles = [
  { id: "sourdough", title: "What a sourdough starter needs in winter", minutes: 6 },
  { id: "ovens", title: "Baking bread in a small oven", minutes: 4 },
];

export default function LinkInHeadings() {
  return (
    <div className="grid max-w-md gap-6">
      {articles.map(({ id, title, minutes }) => (
        <article key={id}>
          <h3 className="font-semibold text-lg leading-snug">
            <Link href={`#${id}`} variant="plain" className="hover:underline">
              {title}
            </Link>
          </h3>
          <p className="mt-1 text-muted-foreground text-sm">{minutes} minutes to read</p>
        </article>
      ))}
    </div>
  );
}
