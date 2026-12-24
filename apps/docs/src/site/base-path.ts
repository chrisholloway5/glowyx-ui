/** An address for what Next.js doesn't add the site's base path to, such as an iframe. */
export const withBasePath = (path: string) => `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${path}`;
