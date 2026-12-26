import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { betweenTags } from "../../../../scripts/docs/html.ts";
import { ComponentLinks } from "./component-links";

const htmlOf = (...slugs: string[]) => renderToStaticMarkup(<ComponentLinks slugs={slugs} />);
const textOf = (...slugs: string[]) => betweenTags(htmlOf(...slugs));

it("names pieces and packages as a sentence does", () => {
  expect(textOf("toggle")).toBe("Toggle");
  expect(textOf("toggle", "lucide-react")).toBe("Toggle and lucide-react");
  expect(textOf("card", "toggle", "lucide-react")).toBe("Card, Toggle and lucide-react");
});

it("links what has a page", () => {
  const links = htmlOf("toggle", "lucide-react").match(/href="[^"]*"/g);
  expect(links).toEqual([expect.stringContaining("/docs/components/toggle")]);
});
