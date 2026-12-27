import { fileHref } from "@/content/site";
import type { Source } from "./types";

/** A source as the library's pieces want it. */
export const citationOf = ({ index, title, place, quote, file, href }: Source) => ({
  index,
  title,
  ...(place && { host: place }),
  ...(quote && { quote }),
  href: file ? fileHref(file.id, file.at) : href,
});
