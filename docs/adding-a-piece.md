# Adding a piece

A piece is a component, a chart, an effect, an animated icon, a hook, a section (a `block`), a theme or a font. It has a short name, its **id**, and **it adds files of its own only**: many people add pieces at the same time, and nobody edits a list. A script writes the lists.

A new hook comes only when it does a job that many apps have, and that neither the browser nor a hook of ours does already.

## In short

```bash
npm run new -- component moon-phase --category dates   # writes the files, and names what is left to do
npm run item -- moon-phase                             # checks this piece alone, in a minute or two
npm run item -- moon-phase --pictures                  # also takes pictures of it, to look at
```

`item` tests in browsers: install them once with `npx playwright install chromium firefox webkit`.

`npm run new` alone shows how to call it. A component, an effect and a section need `--category`: leave it out, and it names the categories. The id of a hook starts with `use-`, that of a theme with `theme-`.

Replace every `TODO:` it wrote: `item` fails while one is left. It fails on a file that isn't formatted too: `npx biome check --write <files>` puts that right.

`new` and `item` also run `npm run sync`, so `git status` shows lists that changed. Commit the piece's own files only. This puts the lists back:

```bash
git restore $(npm run -s sync -- --list)
```

## The files

The id is small letters, numbers and dashes, such as `date-picker`. No other piece has it, and it is the name of every file. In `packages/ui`:

| File | What it holds |
|---|---|
| `src/components/ui/<id>.tsx` | The component. A chart stands in `charts/`, an effect in `effects/`, an animated icon in `icons/`, a hook in `src/hooks/<id>.ts`, a theme in `src/themes/<id>.css` ([more](#variables-and-themes)) |
| the same name with `.test.tsx` | Its unit tests |
| `e2e/items/<id>.spec.ts` | Browser tests, if it does something that only a browser shows |

In `apps/docs/src`:

| File | What it holds |
|---|---|
| `content/items/<id>.ts` | **The entry**: title, description, category, props, keys, variants. The page, the registry item and every list are made from it |
| `examples/<id>-<name>.tsx` | Its examples. The entry names them, and the first one opens the page |
| `variants/<id>.tsx` | Draws one combination of its variants, if it has some |
| `blocks/<id>/` | A section: its component `<id>.tsx`, its texts and pictures in `<id>-data.tsx`, and its unit tests |

And `.changeset/<id>.md`: a line or two for the changelog. A section and a font have none, because the package doesn't hold them, and shared code only when it is public.

- **Everything a component's file exports is public**, and no two files export the same name.
- **Code that several pieces share** is a piece too: `npm run new -- lib <id>` makes a file in `lib/` or `hooks/` with a short entry and no page. Its `exports` names what people may import from `glowyx-ui`. Without it, all of the file is our own business.
- **An entry is data.** It imports values only from `content/shared/`, and types with `import type`. If a field is missing or misspelled, `npm run typecheck` says so.
- **Variants are what people can ask for with props**: list every value that makes a real difference, once. Leave out combinations that make no sense, and say why.

Good ones to read first: [Button](../packages/ui/src/components/ui/button.tsx) with [its entry](../apps/docs/src/content/items/button.ts), [Line Chart](../apps/docs/src/content/items/line-chart.ts) and [Aurora](../apps/docs/src/content/items/aurora.ts).

## A section of a page

Most sections stand on a page with others, such as [Features in Rows](../apps/docs/src/blocks/features-rows/features-rows.tsx). `npm run new -- block <id> --category website-templates` writes one that passes. All sections keep the same rules, so that any two can stand on one page:

- **`Section` is the frame.** It brings the width, the space above and below, the tones and the levels of the headings. Its props are the section's props too, and what the section doesn't use itself goes on to it.
- **Columns go by the room that the section has**, with `@2xl:` and `@5xl:`, not by the window. It has to hold at 220 px, and with text twice as large.
- **All texts and pictures stand in `<id>-data.tsx`**, and each is the default of a prop. `text` holds what people read, `labels` the words of controls and states, `locale` the language of prices and dates, and each list or picture has the name of its prop.
- **It holds for one entry, for an odd number and for a few too many.** No row leaves one alone.
- **Sample texts are for made-up companies and people.** A sample quote praises nobody and says that it is one: `sample: true` in Quote Parts.
- **`testSectionContract`** in its unit test proves what every section does: one element of its role, the levels of the headings, all words from the data file, two of them on a page, no empty box where something is left out, and no change when the script arrives. Name its other looks in `looks`, and what may be left out in `optional`. Tests of your own are for what people do with it.
- **One that shows little alone** gets a stage: `stage: true` in its entry, and `apps/docs/src/stages/<id>.tsx`, whose default export is a small page with the section in its place. It takes the section's props. The docs, the pictures and the browser tests draw that instead. [One-page Header](../apps/docs/src/stages/site-header-one-page.tsx) has one. Where the section's use takes more than one element inside `main`, write the code into `usage`.
- **Its browser tests** open it with `openPiece(page, { id, show: "block" }, { props })`, where the props are plain data. Measure there what the picture on its page doesn't show: other widths, other numbers of entries, long words.

## The order that works

1. Decide what it is for, and what people get wrong with others of its kind. Write those down as tests, and see them fail.
2. Build it. Read two neighbours first: the props, the parts and the names should feel the same.
3. Write three to six examples that somebody would paste. The first is the plainest.
4. Fill in the entry. The description is one plain sentence of at most 90 characters.
5. Run `npm run item -- <id> --pictures`, and look at the pictures it names. To try it by hand:

   ```bash
   npm run build && npm run registry:build && npm run docs:dev
   ```

   Then open `http://localhost:4321/docs/components/<id>/`, or for another kind `/docs/hooks/<id>/`, `/docs/blocks/<id>/`, `/docs/themes/<id>/` or `/docs/fonts/<id>/`. Use it with the keyboard alone, with a finger, with nothing in it and with far too much in it.
6. Open a pull request with the piece's own files. CI writes the lists for itself, and checks your piece and those that use it. A file that several pieces share, such as a test helper, makes it check all of them, which takes half an hour.

## What is checked by itself

Every example, every section and every table of variants goes through the same checks, so you don't write tests for these:

- nothing in the console, in React's strict mode, and no request to another server
- axe with the WCAG 2.2 AA rules, in light, dark and wireframe mode
- no sideways scrolling on a screen of 320 px, with text twice as large, or from right to left. A section is also checked at 768 and 1280 px
- everything that takes focus shows it and has a name
- with the prebuilt stylesheet, every element of ours that has a class is marked as ours, as `usePart` and `data-slot` do
- nothing keeps moving with reduced motion, and nothing vanishes in forced colours
- it renders on a server and hydrates without a warning, with React 18 and 19
- its item installs with the shadcn CLI, and its own code stays under the size limit of its kind

**Your own tests prove the rest:** what it does in each state, every key, where the focus goes, what a screen reader hears, controlled and uncontrolled use, forms, and what happens with no value, one or very many. The shared checks look at an example as it opens. What is behind a button needs a test of yours, or an example that starts open. Code that reads what people type, paste or send gets [fuzz tests](../CONTRIBUTING.md#fuzz-tests) too.

If a piece can't pass a check for a good reason, its entry says so under `exceptions`, or under `size` for its weight. Both need a `why` that a stranger accepts.

## Variables and themes

Every CSS variable stands in one list: a file for each group in `packages/ui/src/tokens/`, and the `variables` of a component's entry for its own. `npm run sync` writes `tokens.css`, `theme.css`, `theme-only.css`, `tokenNames`, the docs' table and the counts from them, and a mistake stops it. The comment in [scripts/theme/tokens.ts](../scripts/theme/tokens.ts) says what each field means.

- **A group** is `src/tokens/<group>.json` with a `title`, a `description` and `tokens`. Each token has a `type`, a sentence that says what it is for, and one of three: `light` and `dark`, a `value` that is the same in both, or `derives`.
- **`derives` is the usual one.** It is a default, such as `color-mix(in oklab, var(--primary) 12%, transparent)`, that stands behind the comma where the variable is read: `var(--primary-soft, color-mix(…))`. Declare it nowhere. At the root it would be worked out there, and stay light in a dark part of the page.
- **`theme` beside `derives`** is a pair of values, by day and by night, for a colour that a theme chooses itself, such as `--primary-hover`. A theme states it like one with `light` and `dark`; without a theme the default counts, so that an app with a `--primary` of its own gets a hover that suits it. Button shows `--primary-active` while it is pressed, with a fifth of the text's colour over it, and needs 1.15:1 between that and its colour at rest.
- **A colour whose name is a plain word** has `"utility": false`, as `--link` and `--code` do. `text-link` or `text-code` may be a class or a text size of the app, which a new one of ours would change.
- **The text on a chart's colours** (`--chart-on-1` and so on) is worked out: a theme needn't state it.
- **A colour names its partners**: `text` lists the surfaces it is read on, at 4.5:1 or more, and `edge` those it has to stand out from, at 3:1. A test measures them in every theme and mode.
- **Names:** what a theme paints has a plain name, as in shadcn/ui. Every other begins with `--glowyx-`, and a component's own with `--glowyx-<id>-`.
- **A component's own** is for what somebody would want to change in that component alone: a corner, a width, the room in it. The last word says what it does, the same in every component: `radius`, `pad` (from the edge), `gap` (between the parts), `height`, `width`, `size` (both), `indent` (how far a level stands in), `list-height` (where the list in a popup begins to scroll), `fill` (the colour of the default tone), `shadow` and `duration`. The code reads it in place, with today's value behind the comma: `rounded-(--glowyx-choice-card-radius,--theme(--radius-lg))`. Declare it nowhere, and give it no value in the component. Every variant and size has to follow, and so has a number in JavaScript that stands for the same thing. The entry's `part` names the `data-slot` that the sentence speaks of, or several, if it isn't the root: `"nav-list-link"` for the height of a link. `component-variables.spec.ts` sets each variable, and every part named has to change in what the last word says.
- **A theme** is `src/themes/theme-<name>.css` with the class `.theme-<name>`: `npm run new -- theme theme-<name>` writes it with the default theme's values, and you choose others. Each colour has a line for day and one for night, and a third that takes the right one. Leave the third alone. A theme states every variable that has `light` and `dark` in the list, or a `theme`, and none that only `derives`: such a one would stay light in a dark part of the theme. If its main colour is black, white or a grey, its entry says `hueless: true`.
- **A test that needs a theme's values** takes them from `packages/ui/test/themes.ts`, not from `tokens.css`.

## The lists

`npm run sync` writes the barrel (`packages/ui/src/index.ts`), the package's `exports`, `registry.json`, the list of server-safe components (`scripts/package/server-safe-list.ts`), the docs' lists in `apps/docs/src/lists`, the theme's CSS and `src/lib/token-source.ts`, and the counts and lists on the front pages, between `<!-- sync:… -->` marks. It stops with a line for each mistake in a piece. `npm run sync -- --check` writes nothing, and fails when a list is out of date. So does `npm test`: run sync before it.

**Whoever merges pieces** runs it once more and commits what it wrote:

```bash
npm run sync
git diff packages/ui/src/index.ts   # the names that came or went: is each one meant?
git add $(npm run -s sync -- --list)
git commit -m "Write the lists"
```

If a written file has a merge conflict, take either side and run `npm run sync`.
