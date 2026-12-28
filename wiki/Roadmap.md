<!-- Written by `npm run sync` from ROADMAP.md. Don't edit it. -->

# Roadmap

Glowyx UI is a set of ready-made parts for websites and apps that are built with React: buttons, calendars, charts, whole pages and more. It is free for non-commercial use, and [a licence for commercial use](https://glowyx-ui.com/docs/pricing/) can be bought. This page says what is finished, what is begun and which steps it lacks, and what comes in each version, piece by piece.

**Out now:** version 1.0.1. It is what `npm install glowyx-ui` gives you.

**On this page:**

1. [The goals](#the-goals): how far each one is, in numbers.
2. [Finished and waiting](#finished-and-waiting): what is done and comes with the next version.
3. [Started, not finished](#started-not-finished): all work that is begun, with the steps that are done and those that are missing, the faults we know, and what nobody has tried.
4. [What comes next](#what-comes-next): for each version its pieces by name, the steps, and what it still needs before it can go out.
5. [What is out](#what-is-out): what each version has brought.

The versions to come have new numbers since 27 December 2026: 0.3.1 became 1.0.1, 0.4.0 became 1.1.0, 0.5.0 became 1.2.0, and 0.6.0 became 1.3.0. What is in them stayed the same.

A tick means finished and checked. There are no dates: a version comes out when it is finished. Until then a planned piece can still change, get another name, move to another version or fall away.

**All versions:** first those to come, in their order, then those that are out. Each name leads to what is in it.

| Version | Where it stands | Its pieces by name |
|:---|:---|:---|
| [1.1.0: tables, plans over time, maps and settings for the whole app](#110-tables-plans-over-time-maps-and-settings-for-the-whole-app) | planned | 130 to come |
| [1.2.0: documents, forms, networks and phones](#120-documents-forms-networks-and-phones) | planned | 119 to come |
| [1.3.0: media, shops, workflows and dashboards](#130-media-shops-workflows-and-dashboards) | planned | 120 to come |
| [1.0.1: from 669 components to 733](#101-from-669-components-to-733) | **out, the newest** |  |
| [0.3.0: from 416 components to 669](#030-from-416-components-to-669) | out |  |
| [0.2.2: fixes](#022-fixes) | out |  |
| [0.2.1: fixes](#021-fixes) | out |  |
| [0.2.0: from 46 components to 416](#020-from-46-components-to-416) | out |  |
| [0.1.0: the first release](#010-the-first-release) | out |  |

## The goals

| | Released | Finished for 1.1.0 | Being made | Together | Goal | Version | Finished in all |
|:---|---:|---:|---:|---:|---:|:---|:---|
| **React components**, with sections and pages to copy | 893 | 0 | 0 | **893** | 1,200 or more | 1.3.0 | 74 % `■■■■■■■□□□` |
| **Whole templates**: a finished website or app to start from | 10 | 0 | 0 | **10** | 20 or more | 1.3.0 | 50 % `■■■■■□□□□□` |
| **Icons**, each counted once, though every one comes in five styles | 7,085 | 0 | 0 | **7,085** | 10,000 or more | 1.3.0 | 70 % `■■■■■■■□□□` |
| **Fonts**, without the pairings | 532 | 0 | 0 | **532** | 600 or more | 1.3.0 | 88 % `■■■■■■■■□□` |
| **CSS variables**: settings for colours, sizes and corners | 1,269 | 0 | 0 | **1,269** | 1,600 or more | 1.3.0 | 79 % `■■■■■■■□□□` |
| **A Figma kit** for designers | 0 | 0 | +1 | **1** | 1 | 1.1.0 | 0 % `▨▨▨▨▨▨▨▨▨▨` |
| **Themes**: ready-made looks | 37 | 0 | 0 | **37** | 48 or more | 1.3.0 | 77 % `■■■■■■■□□□` |

**Hooks have no number to reach.** There are [plenty already](https://glowyx-ui.com/docs/hooks/), and a new one comes only when it does a job that many apps have and that the browser or a hook of ours doesn't do already.

**The goals are smaller since 27 December 2026.** They were 6,000 React components, 30 templates, 30,000 icons, 1,500 fonts, 6,000 CSS variables and 180 themes. Nobody needs that many, and we couldn't have built, tested and looked at them twice. Now each version is to bring about a hundred React components, a few more than the 76 of 1.0.1, and only ones that we expect people to use:

| | 1.0.1, out | 1.1.0 | 1.2.0 | 1.3.0 |
|:---|---:|---:|---:|---:|
| React components | 893 | 1,000 | 1,100 | 1,200 |
| Whole templates | 10 | 13 | 16 | 20 |
| Icons | 7,085 | 8,000 | 9,000 | 10,000 |
| Fonts | 532 | 550 | 575 | 600 |
| CSS variables | 1,269 | 1,400 | 1,500 | 1,600 |
| Themes | 37 | 38 | 43 | 48 |

The React components by group:

| Group | Released | Finished for 1.1.0 | Planned for a version | Together | Ideas without a version |
|:---|---:|---:|---:|---:|---:|
| Forms and inputs | 101 | 0 | +31 | **132** | 152 |
| Dates and times | 46 | 0 | +16 | **62** | 27 |
| Data display | 89 | 0 | +45 | **134** | 189 |
| Media | 36 | 0 | +21 | **57** | 68 |
| Navigation | 46 | 0 | +7 | **53** | 28 |
| Layout | 23 | 0 | +10 | **33** | 11 |
| Overlays | 30 | 0 | +14 | **44** | 25 |
| Feedback | 52 | 0 | +19 | **71** | 36 |
| Chat and AI | 45 | 0 | +25 | **70** | 24 |
| Commerce | 62 | 0 | +6 | **68** | 43 |
| Typography | 24 | 0 | +6 | **30** | 26 |
| Tools for themes | 0 | 0 | +6 | **6** | 11 |
| Charts | 81 | 0 | +25 | **106** | 101 |
| Text effects | 16 | 0 | +5 | **21** | 30 |
| Background effects | 9 | 0 | +8 | **17** | 55 |
| Interactive effects | 35 | 0 | +9 | **44** | 87 |
| Animated icons | 38 | 0 | +4 | **42** | 120 |
| Sections and pages for websites | 87 | 0 | +15 | **102** | 426 |
| Sections and pages for apps | 53 | 0 | +43 | **96** | 376 |
| Sections and pages for shops and bookings | 20 | 0 | +11 | **31** | 110 |
| **Together** | 893 | 0 | +326 | **1,219** | 1,945 |

- **Released** is what the newest version has.
- **Finished for 1.1.0** is new and checked, and waits for that version. You can't install it yet.
- **Being made** is begun, built or drawn, and not checked. Some of it won't pass, or will be made anew. [Which steps it lacks](#started-not-finished) stands below.
- **Together** in the goals is all three.
- **Finished in all** holds what is released or finished against the goal. Each full square is a tenth of it, and each striped one a tenth that is being made.
- **Planned for a version** has a name and a place in [1.1.0](https://github.com/chrisholloway5/glowyx-ui/blob/main/docs/roadmap/1.1.0.md), [1.2.0](https://github.com/chrisholloway5/glowyx-ui/blob/main/docs/roadmap/1.2.0.md) or [1.3.0](https://github.com/chrisholloway5/glowyx-ui/blob/main/docs/roadmap/1.3.0.md).
- **Ideas without a version** have a name only. [The page on the ideas](https://github.com/chrisholloway5/glowyx-ui/blob/main/docs/roadmap/later.md) says of all 1,983 what they are. Nobody has promised them: one gets a version when enough people have a use for it.
- A component counts once: the same one in another size or colour isn't a new one, and neither is a helper that only other components use. The first row is a little higher than the number in the readme, which leaves out the sections and pages.
- An icon counts once too, not once for each of its five styles. Pairings, which are fonts that go well together, don't count as fonts.
- A script counts all of this from the files, each time something is finished, and this page is brought up to date with it. What is being made was last counted on 26 December 2026.

### More than components

A library gets better by other things too, and these help more people than another hundred components. We never fill a number with near copies.

| | Out now | 1.1.0 | 1.2.0 | 1.3.0 |
|:---|---:|---:|---:|---:|
| **Which one do I take?** A page for each job, such as "choose one of many", with the components for it side by side | 0 | 10 | 20 | 30 |
| **Recipes** that join several components to something real, such as an upload that can pause | 0 | 10 | 20 | 30 |
| **Illustrations** for empty pages, errors and first steps, in the colours of your theme | 19 | 25 | 35 | 50 |
| **Patterns and backdrops** to use without JavaScript | 0 | 10 | 20 | 30 |
| **Whole e-mails,** such as a receipt, an invitation and a new password | 0 | 0 | 3 | 6 |
| **Languages** for all words of the components, each read by somebody who speaks it | 1 | 1 | 2 | 3 |
| **Helpers for your own tests,** such as one that picks a date in our calendar | 0 | 5 | 10 | 15 |
| **Sets of example data:** people, goods, orders, messages and figures | 0 | 3 | 6 | 10 |
| **Starter apps,** each for another framework | 1 | 1 | 2 | 3 |

And these, which are there once:

- [ ] For 1.1.0: a command that says whether a component you copied has been mended since, and shows what changed.
- [ ] For 1.1.0: the whole catalogue as data, with the props, variables and examples of every component in one file, for editors and other tools.
- [ ] For 1.1.0: one provider that gives all components their words, so that a language is set in a single place.
- [ ] For 1.1.0: the English of the whole templates read through once more, as that of the docs has been.
- [ ] For 1.2.0: themes from and into the common file format for design tokens.
- [ ] For 1.2.0: the docs of a version as one file to take along.
- [ ] For 1.3.0: pictures of every component before and after a change, so that we see when a look moves by mistake.

### What large companies need

Glowyx UI should be good enough for the most demanding teams: a bank, a hospital, a town hall, a factory with ten thousand screens a day. They need more than many components. A step without a tick isn't there yet, however it sounds.

**Heavy work with a lot of data:**

- [x] A data grid for 100,000 rows and more, with fixed columns, ranges of cells, editing, and copying to and from a spreadsheet: Data Grid, in 1.0.1.
- [ ] For 1.1.0: rows in it that the server sends part by part, groups of rows, and undo for rows that were added or deleted.
- [ ] For 1.1.0: plans over time, with Gantt beside the Resource Scheduler and the boards, by mouse, touch and keyboard.
- [x] A trial run before a change to many records, and afterwards a list of what went through and what didn't: Dry Run and Bulk Result, in 1.0.1.
- [ ] For 1.2.0: a pivot table, a form builder, and panels for the document viewer.
- [ ] For 1.3.0: a canvas for workflows, and dashboards that people arrange themselves.
- [ ] Without a version: a sheet with formulas, and an import that finds the mistakes in ten thousand rows before anything is saved.
- [ ] With each version from 1.1.0 on: how fast it is, measured the same way every time and written down in the docs. What got slower is mended before the version goes out.

**Many companies, roles and rules in one app:**

- [ ] For 1.1.0: screens for sign-in through the company, roles with a table of rights, and somebody who acts for somebody else, with a clear sign of it.
- [x] A log of who did what, and approvals by two people: Log Viewer, Audit Entry, Approval Chain and Two Person Release, in 1.0.1.
- [ ] Without a version: people and groups from the company's directory, reviews of who still needs access, and how long data is kept.
- [x] What happens when two people change the same thing: who is on this record, what the other one changed, and which of the two stays. Record Viewers, Field in Use, Changed Since Last Visit and Save Clash, in 1.0.1.
- [x] Names for all of these pieces, and for what else such apps need: 210 pieces, found by going through twenty kinds of them screen by screen.

**Whole templates for companies,** all of them in Pro: Customer Management, Help Desk, and Identity and Access [for 1.1.0](https://github.com/chrisholloway5/glowyx-ui/blob/main/docs/roadmap/1.1.0.md#whole-templates). Staff Portal, System Monitoring and Project Tool [for 1.2.0](https://github.com/chrisholloway5/glowyx-ui/blob/main/docs/roadmap/1.2.0.md#whole-templates). Warehouse [for 1.3.0](https://github.com/chrisholloway5/glowyx-ui/blob/main/docs/roadmap/1.3.0.md#whole-templates). Each has sample data and shows where your server comes in.

**Proof that a buyer can check:**

- [x] Signed packages that show from which commit they were built.
- [x] No tracking, and nothing is sent by itself.
- [x] A guide to a Content Security Policy.
- [ ] For 1.1.0: every component tried in a browser under a strict policy, and a list of those that need an exception.
- [ ] For 1.1.0: a list of everything that is in the package, with its licences, in a common format (an SBOM), beside each release.
- [ ] For 1.1.0: the licences of all icons and fonts in the same list, not only those of code.
- [ ] For 1.1.0: a page with ready answers to the usual questions about security, so that a buyer needn't write to us for them.
- [ ] For 1.1.0: a table of the versions of React, Next.js, TypeScript and the browsers that each release was tried with, and how much of the code the tests reach.
- [ ] For 1.1.0: a plan for the next twelve months that also says what we won't do.
- [ ] Before 1.2.0: [trials with real screen readers and phones](#without-a-version-yet). Without them, the next step is worth little.
- [ ] For 1.2.0: a report on accessibility for each criterion of WCAG 2.2, in the form that public bodies ask for: EN 301 549 in Europe, Section 508 in the United States. It says what we tested and how, what we didn't, and what is left to your app.
- [ ] For 1.2.0: warnings about weaknesses in a form that a machine can read.

**Calm for years:**

- [ ] For 1.1.0: what may change in which version, and how long an old name goes on working.
- [ ] For 1.1.0: when a name or a prop changes, a command that changes it in your code.
- [ ] For 1.2.0: two versions on one page, for companies whose app is built by several teams, tried in a browser.
- [ ] For 1.2.0: a guide to installing it without the internet, or from a company's own registry.
- [ ] For 1.0: which versions get fixes, and for how long. We promise it only when we can keep it.

**Every brand and every country:**

- [ ] For 1.1.0: three densities for the whole app, from roomy to compact, for people who work in it all day.
- [ ] For 1.2.0: several brands in one app, each with its own theme, and their contrast checked.
- [ ] For 1.2.0: a theme with very strong contrast.
- [ ] For 1.3.0: calendars other than the Gregorian one, such as the Islamic, the Buddhist and the Japanese.

### More ways to use it

We went through about sixty kits for the web and for phones, and asked what people get there and not here. Of single components little was left: seventeen for the web, which have a name now, and the pieces under [iPhone and iPad](#iphone-and-ipad). The larger ideas are worth more. We take over ideas, never a design, a name or code.

**For every look:**

- [ ] For 1.1.0: families of colours, each in twelve steps, and each step with a job, such as a quiet background, a border, a button or text on top of it. By day and by night, solid and see-through.
- [ ] For 1.2.0: the same colours stronger on screens that can show them.
- [ ] For 1.2.0: the look for pages without React: classes for plain HTML, such as buttons, fields, cards and tables.
- [ ] For 1.2.0: every component without its look, for teams that bring their own. The keys, the focus and the names for a screen reader stay.
- [ ] For 1.2.0: a theme that is changed in Figma arrives in your code by itself, as a change for you to look at.

**For every app:**

- [ ] For 1.1.0: sizes, words and other props set once for the whole app or a part of it.
- [ ] For 1.1.0: each inner part of a component can be reached with props and classes of your own, and its page in the docs shows which part is which when you point at it.
- [ ] For 1.1.0: switches that turn on a coming change early, for one part of an app or for all of it, so that a new version brings no surprise.
- [ ] For 1.2.0: charts as pictures that a server makes, for e-mails and reports.
- [ ] For 1.2.0: one small interface between your server and our tables, forms and pages, with ready ones for the usual kinds of servers. With it come undo after saving, rights, changes that others make at the same time, and a list of what was deleted.
- [ ] For 1.2.0: a command that looks at a sample of your data and writes the first table, form and page for it, as code for you to change.
- [ ] For 1.2.0: every component tried inside a frame, in a shadow root and in a second window.
- [ ] For 1.3.0: a board on our website on which you put our screens together into an app, look at it on your phone, and take the code along.

**For everybody who learns it:**

- [ ] For 1.1.0: a hundred short answers to "How do I …?".
- [ ] For 1.1.0: guides to Storybook, Vitest and Jest.
- [ ] For 1.1.0: how far each component was tested, on its own page: by scripts, by keys, with a screen reader and on a real phone, each with its date.
- [ ] For 1.1.0: a guide to words: errors, buttons and empty pages in plain English.
- [ ] For 1.2.0: what each component does, step by step and with the expected result, taken from our tests, and a button that plays the steps on the page. The forty that are used most come first.
- [ ] For 1.2.0: guides to charts: which one answers which question, and how scales and colours mislead.
- [ ] For 1.2.0: rules for your linter that find a missing name or an old prop while you type.
- [ ] For 1.3.0: a page with what others have built for it, and a start for an extension of your own.

### iPhone and iPad

The components work in Safari's engine and on a screen as small as a phone's, and tests try both with every change. That isn't enough to feel at home on an iPhone, and nobody has tried them on a real one yet.

**On the web, in Safari and from the home screen:**

- [ ] For 1.1.0: Pocket, a theme for phones, with large titles, rounded groups and see-through bars. The look is our own, with the font of the device.
- [ ] For 1.2.0: eleven more components, such as a title that moves into the bar while one scrolls, a lock with a code, a strip of tools over the keyboard, and a pill that shows what runs now. Action sheets, wheels to turn, swipes on rows, tabs at the foot and sheets that stop at several heights are there already.
- [ ] For 1.1.0: a trial on a real iPhone and a real iPad: with VoiceOver, with the largest text, with the keyboard over a field, and with a swipe from the edge.
- [ ] For 1.1.0: a guide to an app on the home screen: its icon, the first picture, the bar at the top, the room around the notch, and work without a network.
- [ ] Without a version: more whole screens for phones, such as a player, a calendar, tickets and cards, and a layout for phones that fold.
- [ ] Without a version: a whole template of an app for phones, Trip Companion: a journey with friends in fourteen pages, with the plan, a map, tickets and shared costs, also without a network.

**In apps from the App Store:**

- [ ] For 1.2.0: a starter that puts an app with our components into the App Store, tried in the iPhone simulator.
- [x] The thirty components for a trial with React Native are chosen, in the order in which they are tried: Button, Text, Input and Field come first.
- [ ] For 1.2.0: that trial, in a package of its own, with the same names, props and themes as here. Every component is built and tested on an iPhone simulator.
- [ ] After the trial we decide how many follow, and the number stands here.

## Finished and waiting

Checked, and brought together on [a branch of its own](https://github.com/chrisholloway5/glowyx-ui/tree/pieces). `npm install glowyx-ui` doesn't have it yet.

## Started, not finished

| What | For | Steps done |
|:---|:---|:---|
| [Room for more than 1,000 React components](#room-for-more-than-1000-react-components) | 1.1.0 | 3 of 8 |
| [Icons: from 1,245 to 10,000](#icons-from-1245-to-10000) | 1.1.0 | 8 of 10 |
| [The Figma kit](#the-figma-kit) | 1.1.0 | 8 of 10 |

A tick in this part means that the step is done. The whole is checked when it has all of its ticks. A step that turns up later is added here, and the branches change every day, so what they hold may not work yet.

### Room for more than 1,000 React components

For 1.1.0. The website, the stylesheet and the package have to stay quick as the library grows.

**The names:**

- [x] A look at what people build in twenty kinds of apps, and at which of those jobs other kits help with. We take over jobs, never a design, a name or code.
- [x] Names for some 2,300 pieces, each with one sentence, and each held against the whole list, so that nothing comes twice.
- [x] Goals that we can reach with honest pieces: about a hundred React components for each version, chosen from those names by what people need most. The rest are [ideas without a version](https://github.com/chrisholloway5/glowyx-ui/blob/main/docs/roadmap/later.md).

**The room:**

- [ ] The docs at more than one address, or on another host. One website of ours can hold 1 GB, and it has 913 MB. The old links go on working.
- [ ] Lighter pages in the docs: examples that are drawn when somebody comes near them, and shorter class names in the frame around them.
- [ ] A stylesheet with only what an app uses.
- [ ] A package that installs and opens in an editor as fast as now, measured with 1,000 components.
- [ ] Checks on GitHub that look only at the pieces that a change touches, and at all of them before a release.

**The rule for every piece,** however many there are: a page of its own, tests in three browser engines, light and dark, a phone, the keyboard, a screen reader's view, right to left, and a second look by somebody who didn't build it.

### Icons: from 1,245 to 10,000

For 1.1.0. 0.3.0 brought 7,085. About a thousand more come with each version, so that there are 8,000 with 1.1.0 and 10,000 with 1.3.0. [The page on the icons](https://github.com/chrisholloway5/glowyx-ui/blob/main/docs/roadmap/icons.md) has the numbers of each category, and the names of those that are still to be drawn and have one.

- [x] More than 7,000 icons are drawn, in the same five styles. Many belong to one of 311 families: a file, a calendar or a person with all the marks that apps need.
- [x] A check that finds two that look alike, and parts that can't be seen.
- [x] The docs page for so many is built.
- [x] A look at every new drawing, by somebody who hadn't drawn it: is it right, can it be read when it is small, and does it look like one of the set?
- [x] Going through the remarks of the check: each is mended, or has a reason to stay.
- [x] Search words for all of them, so that people find an icon by what they call it.
- [x] Measuring the package with all of them: its size, how fast an editor stays, and an app that updates.
- [x] Trying the docs page in a browser with the whole set: the first view, search, copy, keys and a phone.
- [ ] The next thousand, from the list that is there.
- [ ] A way to install a part of the icons, so that an app doesn't download all of them for the ten that it shows.

### The Figma kit

For 1.1.0. Its plugin came with 0.3.0, among the files of that release. It is made and checked as far as that goes without Figma, and [the steps to draw and publish the kit](https://github.com/chrisholloway5/glowyx-ui/blob/main/docs/figma-kit.md) are written. What is left needs Figma itself.

- [x] A script that reads the components in a browser and writes down their boxes, colours, sizes and variants.
- [x] A plugin that draws the kit from it: colours, sizes and corners as variables for light and dark, styles for text and shadows, the icons, and the components with their states.
- [x] A check that holds each drawing against the browser's picture. It covers every component there is: 13 of the 631 are left out, each with a reason, such as a video or a canvas.
- [x] A page for the docs, a readme for designers, and the steps to publish it.
- [x] The newest components in it, and one whole run from start to end: 618 components with 14,342 variants, 1,423 variables and 7,085 icons. Nearly half of the variables are mixed colours, which no list in Figma offers.
- [x] Its size: 299,000 layers on a free plan, where each component is there twice, light and dark. If that is too much for one file, the icons get a file of their own, or the plugin leaves out the dark components.
- [x] Mending the drawings that differ most, and looking at more than a hundred beside the browser's.
- [x] A second look by somebody who didn't build it. The plugin would have stopped at its first icon in Figma, which its stand-in let pass. That is mended, the stand-in is as strict there now, longer words break where there is room beside them, and the names of the properties are short.
- [ ] The first run in Figma itself, light and dark: how long it takes, and how much of Figma's memory it needs. So far it has only drawn into a stand-in for Figma.
- [ ] Publishing it to Figma's Community, so that designers get it without the plugin.

### Files that prove where they come from

This needs no version.

- [x] Every version on npm since 0.1.0 is signed with where and how it was built.
- [x] The package and its proof as files of the three [releases](https://github.com/chrisholloway5/glowyx-ui/releases) that were out by 26 December 2026.
- [x] A release adds the same files by itself, and [the security page](https://github.com/chrisholloway5/glowyx-ui/blob/main/SECURITY.md#check-the-package-you-have) says how to check one.
- [x] The first release that does it, which is 0.2.2.
- [x] Once a week, a long round of tests with inputs that nobody thought of.
- [x] That round without a fault, on 26 December 2026. The first one had found three, which 0.2.2 mends.

### Easier to find and to try

This needs no version.

- [x] The entries for the shadcn registry directory and for lists of React libraries are written.
- [x] A repair of our registry's list: `npx shadcn search` finds the components, also on the live site.
- [x] Sending the entries, to the shadcn directory and to six lists. One list has taken it in. The others are waiting for their maintainers.
- [x] A small starter app that opens in the browser, with [StackBlitz](https://stackblitz.com/github/chrisholloway5/glowyx-ui/tree/main/examples/vite). The readme leads to it.
- [x] The site, the repository and the package on npm say that they are one library, and the package has the words that people search npm for. A file tells documentation services which folders to read. All of it is online since 0.3.0.
- [ ] Search engines hear after each release which pages have changed.
- [ ] The whole documentation as one text file, for tools that read it at once.
- [ ] An icon at the old address `/favicon.ico` too, for programs that look only there.
- [ ] Small tasks for people who want to help, as issues, and a first word in the discussions.

### Faults that we know

They are meant for 1.1.0 where nothing else is said.

In components that are out:

- [ ] **Button:** one without an icon grows when it starts to load.
- [ ] **Checkbox, Radio Group, Switch and Slider:** a plain `<fieldset disabled>` around them doesn't switch them off. Their pages say how to get round it.
- [ ] **Chart Zoom:** when names repeat, such as the days of several weeks, the tooltip can land in another week after a zoom.
- [ ] **Multi Select and Combobox:** with more than 1,000 options, each letter takes a moment. In Multi Select the prop `virtualized` helps.
- [ ] **Table:** one with a pinned column can be scrolled by a single pixel.
- [ ] **Date Strip:** a thin line shows at the edge when the chosen day is the first of the next page.
- [ ] **Choice Chips:** from right to left, a label such as "1,500 W" turns round.
- [ ] **Choice Card:** a disabled one shows a mark that should be hidden.
- [ ] **Add to Cart Button:** the words of its "choose" state are hard to read.
- [ ] **Slider:** it doesn't look wrong when only `aria-invalid` says that it is. **Progress:** it stands still when it is told "0 of 0". **Sparkline:** a very long list of values stops it with an error.
- [ ] **Dialog and Drawer:** long buttons at their foot can run out of the frame.
- [ ] **Toast:** closing the last one with the keyboard loses your place on the page, and nothing limits how many wait. No version yet.
- [ ] **Analytics dashboard:** its numbers can only be changed in its code.
- [ ] **Beside shadcn/ui:** a plain import of our `styles.css` changes its buttons and fields too. [Getting started](https://glowyx-ui.com/docs/getting-started/) has the import that doesn't.
- [ ] **useImageColors:** a `fallback` written straight into the call gives other `colors` in every render until the picture is read. Keep it outside the component.
- [ ] **Select:** in Safari's engine it shut right after it had opened, about once in a hundred of our tests. We don't know yet why.
- [ ] **On paper:** filled buttons and selected rows lose their look, and dark pages come out pale. No version yet.
- [ ] **Filter Bar, Query Builder, Data Table Filters and the dashboard's filters:** in the sentence that says what is filtered, numbers and days are written the American way, whatever the reader's language.

Reported, and not tried again yet:

- [ ] **Loading Overlay:** in Safari's engine, the keyboard's place is lost when the loading ends.
- [ ] **Bottom Sheet:** on a very small screen with large text, the last button at its foot is out of view.
- [ ] **Waveform:** inside a form, its slider may send a second value.
- [ ] **Spinner:** one that is there from the start may say nothing to a screen reader.

In components that came with 0.3.0:

- [ ] **Split Input, Angle Slider, Bundle Picker and Sortable Tree:** on the smallest phones they can be wider than the page.
- [ ] **Date Text Input:** while its list is open, the keyboard can reach a hidden part.
- [ ] **Event Calendar and Time Grid:** a title in Arabic can have its last sign on the wrong side, and a description doesn't reach the grid.
- [ ] **Audio Recorder:** on a narrow screen it stands a little lower than it should.
- [ ] **Event Form:** when its question about repeated events is opened again while it is still closing, the last answer is still chosen.
- [ ] **Previous and Next:** a title of more than three lines is cut, and Chrome and Edge show no "…" for it on the side of the next page.
- [ ] **Checkout Parts, and the template Restaurant:** the id that lets your server take a repeated try once is a new one after a reload. The sections to copy keep it, such as Change Plan, Table Booking and Checkout in Steps.
- [ ] **Sections for orders:** at a width of 280 px, with text of twice the size, some long words are cut.

### What nobody has tried yet

The tests run on a computer, in Firefox and in the engines of Chrome and Safari. These are still open, and [a report](https://github.com/chrisholloway5/glowyx-ui/issues/new/choose) from somebody who tries one helps:

- [ ] Real phones and tablets, with iOS and with Android.
- [ ] Safari itself, and not only its engine.
- [ ] Screen readers: NVDA, JAWS, VoiceOver and TalkBack.
- [ ] Control by voice, or with a switch in place of a keyboard.
- [ ] The oldest browsers that the readme promises: Chrome and Edge 111, Safari 16.4 and Firefox 128.
- [ ] React 18 in a browser. The unit tests, the types and the examples pass on 18.3; the browser tests use React 19.
- [ ] TypeScript before version 7, which nothing on our pages says yet.
- [ ] Next.js with webpack, other bundlers, and the React Compiler.
- [ ] Installing with pnpm, Yarn and Bun: the docs have the commands, but no test runs them for each version.
- [ ] All components from right to left. Some are checked by their keys, and three by their looks.
- [ ] A real printer.

## What comes next

Nothing in this part is released yet. A tick means that it is finished and waits for its version. The rest is still to do.

### 1.1.0: tables, plans over time, maps and settings for the whole app

**Goal:** 1,000 or more React components, 13 whole templates, 8,000 or more icons, 550 or more fonts, 1,400 or more CSS variables and 38 themes.

- [ ] **Three more whole templates:** Customer Management, Help Desk, and Identity and Access.
- [ ] **Pro:** nine of the ten whole templates move there, and so do the new ones. Every [licence for commercial use](https://glowyx-ui.com/docs/pricing/) includes it. Software Product stays free for non-commercial use.
- [ ] **About a hundred React components,** each with its name below: more from tables and the data grid, a Gantt chart, hours and days off, answers to customers, chats, maps, work without a network, and what an assistant did.
- [ ] **More charts,** among them a scatter chart, a treemap, a Sankey chart and diagrams that lay themselves out.
- [ ] **Settings for the whole app,** such as the size and the words of all components, and a small panel in which people choose a theme.
- [ ] **One more theme,** Pocket, for phones.
- [ ] **About 900 more icons,** from [the list](https://github.com/chrisholloway5/glowyx-ui/blob/main/docs/roadmap/icons.md).
- [ ] **About 20 more fonts,** for scripts that have only a few so far. Only fonts that everybody may use for free in any work.
- [ ] **A few more hooks,** each for a job that people otherwise solve by hand.
- [ ] **Repairs:** the [faults that we know](#faults-that-we-know).

**By name:** 130 to come. [The page on 1.1.0](https://github.com/chrisholloway5/glowyx-ui/blob/main/docs/roadmap/1.1.0.md) names all of them and says of each what it is. With all of these, there are 1,002 React components.

| | Finished | Being made | To come |
|:---|---:|---:|---:|
| Components | 0 | 0 | 84 |
| Charts | 0 | 0 | 7 |
| Effects | 0 | 0 | 4 |
| Sections and pages for websites | 0 | 0 | 9 |
| Sections and pages for apps | 0 | 0 | 5 |
| Whole templates | 0 | 0 | 3 |
| For developers | 0 | 0 | 16 |
| Themes and styles | 0 | 0 | 2 |

Still to come in 1.1.0:

<details>
<summary>Components: 84</summary>

- **Forms and inputs:** Filling In for Somebody, ID Card Scan, IP Range Field, Leave Request, PIN Setup, Reply Composer, Saved Searches, Scan Field, Sort Builder, Sort Menu, Time Clock, Time Correction, Verified Contact Field
- **Dates and times:** Days Between, Flexitime Balance, Leave Balance, Public Holidays, Relative Date Field, Reminder Editor, Working Calendar
- **Data display:** Confidentiality Mark, Data Grid Notes, Data Grid Server Rows, Data Table Cell Menu, Data Table Details, Data Table Filter Row, Data Table Folding Columns, Data Table Groups, Data Table Resize, File Grid, File Tree, Gantt, Gantt Baseline, Gantt Critical Path, Gantt Editing, Hidden Value, Quota Table, Recovery Codes, Shift Card, Table Diff, Tree Table
- **Media:** Map Measure, Map Picture, Route Map, Street Map
- **Layout:** Aligned Cards, Area Select, First That Fits, Layers, Scroll Together, Sticky Side
- **Overlays:** Display Settings, Emergency Access, Role Preview, Rows Behind a Figure, Saved Replies, View Options
- **Feedback:** Acting For Bar, Duty Conflict, Grid Errors, Keep Offline, Last Sign-in Line, Offline Changes, Reply Deadline, Unsaved Rows
- **Chat and AI:** Agent Actions, Agent Steps, Channel List, Filter by Words, Forward a Message, Handover to a Person, How Sure It Is, Quoted Message, Run Budget, Search in a Chat, Seen By, Short Summary, Typing Notice, Usage Breakdown, What It Can See
- **Tools for themes:** Announcement Log, App Defaults, Modes Side by Side, Theme Picker

</details>

<details>
<summary>Charts: 7</summary>

Data Lineage, Flow Diagram, Plant Diagram, Sankey Chart, Scatter Chart, Service Map, Treemap

</details>

<details>
<summary>Effects: 4</summary>

- **Background effects:** Mesh Gradient, Sparkles
- **Interactive effects:** Parallax, Scroll Reveal

</details>

<details>
<summary>Sections and pages for websites: 9</summary>

- **Heroes:** Centred Hero, Hero with Film
- **Pricing:** Comparison: Side by Side, Pricing: One Price
- **Company and small pages:** About Page, Coming Soon Page, Contact Page, Maintenance Page, Server Error Page

</details>

<details>
<summary>Sections and pages for apps: 5</summary>

- **Sign-in and first steps:** Organisation Sign-in
- **Settings:** Audit Log, Domains, Roles and Rights, Single Sign-on and Directory

</details>

<details>
<summary>Whole templates: 3</summary>

Customer Management, Help Desk, Identity and Access

</details>

<details>
<summary>For developers: 16</summary>

- **Hooks:** useCodeScanner, useLocalDatabase, useLocalFile, useMediaDevices, useOutbox, useServerClock, useServerEvents, useTabLeader, useTabTalk, useTogether
- **Helpers without a page of their own:** Pattern Tiles, Shader Parts, Tile Math, useCanvasLayer, useShaderLayer, useThemeInks

</details>

<details>
<summary>Themes and styles: 2</summary>

- **Colour themes:** Pocket
- **Modes:** System mode

</details>

#### Step by step

**Trees and tables:**

- [x] The ground: a hook for trees, and one for tables with filters, pages and saved views.
- [ ] Tree View and File Tree.
- [x] The data grid: first to read, then to write in its cells, then to copy and paste.
- [ ] The data grid goes on: rows that come part by part, groups, widths that people drag, and undo for whole rows. Each is a part of its own, so that the grid gets no heavier for an app that doesn't take it: today it is 35 kB of script with everything it needs, and 36 kB is its limit.

**The themes:**

- [x] The theme maker, which makes one from a colour.
- [x] Eight of the first nine, each with its contrast checked by day and by night. They come earlier, in 1.0.1, and 28 others with them.
- [ ] The ninth, Pocket, for phones.
- [ ] The panel in which people choose one.

**The stylesheet, for apps without Tailwind CSS:** today it holds every component, about 250 kB when it is compressed.

- [ ] A command that writes one with only the components you name, in the order of the whole one.
- [ ] A test that holds the two against each other, and a guide.

**The stylesheet, for apps with Tailwind CSS:** a menu opens without the whole page being styled again since 1.0.1.

- [ ] The other rules that make a browser look at much of a page, in Sidenote, Button Group, Table, Data Table Toolbar, App Shell and Sidebar.

**The docs:**

- [ ] A second address for a part of the docs, or another host for all of them, because 1.1.0 no longer fits into one website of 1 GB. The old links go on working.
- [ ] Examples that are drawn when somebody comes near them, without anything that jumps.
- [ ] Lists with a second level, such as maps, health and money, so that 1,000 components are easy to look through.

#### Before it can go out

- [ ] The points above are done or moved, and all pieces have had their second look.
- [ ] Each of the three new templates tried from its first command to a running website.
- [ ] Whoever has a licence gets the templates of Pro with a command of their own, tried from the purchase to a running website.
- [ ] The docs weighed again: one website can hold 1 GB.
- [ ] A last run of the Figma kit, the changelog, every check green, and npm.

### 1.2.0: documents, forms, networks and phones

**Goal:** 1,100 or more React components, 16 whole templates, 9,000 or more icons, 575 or more fonts, 1,500 or more CSS variables and 43 themes.

- [ ] **Three more whole templates,** in Pro: Staff Portal, System Monitoring and Project Tool.
- [ ] **About a hundred React components,** each with its name below: a form builder, a pivot table, an editor made of blocks, more around documents and calls, parts for the frame of a phone app, news for the staff, and learning and testing.
- [ ] **More charts,** among them a network graph, a region map, a tree diagram and a word cloud.
- [ ] **A few effects,** for text, cards and backgrounds.
- [ ] **Whole e-mails,** first a welcome, a receipt and a new password.
- [ ] **Five more themes,** and a builder that makes one from a few choices.
- [ ] **About a thousand more icons and 25 more fonts.**

**By name:** 119 to come. [The page on 1.2.0](https://github.com/chrisholloway5/glowyx-ui/blob/main/docs/roadmap/1.2.0.md) names all of them and says of each what it is. With all of these, there are 1,111 React components.

| | Finished | Being made | To come |
|:---|---:|---:|---:|
| Components | 0 | 0 | 79 |
| Charts | 0 | 0 | 9 |
| Effects | 0 | 0 | 10 |
| Sections and pages for websites | 0 | 0 | 4 |
| Sections and pages for apps | 0 | 0 | 7 |
| Whole templates | 0 | 0 | 3 |
| Themes and styles | 0 | 0 | 7 |

Still to come in 1.2.0:

<details>
<summary>Components: 79</summary>

- **Forms and inputs:** Bar over the Keyboard, Block Editor, Cascader, Code Playground, Declaration, Drawing Pad, Emoji Picker, Fill in the Blanks, Icon Picker, Match Pairs, Quiz Question, Rich Text Toolbar, Slug Field
- **Dates and times:** Availability Editor, Availability Grid, Birthday List, Event Calendar Resources, Event Details, Office Days
- **Data display:** Data Table Column Menu, Data Table Edit, Data Table Reorder, Error Group, Glance Tile, Gradebook, List Edit Mode, Mind Map, Notice Board, Permission List, Pivot Table, Quiz Review, Read and Confirmed, Roadmap, Terminal, Thread Summary
- **Media:** Document Compare, Document Markup, Document Viewer Panels, Image Hotspots, Live Captions, Map Layers, Marker Cluster, Video Dialog, Voice Message
- **Navigation:** App Launcher, Column Browser, Large Title Bar, Navbar Search, Page Stack, Pull-Down Search
- **Layout:** Margin Comments, Paged Document, Safe Area
- **Overlays:** Chat Launcher, Comment Pins, Find and Replace, Folder Picker, Hold to Preview, Report Content
- **Feedback:** Centre Display, Hint Ladder, Install Prompt, Live Cursors, Passcode Screen, Status Pill, Streak, Upload Queue
- **Chat and AI:** Assistant Panel, Context Usage, File Changes, Tool Form, Voice Session
- **Commerce:** Loan Calculator, Membership Card
- **Typography:** Font Picker, Glossary Term, Reader Settings
- **Tools for themes:** Contrast Report, Theme Builder

</details>

<details>
<summary>Charts: 9</summary>

Bubble Map, Chart Limit, Error Bars, Network Graph, Region Map, Request Waterfall, Status Grid, Tree Diagram, Word Cloud

</details>

<details>
<summary>Effects: 10</summary>

- **Text effects:** Curved Text, Glitch Text, Scroll Words
- **Background effects:** Ambient Glow, Dot Field, Line Waves
- **Interactive effects:** Card Stack, Page Transition, Slide to Confirm, Swipe Deck

</details>

<details>
<summary>Sections and pages for websites: 4</summary>

- **Articles and docs:** Download Page, Release Page
- **Company and small pages:** Privacy Page, Security and Trust Page

</details>

<details>
<summary>Sections and pages for apps: 7</summary>

- **Work screens:** Form Builder, Invoice Match, Purchase Order, Purchase Request
- **E-mails:** Password Reset Email, Receipt Email, Welcome Email

</details>

<details>
<summary>Whole templates: 3</summary>

Project Tool, Staff Portal, System Monitoring

</details>

<details>
<summary>Themes and styles: 7</summary>

- **Colour themes:** Blueprint, Candlelight, Clay, Graphite, Sky
- **Modes:** Print mode
- **Ready-made styles:** Chart palettes

</details>

#### Step by step

- [ ] The components, charts and effects. Nearly all of them stand on what is there by then.
- [ ] The theme builder with its report on contrast, and the themes.
- [ ] The icons, first for the categories that have none yet, such as crafts, landmarks, places and professions.

#### Before it can go out

- [ ] The points above are done or moved, and all pieces have had their second look.
- [ ] The docs are weighed again.
- [ ] Each new drawing has had its look, and the package with 9,000 icons is measured in an app.
- [ ] A last run of the Figma kit, the changelog, every check green, and npm.

### 1.3.0: media, shops, workflows and dashboards

**Goal:** 1,200 or more React components, 20 whole templates, 10,000 or more icons, 600 or more fonts, 1,600 or more CSS variables and 48 themes.

- [ ] **Four more whole templates,** in Pro: Event, Course, Warehouse and Hotel.
- [ ] **About a hundred React components,** each with its name below: an image editor, a video recorder, slides, a canvas for workflows, a sheet for signatures, and dashboards that people arrange themselves.
- [ ] **More sections and pages for apps and shops,** such as dashboards for single trades, a list of wishes, an order at the table and a plan of shifts.
- [ ] **More charts,** among them a stock chart, a family tree, a tournament bracket and a flame graph.
- [ ] **Five more themes, about a thousand more icons and 25 more fonts.**

**By name:** 120 to come. [The page on 1.3.0](https://github.com/chrisholloway5/glowyx-ui/blob/main/docs/roadmap/1.3.0.md) names all of them and says of each what it is. With all of these, there are 1,219 React components.

| | Finished | Being made | To come |
|:---|---:|---:|---:|
| Components | 0 | 0 | 44 |
| Charts | 0 | 0 | 9 |
| Effects | 0 | 0 | 8 |
| Animated icons | 0 | 0 | 4 |
| Sections and pages for websites | 0 | 0 | 2 |
| Sections and pages for apps | 0 | 0 | 31 |
| Sections and pages for shops and bookings | 0 | 0 | 11 |
| Whole templates | 0 | 0 | 4 |
| For developers | 0 | 0 | 2 |
| Themes and styles | 0 | 0 | 5 |

Still to come in 1.3.0:

<details>
<summary>Components: 44</summary>

- **Forms and inputs:** Filter Input, Gradient Picker, Markdown Field, Matrix Field, Shortcut Recorder
- **Dates and times:** Cron Field, Date Poll, Time Zone Planner
- **Data display:** Business Card, Endpoint, Privacy Facts, Responsibility Matrix, Skill Matrix, Stack Trace, Watchlist, Webhook Deliveries
- **Media:** Document Scanner, Image Adjust, Image Editor, Media Trimmer, Signing Fields, Slide Deck, Stories, Video Recorder
- **Navigation:** Document Tabs, Swipe Tabs
- **Layout:** Widget Grid
- **Overlays:** Device Pairing, Sticker Picker
- **Feedback:** Issue Report, Loading Screen, Presence Menu
- **Chat and AI:** Assistant Memory, Prompt Builder, Read Aloud, Test Results, Workflow Canvas
- **Commerce:** Account Statement, Boarding Pass, Offer Summary, Shipping Label
- **Typography:** Formula, Type Scale Builder, Vertical Text

</details>

<details>
<summary>Charts: 9</summary>

Family Tree, Flame Graph, Histogram Heatmap, Order Book, Parallel Coordinates, Schema Diagram, Stock Chart, Stream Chart, Tournament Bracket

</details>

<details>
<summary>Effects: 8</summary>

- **Text effects:** Neon Text, Particle Text
- **Background effects:** Bokeh, Flow Field, Vortex
- **Interactive effects:** Pointer Trail, Scratch Card, Scroll Sequence

</details>

<details>
<summary>Animated icons: 4</summary>

Animated Device Icons, Animated Travel Icons, Animated Work Icons, Ticket State Icon

</details>

<details>
<summary>Sections and pages for websites: 2</summary>

- **Articles and docs:** Article: Live
- **Company and small pages:** Yearly Report Page

</details>

<details>
<summary>Sections and pages for apps: 31</summary>

- **Dashboards:** Dashboard: customer care, Dashboard: hiring, Dashboard: hotel, Dashboard: machines and load, Dashboard: restaurant, Dashboard: stock and orders
- **Sign-in and first steps:** Create a Workspace, Identity Check, Sign in or Join, Welcome Questions
- **Settings:** Branding, Connected Apps, Invoices, Passkeys and Keys, Webhooks
- **Work screens:** Asset Library, Document Signing, Report Builder, Shift Planner, Time Sheet, Version History
- **AI:** AI: coding workspace, AI: long research, AI: workflow editor
- **Messages and media:** Call: before you join, Community: forum, Mail: write, Photos: your library
- **E-mails:** Invitation Email, News Email, Payment Failed Email

</details>

<details>
<summary>Sections and pages for shops and bookings: 11</summary>

- **Shop:** Address Book, Department Page, Gift Card, Invoice Editor, Order at the Table, Points and Rewards, Return Page, Saved Things
- **Bookings and tickets:** Seat Choice, Trips and Fares, Your Booking

</details>

<details>
<summary>Whole templates: 4</summary>

Course, Event, Hotel, Warehouse

</details>

<details>
<summary>For developers: 2</summary>

- **Helpers without a page of their own:** Calendar Systems, Widget Layout

</details>

<details>
<summary>Themes and styles: 5</summary>

- **Colour themes:** Chalkboard, Copper, Ledger, Storm, Tundra

</details>

#### Step by step

- [ ] The sections and pages for apps and shops.
- [ ] The components, charts and effects.
- [ ] A look at the [ideas without a version](https://github.com/chrisholloway5/glowyx-ui/blob/main/docs/roadmap/later.md), with what people have asked for: which of them come next?

#### Before it can go out

- [ ] The points above are done or moved, and all pieces have had their second look.
- [ ] Every new theme with its contrast checked.
- [ ] Each of the 20 whole templates tried from its first command to a running website.
- [ ] A last run of the Figma kit, the changelog, every check green, and npm.

### Without a version yet

- [ ] **What 1.0 needs.** Until then, names and props may change from one minor version to the next. This page will say what has to be true for 1.0.
- [ ] **Trials with real devices and screen readers.** First a page with the 40 components that are used most, and what to try with each. Then NVDA on Windows, an iPhone and an Android phone, VoiceOver and TalkBack. Then a table in the docs: what was tried, with what, and when.
- [ ] **More guides:** React Router, TanStack Start, Astro, and one repository with several apps.
- [ ] **A listing in the shadcn registry directory,** so that the shadcn CLI finds the components without their full address.

### Something missing?

Is there something that isn't on this page? [Open a component request](https://github.com/chrisholloway5/glowyx-ui/issues/new?template=component_request.yml), or 👍 it if somebody already has.

## What is out

The [changelog](https://github.com/chrisholloway5/glowyx-ui/blob/main/packages/ui/CHANGELOG.md) has every detail, and the [Component Catalogue](Component-Catalogue) names every component.

### 1.0.1: from 669 components to 733

- **Rights:** who may see and do what, why somebody can't, which rights come from where, and a way to give, ask for and take them.
- **Approvals:** who has to agree, who did and who is next, a decision with its reason, and what has to be released by two people.
- **Logs and proof:** what was changed, by whom and why, two versions beside each other, and a viewer for the lines that a server writes.
- **A data grid** to read, mark and fill in with the keyboard, as in a spreadsheet: editors for words, numbers, days and choices, undo, sums, and copying to and from a spreadsheet. It draws only what is in view, so 100,000 rows stay quick.
- **Two people on one record:** who has it open, which field somebody else is typing in, what has changed since the last visit, a draft that was left unfinished, and which of two saves stays.
- **Watching systems:** charts for how a service runs and for figures against their targets or their usual range, with parts to pick a stretch of time or a few lines out of many, who is on duty, which alarms are on, and when to keep them quiet. Whole sections for it, too: an inbox for alarms, a search through logs, a page that says whether all works, and the filters above a dashboard.
- **Finding people and records:** colleagues by name, team or role, records from another list, parts of an organisation, and a firm in a register. For a customer: the main facts on one card, a list of calls and visits, how far a deal has come, who takes part in it, and who changed which value and when.
- **A rich text editor** for comments, articles and mails. It needs seven more packages, so it has an address of its own, `glowyx-ui/rich-text-editor`, and an app that doesn't use it needs none of them.
- **More sections and pages for apps,** for settings that 0.3.0 lacked and for daily work, such as a queue of approvals, a directory of people and a board of deals.
- **More hooks,** each for a job that people otherwise solve by hand.
- **Two more whole templates:** Online Shop, and Accounts and Billing. With them there are ten.
- **36 more themes,** each with its contrast checked by day and by night. Among them are Blue, Emerald, Red and Stone, Civic for public services, Manuscript for long reading, and Midnight and Terminal Green, which are at their best in the dark.
- **Less script, and less work for the browser:** a bundler leaves out the parts of our files that an app doesn't use, Mobile Nav fetches its drawer later, and a menu opens without the whole page being styled again, in apps with Tailwind CSS too.
- **Repairs:** among them words that were lost when somebody typed before a page from a server had woken up, forms that an old error held back, and parts that ran out of a phone with large text. The changelog names each. What is still open stands under [Faults that we know](#faults-that-we-know).

| In 1.0.1 | In all | New | What they are |
|:---|---:|---:|:---|
| [Components, charts, effects and animated icons](https://glowyx-ui.com/docs/components/) | 733 | 64 | Each with a live preview, its code, its props and accessibility notes |
| The same in every variant, size and state | 30,396 | 423 | Every combination that you can ask for with props |
| [Whole templates](https://glowyx-ui.com/docs/templates/) | 10 | 2 | A finished website or app to start from |
| [Hooks](https://glowyx-ui.com/docs/hooks/) | 173 | 68 | Among the new ones: [useLoad](https://glowyx-ui.com/docs/hooks/use-load/), [useScript](https://glowyx-ui.com/docs/hooks/use-script/), [useListKeys](https://glowyx-ui.com/docs/hooks/use-list-keys/), [useSelection](https://glowyx-ui.com/docs/hooks/use-selection/) |
| [Sections](https://glowyx-ui.com/docs/blocks/) | 160 | 12 | Parts of a page and whole pages, to copy |
| [Themes](https://glowyx-ui.com/docs/themes/) | 37 | 36 | Colours, corners and shadows, for light and dark mode |

<details>
<summary>The groups with something new</summary>

| Group | In all | New | Among the new ones |
|:---|---:|---:|:---|
| [Forms and inputs](https://glowyx-ui.com/docs/categories/forms/) | 101 | 14 | [Rich Text Editor](https://glowyx-ui.com/docs/components/rich-text-editor/), [Field in Use](https://glowyx-ui.com/docs/components/field-in-use/), [Rights Table](https://glowyx-ui.com/docs/components/rights-table/), [People Picker](https://glowyx-ui.com/docs/components/people-picker/), [Record Picker](https://glowyx-ui.com/docs/components/record-picker/), [Contact Log](https://glowyx-ui.com/docs/components/contact-log/) |
| [Dates and times](https://glowyx-ui.com/docs/categories/dates/) | 46 | 1 | [Live Time Window](https://glowyx-ui.com/docs/components/live-time-window/) |
| [Data display](https://glowyx-ui.com/docs/categories/data-display/) | 89 | 25 | [Data Grid](https://glowyx-ui.com/docs/components/data-grid/), [Log Viewer](https://glowyx-ui.com/docs/components/log-viewer/), [Access List](https://glowyx-ui.com/docs/components/access-list/), [Approval Chain](https://glowyx-ui.com/docs/components/approval-chain/), [Data Grid Editing](https://glowyx-ui.com/docs/components/data-grid-editing/), [On Duty](https://glowyx-ui.com/docs/components/on-duty/) |
| [Navigation](https://glowyx-ui.com/docs/categories/navigation/) | 46 | 1 | [Recent Records](https://glowyx-ui.com/docs/components/recent-records/) |
| [Overlays](https://glowyx-ui.com/docs/categories/overlays/) | 30 | 5 | [Save Clash](https://glowyx-ui.com/docs/components/save-clash/), [Deletion Check](https://glowyx-ui.com/docs/components/deletion-check/), [Mute Window](https://glowyx-ui.com/docs/components/mute-window/), [Change Summary](https://glowyx-ui.com/docs/components/change-summary/), [Reason for Change](https://glowyx-ui.com/docs/components/change-reason/) |
| [Feedback](https://glowyx-ui.com/docs/categories/feedback/) | 52 | 8 | [Dry Run](https://glowyx-ui.com/docs/components/dry-run/), [Access Gate](https://glowyx-ui.com/docs/components/access-gate/), [Alarm Strip](https://glowyx-ui.com/docs/components/alarm-strip/), [Bulk Result](https://glowyx-ui.com/docs/components/bulk-result/), [Draft Notice](https://glowyx-ui.com/docs/components/draft-notice/), [Error Details](https://glowyx-ui.com/docs/components/error-details/) |
| [Charts](https://glowyx-ui.com/docs/categories/charts/) | 81 | 10 | [Gauge](https://glowyx-ui.com/docs/components/gauge/), [Uptime Bar](https://glowyx-ui.com/docs/components/uptime-bar/), [Chart Brush](https://glowyx-ui.com/docs/components/chart-brush/), [Event Strip](https://glowyx-ui.com/docs/components/event-strip/), [Bullet Chart](https://glowyx-ui.com/docs/components/bullet-chart/), [Error Budget](https://glowyx-ui.com/docs/components/error-budget/) |

</details>

The [Component Catalogue](Component-Catalogue) names them all.

### 0.3.0: from 416 components to 669

- **Eight whole templates:** Software Product, Portfolio, Documentation, Restaurant, Admin Panel, AI Chat, Magazine and Agency. Each is a finished website or app with 6 to 11 pages, to start with one command or to download. Ten were planned: Online Shop, and Accounts and Billing are in [1.0.1](#101-from-669-components-to-733), so that nobody had to wait for the eight.
- **More than 140 sections and pages to copy:** for websites, such as menus, prices and questions; for apps, such as sign-in, settings and dashboards; and for shops, such as product, cart and checkout.
- **A Figma kit,** made from the components themselves: the colours, sizes and corners as variables for light and dark, the text and shadow styles, the icons, and the components with their variants.
- **500 or more fonts,** also for more of the world's scripts, with more pairings that go well together.
- **7,000 or more icons,** many of them in families, such as files, folders, people and calendars with the marks that apps need.
- **1,250 or more CSS variables,** to change single components and not only the whole theme. The goal was 1,450 until 26 December. Many components take their whole look from the theme, and a variable that nobody would set doesn't count.
- **A smaller stylesheet:** a command that tells Tailwind CSS which components an app uses, so that it loads the styles of those alone.
- **Repairs:** among them pages that jumped, a focus that got lost, and pages from a server that were drawn twice. The changelog names each. What is still open stands under [Faults that we know](#faults-that-we-know).
- **Calendars for events:** a month, a week or a few days, with events to move and to stretch.
- **Dates in more ways:** typed as people say them, such as "next friday", together with a time, as free times to book, and as a countdown.
- **Forms:** long ones step by step, rows of fields to add and to sort, a signature, names after an @, units that convert, and how safe a new password is.
- **Chats with an assistant:** the conversation, an answer that grows while it is written, its sources, its thinking, the tools it used, and a choice of models.
- **Shops:** addresses in the form of each country, ways to deliver and to pay, instalments, vouchers and bank transfers.
- **Charts:** radar, radial bars, slopes, overlapping circles, a pyramid and more, and a button that saves a chart as a picture or as a table.
- **Help inside an app:** a search for every page and command, a list of the keyboard shortcuts, a help panel, and a corner that shows what is still running.
- **Movement:** more icons that move, signs that something is loading, and a button that stops everything moving on a page.

| In 0.3.0 | In all | New | What they are |
|:---|---:|---:|:---|
| [Components, charts, effects and animated icons](https://glowyx-ui.com/docs/components/) | 669 | 253 | Each with a live preview, its code, its props and accessibility notes |
| The same in every variant, size and state | 29,973 | 9,789 | Every combination that you can ask for with props |
| [Icons](https://glowyx-ui.com/docs/icons/) | 7,085 | 5,840 | Each in 5 styles: outline, thin, bold, solid and duotone |
| [Hooks](https://glowyx-ui.com/docs/hooks/) | 105 | 3 | Among the new ones: [useWebFont](https://glowyx-ui.com/docs/hooks/use-web-font/), [useEventDrag](https://glowyx-ui.com/docs/hooks/use-event-drag/), [useRouterLinks](https://glowyx-ui.com/docs/hooks/use-router-links/) |
| [Sections](https://glowyx-ui.com/docs/blocks/) | 148 | 147 | Parts of a page and whole pages, to copy |
| [Fonts](https://glowyx-ui.com/docs/fonts/) | 586 | 436 | 532 typefaces, and 54 pairings of them |
| [CSS variables to set](https://glowyx-ui.com/docs/variables/) | 1,269 | 633 | Colours, sizes, corners, shadows and motion, for the whole theme or for one component |

<details>
<summary>The 669 by group</summary>

| Group | In all | New | Among the new ones |
|:---|---:|---:|:---|
| [Forms and inputs](https://glowyx-ui.com/docs/categories/forms/) | 87 | 21 | [Message Form](https://glowyx-ui.com/docs/components/message-form/), [Repeater](https://glowyx-ui.com/docs/components/repeater/), [Filter Bar](https://glowyx-ui.com/docs/components/filter-bar/), [Unit Input](https://glowyx-ui.com/docs/components/unit-input/), [Schema Form](https://glowyx-ui.com/docs/components/schema-form/), [Signup Form](https://glowyx-ui.com/docs/components/signup-form/) |
| [Dates and times](https://glowyx-ui.com/docs/categories/dates/) | 45 | 24 | [Countdown](https://glowyx-ui.com/docs/components/countdown/), [Event Calendar](https://glowyx-ui.com/docs/components/event-calendar/), [Event Form](https://glowyx-ui.com/docs/components/event-form/), [Date Text Input](https://glowyx-ui.com/docs/components/date-text-input/), [Date Time Picker](https://glowyx-ui.com/docs/components/date-time-picker/), [Event Calendar Week](https://glowyx-ui.com/docs/components/event-calendar-week/) |
| [Data display](https://glowyx-ui.com/docs/categories/data-display/) | 64 | 31 | [Data Table](https://glowyx-ui.com/docs/components/data-table/), [Kanban](https://glowyx-ui.com/docs/components/kanban/), [Tree View](https://glowyx-ui.com/docs/components/tree-view/), [Quote Parts](https://glowyx-ui.com/docs/components/quote-parts/), [Person Parts](https://glowyx-ui.com/docs/components/person-parts/), [Vote](https://glowyx-ui.com/docs/components/vote/) |
| [Media](https://glowyx-ui.com/docs/categories/media/) | 36 | 12 | [Carousel](https://glowyx-ui.com/docs/components/carousel/), [Photo Grid](https://glowyx-ui.com/docs/components/photo-grid/), [Logo](https://glowyx-ui.com/docs/components/logo/), [Pan Zoom](https://glowyx-ui.com/docs/components/pan-zoom/), [Image Cover](https://glowyx-ui.com/docs/components/image-cover/), [Clip Feed](https://glowyx-ui.com/docs/components/clip-feed/) |
| [Navigation](https://glowyx-ui.com/docs/categories/navigation/) | 45 | 17 | [Navigation Menu](https://glowyx-ui.com/docs/components/navigation-menu/), [Pull to Refresh](https://glowyx-ui.com/docs/components/pull-to-refresh/), [Workspace Switcher](https://glowyx-ui.com/docs/components/workspace-switcher/), [Wizard](https://glowyx-ui.com/docs/components/wizard/), [User Menu](https://glowyx-ui.com/docs/components/user-menu/), [Command Palette](https://glowyx-ui.com/docs/components/command-palette/) |
| [Layout](https://glowyx-ui.com/docs/categories/layout/) | 23 | 6 | [Backdrop](https://glowyx-ui.com/docs/components/backdrop/), [Bento Grid](https://glowyx-ui.com/docs/components/bento-grid/), [Masonry](https://glowyx-ui.com/docs/components/masonry/), [Email Frame](https://glowyx-ui.com/docs/components/email-frame/), [Section Parts](https://glowyx-ui.com/docs/components/section-parts/), [Email Columns](https://glowyx-ui.com/docs/components/email-columns/) |
| [Overlays](https://glowyx-ui.com/docs/categories/overlays/) | 25 | 6 | [Tour](https://glowyx-ui.com/docs/components/tour/), [Floating Window](https://glowyx-ui.com/docs/components/floating-window/), [Help Panel](https://glowyx-ui.com/docs/components/help-panel/), [Action Sheet](https://glowyx-ui.com/docs/components/action-sheet/), [Session Timeout](https://glowyx-ui.com/docs/components/session-timeout/), [Responsive Popover](https://glowyx-ui.com/docs/components/responsive-popover/) |
| [Feedback](https://glowyx-ui.com/docs/categories/feedback/) | 44 | 15 | [Notification List](https://glowyx-ui.com/docs/components/notification-list/), [Notification Center](https://glowyx-ui.com/docs/components/notification-center/), [Watermark](https://glowyx-ui.com/docs/components/watermark/), [Password Strength](https://glowyx-ui.com/docs/components/password-strength/), [Task Tray](https://glowyx-ui.com/docs/components/task-tray/), [Quick Exit](https://glowyx-ui.com/docs/components/quick-exit/) |
| [Charts](https://glowyx-ui.com/docs/categories/charts/) | 71 | 15 | [Histogram](https://glowyx-ui.com/docs/components/histogram/), [Share Bar](https://glowyx-ui.com/docs/components/share-bar/), [Slope Chart](https://glowyx-ui.com/docs/components/slope-chart/), [Chart Export](https://glowyx-ui.com/docs/components/chart-export/), [Drill-Down Bar Chart](https://glowyx-ui.com/docs/components/drill-bar-chart/), [Radar Chart](https://glowyx-ui.com/docs/components/radar-chart/) |
| [Text effects](https://glowyx-ui.com/docs/categories/text-effects/) | 16 | 7 | [Outline Text](https://glowyx-ui.com/docs/components/outline-text/), [Text Ring](https://glowyx-ui.com/docs/components/text-ring/), [Media Text](https://glowyx-ui.com/docs/components/media-text/), [Animated Underline](https://glowyx-ui.com/docs/components/animated-underline/), [Wave Text](https://glowyx-ui.com/docs/components/wave-text/), [Weight Text](https://glowyx-ui.com/docs/components/weight-text/) |
| [Background effects](https://glowyx-ui.com/docs/categories/background-effects/) | 9 | 3 | [Texture](https://glowyx-ui.com/docs/components/texture/), [Media Backdrop](https://glowyx-ui.com/docs/components/media-backdrop/), [Pause Motion](https://glowyx-ui.com/docs/components/pause-motion/) |
| [Interactive effects](https://glowyx-ui.com/docs/categories/interactive-effects/) | 35 | 12 | [Confetti](https://glowyx-ui.com/docs/components/confetti/), [Smooth List](https://glowyx-ui.com/docs/components/smooth-list/), [Preview List](https://glowyx-ui.com/docs/components/preview-list/), [Scroll Stage](https://glowyx-ui.com/docs/components/scroll-stage/), [Sideways Scroll](https://glowyx-ui.com/docs/components/sideways-scroll/), [Floating Reactions](https://glowyx-ui.com/docs/components/floating-reactions/) |
| [Animated icons](https://glowyx-ui.com/docs/categories/icons/) | 38 | 18 | [Level Icons](https://glowyx-ui.com/docs/components/level-icons/), [Mood Face Icon](https://glowyx-ui.com/docs/components/mood-face-icon/), [Assistant State Icon](https://glowyx-ui.com/docs/components/assistant-state-icon/), [Animated Files](https://glowyx-ui.com/docs/components/animated-files/), [Cart Fill Icon](https://glowyx-ui.com/docs/components/cart-fill-icon/), [Animated Alerts](https://glowyx-ui.com/docs/components/animated-alerts/) |
| [Chat and AI](https://glowyx-ui.com/docs/categories/ai/) | 45 | 23 | [Tool Call](https://glowyx-ui.com/docs/components/tool-call/), [Attachment](https://glowyx-ui.com/docs/components/attachment/), [Agent Question](https://glowyx-ui.com/docs/components/agent-question/), [Artifact](https://glowyx-ui.com/docs/components/artifact/), [Citation](https://glowyx-ui.com/docs/components/citation/), [Reasoning](https://glowyx-ui.com/docs/components/reasoning/) |
| [Commerce](https://glowyx-ui.com/docs/categories/commerce/) | 62 | 30 | [Cart](https://glowyx-ui.com/docs/components/cart/), [Invoice](https://glowyx-ui.com/docs/components/invoice/), [Voucher](https://glowyx-ui.com/docs/components/voucher/), [Product Grid](https://glowyx-ui.com/docs/components/product-grid/), [Checkout Parts](https://glowyx-ui.com/docs/components/checkout-parts/), [Product Filters](https://glowyx-ui.com/docs/components/product-filters/) |
| [Typography](https://glowyx-ui.com/docs/categories/typography/) | 24 | 13 | [Prose](https://glowyx-ui.com/docs/components/prose/), [Blockquote](https://glowyx-ui.com/docs/components/blockquote/), [Text](https://glowyx-ui.com/docs/components/text/), [Heading](https://glowyx-ui.com/docs/components/heading/), [Icon Text](https://glowyx-ui.com/docs/components/icon-text/), [Inline Code](https://glowyx-ui.com/docs/components/inline-code/) |

</details>

The [Component Catalogue](Component-Catalogue) names them all.

### 0.2.2: fixes

No new components, and an app that uses 0.2.0 or 0.2.1 doesn't have to change, but for two rare cases that the changelog names first.

- **Safer links:** whatever leads somewhere drops an address that begins with `javascript:`. With React 18 such an address from a stranger could run in the page.
- **Heatmap:** its cells are always drawn when the names of its columns stand upright, and no letter of the names is cut off.
- **Time Zone Select:** it also opens in a browser that is older than one of the time zones.
- **Charts:** they cope with numbers that are extremely small, and with years that no calendar has. One with a log scale no longer stays empty.
- **Trace Chart:** the time that a step waited no longer counts as its own work.
- **Tables saved for a spreadsheet:** a cell that looks like a formula stays text, also when an invisible sign stands before it.
- **Very long texts:** one that is pasted or loaded, with thousands of words or signs in a single line, doesn't stop the page.
- **Events that repeat:** one that comes each month isn't left out in the night when the clock goes back.
- **Speed:** opening a menu beside a long table, adding a row and typing in a field inside it stay quick, and so does typing on a page in App Shell.
- **Without Tailwind CSS:** Description List, enclosed Tabs, Time Picker and the last row of Site Footer have their lines and their space too.
- **One line in Firefox:** Shimmer Text, Gradient Text, Text Highlight, Relative Time and Local Time don't break in two in a box that is as wide as they are.
- **The keyboard's place:** Mobile Nav, Phone Input, Lightbox and Expanding Card leave it where it went while they closed, such as in the heading of a new page.
- **Country Select:** short names, such as Hong Kong, choose their country, also when a browser fills them in.
- **Form:** a server's error doesn't turn up at another field when its own has gone.
- **Narrow places:** a Link, Load More and the buttons at the foot of Mobile Nav break a long word.
- **From right to left:** the number of what has no room stays "+3" in Overflow List, Multi Select, Field Trigger, Reactions and Commit Graph.
- **Smaller ones:** the line of Navbar glides to the next link, the ends of a Meter are round, Navbar, Nav Rail and Page Dots follow the focus ring of the page, Escape ends a drag over a grid of cells, the letters that match in Prompt Commands stay readable with forced colours, a window with a very long list opens sooner, and the animated weather and health icons need no script of their own.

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
