import { describe, expect, it } from "vitest";
import { loadLibrary } from "../items/library.ts";
import { ENTRIES } from "../items/load.ts";
import { entry, example, folderOf } from "../items/made-up.ts";
import { idProblem, problemsOf } from "./problems.ts";

const ui = "packages/ui/src/components/ui";
const lib = "packages/ui/src/lib";
const blocks = "apps/docs/src/blocks";

/** A menu and a shared file, both right. */
const good = {
  ...entry("component", "menu"),
  ...example("menu-basic"),
  [`${ui}/menu.tsx`]:
    'import { look } from "../../lib/look.js";\nexport { look };\nexport const Menu = 1;',
  [`${ui}/menu.test.tsx`]: "",
  ...entry("lib", "look", { exports: ["look"] }),
  [`${lib}/look.ts`]: "export const look = 1;\nexport const inner = 1;",
};
/** An example with this in its function. */
const inExample = (name: string, code: string) => ({
  [`apps/docs/src/examples/${name}.tsx`]: `import { Menu } from "glowyx-ui";\nexport default function Example() {\n  ${code}\n}\n`,
});
const problems = async (files: Record<string, string> = {}, without: string[] = []) => {
  const all = Object.entries({ ...good, ...files }).filter(([path]) => !without.includes(path));
  return problemsOf(await loadLibrary(folderOf(Object.fromEntries(all))));
};

it("has nothing to say when every piece is right", async () => {
  expect(await problems()).toEqual([]);
  expect(
    await problems({
      ...entry("theme", "theme"),
      "packages/ui/src/styles/tokens.css": "",
      ...entry("theme", "ocean"),
      "packages/ui/src/themes/ocean.css": "",
      ...entry("font", "inter"),
      ...entry("lib", "side", { exports: ["side", "Side"] }),
      // One name in several declarations: overloads, and a value with its type.
      [`${lib}/side.ts`]:
        "export function side(at: 1): 1;\nexport function side(at: 2): 2;\nexport function side(at: number) { return at; }\nexport const Side = {};\nexport type Side = keyof typeof Side;",
      ...entry("block", "price-list"),
      [`${blocks}/price-list/price-list.tsx`]:
        'import { rows } from "./rows";\nexport const PriceList = rows;',
      [`${blocks}/price-list/rows.ts`]: "export const rows = 1;",
      [`${blocks}/price-list/price-list.test.tsx`]: 'import "./gone";',
      [`${blocks}/index.ts`]: "",
      "apps/docs/src/examples/index.ts": "",
    }),
  ).toEqual([]);
});

it("knows which ids are none", () => {
  expect(["button", "use-in-view", "h2-title"].map(idProblem)).toEqual([
    undefined,
    undefined,
    undefined,
  ]);
  for (const id of ["Button", "2-up", "a--b", "a-", "date_picker", "", "../x"]) {
    expect(idProblem(id), id).toMatch(/small letters and numbers/);
  }
  for (const id of ["index", "registry", "icons", "themes", "readme", "config", "styles"]) {
    expect(idProblem(id), id).toMatch(/a meaning of its own/);
  }
});

const menuEntry = `${ENTRIES}/menu.ts`;
const wrong: [string, Record<string, string>, string[], string[]?][] = [
  [
    "an id that means something else",
    { ...entry("font", "icons") },
    [`${ENTRIES}/icons.ts: "icons" can't be an id: it has a meaning of its own`],
  ],
  [
    "two ids that are one name in code",
    {
      ...entry("font", "grid-2"),
      ...entry("theme", "grid2"),
      "packages/ui/src/themes/grid2.css": "",
    },
    [`${ENTRIES}/grid-2.ts: in code it is grid2, and so is "grid2": one of them needs another id`],
  ],
  [
    "a long description, and one without a full stop",
    {
      ...entry("font", "inter", { description: `${"a".repeat(160)}.` }),
      ...entry("font", "lora", { description: "A serif" }),
    },
    [
      `${ENTRIES}/inter.ts: its description has 161 characters: 160 is the most`,
      `${ENTRIES}/lora.ts: its description doesn't end in a full stop`,
    ],
  ],
  [
    "variants that can't be, and none to draw them",
    entry("component", "menu", { variants: { axes: { size: ["sm", "sm"] } } }),
    [
      `${menuEntry}: it has variants, and no apps/docs/src/variants/menu.tsx that draws them`,
      `${menuEntry}: the axis "size" has a value twice`,
    ],
  ],
  [
    "a drawing of variants that nobody has",
    { "apps/docs/src/variants/menu.tsx": "", "apps/docs/src/variants/gone.tsx": "" },
    [
      `${menuEntry}: it has no variants for apps/docs/src/variants/menu.tsx to draw`,
      `apps/docs/src/variants/gone.tsx: has no entry: ${ENTRIES}/gone.ts`,
    ],
  ],
  [
    "a section without its stage, one that keeps quiet about it, and a stage that nobody has",
    {
      ...entry("block", "page", { stage: true }),
      [`${blocks}/page/page.tsx`]: "export const Page = 1;",
      ...entry("block", "wall"),
      [`${blocks}/wall/wall.tsx`]: "export const Wall = 1;",
      "apps/docs/src/stages/wall.tsx": "",
      "apps/docs/src/stages/gone.tsx": "",
    },
    [
      `${ENTRIES}/page.ts: it is drawn on a stage, and there is no apps/docs/src/stages/page.tsx`,
      `${ENTRIES}/wall.ts: it says nothing of its stage, apps/docs/src/stages/wall.tsx`,
      `apps/docs/src/stages/gone.tsx: has no entry: ${ENTRIES}/gone.ts`,
    ],
  ],
  [
    "names of pieces and examples that aren't there",
    {
      ...entry("component", "menu", {
        needs: ["gone", "only"],
        variants: { axes: { size: ["sm", "md"] } },
        exceptions: [
          { check: "axe", example: "menu-gone", why: "" },
          { check: "axe", example: "variants", why: "" },
        ],
      }),
      "apps/docs/src/variants/menu.tsx": "",
      ...entry("lib", "only", { packageOnly: true }),
      [`${lib}/only.ts`]: "",
      ...entry("block", "page", { builtWith: [{ region: "Head", components: ["menu", "card"] }] }),
      [`${blocks}/page/page.tsx`]: "export const Page = 1;",
    },
    [
      `${menuEntry}: an exception is about "menu-gone", which isn't one of its examples`,
      `${menuEntry}: it needs "gone", and no piece is called that`,
      `${menuEntry}: it needs "only", which has no registry item`,
      `${ENTRIES}/page.ts: Head is built with "card", and no piece is called that`,
    ],
  ],
  [
    "a piece without its file",
    { ...entry("lib", "round"), ...entry("theme", "ocean"), ...entry("block", "page") },
    [
      `${menuEntry}: it has no source file: ${ui}/menu.tsx`,
      `${ENTRIES}/ocean.ts: it has no source file: packages/ui/src/themes/ocean.css`,
      `${ENTRIES}/page.ts: it has no component: ${blocks}/page/page.tsx`,
      `${ENTRIES}/round.ts: it has no source file in packages/ui/src`,
    ],
    [`${ui}/menu.tsx`],
  ],
  [
    "a piece with two files, or with one where another kind has its own",
    {
      [`${lib}/menu.ts`]: "",
      ...entry("chart", "pie"),
      ...example("pie-basic"),
      [`${ui}/pie.tsx`]: "",
      ...entry("font", "inter"),
      [`${ui}/inter.tsx`]: "",
    },
    [
      `${ENTRIES}/inter.ts: ${ui}/inter.tsx has the same name, and a font has no file there`,
      `${menuEntry}: it has 2 source files: ${ui}/menu.tsx and ${lib}/menu.ts`,
      `${ENTRIES}/pie.ts: it is ${ui}/pie.tsx, and the file of a chart is packages/ui/src/components/charts/pie.tsx`,
    ],
  ],
  [
    "a file without an entry, or in a folder of its own",
    {
      [`${ui}/parts/row.tsx`]: "",
      "packages/ui/src/themes/ocean.css": "",
      [`${blocks}/page/page.tsx`]: "",
    },
    [
      `${blocks}/page: has no entry: ${ENTRIES}/page.ts`,
      `${ui}/parts/row.tsx: has no entry: ${ENTRIES}/row.ts`,
      `${ui}/parts/row.tsx: is in a folder that no kind has`,
      `packages/ui/src/themes/ocean.css: has no entry: ${ENTRIES}/ocean.ts`,
    ],
  ],
  [
    "examples of nobody, of two, missing or by another name",
    {
      ...entry("component", "menu", { examples: ["menu-basic", "menu-gone", "look-basic"] }),
      ...entry("hook", "use-open", { examples: ["menu-basic"] }),
      "packages/ui/src/hooks/use-open.ts": "",
      ...example("look-basic"),
      ...example("menu-old"),
    },
    [
      `${menuEntry}: it has no apps/docs/src/examples/menu-gone.tsx`,
      `${menuEntry}: the name of its example "look-basic" doesn't start with "menu-"`,
      `${ENTRIES}/use-open.ts: the name of its example "menu-basic" doesn't start with "use-open-"`,
      "apps/docs/src/examples/menu-basic.tsx: belongs to menu and use-open: to one only",
      "apps/docs/src/examples/menu-old.tsx: is an example that no entry names",
    ],
  ],
  [
    "an example that a server can't render",
    {
      ...entry("component", "menu", {
        examples: ["menu-basic", "menu-open", "menu-press", "menu-each", "menu-id"],
      }),
      "packages/ui/src/components/ui/menu.tsx": '"use client";\nexport function Menu() {}\n',
      ...inExample("menu-open", "const [open] = useState<boolean>(false);"),
      ...inExample("menu-press", "return <a onClick={go} />;"),
      ...inExample("menu-each", "return <Menu>{(item) => item}</Menu>;"),
      ...inExample("menu-id", "const id = useId();"),
    },
    ["each", "open", "press"].map(
      (name) =>
        `apps/docs/src/examples/menu-${name}.tsx: has a hook, a handler or a function for a component: start it with "use client"`,
    ),
  ],
  [
    "a block without its component",
    {
      ...entry("block", "page"),
      [`${blocks}/page/page.tsx`]: 'import "./gone";\nexport const Pag = 1;',
    },
    [
      `${blocks}/page/page.tsx: exports no Page`,
      `${blocks}/page/page.tsx: imports "./gone", which isn't there`,
    ],
  ],
  [
    "a public name with two files",
    {
      ...entry("component", "bar"),
      ...example("bar-basic"),
      [`${ui}/bar.tsx`]: "export const Menu = 1;\nexport const look = 2;",
      ...entry("lib", "round", { exports: ["round"] }),
      [`${lib}/round.ts`]: "",
    },
    [
      `${ENTRIES}/round.ts: lists round, which ${lib}/round.ts doesn't export`,
      `${ui}/bar.tsx: exports Menu, and so does ${ui}/menu.tsx`,
      `${ui}/bar.tsx: exports look, which is ${lib}/look.ts's: give it another name`,
    ],
  ],
  [
    "a source file that no list can be made from",
    { [`${ui}/menu.tsx`]: 'import "./gone.js";\nexport * from "../../lib/look.js";' },
    [
      `${ui}/menu.tsx: exports all of another file: name what it passes on`,
      `${ui}/menu.tsx: imports "./gone.js", which isn't there`,
    ],
  ],
];

describe("problemsOf", () => {
  it.each(wrong)("names %s", async (_, files, said, without) => {
    expect(await problems(files, without)).toEqual(said);
  });
});
