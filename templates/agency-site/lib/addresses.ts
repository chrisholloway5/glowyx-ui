import type { Block } from "./text";

/**
 * What `generateStaticParams` answers for a folder of files. A site of files alone (`output: "export"`) must have one
 * page of each kind, also where the folder is empty, so there is one then that shows the page for wrong addresses.
 */
export function addressesOf<Name extends string>(name: Name, files: readonly { id: string }[]) {
  const all = files.length > 0 ? files : [{ id: "none" }];
  return all.map(({ id }) => ({ [name]: id }) as Record<Name, string>);
}

/**
 * What is wrong with the address of a link in a text, or nothing. `isThere` says whether this site has a page or a file
 * at a path, and `blocks` are the text, whose headings a link can lead to as well.
 */
export function faultOfLink(
  href: string,
  isThere: (path: string) => boolean,
  blocks: readonly Block[],
): string | undefined {
  if (/^(?:https?:\/\/[^/]|mailto:[^@]+@|tel:\+?\d)/i.test(href)) return undefined;
  if (href.startsWith("#")) {
    const isHeading = blocks.some((each) => each.kind === "heading" && `#${each.id}` === href);
    return isHeading ? undefined : `no heading of this text has the address ${href}`;
  }
  if (!/^\/(?!\/)/.test(href))
    return `"${href}" leads nowhere. An address of this site begins with /, and any other one with https://`;
  const path = href.replace(/[?#].*$/, "").replace(/(?<=.)\/$/, "");
  return isThere(path) ? undefined : `no page of this site has the address ${path}`;
}
