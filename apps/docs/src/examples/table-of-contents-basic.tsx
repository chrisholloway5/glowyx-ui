import { TableOfContents } from "glowyx-ui";

const sections = [
  {
    id: "sourdough-starter",
    title: "The starter",
    level: 2,
    text: "Mix equal weights of flour and water in a jar and leave it by the window. Feed it every morning for a week: throw half away, and add as much fresh flour and water as you took out. It is ready when it doubles within four hours of a meal.",
  },
  {
    id: "sourdough-flour",
    title: "Which flour",
    level: 3,
    text: "Rye wakes it up fastest. Once it is lively, any bread flour will keep it going, and a spoon of rye now and then does it good.",
  },
  {
    id: "sourdough-dough",
    title: "The dough",
    level: 2,
    text: "Stir the starter into warm water before the flour goes in, so that it spreads evenly. Wait half an hour before you add the salt. The dough will feel much less sticky by then, without any kneading at all.",
  },
  {
    id: "sourdough-folding",
    title: "Folding",
    level: 3,
    text: "Every half hour, pull each side up and lay it over the middle. Four rounds are enough. The dough should hold together and wobble when you shake the bowl.",
  },
  {
    id: "sourdough-overnight",
    title: "Overnight in the fridge",
    level: 3,
    text: "The cold slows everything down but the taste. Eight hours do, and nothing is lost if it becomes sixteen.",
  },
  {
    id: "sourdough-baking",
    title: "Baking",
    level: 2,
    text: "Heat a heavy pot with its lid for forty minutes, tip the loaf in, and cut it once along the top. Bake it for twenty-five minutes with the lid on and twenty without.",
  },
  {
    id: "sourdough-keeping",
    title: "Keeping it",
    level: 2,
    text: "Cut side down on a board, for three days.",
  },
];
const items = sections.map(({ id, title, level }) => ({ id, label: title, level }));

export default function TableOfContentsBasic() {
  return (
    <div className="w-full max-w-3xl md:grid md:grid-cols-[minmax(0,1fr)_12rem] md:gap-10">
      {/* First in the code, since it is the bar above the text on a phone. */}
      <TableOfContents items={items} wideFrom="md" className="md:order-last" />
      <article className="flex min-w-0 flex-col gap-4 pt-6 md:pt-0">
        {sections.map(({ id, title, level, text }) => {
          const Heading = level === 2 ? "h2" : "h3";
          return (
            <section key={id} className="flex flex-col gap-2">
              <Heading id={id} className={level === 2 ? "font-semibold text-xl" : "font-semibold"}>
                {title}
              </Heading>
              <p className="text-muted-foreground leading-7">{text}</p>
            </section>
          );
        })}
      </article>
    </div>
  );
}
