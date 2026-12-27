import type { DocsPart, DocsVersion } from "./site-header-docs-data";

/** An address without what may stand at its end: "/docs/start/?from=mail#top" is "/docs/start". */
const plain = (address: string) => (address.split(/[?#]/, 1)[0] ?? "").replace(/\/+$/, "");

const isIn = (address: string, folder: string) =>
  address === folder || address.startsWith(`${folder}/`);

/** The version that an address lies in, and its page there. Without one it is the first version, and no page. */
export function placeIn(versions: readonly DocsVersion[], path = "") {
  const address = plain(path);
  const [version] = versions
    .filter(({ folder }) => address && isIn(address, plain(folder)))
    .sort((a, b) => b.folder.length - a.folder.length);
  return {
    version: version ?? versions[0],
    page: version && address.slice(plain(version.folder).length + 1),
  };
}

const addressOf = ({ folder }: DocsVersion, page = "") =>
  page ? `${plain(folder)}/${page}` : plain(folder) || "/";

/** The same page in another version, or the first page of that version where it lacks the page. */
export function pageIn(version: DocsVersion, page: string | undefined) {
  // The folder's own address is a page that each version has.
  const isThere = !page || version.pages.includes(page);
  return { isThere, href: addressOf(version, isThere && page ? page : version.pages[0]) };
}

/** The links to the parts of a version, with the one that people are in. */
export function partsIn(parts: readonly DocsPart[], version: DocsVersion | undefined, path = "") {
  const { page } = version ? placeIn([version], path) : { page: undefined };
  const links = parts.flatMap(({ label, href, page: own }) => {
    if (href !== undefined) return { label, href, fits: isIn(plain(path), plain(href)) ? 1 : -1 };
    // The part of all the others has their first page, and fits every page a little.
    const first = version?.pages.find((each) => own === "" || isIn(each, own ?? ""));
    if (!version || first === undefined || own === undefined) return [];
    const fits = page !== undefined && (own === "" || isIn(page, own)) ? own.length : -1;
    return { label, href: addressOf(version, first), fits };
  });
  const best = Math.max(0, ...links.map(({ fits }) => fits));
  return links.map(({ label, href, fits }) => ({ label, href, isCurrent: fits === best }));
}
