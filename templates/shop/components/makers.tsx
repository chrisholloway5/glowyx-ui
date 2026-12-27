import { Section, SectionDescription, SectionHeader, SectionTitle } from "glowyx-ui";
import { articles } from "@/content/goods";
import { workshop } from "@/content/home";
import { pages } from "@/content/pages";
import { type MakerId, makers } from "@/content/shop";
import { things } from "@/content/words";
import { fileOf } from "@/lib/goods";

const known = Object.entries(makers).flatMap(([id, maker]) => {
  const made = articles.filter((article) => article.maker === id);
  const [first] = made;
  // What we make ourselves is no workshop.
  return first && (id as MakerId) !== "house" ? [{ ...maker, count: made.length, first }] : [];
});

/** Who makes what we sell. Each name leads to all that comes from those hands. */
export function Makers() {
  return (
    <Section id="makers" spacing="sm" className="bg-card text-card-foreground">
      <SectionHeader>
        <SectionTitle>{workshop.title}</SectionTitle>
        <SectionDescription>{workshop.text}</SectionDescription>
      </SectionHeader>
      <ul className="m-0 grid list-none grid-cols-1 gap-x-8 p-0 @md:grid-cols-2 @4xl:grid-cols-4">
        {known.map(({ name, trade, count, first }) => (
          <li key={name} className="min-w-0 border-enamel border-t-2">
            <a
              href={`${pages.shelves.href}?${new URLSearchParams({ q: name })}`}
              className="group flex min-h-28 items-center gap-4 rounded-sm py-4 no-underline outline-offset-2"
            >
              {/* biome-ignore lint/performance/noImgElement: a drawing of a few kilobytes */}
              <img
                src={fileOf(first, first.kinds[0]?.options.Colour, "near")}
                alt=""
                loading="lazy"
                width={64}
                height={80}
                className="h-20 w-16 shrink-0 rounded-sm"
              />
              <span className="min-w-0">
                <span className="block font-bold font-sign text-2xl group-hover:underline">
                  {name}
                </span>
                <span className="block">{trade}</span>
                <span className="block text-muted-foreground text-sm">{things(count)}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </Section>
  );
}
