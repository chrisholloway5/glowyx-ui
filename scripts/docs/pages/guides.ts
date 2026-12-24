import { type GuideData, guideList } from "../../../apps/docs/src/content/guides.ts";
import { readDrawing } from "../../icons/drawing.ts";
import { art, styles } from "../../icons/styles.ts";
import { docsPage, HEAD, quote, route, templateImport } from "./route.ts";
import type { PageWriter } from "./types.ts";

/** The drawings that Using icons shows. */
const shown = ["calendar", "arrow-right", "truck"];

/** Their paths in each style. The icons themselves are written by the package's build, which may be still to come. */
const drawings = () => {
  const paths = shown.map((id) => {
    const drawing = readDrawing(id);
    return [id, Object.fromEntries(styles.map((style) => [style, art(drawing, style)]))];
  });
  return `${HEAD}import type { GuideIcons } from "../guides/icon-art";

export const guideIcons: GuideIcons = ${JSON.stringify(Object.fromEntries(paths))};
`;
};

/**
 * A route for each guide that has its words. One route with a parameter would put what any guide runs in
 * the browser, such as the panel of Motion, into all of them.
 */
export const guidePages: PageWriter = () =>
  new Map([
    ["generated/guide-icons.ts", drawings()],
    ...(guideList as readonly GuideData[])
      .filter(({ soon }) => !soon)
      .map(({ slug }): [string, string] => [
        docsPage(slug),
        route({
          path: `/docs/${slug}/`,
          imports: [
            `import { guide } from "@/guides/${slug}";`,
            templateImport("GuidePage", "guide-page"),
          ],
          page: `<GuidePage slug=${quote(slug)} guide={guide} />`,
        }),
      ]),
  ]);
