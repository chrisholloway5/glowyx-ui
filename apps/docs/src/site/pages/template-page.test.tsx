// @vitest-environment jsdom
import { renderToString } from "react-dom/server";
import { prerender } from "react-dom/static";
import { afterEach, describe, expect, it, vi } from "vitest";
import { itemHref } from "../../content/kinds.ts";
import { proTemplates } from "../../content/licence.ts";
import { items } from "../../lists/items.ts";
import { TemplatePage } from "./template-page";
import { TemplatesPage } from "./templates-page";

/** next/link keeps the slash at the end of an address, as next.config.ts asks for. */
vi.hoisted(() => {
  process.env.__NEXT_TRAILING_SLASH = "true";
});

vi.mock("next/navigation", () => ({ usePathname: () => "/docs/templates/" }));
// It asks the registry, which only the build of the site writes.
vi.mock("../template-files", async (load) => ({
  ...(await load<typeof import("../template-files")>()),
  drawnIn: () => items.filter(({ id }) => id === "button"),
}));

const templates = items.filter((item) => item.kind === "template");
const read = (html: string) => new DOMParser().parseFromString(html, "text/html");
const hrefs = (page: ParentNode) =>
  [...page.querySelectorAll("a")].map((a) => a.getAttribute("href"));

afterEach(() => vi.unstubAllEnvs());

describe("the list of templates", () => {
  it("has each with its sentence and the number of its pages, and one link to it", () => {
    const page = read(renderToString(<TemplatesPage />));
    const cards = [...page.querySelectorAll("li")];
    expect(cards).toHaveLength(templates.length);
    for (const [i, item] of templates.entries()) {
      expect(cards[i] && hrefs(cards[i])).toEqual([itemHref(item)]);
      expect(cards[i]?.textContent).toContain(item.description);
      expect(cards[i]?.textContent).toMatch(new RegExp(`${item.pages.length} pages?`));
    }
  });

  it("names the one that stays free, and leads to what a licence costs", () => {
    const page = read(renderToString(<TemplatesPage />));
    const free = templates.find((item) => item.id === proTemplates.free);
    expect(free).toBeDefined();
    expect(page.body.textContent).toContain(
      `With version ${proTemplates.since}, ${free?.title} stays free`,
    );
    expect(hrefs(page)).toContain("/docs/pricing/");
  });
});

describe.each(templates.map((item) => [item.id, item] as const))("the page of %s", (id, item) => {
  // The site is built this way: a page with code on it waits for the colours of the code.
  const drawn = async () => {
    const { prelude } = await prerender(<TemplatePage item={item} />);
    return read(await new Response(prelude).text());
  };

  it("says without a script what it is, and leads to each of its pages and to all it is made of", async () => {
    const page = await drawn();
    expect(page.querySelector("h1")?.textContent).toBe(item.title);
    const links = hrefs(page);
    for (const { path, query = "", title, does, sections } of item.pages) {
      const live = `/templates/${id}${path === "/" ? "" : path}/${query}`;
      expect(links).toContain(live);
      expect(page.querySelector(`#pages ~ ul a[href="${live}"]`)?.textContent).toBe(title);
      expect(page.body.textContent).toContain(does);
      for (const section of sections) expect(links).toContain(`/docs/blocks/${section}/`);
    }
    expect(links).toContain(`/docs/fonts/${item.look.pairing}/`);
    expect(links).toContain("/docs/components/button/");
    // Code that is shown as code may have such signs.
    for (const code of page.querySelectorAll("pre")) code.remove();
    expect(page.body.textContent).not.toMatch(/undefined|\[object|`/);
    for (const code of page.querySelectorAll("#make-it-yours ~ * code"))
      expect(code.textContent).not.toBe("");
  });

  it("says whether it moves to Pro", async () => {
    const page = await drawn();
    const says = page.body.textContent?.includes("this template moves to Pro");
    expect(says).toBe(id !== proTemplates.free);
  });

  it("gives the command and the file as soon as npm has its package, and neither before", async () => {
    vi.stubEnv("NPM_VERSION", item.since);
    const out = await drawn();
    expect(out.body.textContent).toContain(
      `npx create-next-app@latest my-site --example "https://github.com/chrisholloway5/glowyx-ui/tree/v${item.since}/templates/${id}"`,
    );
    expect(hrefs(out)).toContain(`/templates/${id}.zip`);

    vi.stubEnv("NPM_VERSION", "0.0.1");
    const before = await drawn();
    expect(before.body.textContent).not.toContain("create-next-app");
    expect(hrefs(before)).not.toContain(`/templates/${id}.zip`);
    expect(before.body.textContent).toContain(`version ${item.since} of the package`);
  });
});
