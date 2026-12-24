# Design principles

Every Glowyx UI component follows these rules. A pull request that breaks one isn't ready to merge.

## 1. Accessible by default
Interactive components are built on [Base UI](https://base-ui.com), which handles keyboard interaction, focus management and screen reader announcements. Every core component and chart is tested with axe, and WCAG 2.2 AA is what we test for. Keyboard focus always shows a ring, and default theme text meets 4.5:1 contrast.

## 2. Motion with manners
Every effect honours `prefers-reduced-motion`:
- **Text effects** show the final text straight away.
- **Backgrounds** show a still frame or a slow fade.
- **Interactive effects** stop moving but stay usable.

Effects also pause when they're off-screen or the tab is hidden, and the real text always stays readable by screen readers.

## 3. Yours to change
Every component accepts `className`, and your classes win over ours. With `glowyx-ui/styles.css`, that takes the right order: import it above your own stylesheet, and style the states too, such as `.mine:hover`, or ours show there. Theme values are CSS variables, which you [set in your own stylesheet](https://chrisholloway5.github.io/glowyx-ui/docs/theming/). If you prefer, copy the source and change anything.

## 4. Drop-in for shadcn users
Theme token names match shadcn/ui (`background`, `primary`, `muted`, `ring`…), and multi-part components use shadcn-style part names (`DialogTrigger`, `DialogContent`). Copied components pick up your existing theme without changes.

In a Select, the label of a group of options is `SelectGroupLabel`, which shadcn/ui calls `SelectLabel`. The label of the whole field is `SelectFieldLabel`.

## 5. Light to install
- Importing one component doesn't bundle the rest. (Next.js with webpack needs [one setting](FAQ#does-it-work-with-nextjs) for that.)
- No 3D, WebGL, chart or animation libraries.
- The runtime dependencies are Base UI, `class-variance-authority`, `cn` and `lucide-react`.

## 6. Works with server rendering
Components never touch `window` or `document` when a module loads. Interactive components carry `"use client"`, so a Next.js App Router page can import them directly. The ones that are only markup, such as Card and Badge, render on the server.

## 7. Original work
Everything is written fresh. We take inspiration from the wider ecosystem, but we don't copy anyone's code or signature designs.
