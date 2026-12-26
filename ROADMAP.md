# Roadmap

Glowyx UI is a free set of ready-made parts for websites and apps that are built with React: buttons, calendars, charts, whole pages and more. This page says what it has today, what is begun and not finished, what comes in each version, and what each version has brought.

**Out now:** version <!-- sync:version -->0.2.1<!-- /sync:version -->. It is what `npm install glowyx-ui` gives you.

**Begun and not finished:** [what is done and which steps are missing](#started-not-finished).

**All versions:** first those to come, in their order, then those that are out. Each name leads to what is in it.

<!-- sync:versions -->

| Version | Where it stands | Its pieces by name |
|:---|:---|:---|
| [0.2.2: fixes](#022-fixes) | 6 of 9 points finished |  |
| [0.3.0: whole templates, sections, fonts and a Figma kit](#030-whole-templates-sections-fonts-and-a-figma-kit) | 8 of 16 points finished | 161 finished, 36 being made, 176 to come, 437 fonts and pairings being made |
| [0.4.0: boards, data grids, effects and colour themes](#040-boards-data-grids-effects-and-colour-themes) | planned | 10 being made, 335 to come |
| [0.5.0: maps, networks and 10,000 icons](#050-maps-networks-and-10000-icons) | planned | 1 being made, 518 to come |
| [0.6.0: 2,000 React components](#060-2000-react-components) | planned | 572 to come |
| [0.2.1: fixes](#021-fixes) | **out, the newest** |  |
| [0.2.0: from 46 components to 416](#020-from-46-components-to-416) | out |  |
| [0.1.0: the first release](#010-the-first-release) | out |  |

<!-- /sync:versions -->

## The goals

<!-- sync:goals -->

| | Released | Finished for 0.3.0 | Being made | Together | Goal | Version | Finished in all |
|:---|---:|---:|---:|---:|---:|:---|:---|
| **React components**, with sections and pages to copy | 417 | +159 | +43 | **619** | 2,000 or more | 0.6.0 | `██▒░░░░░░░` 28 % |
| **Whole templates**: a finished website or app to start from | 0 | 0 | +1 | **1** | 10 or more | 0.3.0 | `▒░░░░░░░░░` 0 % |
| **Icons**, each counted once, though every one comes in five styles | 1,245 | 0 | +5,875 | **7,120** | 10,000 or more | 0.5.0 | `█▒▒▒▒▒▒░░░` 12 % |
| **Fonts**, without the pairings | 130 | 0 | +403 | **533** | 500 or more | 0.3.0 | `██▒▒▒▒▒▒▒▒` 26 % |
| **CSS variables**: settings for colours, sizes and corners | 636 | +8 | 0 | **644** | 2,000 or more | 0.6.0 | `███░░░░░░░` 32 % |
| **A Figma kit** for designers | 0 | 0 | +1 | **1** | 1 | 0.3.0 | `▒▒▒▒▒▒▒▒▒▒` 0 % |
| **Themes**: ready-made looks | 1 | 0 | 0 | **1** | 60 or more | 0.6.0 | `░░░░░░░░░░` 1 % |
| **Hooks**: small helpers for developers | 102 | +2 | 0 | **104** | 200 or more | not set | `█████░░░░░` 52 % |

<!-- /sync:goals -->

- **Released** is what the newest version has.
- **Ready** is all of that, and what is finished for the next version that brings new parts. You can't install those yet. They are counted from time to time, so there can be more by now.
- **With what is being made** also has what is built or drawn and not checked yet, counted by hand on 26 December 2026. Some of it won't pass, or will be made anew. So far these are some 50 components, one template, 5,886 icons and 403 fonts. [Which steps they lack](#started-not-finished) is said below.
- A component counts once: the same one in another size or colour isn't a new one, and neither is a helper that only other components use. The first row is a little higher than the number in the readme, which leaves out the sections and pages.

## Finished and waiting

<!-- sync:finished -->

**161 pieces wait for 0.3.0.** [The page on 0.3.0](docs/roadmap/0.3.0.md) says of each what it is.

<details>
<summary>Components: 110</summary>

- **Forms and inputs:** Angle Slider, Async Combobox, Checkbox Tree, Floating Label, Mentions Input, Message Form, Question Matrix, Repeater, Schema Form, Share Actions, Signature Pad, Signup Form, Split Input, Theme Toggle, Transfer List, Unit Input
- **Dates and times:** Countdown, Date Filter, Date Text Input, Date Tile, Date Time Picker, Day Heading, Event Calendar, Event Calendar Month, Event Calendar Week, Period Stepper, Time Grid, Time Range Field, Time Slots, Weekday Picker
- **Data display:** Activity Feed, Article Parts, Avatar Group, Barcode, Contact Details, Data Table Export, Diff Viewer, Empty Illustrations, Error Illustrations, Feed, Person Parts, Question List, Quote Parts, Sortable Tree, Swipe Actions
- **Media:** Audio Recorder, File Preview, Image Cover, Logo
- **Navigation:** Command Palette, Navigation Menu, Pull to Refresh, Route Announcer, Shortcuts Help, Synced Tabs, User Menu, Wizard, Workspace Switcher
- **Layout:** Backdrop, Section Parts
- **Overlays:** Action Sheet, Help Panel, Responsive Popover, Session Timeout
- **Feedback:** Anchored Toast, Bars Loader, Dots Loader, Edit Notice, Grid Loader, Locked Content, Password Strength, Progress Sections, Pulse Loader, Quick Exit, Status Button, Task Tray, Watermark
- **Chat and AI:** Agent Question, Agent Run List, Agent Screen, Attachment, Chat Notice, Conversation, Generated Label, Message Actions, Model Picker, Prompt Suggestions, Reasoning, Sources, Streaming Text, Thinking Indicator, Tool Call
- **Commerce:** Address Check, Address Form, Bundle Picker, Cart, Delivery Estimate, Payment Method Picker, Payment Schedule, Product Grid, Review Form, Shipping Options, Store Credit, Transfer Details, Voucher
- **Typography:** Blockquote, Heading, Icon Text, Inline Code, Text

</details>

<details>
<summary>Charts: 12</summary>

Adjacency Matrix, Arc Diagram, Chart Export, Correlation Matrix, Drill-Down Bar Chart, Marimekko Chart, Pyramid Diagram, Radar Chart, Radial Bar Chart, Share Bar, Slope Chart, Venn Diagram

</details>

<details>
<summary>Effects: 7</summary>

- **Text effects:** Media Text, Outline Text, Text Ring
- **Background effects:** Pause Motion
- **Interactive effects:** Floating Reactions, Preview List, Scroll Stage

</details>

<details>
<summary>Animated icons: 13</summary>

Animated Actions, Animated Alerts, Animated Arrows, Animated Communication, Animated Navigation, Animated Transfers, Cart Fill Icon, Cloud State Icon, Document State Icon, Level Icons, Message State Icon, Parcel State Icon, Sort Icon

</details>

<details>
<summary>Sections and pages for websites: 17</summary>

- **Heroes:** Hero with a Screen Below
- **Headers and footers:** Page Opening, Site Footer with Columns, Site Header with Menus
- **Features:** Feature Beside a Picture, Features in a Grid, Features in Rows, Features in Tabs
- **Pricing:** Pricing Cards, Pricing Table
- **Customers and proof:** Logos in a Row, Testimonials in a Grid
- **Contact and calls to action:** Call to Action in One Row, Centred Call to Action, Contact Form and Facts, Questions in One Column
- **Articles and docs:** Changelog

</details>

<details>
<summary>For developers: 2</summary>

- **Hooks:** useEventDrag, useRouterLinks

</details>

<!-- /sync:finished -->

## Started, not finished

What somebody has begun and what is still missing, step by step. A tick means that the step is finished. Unless it says so, nothing in this part is released yet. A step that turns up later is added here.

### Pieces that are being made

<!-- sync:making -->

Counted on 26 December 2026.

<details>
<summary>Built, and waiting for a second look: 27</summary>

- **Key Value Editor** (forms and inputs): Pairs of a name and a value, for variables, headers and labels, pasted as a whole.
- **Appointment Picker** (dates and times): Pick a day, then a free time, in one's own time zone: booking in one piece.
- **Event Calendar Agenda** (dates and times): Events as a list under the day they are on: the view that works on every phone.
- **Carousel** (media): A row of slides to swipe, press or key through, one or several at a time.
- **Photo Grid** (media): Many photos in even rows or squares, laid out before any of them loads.
- **Scroll Progress** (navigation): A thin line or ring that shows how far one has read.
- **Bento Grid** (layout): Tiles of different sizes that always close to a full rectangle.
- **Notification List** (feedback): Rows of what happened: who, what, when, read or not, and what to do about it.
- **Nutrition Table** (commerce): What is in a food by 100 g and by portion, with its ingredients and allergens.
- **Product Filters** (commerce): Filters a list by brand, size, colour and more, with counts and what is applied.
- **Size Guide** (commerce): A table of sizes in centimetres and inches that finds the size for your measures.
- **Footnotes** (typography): Numbered notes in a text, readable in place and listed at the end.
- **Heading Anchor** (typography): A heading with an address of its own and a button that copies the link to it.
- **Prose** (typography): Styles a whole text from Markdown or a CMS, and leaves components inside it alone.
- **Scramble Text: on hover** (text effects): Lets Scramble Text play when its link or button is hovered or focused.
- **Split Text: order** (text effects): Starts the letters or words from the middle, the ends or in a scattered order.
- **Spoiler Text** (text effects): Covers a few words until the reader asks to see them.
- **Wave Text** (text effects): A soft wave that runs through the letters, for waiting or for play.
- **Media Backdrop** (background effects): A picture or a silent film that fills a section, with words readable on top.
- **Curtain Reveal** (interactive effects): The page slides up off a footer that waited below it, or over a title.
- **Sticky Cards** (interactive effects): Cards that are held at the top and pile up while people scroll.
- **Animated Files** (animated icons): Files, folders, archives, clipboards and attachments.
- **Animated People** (animated icons): People, faces, keys and shields for teams, profiles and safety.
- **Assistant State Icon** (animated icons): One sign for an assistant that rests, listens, thinks, speaks or needs you.
- **Mood Face Icon** (animated icons): A face whose mouth follows a value from unhappy to happy.
- **Pie Progress Icon** (animated icons): A disc that fills like a cake with what is done, at the size of text.
- **ICS** (helpers without a page of their own): Writes calendar files that every calendar app opens.

</details>

<details>
<summary>Fonts, built, and waiting for a second look: 437</summary>

- **Without serifs** (75): ABeeZee, Albert Sans, Alegreya Sans, Alumni Sans, Andika, Antonio, Anybody, Arimo, Arsenal, Asap, B612, Barlow, Cabin, Cal Sans, Cantarell, Carlito, Chivo, Commissioner, Didact Gothic, Dosis, Epilogue, Exo 2, Familjen Grotesk, Fira Sans, Fjalla One, Funnel Sans, Gabarito, Geologica, Golos Text, Host Grotesk, Inclusive Sans, Jost, Julius Sans One, Karla, Kumbh Sans, League Gothic, League Spartan, Libre Franklin, Maven Pro, Merriweather Sans, Mozilla Text, Mulish, National Park, Nunito Sans, Overpass, Oxygen, Parkinsans, Philosopher, PT Sans, Quattrocento Sans, Questrial, Radio Canada, Rajdhani, Red Hat Display, Red Hat Text, Reddit Sans, Roboto Flex, Saira, Schibsted Grotesk, Signika, Sofia Sans, Sora, Special Gothic, Spline Sans, SUSE, Teko, Tenor Sans, TikTok Sans, Titillium Web, Ubuntu Sans, Urbanist, Varela Round, Wix Madefor Text, Yanone Kaffeesatz, Ysabeau
- **With serifs** (42): Alegreya, Andada Pro, Baskervville, Bona Nova, Brygada 1918, Cardo, Castoro, Crimson Pro, Domine, Eczar, Faustina, Forum, Gelasio, Gentium Plus, GFS Didot, Gloock, Ibarra Real Nova, IBM Plex Serif, IM Fell English, Inria Serif, Libertinus Serif, Libre Bodoni, Libre Caslon Display, Libre Caslon Text, Marcellus, Noticia Text, Noto Serif Display, Old Standard TT, Petrona, Piazzolla, Platypi, Playfair, Prata, PT Serif, Quattrocento, Roboto Serif, Rufina, Sorts Mill Goudy, Vollkorn, Yeseva One, Young Serif, Yrsa
- **With heavy serifs** (14): Aleo, Arvo, Besley, Bevan, BioRhyme, Bree Serif, Crete Round, Hepta Slab, Josefin Slab, Montagu Slab, Patua One, Podkova, Rokkitt, Ultra
- **For code** (25): Anonymous Pro, Azeret Mono, B612 Mono, Chivo Mono, Cousine, Cutive Mono, DM Mono, Fira Mono, Google Sans Code, Inconsolata, Intel One Mono, Kode Mono, Lilex, M PLUS 1 Code, Major Mono Display, Nanum Gothic Coding, Overpass Mono, PT Mono, Red Hat Mono, Reddit Mono, Share Tech Mono, Sometype Mono, Spline Sans Mono, Ubuntu Sans Mono, Xanh Mono
- **For headlines** (64): Allerta Stencil, Audiowide, Bangers, Berkshire Swash, Black Ops One, Bubblegum Sans, Bungee, Calistoga, Caprasimo, Chewy, Cinzel Decorative, Climate Crisis, Codystar, Comfortaa, Creepster, DynaPuff, Flow Circular, Funnel Display, Gluten, Grenze Gotisch, Handjet, Honk, Imbue, Italiana, Jacquard 24, Jersey 10, Kalnia, Lilita One, Luckiest Guy, Metal Mania, Michroma, Micro 5, Monoton, Mountains of Christmas, MuseoModerno, Nabla, Oxanium, Pirata One, Poiret One, Press Start 2P, Redacted, Righteous, Rubik Glitch, Russo One, Rye, Saira Stencil, Silkscreen, Six Caps, Sixtyfour, Sniglet, Special Elite, Special Gothic Expanded One, Staatliches, Stardos Stencil, Syncopate, Tektur, Tilt Neon, Tilt Warp, Tiny5, Titan One, Uncial Antiqua, UnifrakturMaguntia, VT323, Wallpoet
- **Handwriting** (38): Alex Brush, Allura, Amatic SC, Architects Daughter, Bad Script, Ballet, Balsamiq Sans, Cabin Sketch, Comic Neue, Cookie, Courgette, Covered By Your Grace, Gloria Hallelujah, Gochi Hand, Homemade Apple, Indie Flower, Kaushan Script, Lobster, Marck Script, Merienda, Mr Dafoe, Neucha, Oleo Script, Parisienne, Patrick Hand, Pinyon Script, Playball, Playpen Sans, Playwrite DE Grund, Playwrite FR Trad, Playwrite GB S, Reenie Beanie, Rock Salt, Sacramento, Satisfy, Shadows Into Light, Tangerine, Yellowtail
- **For other scripts than Latin** (145): Abhaya Libre, Abyssinica SIL, ADLaM Display, Alef, Alexandria, Almarai, Aref Ruqaa, Arima, Assistant, Atma, Bai Jamjuree, Baloo 2, Baloo Bhaina 2, Baloo Da 2, Baloo Tamma 2, Battambang, BIZ UDPGothic, BIZ UDPMincho, Black Han Sans, Cactus Classical Serif, Catamaran, Chakra Petch, Changa, Charm, Chilanka, Chiron Hei HK, Chiron Sung HK, Chonburi, David Libre, Dela Gothic One, Do Hyeon, Dongle, DotGothic16, El Messiri, Estedad, Gaegu, Galada, Gayathri, Gothic A1, Gowun Batang, Gowun Dodum, Gulzar, Hachi Maru Pop, Hahmlet, Hanuman, Hind, Hind Guntur, Hind Madurai, Hind Mysuru, Hind Siliguri, Hind Vadodara, Huninn, IBM Plex Sans Thai Looped, Itim, Jua, K2D, Kaisei Opti, Kantumruy Pro, Karantina, Karma, Kavivanar, Klee One, Kosugi Maru, Koulen, Lalezar, Lateef, LINE Seed JP, Long Cang, LXGW Marker Gothic, M PLUS 1p, Ma Shan Zheng, Mali, Mandali, Manjari, Marhey, Markazi Text, Martel, Menbere, Miriam Libre, Mitr, Modak, Mogra, Moul, Mukta Mahee, Nanum Gothic, Nanum Myeongjo, Nanum Pen Script, Noto Kufi Arabic, Noto Rashi Hebrew, Noto Sans Adlam, Noto Sans Canadian Aboriginal, Noto Sans Cherokee, Noto Sans Javanese, Noto Sans Meetei Mayek, Noto Sans Syriac, Noto Sans Thaana, Noto Sans Tifinagh, Noto Serif Armenian, Noto Serif Bengali, Noto Serif Devanagari, Noto Serif Ethiopic, Noto Serif Georgian, Noto Serif Gujarati, Noto Serif Gurmukhi, Noto Serif Hebrew, Noto Serif Kannada, Noto Serif Khmer, Noto Serif Lao, Noto Serif Malayalam, Noto Serif Oriya, Noto Serif Sinhala, Noto Serif Tamil, Noto Serif Telugu, Noto Serif Thai, Noto Serif Tibetan, Nuosu SIL, Padauk, Pridi, Prompt, Ramabhadra, Rasa, Readex Pro, Reem Kufi, RocknRoll One, Rozha One, Scheherazade New, Secular One, Shippori Mincho, Stick No Bills, Suez One, Suranna, Tajawal, Taviraj, Tiro Bangla, Tiro Devanagari Hindi, Tiro Gurmukhi, Tiro Kannada, Yaldevi, Yatra One, Yusei Magic, ZCOOL KuaiLe, ZCOOL QingKe HuangYou, ZCOOL XiaoWei, Zen Maru Gothic, Zen Old Mincho
- **Pairings** (34): Amharic Pairing, Arabic Pairing, Arcade Pairing, Archive Pairing, Bengali Pairing, Chinese Pairing, Classroom Pairing, Cockpit Pairing, Company Pairing, Contrast Pairing, Deco Pairing, Diner Pairing, Handbook Pairing, Handset Pairing, Hebrew Pairing, Hindi Pairing, Hong Kong Pairing, Invitation Pairing, Japanese Pairing, Korean Pairing, Letterpress Pairing, Literary Pairing, Orbit Pairing, Persian Pairing, Round Japanese Pairing, Runway Pairing, Saloon Pairing, Scoreboard Pairing, Siblings Pairing, Tamil Pairing, Tavern Pairing, Telugu Pairing, Terminal Pairing, Thai Pairing

</details>

<details>
<summary>Begun, and not finished: 20</summary>

- **Filter Bar** (forms and inputs): Conditions as chips above a list: add one, change its value, take it away.
- **Rich Text Editor** (forms and inputs): Formatted text with headings, lists and links, for comments, articles and mails.
- **Due Date** (dates and times): Due tomorrow, 3 days overdue, done: a deadline that says how close it is.
- **Duration Field** (dates and times): A length of time as hours and minutes, typed in parts or as 1h 30m.
- **JSON Viewer** (data display): Browses JSON as a tree that folds, searches and copies values or their paths.
- **Kanban** (data display): A board of columns with cards that move from one to the next.
- **Live Value** (data display): Marks a value for a moment when it rises or falls, and shows when it is old.
- **Vote** (data display): Votes up, or up and down, with their sum, for ideas, answers and comments.
- **Pan Zoom** (media): A frame in which a plan, a diagram or a large picture can be moved and enlarged.
- **Language Switcher** (navigation): Lets people read the same page in another language, each named in itself.
- **Tour** (overlays): Leads people through a screen, step by step, with a light on each part.
- **Ask Selection** (chat and ai): Offers to ask about, quote or explain the words somebody has just marked.
- **Change Review** (chat and ai): Shows what is to change in a text, to accept or reject piece by piece.
- **Invoice** (commerce): A bill people can read, print and check, with several tax rates and any currency.
- **Plan Picker** (commerce): Chooses or changes a subscription inside an app, and shows what the change costs.
- **Scroll Story** (interactive effects): Steps of text scroll past a picture that stays and follows along.
- **Sideways Scroll** (interactive effects): A row of panels that goes sideways while the page scrolls down.
- **Software Product** (whole templates): A website for a product that teams buy on the web, with prices and a page per feature.
- **Gantt Scale** (helpers without a page of their own): The arithmetic of a plan: days to places, links, spans and what moves with what.
- **Parse ANSI** (helpers without a page of their own): Reads the colour codes in a program's output and gives pieces of text with a look.

</details>

<!-- /sync:making -->

### The first whole template: Software Product

A website for a software product, to change into your own. For 0.3.0. It gathers on [a branch](https://github.com/chrisholloway5/glowyx-ui/tree/t-software-site).

- [x] The front page, the prices, four pages about features, and a page to get in touch.
- [x] A form to sign up that knows which plan somebody chose.
- [x] A readme that says how to make it yours, and what to do before it goes online.
- [ ] **Repairs, under way:** a review and a trial from scratch found 32 faults, in the template and in what builds it. The worst one stopped the finished website from building.
- [ ] A page with news about the product, and pages for terms and privacy.
- [ ] Pictures of the product instead of placeholders.
- [ ] A second trial outside this repository, from the first command to a website that runs.
- [ ] A page on the docs site with a preview and a download.

After it come the other nine: Portfolio, Accounts and Billing, Agency, Restaurant, Documentation, Admin Panel, Online Shop, AI Chat and Magazine. None of them is begun.

### Some 50 more components

For 0.3.0, as far as they are finished by then. They come to GitHub when they are checked.

- [x] A first version of each: a carousel, a photo grid, a filter bar, an invoice, an appointment picker, a viewer for JSON and more.
- [ ] Tests, examples and docs for those that still lack them.
- [ ] A second look at each, by somebody who didn't build it.
- [ ] Bringing them together with the rest of 0.3.0.

### Fonts: from 130 to more than 500

For 0.3.0.

- [x] 403 new fonts and 34 new pairings are added on [a branch of their own](https://github.com/chrisholloway5/glowyx-ui/tree/fonts-500), each with its page.
- [ ] A second look by somebody who didn't add them.
- [ ] Bringing them together with the rest of 0.3.0, without making the docs pages heavier.

### Icons: from 1,245 to 10,000

6,000 or more for 0.3.0, all of them for 0.5.0.

- [x] 7,131 icons are drawn, 5,886 of them new, on [a branch](https://github.com/chrisholloway5/glowyx-ui/tree/icons-10000), in the same five styles.
- [x] A docs page that stays quick with 10,000 of them.
- [ ] A look at every new drawing: is it right, and does it look like one of the set?
- [ ] Search words for all of them, so that people find an icon by what they call it.
- [ ] The rest up to 10,000.

### The Figma kit

For 0.3.0.

- [x] A script on [a branch](https://github.com/chrisholloway5/glowyx-ui/tree/figma-kit) that reads the components in a browser and writes down their boxes, colours, sizes and variants.
- [x] A plugin that draws the kit from it.
- [x] A page for the docs that says how to make the kit and how to use it.
- [ ] A check of every component in Figma itself, light and dark.
- [ ] Publishing it to Figma's Community, so that designers get it without the plugin.

### Repairs for 0.2.2

They gather on [a branch](https://github.com/chrisholloway5/glowyx-ui/tree/light-styles). What has a tick here gets one in [0.2.2](#022-fixes) too, once it has had its second look.

- [x] Long tables: typing beside one of 1,000 rows took the browser more than a second for each letter. With the repair it takes less than a thousandth of one.
- [x] Tests that refuse the kind of style rule that caused it.
- [x] Description List without Tailwind CSS, and Shimmer Text in Firefox.
- [ ] Gradient Text and Text Highlight, which break onto a second line in Firefox too. That is mended for 0.3.0, and not in this version yet.
- [ ] A second look at 249 changed rules, so that nothing looks different by accident.

### Files that prove where they come from

For the next release.

- [x] **There already:** every version on npm since 0.1.0 is signed with where and how it was built.
- [x] **There already:** once a week, a long round of tests with inputs that nobody thought of.
- [ ] The package and its proof as files of each release on GitHub, also for the three that are out.
- [ ] The [OpenSSF Best Practices](https://www.bestpractices.dev/projects/18728) badge: the project is registered, its questions aren't answered yet.

### The rich text editor

For 0.4.0.

- [x] A first version with its docs, on [a branch](https://github.com/chrisholloway5/glowyx-ui/tree/w-t1-014-rich-text-editor). Its own tests pass.
- [ ] A review: nobody but its builder has looked at it.
- [ ] A way to install it without making the library heavier for everybody, because it needs seven more packages.
- [ ] Tests in Firefox and in the engine of Safari, and bringing it together with what has changed since.

### What nobody has tried yet

The tests run on a computer, in Firefox and in the engines of Chrome and Safari. These are still open, and [a report](https://github.com/chrisholloway5/glowyx-ui/issues/new/choose) from somebody who tries one helps:

- [ ] Real phones and tablets, with iOS and with Android.
- [ ] Safari itself, and not only its engine.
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
- [x] **Charts:** they cope with numbers that are extremely small, and with years that no calendar has. One with a log scale no longer stays empty.
- [x] **Trace Chart:** the time that a step waited no longer counts as its own work.
- [x] **Tables saved for a spreadsheet:** a cell that looks like a formula stays text, also when an invisible sign stands before it.
- [ ] **Speed:** typing, opening a menu and adding a row stay quick on a page with a long table.
- [ ] **Description List:** it has its lines and its spacing without Tailwind CSS too.
- [ ] **Shimmer Text:** several words stay on one line in Firefox.

### 0.3.0: whole templates, sections, fonts and a Figma kit

**Goal:** 750 or more React components, 10 whole templates, 500 or more fonts, 6,000 or more icons, 1,450 or more CSS variables and a Figma kit.

- [ ] **Ten whole templates:** Software Product, Portfolio, Documentation, Agency, Magazine, Restaurant, Accounts and Billing, Admin Panel, Online Shop and AI Chat. Each will be a finished website or app with 5 to 10 pages, to start with one command or to download.
- [ ] **About 150 sections and pages to copy:** for websites, such as menus, prices and questions; for apps, such as sign-in, settings and dashboards; and for shops, such as product, cart and checkout.
- [ ] **A Figma kit,** made from the components themselves: the colours, sizes and corners as variables for light and dark, the text and shadow styles, the icons, and the components with their variants.
- [ ] **500 or more fonts,** also for more of the world's scripts, with more pairings that go well together.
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

<!-- sync:plan-0.3.0 -->

**By name:** 161 finished, 36 being made, 176 to come, 437 fonts and pairings being made. [The page on 0.3.0](docs/roadmap/0.3.0.md) names all of them and says of each what it is. With all of these, there are 772 React components.

| | Finished | Being made | To come |
|:---|---:|---:|---:|
| Components | 110 | 20 | 34 |
| Charts | 12 | 0 | 0 |
| Effects | 7 | 7 | 0 |
| Animated icons | 13 | 5 | 0 |
| Sections and pages for websites | 17 | 0 | 66 |
| Sections and pages for apps | 0 | 0 | 45 |
| Sections and pages for shops and bookings | 0 | 0 | 19 |
| Whole templates | 0 | 1 | 9 |
| For developers | 2 | 3 | 3 |
| Fonts | 0 | 437 | 0 |

Still to come in 0.3.0:

<details>
<summary>Components: 34</summary>

- **Forms and inputs:** Request Builder
- **Dates and times:** Add to Calendar
- **Data display:** Data Table, Data Table Cards, Data Table Cells, Data Table Columns, Email Code, Parameter List, Record Panel, Support Table
- **Media:** Clip Feed, Email Image, Image Gallery, Locator Map, Media Picker
- **Navigation:** Email Foot
- **Layout:** Email Columns, Email Frame
- **Overlays:** Floating Window
- **Feedback:** Notification Center
- **Chat and AI:** Artifact, Citation, Inline Assist, Message Versions, Sandbox Preview
- **Commerce:** Allergen Filter, Buy Box, Checkout Parts, Email Button, Email Lines
- **Typography:** Email Text, Font Pairing Picker, Font Specimen, Numbered Clauses

</details>

<details>
<summary>Sections and pages for websites: 66</summary>

- **Heroes:** Full Picture Hero, Portfolio Hero, Statement Hero
- **Landing pages:** CV Page
- **Headers and footers:** Announcement Line, Contact Footer, Directory Footer, Documentation Footer, Documentation Header, Floating Site Header, Footer with Email Address, Footer with Large Name, Full Screen Menu Header, Page Opening with Facts, Product Footer, Publication Footer, Publication Header, Shop Footer, Shop Header, Simple Footer, Simple Site Header, Site Header for One Task, Site Header over a Picture
- **Features:** Bento: A Place at a Glance, Bento: Picture Mosaic, Features: Selected Work, Features: Services List, Features: Strip of Promises, How It Works: Down the Page, How It Works: Steps in a Row
- **Customers and proof:** Customer Stories: Cards, Customer Story: Page, Logos: Moving Rows, Numbers: With a Story, Testimonial: Portrait and Results, Testimonial: Single, Testimonials: Slides
- **Contact and calls to action:** Call to Action: Over Light, Contact: About a Project, Contact: Book a Talk, Contact: Where We Are, Newsletter: Choose What Comes, Newsletter: One Line, Newsletter: See the Last One, Questions: Title Beside
- **Articles and docs:** API Reference Page, Article: About the Author, Article: Ending, Article: Opening, Article: Read Next, Article: Whole Page, Author: Page, Blog: By Year, Blog: Front Page, Blog: Titles and Dates, Blog: Topic Page, Documentation Home Page, Documentation Page, Site Search Results
- **Company and small pages:** Events, Job Page, Legal Page, Page Not Found, Team: Few and Large, Team: Portraits, Team: With Free Places

</details>

<details>
<summary>Sections and pages for apps: 45</summary>

- **Dashboards:** Dashboard: start page, Figures: row, Panel: needs you now, Panel: trend with breakdown
- **Sign-in and first steps:** Accept an Invitation, Check Your Inbox, Forgot Password, Invite People, New Password, Sign-in Card, Sign-up Card, Two-step Challenge, Verify Code
- **Settings:** Account Settings, Appearance Settings, Assistant Settings, Billing Settings, Change Plan, Devices and Sessions, Members, Notification Settings, Password Settings, Payment Failed, Profile Settings, Security Settings, Settings on One Page, Settings Shell, Two-step Setup, Usage and Limits
- **Work screens:** Bulk Change, Create Form, Export Dialog, Quick Create Drawer, Record Page, Report Page, Sidebar Shell, Table Screen, Table with Detail Panel
- **AI:** AI: ask your documents, AI: chat, AI: chat with a canvas, AI: project space, AI: start
- **E-mails:** Confirm Address Email, Digest Email

</details>

<details>
<summary>Sections and pages for shops and bookings: 19</summary>

- **Shop:** Cart Drawer, Cart Page, Category Tiles, Checkout in Steps, Dish Options, Food Checkout, Order Confirmation, Order List, Order on Its Way, Parcel Tracking, Product Details, Product List, Product Page, Product Reviews, Product Shelf, Restaurant Menu to Order, Send Something Back, Shop Campaign
- **Bookings and tickets:** Table Booking

</details>

<details>
<summary>Whole templates: 9</summary>

Accounts and Billing, Admin Panel, Agency, AI Chat, Documentation, Magazine, Online Shop, Portfolio, Restaurant

</details>

<details>
<summary>For developers: 3</summary>

- **Hooks:** useWebFont
- **Helpers without a page of their own:** Theme derive, Theme export

</details>

<!-- /sync:plan-0.3.0 -->

<!-- sync:next -->

**Ready so far, and not released yet: 159 more React components, 8 more CSS variables and 2 more hooks.** Until it is out, `npm install glowyx-ui` gives you 0.2.1.

They wait on a branch of their own, [`pieces`](https://github.com/chrisholloway5/glowyx-ui/tree/pieces).

<!-- /sync:next -->

### 0.4.0: boards, data grids, effects and colour themes

**Goal:** 1,050 or more React components, 14 whole templates, 8,000 or more icons, 1,590 or more CSS variables and 12 themes.

- [ ] **Four more whole templates:** Event, Course, Help Desk and Project Tool.
- [ ] **About 180 more sections and pages:** front pages for different trades, dashboards for money, sales, people and projects, mail and chat apps, and pages for tickets and bookings.
- [ ] **About 100 components** for tables, boards, maps, files and texts, among them a data grid, a kanban, a tree view, a file tree, a street map, a tour and a rich text editor.
- [ ] **More charts,** among them a scatter chart, a gauge, a treemap, a histogram and a sankey chart.
- [ ] **About 30 effects,** among them sparkles, confetti, parallax and a globe.
- [ ] **Eleven colour themes** beside the default one, and a small panel in which people choose one.

<!-- sync:plan-0.4.0 -->

**By name:** 10 being made, 335 to come. [The page on 0.4.0](docs/roadmap/0.4.0.md) names all of them and says of each what it is. With all of these, there are 1,083 React components.

| | Finished | Being made | To come |
|:---|---:|---:|---:|
| Components | 0 | 9 | 82 |
| Charts | 0 | 0 | 9 |
| Effects | 0 | 1 | 28 |
| Sections and pages for websites | 0 | 0 | 87 |
| Sections and pages for apps | 0 | 0 | 81 |
| Sections and pages for shops and bookings | 0 | 0 | 14 |
| Whole templates | 0 | 0 | 4 |
| For developers | 0 | 0 | 16 |
| Themes and styles | 0 | 0 | 14 |

Still to come in 0.4.0:

<details>
<summary>Components: 82</summary>

- **Forms and inputs:** Account Number Field, Alt Text Field, Checklist Editor, Declaration, Fill in the Blanks, Guest Picker, Hand-in, Leave Request, Linked Numbers, Match Pairs, Place Search, Query Builder, Quiz Question, Reply Composer, Rubric, Scan Field, Tree Select, Trip Search
- **Dates and times:** Event Form, Event Tray, Focus Timer, Interval Timer, Recurrence Editor, Resource Scheduler, Session Planner
- **Data display:** Access List, Approval Chain, Certificate, Check Answers, Data Grid, Data Grid Editing, Data Table Details, Data Table Groups, Data Table Resize, Device Tile, Escalation Policy, File Grid, File Tree, Flash Cards, Gantt, Gantt Editing, Gradebook, Job Card, Leaderboard, Milestone Track, Place Card, Queue Status, Quiz Review, Recipe Ingredients, Recovery Codes, Release Notes, Salary Range, Scoreboard, Sticky Note, Task Links, Tree View, Weather Forecast
- **Media:** Media Playlist, Scene Frame, Street Map
- **Navigation:** Course Outline, Exam Navigator, Mega Menu, Mini Map
- **Layout:** Area Select, Masonry, Transform Box, Whiteboard
- **Overlays:** Display Settings, Find and Replace, Saved Replies
- **Feedback:** Hint Ladder, Reply Deadline, Streak
- **Chat and AI:** Agent Steps, Answer Feedback, Usage Breakdown
- **Commerce:** Balance Card, Dish Builder, Journey Card
- **Typography:** Heading Group
- **Tools for themes:** Theme Picker

</details>

<details>
<summary>Charts: 9</summary>

Bullet Chart, Chart Brush, Combined Chart, Gauge, Histogram, Sankey Chart, Scatter Chart, Treemap, Uptime Bar

</details>

<details>
<summary>Effects: 28</summary>

- **Text effects:** Animated Underline, Line Reveal, Overflow Text, Rolling Number, Scroll Text, Text Morph
- **Background effects:** Cell Grid, Corner Glow, Dither, Light Paths, Light Rays, Mesh Gradient, Meteors, Pattern, Perspective Grid, Radiating Rings, Sparkles, Star Field, Texture
- **Interactive effects:** Confetti, Enter and Exit, Globe, Live Pill, Parallax, Scroll Reveal, Shine Sweep, Smooth List, View Swap

</details>

<details>
<summary>Sections and pages for websites: 87</summary>

- **Heroes:** Bento Hero, Booking Hero, Centred Hero, Editorial Hero, Event Hero, Hero for a Phone App, Hero over an Effect, Hero with Code, Hero with Email Form, Hero with Film, Hero with Picture Band, Hero with Request Form, Local Business Hero, Prompt Hero, Search Hero, Split Hero with Picture, Split Hero with Screen
- **Landing pages:** Landing: AI Product, Landing: Charity, Landing: Clinic, Landing: Course, Landing: Developer Product, Landing: Gym, Landing: Hotel, Landing: Mobile App, Landing: Portfolio, Landing: Restaurant, Landing: Software, Landing: Studio, Landing: Trades, Programme Page, Service Page
- **Headers and footers:** Countdown Bar, Footer with a Last Call, Footer with Newsletter, Help Centre Opening, One-page Header, Organisation Footer, Service Notice, Site Header with Mega Menu
- **Features:** Bento: Product Features, Bento: Product in the Middle, Features: Accordion, Features: Long List, Features: One Large Screen, Features: Picture Cards, Features: Security, How It Works: Step by Step, Integrations: Grid
- **Pricing:** Comparison: Before and After, Comparison: Side by Side, Pricing: Build Your Own, Pricing: By Team Size, Pricing: For Large Customers, Pricing: Free and Paid, Pricing: Give an Amount, Pricing: List of Services, Pricing: One Price, Pricing: Rate Card
- **Customers and proof:** Logos: Wall by Field, Numbers: Row, Numbers: With Sources, Testimonials: Wall
- **Contact and calls to action:** Call to Action: Talk to a Person, Call to Action: With a Picture, Contact: Ask First, Then Show, Contact: Channels, Contact: Just a Form, Contact: Several Places, Questions: All Open
- **Articles and docs:** Blog: Cards, Blog: One Large, Some Small, Blog: Overview Page
- **Company and small pages:** About Page, About: Our Story, About: What We Hold To, Careers, Coming Soon Page, Contact Page, Event Page, Link Page, Maintenance Page, Pricing Page, Server Error Page, Status Page, Team: One Person, Team: Rows

</details>

<details>
<summary>Sections and pages for apps: 81</summary>

- **Dashboards:** Dashboard: campaigns, Dashboard: company money, Dashboard: filter bar, Dashboard: first run, Dashboard: help desk, Dashboard: my courses, Dashboard: pages under one filter, Dashboard: people, Dashboard: project portfolio, Dashboard: sales pipeline, Dashboard: service health, Dashboard: shop today, Dashboard: subscriptions, Dashboard: the whole company, Dashboard: website visitors, Figures: tabs over a chart, Panel: busy hours, Panel: latest records, Panel: parts of a whole, Panel: ranked lists, Panel: scorecard, Panel: targets and pace
- **Sign-in and first steps:** First Steps, Getting Started List, Link Landing, Passwordless Sign-in, Sign-in in Steps, Split Sign-in
- **Settings:** API Keys, Confirm Identity, Leave or Delete, Workspace Settings
- **Work screens:** Attendance List, Calendar Screen, Card List, Edit Form, File Browser, Focus Shell, Import Wizard, List and Detail Screen, Project List, Project Overview, Project Plan, Rail Shell, Rule Editor, Saved Views Screen, Search Results, Stacked List, Step Wizard, Task Board, Task List Screen, Task Page, Top Bar Shell, Workload
- **AI:** AI: agent console
- **Messages and media:** Call: meeting room, Chat: groups, Chat: messages, Chat: team channels, Comments: under an article, Feed: home, Feed: one post, Mail: three panes, Music: library and player, Notifications: page, Profile: social, Support: help pages, Support: help window, Support: my requests, Support: ticket desk, Video: course, Video: watch
- **Phone screens:** Phone: detail, Phone: home, Phone: messenger, Phone: search
- **E-mails:** Event Email, Password Reset Email, Receipt Email, Shipping Email, Welcome Email

</details>

<details>
<summary>Sections and pages for shops and bookings: 14</summary>

- **Shop:** Checkout Start, Invoice Page, One-Page Checkout, Order Page, Product Quick View, Shop Account Home, Shop Home, Shop Search Results
- **Bookings and tickets:** Appointment Booking, Class Timetable, Names for the Tickets, Place to Stay, Ticket Choice, Ticket Pass

</details>

<details>
<summary>Whole templates: 4</summary>

Course, Event, Help Desk, Project Tool

</details>

<details>
<summary>For developers: 16</summary>

- **Hooks:** useDashboardState, useHover, useListKeys, useRevealInvalid with tabs
- **Helpers without a page of their own:** Component variables, Hierarchy Trail, Layer tokens, Layout tokens, Motion tokens, Pattern Tiles, Shader Parts, Theme file, Tile Math, useCanvasLayer, useShaderLayer, useThemeInks

</details>

<details>
<summary>Themes and styles: 14</summary>

- **Colour themes:** Blue, Emerald, High Contrast, Ink, Orange, Red, Rose, Slate, Stone, Teal, Violet
- **Modes:** System mode, Wireframe mode
- **Ready-made styles:** Glows

</details>

<!-- /sync:plan-0.4.0 -->

### 0.5.0: maps, networks and 10,000 icons

**Goal:** 1,550 or more React components, 10,000 or more icons, 1,890 or more CSS variables and 40 or more themes.

- [ ] **All 10,000 icons.**
- [ ] **About 150 more sections for websites,** for many trades and in more shapes.
- [ ] **About 200 components** for work, travel, health and money, among them a terminal, an org chart, an emoji picker, a seating plan and a drawing pad.
- [ ] **About 20 charts,** among them a network graph, a region map, a sunburst chart and a word cloud.
- [ ] **About 65 effects** for text, scrolling and backgrounds, and about 30 sets of icons that move.
- [ ] **About 30 themes,** and a builder that makes one from a few choices.

<!-- sync:plan-0.5.0 -->

**By name:** 1 being made, 518 to come. [The page on 0.5.0](docs/roadmap/0.5.0.md) names all of them and says of each what it is. With all of these, there are 1,556 React components.

| | Finished | Being made | To come |
|:---|---:|---:|---:|
| Components | 0 | 0 | 204 |
| Charts | 0 | 0 | 25 |
| Effects | 0 | 1 | 60 |
| Animated icons | 0 | 0 | 31 |
| Sections and pages for websites | 0 | 0 | 152 |
| For developers | 0 | 0 | 9 |
| Themes and styles | 0 | 0 | 37 |

Still to come in 0.5.0:

<details>
<summary>Components: 204</summary>

- **Forms and inputs:** Allocation Editor, Amount per Period, Calculator, Cascader, Coordinate Field, Drawing Pad, Emoji Picker, Evidence List, Expense Lines, Field Mapper, Filter Input, Formula Bar, Icon Picker, Interest Picker, Interview Scorecard, Light Control, Lock Control, Parcel Size, Password Maker, Paste Table, Priority Matrix, Proof of Delivery, Props Panel, Quick Entry, Radius Picker, Redactor, Rich Text Toolbar, Rollout Control, RSVP Card, Score Sheet, Screen Keyboard, Set Logger, Slug Field, Text Checker, Thermostat, Time Clock
- **Dates and times:** Availability Editor, Availability Grid, Clock, Cycle Calendar, Date Parts Field, Elapsed Time, Event Calendar Resources, Event Details, Schedule Menu
- **Data display:** Achievement List, Air Quality, Audience Questions, Budget List, Business Letter, Calc Sheet, Call Board, Candidate Card, Column Summary, Conflict Resolver, Consent List, Cooking Steps, Custom Icon, Data Grid Clipboard, Data Table Column Menu, Data Table Edit, Data Table Reorder, Departure Board, Deployment Card, Error Group, Experience Timeline, Habit Grid, Holdings, Icon Corner, Idea Matrix, Lab Results, Layer List, League Table, Link Preview, Log Viewer, Medication Plan, Meeting Agenda, Mind Map, Money Illustrations, Name Badge, Objective Tree, Org Chart, Permission Illustrations, Permission List, Pick List, Pipeline View, Queue Ticket, Recurring Payments, Response Viewer, Roadmap, Route Options, Route Steps, Savings Goal, Seating Plan, Share Preview, Shift Card, Shopping List, Stock Level, Stop List, Swimlane Board, Terminal, Thread Summary, Transit Line, Tree Table, Trip Itinerary, Virtual Table, Work Illustrations, Workload Grid
- **Media:** Area Editor, Audio Visualizer, Call Bar, Camera Tile, Document Viewer Panels, Email Viewer, Episode List, Focal Point Picker, Image Hotspots, Image Regions, Live Captions, Map Layers, Marker Cluster, Output Picker, Photo Field, Sign Video, Sleep Timer, Video Dialog, Voice Message
- **Navigation:** Back Link, Column Browser, Environment Switch, Follow Bar, Learning Path, Letter Index, Navbar Search, Scroll Marks, Task List
- **Layout:** Colour Vision Preview, Margin Comments, Paged Document, Whiteboard Links, Whiteboard Shapes
- **Overlays:** Chat Launcher, Comment Pins, Dialog Views, Drop Overlay, Figure Definition, Folder Picker, Guided Task, Long Description, Menu Options, Name Clash, Page Outline Check, Report Content
- **Feedback:** Answer Suggestions, Data Request, Eligibility Result, Fill Loader, Hint Spot, Live Cursors, Message Stack, Page Progress, Path Loader, Save and Return, Sender Notice, Trial Status, Upload Queue
- **Chat and AI:** Assistant Panel, Completion Textarea, Context Usage, Copy Page, File Changes, Generated View, Smart Fill, Source Viewer, Tool Form, Voice Session
- **Commerce:** Auction Bid, Bill Split, Card Controls, Energy Label, Exchange Quote, Fare Picker, Loan Calculator, Membership Card, Product Compare, Region Picker, Shared Ledger, Stamp Card, Stay Price, Tax ID Field, Till Receipt, Transaction List
- **Typography:** Font Picker, Glossary Term, Linked Text, Prose Components, Reader Settings, Reading Level, Rich Message
- **Tools for themes:** Contrast Report, Theme Builder, Theme Panel, Theme Preview, Token Table

</details>

<details>
<summary>Charts: 25</summary>

Beeswarm Chart, Bubble Map, Chart Limit, Chart Measure, Chord Diagram, Circle Packing, Elevation Chart, Energy Flow, Error Bars, Experiment Result, Flow Diagram, Icicle Chart, Interval Chart, Network Graph, Pictogram Chart, Polar Area Chart, Price Hours, Region Map, Request Waterfall, Risk Matrix, Sleep Chart, Status Grid, Sunburst Chart, Tree Diagram, Word Cloud

</details>

<details>
<summary>Effects: 60</summary>

- **Text effects:** Curved Text, Glitch Text, Gradient Text: patterns, Inline Media, Proximity Text, Scroll Marquee, Scroll Words, Shadow Text, Split Flap, Text Annotation, Weight Text
- **Background effects:** Ambient Glow, Blob Shape, Dot Field, Dot Landscape, Floating Items, Glyph Field, Guide Lines, Horizon, Image Filter, Lamp, Light Blinds, Light Column, Light Curtain, Line Waves, Mist, Moving Pattern, Scan Beam, Section Divider, Shader Canvas, Shape Mask, Silk, Topography, Weather Effect
- **Interactive effects:** Assembly Steps, Card Fan, Card Stack, Demo Cursor, Dim Siblings, Edge Blur, Glass Panel, Growing Popover, Hold Button, Logo Cycle, Marching Border, Nudge, Page Transition, Peek Through, Pointer Badge, Pointer Parallax, Scroll Compare, Scroll Draw, Scroll Path, Scroll Trace, Slide to Confirm, Stamp Mark, Swipe Deck, Tear-off, Tilt Card layers, Tilted Wall

</details>

<details>
<summary>Animated icons: 31</summary>

Alarm State Icon, Animated AI Icons, Animated Chart Icons, Animated Commerce, Animated Media Icons, Animated Reward Icons, Animated Time Icons, Bin Level Icon, Calendar Day Icon, Call State Icon, Card Tap Icon, Charging State Icon, Clock Time Icon, Contrast Icon, Dice Icon, Event Answer Icon, Flag Raise Icon, Flame Icon, Gauge Level Icon, Heart Rate Icon, Medal Rank Icon, Passkey State Icon, People Count Icon, Raised Hand Icon, Record State Icon, Rotate Device Icon, Seat State Icon, Shield State Icon, Text Size Icon, Thermometer Level Icon, Traffic Light Icon

</details>

<details>
<summary>Sections and pages for websites: 152</summary>

- **Heroes:** Before and After Hero, Calculator Hero, Campaign Hero, Collage Hero, Customer Quote Hero, Download Hero, Flow Hero, Hero over a Silent Film, Hero with Area Check, Hero with Audience Switch, Hero with Floating Cards, Hero with Live Chart, Hero with Player, Hero with Proof, Hero with Questions, Hero with Tabs, Offer Hero, Slides Hero, Two Ways In, Upload Hero
- **Landing pages:** Landing: Architects, Landing: Band, Landing: Builder, Landing: Cinema and Stage, Landing: Club and Congregation, Landing: Conference, Landing: Consultancy, Landing: Corner Shop, Landing: Council, Landing: Estate Agent, Landing: Guided Journey, Landing: House for Sale, Landing: Law Firm, Landing: Manufacturer, Landing: Money App, Landing: Museum, Landing: Newsletter, Landing: Nursery and School, Landing: Open Source, Landing: Photographer, Landing: Podcast, Landing: Product Launch, Landing: Removals, Landing: Salon, Landing: Sports Team, Landing: Therapist, Landing: Venue for Hire, Landing: Wedding, Service Start Page
- **Headers and footers:** Centred Logo Header, Discount Code Bar, Floating Announcement, Footer with Region Choice, New Service Notice, Official Site Notice, Open in the App Bar, Page Opening with Cover, Page Opening with Sections, Page Opening with Subpages, Preview Bar, Region Suggestion, Rotating Announcements, Section Bar, Ticker Bar, Two-row Site Header
- **Features:** Bento: Company at a Glance, Bento: Personal Page, Bento: Working Pieces, Features: Annotated Picture, Features: By Role, Features: Cards That Open, Features: Every Device, Features: For Developers, Features: For You or Not, Features: Guided Click-Through, Features: Opening Panels, Features: Pinned Picture, Features: Questions to an Assistant, Features: Searchable List, Features: Sliding Cards, Features: Technical Data, Features: Try It Here, Features: Video with Chapters, Features: What Is Inside, Features: Words Over a Picture, How It Works: First Steps in Code, How It Works: Flow Diagram, How It Works: Stacking Cards, How It Works: Who Does What, Integrations: Directory, Integrations: Hub, Integrations: One Connection, Integrations: Ready-Made Recipes
- **Pricing:** Comparison: Moving Over, Comparison: One in Place of Many, Comparison: Us and One Other, Comparison: Which One Is Yours, Pricing: By Who and When, Pricing: Choose a Row, Pricing: Credit Packs, Pricing: Fee or Share, Pricing: Usage Calculator
- **Customers and proof:** Logos: Awards and Memberships, Logos: Marks with a Result, Numbers: Measured Against Others, Numbers: On the Way to a Goal, Numbers: One Claim, One Chart, Press: What Others Wrote, Testimonials: Choose a Person, Testimonials: Gliding Rows, Testimonials: On Film, Testimonials: Ratings with Source
- **Contact and calls to action:** Call to Action: Follows Along, Call to Action: Get the App, Call to Action: Inside an Article, Call to Action: Two Ways, Call to Action: What Happens Next, Contact: Report a Problem, Contact: We Call You, Newsletter: Small Window, Questions: Ask Your Own, Questions: By Topic, Questions: Find the Fault, Questions: With Search
- **Articles and docs:** Article: Part of a Series, Article: Recipe or Instructions, Article: Sources and Changes, Article: Verdict, Blog: Glossary, Download Page, Release Page, Resources: Library, Resources: One Guide, Roadmap Page
- **Company and small pages:** About: A Letter, About: In Chapters, About: In Pictures, About: Over the Years, Accessibility Statement, Age Check Page, Branches Page, Brand Page, Feature Page, Incident Page, No Access Page, Offline Page, Press Page, Privacy Page, Security and Trust Page, Team: Cards with a Life Story, Team: Directory, Thank-you Page

</details>

<details>
<summary>For developers: 9</summary>

- **Hooks:** useCrossFilter, useFilePicker, useScript, useSelection, useStore, useTextSelection, useTextStream, useWebSocket
- **Helpers without a page of their own:** runMany

</details>

<details>
<summary>Themes and styles: 37</summary>

- **Colour themes:** Blossom, Blueprint, Candlelight, Candy, Citrus, Civic, Clay, Clear Signals, Clinic, Concrete, Desert, Eclipse, Forest, Glacier, Glasshouse, Graphite, Lagoon, Manuscript, Matcha, Midnight, Neon, Newsprint, Polar Lights, Porcelain, Poster, Sketchbook, Sky, Terminal Green, Two Inks, Volcano, Volt
- **Modes:** Brand section, Print mode
- **Ready-made styles:** Chart palettes, Entrances and exits, Moulded surfaces, Theme gradients

</details>

<!-- /sync:plan-0.5.0 -->

### 0.6.0: 2,000 React components

**Goal:** 2,000 or more React components, 2,000 or more CSS variables and 60 or more themes.

- [ ] **About 270 sections and pages for apps and shops,** such as dashboards for single trades, tills, bookings and marketplaces.
- [ ] **About 180 components** for media, games and single trades, among them a pivot table, an image editor, a video recorder, a crossword and a boarding pass.
- [ ] **About 25 charts,** among them a stock chart, a family tree, a tournament bracket and a flame graph.
- [ ] **About 30 effects,** and about 30 sets of icons that move.
- [ ] **About 20 more themes.**

<!-- sync:plan-0.6.0 -->

**By name:** 572 to come. [The page on 0.6.0](docs/roadmap/0.6.0.md) names all of them and says of each what it is. With all of these, there are 2,104 React components.

| | Finished | Being made | To come |
|:---|---:|---:|---:|
| Components | 0 | 0 | 175 |
| Charts | 0 | 0 | 27 |
| Effects | 0 | 0 | 37 |
| Animated icons | 0 | 0 | 33 |
| Sections and pages for websites | 0 | 0 | 13 |
| Sections and pages for apps | 0 | 0 | 211 |
| Sections and pages for shops and bookings | 0 | 0 | 52 |
| For developers | 0 | 0 | 4 |
| Themes and styles | 0 | 0 | 20 |

Still to come in 0.6.0:

<details>
<summary>Components: 175</summary>

- **Forms and inputs:** Address History, Alarm Panel, Ballot, Blind Control, Body Map, Bulk Rename, Cell Rules, Channel Composer, Charge Planner, Color Wheel, Condition Report, Crossword, Customs Lines, Dental Chart, Dialer, Door Pin, Easing Editor, Estimate Cards, Experience Editor, Gradient Picker, Intake Counter, Journal Entry, Letter Guess, Markdown Field, Matrix Field, Mood Log, Number Format Picker, Number Line, Number Puzzle, Paper Form, Pattern Tester, Picture Question, Plate Field, Price Alert, Pronunciation Check, Reference Builder, Remote Pad, Retention Rule, Scene Picker, Sentence Builder, Shortcut Recorder, Text Labeler, Touch Joystick, Transaction Sorter, Translated Field, Vehicle Picker, Version Bump
- **Dates and times:** Cron Field, Date Poll, Event Calendar Year, Period Progress, Time Zone Planner, Turn Clock
- **Data display:** Appliance Status, Blame View, Business Card, Chess Board, Community Illustrations, Compass, Data Table Merged Cells, Data Table Pinned Rows, Dependency Updates, Emergency Card, Endpoint, Food Illustrations, Health Illustrations, Helper Slots, Home Illustrations, Inventory Grid, Learning Illustrations, Live Location, Load Plan, Match Timeline, Meal Log, Meal Plan, Memory Cards, Picture Board, Pivot Table, Playing Cards, Privacy Facts, Rack Map, Raised Hands, Responsibility Matrix, Room Layout, Rotating Code, Safety Code, Scenario Table, Skill Matrix, Skill Tree, Stack Trace, Story Map, Team Line-up, Token Inspector, Training Week, Travel Documents, Travel Illustrations, Vaccination Record, Vehicle Card, Vocabulary List, Waitlist Place, Watchlist, Webhook Deliveries
- **Media:** Animated Image, Call Setup, Equalizer, Fretboard, Image Adjust, Image Editor, Image Measure, Image Scrub, Image Turntable, Indoor Map, Map Story, Media Trimmer, Metronome, Page Organizer, Piano Keys, Show Notes, Signage Player, Signing Fields, Slide Deck, Stories, Tuner, Video Recorder
- **Navigation:** Document Tabs, Pinned Bar, Scan Navigation, Swipe Tabs, TV Rail
- **Layout:** Align Tools, Canvas Rulers, Widget Grid
- **Overlays:** Device Pairing, Reading Ruler, Sticker Picker
- **Feedback:** Breathing Guide, Focus Hints, Gesture Hint, Install Prompt, Issue Report, Level Bar, Loading Screen, Presence Menu, Profile Strength, Shape Loader
- **Chat and AI:** Assistant Memory, Conversation Map, Prompt Builder, Read Aloud, Test Results, Token Text, Workflow Canvas
- **Commerce:** Account Statement, Boarding Pass, Growth Calculator, Material Calculator, Offer Summary, Payslip, Personalization Field, Shipping Label, Trade Ticket
- **Typography:** Cross References, Font Axes, Formula, Leader List, Page Search, Parallel Text, Passage Marks, Passage Share, Ruby Text, Superscript, Text Columns, Type Scale Builder, Verse, Vertical Text

</details>

<details>
<summary>Charts: 27</summary>

Bracket Chart, Chart Margins, Chart Notes, Chart Sound, Concentric Diagram, Cycle Diagram, Family Tree, Flame Graph, Flow Map, Growth Chart, Hexbin Chart, Histogram Heatmap, Order Book, Parallel Coordinates, Parliament Chart, Periodic Table, Pitch Chart, Polar Line Chart, Query Plan, Run Splits, Scatter Matrix, Schema Diagram, Set Intersections, Stock Chart, Stream Chart, Sun Arc, Tournament Bracket

</details>

<details>
<summary>Effects: 37</summary>

- **Text effects:** Dot Matrix Text, Drawn Text, Neon Text, Particle Text
- **Background effects:** Bokeh, Day Sky, Flow Field, Metaballs, Needle Field, Radar Sweep, Vortex, Water Light
- **Interactive effects:** Book Cover, Card Ring, Counter Scroll, Diorama, Drag Wall, Envelope, Exploded Layers, Foil Card, Folder Card, Greeting Card, Isometric Stage, Keyboard Map, Leaflet Fold, Loose Cards, Package Box, Pointer Trail, Prize Wheel, Scale Journey, Scratch Card, Scroll Sequence, Section Tone, Tag Sphere, Vertical Dock, Wallet Cards, Zoom Through

</details>

<details>
<summary>Animated icons: 33</summary>

Activity Icon, Align Objects Icon, Animated Development Icons, Animated Device Icons, Animated Editor Icons, Animated Travel Icons, Animated Work Icons, Balance Scale Icon, Ballot Box Icon, Door State Icon, Fan Speed Icon, Gift State Icon, Hourglass Progress Icon, Key Press Icon, Lamp Level Icon, Lift Icon, Mailbox Icon, Moon Phase Icon, Picture In Picture Icon, Plant Growth Icon, Playback Speed Icon, Pointer Mode Icon, Position Accuracy Icon, Puzzle Fit Icon, Room State Icon, Server State Icon, Snap Icon, Stack Order Icon, Storage Level Icon, Tank Level Icon, Ticket State Icon, Umbrella Icon, Wind Direction Icon

</details>

<details>
<summary>Sections and pages for websites: 13</summary>

- **Heroes:** Hero with Live Activity, Places Hero
- **Headers and footers:** Side Site Header
- **Features:** Features: What It Is Made Of
- **Customers and proof:** Numbers: Where We Are
- **Contact and calls to action:** Call to Action: Bring a Friend
- **Articles and docs:** Article: In Pictures, Article: Live, Article: The Short Version
- **Company and small pages:** Old Browser Page, Team: Around the World, Team: Credits, Yearly Report Page

</details>

<details>
<summary>Sections and pages for apps: 211</summary>

- **Dashboards:** Dashboard: AI assistants at work, Dashboard: arrange it yourself, Dashboard: billable hours, Dashboard: building site, Dashboard: charity, Dashboard: cloud and AI costs, Dashboard: customer care, Dashboard: event organiser, Dashboard: experiment result, Dashboard: factory line, Dashboard: farm, Dashboard: fleet and deliveries, Dashboard: found by search, Dashboard: gym or studio, Dashboard: health and habits, Dashboard: hiring, Dashboard: home energy, Dashboard: hospital beds, Dashboard: hotel, Dashboard: household money, Dashboard: investments, Dashboard: machines and load, Dashboard: mailings, Dashboard: medical practice, Dashboard: payments, Dashboard: phone queue, Dashboard: posts and channels, Dashboard: product use, Dashboard: rented homes, Dashboard: restaurant, Dashboard: school, Dashboard: security watch, Dashboard: software delivery, Dashboard: stock and orders, Dashboard: use of an API, Dashboard: wall screen, Dashboard: warehouse, Dashboard: what customers say, Figures: each with its parts, Panel: ask your figures, Panel: chart with what happened, Panel: comparison table, Panel: figure detail, Panel: forecast with assumptions, Panel: how values are spread, Panel: live readings, Panel: map with a list, Panel: objectives and key results, Panel: room left, Panel: status board, Panel: tell me when, Panel: what moved the figure, Report: one sheet to print, Report: send it regularly, Report: the week in words
- **Sign-in and first steps:** Account Notices, App Consent, Choose a Starting Point, Choose a Workspace, Choose an Account, Create a Workspace, Find your Workspace, Finish your Account, New Terms, Organisation Sign-in, Passkey Offer, PIN Sign-in, Sign in on another Device, Sign in or Join, Sign-in Dialog, Sign-in on a Scene, Sign-up in Steps, Sign-up with a Plan, Sign-up with Reasons, Welcome Questions
- **Settings:** Audit Log, Branding, Cancel a Plan, Connected Apps, Credits and Top-up, Developer Apps, Domains, Invite Friends, Invoices, Language and Region, Limit Reached, Mail Preferences, Passkeys and Keys, Payment Method, Payouts, Privacy and Data, Recently Deleted, Roles and Rights, Settings in a Dialog, Single Sign-on and Directory, Support Access, Teams, Theme gallery, Webhooks
- **Work screens:** Application in Parts, Approval Queue, Article Editor, Asset Library, Backlog Planner, Case Page, Day Route, Deals Board, Dialog in Steps, Document Check, Document Signing, Feature Switches, Fill-in Sheet, Floor Plan, Form Answers, Form Builder, Form with Lines, Grouped Table, Idea Board, Inspection Form, Job Runs, Leave Planner, Log Search, Look-up Screen, Matching Screen, Meeting Page, Merge Duplicates, Nested Table, Pages and Notes, People Directory, Places with Map, Print Labels, Query Console, Question Pages, Quick Notes, Record Hub, Record on One Page, Report Builder, Report Library, Roadmap Screen, Room Planner, Scoring Screen, Share Dialog, Shift Planner, Side Panel Shell, Stock Count, Structure Editor, Survey Pages, Table under a Chart, Template Gallery, Test with Time, Time Sheet, Translation Editor, Version History, Weekly Update, Workbench Shell
- **AI:** AI: ask your data, AI: beside your app, AI: coding workspace, AI: long research, AI: meeting notes, AI: one run, AI: picture studio, AI: playground, AI: search with an answer, AI: set up an agent, AI: talk, AI: translate, AI: voice studio, AI: workflow editor
- **Messages and media:** Call: before you join, Call: calls and people, Call: ringing, Chat: about an order, Chat: what waits for you, Comments: beside a document, Community: forum, Community: group, Community: question, Community: reports, Feed: discover, Feed: photo wall, Feed: plan posts, Feed: reader, Feed: short clips, Mail: full-width list, Mail: letter to many, Mail: write, Music: album or playlist, Music: artist, Photos: your library, Podcast: episode, Profile: colleague, Profile: people you know, Video: browse, Video: live, Video: publish
- **Phone screens:** Phone: habits, Phone: home controls, Phone: lesson, Phone: membership offer, Phone: notes, Phone: places on a map, Phone: scan, Phone: send money, Phone: shared costs, Phone: training, Phone: weather, Phone: write a post
- **E-mails:** Invitation Email, News Email, Payment Failed Email

</details>

<details>
<summary>Sections and pages for shops and bookings: 52</summary>

- **Shop:** Address Book, Ask for a Price, Build a Box, Delivery to Several Places, Delivery Windows, Department Page, Digital Product Page, Gift Card, Gift Cards and Credit, Gift List for an Occasion, Grocery Shop, Help Me Choose, Home to Let, Invoice Editor, Kitchen Screen, Made to Order, Makers from A to Z, Marketplace Home, Offer to Accept, Offers of One Product, Order at the Table, Payment Not Finished, Places to Order From, Points and Rewards, Product Page as a Story, Product Page for Trade, Product Page, Stacked Pictures, Product Questions, Regular Deliveries, Return Page, Review an Order, Saved Things, Second-hand Listing, Sell Something, Seller Page, Shop Search Panel, Shop the Look, Something Is Wrong, Till, Trade Account Home, Trade Order List, Used Vehicle, Wide Product List, Withdraw from a Purchase, Your Downloads
- **Bookings and tickets:** Places to Stay List, Rooms and Rates, Seat Choice, Trips and Fares, Waiting Room, Your Booking, Your Bookings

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

<!-- /sync:plan-0.6.0 -->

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
