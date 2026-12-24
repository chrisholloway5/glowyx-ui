import { describe, expect, it } from "vitest";
import { fullPageMetadata, pageAt, pageMetadata } from "./page-metadata.ts";

describe("pageMetadata", () => {
  it("gives a piece its title, its description and its own address", () => {
    const { title, description, alternates } = pageMetadata("/docs/components/dialog/");
    expect(title).toBe("React Dialog component");
    expect(description).toBe(pageAt("/docs/components/dialog/").description);
    expect(alternates?.canonical).toBe(
      "https://chrisholloway5.github.io/glowyx-ui/docs/components/dialog/",
    );
  });

  it("doesn't add the site's name to the front page's title a second time", () => {
    expect(pageMetadata("/").title).toEqual({ absolute: expect.stringContaining("Glowyx UI") });
  });

  it("keeps a template that stands alone out of search engines", () => {
    const alone = fullPageMetadata("/docs/blocks/analytics-dashboard/");
    expect(alone).toMatchObject({
      title: "Analytics dashboard, full page",
      robots: { index: false },
    });
    expect(alone.alternates).toBeUndefined();
  });

  it("stops at an address that no page has", () => {
    expect(() => pageMetadata("/x/")).toThrow('No page "/x/"');
  });
});
