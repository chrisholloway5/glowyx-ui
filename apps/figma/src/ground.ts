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
import { mark, markOf, note } from "./marks.ts";
import { tiled } from "./tile.ts";

export type Place = PageNode | SectionNode;
export type Made = ComponentNode | ComponentSetNode;

const GAP = 80;
/** Room in a section around what is in it. Figma writes the section's name above it. */
const PAD = 64;
/** How far things go to the right and down before they begin elsewhere. */
const REACH = 60_000;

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
      note(ground.#pages, page);
      ground.#look(page);
    }
    await ground.#settle(head);
    return ground;
  }

  /** Takes note of what is ours in a page or a section. */
  #look(place: Parent): void {
    for (const node of place.children) {
      if (isSection(node)) {
        note(this.#sections, node);
        this.#look(node);
      } else if (node.type === "COMPONENT" || node.type === "COMPONENT_SET")
        note(this.made, node as Made);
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
    const own = new Set([...this.#sections.values()].map(({ id }) => id));
    for (const home of new Set(this.#homes.values()))
      if (home.type === "SECTION") spread(home, own);
    for (const page of this.#pages.values()) spread(page, own);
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

/**
 * Lays our sections in a place out. Figma's canvas ends about 65,000 pixels from its middle, and a page
 * with everything on it is larger than that: it begins as much further left and above.
 */
function spread(place: Place, own: ReadonlySet<string>): void {
  const sections = place.children.filter(isSection).filter(({ id }) => own.has(id));
  if (sections.length === 0) return;
  const { spots, width, height } = tiled(sections, GAP);
  const isPage = place.type === "PAGE";
  const from = (length: number) => (isPage ? Math.min(0, REACH - length) : PAD);
  for (const [at, section] of sections.entries()) {
    const [x, y] = spots[at] ?? [0, 0];
    section.x = from(width) + x;
    section.y = from(height) + y;
  }
  if (!isPage) (place as SectionNode).resizeWithoutConstraints(width + 2 * PAD, height + 2 * PAD);
}
