# Roadmap

Glowyx UI is a free set of ready-made parts for websites and apps that are built with React: buttons, calendars, charts, whole pages and more. This page says what it has today, what is begun and not finished, what comes in each version, and what each version has brought.

**Out now:** version <!-- sync:version -->0.2.1<!-- /sync:version -->. It is what `npm install glowyx-ui` gives you.

**Begun and not finished:** [what is done and which steps are missing](#started-not-finished).

**All versions:** first those to come, in their order, then those that are out. Each name leads to what is in it.

<!-- sync:versions -->

| Version | Where it stands |
|:---|:---|
| [0.2.2: fixes](#022-fixes) | 5 of 8 points finished |
| [0.3.0: whole templates, sections, fonts and a Figma kit](#030-whole-templates-sections-fonts-and-a-figma-kit) | 9 of 16 points finished |
| [0.4.0: boards, data grids, effects and colour themes](#040-boards-data-grids-effects-and-colour-themes) | planned |
| [0.5.0: maps, networks and 10,000 icons](#050-maps-networks-and-10000-icons) | planned |
| [0.6.0: 2,000 React components](#060-2000-react-components) | planned |
| [0.2.1: fixes](#021-fixes) | **out, the newest** |
| [0.2.0: from 46 components to 416](#020-from-46-components-to-416) | out |
| [0.1.0: the first release](#010-the-first-release) | out |

<!-- /sync:versions -->

## The goals

| | Released | Ready for <!-- sync:next-version -->0.3.0<!-- /sync:next-version --> | With what is being made | Goal | Planned for |
|:---|---:|---:|---:|---:|:---|
| **React components**, with sections and pages to copy | <!-- sync:components-released -->417<!-- /sync:components-released --> | <!-- sync:components-ready -->600<!-- /sync:components-ready --> | 621 | 2,000 or more | 0.6.0 |
| **Whole templates**: a finished website or app to start from | <!-- sync:templates-released -->0<!-- /sync:templates-released --> | <!-- sync:templates-ready -->1<!-- /sync:templates-ready --> | 1 | 10 or more | 0.3.0 |
| **Icons**, each counted once. Every one comes in five styles, so 1,245 icons are 6,225 drawings | <!-- sync:icons-released -->1,245<!-- /sync:icons-released --> | <!-- sync:icons-ready -->1,245<!-- /sync:icons-ready --> | **7,131** | 10,000 or more | 0.5.0 |
| **Fonts** | <!-- sync:fonts-released -->130<!-- /sync:fonts-released --> | <!-- sync:fonts-ready -->532<!-- /sync:fonts-ready --> | 532 | 500 or more | 0.3.0 |
| **CSS variables**: settings for colours, sizes and corners | <!-- sync:variables-released -->636<!-- /sync:variables-released --> | <!-- sync:variables-ready -->660<!-- /sync:variables-ready --> | 644 | 2,000 or more | 0.6.0 |
| **A Figma kit** for designers | none | none | being made | one | 0.3.0 |
| **Themes**: ready-made looks | <!-- sync:themes-released -->1<!-- /sync:themes-released --> | <!-- sync:themes-ready -->1<!-- /sync:themes-ready --> | 1 | 60 or more | 0.6.0 |
| **Hooks**: small helpers for developers | <!-- sync:hooks-released -->102<!-- /sync:hooks-released --> | <!-- sync:hooks-ready -->104<!-- /sync:hooks-ready --> | 104 | 200 or more | no version yet |

- **Released** is what the newest version has.
- **Ready** is that and what is finished for the next version. You can't install the new ones yet. They are counted from time to time, so there can be more by now.
- **With what is being made** also has what is built or drawn on a branch and not checked yet, counted by hand on 26 December 2026. Some of it won't pass, or will be made anew. So far these are 26 components, one template and 5,886 icons.
- Only what somebody can use counts. The same component in another size or colour isn't a new one. The first row is a little higher than the number in the readme, which leaves out the sections and pages.

## Started, not finished

What somebody has begun and what is still missing, step by step. A tick means that the step is finished. Nothing in this part is released yet, and a step that turns up later is added here.

### The first whole template: Software Product

A website for a software product, to change into your own. For 0.3.0. It gathers on [a branch](https://github.com/chrisholloway5/glowyx-ui/tree/t-software-site).

- [x] The front page, the prices, four pages about features, and a page to get in touch.
- [x] A form to sign up that knows which plan somebody chose.
- [x] A readme that says how to make it yours, and what to do before it goes online.
- [ ] **Repairs:** a trial like a stranger's found 32 faults. The worst one stopped the finished website from building.
- [ ] A page with news about the product, and pages for terms and privacy.
- [ ] Pictures of the product instead of placeholders.
- [ ] A second trial outside this repository, from the first command to a website that runs.
- [ ] A page on the docs site with a preview and a download.

After it come the other nine: Portfolio, Accounts and Billing, Agency, Restaurant, Documentation, Admin Panel, Online Shop, AI Chat and Magazine. None of them is begun.

### Fonts: from 130 to more than 500

For 0.3.0.

- [x] 402 new fonts and 34 new pairings, each with its page.
- [x] A second look by somebody who didn't add them: every licence and every address, the letters that each font has, the descriptions and the pairings.
- [x] Bringing them together with the rest of 0.3.0. Every page of the docs stays under its limit of weight.

### Icons: from 1,245 to 10,000

6,000 or more for 0.3.0, all of them for 0.5.0.

- [x] 7,131 icons are drawn, 5,886 of them new, on [a branch](https://github.com/chrisholloway5/glowyx-ui/tree/icons-10000), in the same five styles.
- [ ] A look at every new drawing: is it right, and does it look like one of the set?
- [ ] Search words for all of them, so that people find an icon by what they call it.
- [ ] A docs page that stays quick with that many.
- [ ] The rest up to 10,000.

### The Figma kit

For 0.3.0.

- [x] A script on [a branch](https://github.com/chrisholloway5/glowyx-ui/tree/figma-kit) that reads the components in a browser and writes down their boxes, colours, sizes and variants.
- [x] A plugin that draws the kit from it.
- [ ] A check of every component in Figma itself, light and dark.
- [ ] Publishing it to Figma's Community.
- [ ] A page in the docs that says how to use it.

### Pages with long tables

For 0.2.2.

- [x] Typing beside a table of 1,000 rows took the browser more than a second for each letter. Now it takes less than a thousandth of one.
- [x] Tests that refuse the kind of style rule that caused it.
- [ ] Gradient Text breaks onto a second line in Firefox, as Shimmer Text did.
- [ ] A second look at 249 changed rules, so that nothing looks different by accident.

### Files that prove where they come from

For the next release.

- [x] Every version on npm is signed with where and how it was built.
- [x] A long round of tests with inputs that nobody thought of, every week.
- [ ] The package and its proof as files of each release on GitHub, also for the three that are out.
- [ ] The [OpenSSF Best Practices](https://www.bestpractices.dev/projects/18728) badge: the project is registered, its questions aren't answered yet.

### The rich text editor

For 0.4.0.

- [x] A first version with its docs, on [a branch](https://github.com/chrisholloway5/glowyx-ui/tree/w-t1-014-rich-text-editor). Its own tests pass.
- [ ] A review: nobody but its builder has looked at it.
- [ ] A way to install it without making the library heavier for everybody, because it needs seven more packages.
- [ ] Tests in Firefox and WebKit, and bringing it together with what has changed since.

### What nobody has tried yet

The tests run in Chromium, Firefox and WebKit on a computer. These are still open, and [a report](https://github.com/chrisholloway5/glowyx-ui/issues/new/choose) from somebody who tries one helps:

- [ ] Real phones and tablets, with iOS and with Android.
- [ ] Safari itself, and not only the engine it is made of.
- [ ] Screen readers: NVDA, JAWS, VoiceOver and TalkBack.
- [ ] Installing with pnpm, Yarn and Bun: the docs have the commands, but no test runs them for each version.

## What comes next

Nothing in this part is released yet. A tick means that it is finished and waits for its version. The rest is still to do. There are no dates: a version comes out when it is finished and checked, and until then something can move to another one.

### 0.2.2: fixes

**Goal:** repairs only.

No new components, and an app that uses 0.2.0 or 0.2.1 doesn't have to change.

- [x] **Heatmap:** its cells are always drawn when the names of its columns stand upright, and no letter of the names is cut off.
- [x] **Time Zone Select:** it also opens in a browser that is older than one of the time zones.
- [x] **Very long texts:** one that is pasted or loaded, with thousands of words or signs in a single line, doesn't stop the page.
- [x] **Charts:** they cope with numbers that are extremely small, and with years that no calendar has.
- [x] **Trace Chart:** the time that a step waited no longer counts as its own work.
- [ ] **Speed:** typing, opening a menu and adding a row stay quick on a page with a long table.
- [ ] **Description List:** it has its lines and its spacing without Tailwind CSS too.
- [ ] **Shimmer Text:** several words stay on one line in Firefox.

### 0.3.0: whole templates, sections, fonts and a Figma kit

**Goal:** 750 or more React components, 10 whole templates, 500 or more fonts, 6,000 or more icons, 1,450 or more CSS variables and a Figma kit.

- [ ] **Ten whole templates:** Software Product, Portfolio, Documentation, Agency, Magazine, Restaurant, Accounts and Billing, Admin Panel, Online Shop and AI Chat. Each will be a finished website or app with 5 to 10 pages, to start with one command or to download.
- [ ] **About 150 sections and pages to copy:** for websites, such as menus, prices and questions; for apps, such as sign-in, settings and dashboards; and for shops, such as product, cart and checkout.
- [ ] **A Figma kit,** made from the components themselves: the colours, sizes and corners as variables for light and dark, the text and shadow styles, the icons, and the components with their variants.
- [x] **500 or more fonts,** also for more of the world's scripts, with more pairings that go well together.
- [ ] **6,000 or more icons,** many of them in families, such as files, folders, people and calendars with the marks that apps need.
- [ ] **1,450 or more CSS variables,** to change single components and not only the whole theme.
- [ ] **A smaller stylesheet:** a command that tells Tailwind CSS which components an app uses, so that it loads the styles of those alone.
- [ ] **More components,** among them a carousel, an image gallery and a notification center.
- [x] **Calendars for events:** a month, a week or a few days, with events to move and to stretch.
- [x] **Dates in more ways:** typed as people say them, such as "next friday", together with a time, as free times to book, and as a countdown.
- [x] **Forms:** long ones step by step, rows of fields to add and to sort, a signature, names after an @, units that convert, and how safe a new password is.
- [x] **Chats with an assistant:** the conversation, an answer that grows while it is written, its sources, its thinking, the tools it used, and a choice of models.
- [x] **Shops:** addresses in the form of each country, ways to deliver and to pay, instalments, vouchers and bank transfers.
- [x] **Charts:** radar, radial bars, slopes, overlapping circles, a pyramid and more, and a button that saves a chart as a picture or as a table.
- [x] **Help inside an app:** a search for every page and command, a list of the keyboard shortcuts, a help panel, and a corner that shows what is still running.
- [x] **Movement:** more icons that move, signs that something is loading, and a button that stops everything moving on a page.

<!-- sync:next -->

**Ready so far, and not released yet: 183 more React components, 1 more whole template, 402 more fonts, 24 more CSS variables and 2 more hooks.** Until it is out, `npm install glowyx-ui` gives you 0.2.1.

| In 0.3.0 | In all | New | What they are |
|:---|---:|---:|:---|
| [Components, charts, effects and animated icons](https://glowyx-ui.com/docs/components/) | 580 | 164 | Each with a live preview, its code, its props and accessibility notes |
| The same in every variant, size and state | 27,326 | 7,142 | Every combination that you can ask for with props |
| [Hooks](https://glowyx-ui.com/docs/hooks/) | 104 | 2 | Among the new ones: useEventDrag, useRouterLinks |
| [Sections](https://glowyx-ui.com/docs/blocks/) | 20 | 19 | Parts of a page and whole pages, to copy |
| [Fonts](https://glowyx-ui.com/docs/fonts/) | 586 | 436 | 532 typefaces, and 54 pairings of them |
| [CSS variables to set](https://glowyx-ui.com/docs/variables/) | 660 | 24 | Colours, sizes, corners, shadows and motion, for the whole theme or for one component |

<details>
<summary>The 580 by group</summary>

| Group | In all | New | Among the new ones |
|:---|---:|---:|:---|
| [Forms and inputs](https://glowyx-ui.com/docs/categories/forms/) | 83 | 17 | Message Form, Repeater, Unit Input, Schema Form, Signup Form, Checkbox Tree |
| [Dates and times](https://glowyx-ui.com/docs/categories/dates/) | 37 | 16 | Countdown, Event Calendar, Date Text Input, Date Time Picker, Event Calendar Week, Time Grid |
| [Data display](https://glowyx-ui.com/docs/categories/data-display/) | 48 | 15 | Quote Parts, Person Parts, Barcode, Diff Viewer, Activity Feed, Article Parts |
| [Media](https://glowyx-ui.com/docs/categories/media/) | 30 | 6 | Carousel, Photo Grid, Logo, Image Cover, File Preview, Audio Recorder |
| [Navigation](https://glowyx-ui.com/docs/categories/navigation/) | 39 | 11 | Navigation Menu, Pull to Refresh, Workspace Switcher, Wizard, User Menu, Command Palette |
| [Layout](https://glowyx-ui.com/docs/categories/layout/) | 20 | 3 | Backdrop, Bento Grid, Section Parts |
| [Overlays](https://glowyx-ui.com/docs/categories/overlays/) | 24 | 5 | Tour, Help Panel, Action Sheet, Session Timeout, Responsive Popover |
| [Feedback](https://glowyx-ui.com/docs/categories/feedback/) | 43 | 14 | Notification List, Watermark, Password Strength, Task Tray, Quick Exit, Edit Notice |
| [Charts](https://glowyx-ui.com/docs/categories/charts/) | 68 | 12 | Share Bar, Slope Chart, Chart Export, Drill-Down Bar Chart, Radar Chart, Venn Diagram |
| [Text effects](https://glowyx-ui.com/docs/categories/text-effects/) | 14 | 5 | Outline Text, Text Ring, Media Text, Wave Text, Spoiler Text |
| [Background effects](https://glowyx-ui.com/docs/categories/background-effects/) | 8 | 2 | Pause Motion, Media Backdrop |
| [Interactive effects](https://glowyx-ui.com/docs/categories/interactive-effects/) | 28 | 5 | Preview List, Scroll Stage, Floating Reactions, Sticky Cards, Curtain Reveal |
| [Animated icons](https://glowyx-ui.com/docs/categories/icons/) | 33 | 13 | Level Icons, Cart Fill Icon, Animated Alerts, Animated Arrows, Animated Actions, Cloud State Icon |
| [Chat and AI](https://glowyx-ui.com/docs/categories/ai/) | 37 | 15 | Tool Call, Attachment, Agent Question, Reasoning, Chat Notice, Agent Screen |
| [Commerce](https://glowyx-ui.com/docs/categories/commerce/) | 48 | 16 | Cart, Voucher, Product Grid, Product Filters, Size Guide, Review Form |
| [Typography](https://glowyx-ui.com/docs/categories/typography/) | 20 | 9 | Prose, Blockquote, Text, Heading, Icon Text, Inline Code |

</details>

<!-- /sync:next -->

### 0.4.0: boards, data grids, effects and colour themes

**Goal:** 1,050 or more React components, 14 whole templates, 8,000 or more icons, 1,600 or more CSS variables and 12 themes.

- [ ] **Four more whole templates:** Event, Course, Help Desk and Project Tool.
- [ ] **About 180 more sections and pages:** front pages for different trades, dashboards for money, sales, people and projects, mail and chat apps, and pages for tickets and bookings.
- [ ] **About 100 components** for tables, boards, maps, files and texts, among them a data grid, a kanban, a tree view, a file tree, a street map, a tour and a rich text editor.
- [ ] **More charts,** among them a scatter chart, a gauge, a treemap, a histogram and a sankey chart.
- [ ] **About 30 effects,** among them sparkles, confetti, parallax and a globe.
- [ ] **Eleven colour themes** beside the default one, and a small panel in which people choose one.

### 0.5.0: maps, networks and 10,000 icons

**Goal:** 1,550 or more React components, 10,000 or more icons, 1,900 or more CSS variables and 40 or more themes.

- [ ] **All 10,000 icons.**
- [ ] **About 150 more sections for websites,** for many trades and in more shapes.
- [ ] **About 200 components** for work, travel, health and money, among them a terminal, an org chart, an emoji picker, a seating plan and a drawing pad.
- [ ] **About 20 charts,** among them a network graph, a region map, a sunburst chart and a word cloud.
- [ ] **About 65 effects** for text, scrolling and backgrounds, and about 30 sets of icons that move.
- [ ] **About 30 themes,** and a builder that makes one from a few choices.

### 0.6.0: 2,000 React components

**Goal:** 2,000 or more React components, 2,000 or more CSS variables and 60 or more themes.

- [ ] **About 270 sections and pages for apps and shops,** such as dashboards for single trades, tills, bookings and marketplaces.
- [ ] **About 180 components** for media, games and single trades, among them a pivot table, an image editor, a video recorder, a crossword and a boarding pass.
- [ ] **About 25 charts,** among them a stock chart, a family tree, a tournament bracket and a flame graph.
- [ ] **About 30 effects,** and about 30 sets of icons that move.

### Without a version yet

- [ ] **200 or more hooks.**
- [ ] **A listing in the shadcn registry directory,** so that the shadcn CLI finds the components without their full address.

### Something missing?

Is there something that isn't on this page? [Open a component request](https://github.com/chrisholloway5/glowyx-ui/issues/new?template=component_request.yml), or 👍 it if somebody already has.

## What is out

The [changelog](packages/ui/CHANGELOG.md) has every detail, and the [Component Catalogue](https://github.com/chrisholloway5/glowyx-ui/wiki/Component-Catalogue) names every component.

### 0.2.1: fixes

No new components, and an app that uses 0.2.0 doesn't have to change.

- **[Live Chart](https://glowyx-ui.com/docs/components/live-chart/):** the tooltip stays on the row under the pointer when new rows come, and when you come back from another tab.
- **[Chart Zoom](https://glowyx-ui.com/docs/components/chart-zoom/):** the tooltip and the marked row or line stay under the mouse while the chart zooms. The keys `+`, `-` and `0` zoom round the row under the mouse.
- **[Bump Chart](https://glowyx-ui.com/docs/components/bump-chart/):** the right line comes forward when the mouse goes quickly between the plot and the legend, or follows the arrow keys.
- **Charts whose rows change:** a step with an arrow key, and a click that pins the tooltip, hold when new rows come in the same moment.
- **[Floating Card](https://glowyx-ui.com/docs/components/floating-card/):** Escape closes only the card, not the dialog it stands in.
- **[Expanding Panels](https://glowyx-ui.com/docs/components/expanding-panels/), [Flip Card](https://glowyx-ui.com/docs/components/flip-card/) and [Sidebar](https://glowyx-ui.com/docs/components/sidebar/):** they follow the mouse also when it comes or goes just as they change.
- **[Checkbox](https://glowyx-ui.com/docs/components/checkbox/) and [Radio Group](https://glowyx-ui.com/docs/components/radio-group/):** in a line of text, a box or a button stays where it is when it is chosen.
- **[Wheel Picker](https://glowyx-ui.com/docs/components/wheel-picker/), with its Date Wheel and Time Wheel:** the wheel rolls on when the next key comes just as it arrives, and goes back to its row when the other arrow key follows at once.
- **[Checkout Section](https://glowyx-ui.com/docs/components/checkout-section/):** the first step of a checkout is open from the start, also when the steps are components of your own.
- **[List Detail](https://glowyx-ui.com/docs/components/list-detail/) and `ScrollBox`:** they find the place where you were also when they close right after a scroll.
- **[Animated List](https://glowyx-ui.com/docs/components/animated-list/):** what you read stays where it is when a row comes or goes above it while others still move.
- **[Magnetic](https://glowyx-ui.com/docs/components/magnetic/):** its light stays off the words around it while the button springs into place.

### 0.2.0: from 46 components to 416

| In 0.2.0 | In all | New | What they are |
|:---|---:|---:|:---|
| [Components, charts, effects and animated icons](https://glowyx-ui.com/docs/components/) | 416 | 370 | Each with a live preview, its code, its props and accessibility notes |
| The same in every variant, size and state | 20,184 |  | Every combination that you can ask for with props |
| [Icons](https://glowyx-ui.com/docs/icons/) | 1,245 | 1,245 | Each in 5 styles: outline, thin, bold, solid and duotone |
| [Hooks](https://glowyx-ui.com/docs/hooks/) | 102 | 99 | Among the new ones: [useCopy](https://glowyx-ui.com/docs/hooks/use-copy/), [useHotkey](https://glowyx-ui.com/docs/hooks/use-hotkey/), [useMediaQuery](https://glowyx-ui.com/docs/hooks/use-media-query/), [useUndo](https://glowyx-ui.com/docs/hooks/use-undo/) |
| [Theme presets](https://glowyx-ui.com/docs/themes/#presets) | 10 | 10 | One trait at a time, such as the corners, over any theme |
| [Theme modes](https://glowyx-ui.com/docs/themes/#modes) | 2 | 2 | Each a class that goes over any theme |
| [Fonts](https://glowyx-ui.com/docs/fonts/) | 150 | 150 | 130 typefaces, and 20 pairings of them |
| [Ready-made styles](https://glowyx-ui.com/docs/themes/) | 152 | 152 | 48 [shadows](https://glowyx-ui.com/docs/themes/effect-shadows/), 72 [gradients](https://glowyx-ui.com/docs/themes/effect-gradients/), 12 [frosted surfaces](https://glowyx-ui.com/docs/themes/effect-glass/), 14 [edges](https://glowyx-ui.com/docs/themes/effect-lines/) and 6 [dividers](https://glowyx-ui.com/docs/themes/effect-lines/) |
| [CSS variables to set](https://glowyx-ui.com/docs/variables/) | 636 |  | Colours, sizes, corners, shadows and motion, for the whole theme or for one component |

<details>
<summary>The 416 by group</summary>

| Group | In all | New | Among the new ones |
|:---|---:|---:|:---|
| [Forms and inputs](https://glowyx-ui.com/docs/categories/forms/) | 66 | 51 | [Multi Select](https://glowyx-ui.com/docs/components/multi-select/), [File Upload](https://glowyx-ui.com/docs/components/file-upload/), [Color Picker](https://glowyx-ui.com/docs/components/color-picker/), [Rating](https://glowyx-ui.com/docs/components/rating/), [Listbox](https://glowyx-ui.com/docs/components/listbox/), [Copy Button](https://glowyx-ui.com/docs/components/copy-button/) |
| [Dates and times](https://glowyx-ui.com/docs/categories/dates/) | 21 | 21 | [Calendar](https://glowyx-ui.com/docs/components/calendar/), [Date Picker](https://glowyx-ui.com/docs/components/date-picker/), [Date Range Picker](https://glowyx-ui.com/docs/components/date-range-picker/), [Date Field](https://glowyx-ui.com/docs/components/date-field/), [Time Picker](https://glowyx-ui.com/docs/components/time-picker/), [Year Calendar](https://glowyx-ui.com/docs/components/year-calendar/) |
| [Data display](https://glowyx-ui.com/docs/categories/data-display/) | 33 | 28 | [Virtual List](https://glowyx-ui.com/docs/components/virtual-list/), [Sortable List](https://glowyx-ui.com/docs/components/sortable-list/), [Timeline](https://glowyx-ui.com/docs/components/timeline/), [Code Block](https://glowyx-ui.com/docs/components/code-block/), [Tag](https://glowyx-ui.com/docs/components/tag/), [Stat](https://glowyx-ui.com/docs/components/stat/) |
| [Media](https://glowyx-ui.com/docs/categories/media/) | 24 | 24 | [Image](https://glowyx-ui.com/docs/components/image/), [Lightbox](https://glowyx-ui.com/docs/components/lightbox/), [Image Cropper](https://glowyx-ui.com/docs/components/image-cropper/), [Image Compare](https://glowyx-ui.com/docs/components/image-compare/), [Video Player](https://glowyx-ui.com/docs/components/video-player/), [Audio Player](https://glowyx-ui.com/docs/components/audio-player/) |
| [Navigation](https://glowyx-ui.com/docs/categories/navigation/) | 28 | 23 | [Navbar](https://glowyx-ui.com/docs/components/navbar/), [Sidebar](https://glowyx-ui.com/docs/components/sidebar/), [Stepper](https://glowyx-ui.com/docs/components/stepper/), [Command](https://glowyx-ui.com/docs/components/command/), [Toolbar](https://glowyx-ui.com/docs/components/toolbar/), [Nav List](https://glowyx-ui.com/docs/components/nav-list/) |
| [Layout](https://glowyx-ui.com/docs/categories/layout/) | 17 | 15 | [Stack](https://glowyx-ui.com/docs/components/stack/), [Grid](https://glowyx-ui.com/docs/components/grid/), [Container](https://glowyx-ui.com/docs/components/container/), [Resizable Panels](https://glowyx-ui.com/docs/components/resizable-panels/), [List and Detail](https://glowyx-ui.com/docs/components/list-detail/), [Overflow List](https://glowyx-ui.com/docs/components/overflow-list/) |
| [Overlays](https://glowyx-ui.com/docs/categories/overlays/) | 19 | 11 | [Hover Card](https://glowyx-ui.com/docs/components/hover-card/), [Drawer Layout](https://glowyx-ui.com/docs/components/drawer-layout/), [Confirm](https://glowyx-ui.com/docs/components/confirm/), [Speed Dial](https://glowyx-ui.com/docs/components/speed-dial/), [Bottom Sheet](https://glowyx-ui.com/docs/components/bottom-sheet/), [Dialog Layout](https://glowyx-ui.com/docs/components/dialog-layout/) |
| [Feedback](https://glowyx-ui.com/docs/categories/feedback/) | 29 | 24 | [Banner](https://glowyx-ui.com/docs/components/banner/), [Empty State](https://glowyx-ui.com/docs/components/empty-state/), [Cookie Consent](https://glowyx-ui.com/docs/components/cookie-consent/), [Callout](https://glowyx-ui.com/docs/components/callout/), [Skeleton Layouts](https://glowyx-ui.com/docs/components/skeleton-layouts/), [Circular Progress](https://glowyx-ui.com/docs/components/circular-progress/) |
| [Charts](https://glowyx-ui.com/docs/categories/charts/) | 56 | 52 | [Area Chart](https://glowyx-ui.com/docs/components/area-chart/), [Heatmap](https://glowyx-ui.com/docs/components/heatmap/), [Candlestick Chart](https://glowyx-ui.com/docs/components/candlestick-chart/), [Funnel Chart](https://glowyx-ui.com/docs/components/funnel-chart/), [Chart Frame](https://glowyx-ui.com/docs/components/chart-frame/), [Chart Group](https://glowyx-ui.com/docs/components/chart-group/) |
| [Text effects](https://glowyx-ui.com/docs/categories/text-effects/) | 9 | 8 | [Text Highlight](https://glowyx-ui.com/docs/components/text-highlight/), [Count Up](https://glowyx-ui.com/docs/components/count-up/), [Blur Text](https://glowyx-ui.com/docs/components/blur-text/), [Split Text](https://glowyx-ui.com/docs/components/split-text/), [Typewriter](https://glowyx-ui.com/docs/components/typewriter/), [Shimmer Text](https://glowyx-ui.com/docs/components/shimmer-text/) |
| [Background effects](https://glowyx-ui.com/docs/categories/background-effects/) | 6 | 5 | [Seeded Art](https://glowyx-ui.com/docs/components/seeded-art/), [Beams](https://glowyx-ui.com/docs/components/beams/), [Waves](https://glowyx-ui.com/docs/components/waves/), [Particles](https://glowyx-ui.com/docs/components/particles/), [Grid Pattern](https://glowyx-ui.com/docs/components/grid-pattern/) |
| [Interactive effects](https://glowyx-ui.com/docs/categories/interactive-effects/) | 23 | 23 | [Spotlight Card](https://glowyx-ui.com/docs/components/spotlight-card/), [Tilt Card](https://glowyx-ui.com/docs/components/tilt-card/), [Border Beam](https://glowyx-ui.com/docs/components/border-beam/), [Marquee](https://glowyx-ui.com/docs/components/marquee/), [Dock](https://glowyx-ui.com/docs/components/dock/), [Magnetic](https://glowyx-ui.com/docs/components/magnetic/) |
| [Animated icons](https://glowyx-ui.com/docs/categories/icons/) | 20 | 20 | [Menu Close Icon](https://glowyx-ui.com/docs/components/menu-close-icon/), [Copy Check Icon](https://glowyx-ui.com/docs/components/copy-check-icon/), [Theme Icon](https://glowyx-ui.com/docs/components/theme-icon/), [Play Pause Icon](https://glowyx-ui.com/docs/components/play-pause-icon/), [Favourite Icons](https://glowyx-ui.com/docs/components/favorite-icons/), [Chevron Toggle Icon](https://glowyx-ui.com/docs/components/chevron-toggle-icon/) |
| [Chat and AI](https://glowyx-ui.com/docs/categories/ai/) | 22 | 22 | [Message](https://glowyx-ui.com/docs/components/message/), [Prompt Input](https://glowyx-ui.com/docs/components/prompt-input/), [Prompt Commands](https://glowyx-ui.com/docs/components/prompt-commands/), [Conversation List](https://glowyx-ui.com/docs/components/conversation-list/), [Agent Plan](https://glowyx-ui.com/docs/components/agent-plan/), [Tool Approval](https://glowyx-ui.com/docs/components/tool-approval/) |
| [Commerce](https://glowyx-ui.com/docs/categories/commerce/) | 32 | 32 | [Product Card](https://glowyx-ui.com/docs/components/product-card/), [Price](https://glowyx-ui.com/docs/components/price/), [Variant Picker](https://glowyx-ui.com/docs/components/variant-picker/), [Cart Line](https://glowyx-ui.com/docs/components/cart-line/), [Order Summary](https://glowyx-ui.com/docs/components/order-summary/), [Delivery Tracker](https://glowyx-ui.com/docs/components/delivery-tracker/) |
| [Typography](https://glowyx-ui.com/docs/categories/typography/) | 11 | 11 | [Link](https://glowyx-ui.com/docs/components/link/), [List](https://glowyx-ui.com/docs/components/list/), [Truncate](https://glowyx-ui.com/docs/components/truncate/), [Fit Text](https://glowyx-ui.com/docs/components/fit-text/), [Drop Cap](https://glowyx-ui.com/docs/components/drop-cap/), [Pull Quote](https://glowyx-ui.com/docs/components/pull-quote/) |

</details>

#### New docs

The [docs](https://glowyx-ui.com/) are built anew:

- **Playgrounds:** the page of every component that has something to set opens on a live panel. Change its props and copy the code.
- **A theme maker:** [one colour makes a whole theme](https://glowyx-ui.com/theme/), for light and dark mode, with its contrast checked. Copy it as CSS.
- **Search:** over components, hooks, icons, fonts, themes, templates and guides.
- **Guides:** to [Next.js](https://glowyx-ui.com/docs/nextjs/), [Vite](https://glowyx-ui.com/docs/vite/), [theming](https://glowyx-ui.com/docs/theming/), [dark mode](https://glowyx-ui.com/docs/dark-mode/), [motion](https://glowyx-ui.com/docs/motion/), [accessibility](https://glowyx-ui.com/docs/accessibility/), [right to left](https://glowyx-ui.com/docs/right-to-left/) and more.
- **Galleries:** all [icons](https://glowyx-ui.com/docs/icons/) and all [fonts](https://glowyx-ui.com/docs/fonts/), to search, try and copy.

### 0.1.0: the first release

46 components, on npm and as source you copy with the shadcn CLI:

- **40 core components:** forms and inputs, data display, overlays and feedback, navigation and layout.
- **4 charts:** Line Chart, Bar Chart, Donut Chart and Sparkline.
- **2 animated effects:** Aurora and Gradient Text.

With them come a theme in CSS variables, for light and dark mode, and [docs](https://glowyx-ui.com/) with a live preview, the props and accessibility notes for every component.

The copy registry also has the [Analytics dashboard](https://glowyx-ui.com/docs/blocks/analytics-dashboard/), a whole page built from the components.
