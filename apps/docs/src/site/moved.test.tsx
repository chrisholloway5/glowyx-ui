import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { betweenTags } from "../../../../scripts/docs/html.ts";
import { Moved, movedMetadata } from "./moved.tsx";
import { pageMetadata } from "./page-metadata.ts";

afterEach(() => vi.unstubAllEnvs());

describe("an address that leads on", () => {
  it("does so without script, under the site's own path", () => {
    vi.stubEnv("NEXT_PUBLIC_BASE_PATH", "/glowyx-ui");
    const html = renderToString(<Moved to="/docs/getting-started/" />);
    expect(html).toContain(
      '<meta http-equiv="refresh" content="0;url=/glowyx-ui/docs/getting-started/"',
    );
    expect(betweenTags(html)).toBe("Getting startedThis page is at Getting started.");
  });

  it("counts as the page it leads to", () => {
    const { title, alternates } = pageMetadata("/docs/getting-started/");
    expect(movedMetadata("/docs/getting-started/")).toMatchObject({
      title,
      alternates: { canonical: alternates?.canonical },
    });
  });

  it("stops the build when that page isn't there", () => {
    expect(() => movedMetadata("/docs/gone/")).toThrow('No page "/docs/gone/"');
  });
});
