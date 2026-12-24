# Contributing to Glowyx UI

Thanks for wanting to help! Glowyx UI is a free, open-source React component library. Every component ships two ways: as an npm package and as copy-paste source through the shadcn CLI.

**Code contributions are welcome.** Please [open or find an issue first](#making-a-change) so we can agree on the approach, and follow the steps under "Making a change". Ideas, component requests and feedback on the design help just as much. The [roadmap](https://github.com/chrisholloway5/glowyx-ui/wiki/Roadmap) shows what is planned.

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

## Development setup

```bash
git clone https://github.com/chrisholloway5/glowyx-ui.git
cd glowyx-ui
npm install
npm run build            # builds the package, which the docs site imports
npm run registry:build   # builds the copy registry, which the component pages read
npm run docs:dev         # starts the docs site on http://localhost:4321
```

After you change a component, run `npm run build` again and reload the page.

```bash
npm test            # runs the unit tests
npm run lint        # lint + format check
npm run typecheck
npm run verify      # what CI runs, except the tests on React 18 and the docs build for GitHub Pages
npm run media       # takes the README's pictures again, after a change to how things look
```

`npm run verify` also tests in browsers. Install them once with `npx playwright install chromium firefox webkit`.

Requirements: Node.js 22.18 or newer and npm 10 or newer.

## Making a change

1. **Open or find an issue first** for anything bigger than a typo, so we can agree on the approach before you put in the work.
2. Fork the repo and create a branch: `git checkout -b feat/tooltip-delay`.
3. Make your change with tests. New components need:
   - the component in `packages/ui/src/components/`: `ui/` (core), `charts/` or `effects/`
   - tests covering rendering, variants, keyboard use and an automated accessibility check
   - a docs page with a live preview, examples and a props table, a link to it in the README and the [component catalogue](wiki/Component-Catalogue.md), and its name in the [package README](packages/ui/README.md)
   - its exports in `packages/ui/src/index.ts`, and a path of its own in `packages/ui/package.json`: `npm run build` prints the line for a path that is missing
   - a registry entry so the copy route works
4. Add a changeset: run `npx changeset` and describe the change for the people who use the library. Choose `patch` for a fix and `minor` for anything new. **Before 1.0, a breaking change is `minor` too, never `major`**; start its text with "Breaking:". Skip this if the change is only to the docs, the tests or CI.
5. Open a pull request and fill in the template. CI must be green.

### Commit messages

Short, present-tense summaries work best: `Add delay prop to Tooltip`, `Fix focus ring on Switch in dark mode`.

## Reporting security issues

Please **don't** open a public issue. See [SECURITY.md](SECURITY.md).

## Licence

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE).
