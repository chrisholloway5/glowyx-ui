# glowyx-ui

[![Version on npm](https://img.shields.io/npm/v/glowyx-ui?logo=npm)](https://www.npmjs.com/package/glowyx-ui)
[![Types included](https://img.shields.io/npm/types/glowyx-ui?logo=typescript&logoColor=white)](https://www.npmjs.com/package/glowyx-ui)
[![React 18.2 or later](https://img.shields.io/npm/dependency-version/glowyx-ui/peer/react?logo=react&logoColor=white)](https://github.com/chrisholloway5/glowyx-ui#get-started)
[![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-v4-06b6d4?logo=tailwindcss&logoColor=white)](https://glowyx-ui.com/docs/getting-started/)
[![License: PolyForm Noncommercial](https://img.shields.io/badge/license-PolyForm_Noncommercial-blue.svg)](https://github.com/chrisholloway5/glowyx-ui/blob/main/LICENSE)
[![CI](https://github.com/chrisholloway5/glowyx-ui/actions/workflows/ci.yml/badge.svg)](https://github.com/chrisholloway5/glowyx-ui/actions/workflows/ci.yml)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/chrisholloway5/glowyx-ui/badge)](https://scorecard.dev/viewer/?uri=github.com/chrisholloway5/glowyx-ui)
[![Published with provenance](https://img.shields.io/badge/provenance-signed-2ea44f?logo=npm)](https://www.npmjs.com/package/glowyx-ui#provenance)
[![Socket score](https://badge.socket.dev/npm/package/glowyx-ui)](https://socket.dev/npm/package/glowyx-ui)
[![Built to WCAG 2.2, level AA](https://img.shields.io/badge/built_to-WCAG_2.2_AA-2ea44f)](https://glowyx-ui.com/docs/accessibility/)

<!-- sync:badges -->

[![733 components](https://img.shields.io/badge/components-733-7c3aed)](https://glowyx-ui.com/docs/components/)
[![81 charts](https://img.shields.io/badge/charts-81-7c3aed)](https://glowyx-ui.com/docs/categories/charts/)
[![60 effects](https://img.shields.io/badge/effects-60-7c3aed)](https://glowyx-ui.com/docs/components/)
[![7,085 icons](https://img.shields.io/badge/icons-7%2C085-7c3aed)](https://glowyx-ui.com/docs/icons/)
[![38 animated icons](https://img.shields.io/badge/animated%20icons-38-7c3aed)](https://glowyx-ui.com/docs/categories/icons/)
[![532 fonts](https://img.shields.io/badge/fonts-532-7c3aed)](https://glowyx-ui.com/docs/fonts/)
[![173 hooks](https://img.shields.io/badge/hooks-173-7c3aed)](https://glowyx-ui.com/docs/hooks/)

<!-- /sync:badges -->

Glowyx UI gives React <!-- sync:components -->733 components<!-- /sync:components -->: buttons, form controls, date pickers, dialogs, menus, tables, charts, animated effects, and pieces for chats and shops. The package also has <!-- sync:icons -->7,085 icons<!-- /sync:icons --> and <!-- sync:hooks -->173 hooks<!-- /sync:hooks -->.

Everything has light and dark mode. We build to WCAG 2.2, level AA: the docs say [what we test and what we don't](https://glowyx-ui.com/docs/accessibility/). The parts with hard keyboard and focus rules, such as Dialog, Menu and Select, are built on [Base UI](https://base-ui.com). It is [free for non-commercial use](https://github.com/chrisholloway5/glowyx-ui#licence).

Use it in one of two ways: install this package, with or without Tailwind CSS, or copy a component's source into your project with the shadcn CLI.

[Docs](https://glowyx-ui.com/) · [All components](https://glowyx-ui.com/docs/components/) · [Icons](https://glowyx-ui.com/docs/icons/) · [Theme maker](https://glowyx-ui.com/theme/) · [Changelog](https://github.com/chrisholloway5/glowyx-ui/blob/main/packages/ui/CHANGELOG.md) · [GitHub](https://github.com/chrisholloway5/glowyx-ui)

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

**Without Tailwind CSS**, import the ready-made styles once, in `src/main.tsx` (Vite) or `app/layout.tsx` (Next.js). Put them above your own stylesheet: then the classes you pass with `className` win over ours. Style the states too, such as `.mine:hover`, or ours may show there.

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

Both stylesheets hold the classes of every component, those you never use too. With Tailwind CSS you can [leave them out](https://glowyx-ui.com/docs/getting-started/#only-what-you-use).

With shadcn/ui, a Tailwind prefix or Tailwind CSS v3, some steps differ: see [Getting started](https://glowyx-ui.com/docs/getting-started/#install-the-package).

**For dark mode**, add the class `dark` to `<html>`.

**For your own colours**, set the theme's CSS variables. The [Theme maker](https://glowyx-ui.com/theme/) works out a whole theme from one colour and gives you the CSS, or you can [do it by hand](https://glowyx-ui.com/docs/theming/).

**If you test with Jest**, it needs [one setting](https://glowyx-ui.com/docs/common-tasks/#tests-with-jest). Vitest needs none.

## Icons

Each drawing has a path of its own, with a component for each of its five styles:

```tsx
import { Button } from "glowyx-ui";
import { CalendarIcon } from "glowyx-ui/icons/calendar";

export function ChooseDay() {
  return (
    <Button>
      <CalendarIcon /> Choose a day
    </Button>
  );
}
```

The style is in the name: `CalendarIcon` is the outline, and the others are `CalendarThinIcon`, `CalendarBoldIcon`, `CalendarSolidIcon` and `CalendarDuotoneIcon`. An icon has the size and the colour of the text around it, unless you give it a `size` or a class. [Find one](https://glowyx-ui.com/docs/icons/) by its name or by what it is for, or read more in [Using icons](https://glowyx-ui.com/docs/using-icons/).

## What each path has

| Import | What it has |
|:---|:---|
| `glowyx-ui` | Every component, chart, effect, animated icon and hook, except the Rich Text Editor |
| `glowyx-ui/button` | The same, each from a path of its own |
| `glowyx-ui/rich-text-editor` | The [Rich Text Editor](https://glowyx-ui.com/docs/components/rich-text-editor/). It needs Lexical, which you install yourself |
| `glowyx-ui/icons/calendar` | One drawing in five styles. `glowyx-ui/icons` has all of them |
| `glowyx-ui/theme.css` | For Tailwind CSS v4: the theme, and the classes of every component |
| `glowyx-ui/theme-only.css` | For Tailwind CSS 4.1 or later: the theme alone. A command [adds the classes you use](https://glowyx-ui.com/docs/getting-started/#only-what-you-use) |
| `glowyx-ui/styles.css` | Without Tailwind CSS: the theme and the classes, ready-made |
| `glowyx-ui/themes/theme-arcade.css` | A whole theme for light and dark, by the class `theme-arcade`. There are [many others](https://glowyx-ui.com/docs/themes/) |
| `glowyx-ui/themes/preset-brand.css` | One trait over any theme, by a class such as `brand-teal`. There are [files](https://glowyx-ui.com/docs/themes/#presets) for greys, corners, density, depth, motion, text size, more contrast and others too |
| `glowyx-ui/themes/effect-gradients.css` | Gradients for your own elements. [Shadows, frosted surfaces and edges](https://glowyx-ui.com/docs/themes/) have files too. Without Tailwind CSS, take them from `themes/plain` |
| `glowyx-ui/colors.css` | For Tailwind CSS v4: colour scales for light and dark, such as `bg-teal-3` |
| `glowyx-ui/type-scale.css` | Five sets of text sizes, by a class such as `type-reading` |
| `glowyx-ui/system-fonts.css` | Fonts that devices have already, by a class such as `font-stack-humanist` |
| `glowyx-ui/language-styles.css` | What scripts other than Latin need, such as more room between lines, by `lang` alone |
| `glowyx-ui/tokens.json` | The theme's variables, for design tools |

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

## What's in it

<!-- sync:groups -->

- [**Forms and inputs** (101)](https://glowyx-ui.com/docs/categories/forms/): Button, Input, Select, Combobox, Multi Select, Slider, File Upload, Color Picker
- [**Dates and times** (46)](https://glowyx-ui.com/docs/categories/dates/): Calendar, Date Picker, Date Range Picker, Date Field, Time Picker, Year Calendar, Timer, Opening Hours
- [**Data display** (89)](https://glowyx-ui.com/docs/categories/data-display/): Table, Virtual List, Sortable List, Card, Badge, Avatar, Timeline, Code Block
- [**Media** (36)](https://glowyx-ui.com/docs/categories/media/): Image, Lightbox, Image Cropper, Image Compare, Video Player, Audio Player, Waveform, Document Viewer
- [**Navigation** (46)](https://glowyx-ui.com/docs/categories/navigation/): Tabs, Accordion, Navbar, Sidebar, Breadcrumbs, Pagination, Stepper, Command
- [**Layout** (23)](https://glowyx-ui.com/docs/categories/layout/): Stack, Grid, Container, Resizable Panels, Scroll Area, List and Detail, Overflow List, Theme Provider
- [**Overlays** (30)](https://glowyx-ui.com/docs/categories/overlays/): Dialog, Alert Dialog, Drawer, Popover, Tooltip, Menu, Context Menu, Hover Card
- [**Feedback** (52)](https://glowyx-ui.com/docs/categories/feedback/): Toast, Alert, Banner, Progress, Spinner, Skeleton, Empty State, Cookie Consent
- [**Charts** (81)](https://glowyx-ui.com/docs/categories/charts/): Line Chart, Bar Chart, Area Chart, Donut Chart, Sparkline, Heatmap, Candlestick Chart, Funnel Chart
- [**Text effects** (16)](https://glowyx-ui.com/docs/categories/text-effects/): Typewriter, Gradient Text, Shimmer Text, Count Up, Blur Text, Split Text, Scramble Text, Rotating Text
- [**Background effects** (9)](https://glowyx-ui.com/docs/categories/background-effects/): Aurora, Beams, Particles, Waves, Grid Pattern, Texture, Seeded Art, Media Backdrop, Pause Motion
- [**Interactive effects** (35)](https://glowyx-ui.com/docs/categories/interactive-effects/): Spotlight Card, Tilt Card, Border Beam, Marquee, Dock, Magnetic, Flip Card, Scroll Scene
- [**Animated icons** (38)](https://glowyx-ui.com/docs/categories/icons/): Menu Close Icon, Copy Check Icon, Theme Icon, Play Pause Icon, Favourite Icons, Chevron Toggle Icon, Task Status Icon, Animated Weather Icons
- [**Chat and AI** (45)](https://glowyx-ui.com/docs/categories/ai/): Message, Prompt Input, Prompt Commands, Conversation List, Agent Plan, Tool Approval, Voice Input, Generated Image
- [**Commerce** (62)](https://glowyx-ui.com/docs/categories/commerce/): Product Card, Price, Variant Picker, Cart Line, Order Summary, Delivery Tracker, Seat Picker, Review Card
- [**Templates** (10)](https://glowyx-ui.com/docs/templates/): Software Product, Admin Panel, Online Shop, Portfolio, AI Chat, Documentation, Magazine, Restaurant
- [**Website sections** (87)](https://glowyx-ui.com/docs/blocks/): Hero with a Screen Below, Site Header with Menus, Features in Tabs, Pricing Cards, Testimonials in a Grid, Questions in One Column, Centred Call to Action, Site Footer with Columns
- [**App sections** (53)](https://glowyx-ui.com/docs/blocks/): Analytics dashboard, Sign-in Card, Sign-up Card, Forgot Password, Verify Code, Two-step Setup, Sidebar Shell, Figures in a Row
- [**Shop sections** (20)](https://glowyx-ui.com/docs/blocks/): Product Page, Cart Page, Checkout in Steps, Product List, Cart Drawer, Product Reviews, Product Details, Category Tiles
- [**Themes and styles** (53)](https://glowyx-ui.com/docs/themes/): Glowyx theme, Brand colour presets, Density presets, Corner presets, More contrast mode, Gradients, Shadows, Frosted surfaces
- [**Typography** (24)](https://glowyx-ui.com/docs/categories/typography/): Link, List, Truncate, Fit Text, Drop Cap, Pull Quote, Sidenote, Search Highlight
- [**Fonts and pairings** (586)](https://glowyx-ui.com/docs/fonts/): Inter, Geist, Playfair Display, JetBrains Mono, Atkinson Hyperlegible Next, Noto Sans Arabic, Noto Sans JP, Editorial Pairing
- [**Hooks** (173)](https://glowyx-ui.com/docs/hooks/): useCopy, useHotkey, useMediaQuery, useInView, useUndo, useScrollLock, useDataTable, useVirtualRows

<!-- /sync:groups -->

Counted in every variant, size and state you can ask for with props, the library has <!-- sync:looks -->30,396 components and variants<!-- /sync:looks -->. The templates and the fonts aren't in this package: each has a page with the lines that add it.

To find a piece, press Ctrl+K in the [docs](https://glowyx-ui.com/), or ⌘K on a Mac. The search also knows what others call a thing: "modal" finds Dialog. Most components' pages open on a live preview with controls for the props, and all have the code and notes on accessibility.

## Versions

From 1.0.1 on, names and props keep working within one first number: what breaks something waits for 2.0.0. New pieces come in versions such as 1.1.0, and `npm update` takes those too. The [changelog](https://github.com/chrisholloway5/glowyx-ui/blob/main/packages/ui/CHANGELOG.md) lists every change. If you come from a 0.x version, run `npm install glowyx-ui@latest`: `npm update` doesn't go that far.

## Help

[Report a bug](https://github.com/chrisholloway5/glowyx-ui/issues/new?template=bug_report.yml), [request a component](https://github.com/chrisholloway5/glowyx-ui/issues/new?template=component_request.yml) or [ask a question](https://github.com/chrisholloway5/glowyx-ui/discussions).

## Licence

[PolyForm Noncommercial 1.0.0](https://github.com/chrisholloway5/glowyx-ui/blob/main/LICENSE), from version 1.0.1 on. You may use, change and share Glowyx UI for anything that isn't commercial: to learn, for a hobby, and in schools, charities, public research and government.

**Commercial use needs a licence of its own**, also inside a company and in work for a client: [licence and prices](https://glowyx-ui.com/docs/pricing/).

Versions up to 0.3.0 came out under the MIT licence, and they keep it. Fonts, the drawings from Lucide and other people's work keep the licences they came with.
