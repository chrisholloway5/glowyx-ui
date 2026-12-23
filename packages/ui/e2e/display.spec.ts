import { expect, test } from "@playwright/test";
import { fixture } from "./support.js";

test.use({ viewport: { width: 320, height: 800 } });

const open = fixture("display");

for (const dir of ["ltr", "rtl"] as const) {
  test(`avatars in a group overlap whatever they are drawn as, in ${dir}`, async ({ page }) => {
    await open(page, { dir });
    // Two plain ones, one that opens a tooltip, one in a link, and one with corners of its own.
    const avatars = await page.getByTestId("avatars").evaluate((group) =>
      Array.from(group.children, (el) => {
        const { left, right, width, height } = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        return { left, right, width, height, ring: s.boxShadow, corner: s.borderRadius };
      }),
    );
    expect(avatars).toHaveLength(5);
    for (const [i, avatar] of avatars.entries()) {
      expect([avatar.width, avatar.height], `avatar ${i}`).toEqual([40, 40]);
      expect(avatar.ring, `the ring of avatar ${i}`).toContain("0px 0px 0px 2px");
      const before = avatars[i - 1];
      if (!before) continue;
      const overlap = dir === "ltr" ? before.right - avatar.left : avatar.right - before.left;
      expect(overlap, `avatar ${i} over the one before it`).toBeCloseTo(8, 1);
    }
    const corners = avatars.map((avatar) => Number.parseFloat(avatar.corner));
    expect(Math.min(...corners.slice(0, 4)), "the round ones").toBeGreaterThanOrEqual(20);
    expect(corners[4], "the one with its own corners").toBeLessThan(20);
  });
}
