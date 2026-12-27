# Design principles

Every Glowyx UI component follows these rules. A pull request that breaks one isn't ready to merge.

## 1. Accessible by default
We build to WCAG 2.2, level AA. The parts with hard keyboard and focus rules, such as Dialog, Menu, Select and Tabs, are built on [Base UI](https://base-ui.com). Default theme text meets 4.5:1 contrast.

CI opens every example of every component, chart and effect in a browser. There it checks, among other things:
- **axe** finds nothing, in light, dark and wireframe mode.
- **Keyboard focus** always shows, and what has it has a name.
- **Nothing is cut off** on a screen 320 pixels wide, with text twice as large, or from right to left.
- **Nothing vanishes** in forced colours, such as Windows' contrast themes.

An example that can't meet one of these says why in the repository. The docs list [what we don't test, and the gaps we know of](https://glowyx-ui.com/docs/accessibility/).

## 2. Motion with manners
Every effect honours `prefers-reduced-motion`:
- **Text effects** show the final text straight away.
- **Backgrounds** stand still.
- **Interactive effects** stop moving, or only fade, and stay usable.

An effect that keeps moving also pauses when it's off-screen or the tab is hidden. It takes `paused`, so that a page can have [a button that stops them all](https://glowyx-ui.com/docs/motion/#one-button-for-a-page). The real text always stays readable by screen readers.

## 3. Yours to change
Components take `className`, and your classes win over ours. One that draws nothing itself, such as Dialog, leaves that to its parts. With `glowyx-ui/styles.css`, that takes the right order: import it above your own stylesheet, and style the states too, such as `.mine:hover`, or ours may show there. Theme values are CSS variables, which you [set in your own stylesheet](https://glowyx-ui.com/docs/theming/) or get from the [Theme maker](https://glowyx-ui.com/theme/). If you prefer, copy the source and change anything.

## 4. Drop-in for shadcn users
Theme token names match shadcn/ui (`background`, `primary`, `muted`, `ring`…), and multi-part components use shadcn-style part names (`DialogTrigger`, `DialogContent`). Copied components pick up your existing theme without changes.

In a Select, the label of a group of options is `SelectGroupLabel`, which shadcn/ui calls `SelectLabel`. The label of the whole field is `SelectFieldLabel`. The docs list [the names that differ](https://glowyx-ui.com/docs/getting-started/#coming-from-shadcn-ui).

## 5. Light to install
- Importing one component doesn't bundle the rest. (Next.js with webpack needs [one setting](FAQ#does-it-work-with-nextjs) for that.) The styles of all come in one file, unless you [take only what you use](FAQ#how-much-does-it-add-to-my-app).
- A component's own code has a limit of a few kilobytes. One that needs more says why, too.
- No 3D, WebGL, chart or animation libraries.
- The runtime dependencies are Base UI, `class-variance-authority`, `cn` and `lucide-react`. The Rich Text Editor alone also needs Lexical, which you install yourself.

## 6. Works with server rendering
Components never touch `window` or `document` when a module loads. Interactive components carry `"use client"`, so a Next.js App Router page can import them directly. The ones that are only markup, such as Card and Badge, render on the server. CI renders every example on a server and hydrates it, on React 18 and on 19.

## 7. Original work
Every component is written fresh, and every icon is drawn fresh. We take inspiration from the wider ecosystem, but we don't copy anyone's code, drawings or signature designs.
