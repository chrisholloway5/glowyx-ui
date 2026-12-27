/**
 * The whole run: variables, styles, the first page, the icons and the components. It is safe to do
 * twice. What an earlier run made is found by its mark and brought up to date, and what a designer made
 * is never touched.
 */
import type { Figma, FrameNode, SceneNode, Variable } from "./api.ts";
import { Pen } from "./draw.ts";
import { Fonts } from "./fonts.ts";
import { Ground, stack } from "./ground.ts";
import { ICONS_AT_ONCE, makeIcons } from "./icons.ts";
import type { KitHead, KitIcon, KitPart, KitSet, KitVariable } from "./kit.ts";
import { byMark, mark, printOf, setPrint } from "./marks.ts";
import type { Light, Supply } from "./paint.ts";
import { printFor } from "./print.ts";
import { makeSet } from "./sets.ts";
import { boards } from "./start.ts";
import { makeEffectStyles, makeTextStyles } from "./styles.ts";
import { makeVariables, type Variables } from "./variables.ts";

/** Where the kit's data comes from, a part at a time: all of it at once would fill the memory. */
export interface Source {
  readonly head: KitHead;
  component(id: string): Promise<KitPart>;
  icons(category: string): Promise<readonly KitIcon[]>;
}

export interface Wish {
  /** Whether to make the icons. */
  icons: boolean;
  /** The ids of the components to make, or all. */
  components: "all" | readonly string[];
  /**
   * Whether each component is also there by night in a file whose plan has no modes. That is half of the
   * file. Where there are modes, a component has both looks anyway.
   */
  dark: boolean;
}

export interface Report {
  variables: number;
  icons: number;
  components: number;
  /** Variants and icons that were drawn, and those that were up to date already. */
  drawn: number;
  kept: number;
  /** What a person should know: a font that is missing, a component that failed. */
  notes: string[];
  stopped: boolean;
}

/** Says what comes next. The answer is whether to go on. */
export type Step = (what: string, share: number) => Promise<boolean>;

class Shelf implements Supply {
  readonly figma: Figma;
  readonly #about: ReadonlyMap<string, KitVariable>;
  readonly #hashes = new Map<string, string>();
  variables: Variables | undefined;
  /** The PNG files of the component that is made at the moment, as base64. */
  pictures: KitPart["pictures"] = {};

  constructor(figma: Figma, { variables }: KitHead) {
    this.figma = figma;
    this.#about = new Map(variables.map((one) => [one.name, one]));
  }
  variable(name: string, light: Light): Variable | undefined {
    return this.variables?.get(name, light);
  }
  about(name: string): KitVariable | undefined {
    return this.#about.get(name);
  }
  picture(name: string): string {
    const known = this.#hashes.get(name);
    if (known !== undefined) return known;
    const data = this.pictures[name];
    if (data === undefined) throw new Error(`The picture "${name}" isn't in the kit`);
    const { hash } = this.figma.createImage(this.figma.base64Decode(data));
    this.#hashes.set(name, hash);
    return hash;
  }
}

/** A set without its spare variants, for a file that has each set twice. */
const lighter = ({ brief, ...set }: KitSet): KitSet => ({
  ...set,
  description: brief ?? set.description,
  variants: set.variants.filter(({ spare }) => !spare),
});

const reason = (error: unknown) => (error instanceof Error ? error.message : String(error));

export async function makeKit(
  figma: Figma,
  source: Source,
  wish: Wish,
  step: Step = async () => true,
): Promise<Report> {
  const { head } = source;
  const report: Report = {
    ...{ variables: head.variables.length, icons: 0, components: 0, drawn: 0, kept: 0 },
    notes: [],
    stopped: false,
  };
  const wanted = head.categories
    .map(({ id, title, components }) => ({
      id,
      title,
      components: components.filter(
        (one) => wish.components === "all" || wish.components.includes(one),
      ),
    }))
    .filter(({ components }) => components.length > 0);
  const works =
    3 +
    (wish.icons ? head.icons : []).reduce(
      (sum, { count }) => sum + Math.ceil(count / ICONS_AT_ONCE),
      0,
    ) +
    wanted.reduce((sum, { components }) => sum + components.length, 0);
  let done = 0;
  const next = async (what: string) => {
    const goes = await step(what, done / works);
    done += 1;
    if (!goes) report.stopped = true;
    return goes;
  };

  if (!(await next("Variables"))) return report;
  const fonts = new Fonts(figma, head.fonts);
  await fonts.open();
  const shelf = new Shelf(figma, head);
  shelf.variables = await makeVariables(figma, head.variables);
  const { lights, modes } = shelf.variables;
  if (!modes)
    report.notes.push(
      "This file's plan has one mode for each collection of variables. The dark look has variables and components of its own, whose names end in “dark”. A component with very many variants has fewer combinations of them here.",
    );

  if (!(await next("Styles"))) return report;
  await makeTextStyles(figma, fonts, shelf, head.textStyles);
  const effects = await makeEffectStyles(figma, shelf, head.effectStyles, lights);
  const pen = (light: Light) => new Pen(shelf, fonts, effects, light);

  if (!(await next("Pages"))) return report;
  const ground = await Ground.open(figma, head);
  if (ground.narrow)
    report.notes.push(
      "This file's plan has too few pages for one for each category. All components are on one page, with a section for each category.",
    );
  await makeStart(figma, ground, head, modes, pen);

  for (const category of wish.icons ? head.icons : []) {
    try {
      const icons = await source.icons(category.id);
      const { done, drawn } = await makeIcons(figma, shelf, ground, category, icons, () =>
        next(`Icons: ${category.title}`),
      );
      report.icons += done;
      report.drawn += drawn;
      report.kept += done - drawn;
    } catch (error) {
      report.notes.push(`The icons "${category.title}" could not all be made: ${reason(error)}`);
    }
    if (report.stopped) return report;
  }

  for (const { id, title, components } of wanted) {
    const place = ground.home(id);
    for (const component of components) {
      if (!(await next(`${title}: ${component}`))) return report;
      try {
        const { component: kit, pictures } = await source.component(component);
        shelf.pictures = pictures;
        const section = ground.section(place, `section:component:${component}`, kit.title);
        const nodes: SceneNode[] = [];
        for (const whole of kit.sets) {
          const set = modes ? whole : lighter(whole);
          for (const light of lights) {
            const before = ground.made.get(`set:${set.id}${light === "dark" ? "/dark" : ""}`);
            if (light === "dark" && !wish.dark) {
              // One of an earlier run stays as it was.
              if (before) nodes.push(before);
              continue;
            }
            const made = await makeSet({
              ...{ figma, supply: shelf, kit: set, light, place: section, before },
              pen: pen(light),
            });
            nodes.push(made.node);
            report.drawn += made.drawn;
            report.kept += made.kept;
          }
        }
        stack(section, nodes);
        report.components += 1;
      } catch (error) {
        report.notes.push(`${component} could not be made: ${reason(error)}`);
      }
    }
  }
  ground.tidy();
  for (const family of fonts.missing)
    report.notes.push(`The font ${family} isn't there. What needs it is shown in Inter.`);
  return report;
}

/** The boards of the first page, one under the other. */
async function makeStart(
  figma: Figma,
  ground: Ground,
  head: KitHead,
  modes: boolean,
  pen: (light: Light) => Pen,
): Promise<void> {
  const section = ground.section(ground.home("start"), "section:boards", "Start");
  const made = byMark(section.children as readonly FrameNode[]);
  const nodes: FrameNode[] = [];
  for (const [name, kit] of Object.entries(boards(head, modes))) {
    const key = `board:${name}`;
    const board = made.get(key) ?? figma.createFrame();
    if (board.parent?.id !== section.id) section.appendChild(board);
    const print = printFor(JSON.stringify(kit));
    if (printOf(board) !== print) {
      await pen(modes ? "both" : "light").draw(board, kit);
      board.name = kit.name;
      setPrint(board, print);
    }
    mark(board, key);
    nodes.push(board);
  }
  stack(section, nodes);
}
