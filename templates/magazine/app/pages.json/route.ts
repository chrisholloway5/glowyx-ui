import { allPages } from "@/content/site";
import { checkLinks } from "@/lib/links";

export const dynamic = "force-static";

/** Every page by its name, for the page of a wrong address. Where all of them are known, the links are checked too. */
export function GET() {
  const pages = allPages();
  checkLinks(pages.map(({ href }) => href));
  return Response.json(pages.map(({ title, href }) => ({ title, href })));
}
