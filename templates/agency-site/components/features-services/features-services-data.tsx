import { pages } from "@/content/site";

export interface Service {
  /** Its own place in the page's address: `/services#gardens`. */
  id: string;
  name: string;
  /** One or two sentences: what people have at the end, not how good you are. */
  text?: string;
  /** Two or three things that the price holds, in a word or two each. */
  includes?: readonly string[];
  /**
   * A sum, or words such as "On request". `from` says that it is the least it costs. Leave it out where a
   * price would only raise questions.
   */
  price?: { amount: number; from?: boolean } | string;
  /** Its own page, or the form with this service chosen. Without one the row is no link. */
  href?: string;
}

/** The services themselves are files in content/services/. */
export const text = {
  title: "From one bad step to a cliff",
  description:
    "A price is for drawing, building and fitting. If your stair is different, you have that in writing before we begin.",
};

/** At the end of the title's line, or `null`. */
export const contact: { label: string; href: string } | null = {
  label: "Talk for half an hour",
  href: pages.contact.href,
};

/** What to do when nothing fits, below the last row, or `null`. */
export const other: { text: string; label: string; href: string } | null = {
  text: "Something that isn't here? The slide wasn't either.",
  label: "Ask us",
  href: pages.contact.href,
};

export { currency, locale } from "@/content/words";

export const labels = {
  /** Stands before the least that something costs. */
  from: (price: string) => `From ${price}`,
};

/** The page hands them over, as lib/services.ts has read them. */
export const services: readonly Service[] = [];
