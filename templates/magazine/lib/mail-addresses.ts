import { addressOf, paper } from "@/content/paper";

/** Stands at the end of the links that know who has the mail. Your server puts the reader's own sign in its place. */
export const SIGN = "SIGN";

/** An address with its site before it: a mail has none of its own. */
export const whole = (href: string) => new URL(href, paper.url).href;

/** Mail programs show no SVG, so the build makes a PNG of each that a letter has: /mails/crane.png. */
export const pictureInMail = (name: string) =>
  whole(
    addressOf(
      name.endsWith(".svg") ? `/mails/${name.replace(/svg$/, "png")}` : `/pictures/${name}`,
    ),
  );
