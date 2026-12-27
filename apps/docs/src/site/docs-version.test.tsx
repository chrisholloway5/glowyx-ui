import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import DocsLayout from "../app/docs/layout";
import { readRepo } from "../content/repo.ts";
import { DocsVersion } from "./docs-version";

vi.mock("next/navigation", () => ({ usePathname: () => "/docs/components/button/" }));
afterEach(() => vi.unstubAllEnvs());

const said = () => renderToString(<DocsVersion />).replaceAll("<!-- -->", "");

it("names the version that npm has, and leads to those before it", () => {
  vi.stubEnv("NPM_VERSION", "0.4.1");
  expect(said()).toContain("These docs are for version 0.4.1.");
  expect(said()).toMatch(/href="\/changelog\/?"/);
});

it("takes the package's own version where nobody has asked npm", () => {
  vi.stubEnv("NPM_VERSION", undefined);
  const { version } = JSON.parse(readRepo("packages/ui/package.json"));
  expect(said()).toContain(`These docs are for version ${version}.`);
});

it("stands on every page of the docs, whatever is on it", () => {
  const page = renderToString(<DocsLayout>The page</DocsLayout>);
  expect(page).toMatch(/The page[\s\S]*These docs are for version/);
});
