import { expect, it } from "vitest";
import { addressWords } from "./address-words.ts";

it.each([
  ["/docs/components/dropdown-menu/", "dropdown menu"],
  ["/docs/components/RadioGroup.html", "radio group"],
  ["/docs/components/dialog/index.html", "dialog"],
  ["/docs/components/dialog/examples/", "dialog"],
  ["/hooks/useInView", "use in view"],
  ["/docs/blocks/größe/", "größe"],
  ["/wp-login.php", "wp login"],
  ["/docs/components/", ""],
  ["/%E0%A4%A", "e0 a4 a"],
  ["/", ""],
])("takes from %s the words “%s”", (address, words) => {
  expect(addressWords(address)).toBe(words);
});
