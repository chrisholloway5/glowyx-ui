import { statSync } from "node:fs";
import { join } from "node:path";
import { addressOf } from "@/content/address";
import { allPages } from "@/content/site";
import { faultOfLink } from "./addresses";
import type { ContentFile } from "./files";
import { linksIn } from "./text";

const isFile = (path: string) =>
  statSync(join(process.cwd(), "public", path), { throwIfNoEntry: false })?.isFile() ?? false;
const isThere = (path: string) =>
  allPages().some(({ href }) => href === addressOf(path)) || isFile(path);

/** A link in a text of content/ that leads nowhere stops the build, and says where it stands. */
export function checkLinks(file: ContentFile) {
  for (const { block, href } of linksIn(file.blocks)) {
    const fault = faultOfLink(href, isThere, file.blocks);
    if (fault) throw file.wrongIn(block, fault);
  }
}
