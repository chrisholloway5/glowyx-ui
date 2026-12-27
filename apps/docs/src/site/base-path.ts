import { elsewhere } from "../content/addresses.ts";

/**
 * An address for what Next.js doesn't add the site's base path to, such as an iframe or a file to fetch. Some
 * of them stand at an address of their own.
 */
export const withBasePath = (path: string) =>
  `${elsewhere(path) || (process.env.NEXT_PUBLIC_BASE_PATH ?? "")}${path}`;
