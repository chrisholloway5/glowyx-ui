# FAQ

### Is it really free?
Yes. It's MIT-licensed, so you can use it in personal and commercial projects. There's no paid tier.

### How is this different from shadcn/ui?
shadcn/ui is source code you copy into your project. You can use Glowyx UI the same way, with the same CLI, or install it from npm and get updates like any other package.

The two mix: copied Glowyx UI components read shadcn/ui's theme variables, and most multi-part components have shadcn/ui's part names, such as `DialogTrigger` and `DialogContent`. Many files share a name too, so the CLI asks before it replaces one of yours.

shadcn/ui has components that Glowyx UI doesn't, such as a date picker and a data table. Its charts are built on Recharts, and ours are plain SVG and HTML. Glowyx UI adds animated effects.

### How is it different from MUI?
MUI's Material UI is a package that follows Google's Material Design and is styled with Emotion by default. Its companion packages, MUI X, add a data grid and date pickers, which Glowyx UI doesn't have.

Glowyx UI has a design of its own, styled with CSS variables and Tailwind CSS classes. You can install it, or copy any component's source and change it.

### Do I need Tailwind CSS?
Only to copy the source. The npm package comes with a prebuilt stylesheet, `glowyx-ui/styles.css`, for apps without it.

### Does it work with Next.js?
Yes, including the App Router. Interactive components carry `"use client"`, and the ones that are only markup, such as Card and Badge, render on the server. Nothing touches the browser when a module loads. The docs site itself is built with Next.js.

If you build with webpack instead of Turbopack, add the package to `experimental.optimizePackageImports` in your Next.js config. Without it, a server component that imports an interactive component, such as Button, sends every component to the browser. Tailwind CSS needs `@tailwindcss/postcss` and a `postcss.config.mjs` with webpack, because a new app is set up for Turbopack only: see [Getting started](https://chrisholloway5.github.io/glowyx-ui/docs/getting-started/#nextjs-with-webpack).

### What about accessibility and motion sensitivity?
Interactive components are built on Base UI, which handles keyboard, focus and screen reader behaviour. Every core component and chart is tested with axe, and WCAG 2.2 AA is what we test for. Effects respect reduced-motion settings. See [Design Principles](Design-Principles).

### How stable is it?
0.1.0 is the first release. Until 1.0, names and props may change in a minor version, such as 0.2.0. The [changelog](https://github.com/chrisholloway5/glowyx-ui/blob/main/packages/ui/CHANGELOG.md) lists every change and what to do about it. Patch versions, such as 0.1.1, never break anything, and npm's default range for 0.1.0 takes only those.

### Can I request a component?
Please do: [open a component request](https://github.com/chrisholloway5/glowyx-ui/issues/new?template=component_request.yml). 👍 reactions on existing requests count as votes.
