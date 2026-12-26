import { allPages } from "@/content/site";

export const dynamic = "force-static";

/** Every page by its name, for the page of a wrong address. */
export const GET = () => Response.json(allPages().map(({ title, href }) => ({ title, href })));
