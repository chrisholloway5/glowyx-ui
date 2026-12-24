<div align="center">

<img src=".github/assets/social-preview.png" alt="Glowyx UI: accessible React components, charts and animated effects, with a text field, a switch and two buttons from the library over a soft glow" width="640">

# Glowyx UI

**Accessible React components, charts and animated effects. Install the package or copy the source.**

[![npm](https://img.shields.io/npm/v/glowyx-ui)](https://www.npmjs.com/package/glowyx-ui)
[![CI](https://github.com/chrisholloway5/glowyx-ui/actions/workflows/ci.yml/badge.svg)](https://github.com/chrisholloway5/glowyx-ui/actions/workflows/ci.yml)
[![CodeQL](https://github.com/chrisholloway5/glowyx-ui/actions/workflows/codeql.yml/badge.svg)](https://github.com/chrisholloway5/glowyx-ui/actions/workflows/codeql.yml)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/chrisholloway5/glowyx-ui/badge)](https://scorecard.dev/viewer/?uri=github.com/chrisholloway5/glowyx-ui)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

[Get started](#get-started) ·
[Components](#whats-in-it) ·
[Docs](https://chrisholloway5.github.io/glowyx-ui/) ·
[Roadmap](https://github.com/chrisholloway5/glowyx-ui/wiki/Roadmap) ·
[Discussions](https://github.com/chrisholloway5/glowyx-ui/discussions)

</div>

Glowyx UI is a free React library of 46 components: buttons, form controls, dialogs, menus, tables, charts and animated effects, built on [Base UI](https://base-ui.com). Install it as a package, like MUI, or copy a component's source into your project, like shadcn/ui. Both come from the same files, and the package works with or without Tailwind CSS.

```bash
npm install glowyx-ui
```

[Get started](#get-started) has the styles and a first example. To own the code instead, [copy the source](#or-copy-the-source) with the shadcn CLI.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/components-dark.png">
  <img src=".github/assets/components-light.png" width="960" alt="A pottery studio's page for a kiln, built with Glowyx UI: the temperature over a soft glow, a line chart of the firing against its plan, and a table of the next firings with progress bars and status badges. A popover is open in front, with toggles, a slider, a number field, a switch and two buttons.">
</picture>

## What's in it

| Group | Components |
|:---|:---|
| Forms and inputs&nbsp;(15) | [Button](https://chrisholloway5.github.io/glowyx-ui/docs/components/button/), [Input](https://chrisholloway5.github.io/glowyx-ui/docs/components/input/), [Textarea](https://chrisholloway5.github.io/glowyx-ui/docs/components/textarea/), [Label](https://chrisholloway5.github.io/glowyx-ui/docs/components/label/), [Field](https://chrisholloway5.github.io/glowyx-ui/docs/components/field/), [Form](https://chrisholloway5.github.io/glowyx-ui/docs/components/form/), [Checkbox](https://chrisholloway5.github.io/glowyx-ui/docs/components/checkbox/), [Radio Group](https://chrisholloway5.github.io/glowyx-ui/docs/components/radio-group/), [Switch](https://chrisholloway5.github.io/glowyx-ui/docs/components/switch/), [Slider](https://chrisholloway5.github.io/glowyx-ui/docs/components/slider/), [Select](https://chrisholloway5.github.io/glowyx-ui/docs/components/select/), [Combobox](https://chrisholloway5.github.io/glowyx-ui/docs/components/combobox/), [Toggle](https://chrisholloway5.github.io/glowyx-ui/docs/components/toggle/), [Toggle Group](https://chrisholloway5.github.io/glowyx-ui/docs/components/toggle-group/), [Number Field](https://chrisholloway5.github.io/glowyx-ui/docs/components/number-field/) |
| Data display&nbsp;(9) | [Avatar](https://chrisholloway5.github.io/glowyx-ui/docs/components/avatar/), [Badge](https://chrisholloway5.github.io/glowyx-ui/docs/components/badge/), [Card](https://chrisholloway5.github.io/glowyx-ui/docs/components/card/), [Table](https://chrisholloway5.github.io/glowyx-ui/docs/components/table/), [Kbd](https://chrisholloway5.github.io/glowyx-ui/docs/components/kbd/), [Separator](https://chrisholloway5.github.io/glowyx-ui/docs/components/separator/), [Skeleton](https://chrisholloway5.github.io/glowyx-ui/docs/components/skeleton/), [Progress](https://chrisholloway5.github.io/glowyx-ui/docs/components/progress/), [Spinner](https://chrisholloway5.github.io/glowyx-ui/docs/components/spinner/) |
| Overlays and feedback&nbsp;(10) | [Alert](https://chrisholloway5.github.io/glowyx-ui/docs/components/alert/), [Toast](https://chrisholloway5.github.io/glowyx-ui/docs/components/toast/), [Dialog](https://chrisholloway5.github.io/glowyx-ui/docs/components/dialog/), [Alert Dialog](https://chrisholloway5.github.io/glowyx-ui/docs/components/alert-dialog/), [Drawer](https://chrisholloway5.github.io/glowyx-ui/docs/components/drawer/), [Popover](https://chrisholloway5.github.io/glowyx-ui/docs/components/popover/), [Tooltip](https://chrisholloway5.github.io/glowyx-ui/docs/components/tooltip/), [Preview Card](https://chrisholloway5.github.io/glowyx-ui/docs/components/preview-card/), [Menu](https://chrisholloway5.github.io/glowyx-ui/docs/components/menu/), [Context Menu](https://chrisholloway5.github.io/glowyx-ui/docs/components/context-menu/) |
| Navigation and layout&nbsp;(6) | [Tabs](https://chrisholloway5.github.io/glowyx-ui/docs/components/tabs/), [Accordion](https://chrisholloway5.github.io/glowyx-ui/docs/components/accordion/), [Collapsible](https://chrisholloway5.github.io/glowyx-ui/docs/components/collapsible/), [Breadcrumbs](https://chrisholloway5.github.io/glowyx-ui/docs/components/breadcrumbs/), [Pagination](https://chrisholloway5.github.io/glowyx-ui/docs/components/pagination/), [Scroll Area](https://chrisholloway5.github.io/glowyx-ui/docs/components/scroll-area/) |
| Charts&nbsp;(4) | [Line Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/line-chart/), [Bar Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/bar-chart/), [Donut Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/donut-chart/), [Sparkline](https://chrisholloway5.github.io/glowyx-ui/docs/components/sparkline/) |
| Effects&nbsp;(2) | [Gradient Text](https://chrisholloway5.github.io/glowyx-ui/docs/components/gradient-text/), [Aurora](https://chrisholloway5.github.io/glowyx-ui/docs/components/aurora/) |

Each name links to its page in the docs, with a live preview, the code, the props and accessibility notes.

The [Analytics dashboard](https://chrisholloway5.github.io/glowyx-ui/docs/blocks/analytics-dashboard/) is a whole page built from these components. It isn't in the package: copy it with `npx shadcn@latest add https://chrisholloway5.github.io/glowyx-ui/r/analytics-dashboard.json`.

## What makes it different

- **Accessibility is tested.** WCAG 2.2 AA is what we test for. [Base UI](https://base-ui.com) gives the interactive components their keyboard, focus and screen reader behaviour. Every core component and chart is checked with axe, and tests hold the theme's text to 4.5:1 contrast in light and dark mode.
- **One source, two routes.** The package and the copied files are the same components. CI copies every one into a new app with the shadcn CLI, then type-checks and builds it.
- **It uses shadcn/ui's theme names.** Colours and corners are CSS variables such as `--primary` and `--radius`, so copied components match the project they land in. [Set your own](https://chrisholloway5.github.io/glowyx-ui/docs/getting-started/#change-the-theme) in your stylesheet.
- **Charts without a chart library.** They are plain SVG and HTML. In a line or bar chart, the arrow keys move from point to point and screen readers get every value.
- **Effects respect reduced motion.** They hold still when the system asks for less motion, and pause when they are off-screen.
- **Server rendering works.** Interactive components carry `"use client"`, so a Next.js server component can import them directly. The ones that are only markup, such as Card and Badge, render on the server.
- **You ship what you import.** A page with only a Button gets no JavaScript for dialogs, charts or effects. (Next.js with webpack needs [one setting](#install-the-package) for that.)

## Get started

### Install the package

Glowyx UI needs React 18.2 or later. Its TypeScript types are included. The oldest browsers it supports are Chrome and Edge 111, Safari 16.4 and Firefox 128, the same as Tailwind CSS v4.

```bash
npm install glowyx-ui
```

In an app you already have, keep your stylesheet. In a new app, replace the one it came with (`src/index.css` in Vite, `app/globals.css` in Next.js), because its colours would mix with the library's:

```css
body {
  background: var(--background);
  color: var(--foreground);
  font-family: system-ui, sans-serif;
}
```

**If the app uses Tailwind CSS v4**, its stylesheet has to start with these lines, above any rules:

```css
@import "tailwindcss";
@import "glowyx-ui/theme.css";

/* Your dark: classes follow .dark,
   as the components do. Leave this
   out if yours follow the system. */
@custom-variant dark
  (&:where(.dark, .dark *));
```

Then make this your `src/App.tsx` (Vite) or `app/page.tsx` (Next.js):

```tsx
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "glowyx-ui";
// Without Tailwind CSS only:
import "glowyx-ui/styles.css";

export default function App() {
  return (
    <main style={{ padding: 32 }}>
      <Dialog>
        <DialogTrigger render={<Button />}>Open the dialog</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>It works</DialogTitle>
            <DialogDescription>
              Press Tab and focus stays in here. Press Escape and it goes back to the button.
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </main>
  );
}
```

`glowyx-ui/styles.css` holds the theme and every component's styles. In your own app, import it once, above your own stylesheet in `src/main.tsx` or `app/layout.tsx`. Then a class you pass with `className` wins over ours.

If your Tailwind CSS v4 has no prefix, use the theme above, not this file. Never import it as it is beside shadcn/ui: it takes shadcn/ui's own components for ours and restyles them. With a Tailwind prefix, or on Tailwind CSS v3, [import it as the docs show](https://chrisholloway5.github.io/glowyx-ui/docs/getting-started/#prefix-or-v3).

If you build Next.js with webpack, add `glowyx-ui` to `experimental.optimizePackageImports`. Without it, a server component that imports an interactive component, such as Button, sends every component to the browser.

### Or copy the source

This route needs Tailwind CSS v4 and a `components.json`. If you don't have one, run this first. It can also start a new app that has both:

```bash
npx shadcn@latest init
```

Then copy the components:

```bash
npx shadcn@latest add https://chrisholloway5.github.io/glowyx-ui/r/dialog.json
npx shadcn@latest add https://chrisholloway5.github.io/glowyx-ui/r/button.json
```

The CLI copies Dialog, Button and their helper files into your project, and installs the packages they need. From then on the files are yours. If your project already has a `button.tsx` (`init` writes shadcn/ui's), the CLI asks before it replaces it. Dialog works with either.

To run the example above on the copied files, change its imports to these:

```tsx
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
```

Copied components take the colours your project already has. For the Glowyx colours, add `https://chrisholloway5.github.io/glowyx-ui/r/theme.json` the same way.

### Dark mode

Add the class `dark` to `<html>`, and every component switches to its dark colours. So does the page, if its background and text use `--background` and `--foreground` as above. With the Glowyx theme, the scrollbars, date icons and other parts that the browser draws turn dark too. The docs show [how to follow the system setting](https://chrisholloway5.github.io/glowyx-ui/docs/getting-started/#dark-mode).

## What comes next

- **0.2.0:** 19 more effects, among them text reveals, particle and grid backgrounds, tilt and spotlight cards, a marquee and a dock.
- **After that:** prop playgrounds, a theme customiser and search in the docs.

The [Roadmap](https://github.com/chrisholloway5/glowyx-ui/wiki/Roadmap) has the full list. If something is missing from it, [request a component](https://github.com/chrisholloway5/glowyx-ui/issues/new?template=component_request.yml).

## Versions

Until 1.0, names and props may change in a minor version, such as 0.2.0. The [changelog](https://github.com/chrisholloway5/glowyx-ui/blob/main/packages/ui/CHANGELOG.md) lists every change and what to do about it. Patch versions, such as 0.1.1, never break anything, and `npm update` takes only those.

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) explains the set-up and how a change gets in. Please follow the [Code of Conduct](CODE_OF_CONDUCT.md).

- [Report a bug](https://github.com/chrisholloway5/glowyx-ui/issues/new?template=bug_report.yml)
- [Request a component or effect](https://github.com/chrisholloway5/glowyx-ui/issues/new?template=component_request.yml)
- [Ask a question](https://github.com/chrisholloway5/glowyx-ui/discussions)
- [Report a security issue privately](SECURITY.md)

If Glowyx UI is useful to you, a star helps other developers find it.

## Licence

[MIT](LICENSE). Free for personal and commercial use.
