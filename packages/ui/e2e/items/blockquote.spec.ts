import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";
import { needs } from "./engines.js";

const open = fixture("../items/blockquote.fixture");
const everywhere = { tag: "@engines" };

/** The text as Chromium reads it out, with the marks that CSS draws. */
async function readOut(page: Page, id: string): Promise<string> {
  const client = await page.context().newCDPSession(page);
  const { root } = await client.send("DOM.getDocument");
  const { nodeId } = await client.send("DOM.querySelector", {
    nodeId: root.nodeId,
    selector: `[data-testid=${id}]`,
  });
  const { node } = await client.send("DOM.describeNode", { nodeId });
  const { nodes } = await client.send("Accessibility.queryAXTree", {
    backendNodeId: node.backendNodeId,
    role: "StaticText",
  });
  return nodes.map(({ name }) => name?.value).join("|");
}

test("the marks are those of the quotation's language", async ({ page, browserName }) => {
  needs("words read out", browserName);
  await open(page);
  expect(await readOut(page, "german")).toContain("„|Es irrt der Mensch|“");
});

test("each paragraph opens, the last one closes, and a quote inside takes the inner marks", async ({
  page,
  browserName,
}) => {
  needs("words read out", browserName);
  await open(page);
  expect(await readOut(page, "long")).toMatch(/^“\|One\|“\|Two \|‘\|inner\|’\|“\|Three\|”$/);
  expect(await readOut(page, "nested")).toBe("“|They wrote |‘|winter|’|”");
});

test(
  "the large mark stands beside the words, or above them, and is never copied",
  everywhere,
  async ({ page }) => {
    await open(page);
    const places = await page.evaluate(() =>
      ["wide", "narrow"].map((id) => {
        const quote = document.querySelector(`[data-testid=${id}]`) as HTMLElement;
        const range = document.createRange();
        range.selectNodeContents(quote.lastChild as Text);
        const text = range.getBoundingClientRect();
        const mark = (quote.querySelector("svg") as SVGElement).getBoundingClientRect();
        getSelection()?.selectAllChildren(quote);
        return {
          beside: text.left - mark.right,
          above: text.top - mark.bottom,
          copied: getSelection()?.toString().trim(),
        };
      }),
    );
    expect(places[0]?.beside).toBeGreaterThan(8);
    expect(places[0]?.above).toBeLessThan(0);
    expect(places[1]?.above).toBeGreaterThan(0);
    for (const { copied } of places) expect(copied).toBe("The door knows");
  },
);

test("the line is on the side where the text begins", async ({ page }) => {
  await open(page, { dir: "rtl" });
  const { left, right } = await page.getByTestId("german").evaluate((quote) => {
    const { left, right } = getComputedStyle(quote, "::before");
    return { left, right };
  });
  expect(right).toBe("0px");
  expect(left).not.toBe("0px");
});
