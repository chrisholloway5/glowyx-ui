<div align="center">

<img src=".github/assets/social-preview.png" alt="Glowyx UI: accessible React components and animated effects" width="640">

# Glowyx UI

**Accessible React components and eye-catching effects. Install the package or copy the source. Free and open source.**

[![CI](https://github.com/chrisholloway5/glowyx-ui/actions/workflows/ci.yml/badge.svg)](https://github.com/chrisholloway5/glowyx-ui/actions/workflows/ci.yml)
[![CodeQL](https://github.com/chrisholloway5/glowyx-ui/actions/workflows/codeql.yml/badge.svg)](https://github.com/chrisholloway5/glowyx-ui/actions/workflows/codeql.yml)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/chrisholloway5/glowyx-ui/badge)](https://scorecard.dev/viewer/?uri=github.com/chrisholloway5/glowyx-ui)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

[Docs](https://chrisholloway5.github.io/glowyx-ui/) ·
[Roadmap](https://github.com/chrisholloway5/glowyx-ui/wiki/Roadmap) ·
[Components](https://github.com/chrisholloway5/glowyx-ui/wiki/Component-Catalogue) ·
[Wiki](https://github.com/chrisholloway5/glowyx-ui/wiki) ·
[Discussions](https://github.com/chrisholloway5/glowyx-ui/discussions) ·
[Request a component](https://github.com/chrisholloway5/glowyx-ui/issues/new?template=component_request.yml)

</div>

---

> 🚧 **Navigation, layout and data display live: 41 components.** The forms and inputs, Card, Dialog, Gradient Text and Aurora, the overlays and feedback, plus Tabs, Accordion, Collapsible, Breadcrumbs, Pagination, Scroll Area, Avatar, Badge, Table, Kbd, Separator, Skeleton, Progress and Spinner, are in the [docs](https://chrisholloway5.github.io/glowyx-ui/) and the copy registry. Nothing is published to npm yet. ⭐ **Star the repo** to follow along and get notified when `0.1.0` ships.

## Why Glowyx UI?

Most libraries make you choose between a **complete, consistent kit** you install and **eye-catching components** you copy and paste. Glowyx UI gives you both, from one codebase:

- 🧱 **~39 everyday components:** buttons, form controls, dialogs, menus, tabs, tables, toasts and more.
- ✨ **~21 animated effects:** text reveals, aurora and particle backgrounds, tilt and spotlight cards, marquees and a magnifying dock.
- 📦 **Two ways to use every component:**
  - **Install it:** `npm install glowyx-ui` and import. Works without Tailwind.
  - **Copy it:** `npx shadcn add <url>` puts the source in your project to change as you like.
- ♿ **Accessible by default:** built on [Base UI](https://base-ui.com), tested with axe, and aiming for WCAG 2.2 AA.
- 🌗 **Themeable:** CSS variables, dark mode, and token names that match shadcn/ui, so copied components pick up your existing theme.
- 🧘 **Motion with manners:** every effect respects reduced-motion settings and pauses when it's off-screen.
- ⚡ **Light and server-rendering safe:** tree-shakeable, no 3D libraries, and works in Next.js App Router without extra setup.

## Quick look

Every component has a live preview, its props and copy-ready code in the [docs](https://chrisholloway5.github.io/glowyx-ui/).

```tsx
import { Button, Dialog, DialogTrigger, DialogContent, DialogTitle } from "glowyx-ui";
import { GradientText, Aurora } from "glowyx-ui";
import "glowyx-ui/styles.css";

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden">
      <Aurora />
      <h1>
        Build something <GradientText>brilliant</GradientText>
      </h1>
      <Dialog>
        <DialogTrigger render={<Button size="lg" />}>Get started</DialogTrigger>
        <DialogContent>
          <DialogTitle>Welcome!</DialogTitle>
        </DialogContent>
      </Dialog>
    </section>
  );
}
```

Prefer to own the source? Copy any component into your project with the shadcn CLI:

```bash
npx shadcn@latest add https://chrisholloway5.github.io/glowyx-ui/r/dialog.json
```

<sub>The API may change before 0.1.0.</sub>

## Roadmap

- [x] **0. Look and feel:** default theme and docs-site design
- [x] **1. Foundation:** package, copy registry, docs site and CI, with the first 6 components
- [x] **2. Forms and inputs:** 12 more components, 18 in all
- [x] **3. Overlays and feedback:** 9 more components, 27 in all
- [x] **4. Navigation, layout and data display:** 14 more components, 41 in all
- [ ] **5. Charts and dashboard:** chart components and an installable dashboard block
- [ ] **6. Effects**
- [ ] **7. Docs complete:** prop playgrounds, theme customiser, search
- [ ] **8. First release:** `0.1.0` on npm

Details are on the [Roadmap](https://github.com/chrisholloway5/glowyx-ui/wiki/Roadmap) page, and progress is tracked in [milestones](https://github.com/chrisholloway5/glowyx-ui/milestones).

## Contributing

Ideas, component requests and feedback are the most helpful things right now. See [CONTRIBUTING.md](CONTRIBUTING.md), and please follow the [Code of Conduct](CODE_OF_CONDUCT.md).

- 💡 [Request a component or effect](https://github.com/chrisholloway5/glowyx-ui/issues/new?template=component_request.yml)
- 🐛 [Report a bug](https://github.com/chrisholloway5/glowyx-ui/issues/new?template=bug_report.yml)
- 💬 [Ask a question](https://github.com/chrisholloway5/glowyx-ui/discussions)
- 🔒 [Report a security issue privately](SECURITY.md)

## License

[MIT](LICENSE). Free for personal and commercial use.

<div align="center">

**If Glowyx UI looks useful, a ⭐ helps other developers find it.**

</div>
