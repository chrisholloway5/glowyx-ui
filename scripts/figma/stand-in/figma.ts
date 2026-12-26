/**
 * A stand-in for Figma, so that the plugin can be tried without it: a file in memory that takes the calls
 * the plugin makes. It is strict on purpose. Where Figma's documentation says that something throws, it
 * throws here; where the documentation doesn't say what happens, it throws too, so that the kit never
 * relies on it.
 */
import type { Effect, Figma, FontName, SolidPaint } from "../../../apps/figma/src/api.ts";
import { Document, type Measure, type Plan, plans, standInFonts } from "./document.ts";
import {
  pageOf,
  StandInComponent,
  StandInComponentSet,
  StandInFrame,
  type StandInNode,
  StandInPage,
  StandInRectangle,
  StandInSection,
  StandInText,
  StandInVector,
} from "./nodes.ts";
import { Refused } from "./rules.ts";
import {
  StandInCollection,
  StandInEffectStyle,
  StandInTextStyle,
  StandInVariable,
} from "./variables.ts";

export interface StandInOptions {
  plan?: Plan;
  fonts?: readonly FontName[];
  /** How large a text is. Without it a letter is a bit more than half as wide as it is high. */
  measure?: Measure;
  /** Whether a variable may be so many percent of another. */
  parts?: boolean;
  /** Whether a text can share its words out between its lines. */
  wraps?: boolean;
}

const roughly: Measure = (text, wide) => {
  const [first] = text.letters;
  const size = first?.size ?? text.fontSize;
  const line = first && "value" in first.line ? first.line.value : size * 1.21;
  const natural = text.letters.reduce((sum, { size }) => sum + size * 0.55, 0);
  const lines = wide === null ? 1 : Math.max(1, Math.ceil(natural / Math.max(1, wide)));
  return [natural, line * Math.min(lines, text.maxLines ?? lines)];
};

/** The first bytes of the kinds of pictures that Figma takes: PNG, JPEG and GIF. */
const KINDS = [
  [0x89, 0x50, 0x4e, 0x47],
  [0xff, 0xd8, 0xff],
  [0x47, 0x49, 0x46],
];

function checkPicture(data: Uint8Array): void {
  const kind = KINDS.find((first) => first.every((byte, at) => data[at] === byte));
  if (!kind) throw new Refused("createImage", "Image type is unsupported");
  if (kind !== KINDS[0]) return;
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  if (Math.max(view.getUint32(16), view.getUint32(20)) > 4096)
    throw new Refused("createImage", "Image is too large");
}

/** Everything of the stand-in that Figma's own object has, and the file behind it. */
export interface StandIn {
  figma: Figma;
  document: Document;
}

export function makeStandIn({
  plan = plans.professional,
  fonts = standInFonts,
  measure = roughly,
  parts = true,
  wraps = true,
}: StandInOptions = {}): StandIn {
  const document = new Document(plan, fonts, measure);
  document.parts = parts;
  document.wraps = wraps;
  const first = new StandInPage(document, "Page 1");
  first.loaded = true;
  document.pages.push(first);
  let current = first;
  const born = <N extends StandInNode>(node: N): N => {
    current.appendChild(node);
    return node;
  };
  const kept = <T>(list: T[], one: T): T => {
    list.push(one);
    return one;
  };

  /** A copy that follows a variable. */
  const bind = <T extends object>(where: string, one: T, variable: StandInVariable): T => {
    variable.alive(where);
    if (variable.resolvedType !== "COLOR")
      throw new Refused(where, `"${variable.name}" is no colour`);
    return { ...one, boundVariables: { color: { type: "VARIABLE_ALIAS", id: variable.id } } };
  };

  const figma = {
    root: {
      get children() {
        return [...document.pages];
      },
    },
    get currentPage() {
      return current;
    },
    set currentPage(_page) {
      throw new Refused("set_currentPage", "Cannot call with documentAccess: dynamic-page");
    },
    async setCurrentPageAsync(page: StandInPage) {
      page.alive("setCurrentPageAsync");
      await page.loadAsync();
      current = page;
    },
    createPage() {
      if (document.pages.length >= plan.pages)
        throw new Refused(
          "createPage",
          `The ${plan.name} plan only comes with ${plan.pages} pages. Upgrade to Professional for unlimited pages.`,
        );
      return kept(document.pages, new StandInPage(document, `Page ${document.pages.length + 1}`));
    },
    createSection: () => born(new StandInSection(document)),
    createFrame: () => born(new StandInFrame(document)),
    createRectangle: () => born(new StandInRectangle(document)),
    createText: () => born(new StandInText(document)),
    createVector: () => born(new StandInVector(document)),
    createComponent: () => born(new StandInComponent(document)),
    combineAsVariants(nodes: readonly StandInNode[], parent: StandInPage | StandInSection) {
      const where = "combineAsVariants";
      if (nodes.length === 0) throw new Refused(where, "the list of components is empty");
      if (nodes.some((node) => !(node instanceof StandInComponent)))
        throw new Refused(where, "every node has to be a component");
      if (nodes.some((node) => node.parent instanceof StandInComponentSet))
        throw new Refused(where, "a component is in a set already");
      // A new layer is on the page that is open, wherever its set is to go.
      if (nodes.some((node) => pageOf(node) !== pageOf(parent)))
        throw new Refused(where, "Grouped nodes must be in the same page as the parent");
      const set = new StandInComponentSet(document);
      parent.appendChild(set);
      const left = Math.min(...nodes.map(({ x }) => x));
      const top = Math.min(...nodes.map(({ y }) => y));
      for (const node of nodes) {
        const [x, y] = [node.x, node.y];
        set.appendChild(node);
        node.x = x - left;
        node.y = y - top;
      }
      set.x = left;
      set.y = top;
      return set;
    },
    createTextStyle: () => kept(document.textStyles, new StandInTextStyle(document)),
    createEffectStyle: () => kept(document.effectStyles, new StandInEffectStyle(document)),
    getLocalTextStylesAsync: async () => [...document.textStyles],
    getLocalEffectStylesAsync: async () => [...document.effectStyles],
    async loadFontAsync(font: FontName) {
      document.load(font);
    },
    listAvailableFontsAsync: async () => document.fonts.map((fontName) => ({ fontName })),
    base64Decode: (data: string) => new Uint8Array(Buffer.from(data, "base64")),
    createImage(data: Uint8Array) {
      if (data.length === 0) throw new Refused("createImage", "Image is empty");
      checkPicture(data);
      const hash = `image-${data.length}-${data.reduce((sum, byte) => (sum * 31 + byte) | 0, 7)}`;
      document.images.set(hash, data);
      return { hash };
    },
    variables: {
      getLocalVariablesAsync: async () => [...document.variables],
      getLocalVariableCollectionsAsync: async () => [...document.collections],
      createVariable(
        name: string,
        collection: StandInCollection,
        type: StandInVariable["resolvedType"],
      ) {
        const where = "createVariable";
        if (typeof collection === "string")
          throw new Refused(
            where,
            "Cannot call with documentAccess: dynamic-page. Pass a collection.",
          );
        collection.alive(where);
        if (collection.variables.length >= 5000)
          throw new Refused(where, "a collection can't have more than 5,000 variables");
        const variable = new StandInVariable("new", collection, type);
        variable.name = name;
        return kept(document.variables, variable);
      },
      createVariableCollection: (name: string) =>
        kept(document.collections, new StandInCollection(document, name)),
      createVariableAlias: ({ id }: StandInVariable) => ({ type: "VARIABLE_ALIAS" as const, id }),
      setBoundVariableForPaint: (paint: SolidPaint, _field: "color", variable: StandInVariable) =>
        bind("setBoundVariableForPaint", paint, variable),
      /** What comes back has no spread, whatever went in. */
      setBoundVariableForEffect: (effect: Effect, _field: "color", variable: StandInVariable) =>
        bind("setBoundVariableForEffect", { ...effect, spread: 0 }, variable),
    },
  };
  return { figma: figma as unknown as Figma, document };
}
