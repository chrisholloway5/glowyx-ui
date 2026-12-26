import { readFileSync } from "node:fs";
import { join } from "node:path";
import { transform } from "lightningcss";
import { describe, expect, it } from "vitest";
import { scopeStyles, unscopedSelectors } from "./scope-css.ts";

const ours = ":where([data-slot],.glowyx)";

/** What the Tailwind CLI writes for browsers without @property, here with one variable. */
function fallback(selectors = "*,:before,:after,::backdrop"): string {
  return `@layer properties{@supports (-webkit-hyphens:none){${selectors}{--tw-border-style:solid}}}`;
}
/** Our elements and what they draw around themselves, in a tree that `root` limits. */
function every(root: string): string {
  const selectors = ["", ":before", ":after", "::backdrop"].map((part) => root + ours + part);
  return `${selectors.join()}{--tw-border-style:solid}`;
}
const scopedFallback = `@layer properties{@supports ((-webkit-hyphens:none)){${every("")}}${every(":host ")}}`;

/** The stylesheet's rules once they are scoped, without the fallback that every sheet has. */
function scoped(css: string): string {
  return scopeStyles(fallback() + css).replace(scopedFallback, "");
}

describe("scopeStyles", () => {
  it("limits a utility to the elements that are ours", () => {
    expect(scoped(".flex{display:flex}")).toBe(`.flex${ours}{display:flex}`);
    expect(scoped(".flex,.grid{gap:4px}")).toBe(`.flex${ours},.grid${ours}{gap:4px}`);
  });

  it("keeps what follows the class behind it", () => {
    expect(scoped(".hover\\:underline:hover{color:red}")).toBe(
      `.hover\\:underline${ours}:hover{color:red}`,
    );
    expect(scoped(".file\\:p-0::file-selector-button{padding:0}")).toBe(
      `.file\\:p-0${ours}::file-selector-button{padding:0}`,
    );
  });

  it("puts the condition on the element with the class, not on the one it draws", () => {
    expect(scoped(".\\[\\&\\>svg\\]\\:size-4>svg{width:16px}")).toBe(
      `.\\[\\&\\>svg\\]\\:size-4${ours}>svg{width:16px}`,
    );
    expect(scoped(".has-disabled\\:p-0:has(:disabled){padding:0}")).toBe(
      `.has-disabled\\:p-0${ours}:has(:disabled){padding:0}`,
    );
  });

  it("finds a class inside :where()", () => {
    expect(scoped(":where(.\\[\\:where\\(\\&\\)\\]\\:relative){position:relative}")).toBe(
      `:where(.\\[\\:where\\(\\&\\)\\]\\:relative${ours}){position:relative}`,
    );
  });

  it("takes an ancestor out of the brackets that Tailwind writes, where a browser doesn't see it", () => {
    expect(scoped(":is(.\\*\\:p-0>*){padding:0}")).toBe(`.\\*\\:p-0${ours}>*{padding:0}`);
    expect(scoped(":is(.\\*\\*\\:p-0 *):hover{padding:0}")).toBe(
      `.\\*\\*\\:p-0${ours} :hover{padding:0}`,
    );
    // Both halves stay without weight.
    expect(scoped(":where(.divide-y>:not(:last-child)){padding:0}")).toBe(
      `:where(.divide-y${ours})>:where(:not(:last-child)){padding:0}`,
    );
  });

  it("leaves an ancestor in the brackets beside a :has(), which is then only asked behind it", () => {
    expect(scoped(":where(.row>*):where(:has(~b)) i{padding:0}")).toBe(
      `:where(.row${ours}>*):where(:has(~b)) i{padding:0}`,
    );
    expect(scoped(":is(.row>*,b){padding:0}")).toBe(`:is(.row${ours}>*,b){padding:0}`);
  });

  it("puts the condition behind each place of a class that a selector has twice", () => {
    expect(scoped(".p-0:is(b,b~:where(.p-0)){padding:0}")).toBe(
      `.p-0${ours}:is(b,b~:where(.p-0${ours})){padding:0}`,
    );
  });

  // Each element that is added has a data-slot. With that before a ~, a browser styles all behind it anew.
  it("puts no condition between a class that sets a variable of ours and a ~", () => {
    const css = ".\\[\\&\\~\\*\\]\\:\\[--glowyx-top\\:0px\\]~*{--glowyx-top:0px}";
    expect(scoped(css)).toBe(css);
    expect(unscopedSelectors(css)).toEqual([]);
    expect(scoped(".mt-0~*{margin:0}")).toBe(`.mt-0${ours}~*{margin:0}`);
    expect(unscopedSelectors(".mt-0~*{margin:0}")).toEqual([".mt-0~*"]);
  });

  it("leaves out Tailwind's text sizes for a part, since a page may have a --text-sm of its own", () => {
    const sizes = "--text-sm:calc(.875rem*var(--glowyx-type-scale,1))";
    expect(scoped(`[class*=letters-]{${sizes};--text-lg:2rem}`)).toBe("");
    expect(scoped(`:root{${sizes};--radius:1rem}`)).toBe(`:root{${sizes};--radius:1rem}`);
  });

  it("reaches the rules inside media, container and feature queries", () => {
    expect(scoped("@media print{@supports (gap:1px){.flex{display:flex}}}")).toBe(
      `@media print{@supports (gap:1px){.flex${ours}{display:flex}}}`,
    );
  });

  it("takes the classes that a variant looks for as they are", () => {
    expect(scoped(".dark\\:p-0:where(.dark,.dark *){padding:0}")).toBe(
      `.dark\\:p-0${ours}:where(.dark,.dark *){padding:0}`,
    );
    expect(scoped(":where(.group\\/row):hover .p-0{padding:0}")).toBe(
      `:where(.group\\/row):hover .p-0${ours}{padding:0}`,
    );
  });

  it("takes a class that the utility itself names as it is", () => {
    expect(
      scoped(
        ":where(.\\[\\:where\\(\\&\\.flex-col\\)\\>\\*\\]\\:shrink-0.flex-col)>*{flex-shrink:0}",
      ),
    ).toBe(
      `:where(.\\[\\:where\\(\\&\\.flex-col\\)\\>\\*\\]\\:shrink-0${ours}.flex-col)>*{flex-shrink:0}`,
    );
    expect(scoped(".\\[\\&_\\.icon\\]\\:p-0 .icon{padding:0}")).toBe(
      `.\\[\\&_\\.icon\\]\\:p-0${ours} .icon{padding:0}`,
    );
  });

  it("leaves the tokens, our own element rules and keyframes alone", () => {
    const css =
      ":root,:host{--primary:red}.dark,:host(.dark){--primary:blue}:where(a[data-slot]){color:inherit}" +
      "@keyframes glowyx-spin{to{rotate:360deg}}";
    expect(scoped(css)).toBe(css);
  });

  it("stops at a selector with two classes that could be the utility", () => {
    expect(() => scoped(".icon .p-0{padding:0}")).toThrow("can't tell which class is ours in");
  });

  // A shadow root has no @property defaults, so our elements there need them from the sheet itself.
  it("gives our elements Tailwind's initial values, in a shadow root without its condition", () => {
    expect(scopeStyles(fallback())).toBe(scopedFallback);
  });

  it("stops when Tailwind writes that fallback another way", () => {
    for (const css of [
      ".flex{display:flex}",
      "@layer properties{*,:before,:after,::backdrop{--tw-border-style:solid}}",
      fallback(":root"),
    ]) {
      expect(() => scopeStyles(css)).toThrow("Tailwind's @property fallback");
    }
  });
});

describe("unscopedSelectors", () => {
  it("passes a scoped stylesheet", () => {
    const css =
      ".flex,.dark\\:p-0:where(.dark,.dark *){gap:4px}:root,:host{--primary:red}.dark{--a:b}";
    expect(unscopedSelectors(scopeStyles(fallback() + css))).toEqual([]);
  });

  it("names what could match an element that isn't ours", () => {
    const css = `*,::before{margin:0}@media print{.flex{display:flex}}h1 ${ours}{color:red}.dark a{color:red}`;
    expect(unscopedSelectors(css)).toEqual(["*", ":before", ".flex", ".dark a"]);
  });

  it("lets every rule of the theme through as it is, for all of them stand on a mode's class", () => {
    const theme = readFileSync(
      join(import.meta.dirname, "../../packages/ui/src/styles/tokens.css"),
      "utf8",
    );
    const plain = transform({ filename: "a.css", code: Buffer.from(theme), minify: true });
    expect(plain.code.toString()).toContain(".dark .light");
    expect(scoped(theme)).toBe(plain.code.toString());
    expect(unscopedSelectors(theme)).toEqual([]);
    // Outside a dark part these are the page's own.
    expect(
      unscopedSelectors(".light{--a:b}.dark :where(.light){--a:b}.dark .light a{--a:b}"),
    ).toEqual([".light", ".dark :where(.light)", ".dark .light a"]);
  });

  it("lets the wireframe mode's tokens through, on the page and in a shadow root", () => {
    const css =
      ":host(.wireframe),.wireframe.wireframe{--a:b}.wireframe.dark,.wireframe .dark,.dark .wireframe," +
      ":host(.wireframe.dark),:host(.wireframe) .dark,:host(.dark) .wireframe{--a:c}";
    expect(scoped(css)).toBe(css);
    expect(unscopedSelectors(css)).toEqual([]);
    expect(unscopedSelectors(".wireframe a,.wireframe .flex{color:red}")).toEqual([
      ".wireframe a",
      ".wireframe .flex",
    ]);
  });
});
