"use client";

import { cn } from "cn";
import {
  type AllergenChoice,
  AllergenFilter,
  allergenCount,
  allergenFit,
  Button,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Link,
  StickyBar,
  usePrint,
  useScrollSpy,
} from "glowyx-ui";
import { ChevronDown, Printer } from "lucide-react";
import { useRef, useState } from "react";
import { card, diets, dishes, factsOf } from "@/content/house";
import { pages, site } from "@/content/site";
import { menu } from "@/content/words";
import { AllergenLine } from "./allergen-line";
import { DishLine } from "./dish-line";
import { Ornament } from "./ornament";
import { SupperCard } from "./supper-card";

const ids = card.map(({ id }) => id);
const facts = dishes.map(factsOf);

/**
 * The whole card. The courses above it follow the scroll, the filter marks what somebody can't eat and hides
 * nothing, and on paper it is one sheet with nothing but the card.
 */
export function TheCard() {
  const sheet = useRef<HTMLDivElement>(null);
  const [choice, setChoice] = useState<AllergenChoice>({ without: [] });
  const { active } = useScrollSpy({ ids });
  const { print } = usePrint(sheet, {
    title: `${site.name}, ${pages.menu.title}`,
    page: "A4",
    margin: "12mm",
  });
  const chosen = choice.without.length + (choice.diets?.length ?? 0);

  return (
    <div className="mx-auto max-w-3xl px-4 pb-20 md:px-6 print:p-0">
      <Collapsible className="mb-8 text-center noscript:hidden print:hidden">
        <CollapsibleTrigger render={<Button variant="ghost" />} className="group">
          {chosen > 0 ? menu.chosen(chosen) : menu.without}
          <ChevronDown
            aria-hidden="true"
            className="transition-transform group-data-panel-open:rotate-180"
          />
        </CollapsibleTrigger>
        <CollapsibleContent keepMounted>
          <AllergenFilter
            storageKey="restaurant-allergens"
            diets={diets}
            onValueChange={setChoice}
            count={allergenCount(facts, choice)}
            className="mt-4 text-start"
          >
            {menu.allergy}
          </AllergenFilter>
        </CollapsibleContent>
      </Collapsible>

      <StickyBar variant="surface" className="-mx-4 mb-8 px-4 md:mx-0 md:px-0 print:hidden">
        <nav aria-label={menu.courses} className="overflow-x-auto py-1">
          <ul className="mx-auto flex w-max gap-6">
            {card.map(({ id, name }) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  aria-current={active === id ? "location" : undefined}
                  className="block whitespace-nowrap border-transparent border-b-2 px-1 py-2.5 font-serif text-muted-foreground text-xl outline-none transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring aria-[current]:border-primary aria-[current]:text-foreground"
                >
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </StickyBar>

      <div ref={sheet}>
        <div className="hidden text-center font-serif text-4xl print:block">{site.name}</div>
        <SupperCard className="sm:px-10 md:px-14">
          <div className="print:mt-6 print:columns-2 print:gap-10">
            {card.map(({ id, name, about, dishes: own }, at) => (
              <section
                key={id}
                id={id}
                aria-labelledby={`${id}-name`}
                className="scroll-mt-6 not-first:mt-16 print:not-first:mt-6"
              >
                {at > 0 && <Ornament className="mb-12 print:hidden" />}
                <h2 id={`${id}-name`} className="text-center text-4xl md:text-5xl print:text-2xl">
                  {name}
                </h2>
                {about && (
                  <p className="mx-auto mt-3 max-w-md text-balance text-center text-muted-foreground print:mt-1 print:text-xs">
                    {about}
                  </p>
                )}
                <ul className="mt-8 grid gap-8 print:mt-3 print:block">
                  {own.map((dish) => {
                    const { verdict } = allergenFit(factsOf(dish), choice);
                    return (
                      <li
                        key={dish.id}
                        className={cn(
                          "print:mb-2.5 print:break-inside-avoid print:text-sm",
                          verdict !== "fits" && "text-muted-foreground",
                        )}
                      >
                        <DishLine dish={dish}>
                          <AllergenLine dish={dish} avoid={choice} />
                        </DishLine>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
          <p className="mt-16 text-center text-muted-foreground text-sm print:mt-4 print:text-xs">
            {menu.foot}
          </p>
        </SupperCard>
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-4 print:hidden">
        <Button variant="outline" className="noscript:hidden" onClick={() => print()}>
          <Printer aria-hidden="true" />
          {menu.print}
        </Button>
        <Link href={pages.order.href}>{menu.order}</Link>
      </div>
    </div>
  );
}
