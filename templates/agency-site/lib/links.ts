import { statSync } from "node:fs";
import { join } from "node:path";
import { allPages } from "@/content/site";
import type { ContentFile } from "./files";
import { linksIn } from "./text";

/** A link in a text of content/ to a page of this site that isn't there stops the build, and says where it stands. */
export function checkLinks(file: ContentFile) {
  for (const { block, href } of linksIn(file.blocks)) {
    if (!href.startsWith("/") || href.startsWith("//")) continue;
    const path = href.replace(/[?#].*$/, "").replace(/(?<=.)\/$/, "");
    const isPage = allPages().some((page) => page.href === path);
    if (
      !isPage &&
      !statSync(join(process.cwd(), "public", path), { throwIfNoEntry: false })?.isFile()
    )
      throw file.wrongIn(block, `no page of this site has the address ${path}`);
  }
}
