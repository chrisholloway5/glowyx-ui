// @vitest-environment jsdom
import { beforeAll, describe, expect, it } from "vitest";
import { licencePlans } from "../content/licence.ts";
import { readRepo } from "../content/repo";
import { type DrawnGuide, drawnGuide } from "../site/drawn-guide.test-util";

describe("Licence and prices", () => {
  let guide: DrawnGuide;
  beforeAll(async () => {
    guide = await drawnGuide("pricing");
  });

  it("shows what each licence costs, and the lowest price is the one on the front page", () => {
    for (const { title, price } of licencePlans) {
      expect(guide.text).toContain(title);
      expect(guide.text).toContain(`$${price}`);
    }
    const lowest = Math.min(...licencePlans.map(({ price }) => price));
    expect(readRepo("apps/docs/src/app/page.tsx")).toContain(`from $${lowest} for work`);
  });

  it("sells only over a safe address, and says so while nobody can pay", () => {
    const addresses = licencePlans.flatMap(({ buy }) => buy ?? []);
    for (const address of addresses) expect(address).toMatch(/^https:\/\//);
    const notYet = guide.text.includes("You can't pay here yet");
    expect(notYet).toBe(addresses.length < licencePlans.length);
  });

  it("names the licence that the package and the repository have", () => {
    const { license } = JSON.parse(readRepo("packages/ui/package.json")) as { license: string };
    expect(license).toBe("PolyForm-Noncommercial-1.0.0");
    expect(guide.text).toContain("PolyForm Noncommercial License 1.0.0");
    for (const file of ["LICENSE", "packages/ui/LICENSE", "scripts/templates/base/LICENSE"]) {
      const text = readRepo(file);
      expect(text).toMatch(/^Required Notice: /);
      expect(text).toContain("# PolyForm Noncommercial License 1.0.0");
    }
    expect(readRepo("COMMERCIAL-LICENSE.md")).toContain("in the 12 months after");
  });
});
