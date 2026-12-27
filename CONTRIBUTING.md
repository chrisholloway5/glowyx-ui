# Contributing to Glowyx UI

Thanks for wanting to help! Glowyx UI is a React component library. Its source is open to read, and free for non-commercial use. Every component ships two ways: as an npm package and as copy-paste source through the shadcn CLI.

**Code contributions are welcome.** Please [open or find an issue first](#making-a-change) so we can agree on the approach, and follow the steps under "Making a change". Ideas, component requests and feedback on the design help just as much. The [roadmap](ROADMAP.md) shows what is planned.

## Ways to help

- **Star the repo** so others can find it.
- **Request a component or effect:** [open a component request](https://github.com/chrisholloway5/glowyx-ui/issues/new?template=component_request.yml).
- **Report a bug:** [open a bug report](https://github.com/chrisholloway5/glowyx-ui/issues/new?template=bug_report.yml).
- **Ask or discuss:** use [Discussions](https://github.com/chrisholloway5/glowyx-ui/discussions).
- **Pick up an issue** labelled [`good first issue`](https://github.com/chrisholloway5/glowyx-ui/labels/good%20first%20issue) or [`help wanted`](https://github.com/chrisholloway5/glowyx-ui/labels/help%20wanted).

## Ground rules

- Be kind. This project follows the [Code of Conduct](CODE_OF_CONDUCT.md).
- **Write it fresh.** Don't copy code or distinctive visuals from other libraries, even ones with permissive licences. Familiar names like "Dialog" or "Marquee" are fine. Re-creating someone else's signature design is not.
- **Accessibility is not optional.** Core components must work with a keyboard and a screen reader. A component that doesn't is a bug, not a polish item.
- **Respect reduced motion.** Every animated effect must calm down when the user's system asks for reduced motion.
- **Keep it light.** Don't add heavy dependencies, such as 3D or WebGL libraries, to the package.
- **Server-rendering safe.** Never touch `window` or `document` when a module loads.
- **Everything new comes with tests** of what it does, in the same pull request. A fix comes with a test that fails without it.
- **The tools settle the style.** Code is TypeScript in [strict mode](tsconfig.base.json), and [Biome](https://biomejs.dev) formats and checks it by [our rules](biome.json). CI fails on a mistake. Where a rule doesn't fit, a `biome-ignore` comment there says why.

## Development setup

```bash
git clone https://github.com/chrisholloway5/glowyx-ui.git
cd glowyx-ui
npm install
npm run build            # builds the package, which the docs site imports
npm run registry:build   # builds the copy registry, which the component pages read
npm run docs:dev         # starts the docs site on http://localhost:4321
```

If something else has port 4321 already, ask for another: `npm run docs:dev -- --port 4322`.

After you change a component, run `npm run build` again and reload the page. The site's own tabs and buttons follow when you start `npm run docs:dev` again. When you add, rename or remove a file or an export, run `npm run sync` first: it writes the lists that the package and the docs read. Don't commit those lists: whoever merges writes them again ([how](docs/adding-a-piece.md#the-lists)).

[Architecture](https://github.com/chrisholloway5/glowyx-ui/wiki/Architecture) says what is where.

```bash
npm run sync        # writes the lists, which the unit tests check
npm test            # runs the unit tests
npm run lint        # lint + format check
npm run typecheck
npm run verify      # what CI runs on main, except React 18, the oldest TypeScript, templates as downloads, and the docs site's pictures and weight
npm run media       # takes the README's pictures again, after a change to how things look
```

The docs show a picture of every component, chart, effect, animated icon, section and template in their lists. On your machine there are none, and an empty plate stands in for each. That's no mistake: the pictures are taken when the site goes online. To see them, or the one of your own piece:

```bash
npx playwright install chromium       # once
npm run docs:pictures -- button       # this one; without a name, all that are missing or out of date
```

After `npm run docs:build`, `node scripts/docs/limits.ts apps/docs/out` says what each kind of page weighs. CI refuses a page that is over its limit.

`npm run verify` also tests in browsers. Install them once with `npx playwright install chromium firefox webkit`.

Requirements: Node.js 22.18 or newer and npm 10 or newer.

### Fuzz tests

What people type, paste or send can be anything. The code that reads it has rules that hold for every text: it never throws, it is done at once, and it reads back what it wrote itself. The fuzz tests try such rules on inputs that nobody thought of, with [fast-check](https://fast-check.dev). They are in `packages/ui/test/fuzz/` and in `scripts/*.fuzz.ts`.

`npm test` runs them for some seconds, always on the same inputs, so that no pull request fails by chance. Once a week the [Fuzzing workflow](https://github.com/chrisholloway5/glowyx-ui/actions/workflows/fuzz.yml) tries other inputs, half a minute for each rule. You can do the same:

```bash
npx vitest run --project fuzz                                        # as npm test does
FUZZ_SECONDS=10 FUZZ_SEED=$RANDOM npx vitest run --project fuzz      # other inputs, ten seconds for each rule
```

In PowerShell, set such a variable first: `$env:FUZZ_SECONDS = 10`.

A rule that breaks names an input for it, made as short as possible, and the line that tries this input again. This is what it says when quotes in a CSV file aren't doubled:

```text
Error: Property failed after 2 tests
Counterexample: [[["\"\""]],",",false]

Again:
FUZZ_SEED=20261226 FUZZ_PATH="1:4:2:2" npx vitest run --project fuzz -t "parseCsv reads whatever toCsv writes"
```

Mend the code, and put the input into a plain test beside it, so that it stays mended. If the rule asked for too much, say in a comment what it leaves out, and why.

New code that reads a text gets rules too. In `packages/ui/test/fuzz/fuzz.ts`, `reads` tries any text and very long ones, and `holds` takes a rule of your own.

### Classes for what is in a component

A class such as `[&>svg]:size-4` styles what somebody puts into a component. Written carelessly, one such class makes every page slow, also a page without that component: Chrome then styles the whole page again whenever a menu opens or a row is added. Another kind works in an app with Tailwind, and is lost in one that loads `glowyx-ui/styles.css`, which ends with a reset. Write them like this:

| Not | But | Why |
|---|---|---|
| `[:where(&>*)]:block` | `[:where(&)>*]:block` | The component in brackets of its own, or a browser tries the class on every element |
| `[&>*+*]:mt-2` | `[&>:where(:not(:first-child))]:mt-2` | Nothing after a `+` or `~` that could be anything. After them, name a class or a tag that is rare on a page. A `div` isn't, and neither is a `data-slot` |
| `[&>tr:last-child>*]:border-0` | `[&>tr:last-child>:where(td,th)]:border-0` | The same goes for what stands behind a place |
| `divide-y`, `space-y-2` | `[&>:where(:not(:last-child))]:border-b`, `gap-2` | Tailwind writes these two so that a browser styles a page again as soon as a menu is put behind it |
| `[&[style*=color]>p]:mt-0` | a class or a data attribute | An inline style can change in every frame |
| `[:where(&)>*]:mt-2`, `space-y-2` | `[:where(&)>:not(br)]:mt-2`, `gap-2` | A margin, a padding or a line needs the weight of one element, which `:not(br)` gives. The reset wins over less, and any class of the app's still wins over this |

`npx vitest run --project scripts restyle weightless` finds them in all sources, and names each class with what to write instead. `scripts/package/restyle.ts` explains the shapes. A component that gives what is in it room or lines also gets a place in `packages/ui/e2e/fixture/both-stylesheets.tsx`, whose test compares both stylesheets in a browser.

## Making a change

1. **Open or find an issue first** for anything bigger than a typo, so we can agree on the approach before you put in the work.
2. Fork the repo and create a branch: `git checkout -b feat/tooltip-delay`.
3. Make your change with tests. For a new component, chart, effect, animated icon, hook, section, theme or font, follow [Adding a piece](docs/adding-a-piece.md): `npm run new` writes its files, `npm run item` checks it alone, and no list is edited by hand. For a new drawing in the icon set, follow [Drawing icons](docs/icons.md). This repository takes no new whole templates. [Adding a whole template](docs/adding-a-template.md) says how those that are here are made.
4. Add a changeset: run `npx changeset` and describe the change for the people who use the library. Choose `patch` for a fix and `minor` for anything new. A breaking change is `major`, and waits for the next first number: ask in the issue first, and start its text with "Breaking:". Skip this if the change is only to the docs, the tests or CI.
5. Open a pull request and fill in the template. CI must be green. It checks the pieces that your change touches, and every piece when shared code changed. The page of the run says which, and [Architecture](https://github.com/chrisholloway5/glowyx-ui/wiki/Architecture#what-ci-checks) says how it chooses. To run the same on your machine:

   ```bash
   node scripts/repo/touched.ts main                                # names the pieces that your commits touch
   npm run build                                                    # the browser tests need the package
   ONLY_PIECES="button dialog" npx playwright test --project=pieces --project=items
   ONLY_PIECES="button dialog" npm test
   ```

### Commit messages

Short, present-tense summaries work best: `Add delay prop to Tooltip`, `Fix focus ring on Switch in dark mode`.

## Who decides

Glowyx UI has one maintainer, [chrisholloway5](https://github.com/chrisholloway5). The maintainer:

- answers issues, discussions and security reports
- reviews pull requests and merges them
- keeps the [roadmap](https://github.com/chrisholloway5/glowyx-ui/wiki/Roadmap)
- [releases each version](docs/releasing.md), and has to approve it on npm with a second factor
- looks after the [Code of Conduct](CODE_OF_CONDUCT.md)

Whether a change goes in is discussed in its issue or its pull request, where everybody can read along and take part. If people don't agree in the end, the maintainer decides.

## Reporting security issues

Please **don't** open a public issue. See [SECURITY.md](SECURITY.md).

## Licence

Glowyx UI is under the [PolyForm Noncommercial License](LICENSE), and [commercial licences](https://glowyx-ui.com/docs/pricing/) are sold beside it.

By contributing, you confirm that the work is your own, and you give Progressive Robot Ltd, which owns the project, the lasting right to use it, to change it and to publish it under this licence and any other, commercial ones included, without payment. You keep the copyright in your work.
