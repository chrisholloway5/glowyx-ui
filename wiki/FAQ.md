# FAQ

### Is it really free?
Yes. It's MIT-licensed, so you can use it in personal and commercial projects. There's no paid tier.

### How is this different from shadcn/ui?
shadcn/ui is copy-only and focuses on core components. Glowyx UI also offers an installable package, so you can skip the copying if you prefer updates. It adds a full set of animated effects. Copied Glowyx components use the same theme token names as shadcn, so the two mix well.

### How is it different from MUI?
MUI is a package with its own styling system. Glowyx UI is built on Tailwind CSS and CSS variables, lets you copy and own any component, and includes animated effects.

### Do I need Tailwind?
Only for the copy route. The npm package ships a prebuilt stylesheet that works in any React app.

### Does it work with Next.js?
Yes, including the App Router. Interactive components carry `"use client"`, and nothing touches the browser when a module loads. The docs site itself is built with Next.js.

### What about accessibility and motion sensitivity?
Core components are built on Base UI for keyboard and screen reader support and are tested automatically. Every effect respects reduced-motion settings. See [Design Principles](Design-Principles).

### When can I use it?
It's in early development. Follow the [Roadmap](Roadmap), and ⭐ star or watch the repo to hear when 0.1.0 lands.

### Can I request a component?
Please do: [open a component request](https://github.com/chrisholloway5/glowyx-ui/issues/new?template=component_request.yml). 👍 reactions on existing requests count as votes.
