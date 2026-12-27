import { addressOf, paper } from "@/content/paper";

/** An address with its site before it: a mail has none of its own. */
export const whole = (href: string) => new URL(href, paper.url).href;

/** Mail programs show no SVG, so the build makes a PNG of each that a letter has: /mails/crane.png. */
export const pictureInMail = (name: string) =>
  whole(
    addressOf(
      name.endsWith(".svg") ? `/mails/${name.replace(/svg$/, "png")}` : `/pictures/${name}`,
    ),
  );
