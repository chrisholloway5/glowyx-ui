# Glowyx UI — design

Date: 2026-12-22
Status: approved by the owner on 2026-12-22; amended on 2026-12-23 to add milestone 5, charts and dashboard (§10)
Name: **Glowyx UI** (npm `glowyx-ui`), chosen by the owner on 2026-12-22. See §10 for how it was picked.

## 1. Intent

A **free, open-source React component library for other developers**. It combines two kinds of library that today live in separate places:

- **Everyday building blocks** with the completeness and consistency of MUI: buttons, form controls, dialogs, menus, tabs, tables. They are themeable and accessible.
- **Eye-catching animated pieces** in the spirit of React Bits and 21st.dev: text effects, animated backgrounds and interactive cards.

Developers can get every component **two ways**:

1. **Install the package** (`npm install glowyx-ui`), import components and add one stylesheet. This route is for teams that want a consistent kit and updates.
2. **Copy the source code** into their own project with the shadcn CLI (`npx shadcn add <url>`), then change anything. This route is for Tailwind/shadcn developers who want to own the code.

A public docs website shows every component live and documents both routes.

The owner's requirements, as stated: it is for other users, and it is free. Everything else in this document is the builder's call unless marked otherwise.

### Who uses it

- **Package users:** React developers on Vite, Next.js or similar who want a complete, styled kit without assembling one.
- **Copy users:** developers who already use Tailwind and shadcn/ui and want extra components, especially the effects, dropped in as source.

### What success looks like

- A developer can find a component on the docs site and get it running, by either route, in under a minute.
- Core components pass automated accessibility checks and work fully with a keyboard and a screen reader.
- Effects look impressive, run smoothly and calm down under reduced-motion settings.
- Everything is hosted at zero cost: code on GitHub, the package on npm, the docs site on GitHub Pages.
- The default look is recognisably its own, not a reskin of shadcn or MUI.

## 2. Goals

1. About **40 core components** (list in §6), accessible and themeable, with light and dark mode.
2. About **21 effect components** (list in §6).
3. **Both install routes** for every component, from one source of truth.
4. A **docs site** with these features:
   - live previews
   - editable prop controls
   - a props table
   - install instructions for both routes
   - accessibility notes
   - search
   - a light/dark toggle
   - a theme customiser
5. **Open-source hygiene:**
   - an MIT licence, a README, contributing and code-of-conduct files, and issue templates
   - a changelog
   - semantic versioning, starting at 0.x
   - CI on every push
   - automated docs deploys

## 3. Non-goals (v1)

- No paid or "pro" tier.
- No page templates, landing-page blocks or full-section layouts, apart from the one dashboard block of milestone 5 (§8). Others may come after v1.
- No Figma kit.
- No date picker, calendar, data grid, rich-text editor or tree view. These are each large on their own and may come after v1. Charts are in scope, in milestone 5 (§8).
- No React Native, Vue or Svelte versions.
- No JavaScript-only or plain-CSS variants of the copy route. Copy users get TypeScript + Tailwind. Developers without Tailwind use the package route.
- No custom CLI. We use the shadcn CLI and its registry format.
- No listing in the official shadcn registry directory in v1. This is a post-launch follow-up.

## 4. Anti-goals

These would make v1 a failure even if it technically works:

- **Copying** another library's code, visual style or signature effects. Every component and the default theme are written fresh. Using familiar generic names (Dialog, Marquee) and shadcn-style part names is fine. Re-implementing someone else's specific visual design is not.
- **Pretty but inaccessible.** A core component that cannot be used with a keyboard or that a screen reader announces wrongly is a bug, not a polish item.
- **Effects that hurt.** Animations that ignore `prefers-reduced-motion`, run while off-screen or in a hidden tab, or drop below a smooth frame rate on an ordinary laptop.
- **Heavy for everyone.** Installing the package must not pull in a 3D engine or WebGL library. Importing one component must not bundle the others.
- **Breaking server rendering.** Any component that touches `window` or `document` at import time, or that breaks Next.js App Router pages, is a bug.

## 5. Approaches considered

| | How developers get components | Trade-off |
|---|---|---|
| A. Package only (MUI-style) | `npm install`, import, add CSS | Works without Tailwind and fixes reach users. Restyling is limited to what we expose. |
| B. Copy only (React Bits / 21st.dev style) | Docs copy button + `npx shadcn add` | Users own the code. Assumes Tailwind, and fixes never reach copied code. |
| **C. Both from one source (chosen)** | Package **and** shadcn-compatible registry | Reaches both audiences. Needs more build setup and a source layout that works for both. |

**C was chosen.** The owner handed the technical choice to the builder, and C was proposed and accepted with "go". For a free library trying to get adopted, reaching both MUI-style teams and shadcn-style developers matters most.

## 6. Component list (v1)

### Core — forms and inputs (15)
Button (incl. icon-only size and loading state), Input, Textarea, Label, Field (label + description + error message wrapper), Form (validation on submit, errors from a server), Checkbox, Radio Group, Switch, Slider, Select, Combobox (searchable select / autocomplete), Toggle, Toggle Group, Number Field.

### Core — data display (9)
Avatar (+ group), Badge, Card, Table (styled, semantic, sortable-header helper; no virtualisation), Kbd, Separator, Skeleton, Progress, Spinner.

### Core — overlays and feedback (10)
Alert, Toast (with a `toast()` function and a Toaster), Dialog, Alert Dialog, Drawer (side sheet), Popover, Tooltip, Preview Card (hover card), Menu (dropdown), Context Menu.

### Core — navigation and layout (6)
Tabs, Accordion, Collapsible, Breadcrumbs, Pagination, Scroll Area.

### Effects — text (8)
Split Text (staggered letter/word reveal), Blur Text (blur-in reveal), Gradient Text (animated gradient fill), Typewriter, Count Up, Scramble Text (characters resolve from noise), Shimmer Text (light sweep), Rotating Text (cycling words).

### Effects — backgrounds (5)
Aurora (soft moving colour fields), Particles (canvas field, optional cursor interaction), Grid Pattern (dots or lines with animated highlights), Waves (layered animated waves), Beams (light beams/spotlight).

### Effects — interactive (8)
Magnetic (wrapper that pulls toward the cursor), Tilt Card (3D tilt with glare), Spotlight Card (cursor-following glow), Border Beam (light travelling around a border), Marquee (infinite scroll, pause on hover), Dock (icon bar that magnifies on hover), Click Burst (particle burst on click), Animated List (items enter one by one).

### Charts and dashboard (milestone 5)
Line Chart, Bar Chart (vertical and horizontal), Donut Chart and Sparkline. They are drawn in SVG and HTML, with no charting dependency, on five chart colour tokens.

The milestone also adds one dashboard block, `analytics-dashboard`, built from the charts and the core components.

The design is in [the charts and dashboard design](2026-12-23-glowyx-ui-charts-dashboard-design.md). It was approved on 2026-12-23 on the owner's behalf, as they delegated (§8, §10).

The exact counts may move by one or two during building. Merging or splitting a component is the builder's call. Dropping a category is not.

## 7. Decisions the builder has already made

These are recorded so the plan follows them. Each one is the builder's call, not the owner's.

### Technology
- **Language:** TypeScript, strict mode.
- **React:** peer dependency `react` / `react-dom` `^18.2 || ^19`.
- **Accessible behaviour:** `@base-ui/react` (v1.10 at time of writing). shadcn/ui made Base UI its default in July 2026, so it is what copy users will expect. Core components wrap Base UI parts and add our styling.
- **Styling:** Tailwind CSS v4 utility classes inside components. Variants use `class-variance-authority`, and classes are merged with `cn` from the [`cn`](https://www.npmjs.com/package/cn) package (shadcn's drop-in replacement for `clsx` + `tailwind-merge`). shadcn's own registry has used it since 2026, so copy users already have it. *(Amended 2026-12-22 during planning; this replaces `clsx` + `tailwind-merge`.)*
- **Animation:** `motion` (Motion for React) where it earns its place. CSS keyframes, canvas 2D and plain WebGL are fine. No three.js, ogl or other 3D/WebGL libraries in v1.
- **Icons:** `lucide-react` for any icons inside components, such as chevrons, check marks and close buttons.

### Theming
- Theme values are **CSS variables**, with colours in OKLCH.
- **Token names match shadcn's semantic names**, so copied components adopt a user's existing shadcn theme with no changes. The shadcn names are `background`, `foreground`, `card`, `popover`, `primary`, `secondary`, `muted`, `accent`, `destructive`, `border`, `input`, `ring`, `radius` and the `-foreground` pairs.
- We add `success`, `warning` and `info` (+ foregrounds), plus `glow-1`, `glow-2` and `glow-3` for the effects' default colours. Registry items that use them ship them through the registry item's `cssVars`, and components also give each `var()` a fallback value, so an item still works if a token is missing.
- Dark mode uses the `.dark` class on `<html>` (the shadcn convention). The docs explain how to follow the system setting.
- The default theme's look was **the owner's call** and is settled: see §10 and the [visual-direction doc](2026-12-22-glowyx-ui-visual-direction.md).

### Component API style
- Composable components expose shadcn-style named parts, such as `Dialog`, `DialogTrigger`, `DialogContent`, `DialogTitle`. Simple components are props-driven, such as `<Button variant="outline" size="sm">`.
- Every component:
  - accepts `className`, which is merged last so users can override
  - forwards `ref`
  - spreads other native props onto the root element
- Components support controlled and uncontrolled use wherever Base UI does.
- Every component file that uses state, effects or event handlers starts with `"use client"`. Next.js App Router users never need to add it themselves.

### Effects rules
- **Self-contained:** each effect ships its own `@keyframes` in a `<style>` element rendered with it. React 19 de-duplicates and hoists it via `href`/`precedence`. A copied effect file therefore works with no extra CSS. Under a strict Content Security Policy this needs `'unsafe-inline'` styles or a nonce, which the docs note. *(Added 2026-12-22 during planning.)*
- **Reduced motion:** every effect honours `prefers-reduced-motion`. Text effects show the final text immediately. Backgrounds show a still frame or a slow opacity-only version. Interactive effects disable movement but keep the component usable.
- **Pausing:** effects pause when off-screen (IntersectionObserver) and when the tab is hidden.
- **Screen readers:** text effects keep the real text available to screen readers (the full string in the accessible name, decorative split spans `aria-hidden`). Background effects are `aria-hidden` and `pointer-events: none` unless interaction is the point.
- **Server rendering:** no `window` or `document` access at module scope. Canvas and WebGL set up in effects.
- **Props:** each effect exposes its key tuning props, such as speed, colours, direction and intensity, with good defaults. `speed` is a multiplier: 1 is the designed pace, a bigger number is faster, 0 or less holds still. `duration` is seconds. `paused` stops an effect that keeps moving, on the frame it is on. *(Settled 2026-12-23.)*

### Repository layout
npm workspaces monorepo. npm, because pnpm is not installed; switching later is easy.

```
/
├─ packages/ui/            the library (source of truth for both routes)
│  ├─ src/components/ui/       core components, one file each where practical
│  ├─ src/components/effects/  effect components
│  ├─ src/lib/utils.ts     cn() and small helpers
│  ├─ src/hooks/           shared hooks (reduced motion, in-view, etc.)
│  └─ src/styles/          theme tokens, base styles, Tailwind entry
├─ apps/docs/              the docs website
├─ registry.json           shadcn registry manifest (generated or hand-kept, builder's call)
├─ .github/workflows/      CI, docs deploy, release
└─ docs/superpowers/specs/ design documents (this file)
```

### Package route
- Package name `glowyx-ui`.
- **ESM only**, with type declarations, built with modules preserved so `"use client"` directives survive and unused components are tree-shaken (`"sideEffects": ["*.css"]`).
- Exports:
  - `glowyx-ui`: all components
  - `glowyx-ui/styles.css`: a **prebuilt** stylesheet with tokens plus every utility the components use, for apps without Tailwind. It contains no global reset beyond what components need.
  - `glowyx-ui/theme.css`: tokens + Tailwind `@theme` mapping, for Tailwind v4 apps, which add `@source` for the package so Tailwind generates the classes itself.
- Runtime dependencies are kept small: `@base-ui/react`, `motion`, `class-variance-authority`, `cn`, `lucide-react`.

### Copy route
- The registry uses the **shadcn registry format**. JSON items are built into the docs site and served at `https://<pages-url>/r/<name>.json`.
- Users can run `npx shadcn add https://…/r/button.json`, or add a `@glowyx` namespace to their `components.json` and run `npx shadcn add @glowyx/button`.
- **Requirement:** registry items are built from the same files as the package, with no hand-copied duplicates. Package source uses relative imports. The registry build rewrites them to the `@/registry/glowyx/{ui,hooks,lib}/…` form that the shadcn CLI maps onto each user's own aliases; this is the convention shadcn's own registry uses. Effects are installed alongside the core components in the user's `ui` folder. *(Amended 2026-12-22 during planning.)*
- Each item declares its npm `dependencies`, its `registryDependencies` (other Glowyx items it needs) and any `cssVars`.
- **Acceptance check:** a script installs every registry item into a fresh Vite + Tailwind v4 + shadcn-initialised app, then type-checks and builds that app. The script runs in CI.

### Docs site
- **Next.js** (App Router) with **static export**, deployed to **GitHub Pages** by a GitHub Action. Static HTML per page helps search engines find the library. It also proves the components work in Next.js App Router, the toughest common setup. GitHub Pages needs a `basePath` for the project URL; a custom domain is optional later.
- The docs site **uses the library's own components** wherever it can: search dialog, tabs, menus, toasts, theme toggle.
- **Pages:**
  - **Home:** a hero that shows off the effects, the two install routes at a glance and a component gallery.
  - **Getting started:** installation (package / copy), Next.js and Vite setup, theming, dark mode, accessibility statement and reduced-motion behaviour.
  - **One page per component**, with:
    - a description
    - a live preview with a code toggle
    - install tabs: Package / CLI / Manual (copy source)
    - usage
    - examples: variants, sizes, states
    - an **editable props playground** for key props
    - a props table that matches the TypeScript types
    - keyboard and accessibility notes
    - for effects: reduced-motion behaviour and performance notes
  - **Theme customiser:** pick a brand colour, radius, font and light/dark. Preview components live. Copy the resulting CSS variables.
- **Search:** ⌘K / Ctrl+K search across components and guides, built with our own Combobox/Dialog.
- **Navigation:** a sidebar grouped by the categories in §6, and "previous / next" links between pages.

### Quality bar
- **Tests:** Vitest + Testing Library (jsdom) for every component. Tests cover rendering, variants, controlled/uncontrolled behaviour, keyboard interaction we add on top of Base UI, and an automated axe check per component. Effects are tested for rendering, reduced-motion behaviour and absence of server-rendering crashes (`renderToString`).
- **Docs smoke test:** Playwright loads every docs page and checks for no console errors and a visible preview.
- **Accessibility target:** WCAG 2.2 AA for core components and the docs site. Default theme text meets 4.5:1 contrast, and focus rings are always visible.
- **Browsers:** current evergreen browsers. This is a Tailwind v4 baseline: Safari 16.4+, Chrome 111+, Firefox 128+.
- **CI (GitHub Actions):** on every push and pull request, run lint, typecheck, tests, the package build, the registry build and install check, and the docs build. Pushes to `main` deploy the docs.
- **Releases:**
  - Changesets for versions and the changelog.
  - npm publishing from a GitHub Action using npm trusted publishing, so no long-lived token is needed.
  - Publishing needs the owner's npm account and go-ahead.

### Repository and authorship
- Public GitHub repo `chrisholloway5/glowyx-ui`.
- Commits are authored as **chrisholloway5 only**, with no co-author lines. This is the owner's instruction.
- The MIT licence copyright holder is chrisholloway5.
- **Commit often:** one commit per logical step (a component, a config change, a docs page), pushed regularly. This is the owner's instruction.
- **Already set up** (2026-12-22):
  - community files: code of conduct, contributing, security policy, support, issue forms (bug, feature, component request), PR template, CODEOWNERS
  - GitHub Actions: CI, docs deploy to Pages, CodeQL (code + workflows), dependency review, OpenSSF Scorecard, wiki sync from `wiki/`. All actions are pinned to commit SHAs, and Dependabot updates them.
  - repo settings: Discussions, topics, private vulnerability reporting, Dependabot alerts and fixes, a ruleset that blocks force-pushes to and deletion of `main`, read-only default workflow token
  - labels, milestones 0–7 and a pinned roadmap issue

  The CI and docs workflows skip their build steps until `package.json` / `apps/docs` exist, so the foundation milestone only needs to add the npm scripts they call: `lint`, `typecheck`, `test`, `build`, `registry:check`, `docs:build`. When the foundation lands, add the `npm` ecosystem to `.github/dependabot.yml`.

## 8. Build order (milestones)

Each milestone ends with everything green in CI and a short demo to the owner.

0. **Look and feel.** Show the owner 2–3 visual directions for the default theme and docs site as mockups. The owner picks one. Nothing visual gets finalised before this.
1. **Foundation, end to end:**
   - monorepo, tokens and theme, package build, prebuilt CSS, registry build + install check
   - docs site skeleton deployed to GitHub Pages, CI
   - first set: Button, Input, Card, Dialog (core) and Gradient Text, Aurora (effects), working through **both** routes

   Owner checkpoint: live docs URL.
2. **Forms and inputs:** the rest of §6 forms.
3. **Overlays and feedback.**
4. **Navigation, layout and data display.**
5. **Charts and dashboard:**
   - chart components, through both routes like every component
   - one installable dashboard block (`registry:block`) that composes them with the core components, added with `npx shadcn add` and shown in the docs
   - an original Glowyx design (§4), within the anti-goals: accessible charts, and nothing heavy pulled in for everyone

   Its design is agreed with the owner before it is planned.
6. **Effects:** the remaining text, background and interactive effects.
7. **Docs completeness:** playground controls on every page, theme customiser, search, landing page polish and guides.
8. **Release prep:**
   - README with screenshots, contributing guide, code of conduct, issue/PR templates, changelog
   - with the owner's go-ahead and npm account, publish `0.1.0`

## 9. Left to the builder

- Build tooling for the package (tsup, tsdown or Vite library mode), as long as the §7 package requirements hold.
- Lint and format tooling (ESLint + Prettier, or Biome).
- How props tables are produced (generated from types, or metadata checked against types). They must not drift from the real types.
- Each component's exact API within the §7 rules, and each effect's exact visuals within the anti-goals.
- Test file layout, helper utilities and docs site internals.
- Whether `registry.json` is generated from component metadata or kept by hand.

## 10. Owner decisions

### Settled
- **Name: Glowyx UI** (`glowyx-ui`), chosen on 2026-12-22. The owner's rule is that the name **must be unique**: no other project may use it.
  - **Why it had to be settled before milestone 1:** this was raised by the design review. The docs site and copy registry go live at milestone 1 on GitHub Pages (`chrisholloway5.github.io/glowyx-ui/r/…`), and users save those URLs in their `components.json`. GitHub redirects a renamed repo page but **not** its Pages site.
  - **Rejected names:**
    - "Glint UI": `gabbygab18/glint-ui` is the same niche, and the npm scope `@glint` belongs to typed-ember's Glint.
    - "Northlight UI": `gyan3000/northlight-ui` is a React library planning the same npm name, and `@northlight/ui` is another UI framework.
  - **Uniqueness check on 2026-12-22:**
    - npm `glowyx` and `glowyx-ui` are unregistered.
    - GitHub has 0 repositories and no user or organisation named Glowyx.
    - A web search found no product or company with the name.
  - **Follow-up:** the owner can reserve the npm name by publishing a `0.0.0` placeholder from their npm account. That also lets npm trusted publishing be configured ahead of 0.1.0.
- **Repository:** `chrisholloway5/glowyx-ui` (renamed from `glint-ui`; GitHub redirects the old URL).
- **Dashboard: settled.** On 2026-12-23 the owner asked for an analytics dashboard in the style of one they had seen, and chose to have it as an installable block after milestone 4. It became milestone 5, and the later milestones moved down one: Effects is 6, Docs completeness 7 and Release prep 8. The block is an original Glowyx design, not a copy of the one shown (§4).
- **Charts and dashboard design: settled.** It was approved on 2026-12-23 on the owner's behalf, as they delegated: [the charts and dashboard design](2026-12-23-glowyx-ui-charts-dashboard-design.md). It covers:
  - four charts, drawn in SVG and HTML with no charting dependency;
  - five chart colour tokens, each at least 3:1 against every surface a chart sits on;
  - the `analytics-dashboard` block.
- **Visual direction: settled.** See the [visual-direction doc](2026-12-22-glowyx-ui-visual-direction.md). On 2026-12-22 the owner chose Signal's colours (cobalt primary; cobalt, coral and sun glows) with Bloom's corners (`--radius: 1rem` and pill buttons). Type and shadows come from Signal: Archivo, with Archivo Expanded for display.

### Still to come
- **npm account and publish go-ahead** (milestone 8).
- **Custom domain** for the docs site (optional; GitHub Pages URL by default).
