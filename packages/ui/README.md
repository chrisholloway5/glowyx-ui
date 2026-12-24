# glowyx-ui

Glowyx UI gives React <!-- sync:components -->416 components<!-- /sync:components -->: buttons, form controls, dialogs, menus, tables, charts and animated effects. They are built on [Base UI](https://base-ui.com), tested against WCAG 2.2 AA, and have light and dark mode. Free under the MIT licence.

Use them in one of two ways: install this package, with or without Tailwind CSS, or copy a component's source into your project with the shadcn CLI.

[Docs](https://glowyx-ui.com/) · [All components](https://github.com/chrisholloway5/glowyx-ui#whats-in-it) · [Changelog](https://github.com/chrisholloway5/glowyx-ui/blob/main/packages/ui/CHANGELOG.md) · [GitHub](https://github.com/chrisholloway5/glowyx-ui)

<img src="https://raw.githubusercontent.com/chrisholloway5/glowyx-ui/main/.github/assets/components-light.png" width="960" alt="A pottery studio's page for a kiln, built with Glowyx UI: the temperature over a soft glow, a line chart of the firing against its plan, and a table of the next firings with progress bars and status badges. A popover is open in front, with toggles, a slider, a number field, a switch and two buttons.">

## Install the package

You need React 18.2 or later. TypeScript types are included. The oldest supported browsers are Chrome and Edge 111, Safari 16.4 and Firefox 128, the same as Tailwind CSS v4.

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
@custom-variant dark {
  &:where(.dark, .dark *) {
    @slot;
  }
}
```

**Without Tailwind CSS**, import the ready-made styles once, in `src/main.tsx` (Vite) or `app/layout.tsx` (Next.js). Put them above your own stylesheet: then the classes you pass with `className` win over ours. Style the states too, such as `.mine:hover`, or ours show there.

```tsx
import "glowyx-ui/styles.css";
import "./index.css"; // "./globals.css" in Next.js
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

`glowyx-ui/styles.css` reaches the components only. The other classes in the docs' examples, such as `flex`, `gap-4` and `sr-only`, are yours to write if you don't use Tailwind.

With shadcn/ui, a Tailwind prefix or Tailwind CSS v3, some steps differ: see [Getting started](https://glowyx-ui.com/docs/getting-started/#install-the-package).

**For dark mode**, add the class `dark` to `<html>`. The colours and corners are CSS variables: the docs show [how to change them](https://glowyx-ui.com/docs/theming/).

**If you test with Jest**, it needs [one setting](https://glowyx-ui.com/docs/common-tasks/#tests-with-jest). Vitest needs none.

## Next.js with webpack

If you build with webpack, the default before Next.js 16, a server component that imports an interactive component, such as Button, sends every component to the browser, unless you add this to `next.config.ts`:

```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: { optimizePackageImports: ["glowyx-ui"] },
};

export default nextConfig;
```

Without the setting, import everything from its own path instead, such as `glowyx-ui/button` and `glowyx-ui/button-variants`: a single import from `glowyx-ui` in a server component can bring the rest back. Turbopack needs neither.

Tailwind CSS needs `@tailwindcss/postcss` and a `postcss.config.mjs` with webpack, because a new app is set up for Turbopack only: see [Next.js](https://glowyx-ui.com/docs/nextjs/#with-webpack).

## Or copy the source

This route needs Tailwind CSS v4 and a `components.json`. If you don't have one, run this first:

```bash
npx shadcn@latest init
```

Then copy a component:

```bash
npx shadcn@latest add https://glowyx-ui.com/r/dialog.json
```

The files are then yours to edit, and they take the colours of the shadcn/ui theme your project already has. Every component's page in the docs has its command.

## Components

<!-- sync:groups -->

- [**Forms and inputs** (66)](https://glowyx-ui.com/docs/categories/forms/): Button, Input, Select, Combobox, Multi Select, Slider, File Upload, Color Picker
- [**Dates and times** (21)](https://glowyx-ui.com/docs/categories/dates/): Calendar, Date Picker, Date Range Picker, Date Field, Time Picker, Year Calendar, Timer, Opening Hours
- [**Data display** (33)](https://glowyx-ui.com/docs/categories/data-display/): Table, Virtual List, Sortable List, Card, Badge, Avatar, Timeline, Code Block
- [**Media** (24)](https://glowyx-ui.com/docs/categories/media/): Image, Lightbox, Image Cropper, Image Compare, Video Player, Audio Player, Waveform, Document Viewer
- [**Navigation** (28)](https://glowyx-ui.com/docs/categories/navigation/): Tabs, Accordion, Navbar, Sidebar, Breadcrumbs, Pagination, Stepper, Command
- [**Layout** (17)](https://glowyx-ui.com/docs/categories/layout/): Stack, Grid, Container, Resizable Panels, Scroll Area, List and Detail, Overflow List, Theme Provider
- [**Overlays** (19)](https://glowyx-ui.com/docs/categories/overlays/): Dialog, Alert Dialog, Drawer, Popover, Tooltip, Menu, Context Menu, Hover Card
- [**Feedback** (29)](https://glowyx-ui.com/docs/categories/feedback/): Toast, Alert, Banner, Progress, Spinner, Skeleton, Empty State, Cookie Consent
- [**Charts** (56)](https://glowyx-ui.com/docs/categories/charts/): Line Chart, Bar Chart, Area Chart, Donut Chart, Sparkline, Heatmap, Candlestick Chart, Funnel Chart
- [**Text effects** (9)](https://glowyx-ui.com/docs/categories/text-effects/): Blur Text, Count Up, Gradient Text, Rotating Text, Scramble Text, Shimmer Text, Split Text, Text Highlight, Typewriter
- [**Background effects** (6)](https://glowyx-ui.com/docs/categories/background-effects/): Aurora, Beams, Grid Pattern, Particles, Seeded Art, Waves
- [**Interactive effects** (23)](https://glowyx-ui.com/docs/categories/interactive-effects/): Spotlight Card, Tilt Card, Border Beam, Marquee, Dock, Magnetic, Flip Card, Scroll Scene
- [**Animated icons** (20)](https://glowyx-ui.com/docs/categories/icons/): Menu Close Icon, Copy Check Icon, Theme Icon, Play Pause Icon, Favourite Icons, Chevron Toggle Icon, Task Status Icon, Animated Weather Icons
- [**Chat and AI** (22)](https://glowyx-ui.com/docs/categories/ai/): Message, Prompt Input, Prompt Commands, Conversation List, Agent Plan, Tool Approval, Voice Input, Generated Image
- [**Commerce** (32)](https://glowyx-ui.com/docs/categories/commerce/): Product Card, Price, Variant Picker, Cart Line, Order Summary, Delivery Tracker, Seat Picker, Review Card
- [**App templates** (1)](https://glowyx-ui.com/docs/blocks/): Analytics dashboard
- [**Themes and styles** (5)](https://glowyx-ui.com/docs/themes/): Glowyx theme, Frosted surfaces, Gradients, Lines and edges, Shadows
- [**Typography** (11)](https://glowyx-ui.com/docs/categories/typography/): Link, List, Truncate, Fit Text, Drop Cap, Pull Quote, Sidenote, Search Highlight
- [**Fonts and pairings** (150)](https://glowyx-ui.com/docs/fonts/): Inter, Geist, Playfair Display, JetBrains Mono, Atkinson Hyperlegible Next, Noto Sans Arabic, Noto Sans JP, Editorial Pairing
- [**Hooks** (102)](https://glowyx-ui.com/docs/hooks/): useCopy, useHotkey, useMediaQuery, useInView, useUndo, useScrollLock, useDataTable, useVirtualRows

<!-- /sync:groups -->

Counted in every variant, size and state you can ask for with props, the components make <!-- sync:looks -->20,184 components and variants<!-- /sync:looks -->. Templates aren't in this package: copy those with the shadcn CLI.

Everything has a page in the [docs](https://glowyx-ui.com/). A component's page has a live preview, its props and accessibility notes.

## Versions

Until 1.0, names and props may change in a minor version, such as 0.2.0. The [changelog](https://github.com/chrisholloway5/glowyx-ui/blob/main/packages/ui/CHANGELOG.md) lists every change and what to do about it. Patch versions, such as 0.1.1, never break anything.

## Help

[Report a bug](https://github.com/chrisholloway5/glowyx-ui/issues/new?template=bug_report.yml), [request a component](https://github.com/chrisholloway5/glowyx-ui/issues/new?template=component_request.yml) or [ask a question](https://github.com/chrisholloway5/glowyx-ui/discussions).

## Licence

MIT © chrisholloway5
