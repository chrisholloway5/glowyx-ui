import { CHANGELOG, releases } from "../../../apps/docs/src/content/changelog.ts";
import { quote, route, templateImport } from "./route.ts";
import type { PageWriter } from "./types.ts";

const FOLDER = "app/changelog/(pieces)";

/** The changelog, and a page for each version that npm has. */
export const changelogPages: PageWriter = () =>
  new Map([
    [
      `${FOLDER}/page.tsx`,
      route({
        path: CHANGELOG,
        imports: [templateImport("ChangelogPage", "changelog-page")],
        page: "<ChangelogPage />",
      }),
    ],
    ...releases().map(({ version, path }): [string, string] => [
      `${FOLDER}/${path.slice(CHANGELOG.length)}page.tsx`,
      route({
        path,
        imports: [templateImport("ReleasePage", "release-page")],
        page: `<ReleasePage version=${quote(version)} />`,
      }),
    ]),
  ]);
