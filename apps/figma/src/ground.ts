/**
 * Finds a place for everything: a page for each category where the plan allows as many pages, and else
 * one page with a section for each. A free team has three pages in a file. Nothing here goes by the
 * name of a plan: the plugin tries, and goes by what Figma says.
 */
import type {
  ComponentNode,
  ComponentSetNode,
  Figma,
  PageNode,
  Parent,
  SceneNode,
  SectionNode,
} from "./api.ts";
import type { KitHead } from "./kit.ts";
import { mark, markOf } from "./marks.ts";

export type Place = PageNode | SectionNode;
export type Made = ComponentNode | ComponentSetNode;

const GAP = 80;
/** Room in a section around what is in it. Figma writes the section's name above it. */
const PAD = 64;

const isSection = (node: SceneNode): node is SectionNode => node.type === "SECTION";

export class Ground {
  readonly #figma: Figma;
  readonly #pages = new Map<string, PageNode>();
  readonly #sections = new Map<string, SectionNode>();
  /** Every component and set of an earlier run, by its mark. */
  readonly made = new Map<string, Made>();
  readonly #homes = new Map<string, Place>();
  /** Whether all categories share a page. */
  narrow = false;

  private constructor(figma: Figma) {
    this.#figma = figma;
  }

  static async open(figma: Figma, head: KitHead): Promise<Ground> {
    const ground = new Ground(figma);
    for (const page of figma.root.children) {
      await page.loadAsync();
      const is = markOf(page);
      if (is) ground.#pages.set(is, page);
      ground.#look(page);
    }
    await ground.#settle(head);
    return ground;
  }

  /** Takes note of what is ours in a page or a section. */
  #look(place: Parent): void {
    for (const node of place.children) {
      const is = markOf(node);
      if (isSection(node)) {
        if (is) this.#sections.set(is, node);
        this.#look(node);
      } else if (is && (node.type === "COMPONENT" || node.type === "COMPONENT_SET"))
        this.made.set(is, node as Made);
    }
  }

  /** Our page of this name: the one that is there, an empty one, or a new one. Null when the plan has no more. */
  async #page(key: string, title: string): Promise<PageNode | null> {
    let page = this.#pages.get(key);
    if (!page) {
      const pages = this.#figma.root.children;
      const [first] = pages;
      const blank = pages.length === 1 && first && !markOf(first) && first.children.length === 0;
      try {
        page = blank ? first : this.#figma.createPage();
      } catch {
        return null;
      }
      await page.loadAsync();
      mark(page, key);
      this.#pages.set(key, page);
    }
    page.name = title;
    return page;
  }

  async #settle({ categories }: KitHead): Promise<void> {
    const start = await this.#page("page:start", "Glowyx UI");
    const icons = await this.#page("page:icons", "Icons");
    this.narrow = this.#pages.has("page:components");
    const own = new Map<string, PageNode>();
    for (const { id, title } of this.narrow ? [] : categories) {
      const page = await this.#page(`page:category:${id}`, title);
      if (!page) {
        this.narrow = true;
        break;
      }
      own.set(id, page);
    }
    const all = this.narrow ? await this.#share([...own.values()]) : null;
    const rest = all ?? icons ?? start;
    if (!rest)
      throw new Error("This file has no room for another page. Run the plugin in an empty file.");
    this.#homes.set("start", start ?? this.section(rest, "section:start", "Glowyx UI"));
    this.#homes.set("icons", icons ?? this.section(rest, "section:icons", "Icons"));
    for (const { id, title } of categories) {
      const page = this.narrow ? undefined : own.get(id);
      this.#homes.set(id, page ?? this.section(rest, `section:category:${id}`, title));
    }
  }

  /** One page for all categories, out of those that could still be made. */
  async #share(made: readonly PageNode[]): Promise<PageNode | null> {
    const known = await this.#page("page:components", "Components");
    // Pages for single categories aren't needed now. One with something in it stays.
    const spare = made.filter((page) => page.children.length === 0);
    if (known) {
      for (const page of spare) page.remove();
      return known;
    }
    const [first, ...others] = spare;
    if (!first) return null;
    for (const page of others) page.remove();
    mark(first, "page:components");
    first.name = "Components";
    this.#pages.set("page:components", first);
    return first;
  }

  /** Where a category goes, or "start" and "icons". */
  home(key: string): Place {
    const home = this.#homes.get(key);
    if (!home) throw new Error(`Nothing is planned for "${key}"`);
    return home;
  }

  /** Our section of this name in a place, where it is moved to when it lies elsewhere. */
  section(place: Place, key: string, title: string): SectionNode {
    const section = this.#sections.get(key) ?? this.#figma.createSection();
    if (section.parent?.id !== place.id) place.appendChild(section);
    section.name = title;
    mark(section, key);
    this.#sections.set(key, section);
    return section;
  }

  /** Lays all sections out, from the inside out: those of a category first, then the categories. */
  tidy(): void {
    const homes = [...new Set(this.#homes.values())];
    const inner = homes.filter((home) => home.type === "SECTION");
    for (const home of inner) spread(home, 3);
    // Categories that share a page stand side by side.
    const shared = inner.length > 0;
    for (const page of this.#pages.values())
      spread(page, shared && !homes.includes(page) ? Number.POSITIVE_INFINITY : 4);
  }
}

/** Puts things under one another in a section and makes it as large as they need. */
export function stack(section: SectionNode, nodes: readonly SceneNode[], gap = GAP): void {
  let y = PAD;
  let width = 0;
  for (const node of nodes) {
    node.x = PAD;
    node.y = y;
    y += node.height + gap;
    width = Math.max(width, node.width);
  }
  section.resizeWithoutConstraints(width + 2 * PAD, Math.max(1, y - gap) + PAD);
}

/** Lays our sections in a place out in columns, none much longer than the others. */
function spread(place: Place, columns: number): void {
  const inside = place.type === "SECTION" ? PAD : 0;
  const sections = place.children.filter(isSection).filter((section) => markOf(section) !== "");
  if (sections.length === 0) return;
  const total = sections.reduce((sum, { height }) => sum + height + GAP, 0);
  let [x, y, wide, far, deep] = [inside, inside, 0, 0, 0];
  for (const section of sections) {
    if (y > inside && y - inside + section.height / 2 > total / columns) {
      x += wide + GAP;
      y = inside;
      wide = 0;
    }
    section.x = x;
    section.y = y;
    y += section.height + GAP;
    wide = Math.max(wide, section.width);
    far = Math.max(far, x + section.width);
    deep = Math.max(deep, y - GAP);
  }
  if (place.type === "SECTION")
    (place as SectionNode).resizeWithoutConstraints(far + PAD, deep + PAD);
}
