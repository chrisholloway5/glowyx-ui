import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { pagesByPath } from "./page-metadata.ts";
import { StructuredData, structuredData } from "./structured-data.tsx";

const HOST = "https://glowyx-ui.com";

interface Step {
  position: number;
  name: string;
  item: string;
}
const stepsOf = (path: string) =>
  (structuredData(path)[0] as { itemListElement: Step[] }).itemListElement;

afterEach(() => vi.unstubAllEnvs());

describe("what a page tells search engines", () => {
  it("is where it stands, from the front page down to itself", () => {
    const steps = stepsOf("/docs/components/dialog/");
    expect(steps[0]).toMatchObject({ position: 1, name: "Glowyx UI", item: `${HOST}/` });
    expect(steps[1]).toMatchObject({ name: "All components", item: `${HOST}/docs/components/` });
    expect(steps.at(-1)).toMatchObject({
      position: steps.length,
      name: "Dialog",
      item: `${HOST}/docs/components/dialog/`,
    });
    expect(stepsOf("/docs/components/").map(({ name }) => name)).toEqual([
      "Glowyx UI",
      "All components",
    ]);
  });

  it("holds for every page: at least two steps, none twice, none without content", () => {
    const pages = pagesByPath();
    const wrong = [...pages.keys()].filter((path) => {
      if (path === "/") return false;
      const steps = stepsOf(path);
      const above = steps.slice(0, -1).map(({ item }) => pages.get(item.slice(HOST.length)));
      return (
        steps.length < 2 ||
        new Set(steps.map(({ item }) => item)).size < steps.length ||
        above.some((page) => !page || page.soon)
      );
    });
    expect(wrong).toEqual([]);
  });

  it("is the site and the library on the front page", () => {
    vi.stubEnv("NPM_VERSION", "0.9.0");
    expect(structuredData("/")).toMatchObject([
      { "@type": "WebSite", name: "Glowyx UI", url: `${HOST}/` },
      {
        "@type": "SoftwareSourceCode",
        name: "Glowyx UI",
        version: "0.9.0",
        sameAs: [
          "https://github.com/chrisholloway5/glowyx-ui",
          "https://www.npmjs.com/package/glowyx-ui",
        ],
      },
    ]);
  });

  it("is a piece's source too, with its version once npm has it", () => {
    vi.stubEnv("NPM_VERSION", "0.9.0");
    vi.stubEnv("NPM_EXPORTS", ". ./dialog");
    expect(structuredData("/docs/components/dialog/")[1]).toMatchObject({
      "@type": "SoftwareSourceCode",
      name: "Dialog",
      codeRepository: expect.stringMatching(/\/packages\/ui\/src\/components\/ui\/dialog\.tsx$/),
      version: "0.9.0",
    });
    expect(structuredData("/docs/components/menu/")[1]).not.toHaveProperty("version");
    expect(structuredData("/docs/fonts/font-geist/")).toHaveLength(1);
    expect(structuredData("/docs/getting-started/")).toHaveLength(1);
  });

  it("can't end the script it stands in", () => {
    const html = renderToString(<StructuredData path="/docs/components/dialog/" />);
    const [, json = ""] =
      /^<script type="application\/ld\+json">([^<]+)<\/script>$/.exec(html) ?? [];
    expect(JSON.parse(json)).toHaveProperty("@graph");
  });
});
