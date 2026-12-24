import { expect, it } from "vitest";
import { searchFiles } from "../../../../../scripts/docs/assets/search.ts";
import { items } from "../../lists/items.ts";
import { closestIn } from "./closest";
import type { Library } from "./rank";
import { folders } from "./rows";

const files = await searchFiles(items);
const rows = Object.fromEntries(
  folders.map((folder) => [folder, JSON.parse(files.get(`search/${folder}.json`) as string)]),
) as Library["rows"];
const closest = (address: string) => closestIn({ rows }, address)?.href;

it.each([
  ["/docs/components/modal", "/docs/components/dialog/"],
  ["/docs/components/dailog/", "/docs/components/dialog/"],
  ["/dialog/", "/docs/components/dialog/"],
  ["/docs/components/dialog/examples/", "/docs/components/dialog/"],
  ["/docs/components/dialog/index.html", "/docs/components/dialog/"],
  ["/docs/components/dropdown-menu/", "/docs/components/menu/"],
  ["/docs/components/RadioGroup.html", "/docs/components/radio-group/"],
  ["/docs/components/tab/", "/docs/components/tabs/"],
  ["/docs/components/sonner/", "/docs/components/toast/"],
  ["/components/button/", "/docs/components/button/"],
  ["/hooks/useInView/", "/docs/hooks/use-in-view/"],
  ["/docs/installation/", "/docs/getting-started/"],
  ["/fonts/inter/", "/docs/fonts/font-inter/"],
])("%s is nearest to %s", (address, href) => expect(closest(address)).toBe(href));

it.each(["/", "/docs/", "/wp-login.php", "/docs/components/xyzzy/", "/%E0%A4%A/"])(
  "%s is near to nothing",
  (address) => expect(closest(address)).toBeUndefined(),
);
