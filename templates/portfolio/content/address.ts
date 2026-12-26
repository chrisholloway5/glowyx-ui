/** Set when the site stands below a path, such as "/shop". */
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** The address of a path of this site, or of a file in public/, with what the site stands below. */
export const addressOf = (path: string) => `${base}${path}`;
