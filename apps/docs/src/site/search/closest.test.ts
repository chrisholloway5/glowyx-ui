import { expect, it } from "vitest";
import { drawingRows, searchFiles } from "../../../../../scripts/docs/assets/search.ts";
import { items } from "../../lists/items.ts";
import { closestIn } from "./closest";
import type { Library } from "./rank";
import { folders } from "./rows";

const files = await searchFiles(items);
const rows = Object.fromEntries(
  folders.map((folder) => [
    folder,
    folder === "icons" ? drawingRows() : JSON.parse(files.get(`search/${folder}.json`) as string),
  ]),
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
  ["/docs/components/use-in-view/", "/docs/hooks/use-in-view/"],
  ["/fonts/inter/", "/docs/fonts/font-inter/"],
])("%s is nearest to %s", (address, href) => expect(closest(address)).toBe(href));

it.each(["/", "/docs/", "/wp-login.php", "/docs/components/xyzzy/", "/%E0%A4%A/"])(
  "%s is near to nothing",
  (address) => expect(closest(address)).toBeUndefined(),
);

it("knows the picture of a piece that has one", () => {
  const flagged = (flags: string): Library["rows"] => ({
    ...rows,
    components: [["dialog", "Dialog", "modal", "Overlays", flags]],
    blocks: [["sign-in", "Sign-in page", "", "Pages", flags]],
  });
  const picture = (address: string, flags: string) =>
    closestIn({ rows: flagged(flags) }, address)?.picture;
  expect(picture("/docs/components/dialog/", "pn")).toEqual({ id: "dialog" });
  expect(picture("/blocks/sign-in/", "p")).toEqual({ id: "sign-in", width: 1280 });
  expect(picture("/docs/components/dialog/", "")).toBeUndefined();
});

it("means a drawing only below the address of the drawings, which have no pages", () => {
  expect(closest("/docs/icons/bird/")).toBe("/docs/icons/?icon=bird");
  expect(closest("/docs/components/bird/")).toBeUndefined();
});
