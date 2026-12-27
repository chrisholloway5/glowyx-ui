import { groupEqualDays } from "glowyx-ui";
import { hours, money } from "@/content/house";
import { pages, place, site } from "@/content/site";
import { dayOf } from "./moments";

const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const whole = (href: string) => new URL(href, site.url).href;

/** What search engines read about the house: where it is, when it is open, and where the card and the tables are. */
export function restaurantData(): string {
  const { lines, city, postcode, country } = place.address;
  const today = dayOf(Date.now());
  const special = (hours.overrides ?? []).filter(({ date }) => date >= today);
  const data = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: site.name,
    url: whole(pages.home.href),
    telephone: place.phone,
    email: place.email,
    currenciesAccepted: money.currency,
    hasMenu: whole(pages.menu.href),
    acceptsReservations: whole(pages.book.href),
    address: {
      "@type": "PostalAddress",
      streetAddress: lines.join(", "),
      addressLocality: city,
      postalCode: postcode,
      addressCountry: country,
    },
    openingHoursSpecification: [
      ...groupEqualDays(hours.week).flatMap(({ days, spans }) =>
        spans.map(({ start, end }) => ({
          "@type": "OpeningHoursSpecification",
          dayOfWeek: days.map((day) => dayNames[day]),
          opens: start,
          closes: end,
        })),
      ),
      ...special.flatMap(({ date, spans }) =>
        // Closed all day is written as a day that opens and closes at midnight.
        (spans.length > 0 ? spans : [{ start: "00:00", end: "00:00" }]).map(({ start, end }) => ({
          "@type": "OpeningHoursSpecification",
          validFrom: date,
          validThrough: date,
          opens: start,
          closes: end,
        })),
      ),
    ],
  };
  // A "<" in a text can't end the script around it.
  return JSON.stringify(data).replaceAll("<", "\\u003c");
}
