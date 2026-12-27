# Documents for contributors

How to use Glowyx UI is at [glowyx-ui.com](https://glowyx-ui.com/), and how it is built is in the [wiki](https://github.com/chrisholloway5/glowyx-ui/wiki). This folder is for people who work on the library itself. Start with [CONTRIBUTING.md](../CONTRIBUTING.md).

## In use

| Document | What it is for |
|---|---|
| [Adding a piece](adding-a-piece.md) | A new component, chart, effect, animated icon, hook, section, theme or font, from its first file to its checks |
| [Adding a whole template](adding-a-template.md) | A finished site to start from: its files, its look and its checks |
| [Drawing icons](icons.md) | The grid and the rules of the icon set, and how to add a drawing |
| [Releasing](releasing.md) | How a version gets from `main` to npm |
| [The site's addresses](addresses.md) | Which part of the docs site stands where, and how a second address gets online |
| [The Figma kit](figma-kit.md) | How the kit gets from the code into a Figma file and to Figma's Community |
| [The pieces to come](roadmap/0.4.0.md) | A page for each version of the [Roadmap](../ROADMAP.md), with every planned piece by name. `npm run sync` writes them |
| [Getting Glowyx UI seen](visibility-plan.md) | Where the library is listed, and where it could be |

[`.bestpractices.json`](../.bestpractices.json) has our answers to the questions of the [OpenSSF Best Practices badge](https://www.bestpractices.dev/en/criteria). The badge's site, where we are [project 18728](https://www.bestpractices.dev/en/projects/18728), reads the file when the maintainer opens a level there for the first time, and with "Save (and continue)". It fills in only what is still empty, so an answer that changes has to be put right in both places.

## Records

The library was designed and planned in these documents on 22 and 23 December 2026. The plans are finished. The documents stay as they were written, because they give the reasons for many decisions, so numbers, names and addresses in them can be out of date. For how things are today, see the [Roadmap](../ROADMAP.md), and in the wiki [Architecture](https://github.com/chrisholloway5/glowyx-ui/wiki/Architecture) and [Design principles](https://github.com/chrisholloway5/glowyx-ui/wiki/Design-Principles).

| Part | Design | Plan |
|---|---|---|
| The library and its look | [Library](superpowers/specs/2026-12-22-glowyx-ui-library-design.md), [look](superpowers/specs/2026-12-22-glowyx-ui-visual-direction.md) | [Foundation](superpowers/plans/2026-12-22-glowyx-ui-foundation.md) |
| Forms and inputs | in the library's design | [Plan](superpowers/plans/2026-12-22-glowyx-ui-forms.md) |
| Overlays and feedback | in the library's design | [Plan](superpowers/plans/2026-12-23-glowyx-ui-overlays.md) |
| Navigation, layout and data display | in the library's design | [Plan](superpowers/plans/2026-12-23-glowyx-ui-navigation-data.md) |
| Charts and dashboard | [Design](superpowers/specs/2026-12-23-glowyx-ui-charts-dashboard-design.md) | [Plan](superpowers/plans/2026-12-23-glowyx-ui-charts-dashboard.md) |
| Effects | [Design](superpowers/specs/2026-12-23-glowyx-ui-effects-design.md) | [Plan](superpowers/plans/2026-12-23-glowyx-ui-effects.md) |
