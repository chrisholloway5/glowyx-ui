import { place, site } from "@/content/site";

/** Your own, so that a file that is opened twice changes the entry in a calendar and doesn't double it. */
export const calendarDomain = new URL(site.url).hostname;

const { lines, city, postcode } = place.address;
/** "3 Cooper's Row, Marlhythe, QX1 4LT", as a map finds it. */
export const address = [...lines, city, postcode].join(", ");
export const whereWeAre = `${site.name}, ${address}`;
