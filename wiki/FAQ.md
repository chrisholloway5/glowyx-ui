# FAQ

### Is it free?
For anything that isn't commercial, yes: to learn, for a hobby, and in schools, charities, public research and government. The licence is PolyForm Noncommercial 1.0.0. The fonts in the docs are other people's work, and each font's page names its licence.

With 1.1.0, nine of the ten templates move to Pro, which every licence for commercial use includes. Software Product stays free for non-commercial use.

### May I use it at work, or for a client?
With a commercial licence: see [licence and prices](https://glowyx-ui.com/docs/pricing/). Versions up to 0.3.0 came out under the MIT licence and keep it, so what you built with them may stay as it is.

### How is this different from shadcn/ui?
shadcn/ui is source code you copy into your project. You can use Glowyx UI the same way, with the same CLI, or install it from npm and get updates like any other package.

The two mix: copied Glowyx UI components read shadcn/ui's theme variables, and most multi-part components have shadcn/ui's part names, such as `DialogTrigger` and `DialogContent`. Some files share a name too, such as `dialog.tsx`, so the CLI asks before it replaces one of yours. The docs say [which names differ, and how to keep both](https://glowyx-ui.com/docs/getting-started/#coming-from-shadcn-ui).

Glowyx UI adds animated effects, icons of its own, and components for special jobs, such as a [seat picker](https://glowyx-ui.com/docs/components/seat-picker/) or a [candlestick chart](https://glowyx-ui.com/docs/components/candlestick-chart/). Its charts are plain SVG and HTML, and shadcn/ui's are built on Recharts.

### How is it different from MUI?
MUI's Material UI is a package that follows Google's Material Design and is styled with Emotion by default. Its companion packages, MUI X, add a data grid, date pickers and charts.

Glowyx UI has a design of its own, styled with CSS variables and Tailwind CSS classes. You can install it, or copy any component's source and change it. Date pickers and charts are in the same package. There is no data grid in one piece: you put one together from [Table](https://glowyx-ui.com/docs/components/table/), the hook [useDataTable](https://glowyx-ui.com/docs/hooks/use-data-table/), and a toolbar, filters and pages that go with them.

### Do I need Tailwind CSS?
Only to copy the source. The npm package comes with a prebuilt stylesheet, `glowyx-ui/styles.css`, for apps without it.

### Does it work with Next.js?
Yes, including the App Router. Interactive components carry `"use client"`, and the ones that are only markup, such as Card and Badge, render on the server. Nothing touches the browser when a module loads. The docs site itself is built with Next.js.

If you build with webpack instead of Turbopack, add the package to `experimental.optimizePackageImports` in your Next.js config. Without it, a server component that imports an interactive component, such as Button, sends every component to the browser. Tailwind CSS needs `@tailwindcss/postcss` and a `postcss.config.mjs` with webpack, because a new app is set up for Turbopack only: see [Next.js in the docs](https://glowyx-ui.com/docs/nextjs/#with-webpack).

### How much does it add to my app?
You get the code of what you import: a page with only a Button gets no JavaScript for dialogs, charts or effects. With webpack, Next.js needs the setting above for that.

The styles are different. `glowyx-ui/theme.css` and `glowyx-ui/styles.css` hold the classes of every component, those you never use too. With Tailwind CSS v4 you can [take only what you use](https://glowyx-ui.com/docs/getting-started/#only-what-you-use). The ready-made file for apps [without Tailwind](https://glowyx-ui.com/docs/getting-started/#without-tailwind) always has them all, and the docs say what it weighs.

### How do I find a component?
Press Ctrl+K in the [docs](https://glowyx-ui.com/), or ⌘K on a Mac. The search also knows what others call a thing: "modal" finds Dialog. To look around, start from [all components](https://glowyx-ui.com/docs/components/), or read the [Component Catalogue](Component-Catalogue).

### Can I use the icons by themselves?
Yes. Import one from its own path, as in `import { CalendarIcon } from "glowyx-ui/icons/calendar"`, or copy it from the [docs](https://glowyx-ui.com/docs/icons/) as a component or as SVG. An icon needs none of our stylesheets, unless it is an arrow that should turn round on a right-to-left page.

### What about accessibility and motion sensitivity?
We build to WCAG 2.2, level AA. The parts with hard keyboard and focus rules, such as Dialog, Menu, Select and Tabs, are built on Base UI, and every component, chart and effect is checked with axe. Effects hold still, or only fade, when the system asks for less motion. The docs list [what we test, what we don't, and the gaps we know of](https://glowyx-ui.com/docs/accessibility/).

### How stable is it?
Until 1.0, names and props may change in a minor version, such as 0.3.0. The [changelog](https://github.com/chrisholloway5/glowyx-ui/blob/main/packages/ui/CHANGELOG.md) lists every change and what to do about it. Patch versions, such as 0.2.1, never break anything.

### How do I update?
`npm update` takes new patch versions only. For a new minor version, such as from 0.1 to 0.2, read its part of the changelog and run `npm install glowyx-ui@latest`. Copied components stay as they are until you add them again. Add all of yours in one command, because they share files.

### Can I request a component?
Please do: [open a component request](https://github.com/chrisholloway5/glowyx-ui/issues/new?template=component_request.yml). 👍 reactions on existing requests count as votes.
