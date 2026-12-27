/**
 * Where a page of a template stands, below the address of its live site: "/templates/shop/pricing/".
 * `query` goes with it, so that a page for one of many things shows one of them.
 */
export const addressIn = (
  live: string,
  { path, query = "" }: { path: string; query?: string | undefined },
) => `${path === "/" ? live : `${live}${path.slice(1)}/`}${query}`;
