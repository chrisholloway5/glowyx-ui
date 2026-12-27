import { isPretend } from "@/lib/server";
import { pages, site } from "./pages";
import { leavesUntil } from "./shop";

/** The words of the footer that follow the country. All others stand in components/site-footer-shop. */
export const footerWords = {
  days: (least: number, most: number) =>
    least === most
      ? `${least} working ${least === 1 ? "day" : "days"}`
      : `${least} to ${most} working days`,
  leaves: (country: string) =>
    `To ${country}. What you order before ${leavesUntil} on a working day leaves the same day.`,
  elsewhere: "To other countries",
  /** The line at the very end. While the shop has no server it says so. */
  rights: `${site.name}, ${site.address.city}.${isPretend ? " A shop that doesn't exist: nothing is sold here." : ""}`,
};

export const footerLinks = [pages.terms, pages.privacy].map(({ title, href }) => ({
  label: title,
  href,
}));
