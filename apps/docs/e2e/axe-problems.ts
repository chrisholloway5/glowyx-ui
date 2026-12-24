import { createRequire } from "node:module";
import type { Page } from "@playwright/test";

const axe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");

interface Axe {
  run(where: string): Promise<{ violations: { id: string; nodes: { html: string }[] }[] }>;
}

/** What axe finds wrong in the page's content, each with the first element it found it on. */
export async function axeProblems(page: Page, where = "main"): Promise<string[]> {
  // A component of ours gets the name of its label with its script.
  await page.waitForLoadState("networkidle");
  await page.addScriptTag({ path: axe });
  return page.evaluate(async (place) => {
    const { violations } = await (window as unknown as { axe: Axe }).axe.run(place);
    return violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`);
  }, where);
}
