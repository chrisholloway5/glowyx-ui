"use client";

import { TabNav, TabNavLink } from "glowyx-ui";

const sections = [
  {
    id: "room-light",
    title: "Light",
    text: [
      "The room faces north, so the light is even all day and never falls straight on the work.",
      "In winter it is gone by four. Bring a lamp that shows colours as they are, or ask for one of ours.",
      "The blinds are white. They soften the light on the few summer evenings when the sun comes round.",
    ],
  },
  {
    id: "room-tools",
    title: "Tools",
    text: [
      "Two wheels, a slab roller and a table of 3 metres are yours for as long as you are here.",
      "Hand tools hang on the wall by the sink. Wash them before you hang them back, please.",
      "The kiln is shared with the room next door. The list for it is on the door, a week at a time.",
    ],
  },
  {
    id: "room-prices",
    title: "Prices",
    text: [
      "A day is 24 euros, a week 110. Clay is weighed when you leave.",
      "A firing is 18 euros for a full shelf, and half of that for half a shelf.",
      "If you can't come, tell us the day before and you pay nothing.",
    ],
  },
];

export default function TabNavSections() {
  return (
    <div className="w-full max-w-xl">
      <TabNav
        label="The studio"
        spy={sections.map(({ id }) => id)}
        variant="ghost"
        size="sm"
        className="sticky top-(--glowyx-inset-top,0px) z-10 bg-background py-2"
      >
        {sections.map(({ id, title }) => (
          <TabNavLink key={id} href={`#${id}`}>
            {title}
          </TabNavLink>
        ))}
      </TabNav>
      {sections.map(({ id, title, text }) => (
        <section key={id} id={id} className="flex scroll-mt-14 flex-col gap-3 pt-4 pb-10">
          <h3 className="font-semibold text-lg">{title}</h3>
          {text.map((line) => (
            <p key={line} className="text-muted-foreground leading-7">
              {line}
            </p>
          ))}
        </section>
      ))}
    </div>
  );
}
