# glowyx-ui

Glowyx UI gives React <!-- sync:components -->406 components<!-- /sync:components -->: buttons, form controls, dialogs, menus, tables, charts and animated effects. They are built on [Base UI](https://base-ui.com), tested against WCAG 2.2 AA, and have light and dark mode. Free under the MIT licence.

Use them in one of two ways: install this package, with or without Tailwind CSS, or copy a component's source into your project with the shadcn CLI.

[Docs](https://chrisholloway5.github.io/glowyx-ui/) · [All components](https://github.com/chrisholloway5/glowyx-ui#whats-in-it) · [Changelog](https://github.com/chrisholloway5/glowyx-ui/blob/main/packages/ui/CHANGELOG.md) · [GitHub](https://github.com/chrisholloway5/glowyx-ui)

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

**Without Tailwind CSS**, import the ready-made styles once, in `src/main.tsx` (Vite) or `app/layout.tsx` (Next.js). Put them above your own stylesheet: then the classes you pass with `className` win over ours.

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

With shadcn/ui, a Tailwind prefix or Tailwind CSS v3, some steps differ: see [Getting started](https://chrisholloway5.github.io/glowyx-ui/docs/getting-started/#install-the-package).

**For dark mode**, add the class `dark` to `<html>`. The colours and corners are CSS variables: the docs show [how to change them](https://chrisholloway5.github.io/glowyx-ui/docs/getting-started/#change-the-theme).

**If you test with Jest**, it needs [one setting](https://chrisholloway5.github.io/glowyx-ui/docs/getting-started/#tests-with-jest). Vitest needs none.

## Next.js with webpack

If you build with webpack, the default before Next.js 16, a server component that imports an interactive component, such as Button, sends every component to the browser, unless you add this to `next.config.ts`:

```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    optimizePackageImports: [
      "glowyx-ui",
    ],
  },
};

export default nextConfig;
```

Without the setting, import everything from its own path instead, such as `glowyx-ui/button` and `glowyx-ui/button-variants`: a single import from `glowyx-ui` in a server component can bring the rest back. Turbopack needs neither.

Tailwind CSS needs `@tailwindcss/postcss` and a `postcss.config.mjs` with webpack, because a new app is set up for Turbopack only: see [Getting started](https://chrisholloway5.github.io/glowyx-ui/docs/getting-started/#nextjs-with-webpack).

## Or copy the source

This route needs Tailwind CSS v4 and a `components.json`. If you don't have one, run this first:

```bash
npx shadcn@latest init
```

Then copy a component:

```bash
npx shadcn@latest add https://chrisholloway5.github.io/glowyx-ui/r/dialog.json
```

The files are then yours to edit, and they take the colours of the shadcn/ui theme your project already has. Every component's page in the docs has its command.

## Components

<!-- sync:groups -->

- **Forms and inputs** (66): Autocomplete, Button, Button Group, Character Count, Checkbox, Checkbox List, Choice Card, Choice Chips, Code Field, Color Picker, Color Swatch Picker, Combobox [and 54 more](https://chrisholloway5.github.io/glowyx-ui/docs/components/#forms)
- **Dates and times** (21): Calendar, Calendar Parts, Date Field, Date Picker, Date Presets, Date Range Field, Date Range Picker, Date Strip, Local Time, Month Picker, Opening Hours, Period Picker [and 9 more](https://chrisholloway5.github.io/glowyx-ui/docs/components/#dates)
- **Data display** (33): Avatar, Badge, Card, Code Block, Command Snippet, Comment, Data Table Bulk Bar, Data Table Filters, Data Table Pagination, Data Table Toolbar, Data Table Views, Description List [and 21 more](https://chrisholloway5.github.io/glowyx-ui/docs/components/#data-display)
- **Media** (21): Audio Player, Avatar Extras, Browser Frame, Call Grid, Camera Capture, Device Frame, Document Viewer, Figure, Image, Image Cropper, Image Markup, Image Placeholder [and 9 more](https://chrisholloway5.github.io/glowyx-ui/docs/components/#media)
- **Navigation** (24): Accordion, App Shell, Back to Top, Bottom Nav, Breadcrumbs, Breadcrumbs Menu, Collapsible, Command, Load More, Menubar, Mobile Nav, Nav Levels [and 12 more](https://chrisholloway5.github.io/glowyx-ui/docs/components/#navigation)
- **Layout** (17): Aspect Ratio, Container, Grid, Labelled Separator, Layout Item, List and Detail, Overflow List, Resizable Panels, Scroll Area, Scroll Fade, Scroll Row, Separator [and 5 more](https://chrisholloway5.github.io/glowyx-ui/docs/components/#layout)
- **Overlays** (19): Alert Dialog, Bottom Sheet, Confirm, Confirm Popover, Context Menu, Dialog, Dialog Host, Dialog Layout, Drawer, Drawer Layout, Hover Card, Menu [and 7 more](https://chrisholloway5.github.io/glowyx-ui/docs/components/#overlays)
- **Feedback** (29): Alert, Alert Actions, Banner, Callout, Circular Progress, Connection Notice, Cookie Consent, Empty State, Error Boundary, Feedback Prompt, Floating Card, Inline Message [and 17 more](https://chrisholloway5.github.io/glowyx-ui/docs/components/#feedback)
- **Charts** (56): Area Chart, Bar Chart, Bar List, Bar Race Chart, Box Plot, Bump Chart, Calendar Heatmap, Candlestick Chart, Cause Diagram, Chart Annotations, Chart Axis, Chart Frame [and 44 more](https://chrisholloway5.github.io/glowyx-ui/docs/components/#charts)
- **Text effects** (9): Blur Text, Count Up, Gradient Text, Rotating Text, Scramble Text, Shimmer Text, Split Text, Text Highlight, Typewriter
- **Background effects** (6): Aurora, Beams, Grid Pattern, Particles, Seeded Art, Waves
- **Interactive effects** (23): Animated List, Auto Height, Beam Connector, Border Beam, Click Burst, Dock, Expanding Card, Expanding Panels, Flip Card, Glow Border, Hover Fill, Hover Highlight [and 11 more](https://chrisholloway5.github.io/glowyx-ui/docs/components/#interactive-effects)
- **Animated icons** (20): Animated Health Icons, Animated Icon, Animated Weather Icons, Chevron Toggle Icon, Copy Check Icon, Favourite Icons, Icon Swap, Layout Toggle Icons, Menu Close Icon, Open Close Icons, Play Pause Icon, Plus Toggle Icon [and 8 more](https://chrisholloway5.github.io/glowyx-ui/docs/components/#icons)
- **Chat and AI** (22): Agent Plan, Conversation List, Conversation Marker, Generated Image, Link Guard, Mask Painter, Message, Message Editor, Microphone Picker, Model Mark, Model Settings, Prompt Commands [and 10 more](https://chrisholloway5.github.io/glowyx-ui/docs/components/#ai)
- **Commerce** (29): Add to Cart Button, Add-on Picker, Address Display, App Store Button, Cart Button, Cart Line, Checkout Section, Coupon Field, Delivery Tracker, Free Shipping Meter, Gift Options, Order Card [and 17 more](https://chrisholloway5.github.io/glowyx-ui/docs/components/#commerce)
- **App templates** (1): Analytics dashboard
- **Themes** (5): Frosted surfaces, Glowyx theme, Gradients, Lines and edges, Shadows
- **Typography** (161): Abril Fatface, Academic Pairing, Alfa Slab One, Amiri, Anton, Archivo, Atkinson Hyperlegible Mono, Atkinson Hyperlegible Next, Be Vietnam Pro, Bebas Neue, Big Shoulders, Bitter, and more: 138 under [Fonts](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/#typography), 11 under [Components](https://chrisholloway5.github.io/glowyx-ui/docs/components/#typography)
- **Hooks** (102): useAddressState, useAnnounce, useAsyncAction, useAsyncOptions, useAudioLevel, useAutoAdvance, useBreakpoint, useClickOutside, useConfirmPress, useConnection, useControllableState, useCopy [and 90 more](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/#hooks)

<!-- /sync:groups -->

Counted in every variant, size and state you can ask for with props, the components make <!-- sync:looks -->19,639 components and variants<!-- /sync:looks -->. Templates aren't in this package: copy those with the shadcn CLI.

Everything has a page in the [docs](https://chrisholloway5.github.io/glowyx-ui/). A component's page has a live preview, its props and accessibility notes.

## Versions

Until 1.0, names and props may change in a minor version, such as 0.2.0. The [changelog](https://github.com/chrisholloway5/glowyx-ui/blob/main/packages/ui/CHANGELOG.md) lists every change and what to do about it. Patch versions, such as 0.1.1, never break anything.

## Help

[Report a bug](https://github.com/chrisholloway5/glowyx-ui/issues/new?template=bug_report.yml), [request a component](https://github.com/chrisholloway5/glowyx-ui/issues/new?template=component_request.yml) or [ask a question](https://github.com/chrisholloway5/glowyx-ui/discussions).

## Licence

MIT © chrisholloway5
