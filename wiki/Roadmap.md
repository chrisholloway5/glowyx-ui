<!-- Written by `npm run sync` from ROADMAP.md. Don't edit it. -->

# Roadmap

Glowyx UI is a free set of ready-made parts for websites and apps that are built with React: buttons, calendars, charts, whole pages and more. This page says what is finished, what is begun and which steps it lacks, and what comes in each version, piece by piece.

**Out now:** version 0.2.2. It is what `npm install glowyx-ui` gives you.

**On this page:**

1. [The goals](#the-goals): how far each one is, in numbers.
2. [Finished and waiting](#finished-and-waiting): what is done and comes with the next version.
3. [Started, not finished](#started-not-finished): all work that is begun, with the steps that are done and those that are missing, the faults we know, and what nobody has tried.
4. [What comes next](#what-comes-next): for each version its pieces by name, the steps, and what it still needs before it can go out.
5. [What is out](#what-is-out): what each version has brought.

A tick means finished and checked. There are no dates: a version comes out when it is finished. Until then a planned piece can still change, get another name, move to another version or fall away.

**All versions:** first those to come, in their order, then those that are out. Each name leads to what is in it.

| Version | Where it stands | Its pieces by name |
|:---|:---|:---|
| [0.3.0: whole templates, sections, fonts and a Figma kit](#030-whole-templates-sections-fonts-and-a-figma-kit) | 11 of 16 points finished | 419 finished, 436 fonts and pairings finished |
| [0.3.1: two more whole templates](#031-two-more-whole-templates) | planned | 5 to come |
| [0.4.0: boards, data grids, effects and colour themes](#040-boards-data-grids-effects-and-colour-themes) | planned | 1 being made, 1,083 to come |
| [0.5.0: maps, networks and 4,000 React components](#050-maps-networks-and-4000-react-components) | planned | 778 to come |
| [0.6.0: 6,000 React components](#060-6000-react-components) | planned | 643 to come |
| [0.2.2: fixes](#022-fixes) | **out, the newest** |  |
| [0.2.1: fixes](#021-fixes) | out |  |
| [0.2.0: from 46 components to 416](#020-from-46-components-to-416) | out |  |
| [0.1.0: the first release](#010-the-first-release) | out |  |

## The goals

| | Released | Finished for 0.3.0 | Being made | Together | Goal | Version | Finished in all |
|:---|---:|---:|---:|---:|---:|:---|:---|
| **React components**, with sections and pages to copy | 417 | +400 | +1 | **818** | 6,000 or more | 0.6.0 | 13 % `■□□□□□□□□□` |
| **Whole templates**: a finished website or app to start from | 0 | +8 | 0 | **8** | 30 or more | 0.6.0 | 26 % `■■□□□□□□□□` |
| **Icons**, each counted once, though every one comes in five styles | 1,245 | +5,840 | 0 | **7,085** | 30,000 or more | 0.6.0 | 23 % `■■□□□□□□□□` |
| **Fonts**, without the pairings | 130 | +402 | 0 | **532** | 1,500 or more | 0.6.0 | 35 % `■■■□□□□□□□` |
| **CSS variables**: settings for colours, sizes and corners | 636 | +633 | 0 | **1,269** | 6,000 or more | 0.6.0 | 21 % `■■□□□□□□□□` |
| **A Figma kit** for designers | 0 | 0 | +1 | **1** | 1 | 0.3.0 | 0 % `▨▨▨▨▨▨▨▨▨▨` |
| **Themes**: ready-made looks | 1 | 0 | 0 | **1** | 180 or more | 0.6.0 | 0 % `□□□□□□□□□□` |
| **Hooks**: small helpers for developers | 102 | +3 | 0 | **105** | 600 or more | 0.6.0 | 17 % `■□□□□□□□□□` |

On 26 December 2026 every goal was made three times as high as before. The earlier ones, such as 2,000 React components, are now steps on the way:

| | 0.2.2, out | 0.3.0 | 0.4.0 | 0.5.0 | 0.6.0 |
|:---|---:|---:|---:|---:|---:|
| React components | 417 | 800 | 2,000 | 4,000 | 6,000 |
| Whole templates | 0 | 7 | 18 | 24 | 30 |
| Icons | 1,245 | 7,000 | 14,000 | 22,000 | 30,000 |
| Fonts | 130 | 500 | 800 | 1,150 | 1,500 |
| CSS variables | 636 | 1,250 | 2,500 | 4,200 | 6,000 |
| Themes | 1 | 1 | 40 | 110 | 180 |
| Hooks | 102 | 105 | 250 | 430 | 600 |

The React components by group, each with a goal of its own for 0.6.0:

| Group | Released | Finished for 0.3.0 | Planned by name | Still without a name | Goal | Finished in all |
|:---|---:|---:|---:|---:|---:|:---|
| Forms and inputs | 66 | +21 | 197 | 276 | 560 | 15 % `■□□□□□□□□□` |
| Dates and times | 21 | +24 | 44 | 101 | 190 | 23 % `■■□□□□□□□□` |
| Data display | 33 | +31 | 257 | 299 | 620 | 10 % `■□□□□□□□□□` |
| Media | 24 | +12 | 89 | 115 | 240 | 15 % `■□□□□□□□□□` |
| Navigation | 28 | +17 | 36 | 94 | 175 | 25 % `■■□□□□□□□□` |
| Layout | 17 | +6 | 21 | 61 | 105 | 21 % `■■□□□□□□□□` |
| Overlays | 19 | +6 | 44 | 61 | 130 | 19 % `■□□□□□□□□□` |
| Feedback | 29 | +15 | 63 | 103 | 210 | 20 % `■■□□□□□□□□` |
| Chat and AI | 22 | +23 | 49 | 106 | 200 | 22 % `■■□□□□□□□□` |
| Commerce | 32 | +30 | 49 | 139 | 250 | 24 % `■■□□□□□□□□` |
| Typography | 11 | +13 | 32 | 84 | 140 | 17 % `■□□□□□□□□□` |
| Tools for themes | 0 | 0 | 17 | 3 | 20 | 0 % `□□□□□□□□□□` |
| Charts | 56 | +15 | 136 | 183 | 390 | 18 % `■□□□□□□□□□` |
| Text effects | 9 | +7 | 35 | 54 | 105 | 15 % `■□□□□□□□□□` |
| Background effects | 6 | +3 | 63 | 88 | 160 | 5 % `□□□□□□□□□□` |
| Interactive effects | 23 | +12 | 96 | 134 | 265 | 13 % `■□□□□□□□□□` |
| Animated icons | 20 | +18 | 124 | 148 | 310 | 12 % `■□□□□□□□□□` |
| Sections and pages for websites | 0 | +86 | 442 | 482 | 1,010 | 8 % `□□□□□□□□□□` |
| Sections and pages for apps | 1 | +41 | 431 | 547 | 1,020 | 4 % `□□□□□□□□□□` |
| Sections and pages for shops and bookings | 0 | +20 | 121 | 119 | 260 | 7 % `□□□□□□□□□□` |
| **Together** | 417 | +400 | 2,346 | 3,197 | 6,360 | 12 % `■□□□□□□□□□` |

- **Released** is what the newest version has.
- **Finished for 0.3.0** is new and checked, and waits for that version. You can't install it yet.
- **Being made** is begun, built or drawn, and not checked. Some of it won't pass, or will be made anew. [Which steps it lacks](#started-not-finished) stands below.
- **Together** is all three.
- **Finished in all** holds what is released or finished against the goal. Each full square is a tenth of it, and each striped one a tenth that is being made.
- A component counts once: the same one in another size or colour isn't a new one, and neither is a helper that only other components use. The first row is a little higher than the number in the readme, which leaves out the sections and pages.
- **Still without a name** is what a group's goal wants beyond the pieces that are planned. A piece gets its name once we know whom it helps, and that nothing here does the same already. [How the names are found](#from-2000-to-6000-react-components) stands below. Together the groups want a few more than the goal, because some planned pieces end as a part of another one.
- An icon counts once too, not once for each of its five styles. Pairings, which are fonts that go well together, don't count as fonts.
- A script counts all of this from the files, each time something is finished, and this page is brought up to date with it. What is being made was last counted on 26 December 2026.

### More than components

A library gets better by other things too. If a group above runs out of good ideas, its goal gets smaller, and the time goes into this list. We never fill a number with near copies.

| | Out now | 0.4.0 | 0.5.0 | 0.6.0 |
|:---|---:|---:|---:|---:|
| **Which one do I take?** A page for each job, such as "choose one of many", with the components for it side by side | 0 | 40 | 80 | 120 |
| **Recipes** that join several components to something real, such as an upload that can pause | 0 | 30 | 75 | 150 |
| **Illustrations** for empty pages, errors and first steps, in the colours of your theme | 19 | 80 | 160 | 300 |
| **Patterns and backdrops** to use without JavaScript | 0 | 40 | 100 | 200 |
| **Whole e-mails,** such as a receipt, an invitation and a new password | 0 | 10 | 25 | 40 |
| **Languages** for all words of the components, each read by somebody who speaks it | 1 | 3 | 8 | 15 |
| **Helpers for your own tests,** such as one that picks a date in our calendar | 0 | 20 | 40 | 60 |
| **Sets of example data:** people, goods, orders, messages and figures | 0 | 10 | 20 | 30 |
| **Starter apps,** each for another framework | 1 | 3 | 5 | 8 |

And these, which are there once:

- [ ] For 0.4.0: a command that says whether a component you copied has been mended since, and shows what changed.
- [ ] For 0.4.0: the whole catalogue as data, with the props, variables and examples of every component in one file, for editors and other tools.
- [ ] For 0.4.0: one provider that gives all components their words, so that a language is set in a single place.
- [ ] For 0.5.0: themes from and into the common file format for design tokens.
- [ ] For 0.5.0: the docs of a version as one file to take along.
- [ ] For 0.6.0: pictures of every component before and after a change, so that we see when a look moves by mistake.

### What large companies need

Glowyx UI should be good enough for the most demanding teams: a bank, a hospital, a town hall, a factory with ten thousand screens a day. They need more than many components. A step without a tick isn't there yet, however it sounds.

**Heavy work with a lot of data:**

- [ ] For 0.4.0: a data grid for 100,000 rows and more, which the server sends part by part, with groups, fixed columns, ranges of cells, editing, and copying to and from a spreadsheet.
- [ ] For 0.4.0: plans over time, with Gantt, Resource Scheduler and boards, by mouse, touch and keyboard.
- [ ] For 0.4.0: a trial run before a change to many records, and afterwards a list of what went through and what didn't.
- [ ] For 0.5.0: a sheet with formulas, a pivot table, a form builder, a viewer for documents, and an import that finds the mistakes in ten thousand rows before anything is saved.
- [ ] For 0.6.0: a canvas for workflows, and dashboards that people arrange themselves.
- [ ] With each version from 0.4.0 on: how fast it is, measured the same way every time and written down in the docs. What got slower is mended before the version goes out.

**Many companies, roles and rules in one app:**

- [ ] For 0.4.0: screens for sign-in through the company, people and groups from its directory, roles with a table of rights, and somebody who acts for somebody else, with a clear sign of it.
- [ ] For 0.4.0: a log of who did what, approvals by two people, reviews of who still needs access, and how long data is kept.
- [ ] For 0.4.0: what happens when two people change the same thing: who is on this record, what the other one changed, and which of the two stays.
- [x] Names for all of these pieces, and for what else such apps need: 210 pieces, found by going through twenty kinds of them screen by screen.

**Whole templates for companies:** Customer Management, Identity and Access, Staff Portal and System Monitoring [for 0.4.0](https://github.com/chrisholloway5/glowyx-ui/blob/main/docs/roadmap/0.4.0.md#whole-templates). Purchasing, Warehouse, Insurance Claims and Public Services [for 0.5.0](https://github.com/chrisholloway5/glowyx-ui/blob/main/docs/roadmap/0.5.0.md#whole-templates). Health Care and Banking [for 0.6.0](https://github.com/chrisholloway5/glowyx-ui/blob/main/docs/roadmap/0.6.0.md#whole-templates). Each has sample data and shows where your server comes in.

**Proof that a buyer can check:**

- [x] Signed packages that show from which commit they were built.
- [x] No tracking, and nothing is sent by itself.
- [x] A guide to a Content Security Policy.
- [ ] For 0.4.0: every component tried in a browser under a strict policy, and a list of those that need an exception.
- [ ] For 0.4.0: a list of everything that is in the package, with its licences, in a common format (an SBOM), beside each release.
- [ ] For 0.4.0: the licences of all icons and fonts in the same list, not only those of code.
- [ ] For 0.4.0: a page with ready answers to the usual questions about security, so that a buyer needn't write to us for them.
- [ ] For 0.4.0: a table of the versions of React, Next.js, TypeScript and the browsers that each release was tried with, and how much of the code the tests reach.
- [ ] For 0.4.0: a plan for the next twelve months that also says what we won't do.
- [ ] Before 0.5.0: [trials with real screen readers and phones](#without-a-version-yet). Without them, the next step is worth little.
- [ ] For 0.5.0: a report on accessibility for each criterion of WCAG 2.2, in the form that public bodies ask for: EN 301 549 in Europe, Section 508 in the United States. It says what we tested and how, what we didn't, and what is left to your app.
- [ ] For 0.5.0: warnings about weaknesses in a form that a machine can read.

**Calm for years:**

- [ ] For 0.4.0: what may change in which version, and how long an old name goes on working.
- [ ] For 0.4.0: when a name or a prop changes, a command that changes it in your code.
- [ ] For 0.5.0: two versions on one page, for companies whose app is built by several teams, tried in a browser.
- [ ] For 0.5.0: a guide to installing it without the internet, or from a company's own registry.
- [ ] For 1.0: which versions get fixes, and for how long. We promise it only when we can keep it.

**Every brand and every country:**

- [ ] For 0.4.0: three densities for the whole app, from roomy to compact, for people who work in it all day.
- [ ] For 0.5.0: several brands in one app, each with its own theme, and their contrast checked.
- [ ] For 0.5.0: a theme with very strong contrast.
- [ ] For 0.6.0: calendars other than the Gregorian one, such as the Islamic, the Buddhist and the Japanese.

### More ways to use it

We went through about sixty kits for the web and for phones, and asked what people get there and not here. Of single components little was left: seventeen for the web, which have a name now, and the pieces under [iPhone and iPad](#iphone-and-ipad). The larger ideas are worth more. We take over ideas, never a design, a name or code.

**For every look:**

- [ ] For 0.4.0: families of colours, each in twelve steps, and each step with a job, such as a quiet background, a border, a button or text on top of it. By day and by night, solid and see-through.
- [ ] For 0.5.0: the same colours stronger on screens that can show them.
- [ ] For 0.5.0: the look for pages without React: classes for plain HTML, such as buttons, fields, cards and tables.
- [ ] For 0.5.0: every component without its look, for teams that bring their own. The keys, the focus and the names for a screen reader stay.
- [ ] For 0.5.0: a theme that is changed in Figma arrives in your code by itself, as a change for you to look at.

**For every app:**

- [ ] For 0.4.0: sizes, words and other props set once for the whole app or a part of it.
- [ ] For 0.4.0: each inner part of a component can be reached with props and classes of your own, and its page in the docs shows which part is which when you point at it.
- [ ] For 0.4.0: switches that turn on a coming change early, for one part of an app or for all of it, so that a new version brings no surprise.
- [ ] For 0.5.0: charts as pictures that a server makes, for e-mails and reports.
- [ ] For 0.5.0: one small interface between your server and our tables, forms and pages, with ready ones for the usual kinds of servers. With it come undo after saving, rights, changes that others make at the same time, and a list of what was deleted.
- [ ] For 0.5.0: a command that looks at a sample of your data and writes the first table, form and page for it, as code for you to change.
- [ ] For 0.5.0: every component tried inside a frame, in a shadow root and in a second window.
- [ ] For 0.6.0: a board on our website on which you put our screens together into an app, look at it on your phone, and take the code along.

**For everybody who learns it:**

- [ ] For 0.4.0: a hundred short answers to "How do I …?".
- [ ] For 0.4.0: guides to Storybook, Vitest and Jest.
- [ ] For 0.4.0: how far each component was tested, on its own page: by scripts, by keys, with a screen reader and on a real phone, each with its date.
- [ ] For 0.4.0: a guide to words: errors, buttons and empty pages in plain English.
- [ ] For 0.5.0: what each component does, step by step and with the expected result, taken from our tests, and a button that plays the steps on the page. The forty that are used most come first.
- [ ] For 0.5.0: guides to charts: which one answers which question, and how scales and colours mislead.
- [ ] For 0.5.0: rules for your linter that find a missing name or an old prop while you type.
- [ ] For 0.6.0: a page with what others have built for it, and a start for an extension of your own.

### iPhone and iPad

The components work in Safari's engine and on a screen as small as a phone's, and tests try both with every change. That isn't enough to feel at home on an iPhone, and nobody has tried them on a real one yet.

**On the web, in Safari and from the home screen:**

- [ ] For 0.4.0: a theme for phones, with large titles, rounded groups and see-through bars. The look is our own, with the font of the device.
- [ ] For 0.4.0: seven more components, such as a title that moves into the bar while one scrolls, a lock with a code, a strip of tools over the keyboard, and a pill that shows what runs now. Action sheets, wheels to turn, swipes on rows, tabs at the foot and sheets that stop at several heights are there already.
- [ ] For 0.4.0: a trial on a real iPhone and a real iPad: with VoiceOver, with the largest text, with the keyboard over a field, and with a swipe from the edge.
- [ ] For 0.4.0: a guide to an app on the home screen: its icon, the first picture, the bar at the top, the room around the notch, and work without a network.
- [ ] For 0.5.0: 24 more whole screens for phones, such as a player, a calendar, tickets and cards, a journey as it happens, and a visit to a customer.
- [ ] For 0.5.0: a layout for phones that fold, with buttons and words kept clear of the crease.
- [ ] For 0.5.0: a whole template of an app for phones, Trip Companion: a journey with friends in fourteen pages, with the plan, a map, tickets and shared costs, also without a network.

**In apps from the App Store:**

- [ ] For 0.5.0: a starter that puts an app with our components into the App Store, tried in the iPhone simulator.
- [x] The thirty components for a trial with React Native are chosen, in the order in which they are tried: Button, Text, Input and Field come first.
- [ ] For 0.5.0: that trial, in a package of its own, with the same names, props and themes as here. Every component is built and tested on an iPhone simulator.
- [ ] After the trial we decide how many follow, and the number stands here.

## Finished and waiting

Checked, and brought together on [a branch of its own](https://github.com/chrisholloway5/glowyx-ui/tree/pieces). `npm install glowyx-ui` doesn't have it yet.

**855 pieces wait for 0.3.0.** [The page on 0.3.0](https://github.com/chrisholloway5/glowyx-ui/blob/main/docs/roadmap/0.3.0.md) says of each what it is.

<details>
<summary>Components: 198</summary>

- **Forms and inputs:** Angle Slider, Async Combobox, Checkbox Tree, Filter Bar, Floating Label, Key Value Editor, Mentions Input, Message Form, Query Builder, Question Matrix, Repeater, Request Builder, Schema Form, Share Actions, Signature Pad, Signup Form, Split Input, Theme Toggle, Transfer List, Tree Select, Unit Input
- **Dates and times:** Add to Calendar, Appointment Picker, Countdown, Date Filter, Date Text Input, Date Tile, Date Time Picker, Day Heading, Due Date, Duration Field, Event Calendar, Event Calendar Agenda, Event Calendar Month, Event Calendar Week, Event Form, Event Tray, Interval Timer, Period Stepper, Recurrence Editor, Resource Scheduler, Time Grid, Time Range Field, Time Slots, Weekday Picker
- **Data display:** Activity Feed, Article Parts, Avatar Group, Barcode, Contact Details, Data Table, Data Table Cards, Data Table Cells, Data Table Columns, Data Table Export, Diff Viewer, Email Code, Empty Illustrations, Error Illustrations, Feed, JSON Viewer, Kanban, Link Preview, Live Value, Org Chart, Parameter List, Person Parts, Question List, Quote Parts, Record Panel, Sortable Tree, Support Table, Swipe Actions, Tree View, Virtual Table, Vote
- **Media:** Audio Recorder, Carousel, Clip Feed, Email Image, File Preview, Image Cover, Image Gallery, Locator Map, Logo, Media Picker, Pan Zoom, Photo Grid
- **Navigation:** Back Link, Command Palette, Course Outline, Email Foot, Exam Navigator, Language Switcher, Mega Menu, Navigation Menu, Pull to Refresh, Route Announcer, Scroll Progress, Shortcuts Help, Synced Tabs, Task List, User Menu, Wizard, Workspace Switcher
- **Layout:** Backdrop, Bento Grid, Email Columns, Email Frame, Masonry, Section Parts
- **Overlays:** Action Sheet, Floating Window, Help Panel, Responsive Popover, Session Timeout, Tour
- **Feedback:** Anchored Toast, Bars Loader, Dots Loader, Edit Notice, Grid Loader, Locked Content, Notification Center, Notification List, Password Strength, Progress Sections, Pulse Loader, Quick Exit, Status Button, Task Tray, Watermark
- **Chat and AI:** Agent Question, Agent Run List, Agent Screen, Answer Feedback, Artifact, Ask Selection, Attachment, Change Review, Chat Notice, Citation, Conversation, Generated Label, Inline Assist, Message Actions, Message Versions, Model Picker, Prompt Suggestions, Reasoning, Sandbox Preview, Sources, Streaming Text, Thinking Indicator, Tool Call
- **Commerce:** Address Check, Address Form, Allergen Filter, Balance Card, Bundle Picker, Buy Box, Cart, Checkout Parts, Delivery Estimate, Email Button, Email Lines, Goods Shelf, Invoice, Journey Card, Nutrition Table, Payment Method Picker, Payment Schedule, Plan Picker, Product Compare, Product Filters, Product Grid, Region Picker, Review Form, Shipping Options, Size Guide, Store Credit, Tax ID Field, Transaction List, Transfer Details, Voucher
- **Typography:** Blockquote, Email Text, Font Pairing Picker, Font Specimen, Footnotes, Heading, Heading Anchor, Heading Group, Icon Text, Inline Code, Numbered Clauses, Prose, Text

</details>

<details>
<summary>Charts: 15</summary>

Adjacency Matrix, Arc Diagram, Chart Export, Combined Chart, Correlation Matrix, Drill-Down Bar Chart, Histogram, Marimekko Chart, Pyramid Diagram, Radar Chart, Radial Bar Chart, Share Bar, Slope Chart, Sunburst Chart, Venn Diagram

</details>

<details>
<summary>Effects: 24</summary>

- **Text effects:** Animated Underline, Media Text, Outline Text, Scramble Text: on hover, Split Text: order, Spoiler Text, Text Ring, Wave Text, Weight Text
- **Background effects:** Media Backdrop, Pause Motion, Texture
- **Interactive effects:** Confetti, Curtain Reveal, Enter and Exit, Floating Reactions, Preview List, Scroll Stage, Scroll Story, Shine Sweep, Sideways Scroll, Smooth List, Sticky Cards, View Swap

</details>

<details>
<summary>Animated icons: 18</summary>

Animated Actions, Animated Alerts, Animated Arrows, Animated Communication, Animated Files, Animated Navigation, Animated People, Animated Transfers, Assistant State Icon, Cart Fill Icon, Cloud State Icon, Document State Icon, Level Icons, Message State Icon, Mood Face Icon, Parcel State Icon, Pie Progress Icon, Sort Icon

</details>

<details>
<summary>Sections and pages for websites: 86</summary>

- **Heroes:** Full Picture Hero, Hero with a Screen Below, Portfolio Hero, Statement Hero
- **Landing pages:** CV Page
- **Headers and footers:** Announcement Line, Directory Footer, Documentation Footer, Documentation Header, Floating Site Header, Footer with Email Address, Footer with Large Name, Footer with Newsletter, Footer with the Way and the Hours, Full Screen Menu Header, One-page Header, Page Opening, Page Opening with Facts, Product Footer, Publication Footer, Publication Header, Shop Footer, Shop Header, Simple Footer, Simple Site Header, Site Footer with Columns, Site Header for One Task, Site Header over a Picture, Site Header with Menus
- **Features:** Bento: A Place at a Glance, Bento: Picture Mosaic, Feature Beside a Picture, Features in a Grid, Features in Rows, Features in Tabs, Features: Selected Work, Features: Services List, Features: Strip of Promises, How It Works: Down the Page, Steps in a Row
- **Pricing:** Pricing Cards, Pricing Table
- **Customers and proof:** Case Study, Customer Stories, Logos in a Row, Logos: Moving Rows, Numbers in a Row, Numbers: With a Story, Single Testimonial, Testimonial: Portrait and Results, Testimonials in a Grid, Testimonials: Slides
- **Contact and calls to action:** Call to Action in One Row, Call to Action: Over Light, Centred Call to Action, Contact Form and Facts, Contact: About a Project, Contact: Book a Talk, Contact: Where We Are, Newsletter: Choose What Comes, Newsletter: One Line, Newsletter: See the Last One, Questions in One Column, Questions with a Person
- **Articles and docs:** API Reference Page, Article Opening, Article: About the Author, Article: Ending, Article: Read Next, Article: Whole Page, Author: Page, Blog: By Year, Blog: Front Page, Blog: Titles and Dates, Blog: Topic Page, Changelog, Documentation Home Page, Documentation Page
- **Company and small pages:** Job Page, Legal Page, Page Not Found, Site Search Results, Team Portraits, Team: Few and Large, Team: With Free Places, What’s On

</details>

<details>
<summary>Sections and pages for apps: 41</summary>

- **Dashboards:** Figures in a Row, Needs You Now, Start Page, Trend with a Breakdown
- **Sign-in and first steps:** Accept an Invitation, Check Your Inbox, Forgot Password, Invite People, New Password, Sign-in Card, Sign-up Card, Two-step Challenge, Verify Code
- **Settings:** Account Settings, Appearance Settings, Billing Settings, Change Plan, Devices and Sessions, Members, Notification Settings, Password Settings, Profile Settings, Security Settings, Settings on One Page, Settings Shell, Two-step Setup
- **Work screens:** Bulk Change, Create Form, Export Dialog, Quick Create Drawer, Record Page, Report Page, Sidebar Shell, Table Screen, Table with Detail Panel
- **AI:** AI: ask your documents, AI: chat, AI: project space, AI: start
- **Messages and media:** Confirm Address Email, Digest Email

</details>

<details>
<summary>Sections and pages for shops and bookings: 20</summary>

- **Shop:** Cart Drawer, Cart Page, Category Tiles, Checkout in Steps, Delivery and Returns, Dish Options, Food Checkout, Order Confirmation, Order List, Order on Its Way, Parcel Tracking, Product Details, Product List, Product Page, Product Reviews, Product Shelf, Restaurant Menu to Order, Send Something Back, Shop Campaign
- **Bookings and tickets:** Table Booking

</details>

<details>
<summary>Whole templates: 8</summary>

Admin Panel, Agency, AI Chat, Documentation, Magazine, Portfolio, Restaurant, Software Product

</details>

<details>
<summary>For developers: 9</summary>

- **Hooks:** useEventDrag, useRouterLinks, useWebFont
- **Helpers without a page of their own:** Gantt Scale, Hierarchy Trail, ICS, Parse ANSI, Theme Derive, Theme Export

</details>

<details>
<summary>Fonts: 436</summary>

- **Without serifs:** ABeeZee, Albert Sans, Alegreya Sans, Alumni Sans, Andika, Antonio, Anybody, Arimo, Arsenal, Asap, B612, Barlow, Cabin, Cal Sans, Cantarell, Carlito, Chivo, Commissioner, Didact Gothic, Dosis, Epilogue, Exo 2, Familjen Grotesk, Fira Sans, Fjalla One, Funnel Sans, Gabarito, Geologica, Golos Text, Host Grotesk, Inclusive Sans, Jost, Julius Sans One, Karla, Kumbh Sans, League Gothic, League Spartan, Libre Franklin, Maven Pro, Merriweather Sans, Mozilla Text, Mulish, National Park, Nunito Sans, Overpass, Oxygen, Parkinsans, Philosopher, PT Sans, Quattrocento Sans, Questrial, Radio Canada, Rajdhani, Red Hat Display, Red Hat Text, Reddit Sans, Roboto Flex, Saira, Schibsted Grotesk, Signika, Sofia Sans, Sora, Special Gothic, Spline Sans, SUSE, Teko, Tenor Sans, TikTok Sans, Titillium Web, Ubuntu Sans, Urbanist, Varela Round, Wix Madefor Text, Yanone Kaffeesatz, Ysabeau
- **With serifs:** Alegreya, Andada Pro, Baskervville, Bona Nova, Brygada 1918, Cardo, Castoro, Crimson Pro, Domine, Eczar, Faustina, Forum, Gelasio, Gentium Plus, GFS Didot, Gloock, Ibarra Real Nova, IBM Plex Serif, IM Fell English, Inria Serif, Libertinus Serif, Libre Bodoni, Libre Caslon Display, Libre Caslon Text, Marcellus, Noticia Text, Noto Serif Display, Old Standard TT, Petrona, Piazzolla, Platypi, Prata, PT Serif, Quattrocento, Roboto Serif, Rufina, Sorts Mill Goudy, Vollkorn, Yeseva One, Young Serif, Yrsa
- **With heavy serifs:** Aleo, Arvo, Besley, Bevan, BioRhyme, Bree Serif, Crete Round, Hepta Slab, Josefin Slab, Montagu Slab, Patua One, Podkova, Rokkitt, Ultra
- **For code:** Anonymous Pro, Azeret Mono, B612 Mono, Chivo Mono, Cousine, Cutive Mono, DM Mono, Fira Mono, Google Sans Code, Inconsolata, Intel One Mono, Kode Mono, Lilex, M PLUS 1 Code, Major Mono Display, Nanum Gothic Coding, Overpass Mono, PT Mono, Red Hat Mono, Reddit Mono, Share Tech Mono, Sometype Mono, Spline Sans Mono, Ubuntu Sans Mono, Xanh Mono
- **For headlines:** Allerta Stencil, Audiowide, Bangers, Berkshire Swash, Black Ops One, Bubblegum Sans, Bungee, Calistoga, Caprasimo, Chewy, Cinzel Decorative, Climate Crisis, Codystar, Comfortaa, Creepster, DynaPuff, Flow Circular, Funnel Display, Gluten, Grenze Gotisch, Handjet, Honk, Imbue, Italiana, Jacquard 24, Jersey 10, Kalnia, Lilita One, Luckiest Guy, Metal Mania, Michroma, Micro 5, Monoton, Mountains of Christmas, MuseoModerno, Nabla, Oxanium, Pirata One, Poiret One, Press Start 2P, Redacted, Righteous, Rubik Glitch, Russo One, Rye, Saira Stencil, Silkscreen, Six Caps, Sixtyfour, Sniglet, Special Elite, Special Gothic Expanded One, Staatliches, Stardos Stencil, Syncopate, Tektur, Tilt Neon, Tilt Warp, Tiny5, Titan One, Uncial Antiqua, UnifrakturMaguntia, VT323, Wallpoet
- **Handwriting:** Alex Brush, Allura, Amatic SC, Architects Daughter, Bad Script, Ballet, Balsamiq Sans, Cabin Sketch, Comic Neue, Cookie, Courgette, Covered By Your Grace, Gloria Hallelujah, Gochi Hand, Homemade Apple, Indie Flower, Kaushan Script, Lobster, Marck Script, Merienda, Mr Dafoe, Neucha, Oleo Script, Parisienne, Patrick Hand, Pinyon Script, Playball, Playpen Sans, Playwrite DE Grund, Playwrite FR Trad, Playwrite GB S, Reenie Beanie, Rock Salt, Sacramento, Satisfy, Shadows Into Light, Tangerine, Yellowtail
- **For other scripts than Latin:** Abhaya Libre, Abyssinica SIL, ADLaM Display, Alef, Alexandria, Almarai, Aref Ruqaa, Arima, Assistant, Atma, Bai Jamjuree, Baloo 2, Baloo Bhaina 2, Baloo Da 2, Baloo Tamma 2, Battambang, BIZ UDPGothic, BIZ UDPMincho, Black Han Sans, Cactus Classical Serif, Catamaran, Chakra Petch, Changa, Charm, Chilanka, Chiron Hei HK, Chiron Sung HK, Chonburi, David Libre, Dela Gothic One, Do Hyeon, Dongle, DotGothic16, El Messiri, Estedad, Gaegu, Galada, Gayathri, Gothic A1, Gowun Batang, Gowun Dodum, Gulzar, Hachi Maru Pop, Hahmlet, Hanuman, Hind, Hind Guntur, Hind Madurai, Hind Mysuru, Hind Siliguri, Hind Vadodara, Huninn, IBM Plex Sans Thai Looped, Itim, Jua, K2D, Kaisei Opti, Kantumruy Pro, Karantina, Karma, Kavivanar, Klee One, Kosugi Maru, Koulen, Lalezar, Lateef, LINE Seed JP, Long Cang, LXGW Marker Gothic, M PLUS 1p, Ma Shan Zheng, Mali, Mandali, Manjari, Marhey, Markazi Text, Martel, Menbere, Miriam Libre, Mitr, Modak, Mogra, Moul, Mukta Mahee, Nanum Gothic, Nanum Myeongjo, Nanum Pen Script, Noto Kufi Arabic, Noto Rashi Hebrew, Noto Sans Adlam, Noto Sans Canadian Aboriginal, Noto Sans Cherokee, Noto Sans Javanese, Noto Sans Meetei Mayek, Noto Sans Syriac, Noto Sans Thaana, Noto Sans Tifinagh, Noto Serif Armenian, Noto Serif Bengali, Noto Serif Devanagari, Noto Serif Ethiopic, Noto Serif Georgian, Noto Serif Gujarati, Noto Serif Gurmukhi, Noto Serif Hebrew, Noto Serif Kannada, Noto Serif Khmer, Noto Serif Lao, Noto Serif Malayalam, Noto Serif Oriya, Noto Serif Sinhala, Noto Serif Tamil, Noto Serif Telugu, Noto Serif Thai, Noto Serif Tibetan, Nuosu SIL, Padauk, Pridi, Prompt, Ramabhadra, Rasa, Readex Pro, Reem Kufi, RocknRoll One, Rozha One, Scheherazade New, Secular One, Shippori Mincho, Stick No Bills, Suez One, Suranna, Tajawal, Taviraj, Tiro Bangla, Tiro Devanagari Hindi, Tiro Gurmukhi, Tiro Kannada, Yaldevi, Yatra One, Yusei Magic, ZCOOL KuaiLe, ZCOOL QingKe HuangYou, ZCOOL XiaoWei, Zen Maru Gothic, Zen Old Mincho
- **Pairings:** Amharic Pairing, Arabic Pairing, Arcade Pairing, Archive Pairing, Bengali Pairing, Chinese Pairing, Classroom Pairing, Cockpit Pairing, Company Pairing, Contrast Pairing, Deco Pairing, Diner Pairing, Handbook Pairing, Handset Pairing, Hebrew Pairing, Hindi Pairing, Hong Kong Pairing, Invitation Pairing, Japanese Pairing, Korean Pairing, Letterpress Pairing, Literary Pairing, Orbit Pairing, Persian Pairing, Round Japanese Pairing, Runway Pairing, Saloon Pairing, Scoreboard Pairing, Siblings Pairing, Tamil Pairing, Tavern Pairing, Telugu Pairing, Terminal Pairing, Thai Pairing

</details>

Finished too, beside these pieces:

- **A command, `glowyx-ui sources`:** it tells Tailwind CSS which components an app uses, so that its stylesheet holds those alone.
- **Avatar:** a group can have a limit, with a number for the rest and a list of everybody.
- **Progress:** sizes, tones, steps to count, and what is ready ahead.
- **Scramble Text** plays when the link or button around it is hovered. **Split Text** and **Blur Text** begin in the middle, at the end, at both ends or in a scattered order.
- **Sample Pictures** has ten more scenes, and a new set of drawn portraits stands in for photographs of people.
- **Effects that never stop** can be paused together, for a whole page or a part of it.

## Started, not finished

| What | For | Steps done |
|:---|:---|:---|
| [Components that are being made](#components-that-are-being-made) | 0.3.0 | 1 of 5 |
| [The first whole template: Software Product](#the-first-whole-template-software-product) | 0.3.0 | 14 of 14 |
| [From 2,000 to 6,000 React components](#from-2000-to-6000-react-components) | 0.4.0 | 5 of 12 |
| [Icons: from 1,245 to 30,000](#icons-from-1245-to-30000) | 0.3.0 | 9 of 12 |
| [The Figma kit](#the-figma-kit) | 0.3.0 | 8 of 11 |
| [A stylesheet with only what an app uses](#a-stylesheet-with-only-what-an-app-uses) | 0.3.0 | 3 of 4 |
| [The rich text editor](#the-rich-text-editor) | 0.4.0 | 1 of 5 |

A tick in this part means that the step is done. The whole is checked when it has all of its ticks. A step that turns up later is added here, and the branches change every day, so what they hold may not work yet.

### Components that are being made

For 0.3.0, but for a few that are planned for later. Most of them come to GitHub when they are checked.

- [x] A first version of each one below.
- [ ] Tests, examples and docs for those that still lack them.
- [ ] A second look at each, by somebody who didn't build it. What is waiting for it has a list of what to look at.
- [ ] Repairs of what that look finds, each with a test.
- [ ] Bringing them together with the rest.

Counted on 26 December 2026.

<details>
<summary>Begun, and not finished: 1</summary>

- **Rich Text Editor** (forms and inputs): Formatted text with headings, lists and links, for comments, articles and mails.

</details>

### The first whole template: Software Product

For 0.3.0. A website for a software product, to change into your own. What it has so far is on [the branch where 0.3.0 gathers](https://github.com/chrisholloway5/glowyx-ui/tree/pieces), so it counts as finished above. It isn't complete before these steps are done.

- [x] The front page, the prices, four pages about features, a page to get in touch, and one for a wrong address.
- [x] A form to sign up that knows which plan somebody chose, and keeps what was typed before the page was awake.
- [x] The name, the logo, the plans and the features stand in one file each.
- [x] A readme that says how to make it yours, what isn't real yet, and what to do before it goes online.
- [x] A review and a trial from scratch, which found 32 faults, in the template and in what builds it. The worst one stopped the finished website from building.
- [x] All 32 are mended.
- [x] The branches are brought together: the command, what all templates share, the sections, the template.
- [x] A second trial outside this repository: a copy, the install, the build, and a website that answers on every page.
- [x] A page with news about the product and a feed of them. The few that need more than a line have a page of their own, and whoever likes mail better can leave an address.
- [x] Pages for terms and privacy, with words that say they are samples.
- [x] Eight small screens of the product, made from real components, in place of drawn scenes. Each comes by day and by night, with a part that can be read on a phone.
- [x] The same trial in a browser, with a press on each form, link and button: on a phone's width and a wide window, by day and by night, with the keyboard alone, from right to left, and below a path.
- [x] A small fault: a free plan that holds a single event said "1 events a year", and the form to get in touch said "1 characters left".
- [x] A page on the docs site with a preview and a download.

### From 2,000 to 6,000 React components

For 0.4.0. The goals have grown threefold, and these steps make room for them. Until they are done, the numbers for 0.5.0 and 0.6.0 are what we aim at, and no promise.

**The names:**

- [x] A goal for every group, counted by a script.
- [x] A look at what people build in twenty kinds of apps, and at which of those jobs other kits help with. We take over jobs, never a design, a name or code.
- [x] Names for 574 more pieces and for the sixteen templates that had none, each with one sentence, and each held against the whole list, so that nothing comes twice.
- [x] The same for 488 charts, effects, animated icons, hooks and sections for websites, shops and bookings.
- [x] A look through about fifty more kits for the web and for phones: 23 names, a template for a phone app, and [ideas that are worth more than single components](#more-ways-to-use-it).
- [ ] Names for what 0.5.0 still lacks, and then 0.6.0.
- [ ] A look at the goals that may be too high for honest pieces. In nine groups the good ideas ran out before the goal did, layout, navigation, text effects and background effects among them. The same thing in another size or colour doesn't count as a new one. Where the names run out, the goal gets smaller on this page, and the time goes into [other things](#more-than-components).

**The room:**

- [ ] The docs at more than one address. One website of ours can hold 1 GB, and 6,000 pages need more, however light they get. The old links go on working.
- [ ] Lighter pages in the docs: examples that are drawn when somebody comes near them, and shorter class names in the frame around them.
- [ ] A stylesheet with only what an app uses. With every component in it, the whole one would become several times as heavy as today.
- [ ] A package that installs and opens in an editor as fast as now, measured with 2,000 components before more come.
- [ ] Checks on GitHub that look only at the pieces that a change touches, and at all of them before a release.

**The rule for every piece,** however many there are: a page of its own, tests in three browser engines, light and dark, a phone, the keyboard, a screen reader's view, right to left, and a second look by somebody who didn't build it.

### Icons: from 1,245 to 30,000

For 0.3.0 come 7,000 or more, and all of them for 0.6.0. [The page on the icons](https://github.com/chrisholloway5/glowyx-ui/blob/main/docs/roadmap/icons.md) has the numbers of each category, and the names of those that are still to be drawn and have one. The list was made for 10,000, so most of the other 20,000 still need a name.

- [x] More than 7,000 icons are drawn, in the same five styles. Many belong to one of 311 families: a file, a calendar or a person with all the marks that apps need.
- [x] A check that finds two that look alike, and parts that can't be seen.
- [x] The docs page for so many is built.
- [x] A look at every new drawing, by somebody who hadn't drawn it: is it right, can it be read when it is small, and does it look like one of the set?
- [x] Going through the remarks of the check: each is mended, or has a reason to stay.
- [x] Search words for all of them, so that people find an icon by what they call it.
- [x] Measuring the package with all of them: its size, how fast an editor stays, and an app that updates.
- [x] Trying the docs page in a browser with the whole set: the first view, search, copy, keys and a phone.
- [x] Bringing them together with the rest of 0.3.0.
- [ ] The rest up to 10,000, from the list that is there.
- [ ] A list for the next 20,000: first whole families with the marks that apps need, then trades, places, food, plants, animals, sports, machines and signs.
- [ ] A way to install a part of the icons, so that an app doesn't download 30,000 for the ten that it shows.

### The Figma kit

For 0.3.0. It is made and checked as far as that goes without Figma. What is left needs Figma itself. The steps for it come with 0.3.0.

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
- [ ] A last run with all that is in 0.3.0.

### A stylesheet with only what an app uses

For 0.3.0.

- [x] The command `glowyx-ui sources`, for apps with Tailwind CSS, and how to use it in the docs.
- [x] Repairs after a review: folders with names such as `public` or `build`, linked folders, Markdown files, comments inside an import, and an app that lives in `src`.
- [x] Bringing these repairs together with the rest of 0.3.0.
- [ ] A trial on Linux, and one with pnpm.

### Files that prove where they come from

This needs no version.

- [x] Every version on npm since 0.1.0 is signed with where and how it was built.
- [x] The package and its proof as files of the three [releases](https://github.com/chrisholloway5/glowyx-ui/releases) that were out by 26 December 2026.
- [x] A release adds the same files by itself, and [the security page](https://github.com/chrisholloway5/glowyx-ui/blob/main/SECURITY.md#check-the-package-you-have) says how to check one.
- [x] The first release that does it, which is 0.2.2.
- [x] Once a week, a long round of tests with inputs that nobody thought of.
- [x] That round without a fault, on 26 December 2026. The first one had found three, which 0.2.2 mends.
- [ ] The [OpenSSF Best Practices](https://www.bestpractices.dev/projects/18728) badge: the project is registered. All answers but two are written, and none is sent.

### Easier to find and to try

This needs no version.

- [x] The entries for the shadcn registry directory and for lists of React libraries are written.
- [x] A repair of our registry's list: `npx shadcn search` finds the components, also on the live site.
- [x] Sending the entries, to the shadcn directory and to six lists. One list has taken it in. The others are waiting for their maintainers.
- [x] A small starter app that opens in the browser, with [StackBlitz](https://stackblitz.com/github/chrisholloway5/glowyx-ui/tree/main/examples/vite). The readme leads to it.
- [x] The site, the repository and the package on npm say that they are one library, and the package has the words that people search npm for. A file tells documentation services which folders to read. All of it goes online with 0.3.0.
- [ ] Search engines hear after each release which pages have changed.
- [ ] The whole documentation as one text file, for tools that read it at once.
- [ ] An icon at the old address `/favicon.ico` too, for programs that look only there.
- [ ] Small tasks for people who want to help, as issues, and a first word in the discussions.

### The rich text editor

For 0.4.0. It is on [a branch](https://github.com/chrisholloway5/glowyx-ui/tree/w-t1-014-rich-text-editor).

- [x] A first version with its docs, and with tests that pass in Chrome's engine.
- [ ] Bringing it up to date with what has changed since.
- [ ] A way to install it without making the library heavier for everybody, because it needs seven more packages.
- [ ] Tests in Firefox and in the engine of Safari.
- [ ] A review: nobody but its builder has looked at it.

### Faults that we know

What has a tick is mended for 0.3.0. The rest is meant for 0.3.1 where nothing else is said.

In components that are out:

- [x] **Navbar, App Shell, Sticky Bar, Bottom Nav, Table of Contents and Data Table Pagination:** going with the Tab key into a bar that sticks to an edge moves the page. Mended for 0.3.0.
- [ ] **Button:** one without an icon grows when it starts to load.
- [ ] **Checkbox, Radio Group, Switch and Slider:** a plain `<fieldset disabled>` around them doesn't switch them off. Their pages say how to get round it.
- [x] **Price, Reactions and Waterfall Chart:** on a page from a server, Safari's engine draws them twice and writes an error into the console. They work afterwards. Mended for 0.3.0.
- [x] **Cookie Consent, Connection Notice, Floating Card, Save Bar, Selection Bar and Question Flow:** in Safari's engine they fade in without the movement they have elsewhere. Mended for 0.3.0.
- [x] **Sidebar:** one that opens under the mouse stays over the page after a dialog that was opened from it has closed. Mended for 0.3.0.
- [ ] **Chart Zoom:** when names repeat, such as the days of several weeks, the tooltip can land in another week after a zoom.
- [x] **Wheel Picker:** it stands still in Chrome while an arrow key is held down. Mended for 0.3.0.
- [ ] **Multi Select and Combobox:** with more than 1,000 options, each letter takes a moment. In Multi Select the prop `virtualized` helps.
- [ ] **Table:** one with a pinned column can be scrolled by a single pixel.
- [ ] **Date Strip:** a thin line shows at the edge when the chosen day is the first of the next page.
- [ ] **Choice Chips:** from right to left, a label such as "1,500 W" turns round.
- [ ] **Choice Card:** a disabled one shows a mark that should be hidden.
- [ ] **Add to Cart Button:** the words of its "choose" state are hard to read.
- [ ] **Slider:** it doesn't look wrong when only `aria-invalid` says that it is. **Progress:** it stands still when it is told "0 of 0". **Sparkline:** a very long list of values stops it with an error.
- [ ] **Dialog and Drawer:** long buttons at their foot can run out of the frame.
- [ ] **Toast:** closing the last one with the keyboard loses your place on the page, and nothing limits how many wait. No version yet.
- [ ] **Mobile Nav and Navbar:** a header with menus and a drawer brings 98 kB of scripts. The drawer should load when it is first opened.
- [ ] **Analytics dashboard:** its numbers can only be changed in its code.
- [ ] **Beside shadcn/ui:** a plain import of our `styles.css` changes its buttons and fields too. [Getting started](https://glowyx-ui.com/docs/getting-started/) has the import that doesn't.
- [ ] **Form with `errors`, useFormSubmit and useMessageForm:** when somebody corrects a field while the server still answers, an error about the old value stays on it, and the form is sent again only once that field is changed again.
- [ ] **useImageColors:** a `fallback` written straight into the call gives other `colors` in every render until the picture is read. Keep it outside the component.
- [ ] **Select:** in Safari's engine it shut right after it had opened, about once in a hundred of our tests. We don't know yet why.
- [ ] **On paper:** filled buttons and selected rows lose their look, and dark pages come out pale. No version yet.

Reported, and not tried again yet:

- [ ] **Loading Overlay:** in Safari's engine, the keyboard's place is lost when the loading ends.
- [ ] **Bottom Sheet:** on a very small screen with large text, the last button at its foot is out of view.
- [ ] **Waveform:** inside a form, its slider may send a second value.
- [ ] **Spinner:** one that is there from the start may say nothing to a screen reader.

In components that come with 0.3.0:

- [ ] **Split Input, Angle Slider, Bundle Picker and Sortable Tree:** on the smallest phones they can be wider than the page.
- [ ] **Date Text Input:** while its list is open, the keyboard can reach a hidden part.
- [ ] **Event Calendar and Time Grid:** a title in Arabic can have its last sign on the wrong side, and a description doesn't reach the grid.
- [ ] **Audio Recorder:** on a narrow screen it stands a little lower than it should.
- [ ] **Previous and Next:** a title of more than three lines is cut, and Chrome and Edge show no "…" for it on the side of the next page.
- [ ] **Change Plan, Table Booking, Food Checkout and Checkout Parts:** the id that lets your server take a repeated try once is a new one after a reload. A prop is to keep it. Checkout in Steps keeps it already.
- [ ] **Sections for orders:** at a width of 280 px, with text of twice the size, some long words are cut.
- [ ] **Two-step Challenge and Verify Code:** with React 18, while you develop, they write a warning into the console on a page from a server. Their ids and labels are right afterwards.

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

### 0.3.0: whole templates, sections, fonts and a Figma kit

**Goal:** 800 or more React components, eight whole templates, 500 or more fonts, 7,000 or more icons, 1,250 or more CSS variables and a Figma kit.

- [ ] **Eight whole templates:** Software Product, Portfolio, Documentation, Restaurant, Admin Panel, AI Chat, Magazine and Agency. Each is a finished website or app with 6 to 11 pages, to start with one command or to download. Ten were planned: Online Shop, and Accounts and Billing come in [0.3.1](#031-two-more-whole-templates), so that nobody has to wait for them.
- [ ] **More than 140 sections and pages to copy:** for websites, such as menus, prices and questions; for apps, such as sign-in, settings and dashboards; and for shops, such as product, cart and checkout.
- [ ] **A Figma kit,** made from the components themselves: the colours, sizes and corners as variables for light and dark, the text and shadow styles, the icons, and the components with their variants.
- [x] **500 or more fonts,** also for more of the world's scripts, with more pairings that go well together.
- [x] **7,000 or more icons,** many of them in families, such as files, folders, people and calendars with the marks that apps need.
- [x] **1,250 or more CSS variables,** to change single components and not only the whole theme. The goal was 1,450 until 26 December. Many components take their whole look from the theme, and a variable that nobody would set doesn't count.
- [ ] **A smaller stylesheet:** a command that tells Tailwind CSS which components an app uses, so that it loads the styles of those alone.
- [ ] **Repairs:** among them pages that jumped, a focus that got lost, and pages from a server that were drawn twice. The changelog names each. The [faults that we know](#faults-that-we-know) and that have no tick stay for 0.3.1.
- [x] **Calendars for events:** a month, a week or a few days, with events to move and to stretch.
- [x] **Dates in more ways:** typed as people say them, such as "next friday", together with a time, as free times to book, and as a countdown.
- [x] **Forms:** long ones step by step, rows of fields to add and to sort, a signature, names after an @, units that convert, and how safe a new password is.
- [x] **Chats with an assistant:** the conversation, an answer that grows while it is written, its sources, its thinking, the tools it used, and a choice of models.
- [x] **Shops:** addresses in the form of each country, ways to deliver and to pay, instalments, vouchers and bank transfers.
- [x] **Charts:** radar, radial bars, slopes, overlapping circles, a pyramid and more, and a button that saves a chart as a picture or as a table.
- [x] **Help inside an app:** a search for every page and command, a list of the keyboard shortcuts, a help panel, and a corner that shows what is still running.
- [x] **Movement:** more icons that move, signs that something is loading, and a button that stops everything moving on a page.

**By name:** 419 finished, 436 fonts and pairings finished. [The page on 0.3.0](https://github.com/chrisholloway5/glowyx-ui/blob/main/docs/roadmap/0.3.0.md) names all of them and says of each what it is. With all of these, there are 817 React components.

| | Finished | Being made | To come |
|:---|---:|---:|---:|
| Components | 198 | 0 | 0 |
| Charts | 15 | 0 | 0 |
| Effects | 24 | 0 | 0 |
| Animated icons | 18 | 0 | 0 |
| Sections and pages for websites | 86 | 0 | 0 |
| Sections and pages for apps | 41 | 0 | 0 |
| Sections and pages for shops and bookings | 20 | 0 | 0 |
| Whole templates | 8 | 0 | 0 |
| For developers | 9 | 0 | 0 |
| Fonts | 436 | 0 | 0 |

#### Step by step

**The sections,** in this order, because the templates are put together from them:

- [x] The first 17, with the parts they share and tests that hold for every section.
- [ ] A look at these side by side: do they belong together, and is one worth the work it takes?
- [x] What several templates share: a plain header and footer, the opening of a page, legal texts, and the head of an article.
- [ ] Sign-in, sign-up and thirteen pages of settings. Three more pages of settings come in 0.3.1.
- [x] Product, cart and checkout.
- [ ] Dashboards, and the first screens for work. Those that aren't there yet come in 0.3.1.

**The whole templates.** [The page on 0.3.0](https://github.com/chrisholloway5/glowyx-ui/blob/main/docs/roadmap/0.3.0.md#whole-templates) has the pages of each, and says how many of its parts are there.

- [x] What all of them share: how one is built, checked, and kept in step with its sections.
- [x] [Software Product](#the-first-whole-template-software-product) is finished first, and the way to build one is mended by it.
- [x] Portfolio and Documentation, which lacked the fewest parts.
- [x] AI Chat.
- [x] Restaurant.
- [x] Magazine.
- [x] Admin Panel.

Each of them goes through the same steps:

1. Its sections are built, each of them also to copy by itself.
2. Its pages are put together, with words, pictures, fonts and a colour that no other template has.
3. Its working parts are built, such as a form or a cart, with something that stands in for a server.
4. A readme says how to make it yours, and what to do before it goes online.
5. Each page is checked: on a phone and on a wide screen, light and dark, with large text, with the keyboard, without JavaScript, and by its weight.
6. Somebody tries it outside this repository, from the first command to a website that runs.
7. It gets its page in the docs, with pictures, the live site, the command and the download.

**The docs site for templates:**

- [x] What it needs to know of a template, and the command to start one.
- [x] The word "section" wherever a part of a page is meant, where the docs used to say template.
- [x] A page with all templates, and one for each: the live site as wide as a phone, a tablet and a screen, its pages, its sections, and what to change.
- [x] The live sites and the downloads, built together with the docs.
- [x] Templates in the search, in the menu and on the front page.

**The CSS variables.** They will be settings for one component at a time, such as its corners and the space inside.

- [x] Rules for what gets a variable, nine names that mean the same everywhere, and [a list](https://github.com/chrisholloway5/glowyx-ui/blob/main/docs/roadmap/0.3.0.md#css-variables-for-components-that-are-there) by component.
- [x] Fields and buttons.
- [x] Windows, menus and navigation.
- [x] Cards, lists and charts.
- [x] Pictures before and after, in three browsers: nothing looks different as long as nobody sets one.
- [x] New components bring theirs from the start.

**Speed:**

- [x] Pages of the docs half as heavy as they were.

**Docs and what the package promises:**

- [x] A page with the changes of each version, and a feed of them.
- [x] Every page says which version it describes.
- [x] A guide to forms with React Hook Form and Zod, and to sending them to a server.
- [x] A guide to other languages: which words the components bring, and how to keep yours in one file.
- [x] The oldest TypeScript that works, tried and written down.
- [ ] React 18 tried in a browser, with the keyboard and in forms.

#### Before it can go out

- [ ] Eight whole templates, each tried from its first command to a running website.
- [ ] 800 React components, 500 fonts, 7,000 icons and 1,250 CSS variables, each with its second look. If a number changes, it is changed on this page first.
- [ ] The Figma kit made once more from what is in the version, and published.
- [x] The repairs of 0.2.2 brought together with it: they ask for another style rule in eleven of the new components.
- [ ] All of it through GitHub's checks in three browser engines. Three whole runs on 26 December found what is being mended: 42 of about 100 parts were red in the first, 21 in the second, and about as many in the third, most of them for one small thing each.
- [ ] The docs built with all pages, and weighed.
- [ ] The changelog, and what somebody who updates from 0.2 has to know.
- [ ] It is approved, and published on npm. The command that starts a template works from that moment on.

**Ready so far, and not released yet: 400 more React components, 8 more whole templates, 5,840 more icons, 402 more fonts, 633 more CSS variables and 3 more hooks.** Until it is out, `npm install glowyx-ui` gives you 0.2.2.

| In 0.3.0 | In all | New | What they are |
|:---|---:|---:|:---|
| [Components, charts, effects and animated icons](https://glowyx-ui.com/docs/components/) | 669 | 253 | Each with a live preview, its code, its props and accessibility notes |
| The same in every variant, size and state | 29,973 | 9,789 | Every combination that you can ask for with props |
| [Icons](https://glowyx-ui.com/docs/icons/) | 7,085 | 5,840 | Each in 5 styles: outline, thin, bold, solid and duotone |
| [Hooks](https://glowyx-ui.com/docs/hooks/) | 105 | 3 | Among the new ones: useWebFont, useEventDrag, useRouterLinks |
| [Sections](https://glowyx-ui.com/docs/blocks/) | 148 | 147 | Parts of a page and whole pages, to copy |
| [Fonts](https://glowyx-ui.com/docs/fonts/) | 586 | 436 | 532 typefaces, and 54 pairings of them |
| [CSS variables to set](https://glowyx-ui.com/docs/variables/) | 1,269 | 633 | Colours, sizes, corners, shadows and motion, for the whole theme or for one component |

<details>
<summary>The 669 by group</summary>

| Group | In all | New | Among the new ones |
|:---|---:|---:|:---|
| [Forms and inputs](https://glowyx-ui.com/docs/categories/forms/) | 87 | 21 | Message Form, Repeater, Filter Bar, Unit Input, Schema Form, Signup Form |
| [Dates and times](https://glowyx-ui.com/docs/categories/dates/) | 45 | 24 | Countdown, Event Calendar, Event Form, Date Text Input, Date Time Picker, Event Calendar Week |
| [Data display](https://glowyx-ui.com/docs/categories/data-display/) | 64 | 31 | Data Table, Kanban, Tree View, Quote Parts, Person Parts, Vote |
| [Media](https://glowyx-ui.com/docs/categories/media/) | 36 | 12 | Carousel, Photo Grid, Logo, Pan Zoom, Image Cover, Clip Feed |
| [Navigation](https://glowyx-ui.com/docs/categories/navigation/) | 45 | 17 | Navigation Menu, Pull to Refresh, Workspace Switcher, Wizard, User Menu, Command Palette |
| [Layout](https://glowyx-ui.com/docs/categories/layout/) | 23 | 6 | Backdrop, Bento Grid, Masonry, Email Frame, Section Parts, Email Columns |
| [Overlays](https://glowyx-ui.com/docs/categories/overlays/) | 25 | 6 | Tour, Floating Window, Help Panel, Action Sheet, Session Timeout, Responsive Popover |
| [Feedback](https://glowyx-ui.com/docs/categories/feedback/) | 44 | 15 | Notification List, Notification Center, Watermark, Password Strength, Task Tray, Quick Exit |
| [Charts](https://glowyx-ui.com/docs/categories/charts/) | 71 | 15 | Histogram, Share Bar, Slope Chart, Chart Export, Drill-Down Bar Chart, Radar Chart |
| [Text effects](https://glowyx-ui.com/docs/categories/text-effects/) | 16 | 7 | Outline Text, Text Ring, Media Text, Animated Underline, Wave Text, Weight Text |
| [Background effects](https://glowyx-ui.com/docs/categories/background-effects/) | 9 | 3 | Texture, Media Backdrop, Pause Motion |
| [Interactive effects](https://glowyx-ui.com/docs/categories/interactive-effects/) | 35 | 12 | Confetti, Smooth List, Preview List, Scroll Stage, Sideways Scroll, Floating Reactions |
| [Animated icons](https://glowyx-ui.com/docs/categories/icons/) | 38 | 18 | Level Icons, Mood Face Icon, Assistant State Icon, Animated Files, Cart Fill Icon, Animated Alerts |
| [Chat and AI](https://glowyx-ui.com/docs/categories/ai/) | 45 | 23 | Tool Call, Attachment, Agent Question, Artifact, Citation, Reasoning |
| [Commerce](https://glowyx-ui.com/docs/categories/commerce/) | 62 | 30 | Cart, Invoice, Voucher, Product Grid, Checkout Parts, Product Filters |
| [Typography](https://glowyx-ui.com/docs/categories/typography/) | 24 | 13 | Prose, Blockquote, Text, Heading, Icon Text, Inline Code |

</details>

### 0.3.1: two more whole templates

**Goal:** ten whole templates, the last pages for settings and for work with records, and repairs. It comes soon after 0.3.0, which doesn't wait for it.

- [ ] **Two more whole templates:** Online Shop, and Accounts and Billing. With them there are ten.
- [ ] **The sections and pages that 0.3.0 still lacks,** by name below.
- [ ] **Repairs:** the [faults that we know](#faults-that-we-know) that 0.3.0 leaves.

**By name:** 5 to come. [The page on 0.3.1](https://github.com/chrisholloway5/glowyx-ui/blob/main/docs/roadmap/0.3.1.md) names all of them and says of each what it is. With all of these, there are 820 React components.

| | Finished | Being made | To come |
|:---|---:|---:|---:|
| Sections and pages for apps | 0 | 0 | 3 |
| Whole templates | 0 | 0 | 2 |

Still to come in 0.3.1:

<details>
<summary>Sections and pages for apps: 3</summary>

- **Settings:** Assistant Settings, Payment Failed, Usage and Limits

</details>

<details>
<summary>Whole templates: 2</summary>

Accounts and Billing, Online Shop

</details>

#### Step by step

- [ ] Online Shop, and Accounts and Billing, which need the pages to sign in.
- [ ] Style rules that are quick in apps with Tailwind CSS too: in Sidenote, Button Group, Table, Data Table Toolbar, App Shell and Sidebar, and in some 50 files that ask for every element of a page.
- [ ] Mobile Nav and Navbar load their drawer when it is first opened.

#### Before it can go out

- [ ] Each of the templates tried from its first command to a running website.
- [ ] All of it through GitHub's checks in three browser engines, the changelog, and npm.

### 0.4.0: boards, data grids, effects and colour themes

**Goal:** 2,000 or more React components, 18 whole templates, 14,000 or more icons, 800 or more fonts, 2,500 or more CSS variables, 40 or more themes and 250 or more hooks. The 2,000 React components were planned for 0.6.0 before.

- [ ] **Eight more whole templates:** Event, Course, Help Desk, Project Tool, Customer Management, Identity and Access, Staff Portal and System Monitoring.
- [ ] **About 180 more sections and pages:** front pages for different trades, dashboards for money, sales, people and projects, mail and chat apps, and pages for tickets and bookings.
- [ ] **About 90 components** for tables, boards, maps, files and texts, among them a data grid, a file tree, a street map and a rich text editor.
- [ ] **More charts,** among them a scatter chart, a gauge, a treemap and a sankey chart.
- [ ] **About 30 effects,** among them sparkles, parallax and a globe.
- [ ] **About 40 themes,** the first eleven of them named below, and a small panel in which people choose one.
- [ ] **About 455 pieces that got their name on 26 December,** among them an editor made of blocks, panels that people dock where they like, and what [large companies need](#what-large-companies-need): roles and rights, approvals, logs and work on the same record.
- [ ] **About 60 more React components** that still need a name.
- [ ] **About 7,000 more icons,** 3,000 of them from [the list](https://github.com/chrisholloway5/glowyx-ui/blob/main/docs/roadmap/icons.md).
- [ ] **About 270 more fonts,** first for scripts that have only a few so far. Only fonts that everybody may use for free in any work.
- [ ] **About 145 more hooks,** each for a job that people otherwise solve by hand.

**By name:** 1 being made, 1,083 to come. [The page on 0.4.0](https://github.com/chrisholloway5/glowyx-ui/blob/main/docs/roadmap/0.4.0.md) names all of them and says of each what it is. With all of these, there are 1,831 React components.

| | Finished | Being made | To come |
|:---|---:|---:|---:|
| Components | 0 | 1 | 477 |
| Charts | 0 | 0 | 36 |
| Effects | 0 | 0 | 53 |
| Animated icons | 0 | 0 | 19 |
| Sections and pages for websites | 0 | 0 | 216 |
| Sections and pages for apps | 0 | 0 | 145 |
| Sections and pages for shops and bookings | 0 | 0 | 64 |
| Whole templates | 0 | 0 | 8 |
| For developers | 0 | 0 | 50 |
| Themes and styles | 0 | 0 | 15 |

Still to come in 0.4.0:

<details>
<summary>Components: 477</summary>

- **Forms and inputs:** Account Number Field, Alt Text Field, Amount or Percent, Audience Picker, Avatar Maker, Band Editor, Bar over the Keyboard, Best and Worst, Block Editor, Blood Pressure Field, Campaign Link Builder, Cash Count, Certificate Field, Character Picker, Checklist Editor, Code Playground, Company Lookup, Consent Choices, Contact Log, Contact Preference, Count List, Decision Box, Decision Matrix, Declaration, Dot Voting, Emergency Stop, Fan Control, Field in Use, Field Remarks, Fill in the Blanks, Filling In for Somebody, Follow Button, Fraction Field, Glasses Prescription, Group Maker, Guest Picker, Hand-in, Household Members, ID Card Scan, Ingredient Lines, Inherited Setting, Institution Picker, IP Range Field, Join Builder, Leave Request, Letter Tracing, Link Editor, Linked Numbers, List Field, Listen and Type, Match Pairs, Meter Reading, Name Fields, Net or Gross Field, Opposites Scale, Option Editor, Outline Editor, Page Range Field, People Picker, PIN Setup, Pivot Fields, Pixel Editor, Place Search, Poll Maker, Position Picker, Post Composer, Prefilled Answer, Quiz Question, Random Draw, Recipients Field, Record Picker, Recovery Phrase Field, Reply Composer, Rights Table, Rotary Knob, Route Field, Rubric, Saved Searches, Scan Field, Scope Picker, Search by Picture, Search Listing Editor, Second Signer, Self-test, Send from Phone, Sensitive Question, Skill Level Editor, Sort Builder, Sort into Groups, Sort Menu, Table Select, Tally Counter, Text with Placeholders, This or That, Three-point Estimate, Time Clock, Time Correction, Trip Search, Two-way Pad, Typing Test, Verified Contact Field, Watch Level, Week Programme
- **Dates and times:** Alarm List, Birthday List, Clock Picker, Date Format Picker, Date Series Editor, Days Between, Flexible Dates, Flexitime Balance, Focus Timer, Leave Balance, Live Time Window, Office Days, Prayer Times, Public Holidays, Relative Date Field, Reminder Editor, School Timetable, Season Calendar, Season Editor, Session Planner, Shift Pattern, Suggested Times, Time Clash, Time Log, Time Slider, Time Zone Switch, Working Calendar
- **Data display:** Access Explainer, Access List, Advert Slot, Age Rating, Allergy List, Amenity List, Appointment Card, Approval Chain, Audit Entry, Batch List, Book Card, Buying Group, Cap Table, Career Ladder, Certificate, Changed Since Last Visit, Charging Station, Check Answers, Check Log, Code Walkthrough, Confidentiality Mark, Configuration Matrix, Contract Card, Cookie Table, Corner Ribbon, Course Card, Cover Summary, Customer Card, Data Check List, Data Diff, Data Grid, Data Grid Clipboard, Data Grid Editing, Data Grid Notes, Data Grid Server Rows, Data Table Cell Menu, Data Table Details, Data Table Filter Row, Data Table Folding Columns, Data Table Groups, Data Table Resize, Dated Versions, Decision Record, Device Tile, Dictionary Entry, Domain Records, Download Choices, Editable Details, Escalation Policy, Event Card, Exercise Guide, Exhibit Label, Fact Check, Field History, File Grid, File Tree, Financial Statement, Fixture List, Flash Cards, Gantt, Gantt Baseline, Gantt Critical Path, Gantt Editing, Glance Tile, Gradebook, Guest List, Hazard Label, Health Problem List, Hidden Value, Home Card, How Busy It Is, Info Box, Job Card, Lap Table, Leaderboard, List Edit Mode, Loan List, Log Viewer, Milestone Track, Nearby List, Notice Board, On Duty Now, Package Card, Pending Value, Person Banner, Picture Puzzle, Place Card, Player Card, Pros and Cons, Publish Check, Queue Status, Quiz Review, Quota Table, Read and Confirmed, Recipe Card, Recipe Ingredients, Record Link, Record Viewers, Recovery Codes, Refresh Control, Release Notes, Requirement Check, Right and Wrong, Rights Compare, Room Sign, Salary Range, School Report, Score Reasons, Scoreboard, Selection Sums, Server Rack, Shift Card, Shift Handover, Similarity Report, Stage Path, Sticky Note, Study Plan, Supporter Wall, Survey Answers, Table Diff, Task Links, Taste Profile, Tide Table, Tile List, Trail Card, Tree Table, Trip Log, Vital Signs, Weather Forecast, Wi-Fi Card, Word Forms, Word Search, Work Instruction, Written Steps
- **Media:** Angle Switch, Animation File Player, Breakout Rooms, Call Background, Call Participants, Call Quality, Chapter Editor, Chord Sheet, Comic Reader, Country Flags, Cover Picker, Crop Set, Image Stack, Listen Links, Map Measure, Map Picture, Media Playlist, Music Staff, Now Playing, Photo Details, Programme Guide, Progress Photos, Questions in a Video, Recording Notice, Route Map, Scene Frame, Shared Screen, Sound Clip, Sound Mixer, Sound Pads, Storyboard, Street Map, Subtitle Editor, Text in a Picture, Timed Comments, Usage Rights, Where to Watch
- **Navigation:** App Launcher, Call Guide, Contact Bar, Continue Reading, Date Scrubber, Folding Tabs, Form Contents, History Buttons, Jump Letters, Large Title Bar, Mini Map, Page Stack, Path Field, Pinned Pages, Pull-Down Search, Recent Records, Recent Switcher, Record Stepper, Ribbon, Site Map, Status Bar, Title Bar, Undo History, Version Picker
- **Layout:** Aligned Cards, Area Select, Article Layout, Dock Layout, First That Fits, Layers, Panel Trail, Safe Area, Scroll Together, Sticky Side, Transform Box, Whiteboard
- **Overlays:** Adjust Mode, Change Summary, Deletion Check, Display Settings, Drop Choice, Emergency Access, Explain Mode, Find and Replace, Hold to Preview, Key to Symbols, Kiosk Rest Screen, Look-up Window, Mute Window, Network Picker, Paste Options, Plan Proposal, Pop-Out Window, Reason for Change, Ring Menu, Role Preview, Rows Behind a Figure, Run Parameters, Save Clash, Saved Replies, Scratchpad, View Options, What Is New, Window Tray
- **Feedback:** Access Gate, Acting For Bar, Alarm Strip, Bulk Result, Centre Display, Check Out, Class Pulse, Content Warning, Crisis Help, Double Entry Warning, Draft Notice, Dry Run, Duty Conflict, Error Details, Grid Errors, Hint Ladder, Keep Offline, Keep Your Work, Last Sign-in Line, Long Wait Notice, New Rows Notice, New Version Switch, Noise Meter, Offline Changes, Passcode Screen, Pause Notice, Plan Conflicts, Ready Check, Reply Deadline, Sample Data Notice, Status Pill, Streak, Try Again Timer, Two Person Release, Unsaved Rows, Unusual Value, Waiting For, Waiting Tips
- **Chat and AI:** Agent Actions, Agent Card, Agent Steps, Channel List, Disappearing Messages, Evaluation Grid, Fill from Text, Filter by Words, Forward a Message, Handover to a Person, How Sure It Is, Knowledge Sources, Message Request, Picture Options, Picture Variants, Quoted Message, Reference Pictures, Repeating Task, Run Budget, Search in a Chat, Seen By, Share a Conversation, Shared in This Chat, Short Summary, Suggested Value, Translated Message, Typing Notice, Usage Breakdown, What It Can See
- **Commerce:** Amount Choices, Baggage Allowance, Care Symbols, Change to Give, Delivery Wishes, Dish Builder, Group Order, Kept for You, Margin Check, Payee Picker, Payment Request, Payout Summary, Pickup Pass, Price Offer, Product Passport, Promotion Builder, Rate Board, Sales Channels, Seller Card, Shelf Label, Stock Adjustment, Substitute Choice, Variant Editor, Warranty Card, Which Bin
- **Typography:** Amount in Words, Bilingual Label, Correction Note, Easy Read, Interview Text, Reference List, Say It, Sentence Parts, Switchable Units
- **Tools for themes:** Announcement Log, App Defaults, Colour Scale Maker, Layout Guides, Modes Side by Side, Shadow Editor, Stress Check, Style Inspector, Theme Import, Theme Picker, Variant Board

</details>

<details>
<summary>Charts: 36</summary>

Break Even Chart, Bullet Chart, Burndown Chart, Chart Brush, Chart from Cells, Chart Options, Data Lineage, Decision Tree, Density Map, Error Budget, Event Strip, Finish Forecast, Flow Diagram, Gauge, History Timeline, Missing Data Chart, Path Explorer, Picture Heatmap, Place Among Others, Plant Diagram, Price History, Process Lanes, Resource Load, Sankey Chart, Scatter Chart, Scroll Depth, Series Picker, Service Map, Size Comparison, Task Network, Track Replay, Treemap, Typical Day Chart, Uptime Bar, Usual Range Chart, Work in Progress Chart

</details>

<details>
<summary>Effects: 53</summary>

- **Text effects:** Line Reveal, Overflow Text, Rolling Number, Running Total, Scroll Text, Speech Bubble, Stretch Text, Struck Out Word, Text Around a Shape, Text Morph, Text That Adapts, Typed Examples
- **Background effects:** Cell Grid, Contrast Veil, Corner Glow, Dither, Evening Tint, Light Paths, Light Rays, Map Ground, Mesh Gradient, Meteors, Pattern, Perspective Grid, Radiating Rings, Ruled Paper, Slow Pan, Sparkles, Star Field, State Ground
- **Interactive effects:** Corner Video, Deep Zoom, Depth Photo, Fly to Target, Gliding Focus, Globe, Layer Fader, Live Pill, Mix and Match, Model Viewer, Off-screen Arrow, Page Sound Switch, Parallax, Photo Booth, Picture to Share, Picture Tour, Scroll Reveal, Session Replay, Snap Sections, Start Countdown, Timed Reveal, Try a Colour, Zoom for the Room

</details>

<details>
<summary>Animated icons: 19</summary>

Allergen Icons, Animated Clinic Icons, Animated Data Icons, Animated Home Device Icons, Animated Money Icons, Animated Parking Icons, Damage Icons, Deal State Icon, Flight State Icon, Open Sign Icon, Pairing State Icon, Printer State Icon, Priority Icon, Property Icons, Reaction Icons, Sharing Level Icon, Table State Icon, Trend Arrow Icon, Window State Icon

</details>

<details>
<summary>Sections and pages for websites: 216</summary>

- **Heroes:** Bento Hero, Booking Hero, Centred Hero, Editorial Hero, Event Hero, Hero for a Phone App, Hero over an Effect, Hero with Code, Hero with Email Form, Hero with Film, Hero with Picture Band, Hero with Request Form, Hero: From Here to There, Hero: On Air Now, Hero: Today Here, Local Business Hero, Prompt Hero, Search Hero, Split Hero with Picture, Split Hero with Screen
- **Landing pages:** Landing: AI Product, Landing: Bakery, Landing: Car Workshop, Landing: Care Home, Landing: Charity, Landing: Cleaning Service, Landing: Clinic, Landing: Course, Landing: Developer Product, Landing: Driving School, Landing: Gym, Landing: Hotel, Landing: Insurance, Landing: Mobile App, Landing: Pharmacy, Landing: Portfolio, Landing: Restaurant, Landing: Shared Office, Landing: Software, Landing: Solar Roof, Landing: Staffing Agency, Landing: Studio, Landing: Tax Adviser, Landing: Trades, Landing: University, Programme Page, Service Page
- **Headers and footers:** Appeal Above the Page, Countdown Bar, Footer with a Last Call, Funded by Line, Header for Two Audiences, Header With Emergency Line, Help Centre Opening, Organisation Footer, Service Notice, Site Header with Mega Menu
- **Features:** A Day With Us, A Look at It Now, Accepted Insurers, Bento: Product Features, Bento: Product in the Middle, Bin Collection Days, Building Diary, Does It Work With Mine, Features: Accordion, Features: Long List, Features: One Large Screen, Features: Picture Cards, Features: Security, Flats in the New House, From Gift to Change, How It Works: Step by Step, How We Hire, In Season Now, Integrations: Grid, Made With It, Materials to Choose From, Next Free Dates, Our Places Near By, Plan of the Grounds, Roadworks and Closures, Rooms and Their Seating, Routes We Serve, This Week's Meals, Training Groups, What Is in It, What to Bring, What We Need Right Now, What You Get Here, Where We Stand This Week, Who Plays Tonight, Who We Buy From, Your First Visit
- **Pricing:** Comparison: Before and After, Comparison: Side by Side, Fees Explained, Money From the State, Price Change Notice, Pricing: Build Your Own, Pricing: By Team Size, Pricing: For Large Customers, Pricing: Free and Paid, Pricing: Give an Amount, Pricing: List of Services, Pricing: One Price, Pricing: Rate Card, Sponsor Packages, What It Cost Others, What You Pay Yourself, Who Pays Less, Yearly Service Contract, Yourself or With Us
- **Customers and proof:** Before and After Cases, List of Works, Logos: Wall by Field, Numbers: With Sources, Sponsors by Level, Still Standing Today, Tested by Others, Testimonials: Wall, What Became of Them
- **Contact and calls to action:** Anonymous Report, Away and Who Stands In, Call to Action: Talk to a Person, Call to Action: With a Picture, Cancel a Contract Here, Contact: Ask First and Then Show, Contact: Channels, Contact: Just a Form, Contact: Several Places, Help Right Now, Lost and Found, My Child Is Ill Today, Price From a Photo, Questions: All Open, Refer a Patient, Repeat a Prescription, Send Us a Tip Safely, Tell Us What Changed, Use One of Our Pictures, What Is My House Worth, Who Is in Charge Here, Write to Your Representative
- **Articles and docs:** Blog: Cards, Blog: One Large and Some Small, Blog: Overview Page, Books to Read, Error Codes Explained, For and Against, Go On Reading, Guide for Moving Up, Letters From Readers, Match Report, Press Release Page, Test With Several Things, What Changes in January, What Happened So Far
- **Company and small pages:** About Page, About: Our Story, About: What We Hold To, Access to the Building, After the Event, Agendas and Minutes, Artist Page, Award Page, Board and Committees, Book Page, Calls for Bids, Careers, Climate and Nature Page, Collection Search, Coming Soon Page, Contact Page, Crisis Page, Degree Page, Donation Page, Event Called Off, Event Page, Exhibition Page, Film Page, Find a Place Nearby, Getting There, House Rules Page, How Long We Support What, How to Get a Place, How to Help the Project, Investors Page, Join the Club, Link Page, Maintenance Page, New Patients Page, No Longer There Page, Object Page, Official Notices, Open Call Page, Partner Programme, Petition Page, Plan Your Visit, Play Page, Policies Page, Pricing Page, Recall Page, Results Page, Server Error Page, Session Page, Speaker Page, Sponsor a Child or Animal, Statistics Release, Status Page, Team: One Person, Team: Rows, Treatment Page, Volunteer Page, We Are Closing, What Is Open Today

</details>

<details>
<summary>Sections and pages for apps: 145</summary>

- **Dashboards:** Dashboard: campaigns, Dashboard: company money, Dashboard: filter bar, Dashboard: first run, Dashboard: help desk, Dashboard: my courses, Dashboard: pages under one filter, Dashboard: people, Dashboard: project portfolio, Dashboard: sales pipeline, Dashboard: service health, Dashboard: shop today, Dashboard: subscriptions, Dashboard: the whole company, Dashboard: website visitors, Expiry Watch, Figures: tabs over a chart, Panel: busy hours, Panel: latest records, Panel: parts of a whole, Panel: ranked lists, Panel: scorecard, Panel: targets and pace, Panel: tell me when, Staff Portal Home
- **Sign-in and first steps:** Access Request, Account Administration, Elevated Access, First Steps, Getting Started List, Link Landing, Organisation Sign-in, Passwordless Sign-in, Sign-in in Steps, Split Sign-in
- **Settings:** Access Review Rounds, API Keys, Approval Rules, Assistant Rules, Audit Log, Backups and Restore, Confirm Identity, Custom Fields, Deputy Setup, Directory Sync, Domains, Duty Rules, Field Rights, Group Mapping, Key Rotation, Leave or Delete, Licence Status, Machine Accounts, Notice Planner, Number Series, Roles and Rights, Seat Use, Security Policy, Setting by Unit, Settings Transfer, Sign-in Log, Sign-in Rules, Single Sign-on and Directory, State Editor, Workspace Settings
- **Work screens:** Access Review, Alert Inbox, Approval Queue, Attendance List, Benefits Choice, Calendar Screen, Card List, Corrective Action, Customer Tenants, Deals Board, Dispatch Board, Edit Form, Failed Messages, File Browser, Focus Shell, Forecast by Team, Import Report, Import Wizard, Incident Room, Interface Monitor, Joiner and Leaver Plan, Legal Hold, List and Detail Screen, Log Search, Maintenance Window, Managed Devices, Merge Duplicates, On-Call Rota, Organisation Editor, Pay Review, Payroll Run, People Directory, Position Plan, Project List, Project Overview, Project Plan, Rail Shell, Request Catalogue, Rule Editor, Saved Views Screen, Search Results, Stacked List, Step Wizard, Task Board, Task List Screen, Task Page, Timetable Builder, Top Bar Shell, Training Matrix, Update Rollout, Workload
- **AI:** AI: agent console, AI: chat with a canvas
- **Messages and media:** Call: meeting room, Chat: groups, Chat: messages, Chat: team channels, Comments: under an article, Feed: home, Feed: one post, Mail: three panes, Music: library and player, Notifications: page, Profile: social, Support: help pages, Support: help window, Support: my requests, Support: ticket desk, Video: course, Video: watch
- **Phone screens:** Phone: detail, Phone: home, Phone: messenger, Phone: search
- **E-mails:** Event Email, Mail: Approval, Password Reset Email, Receipt Email, Shipping Email, Welcome Email

</details>

<details>
<summary>Sections and pages for shops and bookings: 64</summary>

- **Shop:** Artwork to Buy, Buy for Somebody Else, Buy It Again, Catering Request, Checkout Start, Delivery Page, Find a Tariff, Gift Guide, Hire a Thing, Hire for These Dates, I Am Here to Collect, Invoice Page, Last Pieces in Your Size, Made to Your Measures, One Maker's Page, One-Page Checkout, Open a Business Account, Order Ahead for Pick-up, Order Page, Order Samples, Order With a Prescription, Parts From a Drawing, Pay a Bill by Link, Pictures From Buyers, Product Quick View, Put Your Name on It, Register Your Product, Return Rules, Sale at a Set Hour, Send In for Repair, Shop Account Home, Shop Home, Shop Search Results, Tell Me When It's Back, This Week's Box, Trade In Your Old One, Try at Home First, Used but Checked, Wine and Drinks List
- **Bookings and tickets:** Appointment Booking, Book a Home Visit, Book a Parking Space, Book a Ride, Booking for a Group, Bring the Car In, Check In From Home, Choose Your Season, Class Timetable, Course Catalogue, Court by the Hour, Extras for Your Stay, Find a Person to See, Join the Waiting List, Names for the Tickets, Passes by Day and Age, Place to Stay, Sell Back a Ticket, Showtimes by Film, Ticket Choice, Ticket Pass, Tickets by Time of Entry, Tour and Tasting Page, Use a Voucher, Your Trip Has Changed

</details>

<details>
<summary>Whole templates: 8</summary>

Course, Customer Management, Event, Help Desk, Identity and Access, Project Tool, Staff Portal, System Monitoring

</details>

<details>
<summary>For developers: 50</summary>

- **Hooks:** useCamera, useCodeScanner, useComposing, useDashboardState, useDeviceTilt, useDoublePress, useDownload, useEffectBudget, useGamepad, useHover, useItemList, useListKeys, useLoad, useLoadPages, useLocalDatabase, useLocalFile, useMediaDevices, useOutbox, usePosition, usePreload, usePushMessages, useRevealInvalid with tabs, useScreenShare, useSearchList, useSendOnLeave, useServerClock, useServerEvents, useSpeech, useSteadyValue, useTabLeader, useTabTalk, useTaskQueue, useTogether, useTurnGesture, useTween, useTwoFingers, useUpload, useVariant, useViewTime
- **Helpers without a page of their own:** Component variables, Layer tokens, Layout tokens, Motion tokens, Pattern Tiles, Shader Parts, Theme file, Tile Math, useCanvasLayer, useShaderLayer, useThemeInks

</details>

<details>
<summary>Themes and styles: 15</summary>

- **Colour themes:** Blue, Emerald, High Contrast, Ink, Orange, Pocket, Red, Rose, Slate, Stone, Teal, Violet
- **Modes:** System mode, Wireframe mode
- **Ready-made styles:** Glows

</details>

#### Step by step

**Trees and tables:**

- [x] The ground: a hook for trees, and one for tables with filters, pages and saved views.
- [ ] Tree View and File Tree.
- [ ] The data grid: first to read, then to write in its cells, then to copy and paste.

**The rich text editor:** [its steps](#the-rich-text-editor) are above.

**The themes:**

- [x] The theme maker, which makes one from a colour.
- [ ] The first eleven, each with its contrast checked by day and by night.
- [ ] The other 30, in families: calm, strong, warm, cold, for reading, and for screens in the dark.
- [ ] The panel in which people choose one.

**The stylesheet, for apps without Tailwind CSS:** today it holds every component, about 160 kB when it is compressed.

- [ ] A command that writes one with only the components you name, in the order of the whole one.
- [ ] A test that holds the two against each other, and a guide.

**The docs:**

- [ ] A second address for a part of the docs, because 2,000 pages no longer fit into one website of 1 GB. The old links go on working.
- [ ] Examples that are drawn when somebody comes near them, without anything that jumps.
- [ ] Lists with a second level, such as maps, health and money, so that 1,000 components are easy to look through.

#### Before it can go out

- [ ] The points above are done or moved, and all pieces have had their second look.
- [ ] Each of the eight templates tried from its first command to a running website.
- [ ] The rich text editor doesn't make an app heavier that doesn't use it.
- [ ] The docs weighed again: one website can hold 1 GB.
- [ ] A last run of the Figma kit, the changelog, every check green, and npm.

### 0.5.0: maps, networks and 4,000 React components

**Goal:** 4,000 or more React components, 24 whole templates, 22,000 or more icons, 1,150 or more fonts, 4,200 or more CSS variables, 110 or more themes and 430 or more hooks.

- [ ] **About 8,000 more icons.**
- [ ] **Six more whole templates:** Purchasing, Warehouse, Insurance Claims, Public Services, Charity and Podcast.
- [ ] **About 80 pieces for buying, stock, claims, offices and documents,** and with them a pivot table and a form builder.
- [ ] **About 1,250 more React components** that still need a name.
- [ ] **About 150 more sections for websites,** for many trades and in more shapes.
- [ ] **About 200 components** for work, travel, health and money, among them a terminal, an emoji picker, a seating plan and a drawing pad.
- [ ] **About 25 charts,** among them a network graph, a region map and a word cloud.
- [ ] **About 60 effects** for text, scrolling and backgrounds, and about 30 sets of icons that move.
- [ ] **About 70 more themes,** and a builder that makes one from a few choices.
- [ ] **About 350 more fonts and 180 more hooks.**

**By name:** 778 to come. [The page on 0.5.0](https://github.com/chrisholloway5/glowyx-ui/blob/main/docs/roadmap/0.5.0.md) names all of them and says of each what it is. With all of these, there are 2,553 React components.

| | Finished | Being made | To come |
|:---|---:|---:|---:|
| Components | 0 | 0 | 230 |
| Charts | 0 | 0 | 46 |
| Effects | 0 | 0 | 91 |
| Animated icons | 0 | 0 | 69 |
| Sections and pages for websites | 0 | 0 | 211 |
| Sections and pages for apps | 0 | 0 | 77 |
| Sections and pages for shops and bookings | 0 | 0 | 1 |
| Whole templates | 0 | 0 | 7 |
| For developers | 0 | 0 | 9 |
| Themes and styles | 0 | 0 | 37 |

Still to come in 0.5.0:

<details>
<summary>Components: 230</summary>

- **Forms and inputs:** Allocation Editor, Amount per Period, Calculated Field, Calculator, Cascader, Coordinate Field, Daily Allowance, Downtime Log, Drawing Pad, Emoji Picker, Evidence List, Expense Lines, Field Mapper, Filter Input, Formula Bar, Guest Pass, Icon Picker, Interest Picker, Interview Scorecard, Light Control, Lock Control, Parcel Size, Password Maker, Paste Table, Personal Number Field, Posting Code Field, Priority Matrix, Proof of Delivery, Props Panel, Quick Entry, Radius Picker, Redactor, Rich Text Toolbar, Rollout Control, RSVP Card, Score Sheet, Screen Keyboard, Set Logger, Slug Field, Text Checker, Thermostat
- **Dates and times:** Availability Editor, Availability Grid, Clock, Cycle Calendar, Date Parts Field, Deadline Calculator, Elapsed Time, Event Calendar Resources, Event Details, Period Lock, Schedule Menu
- **Data display:** Achievement List, Aging Table, Air Quality, Assessed Lines, Audience Questions, Budget List, Business Letter, Calc Sheet, Call Board, Candidate Card, Case Parties, Claim Reserves, Column Summary, Conflict Resolver, Consent List, Controlled Document Head, Cooking Steps, Custom Icon, Data Table Column Menu, Data Table Edit, Data Table Reorder, Departure Board, Deployment Card, Dice Roller, Driving Time, Error Group, Experience Timeline, Habit Grid, Holdings, Icon Corner, Idea Matrix, Lab Results, Layer List, League Table, Medication Plan, Meeting Agenda, Mind Map, Money Illustrations, Name Badge, Objective Tree, Packing List, Permission Illustrations, Permission List, Pick List, Pipeline View, Pivot Table, Queue Ticket, Recurring Payments, Response Viewer, Roadmap, Route Options, Route Steps, Savings Goal, Seating Plan, Share Preview, Shopping List, Signature Proof, Stock Level, Stop List, Swimlane Board, Terminal, Thread Summary, Transit Line, Trip Itinerary, Variance Table, Work Illustrations, Worked Sum, Workload Grid
- **Media:** Area Editor, Audio Visualizer, Call Bar, Camera Tile, Document Compare, Document Markup, Document Stamp, Document Viewer Panels, Email Viewer, Episode List, Focal Point Picker, Image Hotspots, Image Regions, Live Captions, Map Layers, Marker Cluster, Output Picker, Panorama Viewer, Pen Notebook, Photo Field, Plot Picker, Sign Video, Sleep Timer, Video Dialog, Voice Message, Voicemail List
- **Navigation:** Column Browser, Easy Language Switch, Environment Switch, Follow Bar, Learning Path, Letter Index, Navbar Search, Scroll Marks
- **Layout:** Colour Vision Preview, Fold Layout, Margin Comments, Paged Document, Whiteboard Links, Whiteboard Shapes
- **Overlays:** Chat Launcher, Comment Pins, Dialog Views, Drop Overlay, Figure Definition, Folder Picker, Guided Task, Long Description, Menu Options, Name Clash, Page Outline Check, Print Setup, Report Content, Screen Pen
- **Feedback:** Answer Suggestions, Data Request, Eligibility Result, Fill Loader, Hint Spot, Install Prompt, Live Cursors, Message Stack, Page Progress, Path Loader, Public Warning, Save and Return, Sender Notice, Trial Status, Upload Queue
- **Chat and AI:** Assistant Panel, Claim Check, Completion Textarea, Context Usage, Copy Page, Face-to-Face Talk, File Changes, Generated View, Model on the Device, Smart Fill, Source Viewer, Tool Form, Voice Session
- **Commerce:** Auction Bid, Bill Split, Card Controls, Credit Check, Energy Label, Exchange Quote, Fare Picker, Loan Calculator, Membership Card, Shared Ledger, Stamp Card, Stay Price, Till Receipt
- **Typography:** Font Picker, Glossary Term, Linked Text, Paged Reader, Prose Components, Reader Settings, Reading Level, Reading View, Rich Message
- **Tools for themes:** Contrast Report, Theme Builder, Theme Comparison, Theme Panel, Theme Preview, Token Table

</details>

<details>
<summary>Charts: 46</summary>

Beeswarm Chart, Bubble Map, Cause Loop Diagram, Chart Limit, Chart Maker, Chart Measure, Chord Diagram, Circle Packing, Coalition Builder, Concept Map, Daylight Map, Draw Your Guess, Elevation Chart, Energy Flow, Error Bars, Experiment Result, Function Graph, Icicle Chart, Interval Chart, Meteogram, Network Graph, Pictogram Chart, Polar Area Chart, Price Hours, Quantile Chart, Rain Radar, Reach Map, Region Map, Request Waterfall, Risk in People, Risk Matrix, Season Split Chart, Sharing Curve, Similarity Map, Sleep Chart, Spectrogram, Status Grid, Survival Chart, Test Size Chart, Threshold Chart, Transit Map, Tree Diagram, Two Measure Map, Value Stream, Wind Rose, Word Cloud

</details>

<details>
<summary>Effects: 91</summary>

- **Text effects:** Curved Text, Familiar Measure, Glitch Text, Gradient Text: patterns, Handwritten Text, Inline Media, Paced Reader, Proximity Text, Scroll Marquee, Scroll Words, Shadow Text, Split Flap, Text Annotation, Text Behind a Person, Text in a Shape, Text Lens, Title Sequence, Word Links, Writing Demo
- **Background effects:** Ambient Glow, Blob Shape, Burn-in Guard, Data Ground, Dot Field, Dot Landscape, Filling Ground, Floating Items, Glyph Field, Guide Lines, Horizon, Image Filter, Lamp, Light Blinds, Light Column, Light Curtain, Line Waves, Mist, Moving Pattern, Ornament Frame, Point Network, Product Floor, Scan Beam, Section Divider, Security Pattern, Shader Canvas, Shape Mask, Silk, Skyline, Topography, Weather Effect, Window Shadow
- **Interactive effects:** Advent Calendar, Assembly Steps, Branching Story, Card Fan, Card Stack, Demo Cursor, Dim Siblings, Dwell Press, Edge Blur, Finds Trail, Glass Panel, Growing Popover, Hold Button, Logo Cycle, Marching Border, Nudge, Page Corner, Page Transition, Peek Through, Pointer Badge, Pointer Parallax, Press Display, Reward Moment, Scroll Compare, Scroll Draw, Scroll Path, Scroll Trace, Shelf of Spines, Slide to Confirm, Sound Along the Page, Stamp Mark, Swipe Deck, Tear-off, Tilt Card layers, Tilted Wall, True Scale Scroll, Try-on Mirror, View in Your Room, Virtual Walk, Zoom Levels

</details>

<details>
<summary>Animated icons: 69</summary>

Alarm State Icon, Animated Access Icons, Animated AI Icons, Animated Baby Icons, Animated Beach Icons, Animated Body Icons, Animated Building Site Icons, Animated Chart Icons, Animated Cleaning Icons, Animated Clothing Icons, Animated Commerce, Animated Cycling Icons, Animated Drink Icons, Animated Emergency Icons, Animated Energy Icons, Animated Factory Icons, Animated Farm Icons, Animated Food Icons, Animated Game Icons, Animated Garden Icons, Animated Giving Icons, Animated Heating Icons, Animated Hotel Icons, Animated Hygiene Icons, Animated Instrument Icons, Animated Kitchen Icons, Animated Laundry Icons, Animated Law Icons, Animated Media Icons, Animated Pet Icons, Animated Public Office Icons, Animated Rescue Icons, Animated Reward Icons, Animated Road Icons, Animated School Icons, Animated Science Icons, Animated Sport Icons, Animated Time Icons, Animated Transit Icons, Animated Warehouse Icons, Animated Water Icons, Animated Winter Sport Icons, Bin Level Icon, Calendar Day Icon, Call State Icon, Car Control Icons, Car Warning Icons, Card Tap Icon, Charging State Icon, Clock Time Icon, Contrast Icon, Dice Icon, Event Answer Icon, Flag Raise Icon, Flame Icon, Gauge Level Icon, Heart Rate Icon, Medal Rank Icon, Passkey State Icon, People Count Icon, Raised Hand Icon, Record State Icon, Rotate Device Icon, Seat State Icon, Shield State Icon, Text Size Icon, Thermometer Level Icon, Traffic Light Icon, Turn Sign Icons

</details>

<details>
<summary>Sections and pages for websites: 211</summary>

- **Heroes:** Before and After Hero, Calculator Hero, Campaign Hero, Collage Hero, Customer Quote Hero, Download Hero, Flow Hero, Hero over a Silent Film, Hero with Area Check, Hero with Audience Switch, Hero with Floating Cards, Hero with Live Chart, Hero with Player, Hero with Proof, Hero with Questions, Hero with Tabs, Offer Hero, Slides Hero, Two Ways In, Upload Hero
- **Landing pages:** Landing: Animal Shelter, Landing: Architects, Landing: Author, Landing: Band, Landing: Builder, Landing: Campsite, Landing: Cinema and Stage, Landing: Club and Congregation, Landing: Conference, Landing: Consultancy, Landing: Corner Shop, Landing: Council, Landing: Crowdfunding, Landing: Election Candidate, Landing: Estate Agent, Landing: Farm Shop, Landing: Festival, Landing: Food Truck, Landing: Funeral Home, Landing: Guided Journey, Landing: Holiday Camp, Landing: Holiday Place, Landing: House for Sale, Landing: Housing Association, Landing: Internet Provider, Landing: Language School, Landing: Law Firm, Landing: Library, Landing: Manufacturer, Landing: Money App, Landing: Museum, Landing: Music School, Landing: Newsletter, Landing: Nursery and School, Landing: Open Source, Landing: Photographer, Landing: Podcast, Landing: Product Launch, Landing: Race, Landing: Radio Station, Landing: Removals, Landing: Repair Shop, Landing: Research Group, Landing: Salon, Landing: Self-storage, Landing: Sports Team, Landing: Swimming Pool, Landing: Taxi and Rides, Landing: Therapist, Landing: Trade Association, Landing: Translator, Landing: Venue for Hire, Landing: Vet, Landing: Video Game, Landing: Wedding, Landing: Winery and Brewery, Landing: Zoo and Park, Service Start Page
- **Headers and footers:** Centred Logo Header, Discount Code Bar, Floating Announcement, Footer with Region Choice, New Service Notice, Official Site Notice, Open in the App Bar, Page Opening with Cover, Page Opening with Sections, Page Opening with Subpages, Preview Bar, Region Suggestion, Rotating Announcements, Section Bar, Ticker Bar, Two-row Site Header
- **Features:** Bento: Company at a Glance, Bento: Personal Page, Bento: Working Pieces, Features: Annotated Picture, Features: By Role, Features: Cards That Open, Features: Every Device, Features: For Developers, Features: For You or Not, Features: Guided Click-Through, Features: Opening Panels, Features: Pinned Picture, Features: Questions to an Assistant, Features: Searchable List, Features: Sliding Cards, Features: Technical Data, Features: Try It Here, Features: Video with Chapters, Features: What Is Inside, Features: Words Over a Picture, How It Works: First Steps in Code, How It Works: Flow Diagram, How It Works: Stacking Cards, How It Works: Who Does What, Integrations: Directory, Integrations: Hub, Integrations: One Connection, Integrations: Ready-Made Recipes
- **Pricing:** Comparison: Moving Over, Comparison: One in Place of Many, Comparison: Us and One Other, Comparison: Which One Is Yours, Pricing: By Who and When, Pricing: Choose a Row, Pricing: Credit Packs, Pricing: Fee or Share, Pricing: Usage Calculator
- **Customers and proof:** Logos: Awards and Memberships, Logos: Marks with a Result, Numbers: Measured Against Others, Numbers: On the Way to a Goal, Numbers: One Claim and One Chart, Press: What Others Wrote, Testimonials: Choose a Person, Testimonials: Gliding Rows, Testimonials: On Film, Testimonials: Ratings with Source
- **Contact and calls to action:** Appeal Form, Call to Action: Follows Along, Call to Action: Get the App, Call to Action: Inside an Article, Call to Action: Two Ways, Call to Action: What Happens Next, Contact: Report a Problem, Contact: We Call You, Loss Report, Newsletter: Small Window, Questions: Ask Your Own, Questions: By Topic, Questions: Find the Fault, Questions: With Search
- **Articles and docs:** Article: Part of a Series, Article: Recipe or Instructions, Article: Sources and Changes, Article: Verdict, Blog: Glossary, Download Page, Release Page, Resources: Library, Resources: One Guide, Roadmap Page
- **Company and small pages:** About: A Letter, About: In Chapters, About: In Pictures, About: Over the Years, Accessibility Statement, After the Treatment, Age Check Page, Animal to Adopt, Audio Tour, Branches Page, Brand Page, Bring a Group, Consultation Page, Exhibitions: Now and Next, Facts by Letter, Feature Page, Funded Project Page, Fundraiser Page, Hall of Fame, Incident Page, Kit for Promoters, Learn a Trade Here, Leave a Legacy, Life Event Guide, Looking for a Home, Missing Notice, No Access Page, Obituary Page, Offline Page, Open Data Page, Press Page, Privacy Page, Publications, Race Results, Representative Page, Security and Trust Page, Take Part in a Study, Team: Cards with a Life Story, Team: Directory, Thank-you Page, The Town's Budget, Trail Page, Visiting Somebody Page, What Is Learnt When, Where the Money Goes, Who We Are, Openly

</details>

<details>
<summary>Sections and pages for apps: 77</summary>

- **Dashboards:** Dashboard: warehouse
- **Sign-in and first steps:** ID Card Sign-in
- **Settings:** Data Source Setup
- **Work screens:** Application Status, Batch Trace, Bid Comparison, Bills to Pay, Budget Entry, Business Trip Request, Case Page, Change Request, Clause Library, Committee Vote, Contract Page, Data Breach Record, Data Catalogue, Decision Notice, Document Check, Form Builder, Form with Lines, Freight Tracker, Goods Receipt, Invoice Match, Maintenance Plan, Month-End Close, Operator Terminal, Order Waves, Overdue Accounts, Packing Station, Paper Inbox, Payment Run, Performance Review, Price List Editor, Privacy Request Desk, Purchase Order, Purchase Request, Question Pages, Register Search, Reorder Proposals, Returns Desk, Risk Register, Sample Inspection, Serial Letter, Settlement Offer, Stock Count, Supplier Page, Supplier Questionnaire, Territory Planner, Text Template Editor, Visitor Check-in, Work Order, Work Permit
- **Messages and media:** Your Year with Us
- **Phone screens:** Phone: a child's screen time, Phone: calendar, Phone: call for help, Phone: charging on the road, Phone: data and minutes, Phone: diary, Phone: first start, Phone: health, Phone: my car, Phone: my work, Phone: on a journey, Phone: on its way, Phone: parking, Phone: photos, Phone: places on a map, Phone: player, Phone: recordings, Phone: scan while shopping, Phone: settings, Phone: shared costs, Phone: tickets and cards, Phone: visit to a customer, Phone: what is new, Put Away

</details>

<details>
<summary>Sections and pages for shops and bookings: 1</summary>

- **Shop:** Premium Calculator

</details>

<details>
<summary>Whole templates: 7</summary>

Charity, Insurance Claims, Podcast, Public Services, Purchasing, Trip Companion, Warehouse

</details>

<details>
<summary>For developers: 9</summary>

- **Hooks:** useCrossFilter, useFilePicker, useScript, useSelection, useSharedState, useTextSelection, useTextStream, useWebSocket
- **Helpers without a page of their own:** runMany

</details>

<details>
<summary>Themes and styles: 37</summary>

- **Colour themes:** Blossom, Blueprint, Candlelight, Candy, Citrus, Civic, Clay, Clear Signals, Clinic, Concrete, Desert, Eclipse, Forest, Glacier, Glasshouse, Graphite, Lagoon, Manuscript, Matcha, Midnight, Neon, Newsprint, Polar Lights, Porcelain, Poster, Sketchbook, Sky, Terminal Green, Two Inks, Volcano, Volt
- **Modes:** Brand section, Print mode
- **Ready-made styles:** Chart palettes, Entrances and exits, Moulded surfaces, Theme gradients

</details>

#### Step by step

- [ ] One more address for the docs, or another host for all of them, as 4,000 pages don't fit into two websites of 1 GB either.
- [ ] The components, charts, effects and moving icons. Nearly all of them stand on what is there by then.
- [ ] The sections for websites.
- [ ] The theme builder with its report on contrast, and the themes.
- [ ] The rest of the icons, one category after the other. Some have none yet, such as crafts, landmarks, places and professions.

#### Before it can go out

- [ ] The docs work at both addresses, and are weighed again.
- [ ] Each new drawing has had its look, and the package with 22,000 icons is measured in an app.
- [ ] A last run of the Figma kit, the changelog, every check green, and npm.

### 0.6.0: 6,000 React components

**Goal:** 6,000 or more React components, 30 whole templates, 30,000 or more icons, 1,500 or more fonts, 6,000 or more CSS variables, 180 or more themes and 600 or more hooks.

- [ ] **About 275 sections and pages for apps and shops,** such as dashboards for single trades, tills, bookings and marketplaces.
- [ ] **About 175 components** for media, games and single trades, among them an image editor, a video recorder, a crossword and a boarding pass.
- [ ] **About 25 charts,** among them a stock chart, a family tree, a tournament bracket and a flame graph.
- [ ] **About 35 effects,** and about 30 sets of icons that move.
- [ ] **About 1,400 more React components** that still need a name.
- [ ] **Six more whole templates:** Health Care, Banking, Hotel, Marketplace, Community and Smart Home.
- [ ] **About 8,000 more icons, 350 more fonts, 170 more hooks and 70 more themes.**

**By name:** 643 to come. [The page on 0.6.0](https://github.com/chrisholloway5/glowyx-ui/blob/main/docs/roadmap/0.6.0.md) names all of them and says of each what it is. With all of these, there are 3,163 React components.

| | Finished | Being made | To come |
|:---|---:|---:|---:|
| Components | 0 | 0 | 193 |
| Charts | 0 | 0 | 54 |
| Effects | 0 | 0 | 53 |
| Animated icons | 0 | 0 | 36 |
| Sections and pages for websites | 0 | 0 | 15 |
| Sections and pages for apps | 0 | 0 | 206 |
| Sections and pages for shops and bookings | 0 | 0 | 56 |
| Whole templates | 0 | 0 | 6 |
| For developers | 0 | 0 | 4 |
| Themes and styles | 0 | 0 | 20 |

Still to come in 0.6.0:

<details>
<summary>Components: 193</summary>

- **Forms and inputs:** Address History, Alarm Panel, Ballot, Blind Control, Body Map, Bulk Rename, Cell Rules, Channel Composer, Charge Planner, Code Finder, Color Wheel, Condition Report, Crossword, Customs Lines, Dental Chart, Dialer, Door Pin, Easing Editor, Estimate Cards, Experience Editor, Feelings Wheel, Gradient Picker, Intake Counter, Journal Entry, Letter Guess, Markdown Field, Math Field, Matrix Field, Mood Log, Number Format Picker, Number Line, Number Puzzle, Paper Form, Pattern Tester, Picture Question, Plate Field, Prescription Form, Price Alert, Pronunciation Check, Reference Builder, Remote Pad, Retention Rule, Scene Picker, Sentence Builder, Shortcut Editor, Shortcut Recorder, Text Labeler, Touch Joystick, Transaction Sorter, Translated Field, Triage Form, Vehicle Picker, Version Bump
- **Dates and times:** Cron Field, Date Poll, Event Calendar Year, Period Progress, Time Zone Planner, Turn Clock
- **Data display:** Appliance Status, Blame View, Business Card, Chess Board, Community Illustrations, Compass, Data Table Merged Cells, Data Table Pinned Rows, Dependency Updates, Emergency Card, Endpoint, Fluid Balance, Food Illustrations, Health Illustrations, Helper Slots, Hex Viewer, Home Illustrations, Inventory Grid, Job Timetable, Learning Illustrations, Live Location, Load Plan, Match Timeline, Meal Log, Meal Plan, Memory Cards, Picture Board, Playing Cards, Privacy Facts, Rack Map, Raised Hands, Responsibility Matrix, Room Layout, Rotating Code, Safety Code, Scenario Table, Signing Powers, Skill Matrix, Skill Tree, Stack Trace, Story Map, Tactics Board, Team Line-up, Token Inspector, Training Week, Travel Documents, Travel Illustrations, Vaccination Record, Vehicle Card, Vocabulary List, Waitlist Place, Watch List Match, Watchlist, Webhook Deliveries, Well Plate
- **Media:** Animated Image, Audio Room, Beat Maker, Call Setup, Document Scanner, Equalizer, Fretboard, Image Adjust, Image Editor, Image Measure, Image Scrub, Image Turntable, Indoor Map, Map Story, Media Trimmer, Metronome, Page Organizer, Piano Keys, Presenter View, Show Notes, Signage Player, Signing Fields, Slide Deck, Stories, Tuner, Video Recorder
- **Navigation:** Document Tabs, Pinned Bar, Scan Navigation, Swipe Tabs, TV Rail
- **Layout:** Align Tools, Canvas Rulers, Widget Grid
- **Overlays:** Device Pairing, Reading Ruler, Sticker Picker
- **Feedback:** Breathing Guide, Focus Hints, Gesture Hint, Interaction Warning, Issue Report, Level Bar, Loading Screen, Presence Menu, Profile Strength, Shape Loader
- **Chat and AI:** Assistant Memory, Conversation Map, Prompt Builder, Read Aloud, Test Results, Token Text, Workflow Canvas
- **Commerce:** Account Statement, Boarding Pass, Growth Calculator, Material Calculator, Offer Summary, Payee Check, Payslip, Personalization Field, Ring Sizer, Shipping Label, Trade Ticket
- **Typography:** Cross References, Font Axes, Formula, Leader List, Page Search, Parallel Text, Passage Marks, Passage Share, Ruby Text, Superscript, Text Columns, Type Scale Builder, Verse, Vertical Text

</details>

<details>
<summary>Charts: 54</summary>

Agreement Chart, Arrow Field Chart, Bit Field Diagram, Bracket Chart, Calibration Chart, Chance Limits Chart, Chart Margins, Chart Notes, Chart Sound, Circuit Diagram, Clustered Heatmap, Comfort Chart, Concentric Diagram, Contour Chart, Cost Curve, Cycle Diagram, Family Tree, Flame Graph, Flow Map, Geometry Sketch, Ground Layers, Growth Chart, Hearing Chart, Heart Trace, Hexbin Chart, Histogram Heatmap, Likeness Tree, Molecule Drawing, Order Book, Ownership Chart, Parallel Coordinates, Parliament Chart, Payoff Chart, Peak Chart, Periodic Table, Pitch Chart, Polar Line Chart, Query Plan, Run Splits, Scatter Matrix, Schema Diagram, Sequence Alignment, Set Intersections, Sky Chart, Stock Chart, Storyline Chart, Stream Chart, Sun Arc, Sun Path Chart, Support Map, Syntax Diagram, Ternary Chart, Timing Diagram, Tournament Bracket

</details>

<details>
<summary>Effects: 53</summary>

- **Text effects:** Dot Matrix Text, Drawn Text, Neon Text, Particle Text, Rolling Credits
- **Background effects:** Bokeh, Crowd Scene, Day Sky, Flag Cloth, Flow Field, Garland, Living Still, Metaballs, Needle Field, Photo Mosaic, Radar Sweep, Vortex, Water Light
- **Interactive effects:** Balance Beam, Book Cover, Card Ring, Colouring Page, Combination Lock, Counter Scroll, Diorama, Drag Wall, Envelope, Exploded Layers, Foil Card, Folder Card, Greeting Card, Guess the Number, Isometric Stage, Keyboard Map, Leaflet Fold, Loose Cards, Memorial Candle, Package Box, Page Mascot, Pointer Trail, Prize Wheel, Quiz Buzzer, Scale Journey, Scratch Card, Screen Ruler, Scroll Sequence, Section Tone, Spirit Level, Spot the Difference, Tag Sphere, Vertical Dock, Wallet Cards, Zoom Through

</details>

<details>
<summary>Animated icons: 36</summary>

Activity Icon, Align Objects Icon, Animated Development Icons, Animated Device Icons, Animated Editor Icons, Animated Faith Icons, Animated Feast Icons, Animated Stage Icons, Animated Travel Icons, Animated Work Icons, Balance Scale Icon, Ballot Box Icon, Door State Icon, Fan Speed Icon, Gift State Icon, Hourglass Progress Icon, Key Press Icon, Lamp Level Icon, Lift Icon, Mailbox Icon, Moon Phase Icon, Picture In Picture Icon, Plant Growth Icon, Playback Speed Icon, Pointer Mode Icon, Position Accuracy Icon, Puzzle Fit Icon, Room State Icon, Server State Icon, Snap Icon, Stack Order Icon, Storage Level Icon, Tank Level Icon, Ticket State Icon, Umbrella Icon, Wind Direction Icon

</details>

<details>
<summary>Sections and pages for websites: 15</summary>

- **Heroes:** Hero with Live Activity, Places Hero
- **Headers and footers:** Side Site Header
- **Features:** Features: What It Is Made Of, Where It Has Been
- **Customers and proof:** Numbers: Where We Are
- **Contact and calls to action:** Call to Action: Bring a Friend, Guest Book
- **Articles and docs:** Article: In Pictures, Article: Live, Article: The Short Version
- **Company and small pages:** Old Browser Page, Team: Around the World, Team: Credits, Yearly Report Page

</details>

<details>
<summary>Sections and pages for apps: 206</summary>

- **Dashboards:** Dashboard: AI assistants at work, Dashboard: arrange it yourself, Dashboard: billable hours, Dashboard: building site, Dashboard: charity, Dashboard: cloud and AI costs, Dashboard: customer care, Dashboard: event organiser, Dashboard: experiment result, Dashboard: factory line, Dashboard: farm, Dashboard: fleet and deliveries, Dashboard: found by search, Dashboard: gym or studio, Dashboard: health and habits, Dashboard: hiring, Dashboard: home energy, Dashboard: hospital beds, Dashboard: hotel, Dashboard: household money, Dashboard: investments, Dashboard: machines and load, Dashboard: mailings, Dashboard: medical practice, Dashboard: payments, Dashboard: phone queue, Dashboard: posts and channels, Dashboard: product use, Dashboard: rented homes, Dashboard: restaurant, Dashboard: school, Dashboard: security watch, Dashboard: software delivery, Dashboard: stock and orders, Dashboard: use of an API, Dashboard: wall screen, Dashboard: what customers say, Figures: each with its parts, Panel: ask your figures, Panel: chart with what happened, Panel: comparison table, Panel: figure detail, Panel: forecast with assumptions, Panel: how values are spread, Panel: live readings, Panel: map with a list, Panel: objectives and key results, Panel: room left, Panel: status board, Panel: what moved the figure, Report: one sheet to print, Report: send it regularly, Report: the week in words
- **Sign-in and first steps:** Account Notices, App Consent, Choose a Starting Point, Choose a Workspace, Choose an Account, Create a Workspace, Find your Workspace, Finish your Account, Identity Check, New Terms, Passkey Offer, PIN Sign-in, Sign in on another Device, Sign in or Join, Sign-in Dialog, Sign-in on a Scene, Sign-up in Steps, Sign-up with a Plan, Sign-up with Reasons, Welcome Questions
- **Settings:** Branding, Cancel a Plan, Connected Apps, Credits and Top-up, Developer Apps, Invite Friends, Invoices, Language and Region, Limit Reached, Mail Preferences, Passkeys and Keys, Payment Method, Payouts, Privacy and Data, Recently Deleted, Retention Schedule, Settings in a Dialog, Support Access, Teams, Theme gallery, Webhooks
- **Work screens:** Application in Parts, Article Editor, Asset Library, Backlog Planner, Bank Transfer Form, Bed Board, Care Plan, Customer Background Check, Day Route, Dialog in Steps, Disposal Review, Document Signing, Feature Switches, Fill-in Sheet, Floor Plan, Form Answers, Grouped Table, Idea Board, Inspection Form, Job Runs, Leave Planner, Look-up Screen, Matching Screen, Medication Compare, Meeting Page, Nested Table, Order Set, Pages and Notes, Payment Dispute, Places with Map, Print Labels, Query Console, Quick Notes, Record Hub, Record on One Page, Report Builder, Report Library, Results Inbox, Roadmap Screen, Room Planner, Scoring Screen, Share Dialog, Shift Planner, Side Panel Shell, Signing Round, Structure Editor, Survey Pages, Table under a Chart, Template Gallery, Test with Time, Time Sheet, Translation Editor, Version History, Visit Note, Weekly Update, Workbench Shell
- **AI:** AI: ask your data, AI: beside your app, AI: coding workspace, AI: long research, AI: meeting notes, AI: one run, AI: picture studio, AI: playground, AI: search with an answer, AI: set up an agent, AI: talk, AI: translate, AI: voice studio, AI: workflow editor, Answer Audit
- **Messages and media:** Call: before you join, Call: calls and people, Call: ringing, Chat: about an order, Chat: what waits for you, Comments: beside a document, Community: forum, Community: group, Community: question, Community: reports, Feed: discover, Feed: photo wall, Feed: plan posts, Feed: reader, Feed: short clips, Mail: full-width list, Mail: letter to many, Mail: write, Music: album or playlist, Music: artist, Photos: your library, Podcast: episode, Profile: colleague, Profile: people you know, Video: browse, Video: live, Video: publish
- **Phone screens:** Medication Round, Phone: habits, Phone: home controls, Phone: lesson, Phone: membership offer, Phone: notes, Phone: scan, Phone: send money, Phone: training, Phone: weather, Phone: write a post
- **E-mails:** Invitation Email, News Email, Payment Failed Email

</details>

<details>
<summary>Sections and pages for shops and bookings: 56</summary>

- **Shop:** Address Book, Ask for a Price, Auction Catalogue, Auction Lot Page, Build a Box, Delivery to Several Places, Delivery Windows, Department Page, Digital Product Page, Gift Card, Gift Cards and Credit, Gift List for an Occasion, Grocery Shop, Help Me Choose, Home to Let, Invoice Editor, Kitchen Screen, Made to Order, Makers from A to Z, Marketplace Home, Offer to Accept, Offers of One Product, Order at the Table, Payment Not Finished, Places to Order From, Points and Rewards, Product Page as a Story, Product Page for Trade, Product Page with Stacked Pictures, Product Questions, Regular Deliveries, Return Page, Review an Order, Saved Things, Second-hand Listing, Sell Something, Seller Page, Shop Search Panel, Shop the Look, Something Is Wrong, Till, Trade Account Home, Trade Order List, Used Vehicle, Wide Product List, Withdraw from a Purchase, Your Downloads
- **Bookings and tickets:** Book a Stand, Choose Your Pitch, Places to Stay List, Rooms and Rates, Seat Choice, Trips and Fares, Waiting Room, Your Booking, Your Bookings

</details>

<details>
<summary>Whole templates: 6</summary>

Banking, Community, Health Care, Hotel, Marketplace, Smart Home

</details>

<details>
<summary>For developers: 4</summary>

- **Hooks:** useNotification, useWorker
- **Helpers without a page of their own:** Calendar Systems, Widget Layout

</details>

<details>
<summary>Themes and styles: 20</summary>

- **Colour themes:** Arcade, Butter, Chalkboard, Chrome, Copper, Denim, Dusk, Espresso, Flamingo, Harbour, Lavender, Ledger, Mint and Cocoa, Storm, Toybox, Tundra, Velvet, Vinyl
- **Ready-made styles:** Cut-out shapes, Text lights

</details>

#### Step by step

- [ ] The sections and pages for apps and shops that are left.
- [ ] The components, charts and effects for single trades, media and games.
- [ ] A count of all goals from the files. Some planned pieces will end as a part of another one, so the plan has more names than the goal needs.

#### Before it can go out

- [ ] 6,000 React components, each with its page, its tests and its second look, and every group at its goal.
- [ ] 6,000 CSS variables, and 180 themes with their contrast checked.
- [ ] 30 whole templates, each tried from its first command to a running website.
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
