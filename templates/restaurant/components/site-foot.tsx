import { cn } from "cn";
import { ContactDetails, Link, SiteFooter } from "glowyx-ui";
import { allPages, pages, place, site } from "@/content/site";
import { foot } from "@/content/words";
import { LampSwitch } from "./lamp";
import { HoursTable } from "./opening";
import { Ornament } from "./ornament";

/** The foot of every page: when, where and how to call, so that nobody has to look for the page that says it. */
export function SiteFoot() {
  const title = "mb-4 font-serif text-2xl";
  // The page of the way has both in large, so they don't stand below it once more.
  const own = "in-[body:has([data-details])]:hidden";
  return (
    <SiteFooter className="print:hidden">
      <div className="mx-auto grid max-w-6xl gap-x-12 gap-y-12 px-4 py-14 sm:grid-cols-2 lg:grid-cols-[1fr_auto_1fr] lg:px-6">
        <section className={own}>
          <h2 className={title}>{foot.hours}</h2>
          <HoursTable className="max-w-xs" />
        </section>
        <div className="flex flex-col items-center gap-5 text-center max-lg:order-last sm:max-lg:col-span-2 lg:col-start-2 lg:row-start-1 lg:px-6">
          <p className="font-serif text-4xl">{site.name}</p>
          <Ornament />
          <ul className="flex max-w-xs flex-wrap justify-center gap-x-5 gap-y-2 text-sm">
            {allPages().map(({ title, href }) => (
              <li key={href}>
                <Link href={href} variant="quiet" tone="default" className="py-1">
                  {title}
                </Link>
              </li>
            ))}
          </ul>
          <LampSwitch />
          <p className="max-w-xs text-pretty text-muted-foreground text-xs/5">{foot.closing}</p>
        </div>
        <section className={cn(own, "w-full max-w-64 sm:justify-self-end lg:col-start-3")}>
          <h2 className={title}>{foot.reach}</h2>
          <ContactDetails
            place={place}
            show={["address", "phone", "email"]}
            icons={false}
            from={place.address.country}
            size="sm"
            directionsHref={pages.way.href}
            labels={{ directions: pages.way.title }}
          />
        </section>
      </div>
    </SiteFooter>
  );
}
