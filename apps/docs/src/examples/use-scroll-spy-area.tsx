"use client";

import { Button, useScrollSpy } from "glowyx-ui";
import { useRef } from "react";

const menu = [
  {
    id: "menu-soups",
    title: "Soups",
    dishes: ["Lentil and lemon", "Roast tomato", "Leek and potato", "Miso with tofu"],
  },
  {
    id: "menu-mains",
    title: "Mains",
    dishes: ["Mushroom risotto", "Grilled mackerel", "Chickpea stew", "Chicken with thyme"],
  },
  {
    id: "menu-sides",
    title: "Sides",
    dishes: ["Green beans", "New potatoes", "Tomato salad"],
  },
  { id: "menu-puddings", title: "Puddings", dishes: ["Plum tart", "Rice pudding"] },
  { id: "menu-drinks", title: "Drinks", dishes: ["Apple juice"] },
];
const ids = menu.map(({ id }) => id);

export default function UseScrollSpyArea() {
  const area = useRef<HTMLElement>(null);
  const { active, goTo } = useScrollSpy({ ids, target: area, hash: false });
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <nav aria-label="Menu" className="flex flex-wrap gap-1">
        {menu.map(({ id, title }) => (
          <Button
            key={id}
            size="sm"
            variant={active === id ? "secondary" : "ghost"}
            aria-current={active === id ? "location" : undefined}
            onClick={() => goTo(id)}
          >
            {title}
          </Button>
        ))}
      </nav>
      <section
        ref={area}
        aria-label="Dishes"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a box that scrolls has to be reached by keyboard
        tabIndex={0}
        className="relative h-72 scroll-pt-4 overflow-y-auto rounded-lg border border-border bg-card p-4 text-card-foreground focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        {menu.map(({ id, title, dishes }) => (
          <section
            key={id}
            id={id}
            aria-labelledby={`${id}-title`}
            className="-mx-2 mb-6 rounded-md px-2 last:mb-0 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            <h3 id={`${id}-title`} className="font-semibold">
              {title}
            </h3>
            <ul className="divide-y divide-border text-sm">
              {dishes.map((dish) => (
                <li key={dish} className="py-3 text-muted-foreground">
                  {dish}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </section>
    </div>
  );
}
