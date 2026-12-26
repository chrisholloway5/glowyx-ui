/** How people get a whole template: with one command, as a file to download, or just to look at. */
import type { TemplateItem } from "./item.ts";
import { npmVersion } from "./on-npm.ts";
import { GITHUB_URL } from "./site.ts";

type Template = Pick<TemplateItem, "id" | "since">;

/** The piece with every value of a setting of a template's look, whose file its stylesheet imports. */
export const presetOf: Readonly<
  Record<Exclude<keyof TemplateItem["look"]["settings"], "theme" | "wireframe">, string>
> = {
  brand: "preset-brand",
  gray: "preset-gray",
  corners: "preset-radius",
  density: "preset-density",
  depth: "preset-shadow",
  fields: "preset-field",
  focus: "preset-focus",
  motion: "preset-motion",
  text: "preset-text",
  night: "preset-night",
  contrast: "mode-contrast",
  signals: "mode-signals",
};

function isBefore(a: string, b: string): boolean {
  const [first, second] = [a, b].map((version) => version.split(".").map(Number));
  const at = second?.findIndex((number, index) => number !== first?.[index]) ?? -1;
  return at >= 0 && (first?.[at] ?? 0) < (second?.[at] ?? 0);
}

/** Whether npm has the version of the package that it came with. */
export const isOut = ({ since }: Template) => !isBefore(npmVersion(), since);

/** The version of the repository that it is taken from: the one whose package people get from npm. */
export const templateTag = (item: Template) => `v${isOut(item) ? npmVersion() : item.since}`;

/** Copies the folder and installs what it needs. create-next-app is Next.js's own, so nothing of ours runs. */
export const startCommand = (item: Template) =>
  `npx create-next-app@latest my-site --example "${GITHUB_URL}/tree/${templateTag(item)}/templates/${item.id}"`;

/** Where it stands as a site of its own. */
export const liveHref = ({ id }: Pick<Template, "id">) => `/templates/${id}/`;
export const zipHref = ({ id }: Pick<Template, "id">) => `/templates/${id}.zip`;

/** What the picture of one of its pages is named after: "software-site-page-pricing". The first page stands for all. */
export const pagePicture = (id: string, path: string) =>
  path === "/" ? id : `${id}-page-${path.split("/").filter(Boolean).join("-")}`;

/** The sentence on the page of a template that npm doesn't have the package for. */
export const notOutYet = ({ since }: Template) =>
  `It comes with version ${since} of the package, which npm doesn't have yet.`;
