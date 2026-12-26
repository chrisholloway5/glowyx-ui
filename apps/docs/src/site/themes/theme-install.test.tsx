import { text } from "node:stream/consumers";
import { renderToStaticMarkup } from "react-dom/server";
import { prerenderToNodeStream } from "react-dom/static";
import { afterEach, expect, it, vi } from "vitest";
import { betweenTags } from "../../../../../scripts/docs/html.ts";
import { items } from "../../lists/items.ts";
import { ThemePage } from "../pages/theme-page";
import { NpmNote, ThemeCommand } from "./theme-install";

afterEach(() => vi.unstubAllEnvs());

const note = (id: string, title: string) =>
  betweenTags(renderToStaticMarkup(<NpmNote item={{ id, title }} />));

it("says which theme npm doesn't have yet, by the file that the package would hand out", () => {
  vi.stubEnv("NPM_VERSION", "0.2.0");
  vi.stubEnv("NPM_EXPORTS", ". ./theme.css ./themes/theme-forest.css");
  expect(note("theme", "Glowyx theme")).toBe("");
  expect(note("theme-forest", "Forest")).toBe("");
  expect(note("preset-radius", "Radius")).toMatch(
    /The version on npm doesn(?:'|&#x27;)t have Radius yet/,
  );
});

it("offers a theme in the words of every package manager, and says before the first release what npm lacks", async () => {
  vi.stubEnv("NPM_VERSION", "0.0.0");
  vi.stubEnv("NPM_EXPORTS", ".");
  const item = items.find((each) => each.id === "theme");
  if (item?.kind !== "theme") throw new Error("Our own theme has gone.");
  // Its code is coloured on the way, so the page takes a moment.
  const page = await text((await prerenderToNodeStream(<ThemePage item={item} />)).prelude);
  // It stands in a tab that is closed at first: the choice comes with the press that opens it.
  const words = page.split(/<[^>]+>/).join("");
  expect(words).toMatch(/npx shadcn@latest add \S+\/theme\.json/);
  const command = renderToStaticMarkup(<ThemeCommand item={item} />);
  expect(command).toContain('aria-label="Package manager"');
  expect(page).toMatch(/The package isn(?:'|&#x27;)t on npm yet/);
});
