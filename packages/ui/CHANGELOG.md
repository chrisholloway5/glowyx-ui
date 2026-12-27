# glowyx-ui

## 1.0.1

**The licence has changed.** From this version on, Glowyx UI is free for non-commercial use only, under the [PolyForm Noncommercial License 1.0.0](https://github.com/chrisholloway5/glowyx-ui/blob/main/LICENSE). Any commercial use, also inside a company or for a client, needs [a paid licence](https://glowyx-ui.com/docs/pricing/). Versions up to 0.3.0 came out under the MIT licence and keep it. That is why this version is called 1.0.1: a project with `^0.3.0` stays where it is until you choose to update.

Glowyx UI is a React component library. 1.0.1 is for the apps of companies, where many people work on the same records and not everybody may do everything. It brings rights, approvals and logs, a data grid, a rich text editor, charts for watching systems, 68 more hooks, 36 colour themes, and the two whole templates that 0.3.0 lacked. There are 733 components, charts, effects and animated icons now, 64 more than in 0.3.0. Nothing was taken out or renamed.

```bash
npm install glowyx-ui@latest
```

New to it? [Getting started](https://glowyx-ui.com/docs/getting-started/) says which stylesheet to import. [Components](https://glowyx-ui.com/docs/components/) has a page for each one, with a live preview, its code and its props.

### For apps in which many people work together

What a component shows or hides is for the eye. Your server decides who may do what, and the page of each one says what it has to check.

- **Rights.** Access List shows who may see or change something, and Rights Table which role may do what. Access Explainer says why somebody can't open a thing, and Access Gate stands in its place.
- **Approvals.** Approval Chain shows who has to agree and whose turn it is, Decision Box takes the decision with its reason, and Two Person Release holds a change until a second person lets it go.
- **What was changed.** Audit Entry is one line of a log in full, Data Diff puts two versions beside each other, Change Summary lists the changes before somebody saves, and Reason for Change asks why.
- **Two people on one record.** Record Viewers shows who has it open, Field in Use keeps a field for whoever types in it, Changed Since Last Visit marks what is new, and Save Clash settles two saves field by field.
- **Actions on many records.** Dry Run says what would happen, Bulk Result what did, and Deletion Check what hangs on the thing that is to go.
- **Finding people and records.** People Picker, Record Picker, Scope Picker for parts of an organisation, and Company Lookup for a firm in a register.
- **Knowing a customer.** Customer Card puts the main facts on one card, Contact Log keeps calls and visits, Stage Path shows how far a deal has come, Buying Group who takes part in it, and Field History who changed a value and when.
- **Watching systems.** Gauge, Uptime Bar, Error Budget, Event Strip and Bullet Chart, Log Viewer for what a server writes, On Duty and Escalation Policy for who is called, and Alarm Strip and Mute Window for the alarms. Four sections put such pages together: Alert Inbox, Log Search, Status Page and Dashboard Filter Bar.

### A data grid

[Data Grid](https://glowyx-ui.com/docs/components/data-grid/) is a sheet of cells to read, mark and fill in with the keyboard, as in a spreadsheet. It draws only the rows and columns in view, so 100,000 rows by 200 columns stay quick. [Editing](https://glowyx-ui.com/docs/components/data-grid-editing/) adds fields for choices, days and long texts, a way to the next mistake, and undo. [Clipboard](https://glowyx-ui.com/docs/components/data-grid-clipboard/) copies and pastes, also from and to a spreadsheet, and shows a large paste before it is done. [Selection Sums](https://glowyx-ui.com/docs/components/selection-sums/) adds up what is marked. An app that imports none of it gets none of its script.

### A rich text editor

[Rich Text Editor](https://glowyx-ui.com/docs/components/rich-text-editor/) is a field for comments, articles and mails, with headings, lists, links and pictures. It has an address of its own, `glowyx-ui/rich-text-editor`, and an app that doesn't use it gets nothing of it.

### Two more whole templates

- **[Online Shop](https://glowyx-ui.com/docs/templates/shop/)** goes from the shelf to the thank-you page, and on to sending something back: search and filters, a basket with codes, delivery and tax by country, and a checkout in four steps.
- **[Accounts and Billing](https://glowyx-ui.com/docs/templates/account-area/)** has what stands round an account: signing in and up, a second step, lost passwords, a team with roles and invitations, a plan and its bills.

Both run without a key or a service, because a stand-in answers in place of your server. The readme of each says where your own goes, and what it has to check. As with all [our templates](https://glowyx-ui.com/docs/templates/), one command copies the project into a folder of yours. This one starts Online Shop:

```bash
npx create-next-app@latest my-shop --example "https://github.com/chrisholloway5/glowyx-ui/tree/v1.0.1/templates/shop"
```

**Nine of the ten templates move to Pro with 1.1.0,** which every [licence for commercial use](https://glowyx-ui.com/docs/pricing/) includes. Software Product stays free for non-commercial use. A copy that you made before then is yours to use as its LICENSE file says.

### Also new

- **Sections and pages.** [12 more to copy](https://glowyx-ui.com/docs/blocks/), 160 in all, among them Approval Queue, People Directory, Deals Board, Merge Duplicates, Payment Failed, and Usage and Limits.
- **Hooks.** [173](https://glowyx-ui.com/docs/hooks/) in place of 105, for jobs such as choosing rows, picking files, searching a list, following an answer while a server writes it, or keeping a WebSocket alive. Those for loading and sending keep the old value while a new one comes, load long lists page by page, and send large files in pieces. Others close a dialog with the browser's Back, name the states that something can be in, or turn push messages on.
- **Charts.** Chart Brush picks a stretch of a long chart, Series Picker the few lines to read out of many, and Chart Options holds the period and the comparison. Usual Range Chart draws this year over the years before, and Missing Data Chart shows where a table has holes.
- **Themes.** [36 more](https://glowyx-ui.com/docs/themes/) beside the one that there was, each for light and dark. Some are quiet, such as Slate, Ink and Stone, some fit a trade, such as Clinic and Civic, and some are loud, such as Neon, Poster and Arcade. Each is one more stylesheet to import, and an app that takes none gets none of it.
- **Less script.** A bundler now leaves out the parts of our files that you don't use. A whole page made of our components gets 3 to 23 kB lighter, gzipped, and Mobile Nav brings some 40 kB less to each page.
- **Repairs.** What somebody types before a page from a server has woken up stays in more fields. A late error about an old value no longer holds a form back. With large text on a phone, more parts stay inside the page. In an app with Tailwind CSS, a menu opens without the browser styling the whole page again.

### Before you update

Every name and path of 0.3.0 is still there, and React, the browsers and the packages that it needs are the same as before. This is different:

- **The Rich Text Editor needs Lexical, which you install yourself.** Nothing else does, so it isn't installed with `glowyx-ui`. [Its page](https://glowyx-ui.com/docs/components/rich-text-editor/) has the command.
- **Two menus come a moment after the page:** the drawer of Mobile Nav and the menu of PaymentMethodActions. A press that is quicker opens them all the same. If your tests open one, let them wait for it.
- **Field says something new in the console while you develop,** when it holds two controls with names or labels of their own. The second one was sent under the first one's name, and it still is. The message says what to write instead.
- **A few things look different.** With large text on a phone, buttons, sums and names in Plan Picker, Pay Button, Avatar Upload, Address Form and Bar List take a second line. They were cut or ran out of the page. Autocomplete with `showClear` has one cross in a field of the type `search`, where it had two.
- **The stylesheets are a little heavier.** `styles.css` is 245 kB gzipped and was 240 kB. With Tailwind CSS and `theme.css`, an app's stylesheet starts at 238 kB and started at 234 kB. With `glowyx-ui sources`, an app with only a Button has 7.2 kB, as before.
- **The package** is 8.2 MB to download and 41 MB on disk, where 0.3.0 had 7.5 MB and 38 MB.
- **In tests, import from a component's own path,** such as `glowyx-ui/button`. Whatever doesn't bundle loads 1,496 files behind an import from `glowyx-ui`, where it was 1,251, and 5 behind `glowyx-ui/button`, as before.
- **Copied components stay as they are.** To update one, copy all of yours again together, because they share files that have changed.

### Known faults

- **Data Grid** doesn't know yet how to undo a row that was added or deleted: after a deletion, Ctrl+Z takes back the cell before it. Printed, it shows the part that is in view. Rows that a server sends part by part, and groups of rows, are for 1.1.0. We tried it with tables written as spreadsheets write them, and with no real spreadsheet program.
- **Two controls in one Field:** a Field has one name, one label and one check. Two boxes `a` and `b` in one are sent as `b` twice, and a press on the label of the second ticks the first. It was the same in 0.2 and 0.3.0. Give each control a Field of its own, or a FieldItem in a Radio Group or Checkbox Group: [Field's page](https://glowyx-ui.com/docs/components/field/) shows how.
- **An order, a booking or a payment that is sent again from a second tab:** a repeated try has the same id, so that your server can take it once, but a second tab has one of its own. In Checkout Parts and in the Restaurant template it is also a new one after a reload. Contact Booking, Table Booking, Food Checkout, Change Plan and Checkout in Steps keep it then. The page of each section, and the readme of the template, say what your server has to look at.
- **Safari, while a dialog keeps the page from scrolling:** what is `fixed` to the right edge of the window moves by the width of the scrollbar. The page itself no longer does. [useScrollLock](https://glowyx-ui.com/docs/hooks/use-scroll-lock/) says more.
- **A bar that sticks, in Chrome:** when your code moves the focus to a field in the bar while nothing else has it, the page moves once. `focus({ preventScroll: true })` keeps it still.
- **Not tried by anybody yet:** the new parts on a real phone, in Safari itself and with a screen reader. Our tests run on a computer, in Firefox and in the engines of Chrome and Safari.
- **Rich Text Editor:** a page that enforces Trusted Types stops it. The keyboards of Android and of Japanese or Chinese were only imitated, and so was a paste from Word.
- **Online Shop:** in our tests with Safari's engine, the button that orders took no press twice in some forty orders. No order had gone out, and a second press ordered once. We think that it was still sliding into its place.
- **Large text on a very narrow screen:** at a width of 280 px with text of twice the size, some long words are still cut, such as "confirmation" in the sections for orders.
- **Previous and Next:** a title of more than three lines is cut there, and Chrome and Edge show no "…" for it on the side of the next page.
- **Select in Safari's engine:** in our tests it shut right after it had opened, about once in a hundred times. We don't know yet why.
- **`useImageColors`:** a `fallback` that is written straight into the call gives other `colors` in every render until the picture is read. An effect that depends on them and sets a state then never rests. Keep the `fallback` outside the component.

### New

#### Forms and inputs

- **Certificate Field**: takes a certificate and its key by paste or file, says whose it is, who gave it out, until when it holds and whether both fit.
- **Company Lookup**: find a firm in a register by name or number and show its legal name, address and state.
- **Contact Log**: writes down a call, a visit or a mail: with whom, what came of it, a note, when and the next step, with a draft for each customer.
- **Decision Box**: one person approves, refuses or sends back, with a reason where one is wanted, or hands the matter to somebody else.
- **Field in Use**: keeps a field for the person who types in it, makes it read-only for the others with their name beside it, and lets it go when they stop.
- **Inherited Setting**: shows that a setting comes from above, lets one set an own value and goes back to the common one.
- **Institution Picker**: find a school, clinic or firm among thousands, remember it and go on to its sign-in.
- **People Picker**: find colleagues and teams by name or role, see who is away, and add yourself in one press.
- **Recipients Field**: To, Copy and Hidden copy with addresses as chips, groups, pasting of many and marked outsiders.
- **Record Picker**: join records from another list, see them as linked chips, or create one at once.
- **Recovery Phrase Field**: takes the twelve or twenty-four words that bring back a key, with help for each word and a check of the whole.
- **Rich Text Editor**: a field for text with headings, lists, links and pictures, from `glowyx-ui/rich-text-editor`.
- **Rights Table**: roles across and rights down, each cell allowed, denied, from the role above or only for one's own, with the changes that are not saved marked and counted.
- **Scope Picker**: choose units of an organisation, with all below and exceptions.

#### Dates and times

- **Live Time Window**: sets the stretch of time a live page shows, moving on or held still, typed, stepped back or enlarged, with `useTimeWindow` for both ends.

#### Data display

- **Access Explainer**: says why a person can or can't open a thing, step by step, with the one that decides standing out and a way to ask for access.
- **Access List**: people and groups with their rights, that say where they come from, keep the last owner and take back a change that the server refuses.
- **Access List Add**: adds people to an Access List with a right and a note.
- **Access List Link**: who gets in with a link, its address to copy and whether it asks for a password.
- **Approval Chain**: who has to agree, in which order, who did and whose turn it is, with the buttons to decide in the open step.
- **Audit Entry**: shows one line of a log in full: who, for whom, when in a named zone, from where, by which app, and the values before and after, with the raw record to copy.
- **Buying Group**: the people at a customer who decide together, their part, whether they are for or against, who knows them and which part has nobody yet.
- **Changed Since Last Visit**: marks the parts of a page that changed since the reader last saw it, with a bar that leads from one change to the next.
- **Configuration Matrix**: the same settings in test, staging and live side by side, with what differs and what is missing.
- **Customer Card**: who is writing or calling, with facts to copy, a warning on top and sections that load by themselves, beside the conversation.
- **Data Diff**: what changed between two records or settings, path by path, with old and new value.
- **Data Grid**: a sheet of cells to move through, mark and fill in with the keyboard, as in a spreadsheet. It draws only the rows and columns in view, so a hundred thousand rows by two hundred columns stay quick, and it asks your app for changes in one list. `DataGridStatus` is the line below it, and `useDataGrid` gives parts of your own what is marked.
- **Data Grid Clipboard**: `useGridClipboard` copies, cuts and pastes cells of a `DataGrid`, to and from spreadsheets, without asking for a permission. One cell or a block fills what is marked, a dragged corner lets numbers, days and texts such as "Shelf 9" go on, and a large paste is shown before it is done, with rows to add for what is past the end.
- **Data Grid Editing**: editors for choices, ticks, days, long texts, tags and links in a `DataGrid`, and a way to the next mistake with `DataGridNextError`. `useGridHistory` takes each deed back in one step, and `useGridRows` with `DataGridRowButtons` adds, copies and deletes rows.
- **Domain Records**: the entries to set at a domain's provider, each to copy, with whether it was found.
- **Escalation Policy**: the steps of an escalation as sentences, with the running one, and fields to change them.
- **Field History**: a button at a field opens every value it has had, with who changed it, when and why, and brings an earlier one back.
- **Log Viewer**: reads long and live logs: it follows the end until you scroll up, filters by level, searches, draws terminal colours and downloads, with `LogToolbar`, `useLogBuffer` and `parseLogLine`.
- **On Duty**: who is on duty now and who comes next, with a telephone link and a way to stand in.
- **Pending Value**: the value that counts beside the one that waits for a yes, with who changed it, since when and why.
- **Queue Status**: how many wait in each queue, for how long and who is free, the worst first.
- **Record Viewers**: shows who has a record open, in which part, and who is writing. `RecordViewersHere` stands beside one part.
- **Refresh Control**: says how old the figures are, loads them again on a press or by a chosen rhythm, rests while the page is hidden and slows down after failures.
- **Selection Sums**: sum, average, count, lowest and highest of the cells that are marked in a `DataGrid`, or of any values you give it, such as those of the ticked rows of a table. A press on a figure copies it, people choose which ones they see, and a hundred thousand cells are read in pieces while the page goes on answering.
- **Stage Path**: the stages of a sale, case or application in one row, with what is needed before the next, how long it has been, and an end as won or lost.

#### Navigation

- **Recent Records**: the records that were open last, with pinned ones on top and a search, in a popover or a list; `useRecentRecords` keeps them in the browser.

#### Overlays

- **Change Summary**: lists each field with its old and new value before one saves, as a list or a dialog with Save, and lets each change be taken back.
- **Deletion Check**: a delete dialog that shows what hangs on a thing, what stands in the way and from which day it may go.
- **Mute Window**: a dialog that keeps alarms quiet for a set time with a reason, and a strip that says so.
- **Reason for Change**: a dialog, or one call with `askReason`, that asks why a value is changed before the change counts.
- **Save Clash**: when two people have saved the same record, what only one changed is joined and the rest is chosen field by field. `joinFields` does the joining alone.

#### Feedback

- **Access Gate**: shows, greys out or replaces a part of a page by the rights of whoever is signed in, with a word on why.
- **Alarm Strip**: the alarms that are on in one strip, the gravest unseen first, each read out once.
- **Bulk Result**: says what came of an action on many records, groups the failures by cause with another try for each, and copies or saves the list.
- **Double Entry Warning**: shows the entries that look like the one being typed, with a way to open the old one or to say that it is a new one.
- **Draft Notice**: says that a record has an unfinished draft, goes on with it, shows what differs or throws it away, with time to undo.
- **Dry Run**: shows what an action would add, change and remove before it runs, and holds it until the number is typed when that is more than expected.
- **Error Details**: folds the technical side of a fault away, with a number to name, to copy for support or to send. Mail addresses, tokens and long numbers are covered first.
- **Two Person Release**: a change by one person waits until a second one releases or refuses it, with old and new value of each field in plain sight.

#### Charts

- **Bullet Chart**: figures against their targets and ranges, one row each, with a scale of its own or a shared one, and also where less is better.
- **Chart Brush**: a small overview under a chart whose window picks the stretch the chart shows, by pointer, touch or keys, inside a chart or by itself for several. `ChartRangePresets` offers stretches such as "7 days" and "All".
- **Chart Options**: the row above a chart for its period, step, comparison and kind of drawing, which folds into one button in a narrow place.
- **Error Budget**: how much failure a promise allows in its window, how much is used, how fast it goes and when it will be gone. `errorBudget` gives the same figures.
- **Event Strip**: every single event as a thin stroke on a time line, a row for each source, also lined up on a shared event.
- **Gauge**: one reading on an arc of 180, 240 or 300 degrees, as a fill, a needle or a marker, with zones and a target.
- **Missing Data Chart**: where a table has holes: a drawing of its rows and columns, the share of each column, and which gaps come together. `missingData` has the sums.
- **Series Picker**: finds the few lines to read out of many, by search or by group, with a limit and a colour that each chosen line keeps. `useSeriesColors` hands the same colours to your chart.
- **Uptime Bar**: a strip of days or checks that shows when a service was up, slow or down, with a shape for each state.
- **Usual Range Chart**: this year's line over the usual range of the years before, with a sentence that says whether it is out of the ordinary. `usualRange` has the sums.

#### Themes

- **Arcade**: a theme in violet by day and coin yellow on violet by night, with square corners.
- **Blossom**: a theme with a brown main colour among pale petals, which turns to pink by night.
- **Blue**: a theme in a clear, friendly blue on white, for a product that has no colour of its own yet.
- **Citrus**: a theme in lime green on a lemon page.
- **Civic**: a theme for public services, square, plain and blue.
- **Clinic**: a theme in white and aqua, clean and unalarming.
- **Denim**: a theme in washed indigo, with the orange of its stitching by night.
- **Desert**: a theme in baked earth on a page of sand.
- **Dusk**: a theme in mauve by day and apricot by night.
- **Emerald**: a theme in a deep green with a clean white page.
- **Espresso**: a theme in roasted browns and crema.
- **Flamingo**: a theme in hot pink and black, without a round corner.
- **Forest**: a theme in fir green and bark, with a patch of low sun.
- **Glacier**: a theme in ice blue and petrol, with sharp corners.
- **Harbour**: a theme in navy by day, and in the white of sailcloth on navy by night.
- **Ink**: a theme in black on white and nothing else. Colour is left to the content.
- **Lavender**: a theme in greyed purple with sage beside it.
- **Manuscript**: a theme in sepia ink and oxblood on cream paper, for long reading.
- **Matcha**: a theme in the green of powdered tea on rice paper.
- **Midnight**: a theme in indigo by day, with a moon-yellow button by night.
- **Mint and Cocoa**: a theme in dark chocolate by day and cool mint by night.
- **Neon**: a theme in magenta and cyan, at its brightest by night.
- **Newsprint**: a theme in black ink on paper with one red, and square corners.
- **Orange**: a theme in warm orange with near-black text.
- **Polar Lights**: a theme in violet by day, and in green over a blue-black sky by night.
- **Porcelain**: a theme in a single cobalt on white glaze.
- **Poster**: a theme in flat primaries, blue by day and yellow on black by night, with square corners.
- **Red**: a theme in a confident red with neutral greys. Its page shows how a button that deletes gets an outline, so that nobody takes it for the main one.
- **Rose**: a theme in rose on a faint blush, with round corners.
- **Slate**: a theme in cool grey and steel blue, for tools people keep open all day.
- **Stone**: a theme in warm, undyed greys, for pages that belong to their photographs.
- **Teal**: a theme in teal on frost, fresh, calm and a little technical.
- **Terminal Green**: a theme in phosphor green on black glass.
- **Two Inks**: a theme in pink and blue, as if printed with two inks.
- **Velvet**: a theme in burgundy by day and gold on burgundy by night.
- **Violet**: a theme in violet on a breath of lilac, with rose beside it.

#### Hooks

- **useAbortSignal**: hands out signals for requests that begin in an event. A newer one ends the one before, and so do a time limit and the end of the component.
- **useAppUpdate**: tells when a new version of your app waits behind the open one, and changes to it when people say so. It watches the service worker that your app has registered, looks once an hour and when somebody asks, and never loads the page anew by itself.
- **useBackToClose**: the browser's Back, and the back gesture of a phone, closes a dialog, a panel or a menu instead of leaving the page. Layers close one by one, the last one first, and an entry that isn't needed any more is taken out of the history again.
- **useBoxSelect**: chooses many things by drawing a box around them with the mouse. The area scrolls along at its edge, Shift adds to what is chosen, and Escape takes the box back.
- **useCaretPlace**: tells where the caret stands on the screen in an input, a textarea or an editor, and gives a popover its anchor there: for a list of commands or people right where somebody types.
- **useChangeEffect**: runs an effect when a value changes and not when the component appears, and gives it the values from before.
- **useComposing**: a new hook that tells whether a Japanese, Chinese or Korean word is still being put together, so that Enter doesn't send.
- **useCrossFilter**: one set of rows for many charts, where a pick in one filters all the others. `rowsFor` gives each chart its rows without its own filter, so that its other bars stay.
- **useDashboardState**: keeps a page's period, filters and chosen marks in the address, so that a link shows what its sender saw. `parseDashboardState` reads the same link on a server.
- **useDeviceTilt**: tells how a phone is held and when it is shaken, and asks for its sensors where people have to allow it. The angles stay right when the phone is turned on its side.
- **useDoublePress**: a new hook that tells one press from two, by mouse, pen and finger, with Shift+Enter from the keyboard.
- **useDownload**: fetches a large file with its progress, a stop and a proper name.
- **useDragScroll**: lets a mouse drag a row of cards, a board or a wide table along, as a finger does. It glides on when it is let go, ends at the stops of your CSS, and can move with an upright wheel too. **useDragGesture** has `touch="scroll"` for a drag that leaves fingers and the scrollbar to the browser.
- **useEnterToNext**: lets Enter go to the next field and Shift+Enter to the one before, for people who enter numbers all day. In the last field it sends the form, begins again or does what you want.
- **useEyeDropper**: picks a colour from anywhere on the screen with the browser's own dropper, and tells whether the browser has one.
- **useFilePicker**: it opens the system's file dialog from any button, without an input of your own. `open()` gives the files that were chosen, or an empty list when the dialog was closed.
- **useFormChanges**: tells which fields of a form differ from what is saved, without a library for forms, keeps what was typed while it saved as a change, and puts all fields back.
- **useFrameMessages**: talks with the page in an iframe, or with the page around yours, and hears nobody else. What you send while the frame loads waits for it.
- **useGamepad**: reads game controllers: which are there, which buttons are down and where the sticks are, with a call for each press and each release.
- **useHoldRepeat**: repeats an action while a button is held, slowly at first and then faster, as the arrows of a number field do. A press for a moment runs it once, also with the keyboard.
- **useHover**: a new hook that tells whether a mouse or pen rests on an element, with a wait to open and to close if you like.
- **useInstallPrompt**: offers to install a web app at a moment of your choice instead of the browser's. It tells whether the browser has an offer, opens its question from a press, and says what the answer was.
- **useItemList**: a new hook for a list or a set in state, whose entries keep their keys while they move and change.
- **useKeyframes**: plays a short movement on an element when something happens, such as a shake after a wrong code or a flash of a row that changed, and tells how it ended. It keeps still with reduced motion and in a `MotionScope` that is paused.
- **useListKeys**: a new hook with the keys of a mail program for a list of rows: arrows, Enter, Shift+Space and ranges, and one letter for an action, with one Tab stop.
- **useLoad**: loads something for a page by a key, keeps the old value while the new one comes, and shares one request between parts.
- **useLoadPages**: loads a long list page by page, without doubles, with an end and another try.
- **useMediaRecorder**: records a stream that the page has, such as a camera, a shared screen or a canvas, into a file, with pauses, a longest time, and a reason for everything that can go wrong. `useVoiceRecorder` records with the same code, and no longer keeps old recordings alive on a stream that goes on.
- **useMediaSession**: shows what plays on the lock screen, and lets its buttons and the keys of a headset drive your player.
- **useMotionBudget**: says how much may move on the page now: everything, less while the battery runs low, data is saved or the page jerks, or nothing for people who asked for less motion.
- **useMutationObserver**: runs your function when an element changes, whoever changed it: its children, its text or its attributes. For rich text editors, maps and widgets of others.
- **useNotification**: tells people with a message of the system when they are in another tab or program, and takes it back when they return. It says when the system hasn't taken one, so that a Toast can.
- **usePictureInPicture**: shows a video in the small window that stays above all others, and tells when it comes back, whether people closed that window or another video took it.
- **usePlatform**: tells which system the visitor uses, to offer the right download first or to write ⌘ in place of Ctrl. `platformOf` tells it a server from the `User-Agent` header.
- **usePlayInView**: plays a silent video while it is in view and pauses it when it isn't. A video that somebody has paused stays paused, and none begins by itself with reduced motion or while the browser saves data.
- **usePosition**: it tells where the reader is on earth, how sure that is and why it isn't known. It never asks by itself: nothing goes to the browser until `ask` is called from a press, and the watch is cleared when the component goes.
- **usePreload**: it loads pictures, sounds and fonts ahead of the moment they are needed, a few at a time, and says how far it has gone and when all of them are there. A file that does not come is named and never holds up the rest.
- **usePushMessages**: turns push messages on and off for a device, those that come while your site is closed. It asks for the permission in the press, subscribes with your server's key and hands over the subscription, and ends it again when your server couldn't save it.
- **useScreenShare**: shares a screen, a window or a tab, and tells when the sharing ends in the browser's own bar, so a call or a presentation can put its button back.
- **useScript**: it loads somebody else's script once, when it is allowed, and says when it is ready. Two widgets that need the same script share one tag, and one that mounts later hears that it is ready though the load event has long passed.
- **useScrollSync**: keeps two or more boxes that scroll in step, such as a text and its preview, or two versions side by side: by share for contents of different length, or by distance for rows of the same height.
- **useSearchList**: finds items in a list while somebody types. Accents and the order of the words don't count, a slip of the pen is forgiven, and the letters that fit can be marked.
- **useSelection**: which rows or cards are chosen, one by one, all at once, or a stretch with Shift. It goes by id, so sorting and filtering change nothing, and it gives the props for each `Checkbox` and for the one that stands for all.
- **useSendOnLeave**: sends the last words when somebody closes the page or changes the app, once and without holding them up.
- **useSharedState**: state that several parts of an app share without a provider or a package. `createSharedState` makes the store. A component reads only the part it chooses and renders again when that part changes, and the store can be written to from outside React, such as in a socket's handler.
- **useShrinkImages**: makes photos smaller in the browser before they are uploaded, one after the other, says how many are ready, and leaves SVGs, pictures that move and files that wouldn't get smaller as they are. `exportImage` has the new option `maxSide`.
- **useSmsCode**: takes the one-time code out of a text message, in Chrome with an Android phone, and hands it to your field. Anywhere else nothing happens, and people type the code or let their keyboard fill it.
- **useSpatialFocus**: moves the focus with the four arrows to what stands next in that direction, for televisions, kiosks and boards.
- **useSpeech**: reads a text aloud with a voice of the device, with pause and stop, and tells which word is spoken. Long texts don't break off, and it falls silent with the page.
- **useSpring**: a number that goes to its target on a spring and keeps its speed when the target changes on the way. It renders, or writes into a style by hand.
- **useStateMachine**: names the states something can be in and the events that lead from one to the next, so that the others can't happen. A state can begin something as it is entered, end it as it is left, and give up after a time, and TypeScript checks every name.
- **useSteadyValue**: a new hook that keeps handing out the same object while its content is the same, and `sameContent`, which compares it.
- **useStuck**: tells when an element with `position: sticky` is stuck to its edge, such as to give a header or the first column of a table a shadow. It renders only when that changes.
- **useTaskQueue**: works through many jobs one after the other or a few at a time, with pause, order, stop and another try.
- **useTextFinder**: finds words in a part of the page and marks them without touching its elements, as Ctrl+F does. It says how many places there are and which is the present one, goes from one to the next, and follows the content when that changes.
- **useTextSelection**: the text somebody has selected inside an element, and where it stands, for a small bar of your own with "Quote" or "Comment" beside the words.
- **useTextStream**: reads an answer while your server is still writing it, as plain text, as events or line by line, and lets people stop it or try again. No letter and no event breaks where the network cuts it, and an old answer never writes into a new one. `readTextStream` does the same without React.
- **useTurnGesture**: follows a finger, pen or mouse round the middle of an element, for knobs, dials and wheels. It counts on over the top and beyond a full turn.
- **useTween**: leads a number to its new value over time, for charts, meters and sums. It starts from what is shown, and goes there at once for people who asked for less motion.
- **useTwoFingers**: follows two fingers on an element, how far apart they are, how far they have turned and where they are, to make something larger or turn it by hand.
- **useUncaughtErrors**: hears of errors that nobody caught, in a click, a timer or a promise, to send them to your own service. One that comes again and again is reported once a minute, with its count.
- **useUpload**: sends large files in pieces, with progress, pause, another try and going on after a cut or a new load.
- **useVariant**: gives each visitor one of several versions by chance, and the same one at the next visit. Nobody sees one version turn into another, and a server can choose instead.
- **useVideoStills**: takes pictures out of a film in the browser, a file or an address, one after the other: to choose a cover from, or for a strip above a timeline.
- **useViewTime**: how long somebody has really looked at an element. The time runs while enough of it is on screen, the tab is in front and there is a move now and then, and is told when the looking ends.
- **useViewTransition**: moves the page from its old look to a new one with the browser's own view transitions, and lets one element grow out of another. It waits until React has drawn the change, and takes the names away again.
- **useWebSocket**: a WebSocket that comes back after a cut, with pauses that grow, and at once when the network does. It finds a dead connection, asks for a fresh address at each try and can keep messages until it is open.
- **useWorker**: does heavy work in a worker, so that typing and scrolling stay smooth, with progress, a way to stop, and an answer for every run.

#### Functions and helpers

- **diffObjects**: says what differs between two records or settings, path by path.
- **fileNameOf**: the name of a file from the `Content-Disposition` of an answer, without folders or hidden signs.
- **readCertificate**: reads from a PEM text whom a certificate is for, who gave it out, its names and until when it holds.
- **sendWithProgress**: sends a body like `fetch`, and tells how much of it has gone.

### Changes and fixes

- **A Button takes the colour of its press from `--primary-active`** if your theme, or one of our brand colours, has one: a button that is nearly black or nearly white shows that it is pressed too. A `className` with a fill of its own still wins, and without such a variable a Button looks as it did.
- **Address Form**: with large text on a phone the words for a second line break, and the page is no wider than the window.
- **Calendar**: with `caption="menus"` in a Field, a press on the label no longer opens the list of months, and screen readers hear "Choose a month" and "Choose a year" again. Both menus had the Field's label instead.
- **decimal-text:** `formatDecimal` and `parseDecimal` keep their formatters, so a long column of numbers is written many times faster.
- **Field** says in development when it holds a second control with a name or a label of its own. A Field has one name, one label and one check, so two ticked boxes `a` and `b` in one were sent as `b` twice, and a press on the label of the second ticked the first. The warning says what to do: a Field for each control, and a FieldItem for each option of a Radio Group or Checkbox Group. Its page shows how. In production nothing changes.
- **Kanban**: with `sorted` the cards of a column keep an order of their own, such as by day. They only go to another column or lane, and the menu of a card has no Move up and Move down.
- **Mobile Nav** brings some 40 kB less script to each page, gzipped: its drawer is fetched once the page stands, or with the first press. When it can't be fetched, `onOpenChange` gets the reason `load-error`, and the next press tries again. If your tests open the menu, let them wait for the dialog.
- **Parse ANSI**: an emoji that is cut in two by the end of a part no longer leaves a "�" behind it in Node 24 and in browsers with the same engine.
- **PaymentMethodActions fetches its menu after the page.** The button is there from the start, and a press that comes before the menu opens it all the same.
- **Record Panel** and `useRecordPanel`: closing a question about unsaved changes and the record in one press no longer brings the record back, and after a reload with a record open the page goes back to its old place again.
- **Shortcuts with a letter**: they work on Russian, Greek, Arabic and other keyboards too, by the place of the key. Ctrl or Cmd + A chooses all in Listbox, Tree View, Tree Select and `useTree`; Z and Y undo and redo in Image Markup and Mask Painter; Z takes back a paste in Key Value Editor and Prompt Input; C copies a line in JSON Viewer; V pastes into Agent Screen; and Save Bar's S no longer saves the page as a file when nothing has changed. A letter typed alone still finds the names that begin with it.
- **useGridCells**: Ctrl or Cmd with an arrow key goes to the first or last cell that way, and marks up to there with Shift.
- **useGridCells**: marks all cells with Ctrl + A also on keyboards with other letters, such as Greek, Russian or Arabic ones.
- **useScrollLock**: in Safari the page no longer grows by the width of its scrollbar while it is locked, neither before 18.2 nor with a scrollbar that you draw with `::-webkit-scrollbar`. What is `fixed` to the right edge still moves there.
- **Your app gets less script.** A bundler now leaves out the parts of our files that you don't use, with all that only they need. A whole page made of our components gets 3 to 23 kB lighter, gzipped, and a page with PaymentMethodPicker but without its PaymentMethodActions 61 kB.
- Date Presets, Pickup Picker, Voice Picker, Returns Picker and Add-on Picker give each of their controls an id of its own. In a Field they all had the same one.
- `Autocomplete` with `showClear` has one cross in a field with `type="search"`, and no longer the browser's beside its own.
- With large text on a phone, the words of the buttons of an Avatar Upload take a second line. The buttons ran out of the page before.
- In large text on a phone the numbers of a Bar List go below the names, which were cut inside a word before.
- Date Field, Time Field and Date Range Field keep what somebody types before a server's page has woken up, also a whole date in the first part, and a part that had the focus by then takes the next digit.
- Finding letters in text with accents takes about half the time, in Search Highlight, Listbox, Transfer List and wherever else found letters are marked.
- Form, and all that sends with it: when somebody mends a field while the server still answers about its old value, the late error doesn't hold the form back any more.
- With React 18, the offer of Language Switcher follows the browser's languages back as well.
- The finder of a Size Guide and an address in Contact Details read a text with thousands of spaces at once. A few thousand in a field of the finder stopped the page for seconds.
- With React 18, OTP Field no longer warns in the console of ids that differ, on a page from a server while you develop.
- Pay Button takes `warning` and `error` in its `labels`: the word that a screen reader reads before an unclear payment or a refusal was always English.
- A sum that is wider than Pay Button takes a second line. It ran out of the button at its end, with large text on a phone.
- With large text on a phone, the words in the cards of a Plan Picker stand below the radio button and are no longer cut into letters. "Your plan now" ran out of its card there, and takes a second line now.
- In a narrow box, or with large text on a phone, the number of a Quantity Stepper no longer lies over its plus button.
- In an app with Tailwind CSS, let a menu, a dialog or a message open without the browser working out the styles of the whole page again. On a test page with a table of 100 rows it was 522 elements each time, and now it is 22, as with `glowyx-ui/styles.css`. It came from the lines between the columns of TimePicker, which look as before. Tailwind's own `space-x-*`, `space-y-*`, `divide-x` and `divide-y` do the same to a page, so a page that has one of them in its own code keeps that work.
- useAsyncAction takes `failedMessage`: what its `error` says when the action failed without a reason. Agent Plan and Edit Conflict Dialog say it in the app's own words then. They said "The action failed.", in English on every page.
- `useEdgeInset`, and all bars that use it: when your code moves the focus from something else to a field in the bar, the page stays where it is in Chrome too. While nothing has the focus, call `focus({ preventScroll: true })`.
- Search Field, Data Table Search and Input Group in a bar that sticks, such as a Navbar: the shortcut, the cross that clears and a press on the icon no longer scroll the page in Chrome. It jumped by some 300 px.
- A Settings Row Label can name a control that is a group, such as Segmented Control: pass `nativeLabel={false}` and `render={<span />}`.
- With React 18, Shop Picture keeps the drawing that a server has sent while the browser fetches its own. It was taken away and drawn again where the part around it changed at once.
- Navbar, Sticky Bar, Bottom Nav and AppShellHeader with `hideOnScroll`: when Tab leads into a bar that has left, the bar is there at once and the page stays where it is. It jumped by up to 600 px before.
- `useEdgeInset`, and all bars that use it: Tab to a field in a bar whose section is still out of sight brings that field into view again in Chrome. The page stayed where it was, and the focus was nowhere to be seen.
- The search of a Data Table keeps what somebody types before a server's page has woken up, and looks for it. It emptied the field.
- After something was dragged on the page, Tags Input makes a tag of the text that is left in it, as at any other time. It stayed text until the next press.
- Autocomplete, Number Field and Quantity Stepper: what somebody types into a server's page before its script has arrived stays, and the app is told of it.
- Tour goes on when the target of a step is hidden in the moment before the light is on it. It stayed at that step before.

## 0.3.0

Glowyx UI now has 669 components, charts, effects and animated icons. 0.2 had 416. New beside them are whole templates, and sections and pages to copy.

```bash
npm install glowyx-ui@latest
```

- **Whole templates.** [Eight websites and apps](https://glowyx-ui.com/docs/templates/) to start from: Admin Panel, Agency, AI Chat, Documentation, Magazine, Portfolio, Restaurant and Software Product. Each is a Next.js project with 6 to 11 pages, which one command copies into a folder of yours. Two more come with 0.3.1: Online Shop, and Accounts and Billing.
- **Sections and pages.** [148 to copy](https://glowyx-ui.com/docs/blocks/), where 0.2 had one: 86 for websites, 42 for apps, and 20 for shops and bookings, such as Pricing Table, Settings Shell and Checkout in Steps. In Change Plan, Checkout in Steps and Table Booking, a payment, an order or a booking keeps its id when somebody tries again after an answer got lost, so that your server can take it once.
- **Dates and times.** [24 more](https://glowyx-ui.com/docs/categories/dates/), such as Event Calendar, Resource Scheduler and Appointment Picker.
- **Forms.** [21 more](https://glowyx-ui.com/docs/categories/forms/), such as Filter Bar, Repeater and Signature Pad.
- **Tables, boards and trees.** [31 more for showing data](https://glowyx-ui.com/docs/categories/data-display/), such as Data Table, Kanban and Tree View.
- **Chats and assistants.** [23 more](https://glowyx-ui.com/docs/categories/ai/), such as Conversation, Tool Call and Model Picker.
- **Shops.** [30 more](https://glowyx-ui.com/docs/categories/commerce/), such as Cart, Product Filters and Address Form.
- **Charts.** [71](https://glowyx-ui.com/docs/categories/charts/) in place of 56, among them Radar Chart, Sunburst Chart and Histogram.
- **E-mails.** Eight parts for mails in the look of your app, such as Email Frame, Email Columns and Email Button.
- **Icons.** [7,085 drawings](https://glowyx-ui.com/docs/icons/) in place of 1,245, each as an outline, thin, bold, solid and in two tones.
- **Fonts.** [532 fonts and 54 pairings](https://glowyx-ui.com/docs/fonts/) in place of 130 and 20, to copy into your project. They aren't in the package.
- **CSS variables.** [1,269](https://glowyx-ui.com/docs/variables/) in place of 636. The new ones each change one component and no other.
- **Hooks.** [105](https://glowyx-ui.com/docs/hooks/) in place of 102: `useEventDrag`, `useRouterLinks` and `useWebFont` are new.
- **A smaller stylesheet.** With Tailwind CSS 4.1 or later, the new command [`glowyx-ui sources`](https://glowyx-ui.com/docs/getting-started/#only-what-you-use) finds the components that your app uses, and your stylesheet holds the classes of those alone. An app with only a Button has 7.2 kB of CSS, gzipped, and 234 without the command.
- **A Figma kit.** [A plugin](https://glowyx-ui.com/docs/figma-kit/) draws the components with their variants, the icons and the colours into a file of yours. It is new, and hasn't run in Figma itself yet, only in a stand-in that we made for it. If something goes wrong there, please [tell us](https://github.com/chrisholloway5/glowyx-ui/issues).

### Before you update

Every name and path of 0.2 is still there, and React, the browsers and the packages that it needs are the same as before. This is different:

- **The stylesheets are 51% heavier,** because they hold the classes of every component. `styles.css` is 240 kB gzipped and was 159. With Tailwind CSS and `theme.css`, an app's stylesheet starts at 234 kB and started at 155. There, `glowyx-ui sources` leaves out what you don't use. Without Tailwind there is no smaller file yet.
- **If you wrote the lines for `theme-only.css` by hand, write them anew.** 22 of the 519 pieces that 0.2 had now take classes from a file that wasn't among their lines, and would miss some without it. `glowyx-ui sources` writes the lines for you.
- **Some things look different:**
  - In Bottom Nav, a name that has no room goes on in a second line, and the bar grows with it. It was cut before.
  - The messages of Toaster, Speed Dial and other floating buttons stand above a bar at the lower edge of the window, and no longer over it.
  - Large headlines have more room between their lines in languages with signs above and below the letters, such as Hindi, Arabic, Thai and Vietnamese.
  - The dust of Particles is a little fainter behind text, and the small marks of some icons are clearer.
  - In Safari, bars, notices and floating cards slide in as they do elsewhere. They only faded in.
  - Until a font for code has arrived, Consolas stands in for it, and no longer Courier New.
- **A jump to a heading ends right below the bar at the top,** and no longer the bar's height further down. If a box of yours scrolls by itself and sets `--glowyx-sticky-top` for a bar of its own, set `--glowyx-kept-top: 0px` on it too.
- **A `format` of your own that writes a day in a chart has to name its `timeZone`** if the page comes from a server. Without it, readers see the day as it is where the server runs, because the server's words now stay.
- **The package is larger:** 7.5 MB to download and 38 MB on disk, where 0.2 had 4.3 and 17. Your app gets only what you import: the scripts of a page with a Button, a Dialog, a Table or a Date Picker weigh what they did, to within 1 kB.
- **Next.js with webpack needs [its setting](https://glowyx-ui.com/docs/nextjs/#with-webpack) more than before.** Without it, one import from `glowyx-ui` in a server component can send the whole library to the browser: 2.5 MB of JavaScript, gzipped, where 0.2 made it 1.5. Turbopack and Vite leave out what you don't import.
- **In tests, import from a component's own path,** such as `glowyx-ui/button`. Vitest, Jest and servers that don't bundle load everything behind an import from `glowyx-ui`: 1,251 files now, and 799 in 0.2. Behind `glowyx-ui/button` there are 5, as before.
- **Copied components stay as they are.** To update one, copy all of yours again together, because they share files that have changed.

### Known faults

- **A field that is corrected while the server still answers:** an error about the old value then stays on it, and the form is sent again only once that field is changed again. This concerns Form with `errors`, `useFormSubmit` and `useMessageForm`, with every version of React. The first two did the same in 0.2.
- **An order, a booking or a payment that is sent again after a reload or from a second tab:** a repeated try has the same id, so that your server can take it once. In Change Plan, Table Booking, Food Checkout, Checkout Parts and the Restaurant template it is a new one after a reload. Checkout in Steps keeps it then. A second tab always has one of its own. The page of each section, and the readme of the template, say what your server has to look at.
- **Safari, while a dialog keeps the page from scrolling:** the page grows by the width of its scrollbar in Safari before 18.2, and in later ones if you draw the scrollbar yourself with `::-webkit-scrollbar`. [useScrollLock](https://glowyx-ui.com/docs/hooks/use-scroll-lock/) says more.
- **React 18, on a page from a server:** Shop Picture draws its sample pictures a second time, with a short blink and an error in the console. This concerns Product List, Product Page and Product Reviews. Your shop's own photographs aren't affected.
- **React 18, while you develop:** on a page from a server, in StrictMode, the sections Two-step Challenge and Verify Code write a warning into the console. Their ids and labels are right afterwards.
- **Large text on a very narrow screen:** at a width of 280 px with text of twice the size, some long words are still cut, such as "confirmation" in the sections for orders.
- **Previous and Next:** a title of more than three lines is cut there, and Chrome and Edge show no "…" for it on the side of the next page.
- **Select in Safari's engine:** in our tests it shut right after it had opened, about once in a hundred times. We don't know yet why.
- **`useImageColors`:** a `fallback` that is written straight into the call gives other `colors` in every render until the picture is read. An effect that depends on them and sets a state then never rests. Keep the `fallback` outside the component. It was the same in 0.2.

[The roadmap](https://github.com/chrisholloway5/glowyx-ui/blob/main/ROADMAP.md#faults-that-we-know) has smaller ones, and says when they are to be mended.

### New

#### Forms and inputs

- **Angle Slider**: turns a dial to choose an angle, or a knob to choose an amount, by pointer, by keys or by typing.
- **Async Combobox**: finds one or several options on a server while people type, page by page.
- **Checkbox Tree**: nested checkboxes for rights and scopes, as a list or as a grid with a column for each right.
- **Filter Bar**: people put conditions above a list as chips, change them and take them away.
- **Floating Label**: a field whose label stands inside its frame, and moves up while there is something in it.
- **Key Value Editor**: pairs of a name and a value, for variables, headers and labels, pasted as a whole, and switched off one by one where you want that.
- **Mentions Input**: a text area that suggests people, topics or commands after a sign such as @, and stores who was meant.
- **Message Form**: a contact form that keeps what was typed when sending fails, and says where the answer goes to.
- **Query Builder**: rules with "all of these", "any of these" and groups in groups, and a sentence that says what was built.
- **Question Matrix**: several statements answered on one scale, as a table, and as cards where there is no room for one.
- **Repeater**: a group of fields people can add, remove and put in order, as often as needed.
- **Request Builder**: puts an API call together and sends it, with variables, covered secrets, and copies as cURL or `fetch` that leave secrets out. `requestToText` writes the same text without it.
- **Schema Form**: draw a whole form from a list of its fields, for forms that nobody knows while the app is written.
- **Share Actions**: pass a page on by a copy of its address, the device's own share sheet, an email or on paper.
- **Signature Pad**: sign by finger, pen or mouse, or by typing a name, and get a clean picture.
- **Signup Form**: one email field and one button for newsletters, with an answer that says what to do next.
- **Split Input**: shares 100 percent, or any total, between several lines, and says what is left.
- **Theme Toggle**: a button for light and dark, and a menu with the system's theme as a third choice.
- **Transfer List**: two lists side by side, to move entries from what is there to what is chosen, with a search, a limit and an order.
- **Tree Select**: people choose one or several entries of a tree, such as folders or departments, from a popup with search.
- **Unit Input**: a number with its unit, such as a weight, a length or a storage size, which people choose or type and which is converted when asked.

#### Dates and times

- **Add to Calendar**: a button that puts an event into the reader's own calendar, as a file or by the address of a calendar on the web.
- **Appointment Picker**: pick a day, then a free time, in one's own time zone.
- **Countdown**: the time left until a moment, as text, tiles, turning tiles or rings, which is still right after the computer slept.
- **Date Filter**: the date condition of a table column, such as before, between, in the last 7 days or empty, as a button that says it.
- **Date Text Input**: one text field that understands dates as people write them, such as “24 dec” or “next friday”, and says below what it read.
- **Date Tile**: a day as a small tile with its month and number, for lists of events and tickets.
- **Date Time Picker**: a day and a time in one field, typed or chosen from a panel, with a time zone when it matters.
- **Day Heading**: Today, Yesterday or the date over a chat, a feed or a list that is grouped by day.
- **Due Date**: a deadline that says how close it is, as words, as a date or as a badge.
- **Duration Field**: a length of time typed as hours and minutes, or as a text such as 1h 30m.
- **Event Calendar**: the frame of a full calendar, with its events, days, views, colours and loading in one place, for views of your own.
- **Event Calendar Agenda**: events as a list under the day they are on, inside a calendar or alone, with later and earlier ones to load.
- **Event Calendar Month**: the weeks of a month with long events running over their days, a count where there is no room, and a list of the day on a phone.
- **Event Calendar Week**: the days of an event calendar against the hours, from one day to a week.
- **Event Form**: makes or changes an event of a calendar, with its times, how it repeats and what a change is for.
- **Event Tray**: a list beside an Event Calendar of what has no time yet, to drag onto its day, place by keyboard or give a time, and to take events back into.
- **Interval Timer**: runs through rounds of work and rest, and shows and says what comes next.
- **Period Stepper**: go to the previous or next day, week, month, quarter or year.
- **Recurrence Editor**: says how something repeats, in a form with the whole rule as a sentence, or in a select.
- **Resource Scheduler**: people, rooms or cars in rows against hours, days or weeks, with bars to plan by. Bars are moved with a pointer, with the keys, or in a panel with fields, and an Event Tray beside it asks for the row too.
- **Time Grid**: columns of days or people against the hours, the ground for week views, planners and bookings.
- **Time Range Field**: from and to in one field, with the length in between and nights that end next day.
- **Time Slots**: the free times of one day as buttons, in groups for morning, afternoon and evening.
- **Weekday Picker**: seven small buttons to choose days of the week, for alarms, shifts and repeats.

#### Data display

- **Activity Feed**: a history of who did what and when, by day, with repetitions merged and old values beside new ones.
- **Article Parts**: the card, the byline and the topics that every blog list and article shares, and the functions that sort, group and relate articles.
- **Avatar Group**: the first few avatars of a group, a number for the rest, and a list of everybody.
- **Barcode**: a code for a product, a parcel or a ticket that a scanner can read, with no script.
- **Contact Details**: phone, email, address and hours as facts people can press, copy and read.
- **Data Table**: a table drawn from a list of columns, with sorting by several of them, rows to select, pinned columns, rows that are links, totals, and what to show while rows load, when there are none and when something went wrong.
- **Data Table Cards**: the rows of a data table as cards, with the same order, filters, pages and ticks. `DataTableLayout` changes between the table and the cards by its width, or lets people choose.
- **Data Table Cells**: fourteen cells for what tables mostly hold, among them money, dates, people, states, tags, ids to copy, small bars and trends, and the menu of a row. What is missing is a dash in all of them.
- **Data Table Columns**: a panel where people choose which columns a table shows, their order, their pins and the height of the rows. `ColumnList` is the list alone.
- **Data Table Export**: a menu to download or copy a table's rows, or to print them all, that says how many they are. `exportTable` gives the text alone.
- **Diff Viewer**: shows what changed between two texts or in a patch, side by side or in one column.
- **Email Code**: a code in a mail that looks spaced and is copied without spaces.
- **Empty Illustrations**: thirteen pictures for lists, searches, inboxes and carts with nothing in them.
- **Error Illustrations**: ten calm pictures for pages not found, broken, offline, closed or forbidden.
- **Feed**: a stream of posts or news that grows as people read, with a notice of new ones.
- **JSON Viewer**: browses JSON as a tree that folds, searches and copies values or their paths, and keeps every digit of a long number.
- **Kanban**: a board of columns with cards that move from one to the next, by dragging, by a menu or with the keyboard.
- **Link Preview**: what a web address leads to, with its site, its title, a line of text and a picture.
- **Live Value**: marks a value for a moment when it rises or falls, keeps its width and shows when it is old.
- **Org Chart**: people and their teams as a tree of cards that opens level by level, and as a list on a narrow screen.
- **Parameter List**: documents props, settings or an API's fields with type, default and meaning.
- **Person Parts**: a colleague's picture, name, role and links, for team pages of every shape.
- **Question List**: questions that open to their answers, with an address for each one.
- **Quote Parts**: a customer's words with who said them, where and when, and a mark on sample text.
- **Record Panel**: opens a row of a Data Table beside the list, goes on to the next and the previous one over the ends of its pages, asks before changes are lost, and can give each record an address. A feature of a Data Table can now say where a row leads and what a press on it does.
- **Sortable Tree**: a tree that people arrange by dragging, from a menu or with the keyboard.
- **Support Table**: which features work in which browsers, versions or plans, since when and with what limits. Notes are numbered once each, a switch leaves only the differences, and on a phone one column shows at a time.
- **Swipe Actions**: actions behind a row that a swipe brings out, with the same ones in a menu.
- **Tree View**: things inside things, such as folders or categories, that people open, choose, tick and search.
- **Virtual Table**: `useVirtualTable` lets a Data Table hold a hundred thousand rows, or load more as people scroll, by drawing only those in view.
- **Vote**: votes up, or up and down, with their sum, for ideas, answers and comments.

#### Media

- **Audio Recorder**: records a voice note with the microphone, plays it back and hands over the file, also in a form.
- **Carousel**: slides to swipe through, one or several at a time, with arrows, dots or thumbnails.
- **Clip Feed**: short upright videos one under the other, of which the one in view plays, with one switch for the sound of all, captions, keys, and never more than three films in the page.
- **Email Image**: pictures, a logo and a row of people for a mail, with words in their place while pictures are blocked.
- **File Preview**: shows a picture, a video, a sound, a PDF or a text from a File or an address, and offers the download for everything else.
- **Image Cover**: words on a picture that can be read whatever the picture shows.
- **Image Gallery**: one large picture with thumbnails to switch it, as on a product's page, with a lens or a lightbox if you want one.
- **Locator Map**: where your offices or shops are, on a map that is drawn with the page and asks nobody for tiles, with the same places as a list.
- **Logo**: shows your own logo, whole or only its sign, in the version that suits a light or a dark ground.
- **Media Picker**: chooses pictures and other files from a library in a window or on a page, with search, folders, uploads and the facts of each file.
- **Pan Zoom**: a frame in which a plan, a diagram or a large picture can be moved and enlarged, with buttons and a minimap.
- **Photo Grid**: many photos in even rows or squares, to open large, to follow or to select.

#### Navigation

- **Back Link**: a link to the page above that brings back the list as people left it, and never leads out of the site.
- **Command Palette**: opens over an app at a key press to find a page or run a command, with pages behind commands and a trigger that looks like a search field.
- **Course Outline**: the chapters and lessons of a course, how long they take and what is left.
- **Email Foot**: the end of a mail, with who sent it, why, and the way out of the list.
- **Exam Navigator**: all questions of a test as numbers, answered, open, or marked to look at again.
- **Language Switcher**: lets people read the same page in another language, each named in itself.
- **Mega Menu**: wide panels for a Navigation Menu, with columns of links, a picture and a last row.
- **Navigation Menu**: the main menu of a website, a row of links, some of which open a panel with more links.
- **Pull to Refresh**: a finger pulls a list down to fetch what is new, and a button does the same.
- **Route Announcer**: tells screen readers that the page of an app has changed, and puts the focus where the new one begins.
- **Scroll Progress**: a thin line, a ring or a row of short bars that shows how far one has read.
- **Shortcuts Help**: a dialog that lists an app's keyboard shortcuts and opens with the question mark, and Shortcut Keys, which draws one of them anywhere.
- **Synced Tabs**: tabs that change together all over a site and remember the choice, for a language or a system.
- **Task List**: the parts of a long application, each a link with its state, that people do in any order.
- **User Menu**: the signed-in person's picture and name, with the entries for their account, the theme and signing out.
- **Wizard**: leads through a long form one step at a time, and checks each step before the next.
- **Workspace Switcher**: shows the team or project one is in and switches to another, with a search when there are many.

#### Layout

- **Backdrop**: a part of a page with an effect or a picture behind its content.
- **Bento Grid**: tiles of different sizes with pictures, words and links that close to a full rectangle at every width.
- **Email Columns**: two or three columns in a mail that stand below each other on a phone, without a media query.
- **Email Frame**: the outer page of a mail, and `renderEmail`, which writes the HTML and the text to send.
- **Masonry**: cards of different heights in columns without holes, in the order in which they are read.
- **Section Parts**: the width, space, ground and heading that every section of a website shares.

#### Overlays

- **Action Sheet**: a menu on wide screens that is a sheet of large buttons on phones.
- **Floating Window**: a window over the page that can be moved, resized and folded with the pointer or the keyboard, and is a sheet on a phone.
- **Help Panel**: shows help beside the work, at the topic of the label or heading somebody asks about.
- **Responsive Popover**: a popover on wide screens that is a bottom sheet on phones, from one set of parts.
- **Session Timeout**: warns before somebody is signed out, and lets them stay with one press.
- **Tour**: leads people through a screen, step by step, with a light on each part.

#### Feedback

- **Anchored Toast**: a short word such as Copied, right at the button that was pressed.
- **Bars Loader**: upright bars that rise and fall while something loads or plays.
- **Dots Loader**: three dots that move while something is on its way, on their own, in a button or after a word.
- **Edit Notice**: it says that someone else is editing or has changed what you are working on, with a dialog to choose field by field.
- **Grid Loader**: small squares that light up in a pattern while work goes on.
- **Locked Content**: it shows that something is there but needs a sign-in, a plan or a right to be used.
- **Notification Center**: a bell with a count that opens the notifications, as a popover, a sheet on phones, or a drawer.
- **Notification List**: rows of what happened, read or not, each a link with its own buttons and menu.
- **Password Strength**: says how hard a new password is to guess, and what would make it better.
- **Progress Sections**: progress in parts, such as storage by kind, votes, or a sum with a goal.
- **Pulse Loader**: rings of light round a point, an icon or a picture, while something is found or connected.
- **Quick Exit**: a button that leaves a sensitive page at once, for people who must not be seen reading it.
- **Status Button**: a button that shows its action running, done or failed in its own place, at the same width.
- **Task Tray**: shows uploads, exports and other work in a corner while people move about the app.
- **Watermark**: repeats a word such as Draft or Confidential faintly over what it covers.

#### Charts

- **Adjacency Matrix**: a dense network as a table, with groups, a choice of orders and rings round pairs that need each other.
- **Arc Diagram**: a row of names with arcs between those that belong together.
- **Chart Export**: save a chart as PNG, SVG or CSV, copy it or print it, from a button of ours or your own.
- **Combined Chart**: bars, lines, areas and points over the same rows, on one or two value axes.
- **Correlation Matrix**: how strongly each pair of measures moves together, as numbers, shades or circles, with a function that works them out from rows.
- **Drill-Down Bar Chart**: bars that open into the parts they are made of, with a way back to the top.
- **Histogram**: how values are spread, with a bar for each range, as high as what falls into it.
- **Marimekko Chart**: shares inside columns whose width shows how big each one is, or bars whose width means something.
- **Pyramid Diagram**: layers that build on each other, of equal heights or with their true shares as areas.
- **Radar Chart**: compares one to three profiles over the same five to eight qualities.
- **Radial Bar Chart**: a few values as concentric arcs, each on a track of its own, with the names where they begin.
- **Share Bar**: the parts of a whole on one line, with what is left of it, for storage, a budget or a vote.
- **Slope Chart**: before and after for many things at once, with one straight line each.
- **Sunburst Chart**: a tree as rings, whose slices open.
- **Venn Diagram**: two or three groups and what they have in common, with true areas, and a word where circles can't be true.

#### Text effects

- **Animated Underline**: link underlines that draw, slide or fill on hover and keyboard focus.
- **Media Text**: a picture, a video or moving light that shows through the shapes of large letters.
- **Outline Text**: large outlined words that fill with ink on view, on hover, by scrolling or near the pointer.
- **Spoiler Text**: a few words stay under grains, a blur or a bar until the reader asks to see them.
- **Text Ring**: words that turn slowly round an icon, a picture or a button, as on a seal.
- **Wave Text**: a soft wave runs through the letters of a line, which rise a little, light up, or both.
- **Weight Text**: letters of a variable font that grow bolder and lighter without moving the line.

#### Background effects

- **Media Backdrop**: a picture or a silent film that fills a section, below a veil of the page's own colour that keeps the words on top readable.
- **Pause Motion**: one button that stops everything moving on the page, and remembers it.
- **Texture**: fine grain, paper or weave over a surface, so that flat colour feels like a material.

#### Interactive effects

- **Confetti**: paper and streamers over the page for a moment worth celebrating, from a value that changes or with `fireConfetti` from any handler.
- **Curtain Reveal**: the page slides up off a footer of any height that was waiting below it, or over a title that stays.
- **Enter and Exit**: lets something come in softly, and leave softly before it is taken out of the page.
- **Floating Reactions**: emoji and icons that rise and drift away over a stream, a call or an article.
- **Preview List**: a list of links that shows a picture of each one as you go through it.
- **Scroll Stage**: a screen, picture or film that straightens, grows or rises into its place on scroll.
- **Scroll Story**: steps of text scroll past a picture that stays and changes with the step that is read.
- **Shine Sweep**: one band of light that passes over a button, a badge, a card or a picture.
- **Sideways Scroll**: a row of panels that goes sideways while the page scrolls down, and that people swipe on a phone.
- **Smooth List**: a list or grid whose items glide to their new places when it is sorted or filtered.
- **Sticky Cards**: a list whose cards are held at the top of the window and pile up while people scroll, whatever their heights.
- **View Swap**: changes one view for another with a sense of forward and back.

#### Animated icons

- **Animated Actions**: add, edit, delete, save, search and seven more icons that move when the button or menu item around them is hovered.
- **Animated Alerts**: info, warning, done, failed and four more signs that move once when their message appears.
- **Animated Arrows**: twelve arrows and chevrons that lean the way they point when their button or link is hovered.
- **Animated Communication**: a bell, mail, messages, phones and more icons that move once when something new arrives.
- **Animated Files**: ten icons for what people do with files and folders, from a new sheet to one that comes out of the printer.
- **Animated Navigation**: twelve icons for sidebars, bars and menus, from a house to a door to log out by.
- **Animated People**: twelve icons of people, faces, keys and shields, from somebody new in the team to a fingerprint.
- **Animated Transfers**: download, upload, send, share, refresh, undo and six more icons that move the way they point.
- **Assistant State Icon**: a spark that turns to bars, dots and waves as an assistant listens, thinks and speaks, and that shows when it needs you.
- **Cart Fill Icon**: a cart that fills with boxes as things are put in, and shakes when one is refused.
- **Cloud State Icon**: a cloud that shows whether changes are saved, still being saved, kept back while offline, in conflict or lost.
- **Document State Icon**: a page that is a draft, in review, signed, published or put away.
- **Level Icons**: a battery, a wireless and a mobile signal that show how much there is, or that nobody knows.
- **Message State Icon**: a clock, ticks and a filled pill that tell whether a message was sent, delivered or read, without relying on colour.
- **Mood Face Icon**: a face whose mouth and eyes follow a value from unhappy to happy, half steps included.
- **Parcel State Icon**: one parcel that is packed, on its way, at the door, delivered, on its way back or held up.
- **Pie Progress Icon**: a disc at the size of text that fills evenly or part by part with what is done, and ends in a tick.
- **Sort Icon**: shows in a table's heading which way a column is sorted, and in which order several are.

#### Chat and AI

- **Agent Question**: lets the assistant ask back, with a few choices or your own words, and leaves a line with the answer.
- **Agent Run List**: shows agents at work side by side, with what each does, how far it is, and who waits for you.
- **Agent Screen**: shows the browser or computer an agent works on, with its pointer and what it did, and lets a person take over.
- **Answer Feedback**: asks what was wrong, or right, with an answer, with a few reasons and an optional note.
- **Artifact**: a panel beside the chat for what the assistant made, with preview, source, versions and download.
- **Ask Selection**: a small bar beside the words that somebody has marked, to ask about them, quote or explain them.
- **Attachment**: files in a prompt or a message, with their picture, their upload and a way to remove them.
- **Change Review**: shows what is to change in a text, to accept or reject piece by piece.
- **Chat Notice**: says in a chat that an answer failed, stopped or hit a limit, and what to do next.
- **Citation**: a small mark in a sentence that shows which source backs it, with a card about the source.
- **Conversation**: the area that holds the messages of a chat, follows the answer as it grows and keeps the reader's place.
- **Generated Label**: a tag that marks what a machine wrote, explains how it came about, and can put it back once a person has changed it.
- **Inline Assist**: has your model write or change a text right where it stands, for people to keep or not.
- **Message Actions**: the small buttons under an answer, to copy it, ask for another one, rate it and more.
- **Message Versions**: steps between the versions of an answer that was asked for again, or of a question.
- **Model Picker**: chooses the model that answers, with what each is good at and how hard it should think.
- **Prompt Suggestions**: questions that people can ask an assistant with one press, as chips, rows or cards.
- **Reasoning**: the assistant's thinking, folded away under one line that says how long it took.
- **Sandbox Preview**: runs a page that a model wrote in a closed frame, with reload, three widths and its console.
- **Sources**: the pages and documents an answer stands on, as a short list that opens.
- **Streaming Text**: shows an answer while it arrives, with the Markdown engine of your choice or none.
- **Thinking Indicator**: one quiet line that says what the assistant is doing, and for how long, until the answer comes.
- **Tool Call**: shows a tool the assistant used, with its state, what went in and what came out.

#### Commerce

- **Address Check**: shows a typed address beside the one the post knows, and lets the customer decide.
- **Address Form**: address fields that follow the chosen country, with a search for an address if you have a service for it.
- **Allergen Filter**: asks what somebody can't eat, marks what is in each dish, and never takes a dish without facts for one that fits.
- **Balance Card**: an account with its balance and what can be spent of it, and a button that takes the figures out of the page.
- **Bundle Picker**: offers things that go together, each to take or leave, with one price for all.
- **Buy Box**: the price, options, stock, quantity and buy button of one product, which share one state in all places of a page.
- **Cart**: the lines of a shopping cart with Undo, its total and the way to pay, on a page or in a drawer.
- **Checkout Parts**: the page of a checkout, with its contact, address, delivery and payment, and a draft that outlives a reload.
- **Delivery Estimate**: says when something would arrive, and until when to order for that.
- **Email Button**: a button for a mail that is pressed anywhere on its face and needs no picture, and a row of two.
- **Email Lines**: what was bought with picture, number and price, the sums beneath, and short facts such as the number of an order.
- **Goods Shelf**: goods stand on boards that run from edge to edge, each as large beside the others as it is in life, with a paper tag for name and price below.
- **Invoice**: a bill, quote, credit note or receipt that reads well on a screen, on a phone and on paper.
- **Journey Card**: one connection by train, bus or plane, with the clocks of each place, its changes, its delays and its price.
- **Nutrition Table**: what is in a food by 100 g and by portion, and Ingredient List, which names its allergens in bold and in words.
- **Payment Method Picker**: how to pay, by a saved card, a new one, a bank, a wallet or later.
- **Payment Schedule**: shows what is due when, for instalments, a deposit and the rest, or coming renewals, and says in one line on a product's page what paying in parts costs.
- **Plan Picker**: chooses or changes a subscription inside an app, and shows what is due and what is lost.
- **Product Compare**: sets products or plans side by side, row by row, and shows what differs.
- **Product Filters**: groups of brands, sizes, colours and prices with counts, chips for what is chosen, and a draft for a drawer.
- **Product Grid**: products in as many columns as fit, with loading, none found and a way to more.
- **Region Picker**: the country to deliver to, the language and the currency, each for itself, in one place.
- **Review Form**: asks a customer for stars, words and photos, and keeps a draft of what was begun.
- **Shipping Options**: how and when an order arrives, by the day it comes and what it costs.
- **Size Guide**: a table of sizes in centimetres and inches with several size systems, and a finder that names the size for some measures.
- **Store Credit**: pays a part of an order with gift cards, credit and points, and says what is left to pay.
- **Tax ID Field**: takes the VAT or tax number of a company, knows its shape in 38 countries, and has your server ask the register.
- **Transaction List**: money in and out by day, with who it was, how much, and whether it has gone through.
- **Transfer Details**: what to type for a bank transfer, each part to copy, with a code for the bank's app.
- **Voucher**: a coupon or gift card as a thing, with its worth, code, terms and until when it holds.

#### Typography

- **Blockquote**: a quotation with its source, and the quotation marks of its language, from a few words to several paragraphs.
- **Email Text**: headings, paragraphs, links and lists for a mail.
- **Font Pairing Picker**: headings and text in matched fonts to choose from, each pair shown as a small page.
- **Font Specimen**: a page about one font, with its weights, sizes, letters and a line to type in.
- **Footnotes**: numbered notes in a text, which open where they are and stand in a list at the end, with ways back.
- **Heading**: a heading whose level for the page's outline and whose size are chosen apart.
- **Heading Anchor**: a heading with an address of its own and a button that copies the link to it, and `headingId`, which makes the same ids on a server.
- **Heading Group**: the opening of a section, with a small line above its heading and an introduction below.
- **Icon Text**: an icon beside words that sits right at any size, on any number of lines and inside a sentence.
- **Inline Code**: a name, value or command inside a sentence, which breaks at sensible places and never pushes lines apart.
- **Numbered Clauses**: terms and contracts with real numbers such as 2.1(a). They follow the text when a clause comes or goes, and so do the references to them, on a server too.
- **Prose**: styles a whole text from Markdown or a CMS, and leaves the components in it alone.
- **Text**: a paragraph, line or word in one of the theme's text styles and tones.

#### Hooks

- **`useRouterLinks`**: hands the plain links of a page to your router, so that sections, Markdown and server components need no link of their own for a page that opens at once.
- **`useEventDrag`**: a hook that moves, stretches and draws the events of a calendar by mouse, touch and keyboard.
- **`useWebFont`**: loads a font when it is first needed and says when it is there. `loadWebFont` does the same without React.

#### Functions and helpers

- **`diffProse`**: compares two versions of a text that people read, and gives the changes in pieces that somebody can judge.
- **`sandboxPage`**: the document for a frame in which a page by a stranger runs, cut off from yours and from the network.
- **`taxIdFormat`, `normalizeTaxId` and `taxIdCountry`**: the shape of a company's tax number by country, the number tidied, and the country that it names.
- **`allergenFit` and `allergenCount`**: they tell whether a dish fits somebody who leaves out nuts, and never say so of a dish without facts.
- **Auth Parts**: the frame, the notices, the buttons and the steps of pages for signing in, signing up and coming back.
- **Barcode Encode**: the bars of six kinds of barcode as text, and the check digit of a product's number.
- **`calendarLinks`**: addresses that open an event, filled in, in a calendar on the web.
- **Dashboard Parts**: the frame, the head, the grid and the cards of a dashboard, which hand on its language, its time and its state, and a note that says how old the figures are.
- **Date Conditions**: tests a date against a filter such as before, between or in the last 7 days, and gives a server the range for its query.
- **Gantt Scale**: the arithmetic of a plan, with days to places, links, spans and what moves with what.
- **ICS**: `toIcs` writes one event or a whole calendar as an .ics file, which every calendar app opens.
- **Loose Date**: `parseLooseDate` reads a date as people write it, such as “tomorrow”, “in 3 weeks” or “next friday”, in the words of the reader's language.
- **Parse ANSI**: it reads the colour codes in a program's output and gives pieces of text with their look.
- **Partial JSON**: reads JSON that is still arriving, so that an answer can fill a card or a form piece by piece.
- **Recurrence Split**: cuts the rule of something that repeats in two, for a change to one date and all that follow.
- **Sample Portraits**: twelve drawn people who don't exist, for the places where a template needs portrait photographs.
- **Settings Parts**: titled panels of a settings page that save themselves, say who changed them last and ask before anybody leaves with changes.
- **Slugify**: `slugify` makes a readable part of a web address from a title, in any language.
- **Table Totals**: `aggregates` and `pivotRows` work out sums, averages, medians and counts over rows, by group and across two directions, on a server too.
- **Theme Derive**: it makes a whole checked theme from three colours, a corner and a temperament.
- **Theme Export**: it writes and reads a theme as our CSS, shadcn variables or a token file.
- **Transfer Code**: `transferCode` writes the text of the QR code that fills in a euro transfer in a banking app, on a server too, and says why when it can't.
- **Unit Data**: `unitSets` has the units of mass, length, area, volume, storage, time and temperature, `convertUnit` converts between them, and `formatUnit` and `unitLabel` write them in any language.

### Changes and fixes

#### Additions

- 633 more **CSS variables**, each of which changes one component and nothing else, such as `--glowyx-otp-field-size`, `--glowyx-kanban-card-pad` and `--glowyx-chart-frame-height`. 404 of them are for components that 0.2 had. [The list](https://glowyx-ui.com/docs/variables/) has them by component: 73 for forms, 59 for dates and times, 71 for showing data, 95 for media and AI, 70 for navigation and feedback, 11 for a page's layout, 18 for what opens over the page, 63 for charts, 55 for effects, 78 for shops and 40 for text. With reduced motion, a longer `duration` changes nothing.
- Add a command, `glowyx-ui sources`: it reads what your code imports and tells Tailwind CSS which files' classes to take, so that your stylesheet holds those of the components you use and no others. [Getting started](https://glowyx-ui.com/docs/getting-started/#only-what-you-use) has the two scripts to put it in.
- Add more than 5,800 icons. Most of them come in families: files, folders, people, calendars, messages, bells, carts and about three hundred more things, each with the marks that apps need, such as `folder-shield`, `users-check` and `calendar-lock`. There are also new ones for interfaces, layouts, text, charts, mathematics, science, music, electronics, machines, road signs, floor plans and diagrams. The small marks of the icons that were there are a little clearer too.
- **Font List** has 532 fonts and 54 pairings instead of 130 and 20, and Font Fallbacks the measures of all of them. There are now fonts for ten more scripts, such as Tibetan, Cherokee and Adlam. A pairing with a font for another script than Arabic names it as `script`, and `licence` can also be `"UFL-1.0"`. An app that imports `fontList` loads 25 kB gzipped where it was 6.3, and one with `fontFallbacks` 12 kB where it was 3.1. The fonts themselves are still not in the package.
- `searchRows`, `filterRows`, `facetCounts`, `testCondition`, `testQuery` and `pivotRows` take a `timeZone`: the day of a `Date` is then the same on a server and in the browser. Without one it is still the day where the code runs. A Data Table that begins with a search or a filter on a `Date` starts with the same rows on both, and a filter of the kind `choice` on a column of `Date`s finds the rows of the chosen day; it found none before.
- Export **`StructuredData`** from `glowyx-ui`, with `jobSchema`, `articleSchema`, `productSchema` and four more: the facts of a page for search engines, in one `script` that nobody sees and no browser runs.
- Add **`groupActivities`**, which sorts a history by day and merges what one person did again and again.
- Add **`moveCard`**, which puts a card of a Kanban in its new place, on a server too.
- Give **Progress** a `size`, a `tone`, `steps` for a count of them, and a `buffer` for what is ready ahead.
- Add a limit to **AvatarGroup**, with a number for the rest and, by AvatarGroupMore, a list of everybody.
- **Mobile Nav**: `MobileNavContent` takes a `header` of your own in place of the row with the title and the close button, and `initialFocus`, which says where the focus begins. A `MobileNavLink` can stand outside of a list, as a logo in that header does, and is marked as the current page on its own address alone.
- Let **`ScrambleText`** play when the link or button around it is hovered or takes keyboard focus, with `trigger`.
- Let the light of **`SplitText`** and the focus of `BlurText` begin in the middle, at the end, at both ends or in a scattered order, with `order`.
- **Sample Pictures** has ten more scenes: `dish`, `dining-room`, `gym`, `treatment-room`, `classroom`, `facade`, `plan`, `site`, `instrument` and `machine`. With `seed`, `dish`, `facade` and `object` come in six arrangements each.
- Add the parts of a hero, of a plan and of the drawn samples to the package, so that sections you copy can import them.

#### Single components, hooks and functions

- Give every option of an **Add-on Picker** an id of its own.
- Bring a group of an **Add-on Picker** in which a choice is missing into the window in Safari too, when its Form is sent. The first choice got the focus there, but the page mostly stayed at the button.
- A **`BillingPeriodProvider`** inside another one shares its period, so all pricing sections in one provider change together, and a screen reader hears it once. One with a `value` or a `defaultValue` keeps its own, as before.
- A name under an icon of **Bottom Nav** that has no room on one line, as with text at 200%, goes on in a second line, and the bar grows with it. Before, it was cut with dots. Names that fit look as they did.
- **Cart Line**, Checkout Section, Order Summary and Pay Button stay whole on a small phone with text of twice the size: the price goes below the quantity, the bar of the sum wraps, and the sum on the button isn't cut off. The notes of a Cart Line can be said in another language.
- **Chart Frame** with two value axes: an axis goes while none of its series shows, instead of running from 0 to 1, and a title on it begins with the samples of its series.
- Let **`completeMarkdown`** hold back a star that begins the words of a point (`- *`), as it does everywhere else. Until now it was seen for a moment while an answer was being written.
- **Coupon Field**: a refused code is selected in Safari too when somebody clicks into it again.
- Pages weigh less with **Data Table Filters** and with `formatMoney`: the drawer for narrow windows, about 12 kB, comes once its button is in sight or pressed, and an amount no longer brings the list of countries. `currencyDigits` can still be taken from `glowyx-ui/region-data`, too.
- Fix the rows of **Description List**, Date Presets, Choice Card Group and Circular Progress with a label going apart when something higher stands beside them in a row.
- In a **Dialog** or Drawer with `scroll="body"`, a high title and footer no longer take all of the height. With large text on a phone they left the body a few pixels; now it keeps up to 8rem, and the window scrolls to the rest.
- **drawPoints** lays the looks of the points on one sheet, so that 10,000 points no longer take WebKit half a second.
- **Email Field** asks whether another provider was meant also after a link or a picture was dragged on the page. Until now it waited for the next press of the mouse.
- **Error Summary**: with React 18 it lists what your server says about a field and takes the focus, also when the field was filled in before.
- **Feedback Prompt**: its faces are round in Safari, no longer higher than wide.
- **FieldError**: with `undefined`, `null`, `false` or an empty text inside, it shows the message of the browser, of `validate` or of Form's `errors`, as when it has nothing inside. A form library's message no longer hides the server's.
- **findText**, and with it Search Highlight, is about five times as fast in a text with curly quotes, dashes or accents, so a search in the browser can look through whole articles.
- Give the stand-in of a font a size of its own for each weight whose letters are much wider or narrower than its regular or its bold, in **Font Fallbacks** and in the stylesheets under `fonts/`. A line in Syne at 600 was 9% too long until the font arrived, and one at 800 was 30% too short. Metrics of your own can name such weights in `widths`.
- **`fontFallbackCss()`** and the ready stylesheets put Consolas in the place of a font for code that is still on its way, and no longer Courier New. Inline Code was a third too wide until the font came, so lines broke anew and tables moved.
- Bring the first wrong field of a **Form** into the window in Safari too. It got the focus there, but in a form longer than the window nobody saw it, nor what was wrong.
- **Form** says aloud what is wrong with a code in an OTP Field that its last digit has sent. The focus only moved from the last box to the first then, so a screen reader said nothing. It no longer says an error a second time to somebody who went elsewhere while the server was slow: the focus that comes back to the field has read it.
- **Generated Image** doesn't download a picture whose address begins with `javascript:`. Until now the button for the download opened that address.
- A **Gradient Text** stands still with the part of the page around it: a `PauseMotionButton` in the same `MotionScope` holds it, as it holds the other effects.
- Print the ground of a **Hero** whose `tone` is `inverse` or `over-media`. A browser leaves grounds off the paper, and its pale words stood on white.
- Fix a photo in **Image Cropper** that stood still after a zoom by two fingers when the first of them was lifted and the second went on, and the last movement of two fingers that `usePanZoom` lost when one was lifted.
- With React 18, put the focus into an **Info Tip** that is too long to show all of its text and was opened with the keyboard, so that the arrow keys scroll it. With React 19 they did already.
- **Lightbox**: where several triggers show the same picture, such as a row of all pictures and the few of one review, closing it now moves the focus to the one nearest to the trigger that was pressed. Before, the page jumped to the first of them.
- **Link Guard** and Video Embed keep the name of a site in one piece when your words are in Hebrew, Arabic or another script that runs from right to left. "163.com" read "com.163" in them. The box with the whole address was right before too.
- **Liquid Gauge** reads `--glowyx-liquid-gauge-size` from any element around it, too.
- **Listbox**: Safari no longer stands still while a long list is added to the page.
- **Load More**: one that loads by itself no longer asks for a page too many where the browser is late to say that the end is out of reach again.
- **MediaPlayer** and VideoPlayer: captions marked with `default` show from the start in browsers with WebKit too, which leave them off by themselves. Whoever turned captions off keeps them off.
- Films without the browser's own controls, in **MediaPlayer**, VideoPlayer, CallGrid and CameraCapture: in Firefox, Tab no longer stops at the film itself, where no key did anything.
- **Order Card** fetches its menu after the page: a page with one starts with 43 kB of script less. The button is there from the start, and what is pressed early opens as soon as it can. Rollup and Vite now leave out Address Card where only Address Display is used.
- **Order Card** and Returns Picker keep their words whole at large text on a small phone. The state of an order goes below its icon and the total below its number, its actions stand in the middle of their buttons, and the number to send back goes below the name of the thing. In Delivery Tracker what happened goes below its time. On a page from right to left the day of an Order Card in another language keeps its order. A day in the state of an Order Card no longer makes React draw a server's page anew where the reader's browser writes that day differently.
- **Order Summary**: the explanation of a row is fetched after the page, so a page with a sum is 31 kB of script lighter. The button for it is there from the start, and what is pressed early opens as soon as it can.
- **Order Summary**: print every row, also where the summary is folded to a bar.
- **OTP Field**: the last character of a wrong code no longer counts as the first of the next try when an input method writes in Firefox, and typing it again there begins the next try.
- The dust of **Particles** is a little fainter behind text, a quarter of its strength where it was 30%, so that words keep a contrast of 4.5:1 in every engine, also where two specks meet.
- **Pay Button**: a price in the line below a closed button (`blocked`) may be written another way by the server than by the browser, as the one on the button already could. React no longer draws the page anew for it.
- A thin **Progress** is seen in forced colours and on paper. A track of two pixels had no room for the fill between the two lines of its border.
- Fix the names in **Reactions** that stayed open in Safari after a long press on a touch screen, when somebody tapped beside everything that can be pressed.
- **Reactions**: with React 18, keep a reaction in its place under the pointer, with a count of 0, also when the click that takes it back comes at once after the pointer has got there. With React 19 it stayed already.
- Bring a **Result** with `focusOnMount` into the window when nothing of it would be seen, as after a long form whose button is far below it. Its title had the focus, and people looked at an empty place. While a part of it is in sight the page still stays where it is.
- **Returns Picker** gives each of its ticks an id of its own. All of them had the same one, so a label or a script that asks for an id found only the first.
- **Sample Scenes** send about 40% less HTML: the classes that all words of a picture share stand on the picture once. They look as before.
- In forced colours, **Scroll Area** shows its focus above what is in it. Content with a place and a ground of its own, such as a Backdrop, covered the line.
- **Scroll Row**: in Safari, too, an item that is cut comes wholly into sight when it gets the focus from the keyboard.
- Put what a **`ScrollBox`** with a `restoreKey` shows in its own place also when it came while the box was hidden, as behind a closed tab. It stood where the content before it had been left.
- A wheel or a finger ends the glide of **`scrollToElement`**, and that of `BackToTop` and `BottomNav` to the start, also in Firefox. Until now Firefox went on to the place all the same.
- **`scrollToElement`** arrives also on a slow page where what it passes gets higher again and again: after two glides it goes the rest at once. A jump to a message in Conversation no longer stops short of it.
- **`scrollToElement`** with `focus` leaves the focus where it is when somebody has gone into a field on the way, so that nobody loses the rest of a word.
- **Search Field**: what somebody types into a page that a server sent, before its scripts have come, stays there. It used to be wiped out as the page woke up. `onValueChange` now runs with it once, and `onSearch` after the usual pause if `delay` is set.
- Fix the page scrolling away from an enlarged **Seat Picker**, or anything else with `usePanZoom`, when the Tab key reaches something in it that is out of view.
- **Selection Bar** and Data Table Bulk Bar: right after "Select all", the first press on "More actions" opens the menu, and a finger on an action meets it in Chrome on a touch screen. The button that selects all used to go at that moment, and what stood beside it moved or went as well; it now stays, out of use, until the press is over and the menu is left.
- **Selection Bar**: a row that gets the focus by keyboard in the gap between the bar and the edge of the window now scrolls out from under it too.
- **Selection Bar**: no longer let the browser report "ResizeObserver loop completed with undelivered notifications" when it comes or gets wider. Tools that collect errors showed it at every tick.
- Let a **Sidebar** with `peek` go again when a dialog that was opened from it has closed. It stayed over the page until the mouse went over it once more.
- **Slider Scale**: a slider with one no longer makes a page from right to left scroll sideways in Firefox.
- Close the gap in a group that an item only passes on its way to a third one, in `useDragOrder` and so in **Sortable List**. Until now it stayed open until the item was let go.
- Keep an item in view that a key or the menu moves, in `useDragOrder` and so in **Sortable List**, also where the list scrolls. Until now it was looked for where it had been, and went out of view with the focus on it, unless the reader wants less motion.
- A **Sticky Bar** with `stuckOnly` stays in sight while the keyboard is in it, also when the page scrolls back to its place. It used to hide at once, and the focus was lost.
- **Table**: with `stickyHeader` and a header of two rows, the shadow goes along below the names that reach down over both rows, too.
- The messages of **Toaster** stand above the bars at the lower edge of the window, and so do Speed Dial and other floating buttons: also above a Selection Bar, a Save Bar, the actions of a form or the bar of Change Review while these stick there. Before, they lay over the bar's buttons. A `bottom` of your own on the Toaster counts as before.
- **useChartCursor** keeps Backspace from the browser when `step` answers it with the mark it came from. A chart that goes up a level with the key no longer lets a browser go back a page with it.
- Number the side notes and figures of a long text, and whatever else counts with **`useDocumentOrder`**, in their order on a server too, when the text comes from a server component. Some got a number out of turn until the page's scripts had run.
- Fix a swipe over a long list with **`useDragOrder`**, such as a Sortable List, that took an item instead of scrolling when the phone was slow to answer the finger.
- Fix **`useFocusInSight`** leaving a focused control covered in Safari, which can scroll to it a few frames after the Tab key.
- **`useMediaState`**, and with it MediaPlayer, VideoPlayer and AudioPlayer: browsers with WebKit on Linux show the length of a film or a recording, and let people seek in it. They took it for 0:00.
- Fix a server's work in **`useOrderLookup`**, which grew with the square of the number of things: with 4,000 of them that all ask for their number it took 1.1 seconds, and now takes 0.02.
- **useRemembered**: a list or an object written straight into `defaultValue` or `serverValue`, such as `defaultValue: []`, is the same `value` in every render for as long as it says the same. It used to be another one each time while nothing was stored, so an effect that depended on `value` and set state never came to rest.
- The wait of **useResend** is never longer than it was meant to be after a reload, even if the clock was put back in between.
- Let **Wheel Picker** follow an arrow key that is held down. In Chrome it stood still until the key was let go, and one that goes round came to an end after a few turns.
- **`withReturnPath`** adds no `next` to a link that leads to that page itself. When your server answered a sign-in with the page somebody wanted, its address ended in `?next=` and the same address once more.

#### Across the library

- A page from a server is taken over as it is where the server and the browser write a date, a time, a number, a price or a list of names differently, such as "Thursday 1 January" and "Thursday, 1 January". Until now React reported an error and drew the page anew. The server's words stay until the value changes. This holds for calendars, date and time fields, Wheel Picker, Relative Time, Invoice, Data Table, Price, Number Text, Meter, Rating, Cart, all charts and whatever else writes such a text. In a chart, a `format` of your own that writes a day has to name its `timeZone`.
- On React 18, a server's page is taken over as it is also by pieces that set a state while they first render. Live Chart was drawn anew for a reader who wants less motion, and `useNow`, `useToday`, `useHydrated`, `useMediaQuery` and the like gave such a component of yours the browser's answer too early.
- A jump to a heading, a comment or a step ends right below the bar at the top, and no longer the bar's height further down, with App Shell, Navbar and useEdgeInset. If a box of yours scrolls by itself on such a page and sets `--glowyx-sticky-top` to the height of a bar of its own, set `--glowyx-kept-top: 0px` on it too.
- Fix the page jumping, in Chrome and Safari, each time somebody goes with the Tab key into a bar that sticks to an edge of the window: Navbar, App Shell's header and footer, Sticky Bar, Bottom Nav, Table of Contents as a bar and Data Table Pagination. The page still moves once when Tab leads into a bar that has hidden itself while scrolling, and in Chrome when a script gives the focus to a field in a bar: call `focus({ preventScroll: true })` there.
- Fix the page moving with each letter, in Chrome and Safari, while somebody types in a field inside a bar that sticks to an edge of the window: Navbar, Sticky Bar, Banner, App Shell's and App Screen's header and footer, and any bar of yours that calls `useEdgeInset`.
- Fix fields that went a few pixels under a sticky bar in Firefox and Safari when the Tab key reached them. What a link leads to now stands 12 px clear of the bar, instead of 8.
- In Safari, bars, notices, floating cards, new posts, questions and suggestions come from beside their place again. They only faded in.
- The lines of a large headline stand further apart in languages with signs above and below their letters, such as Hindi, Arabic, Thai and Vietnamese, where the signs of one line ran into the next: in Hero Title, Fit Text, Dashboard Title and the display sizes of Heading and Section Title, by `lang`. Hero Title and Dashboard Title now follow `language-styles.css` too. In other languages nothing changes.
- Backspace on the slider of a chart stays on the page. Safari went back a page with it, from every chart but those that go up a level with the key.
- Charts no longer make browsers report "ResizeObserver loop completed with undelivered notifications" when they measure their labels while another part of the page is still being set up.
- In forced colours, people see again what a colour alone said: the progress in a solid Toast, the filled marks of a neutral Slider, and what the pointer is on in Drawer, Comment, Table of Contents and Resizable Textarea.
- In a narrow field with large text, the first of several chosen things leaves room for the number of the others beside it.
- A paused `MotionScopeContext` stops every effect that loops: Aurora, Beams, Marquee, Particles, Waves and the others obeyed only their own `paused`.
- With React 18, load the pictures of Lightbox, Review Card, Gift Options and Image Trail only when they come near, as with React 19. React 18 hands an `<img>` its attributes in the order they are written, and `src` came before `loading`. The same goes for your own pictures: with React 18, write `loading="lazy"` before `src`.
- Icons whose names begin alike now share a file, so the package has 2,963 files where it had 4,301, with more than five times as many icons. Every import stays as it is, from `glowyx-ui/icons` and from paths such as `glowyx-ui/icons/calendar`, and a build still keeps only the icons it uses.

## 0.2.2

Only fixes: no new components. Three things are worth a look when you update:

- **With React 18, links are safer.** Whatever leads somewhere drops an address that begins with `javascript:`. If you use `href="javascript:void(0)"` with an `onClick`, it does nothing any more: take a Button for it.
- **App Shell:** `AppShellHeader` has to stand before `AppShellBody`, as it does in every example.
- **Copied components stay as they are.** To update them, copy all of yours again together, because they share files that have changed.

What you'll notice most: a page with a long table answers at once again. With 1,000 rows, opening a menu beside one took Chrome about two seconds.

### Safer links

- What leads somewhere drops an address that begins with `javascript:`, as `Link` does: a button, a card or a tag that is a link, the links of menus, breadcrumbs, page numbers and every navigation, the page of a comment's author, the file of an upload, the frame of Browser Frame, an effect such as Tilt Card and the like. It may be their own `href`, or the `href` or `to` of the link in `render`. The words stay, and nobody can follow them. With React 18, such an address from a stranger could run in the page. React 19 stops it by itself.

  A link with `href="javascript:void(0)"` and an `onClick` does nothing any more. Take a Button for it, with `variant="link"` if it should look like a link. `SECURITY.md` says which links stay as you wrote them.
- Let `Link` drop an address that begins with `javascript:` also when it is the `href` or `to` of the router's link in `render`. Until now it looked only at its own `href`. With React 18, such an address from a stranger could run in the page. React 19 stops it by itself.

### Quicker pages

- Style less of a page again when something in it changes, with `glowyx-ui/styles.css`. A menu that opened, or a row that was added, had a browser go through every element of the page.
- Type without a wait in a field inside a long `Table`, or anywhere on a page in `AppShell`. For each letter, Chrome styled every row of such a table again, about a second with 1,000 of them, or all that the shell holds. The cause was a rule of `SidenoteArea`, on pages without one too, together with how Avatar, Stack, Description List, Callout and others ask for what is in them.
- Add a row to a long `Table`, or change one, without having every cell of it styled again. A striped table, one with a header that stays and one with pinned cells look as they did. One thing differs, with `glowyx-ui/styles.css`, a pinned column and a rule of your app for all elements: the line of a row that has no pinned cell, such as a group's name over all columns or a footer's row. With `*{border-color:#e5e7eb}` it takes that colour. With `*{border:0 solid}`, as Tailwind 3 resets borders, it is gone if the rule comes after our stylesheet, and has the colour of the text, or the one the reset names, if it comes before.
- Add something to a page, such as a row, a popup or a message, without having all that stands beside it styled again.
- Style less again on a page inside `AppShell`, `SidebarProvider`, `Container` or `Tabs`. With an inset sidebar, a bleed to the screen or enclosed tabs in the stylesheet, whatever came or went in them had all that they hold styled again. For this, `AppShellHeader` has to stand before `AppShellBody` in the `AppShell`, as it does in every example. Behind it, the header no longer has the ground of an inset sidebar, and the sidebars no longer glide along with a header that leaves.
- Open a dialog, or drag something, without having the whole page styled again. A rule of `ButtonGroup` made Chrome do so each time an inline style changed, on pages without one too.
- Open a popup without having the page behind it styled again, which the keys of the coloured charts and of `HorizonChart` made Chrome do.
- Open a Dialog, a Drawer or another window with a very long list in it sooner. To know whether the keyboard can scroll the list, `useOverlayBody` read through all of it, each time that something in it changed. Now it stops at the first button or link.

### Charts

- Draw the cells of a `Heatmap` whose column names stand upright, also in Chrome. Until now all cells could be missing, or be as narrow as they get, from the width on where their numbers fit in.
- Show whole letters in the names over a `Heatmap` that stand upright. Until now the tail of a "g" or a "y" was cut off.
- Draw a chart with `valueScale="log"` and `valueAxis={{ ticks: 1 }}` for every pair of values. Until now its axis could begin at 0, which a log scale has no place for, as it did for 6.01 and 12: then the chart stayed empty.
- Give the axis of a chart room beside a single value that is too small to be divided, such as 1e-323. Until now the place of its point was no number.
- Leave a row out of a chart when its time is a year that no `Date` can hold, such as "+491234", also with a `timeZone` other than UTC. Until now such a text ended in "RangeError: Invalid time value", and the chart was gone.
- Let a step of a trace have no more time of its own than it took. Until now `buildTrace`, and with it Trace Chart, added the wait for a child that began after its parent had ended: a step of 10 seconds could say that 40 were its own, and be named as the slowest one.

### Components

- Mobile Nav, Phone Input, Lightbox and Expanding Card leave the focus where it went while they closed, such as in the heading of a new page or in a field that was pressed. They took it back to their button.
- A Form that is sent again forgets a server's error for a field that has gone, so that it can't turn up at another field that takes over the name.
- A Country Select knows the short names of countries, in English and in the visitor's languages: "Hong Kong", "Macao" and "Palestine" choose their country when a browser fills them in or somebody writes them and goes on with Tab.
- Open Time Zone Select in a browser that is older than one of the zones. In one from before 2025, which doesn't know "America/Coyhaique", opening the list could throw and take the page down with it, when the browser or its reader had a zone under a name that isn't on our list, such as "Etc/GMT+5". `timeZoneGroups` did the same.
- With `glowyx-ui/styles.css`, a `DescriptionList` with `lines` or `layout="table"` has its lines and its padding, the panel of enclosed `Tabs` its border and its padding, and `TimePicker` the lines between its columns, and a component of ours at the start of a `SiteFooterBar` keeps the rest at the end. The same goes for `divide-x` in a `className` of yours, such as a `Stack`'s, where our components stand in it. They were missing there, and an app with Tailwind had them.
- **Navbar**: the line below the current link glides to the next one, as its page says. It jumped there.
- **Meter**: with `track="segments"` the first and the last piece are as round inside the row as the others. Their inner corners were square.
- Let Nav Rail, Navbar and Page Dots follow `--glowyx-ring-width` and `--glowyx-cursor-action`, as the other components do. Where a page sets neither, nothing changes.
- **Prompt Commands**: the letters that match what was written can be read in forced colours too, also in the command that is chosen.
- `useGridCells`: Escape ends a drag that marks cells. Before, only the mark went away, and the next move of the mouse marked again.
- Animated Weather Icons and Animated Health Icons have no "use client" any more, as most of our other icons have none: a page from a server component sends the icons it shows and no script with all their drawings.
- `ToolbarToggle` and `ColumnFilterButton` take a ref for any `HTMLElement` in TypeScript, as the parts beside them do.

### Narrow places, Firefox, and from right to left

- Break a long word in a `standalone` Link where it would run out of a narrow place.
- Break the label of a link that looks like a button in the footer of Mobile Nav, where a phone has no room for it.
- **Load More**: a word that is longer than the button breaks inside it, and "3 of 12" is no longer turned round on a page from right to left.
- Keep a `ShimmerText` of several words on one line in Firefox when its box is only as wide as the words, such as in a button, a badge or a flex row. The box is 0.22em wider there than the words are.
- Gradient Text and Text Highlight stay on one line in Firefox when their box is only as wide as their words, such as in a button, a badge or a flex row. The box is a tenth or two of an em wider there than the words are.
- Keep a `RelativeTime` or a `LocalTime` with a tooltip on one line in Firefox when its box is only as wide as the words, such as the cell of a table. The box is 2px wider there than the words are.
- Overflow List, Multi Select, Field Trigger, Reactions and Commit Graph: on a page from right to left the number of what has no room is `+3`. It stood there as `3+`.

### Very long texts

- Let `findText`, and with it Search Highlight, be done at once when it looks for whole words in a text with a very long row of letters that belong together as one sign, and something after it. Until now 100,000 Korean letters of that kind and a line break could take ten seconds. From the middle of a word it now goes straight on to the next one, which makes one very long word with accents about three times as quick.
- Let `findText`, and with it Search Highlight, be done at once when it looks for whole words in a text that holds a very long one, such as an attachment in base64. Until now 100,000 letters in a row could take seconds. The same goes for very many signs that belong together as one.
- Let `highlightCode`, and with it Highlight Code, be done at once with a shell script that has very many `=` in a row, such as `class=class=class=`. Until now 100,000 characters of them took seconds. A value that a sign or the end of the text follows, such as `on` in `DEBUG=on;`, is no longer coloured like a command.
- Let `completeMarkdown` stay quick with a text full of links that are never closed, such as `[](` again and again, and with a long row of backticks. Until now 60,000 characters of them took seconds at each call, and in `splitMarkdownBlocks` too a long row of tabs in a block of code. As the programs that draw Markdown do, it takes nothing for an address that has more than 32 open round brackets in one another, nor a title in round brackets that has another one in it, nor a title that stands behind `[a]:` without an address.
- Let `completeMarkdown` take a text that ends in a long row of `>` below other words. Until now some 9,000 of them ended in "Maximum call stack size exceeded", and with it the part of the page that shows an answer while it is being written. A few thousand made each call slow.
- Let `convertValue`, `checkRows`, `phoneHref`, `parseRecurrence`, `noOrphan` and `parseVtt` stay quick with a text from outside that holds a very long row of spaces, or of the same signs. Until now 60,000 of them in a row took one to four seconds. The same goes for what is pasted into an Agent Plan, an Inline Edit, a Phone Input, a Prompt Template, a Quantity Stepper or a Variant Matrix, for the words of a link in a Link Guard, and for JSON with a long text in a Code Field, where it took that long at each key.

  In a WebVTT file, a voice with nothing but spaces for a name (`<v  >`) is one without a name now, as `<v >` was already.
- Let `tidyText` and `tidyQuotes` get through a long row of quotes at once, and through a long row of spaces in a Spanish text. Until now 60,000 of them took seconds.
- Let `parseDuration` answer at once for a long row of numbers and colons, such as a column of times pasted into one field, and for a long row of dots. Until now a very long one kept the page busy for seconds.
- Let `matchColumns` take a heading of any length. Until now the time it took grew with the third power of the words in it: a file with a letter of 1,800 words in its first line stopped the page for 40 seconds.
- Let `parseColor` give `null` for a very long word, as it does for any other text that is no colour. Until now 40,000 letters in a row, pasted into a colour field, threw an error.

### Dates, tables and other functions

- Let `listOccurrences` find an event in the minutes before the clocks go back over midnight, as they did in St John's until 2011 at 0:01. When a window began or ended with a moment of the hour that comes twice, the event could be missing, though it lies in the window.
- Let `toCsv` and `toTsv` put their apostrophe also before a formula that begins with an invisible byte order mark. In the first cell of a file without a mark of its own, or of a table that is copied, the mark could be dropped when the text is read, and the formula was then the first thing in the cell. A text that begins with such a mark now stands in quotes, so that `parseCsv` and `parseTsv` give all of it back.
- Let `bins` count one value also when the given `width` is lost in its last digits, such as a billionth for a value of a million. Until now there was no bin at all. And let it take a `count` also with limits that are too close together to be divided, such as 0 and 5e-324. That threw an error.
- Let `parseCron` read a step of more than 308 digits like any other that goes beyond the last number. Until now it threw an error, though it is there to say what is wrong with a text.
- Let `tidyText` give a range its dash also right before or behind two hyphens: "pages 10-12--or 13". Until now that came only when the text was tidied a second time, which should change nothing more.

## 0.2.1

Only fixes: no new components, and nothing in your app has to change.

- **One thing looks different:** a Checkbox or a Radio that stands in a line of text sits about 4 pixels lower, in the middle of the words. How to put it back is said below. In a Field, or in a flex or grid box, nothing moves.
- **Copied components stay as they are.** To update them, copy all of yours again together, because they share files that have changed.

### Charts

- Bring the line under the mouse of a Bump Chart forward with the first move after the arrow keys. Until now it took a second one. When the mouse leaves a name in the legend, the line that the arrow keys are on stands out again.
- Bring the right line of a Bump Chart forward when the mouse goes quickly from a line to a name in the legend, or back. Until now all lines could stay as they are for as long as the mouse rested there.
- Keep the step of an arrow key, and the click that pins a tooltip, when new rows come into a chart in the same moment. Until now the tooltip went back to the row from before.
- Keep a Horizon Chart's row and a Bump Chart's line marked under a mouse that rests while ChartZoom zooms or moves the chart. Until now the mark went out until the mouse moved, and the tooltip of a long Horizon Chart jumped to its top.
- Zoom with `+`, `-` and `0` round the row under a mouse that rests on the plot, and keep the tooltip on it. Until now each press put the tooltip on another row, and zoomed away from the one that was read. The tooltip also stays when a key presses a button of the zoom. When a stretch is marked with the mouse it no longer jumps to another row: it stays on its own, or goes out until the mouse moves if that row lies outside of the stretch.
- Keep the tooltip on the row under the mouse when the mouse moves a little while ChartZoom zooms by wheel or pinch. Until now it could jump to a row far from the mouse, and stay there until the next move.
- Keep Live Chart's tooltip and slider on their row when you come back from another tab, or scroll the chart into view again. Until now they could jump to a later row.
- Keep Live Chart's tooltip on the row under the pointer for as long as that row is in the window, also when the pointer moves or taps in the very moment the window moves on. Until now the tooltip could stay on the row from before, or show the one beside it, until the next move.

### Forms and shops

- Show the first step of a Checkout open from the start when your steps stand in components of your own. It unfolded as the page loaded and pushed everything below it down, so a press there could miss. On a page that a server renders, go on passing the first step as `defaultValue`: the server can't see steps inside your own components.
- Keep a Checkbox or a Radio in a line of text where it is when somebody chooses it. A checkbox jumped by 1 pixel and a radio by 4. Both now stand beside the middle of the words: an empty one about 4 pixels lower than before, a chosen checkbox about 3, and a chosen radio where it was. The line itself can get up to 3 pixels less high, or 4 with `density-touch`. These numbers are for text of 14 to 18 pixels. In a flex or grid box, as in Field, nothing moves. To put one back, set `style={{ verticalAlign: "baseline" }}`.
- Keep Wheel Picker, Date Wheel and Time Wheel on their row when somebody presses an arrow key and at once the other one. When the page was busy at that moment, the wheel ended one row further on and told that value.
- Let a Wheel Picker, Date Wheel or Time Wheel roll on when the next key comes just as it arrives at a row. In Chrome it could jump to the row after that instead.

### Moving parts and layout

- Close only the Floating Card with Escape when it stands in a dialog. The dialog closed with it.
- A `FlipCard` with `flipOn="hover"` now turns again when the mouse comes back just as the card turns to its front. Before, it could lie on its front with the mouse on it.
- `ExpandingPanels` now opens the panel that the mouse rests on, also when the mouse came to it just as another one opened. Before, the other one then stayed open until the mouse left the panel and came back.
- A `Sidebar` with `peek` and `folds="icons"` now also goes when the mouse leaves it just as it comes up. Before, it could stay over the page until the mouse had been back to it.
- Keep what people read in an `AnimatedList` where it is when an item comes or goes above the window while others are still arriving or making room. Before, it jumped by a whole row.
- Keep Magnetic's light off the words around it while the button springs into place. Until now the light swung along, and for a moment small print 16 pixels away had a contrast of 4.3:1, where 4.5:1 is the least.
- Find an entry of List Detail where it was left also when it closes right after it has scrolled, as with Tab to a link further down and then Escape on a busy page. It was at its top then. The same goes for every `ScrollBox` with a `restoreKey`.

## 0.2.0

Glowyx UI now has 416 components, charts, effects and animated icons. 0.1.0 had 46.

```bash
npm install glowyx-ui@latest
```

[Components](https://glowyx-ui.com/docs/components/) has a page for each one, with a live preview, its code and its props.

- **New areas.** [Dates and times](https://glowyx-ui.com/docs/categories/dates/), [media](https://glowyx-ui.com/docs/categories/media/), [chat and AI](https://glowyx-ui.com/docs/categories/ai/), and [shops](https://glowyx-ui.com/docs/categories/commerce/). [Navigation](https://glowyx-ui.com/docs/categories/navigation/) and [layout](https://glowyx-ui.com/docs/categories/layout/) have 45 components in place of 7.
- **Charts.** [56](https://glowyx-ui.com/docs/categories/charts/) in place of 4, still without a charting library.
- **Icons.** [1,245 drawings](https://glowyx-ui.com/docs/icons/) in `glowyx-ui/icons`, each as an outline, thin, bold, solid and in two tones. [Using icons](https://glowyx-ui.com/docs/using-icons/) shows how.
- **Hooks.** [102](https://glowyx-ui.com/docs/hooks/) in place of 3, such as `useCopy`, `useHotkey` and `useDataTable`.
- **Themes.** The [Theme maker](https://glowyx-ui.com/theme/) works out a theme from one colour. [636 CSS variables](https://glowyx-ui.com/docs/variables/) change single things, such as the height of buttons and fields. `ThemeProvider` and `ThemeScope` set the brand colour, corners, density and nine more things for a page or a part of it. Each has a stylesheet of its own to import. In [wireframe mode](https://glowyx-ui.com/docs/theming/#wireframe-mode) everything is grey, to settle what goes where.
- **Fonts.** [130 fonts and 20 pairings](https://glowyx-ui.com/docs/fonts/) to copy into your project. They aren't in the package.

### Before you update

Every name and path of 0.1.0 is still there, and React and the browsers are the same as before. This is different:

- Breaking: a class that you give `buttonVariants` itself, as in `buttonVariants({ className: "px-0" })`, now always wins. Before, `px-0` or `h-9` lost to the button's own. If a button of yours looks different, take out the class that did nothing until now.
- **The stylesheets are ten times as heavy**, because they hold the classes of every component. `styles.css` is 160 kB gzipped and was 16. With Tailwind CSS and `theme.css`, an app's stylesheet starts at 155 kB and started at 17. There, [`theme-only.css`](https://glowyx-ui.com/docs/getting-started/#only-what-you-use) leaves out the components that you don't use: an app with only a Button has 7 kB. It needs Tailwind CSS 4.1. Without Tailwind there is no smaller file yet.
- **With `styles.css`, more class names work on our components,** such as `hidden` and `max-w-sm`. If you have a class of your own called `outline` or `shadow`, a component with it gets ours as well. Beside Tailwind CSS v3, your app's `rounded-lg` or `h-9` no longer changes the corners and heights of our components.
- **Next.js with webpack needs [its setting](https://glowyx-ui.com/docs/nextjs/#with-webpack) more than before.** Without it, one import from `glowyx-ui` in a server component sends the whole library to the browser: 1.6 MB of JavaScript, gzipped, where 0.1.0 made it 0.3. Turbopack and Vite leave out what you don't import.
- **Line Chart and Bar Chart bring 43 to 46 kB more JavaScript**, gzipped, even if you use nothing new of theirs.
- **A Button takes its colour under the pointer from `--primary-hover` or `--destructive-hover`** if your app has a variable with that name. It must hold a whole colour, such as `hsl(262 83% 48%)`. With bare numbers, as apps from the days of Tailwind CSS v3 have them, the button loses its fill there.
- **Tabs loads its menu for narrow screens later, from a file of its own.** A bundler that writes everything into one file has to be told: `inlineDynamicImports: true` in Rollup, `codeSplitting: false` in Rolldown.
- **In tests, import from a component's own path**, such as `glowyx-ui/button`. Vitest, Jest and servers that don't bundle load everything behind an import from `glowyx-ui`: almost 800 files now, and 68 in 0.1.0. That takes a second or more in each test file, and an own path a fraction of one.
- **The package is larger:** 4.3 MB to download and 17 MB on disk, where 0.1.0 had 0.1 and 0.5. Your app gets only what you import.
- **Copied components stay as they are.** To update one, copy all of yours again together, because they share files that have changed.

### New

- **`theme-only.css`**: the theme without the classes of components you don't use, for Tailwind CSS 4.1 or later. [Getting started](https://glowyx-ui.com/docs/getting-started/#only-what-you-use) says which line each component needs.
- **Chart Tokens**: twelve series colours with the text on each, ordered and two-sided scales, and the colours of the grid, axes and callouts, by day and by night.
- **Colour presets**: five stylesheets in `glowyx-ui/themes/` with eighteen brand colours, six greys, a dimmed and a black night, more contrast, and signals for people who mix up red and green.
- **Component Variables**: about forty components have variables of their own, such as `--glowyx-button-radius` and `--glowyx-table-cell-y`. Each component's page lists its own, and a class in `className` still comes before them. `duration` on `GradientText` and `blur` on `Aurora` are now set inline only when you pass them.
- **Effect Variables**: shadows, glows, blur, glass and gradients, by what they are for.
- **Icons**: 1,245 icons in `glowyx-ui/icons`, each as an outline, thin, bold, solid and in two tones. A build keeps only those you import.
- **Layout Variables**: the space, sizes, corners and lines that components share, such as `--glowyx-control-md` for the height of buttons and fields, `--glowyx-radius-field`, `--glowyx-pad-card` and `--glowyx-ring-width`. Set them at the root or on any element. Without them everything looks as before.
- **Role Colours**: variables for the hover, press, border and text of every tone, for page surfaces, links, fields, the sidebar and code, each with a default made from the colours you have already.
- **Shape presets**: seven stylesheets in `glowyx-ui/themes/` that set density, corners, depth, fields, focus, text size and motion on a page or any part of it. `ThemeScope` and `ThemeProvider` turn them on by their props.
- **Type Variables**: a ladder of twelve sizes, the fifteen text styles, and `--glowyx-type-scale`, one factor that makes lists and all text from `textClasses` larger or smaller in a section. `tokens.json` has those that are a plain number or length.
- **Wireframe mode**: a `wireframe` class on the page, or on any part of it, draws everything in greys with square corners, in light and dark mode.

#### Forms and inputs

- **Autocomplete**: a text field that suggests while somebody types, can complete the word, and takes any text.
- **Button Group**: joins buttons, inputs and selects that act together into one shape, side by side or one below the other.
- **Character Count**: says how many characters or words are left in a field, and when it is too many.
- **Checkbox List**: a question with several answers, with select all, none of these, a limit and a search.
- **Choice Card**: radio buttons, checkboxes and switches as whole cards, with a title, a description, a price or a picture.
- **Choice Chips**: short options as chips to pick one or several, with counts, icons and a limit.
- **Code Field**: a field for JSON, CSS or a formula with line numbers, checks and tidy indents.
- **Color Picker**: chooses any colour with an area, sliders, text, swatches or from the screen, in a form field, a popup or straight on the page.
- **Color Swatch Picker**: picks one colour, or several, from swatches with names. ColorSwatch shows a single one.
- **Conditional Fields**: shows further questions when an answer asks for them, and neither checks nor sends them otherwise.
- **Copy Button**: copies text, or what a function fetches, and shows and says whether it worked.
- **Copy Field**: shows a link, a key or a command to take away, with buttons that copy it and show a secret.
- **Country Select**: picks a country by name in any language, by code or by an older name, and Currency Select does the same for currencies.
- **Currency Input**: takes an amount of money in the forms people write it, in any language, and keeps it as an exact decimal.
- **Email Field**: an e-mail input that notices a mistyped provider and offers the right one. `suggestEmail` is the logic alone.
- **Error Summary**: everything that is wrong with a form in one place, with a link to each field.
- **Expanding Button**: an icon button that opens to show its words when it matters.
- **Field Trigger**: the closed look of a select, for a popup of your own such as a table, a tree or a grid of pictures.
- **File Upload**: chooses files by button, drop or paste, checks them, and sends them with a form or uploads each with its progress.
- **Form Layout**: sections, columns and rows of buttons for long forms, with a mark for required or optional fields.
- **Icon Button**: a button and a toggle with only an icon, which always have a name, a tooltip and room for a badge.
- **Info Tip**: a small button beside a label, or a word in a sentence, that explains a term by mouse, finger and keys.
- **Inline Edit**: text that turns into a field where it stands, and saves or takes back the change.
- **Input Group**: one frame around an input with icons, text, buttons or a select at its sides.
- **Like Button**: a heart, star, bookmark or thumb with its count, which answers at once and can be taken back.
- **Listbox**: a list that is always open, to choose one or several from by mouse, finger and keys.
- **Masked Input**: shapes a number with a fixed pattern while people type it, such as an IBAN or a licence number.
- **Mention Text**: shows a stored text with its mentions as names, links or cards, on a server too.
- **Multi Select**: chooses several options from a list and shows them as chips in the field.
- **Native Select**: the browser's own select in our look, for phones, long lists and forms that work without a script.
- **Number Pad**: large number keys for an amount, a number or a code, at a till, on a tablet or a phone.
- **Number Scrub**: changes a number by dragging its label sideways, and Number Field Compact, a narrow number field for the side panel of an editor.
- **Opinion Scale**: asks for an opinion from 0 to 10, or in words from never to always.
- **OTP Field**: boxes for a one-time code that fill from a text message, a paste or typing.
- **Password Field**: a password input with a button that shows or hides what was typed.
- **Phone Input**: takes a phone number in any form people write it and stores it as one international number.
- **Preference Matrix**: a table of ticks or switches for settings with two sides, such as notifications by channel or rights by role, and a list where it has no room.
- **Question Flow**: asks one question at a time and chooses the next by the answer.
- **Range Filter**: from and to as two fields, a slider and bars that show how many results lie where.
- **Ranking List**: asks people to put options in order of importance, or to choose and rank their favourites.
- **Rating**: asks for a rating with stars, hearts or faces, and shows an average cut exactly where it is.
- **Resizable Textarea**: a text area with a handle that also works by finger and by keys, and with limits in lines.
- **Save Status**: a sign that a field or page saves itself, and `useAutosave`, which does the saving.
- **Search Field**: a search input with a clear button, a loading state and a shortcut to reach it.
- **Searchable Select**: a trigger, a search field and a footer for Combobox, for a select whose popup can be searched.
- **Segmented Control**: one choice out of a few that are all in view, such as day, week and month.
- **Settings List**: rows with a label at one side and a control at the other, for preferences and account pages.
- **Slider Scale**: marks with labels, a value bubble and a number field for Slider, which also gets sizes, tones, a fill from the middle and uneven steps.
- **Spam Trap**: keeps simple robots out of a form without a puzzle for people.
- **Split Button**: a main action with a second button that opens the other ways to do it, or that remembers the one you chose.
- **Tags Input**: turns typed or pasted words into tags, for labels, keywords and e-mail addresses.

#### Dates and times

- **Calendar**: a month to choose one day or several from, with limits, days that are taken and room for a price under each day.
- **Calendar Parts**: the months, the keys and the days that all calendars are made of, for one of your own.
- **Date Field**: a date typed part by part, in the order, digits and names of the reader's language.
- **Date Picker**: a date to type, or to choose from a calendar that opens below the field.
- **Date Presets**: ready periods such as the last 7 days, as a list or chips, worked out from today.
- **Date Range Field**: a start and an end typed into one frame, checked as one range, and filled by one paste.
- **Date Range Picker**: a first and a last day in one field, typed or chosen from two months and ready periods.
- **Date Strip**: one row of days to pick from, a page at a time, for phones and narrow places.
- **Local Time**: a moment as date and time where the reader is, a span, or the same moment in several cities.
- **Month Picker**: a month, a quarter or a year, or a span of them, typed or chosen from one small grid.
- **Opening Hours**: whether a place is open now, when that changes, and its hours of the week with the holidays.
- **Period Picker**: a report's period that moves with the day, such as the last 30 days, with what it is compared with.
- **Range Calendar**: a first and a last day chosen on one or more months, with a preview and limits on how long it may be.
- **Relative Time**: how long ago or how soon something is, in the reader's language, kept up to date by itself.
- **Time Field**: a time of day typed part by part, on a clock with AM and PM or to 24.
- **Time Picker**: a time to type or to pick, from a list of steps or from columns of hours and minutes.
- **Time Zone Select**: finds a time zone by city, country, short name or offset, and shows what time it is there.
- **Timer**: a stopwatch or a set time that runs down, which is still right after the computer slept.
- **Week Picker**: choose a whole week by any of its days, as an ISO week or as the days your readers call a week.
- **Wheel Picker**: columns that roll and snap to a value, with a date and a time ready made.
- **Year Calendar**: twelve small months at once, with days marked by kind, for holidays and leave.

#### Data display

- **Code Block**: shows code with colours, line numbers, marked lines and a copy button.
- **Command Snippet**: a command to copy, with tabs for npm, pnpm, yarn and bun that switch together on every page.
- **Comment**: one comment or a thread of them, with replies, editing and a box to answer.
- **Data Table Bulk Bar**: says how many table rows are selected, on every page, and holds what can be done with them.
- **Data Table Filters**: buttons or a panel to filter a table's columns, with counts, and the active filters as chips.
- **Data Table Pagination**: the line below a table with the rows shown, the rows selected, rows per page and the pages.
- **Data Table Toolbar**: the bar above a table, with a search, filters and buttons that fold into a menu.
- **Data Table Views**: named sets of filters, sorting and columns to come back to, as a row or a menu, with a mark on a view that was changed. useSavedViews keeps people's own on the device, and useStoredTable brings a table back as it was left.
- **Description List**: names and values of one thing, beside or under each other, by the room they have.
- **File Item**: a file with its kind, name, size and state, as a row, a tile or a chip.
- **File Type Icon**: a sheet, a tile or a line icon that shows what kind of file something is.
- **Icon Tile**: an icon on a tinted shape, for features, lists, cards and empty states.
- **Illustration**: the frame for a picture beside a message, with colours that follow the theme.
- **Indicator**: a number, a dot or a word on the corner of a button, an icon or an avatar, for what is new.
- **Item List**: rows with a picture or icon, a title, a line of detail and actions, for people, files, orders and messages.
- **Meter**: a thin bar for a level within known limits, such as disk space, a quota or a battery.
- **Poll**: a question with a few answers to choose from and what others chose.
- **Product Illustrations**: ten pictures that explain a feature, such as safety, teams, speed and reports.
- **QR Code**: draws a code for a link, a ticket or a login on a server too, with round shapes, a logo, an expired state, and downloads as SVG and PNG.
- **Reactions**: small reactions with counts below a message, a comment or a post, with a picker and the names of those who reacted.
- **Show More**: folds a long text or block after some lines and opens it with a button, which is only there when something is hidden.
- **Sortable List**: a list that people put in order by dragging, from a menu or with the keyboard, also across several lists.
- **Stat**: a figure with its name and its change, alone or side by side with others, with room for a small chart.
- **Status**: a dot or an icon with a word that says how something is, such as online, delayed or failed.
- **Success Illustrations**: nine pictures for done, sent, paid, welcome and other good moments.
- **Tag**: a small label for a topic or a person, alone or in a named group, that can be a link or be removed.
- **Timeline**: events in order along a line, upright or sideways, such as an order's journey, a history or a plan.
- **Virtual List**: shows thousands of rows, cards or groups smoothly by drawing only those near the view, and keeps your place when others arrive.

#### Media

- **Audio Player**: a finished player for a song, an episode or a voice message, as a row, a card, a bubble or a bar.
- **Avatar Extras**: Avatar in six sizes and as a square, a mark in its corner (AvatarMark), a name beside it (AvatarName), and the initials of any name (initialsOf).

  An `AvatarFallback` with an empty text, `""`, now draws a person. It was an empty circle.
- **Avatar Upload**: shows a profile picture and lets its owner choose, crop, replace or remove it, in a form or sent at once.
- **Browser Frame**: puts a page of yours in a plain browser or app window, live or as a picture.
- **Call Grid**: the people in a video call as tiles that keep their place, with the buttons for the microphone, the camera, the screen and hanging up.
- **Camera Capture**: takes a photo with the device's camera, with a guide to fit a face or a page in, a look at the result and another try. `useCamera` is the camera alone.
- **Device Frame**: puts a screen of yours in a plain drawn phone, tablet, laptop, monitor or watch.
- **Document Viewer**: shows the pages of a PDF or of scans to read, enlarge, turn and leaf through, and draws only those in view.
- **Figure**: a picture, chart or video with its caption and the credit it needs.
- **Image**: a picture that keeps its place while it loads and fails without a broken icon.
- **Image Compare**: two pictures of the same thing, with a line to drag between before and after.
- **Image Cropper**: lets people choose the part of a picture to keep, zoom, turn and mirror it, and makes a file of it.
- **Image Magnifier**: shows the detail under the pointer larger, in a lens, inside the picture or in a panel beside it.
- **Image Markup**: people draw arrows, boxes, text, numbers and black bars on a picture, and you get a file with them in its pixels.
- **Image Placeholder**: a calm stand-in where a picture is missing, still to come or not allowed.
- **Lightbox**: a page's pictures and videos, large and one after the other, with zoom, swiping, captions and thumbnails.
- **Media Player**: the parts of a video or audio player, to put together in your own order.
- **Media Player Options**: captions, settings, chapters, live, casting and picture in picture for a Media Player.
- **Photo Collage**: the photos of a post or a message as one tidy block, however many there are.
- **Transcript**: the words of a video or a recording, marked as they are said and pressed to go there.
- **Video Embed**: another site's video or map that loads only when somebody presses it.
- **Video Player**: a finished player for a film, with captions, chapters, settings and a place for what comes next.
- **Video Thumbnail**: the still of a video with its length, how much was watched, and a short preview.
- **Waveform**: draws how loud a recording is and goes to a place in it, and a voice while somebody speaks.

#### Navigation

- **App Shell**: the frame of an app, with header, sidebars, page and footer that know of each other's height.
- **Back to Top**: a button that shows up far down a long page or list and brings people, and the focus, back to its start.
- **Bottom Nav**: the three to five main places of an app at the bottom of a phone's screen, with badges and a raised button in the middle.
- **BreadcrumbsTrail and BreadcrumbsMenu**: breadcrumbs from a list that fold where there is no room, and a menu of the pages beside one.
- **Command**: a search field over a list of commands or pages, ranked as people type and worked from the keyboard.
- **Load More**: brings the next entries of a long list, by a button or as people come near its end, and keeps their place when older ones come in above.
- **Menubar**: a row of menus as a desktop program has it, with More for those without room.
- **Mobile Nav**: a website's navigation on a phone, with a menu button and a panel from the side, from below the header or over the whole screen, whose groups unfold in place or slide in.
- **Nav Levels**: a deep navigation that shows one level at a time and slides to the next, for sidebars, shops with many departments and popovers.
- **Nav List**: a vertical list of links for sidebars, settings and documentation, with groups, counts, nested branches and a form with icons only.
- **Nav Rail**: a slim column of icons with short names, with a second column for the chosen area, a drawer or a bar at the bottom on phones, and a strip of tools beside an editor.
- **Navbar**: the bar on top of a website or an app, with the brand, links that stay in the middle, search and actions, see-through over a picture or floating.
- **Page Dots**: small dots, a pill, thin lines or numbers that say which of a few slides or steps one is on, and lead to the others.
- **Page Header**: the top of a page or a section, with its title, a line about it, facts, actions and tabs, and a small bar that can stay in view.
- **Pager**: pages through a list from numbers alone, with the range, the page size and a short form for narrow places.
- **Previous and Next**: links at the end of an article to the one before and the one after.
- **Sidebar**: the side of an app, which folds away or to icons, can be resized and remembered, and is a drawer on phones.
- **Site Footer**: the end of a website, with groups of links that can fold on a phone, brand, small print and settings.
- **Skip Link**: lets people who use a keyboard jump past the navigation, straight to the page's content.
- **Stepper**: shows the steps of a task, what is done, where people are and what comes, and fits itself to the room it has.
- **Tab Nav**: links that look like tabs, for the pages of one thing or the sections of a long page, with counts and a menu for what has no room.
- **Table of Contents**: lists a page's headings beside the text, or in a bar above it on a phone, and marks the one being read.
- **Toolbar**: a row of tools with one Tab stop, for editors, tables and canvases, which can move what has no room into a menu.

#### Layout

- **Aspect Ratio**: holds the shape of a picture, a video or a map before it has loaded, with a ratio that can change with the width.
- **Container**: keeps a page's content at a readable width with room at the sides, and lets a picture or a band of colour go over them.
- **Grid**: puts things in equal columns, in columns of given widths, or in as many as fit.
- **Labelled Separator**: puts words into a Separator, such as "or" between two ways to sign in, and draws its line solid, dashed or fading.
- **Layout Item**: a child of a Stack or a grid that hugs its content, fills the space, keeps a size or is pinned to a corner.
- **List and Detail**: a list beside the entry that is chosen in it, which shows one at a time, with a way back, where there is no room for both.
- **Overflow List**: a row of tags, filters or actions that shows what fits and gathers the rest behind a number, a menu or a popover.
- **Resizable Panels**: panes beside or above each other whose borders are dragged or moved with the keys, in px, in shares or filling the rest.
- **Scroll Row**: a row of cards, filters or pictures that scrolls sideways, with arrows, snapping and fades.
- **ScrollFade**: a box that scrolls and fades its edges where there is more to see. ScrollArea can fade its edges too, and hide its scrollbar.
- **Split Layout**: a main part with a narrower one beside it, which goes below when the layout itself runs out of room.
- **Stack**: lines things up in a row or a column, with a gap, padding, alignment, wrapping, dividers and overlaps that can change with the width.
- **Sticky Bar**: keeps a bar in sight while people scroll, below or above the other bars, and lets it look different once it sticks.
- **Theme Provider**: remembers which mode, theme and settings a person chose, and with its script sets them before the first paint.
- **Theme Scope**: gives one part of a page its own theme, mode or density, and to the popups opened inside it too.

#### Overlays

- **Bottom Sheet**: a panel from the bottom that rests at several heights and follows the finger.
- **Confirm**: asks before something happens, with `await confirm(…)`, `await promptText(…)` or a ready `ConfirmDialog`.
- **Confirm Popover**: a small question right beside the button that was pressed, which waits for the answer's work and moves the focus on when the row has gone.
- **Dialog Host**: open any dialog from code with `openDialog`, and wait for its answer.
- **Dialog Layout**: sizes for Dialog and Alert Dialog, and a body that scrolls between a fixed head and foot.
- **Drawer Layout**: heads and feet that stay in view, sizes, floating and resizable drawers, and drawers that leave the page in use.
- **Hover Card**: details of a person or a thing beside its name, with buttons that work by mouse, touch and keyboard, loaded when somebody asks for them.
- **Responsive Dialog**: a dialog on wide screens that is a bottom sheet on phones, from one set of parts.
- **Speed Dial**: a floating button for the main action of a screen, or one that opens a few of them.

#### Feedback

- **Alert Actions**: buttons and a close button for Alert, which also gets a soft and a solid look and a small size.
- **Banner**: a message for the whole app or page, across its full width, which stays closed once somebody has closed it.
- **Callout**: a note, tip or warning that is part of the page, in six tones, four looks and three sizes.
- **Circular Progress**: shows how far something has got, as a ring with the number or an icon in it.
- **Connection Notice**: says that the connection is gone, when it tries again, and that it is back, as a pill, a bar or a toast.
- **Cookie Consent**: asks which cookies may be set, keeps the answer, holds back what needs one and lets people change it.
- **Empty State**: what stands in a list, table or page with nothing in it yet, and what to do about it.
- **Error Boundary**: keeps a crash in one part of a page from taking the rest with it, with a fallback for a page, a section or a line, and `useErrorBoundary` for errors of clicks and requests.
- **Feedback Prompt**: asks how something was with thumbs, faces or 0 to 10, and then why.
- **Floating Card**: a small card in a corner for news or a question, which waits for a quiet moment and leaves the page in use.
- **Inline Message**: one short line with a status icon beside what it is about, which screen readers can read as it changes.
- **Load State**: switches an area between loading, content, empty and failed, and says each outcome once.
- **Loading Overlay**: covers one part of a page while it works, and keeps clicks and keys out.
- **Permission Prompt and usePermission**: say why before the browser asks for a camera, a microphone, a location or notifications, and how to switch it on again after a no.
- **Presence**: whether somebody is online, away, busy or gone, on an avatar or in text, with a shape for each state.
- **Process Steps**: follow a job that runs in steps, such as a deploy or an import, with what is done, what runs and what failed.
- **Result**: says how something ended, on a page of its own, in a card or in a dialog.
- **Result Mark**: a large tick, cross or sign that draws itself for the end of a task.
- **Save Bar**: a bar that comes up while a form has changes, with Save and Discard, Ctrl+S, and a question before somebody leaves without saving.
- **Selection Bar**: appears when things are selected, says how many, and offers what to do with them.
- **Setup Checklist**: show the first things to do in a new account, with how far one has got.
- **Skeleton Layouts**: loading shapes for text, rows and cards, and SkeletonFit, which covers any content you already have.
- **Undo Toast**: does the thing at once and gives a few seconds to take it back, with `toastUndo` or, server and all, with `useUndoable`.

#### Charts

- **Area Chart**: parts of a whole over time, stacked, as shares or one in front of the other.
- **Bar List**: a ranked list with a bar behind each name, whose rows can be links or a filter.
- **Bar Race Chart**: a ranking that plays through time, with bars that grow and change places.
- **Box Plot**: compares how groups are spread, from rows or from numbers that a database has worked out.
- **Bump Chart**: how places in a ranking change over time, as lines or as ribbons.
- **Calendar Heatmap**: one shade for each day over weeks and months, for habits and activity.
- **Candlestick Chart**: the open, high, low and close of each period, as candles, as bars or as one line.
- **Cause Diagram**: a problem and its causes by group along one spine, and a list on a phone.
- **Chart Annotations**: targets, limits, shaded stretches, events, notes, averages and trends over a chart.
- **Chart Axis**: axes, gridlines and cursor lines for charts, with labels that never collide.
- **Chart Frame**: the base of the charts with axes, and the way to build your own, with ChartPlot and useChartFrame.
- **Chart Group**: ties several charts together, with one cursor, one range, one legend and one scale.
- **Chart Legend**: names the series of a chart and lets people hide or pick them, and a key for sizes.
- **Chart Panel**: the title, figure, actions and table around any chart, and what stands in its place while it loads, when there is nothing to show and when that failed.
- **Chart Player**: plays any chart through time, with a play button, a slider and the date.
- **Chart Selection Box**: draws a box over a chart that picks many points or bars at once, by mouse, by touch or by keys.
- **Chart Table**: the numbers of a chart as a table to sort, page and copy.
- **Chart Tooltip**: the values of the row one is on, sorted, summed, compared or held, in a card that stays inside the plot.
- **Chart Zoom**: look closer at a part of a chart by wheel, pinch, drag, buttons or keys.
- **Cohort Chart**: how many of each month's new customers are still there later, as a table of shades with an average that weighs each cohort by its size. `cohortSeries` turns the same data into curves for a Line Chart.
- **Commit Graph**: the history of a project as a list of changes, with its branches as lines beside it.
- **Control Chart**: a process against its usual limits, with what is out of the ordinary marked and named.
- **Density Chart**: smooth curves of how measured values are spread, or the exact share at or below each value.
- **Difference Chart**: two lines with the space between them coloured by which one is ahead.
- **Dot Map**: a light world of dots with your places marked on it and arcs between them, or one continent, or a quiet picture behind a heading. It loads no map from anywhere.
- **Dumbbell Chart**: two to four dots joined in each row, to show a gap or a change.
- **Editable Chart**: a line or bars whose values people set by dragging, with the keys or by typing.
- **Funnel Chart**: how many get through each step, and where the most are lost.
- **Heatmap**: a table of numbers as shades, to find busy and quiet spots at a glance.
- **Horizon Chart**: dozens of time series in thin rows, with high values folded into stronger layers.
- **Journey Map**: what someone does, thinks and feels on the way through a service, stage by stage.
- **Linear Gauge**: a reading on a straight scale with numbers, bands and a target, lying, standing or as a thermometer.
- **Liquid Gauge**: a vessel filled to its level, for a tank, a battery or a glass of water.
- **Live Chart**: a line that moves on by itself as new measurements arrive, and can be held.
- **Lollipop Chart**: values as dots on thin stems, or as dots alone, for rankings of many rows.
- **Mirror Bar Chart**: two sides that grow out from a shared middle, for age groups or money in and out.
- **Pareto Chart**: sorted bars with a line of what they make up together, to find the few causes that matter.
- **Pie Chart**: two to six parts of a whole as slices, each with its name beside it.
- **Progress Ring**: one to four goals as rings that close, and go round again past 100%.
- **Range Area Chart**: a low and a high for each moment, such as temperatures or a forecast that opens like a fan.
- **Range Bar Chart**: bars that float between a start and an end, such as pay bands, shifts or the coldest and the warmest of a month.
- **Ridgeline Chart**: many curves on one axis, one row for each group, that may overlap.
- **Sequence Diagram**: who sends what to whom, in order, and a numbered list on a phone.
- **Small Multiples**: the same small chart once for each group, on shared axes, for honest comparison.
- **Stacked Bar Chart**: bars built from parts, as sums, as shares, around a neutral middle, or several stacks side by side.
- **Tile Map**: a country or a town as tiles of one size, each shaded by its number or its kind, so that small places count as much as large ones.
- **Timeline Chart**: what each machine, person or place was doing when, as spans and moments in lanes.
- **Tornado Chart**: shows which assumption matters most, by the results of a low and a high guess.
- **Trace Chart**: nested steps of a request or a run on one time axis, to find where the time went.
- **Violin Chart**: the whole shape of each group's values, with its median and middle half.
- **Waffle Chart**: parts of a whole as squares, circles or icons that people can count, out of a hundred or of any number of things.
- **Waterfall Chart**: explains how a starting value becomes an end value, step by step.

#### Text effects

- **Blur Text**: it brings a line of text into focus word by word, as its two colours of light draw together.
- **Count Up**: a number that counts up when it is first seen, each digit cooling to the text colour as it settles.
- **Rotating Text**: it shows one word at a time in the same place, for the end of a headline.
- **Scramble Text**: text that comes through as static and resolves into words, for a headline or a short status that changes.
- **Shimmer Text**: muted text with a light that crosses it, rests, and crosses again.
- **Split Text**: it lights a text up letter by letter or word by word, and lets it cool into its own colour.
- **Text Highlight**: runs a marker over key words when the reader reaches them.
- **Typewriter**: types a text letter by letter, each one still lit as it lands, or types several texts in turn.

#### Background effects

- **Beams**: three beams of light that hang above a section and swing slowly across it.
- **Grid Pattern**: a sheet of dots or lines behind a section, lit from behind by a passing light.
- **Particles**: dust in a beam of light, whose specks glow as the light passes over them and then cool.
- **Seeded Art**: a small picture made from a name, for covers and avatars that have none.
- **Waves**: three slow swells of light along the bottom of a section, behind its content.

#### Interactive effects

- **Animated List**: its items arrive one by one, each lit from behind, and the others make room for one added later.
- **Auto Height**: a box that grows and shrinks smoothly when what is in it changes.
- **Beam Connector**: lines between any elements, with light that runs along them.
- **Border Beam**: a light that travels around the edge of a card or button at an even pace.
- **Click Burst**: a small burst of light from the point people click.
- **Dock**: a bar of icon links or buttons that grow under the pointer, each with its name in a label.
- **Expanding Card**: a card that grows into a full view of itself and back, with its picture travelling along.
- **Expanding Panels**: a row of panels in which the chosen one grows and the others make room.
- **Flip Card**: a card with two sides that turns over when it is asked to.
- **Glow Border**: a line of coloured light all the way round an element, still, breathing, turning or following the pointer.
- **Hover Fill**: colour that floods a button, link or row from where the pointer comes in.
- **Hover Highlight**: a soft pane that glides to the item under the pointer or the focus.
- **Hover Reveal**: a picture or card that uncovers more when it is pointed at, gets the focus or is tapped.
- **Hover Swap**: button words that roll over to a second line on hover or focus.
- **Image Trail**: pictures that appear along the pointer's way and fade behind it.
- **Magnetic**: makes a button lean towards the pointer, with a little light on that side.
- **Marquee**: a row or a column of logos, quotes or links that scrolls without end, stops for the pointer and the keyboard, and can be paused and scrolled by hand.
- **Orbit**: icons, pictures or links that circle round something in the middle, on one ring or several.
- **Press Ripple**: a soft wave of light from the point where something is pressed.
- **Pulse Ring**: rings that spread from a small thing people should notice, three times or for as long as it lasts.
- **Scroll Scene**: holds a stage on the screen while scrolling moves what is on it.
- **Spotlight Card**: a card with colour hidden in it, which the pointer lights up.
- **Tilt Card**: a card that turns towards the pointer while a blade of light slides through it.

#### Animated icons

- **Animated Health Icons**: heartbeat, medicine, sport and food for clinics and fitness, which move when the button or link around them is hovered.
- **Animated Icon**: draws an icon from plain data and moves its parts when the button around it is hovered or focused.
- **Animated Weather Icons**: sun, moon, cloud, rain, snow, storm, wind and more, which move when the button or tile around them is hovered.
- **Chevron Toggle Icon**: a chevron that shows whether something is open or closed.
- **Copy Check Icon**: a copy symbol that turns into a tick once something is copied.
- **Favourite Icons**: a heart, a star, a bookmark, a thumb and a pin that fill when they are chosen.
- **Icon Swap**: changes one icon for another with a short movement, whatever the icons are.
- **Layout Toggle Icons**: symbols for a sidebar, full screen, list or grid, row density and wrapped lines that turn from one state into the other.
- **Menu Close Icon**: menu lines that turn into a cross, an arrow or a chevron when the menu opens.
- **Open Close Icons**: a lock, a folder, a letter, a box, a book, a link, a plug and a phone, each in both of its states.
- **Play Pause Icon**: a play triangle that turns into two pause bars or a stop square, with a ring for the time played.
- **Plus Toggle Icon**: a plus that turns into a minus, a cross or a tick.
- **Repeat Mode Icon**: arrows that show whether a player repeats nothing, the whole list or one song, and a shuffle icon that goes with them.
- **Search Close Icon**: a magnifier that turns into a cross or an arrow back while a search is open.
- **Send Stop Icon**: a send arrow that turns into a stop square while an answer is written.
- **Slash Toggle Icons**: an eye, a microphone, a camera, a bell and four more that are struck through when off.
- **Task Status Icon**: one icon that goes from waiting to working to done or failed.
- **Theme Icon**: a sun that turns into a moon with the theme, without a flash on loading.
- **Transfer Progress Icon**: a download or upload arrow that turns into a ring that fills, and ends in a tick.
- **Volume Icon**: a speaker whose waves or bars follow the volume, with a cross when it is muted.

#### Chat and AI

- **Agent Plan**: shows the tasks an agent means to do, ticked off as it goes, for people to check or change.
- **Conversation List**: past chats by day, to open, search, rename, pin and delete.
- **Conversation Marker**: marks a new day, unread messages, a change of model or a point to go back to between the messages of a chat.
- **Generated Image**: keeps the place of a picture that a model is making, shows rough versions, and lets people choose one of several.
- **Link Guard**: shows where a link in an answer really leads, before people leave your site.
- **Mask Painter**: people paint over the part of a picture that a model should make anew, and you get the mask in the picture's own size.
- **Message**: one turn of a chat, with who said it, what they said, and what can be done with it.
- **Message Editor**: edits a sent prompt in its place, and says what sending it again will do.
- **Microphone Picker**: choose a microphone or a speaker by its name, and see whether it hears you.
- **Model Mark**: a neutral mark for a model or its maker, drawn from its name.
- **Model Settings**: sets how a model answers, such as its randomness and length, and shows what is untouched.
- **Prompt Commands**: a list that opens as people type / or @ in a prompt, for commands, people and files.
- **Prompt Input**: the box people write to an assistant in, with room for files, tools and Send.
- **Prompt Queue**: prompts written while the assistant is busy wait in a strip above the box, to reorder, edit or send now.
- **Prompt Template**: a ready-made prompt with gaps to fill in, so that people needn't start from an empty box.
- **Response Comparison**: two or more answers to one prompt side by side, to read together and choose the better.
- **Tool Approval**: asks a person before the assistant does something, shows exactly what it will do, and keeps a receipt of the answer.
- **Tool Picker**: switches on what an assistant may use in a chat, such as search, files and connected apps.
- **Voice Input**: a microphone button for a prompt that shows that you are heard and gives text or sound, and useBrowserDictation, which turns speech into text in the browser.
- **Voice Orb**: shows whether a voice assistant listens, thinks or speaks, and moves with the sound.
- **Voice Picker**: hear voices and choose one, from your own service or from the reader's device.
- **Workflow Node**: one step of a workflow, with its name, its state and the points where others join on.

#### Commerce

- **Add to Cart Button**: puts something in the cart once however often it is pressed, says how it went, and knows sold-out goods, missing sizes and quantities.
- **Add-on Picker**: extras for a dish or a product within limits, each with its price, some of them free.
- **Address Display**: writes a postal address in the order its country uses, as text, on one line or as a card to choose.
- **App Store Button**: a neutral button to your app for a phone or a computer, with a QR code if you like.
- **Cart Button**: opens the cart from anywhere and shows how many items are in it and what they come to.
- **Cart Line**: one thing in a cart or an order, with its picture, choices, quantity and price, and an Undo in its place when it is taken out.
- **Checkout Section**: the steps of a checkout, each open to fill in and then folded to what was entered, with a button to change it.
- **Coupon Field**: takes a discount code, checks it with your server, says why one is refused, and lists the codes that count with what each saves.
- **Delivery Tracker**: shows how far a parcel has come, when it arrives, every scan and what went wrong.
- **Free Shipping Meter**: shows how much is missing until free delivery, a gift or a lower price.
- **Gift Options**: makes an order or one thing in it a gift, with wrapping, a message on a card and no prices in the parcel.
- **Order Card**: one past order in a list, with its state as the headline, its goods, and what can be done.
- **Order Summary**: what an order costs, row by row, as a card, a plain list or a receipt, and as a bar with the total on a phone.
- **Pay Button**: the last button of a checkout, which says the sum, pays only once and tells a refused payment from an unclear one.
- **Payment Card**: draws a saved bank card with its last four digits, name and date, says when it has expired, and can turn to its back.
- **Payment Field Frame**: the label, border, states and messages around the card fields of your payment provider, and the current theme as plain values for its style options.
- **Payment Mark**: a small neutral mark for each way to pay, and a box of the same size for an official one of yours.
- **Pickup Picker**: finds a shop or a parcel station near by, with its distance, its opening hours and whether what is bought is there. It takes a map of your own.
- **Price**: shows an amount in any currency, reduced, from, as a range, per month or per kilogram, and says it right to screen readers.
- **Price Tiers**: shows how the price falls with the number, which step a quantity is in and what it comes to.
- **Product Card**: one product in a list, with its picture, name, price and buttons, and one link that covers all of it.
- **Quantity Stepper**: changes how many of something are wanted, with a bin at one, an Add button at zero and units such as kilograms.
- **Rating Summary**: the average of all reviews, how their stars are spread, and rows that filter them.
- **Returns Picker**: what goes back from an order, how many, why, and what comes back for it.
- **Review Card**: one customer's review with stars, text, pictures, a helpful vote and the shop's reply, and Review List for many of them.
- **Seat Picker**: chooses seats on the plan of a hall, a bus or a plane, by hand or the best ones that are free.
- **Sticky Buy Bar**: keeps the buy button at hand once the main one has scrolled out of sight.
- **Stock Status**: says whether something can be bought, from a state or from the number in stock.
- **Subscription Options**: chooses between buying once and getting it regularly, with how often, what it saves and how it ends.
- **Variant Matrix**: orders many variants of a product at once, with sizes across, colours down and a number in each cell.
- **Variant Picker**: chooses colour, size and other options of a product, says what is sold out or was never made, and moves the other options when a pair doesn't exist.
- **Wishlist Button**: saves a product for later with one press, to one list or to one of several.

#### Themes

- **Frosted surfaces**: twelve see-through surfaces as classes, on which words stay readable.
- **Gradients**: seventy-two ready gradients as classes, each with the text colour that reads on it.
- **Lines and edges**: fourteen edges for boxes and six dividers as classes.
- **Shadows**: forty-eight ready shadows as classes, in eight characters and six heights.

#### Typography

- **Drop Cap**: a large first letter over several lines at the start of an article, drawn by CSS alone.
- **Fit Text**: sizes a headline, a name or a figure so that it just fills its width or its box, and wraps what is too long.
- **Inline List**: names or facts in one line, joined as the language does it, with "and 3 more" for a long one.
- **Link**: a text link for sentences, lists and headings, which marks other sites and says when it opens a new tab.
- **Link Overlay**: makes a whole card or row open one link that keeps its short name, while the other links and buttons in it go on working.
- **List**: bulleted, numbered, ticked and icon lists for text, whose marks line up at any length and in every direction of writing.
- **Number Text**: writes numbers, percentages, units and file sizes as the reader's language does.
- **Pull Quote**: lifts a sentence out of an article and shows it large beside the text, without reading it out twice.
- **Search Highlight**: marks the words somebody searched for in a text, in any case and with accents or without, and can show just the place around the first of them. Mark alone marks any words.
- **Sidenote**: puts notes, pictures and asides in the margin beside the line they belong to, and under that line where there is no margin.
- **Truncate**: shortens a name, path or code to one line, with the dots at its end, in its middle or at its start, and shows all of it in a tooltip where something is cut.

#### Hooks

- **useAddressState**: keeps filters, sorting, a tab and a page in the address, so that Back, a reload and a copied link find them again.
- **useAnnounce**: says a short message to screen readers, politely and without repeating itself.
- **useAsyncAction**: runs something that takes time, with its state, its error and no double sending.
- **useAsyncOptions**: loads the options of a list while somebody types, page by page, with late answers left out and earlier ones kept.
- **useAudioLevel**: measures how loud a microphone or a player is, for a level bar or a drawing of a voice.
- **useAutoAdvance**: moves through a few panels by itself, and stops the moment somebody takes over.
- **useBreakpoint**: tells which of Tailwind's widths the window has reached, or picks a value by width.
- **useChartSize**: the size of a chart's plot in pixels, for a chart of your own that can't be drawn in percent.
- **useClickOutside**: tells when somebody presses outside an element, but not when they scroll or select text.
- **useConfirmPress**: one press arms a button and a second one confirms, for what must not happen by accident.
- **useConnection**: tells whether requests really get through, not only what the browser believes.
- **useControllableState**: state that a component keeps itself, or leaves to its owner.
- **useCopy**: copies text and tells for two seconds whether it worked.
- **useDataTable**: holds a table's search, filters, sort, page, selection and columns, and works out which rows to draw, in the browser or with a server.
- **useDateSegments**: the engine behind Date Field and Time Field, for a field of parts in a frame of your own.
- **useDateSettings and DateSettingsProvider**: set the language, the time zone, the first day of the week and the clock once for every date piece inside.
- **useDeadline**: counts down to a moment in time, and is right even after the computer has slept.
- **useDebouncedCallback**: waits for a pause before it calls your function, and cleans up after itself.
- **useDebouncedValue**: a value that follows another once it has been quiet for a while.
- **useDismissed**: remembers that somebody closed a thing, such as a banner, and when it may come back.
- **useDocumentOrder**: numbers notes, figures and other things by their place in the page, on the server too.
- **useDocumentTitle**: sets the tab's title while the page is open, for a number that changes or a call that comes in.
- **useDraft**: keeps a half-filled form on the device and offers it back after a reload.
- **useDragGesture**: follows a drag by mouse, pen or finger without stealing the page's scrolling.
- **useDragOrder**: puts items in another order, in one list or between several, by mouse, by touch, with the keys or from a menu. moveItem applies a move to an array.
- **useEdgeInset**: lets bars that are fixed to an edge make room for each other and for what has focus.
- **useElapsed**: counts the time since a moment, once a second, and stops when the work does.
- **useElementSize**: the width and height of an element, as they change.
- **useEnterExit**: keeps an element on the page until its way out has been drawn, then removes it.
- **useEventListener**: listens to the window, the document or an element, with the right type for the event.
- **useFavicon**: puts a dot, a number or progress on the icon in the browser's tab.
- **useFieldGroup**: makes a control of several inputs, such as day, month and year, one control for Field, Form and a plain form.
- **useFileDrop**: takes files that people drop on an element or paste, tells apart those that don't fit, and keeps a drop beside it from leaving the page.
- **useFitScale**: gives the factor that fits a screen of a fixed width into the room it has.
- **useFocusTrap**: keeps focus in a part of the page and gives it back afterwards.
- **useFocusWithin**: tells whether the focus is anywhere inside an element, and when it has truly left.
- **useFormSubmit**: sends a form once, however often it is pressed, and sorts the reply into field errors, a message and a time to try again.
- **useFullscreen**: shows one element over the whole screen, and says when that begins and ends.
- **useGridCells**: makes one Tab stop of a grid, moves between its cells with the arrow keys, and marks a range of them by mouse, touch and keyboard.
- **useHash**: the part of the address after #, to open a tab or an answer from a link.
- **useHeldKey**: tells whether a key such as Shift or Alt is held down, and never gets stuck.
- **useHotkey**: runs something on a keyboard shortcut or a sequence of keys, on every keyboard layout.
- **useHydrated**: tells whether React has taken over the page, for what only a browser knows.
- **useIconMotion**: plays the movement of an icon's parts when the button around it is hovered or focused.
- **useIdle**: tells when nobody has touched the page for a while, in any of its tabs, also after the computer slept.
- **useImageColors**: finds the main colours of a picture, and tones of them that a card's text can be read on.
- **useImageStatus**: says whether a picture is loading, loaded or broken, also when it was faster than React.
- **useInputKind**: tells whether somebody is using the keyboard, a mouse, a pen or a finger just now.
- **useInterval**: repeats something at a steady pace, and rests when you want it to.
- **useIsCut**: tells whether a text is cut off by its box, for a tooltip or a button that shows only when there is more to read.
- **useIsomorphicLayoutEffect**: a layout effect that doesn't warn when a server renders it on React 18.
- **useKeyboardInset**: says how much of the page a phone's keyboard covers, so that a bar can stay above it.
- **useLayoutMotion**: elements glide from where they were to where a render puts them.
- **useLeaveGuard**: asks before unsaved work is lost by a link, the back button or a closed tab.
- **useLongPress**: notices when somebody holds an element down, without a stray click after it.
- **useMediaQuery**: tells whether a CSS media query matches, and follows it while it changes.
- **useMediaState**: follows a video or audio element, so that controls of your own always show what it does.
- **useMergedRefs**: gives one element to several refs, with clean-ups on React 18 too.
- **useMoney and MoneyProvider**: set the currency, the language and the tax once for every price inside.
- **useMotionScope**: tells what moves on a page whether somebody has paused it, so that one button can stop everything.
- **useNow and useToday**: the current time and the current day, brought up to date only as often as needed.
- **useObjectUrl**: gives a chosen file an address to show it by, and frees it when it is done with.
- **useOptimisticValue**: shows a change at once, sends only the last one, and goes back when saving fails.
- **useOverflowItems**: finds out how many items of a row fit, so that the rest can go into a menu.
- **usePanZoom**: moves and enlarges what is in a frame by pointer, wheel, pinch and keys.
- **usePasskey**: signs in with a passkey or makes one, and turns failures into plain reasons.
- **usePointerDrag**: follows a finger, pen or mouse over an area, as fractions of its size.
- **usePrevious**: the value a prop or state had before its last change.
- **usePrint**: prints one part of the page as it looks, without the rest.
- **useRecords**: changes a list at once, sends each change, puts it back when that fails, and undoes it.
- **useRemembered**: remembers a small choice, such as the width of a panel, over visits and in other tabs.
- **useResend**: lets people ask for a mail or a code again, with a wait that survives a reload.
- **useResizeHandle**: makes a separator that people drag, or move with the keys, to change a size.
- **useResizeObserver**: runs a function when an element changes its size, without rendering.
- **useRovingFocus**: makes a group of controls one tab stop, with the arrow keys to move inside it.
- **useScrollLock**: keeps the page behind from scrolling, without a jump, until the last one lets go.
- **useScrollProgress**: calls you with a number from 0 to 1 as an element travels through the view.
- **useScrollRestore**: brings a scrolling area back to where it was when people return to a page.
- **useScrollSpy**: tells which section of a page the reader is in, for links that follow along.
- **useScrollState**: tells whether the page or an area is at its start or end, and which way it moves.
- **useSectionPointer**: tells a background where the pointer is in the section it lies behind.
- **useSmoothText**: draws an answer that arrives in lumps at an even pace, and never far behind.
- **useSound**: plays a short sound for an event, once people have allowed it with a press.
- **useStableCallback**: a function that keeps its identity and still sees the newest props and state.
- **useSteadyPending**: turns a loading flag into one that never flickers.
- **useSteps**: keeps the place in a list of steps: where people are, what is done and where they may go.
- **useStepUp**: runs a sensitive action, asks who is there when the server wants to know, and then goes on where it was.
- **useStickToBottom**: keeps a chat, a log or a terminal at its end while it grows, until the reader scrolls away.
- **useTargetRect**: follows where an element is on screen, for tours, hints and anything drawn over a page, also when it mounts late or moves.
- **useTextFit**: finds the largest font size at which a text still fits its box, and keeps it right as either changes.
- **useTextFormat**: formats a text while people type it, such as a number in groups of four, and keeps the caret in its place.
- **useThemeReveal**: lets a new theme spread over the page from the button that chose it.
- **useThrottledCallback**: calls your function at most once in a while, or once a frame, however often it fires.
- **useTimeout**: runs something once after a while, unless the component goes away first.
- **useToggle**: on and off, or the next of a few values, with functions safe to hand to onClick.
- **useTree**: holds what is open, chosen, ticked and in focus in a tree that you draw yourself, with all its keys and children that load on opening.
- **useUndo**: state with undo and redo, in steps that a person would call one step.
- **useVirtualRows**: draws only the rows of a long list or table that are near the view, with rows of any height, and keeps your place when others arrive above.
- **useVoiceRecorder**: records the microphone and hands over the sound, with a reason for every failure.
- **useWakeLock**: keeps the screen from going dark while somebody cooks, presents or scans, also after a look at another app.
- **useWhyRender**: writes to the console which prop or state made a component render, in development.
- **useWindowSize**: the width and height of the window, at most once a frame.

#### Functions and helpers

- **answerCalls**: the worker's side of a heavy sum, which takes a call, does the work and sends the answer, the progress or the error.
- **Audio Peaks**: turns a recording into the few hundred heights that a waveform draws.
- **Availability Utils**: weekly hours as data, with functions that say whether it is open, which times are free and which suit the most people.
- **Chip Styles**: the classes of the small removable boxes that show chosen values in a field.
- **Choice Styles**: the classes of a card, a pill or a row that a person picks as a whole.
- **Color Math**: functions that read, write, convert, compare and name colours in hex, RGB, HSL, HSV and OKLCH.
- **Colour Scales**: twenty-four families of colour in twelve steps with a job each, by day and by night, in `glowyx-ui/colors.css` or a file for each family.
- **Complete Markdown**: closes what a text that is still arriving has left open, and cuts it into pieces to draw one by one.
- **Contrast Check**: `checkPair` measures two colours by WCAG and by APCA, and `checkTheme` a whole theme.
- **controlLimits and controlSignals**: the usual limits of a process and its values out of the ordinary, for a server too.
- **Count Text**: tells how long a text is as people see it, for a limit that a page and a server check alike.
- **createPartContext**: makes the context of a component with parts, with a clear error when a part stands alone.
- **Cron**: functions that check a cron schedule, say it in words and list its next runs in a time zone.
- **Date Periods**: functions that work out periods such as the last 7 days or this quarter, and the period to compare them with.
- **Decimal Text**: reads and writes amounts and other decimal numbers in any locale, without rounding errors.
- **Diff Lines**: `diffLines` compares two texts line by line and marks the words that changed, `diffWords` compares two versions of one line, and `parsePatch` reads what `git diff` prints into the same shape.
- **Download File**: `downloadFile` saves text, data as JSON or a picture as a file, under a name that every system takes.
- **Duration Format**: functions that write a length of time in words, short units or as a clock, and read what people type.
- **Event Layout**: functions that place the events of a calendar, side by side in a day and in lanes over a week.
- **Field Variants**: `variant` gives Input, Textarea, SelectTrigger, ComboboxInput and NumberField a border, a soft fill or no box until they have the focus, and `FieldVariantProvider` sets it for a whole form.
- **File Kind**: `fileKind` tells from a file's type and name what kind of file it is, such as a picture, a sheet or a PDF.
- **File Rules**: `checkFiles` and `acceptsFile` check chosen and dropped files against type, size and number, and say what is wrong with each.
- **File Size**: `formatBytes` writes a number of bytes the way people read it, "248 kB" or "1.2 MB", in any language.
- **Find Text**: finds words in a text in any case, with or without accents, and gives the places to mark.
- **Font Fallbacks**: stand-in fonts in the size of each web font, so that text does not jump when the font arrives.
- **Font List**: the fonts and pairings of this library as data, for font pickers and samples.
- **Form Data**: `readFormData` turns a sent form into nested values, and `errorsFromIssues` turns what a schema says about them into errors for `Form`.
- **Form Value**: connects a control you draw yourself, such as a rating, to its label, its form and its validation.
- **Format Usage**: `formatTokens`, `formatElapsed` and `formatCost` write token counts, durations and small amounts of money short and readable, in any language.
- **Highlight Code**: `highlightCode` splits code in ten common languages into coloured pieces, on a server or in a browser.
- **Image Export**: cuts, turns, shrinks and colours a picture in the browser and gives back a file.
- **Image Marks**: draws stored arrows, boxes, words and black bars over a picture, and the same into a file.
- **Language Styles**: `glowyx-ui/language-styles.css` gives Arabic, Hindi, Thai, Chinese, Japanese and other scripts the line height, line breaks, letter spacing, emphasis and digits that suit them, by `lang` alone, and two functions tell scripts the same.
- **Media Time**: functions that write a length of time as a clock, in words and as an ISO duration, and read a clock back.
- **Money**: exact sums, splits, percentages, tax and formats for amounts in any currency.
- **Near Control**: CSS that lets a text answer hover and focus anywhere on the link or button around it.
- **Option Tree**: walks, searches and ticks options within options, the logic behind choices in a tree.
- **Path Pulse**: light that travels along drawn lines, moved by transform alone.
- **PDF Source**: opens a PDF with the pdf.js your app already has, and gives its pages, words and table of contents to a document viewer.
- **Phone Number**: reads a phone number in any form people write it, checks its length, and writes it in groups.
- **QR Encode**: `encodeQr` turns a text into the squares of a QR code, on a server too, for a drawing of your own.
- **Query Conditions**: one shape for filters and rules, with functions that test a record against them, say them in a sentence and write them as text for an address.
- **Read Spam Trap**: judges on the server whether a form with a Spam Trap was sent by a person.
- **Recurrence**: reads, writes, words and unrolls repeat rules such as "every 2 weeks on Monday", right on days the clocks change.
- **Region Data**: gives the codes of countries and currencies, with their names in any language the browser knows.
- **Relative Format**: functions that say "3 hours ago", "yesterday" or "Today" in any language, and group a list by day.
- **Retry**: tries something again after growing pauses, on a server or in the browser, and stops when it is told to.
- **Run Status**: the states of an answer, a tool or a run, each with an icon and a word.
- **Safe URL**: tells whether an address that a model or a stranger wrote may become a link or a picture.
- **safeReturnPath and withReturnPath**: bring people back to the page they came from after signing in, and never to another site.
- **Scroll Box**: a box for wide or long content, such as code, that the keyboard can reach and scroll while something in it is hidden.
- **Scroll Range**: turns the place of an element in the view into a number from 0 to 1, and finds the box it scrolls in.
- **scrollToElement**: scrolls to an element, below sticky bars, and tells when it has arrived.
- **State Icon**: the shared root of icons that turn from one state into another, for drawing one of your own.
- **Submit Key**: tells an Enter that sends a message from one that confirms a word or makes a new line.
- **System Fonts**: thirteen font stacks from what devices already have, as classes in `glowyx-ui/system-fonts.css` and as strings, so that nothing has to be downloaded.
- **tabbableIn and isFocusable**: they find what Tab reaches inside an element, and whether something can take the focus.
- **Table Address**: `tableToSearch` writes a table's filters, sort, page and columns into a short web address, and `tableFromSearch` reads it back in a browser or on a server, checked against your columns.
- **Table File**: `toCsv`, `toTsv`, `parseCsv` and `parseTsv` write and read tables as text, with formulas in people's own text made harmless, and `downloadText` saves a text as a file.
- **Table Model**: the types of a table's columns and state, and functions that sort, filter, search and page its rows, on a server or in the browser.
- **Text Copies**: gives an effect with loose letters one copy to be read aloud and another to move.
- **Text Hue**: gives a topic or a person one of eight colours, always the same one, with text that can be read on it in every theme.
- **Text Mask**: fits typed text into a pattern, such as an IBAN in groups of four, and keeps the caret in place.
- **Text Rects**: measures where each line, word or letter of a text stands, without changing the page.
- **Theme Settings**: `themeClasses` turns the choices of a look into classes, and `themeSettings` lists them for a menu.
- **Tidy Text**: puts the right quotes, apostrophes, dashes and no-break spaces into text you write, in 15 languages.
- **Time Zone**: functions that turn a wall-clock time in a time zone into a moment and back, also on the days the clocks change.
- **Token Source**: `tokenNames`, the names of all variables, with their type `TokenName`, and `tokens.json` for design tools.
- **Trace Tree**: turns the loose steps of a run into a tree, with each step's own time, the gaps and the path that decided the length.
- **Tree Data**: builds a tree from rows with a parent or from file paths, lists what is open in it, and moves a node, on a server or in the browser.
- **Type Classes**: `textClasses` gives any element the text styles and tones that the text components use.
- **Type Scale**: five ready sets of text sizes, line heights and spacing in `glowyx-ui/type-scale.css`, and functions that make one from a base size and a ratio.
- **Variant Options**: works out which options of a product exist, are in stock and go together.
- **WebVTT**: reads a caption file into cues, for transcripts, chapters and the preview pictures of a video.
- **Workflow Graph**: puts the steps of a workflow in order, draws the path of a joint between two of them, and finds the step an arrow key goes to.

### Changes and fixes

- **Bar Chart**: write values on the bars, single one out, set each against a goal or an earlier value, pick one, and place bars by date.
- **Donut Chart**: half rings, thin and thick ones, round ends, patterns, three sizes, a legend to pick from, and content of your own in the middle.
- **Line Chart**: axes of times and powers, steps, forecasts, zones, joined gaps, muted lines, change since a start, and names at the ends.
- **Popover**: an arrow, five widths, content that goes to the edge, a header with a close button, and a body that scrolls between a header and a footer that stay.
- **Sparkline**: steps, bars, wins and losses, a normal range, a target, a shared scale, sizes, and a name written from its data.
- **Spinner**: four more looks, sizes from 12 to 64 px, a delay, a speed and a `decorative` prop. Without them it is what it was.
- **Table**: three sizes, lines between all cells or none, stripes, a card around it, a header that stays in sight, columns pinned to a side, cells for figures and rows with a tone.
- **Tabs**: a line, ghost and enclosed look, three sizes, arrows or a menu when the tabs don't fit, whose code is loaded only then, `TabsIndicator`, which lets the mark glide, and `TabsCount`. A tab selected from outside now scrolls into its row.
- **Toast**: a progress bar (`toastProgress`), pictures, a second button, a line that shows the time left, toasts filled with their colour, and a pile in place of a list.
- **Tooltip**: an arrow, a shortcut, a title over a second line, a lighter surface, and `DisabledReason`, which says why a button is disabled.
- **useInView**: it can stop after the first time (`once`), wait for a share of the element (`amount`), measure against a scrolling box (`root`), start as seen (`initial`) and call you (`onInViewChange`).
- `Combobox` now takes the option that has just come first also when Enter follows the last letter without a pause, as in a test that types. Before, "Kansas" could give "Arkansas" there.
- With a card, a field or a label on the page, Chrome looked at the whole page again whenever an inline style changed, so on a phone what was dragged or counted up moved in jerks. It now looks at that element alone.
- `NumberField` and `Slider` now show a `value` that comes after the first render. Before, one that was `undefined` at first was ignored from then on.
- The docs and the copy registry have an address of their own: https://glowyx-ui.com. The old github.io links lead there.
- Light, dark, wireframe and any theme now nest in any order: a `light` class inside a dark part gives the light colours again. Without such a class nothing changes.

## 0.1.0

Glowyx UI is a free React component library under the MIT licence. This first release has 46 components, from buttons, form controls and dialogs to charts and animated effects.

```bash
npm install glowyx-ui
```

[Getting started](https://chrisholloway5.github.io/glowyx-ui/docs/getting-started/) says which stylesheet to import. [Components](https://chrisholloway5.github.io/glowyx-ui/docs/components/) has a page for each one, with a live preview, its code and its props.

- **Two ways to use them.** Install the package, or copy a component's source into a Tailwind CSS v4 project with the shadcn CLI. Both come from the same code.
- **With or without Tailwind CSS.** Import `glowyx-ui/theme.css` into a Tailwind CSS v4 app, or the ready-made `glowyx-ui/styles.css` into an app without Tailwind. The ready-made one leaves your own styles alone.
- **Yours to theme.** Colours and corners are CSS variables, for light and dark mode. They have shadcn/ui's names, so in a shadcn/ui project the components take the colours you have. Some parts have [other names than shadcn/ui's](https://chrisholloway5.github.io/glowyx-ui/docs/getting-started/#coming-from-shadcn-ui).
- **Accessible.** The interactive parts are built on [Base UI](https://base-ui.com), which handles keys, focus and screen readers. All components but the two effects are tested with axe, and the theme's text has a contrast of at least 4.5:1.
- **Ready for server rendering.** They work in the Next.js App Router, and those that are only markup, such as Card and Badge, stay server components. With webpack, [one setting](https://chrisholloway5.github.io/glowyx-ui/docs/getting-started/#nextjs-with-webpack) keeps components you don't use out of your pages.
- **Right to left.** The components follow the page's writing direction. Wrap your app in `DirectionProvider` so that the arrow keys do too.
- **A dashboard to copy.** The [Analytics dashboard](https://chrisholloway5.github.io/glowyx-ui/docs/blocks/analytics-dashboard/) is a whole page built from these components. It isn't in the package.

You need React 18.2 or later. The oldest browsers Glowyx UI supports are Chrome and Edge 111, Safari 16.4 and Firefox 128, the same as Tailwind CSS v4. The package holds ES modules with TypeScript types. Every component can also be imported from a path of its own, such as `glowyx-ui/button`.

Until 1.0, a minor version such as 0.2.0 may change how a component is used. This changelog will mark each such change "Breaking:" and say what to do. A patch version such as 0.1.1 only fixes things.

### Forms and inputs

- **Button**: six variants, three heights, four icon sizes and a loading state that keeps focus. `buttonVariants` gives a link the same look.
- **Input**: a text field in three heights.
- **Textarea**: a multi-line text field that can grow with its content, where the browser supports `field-sizing`.
- **Label**: a form label that dims when its control is disabled.
- **Field**: ties a control to its label, description and error message, and groups controls in a fieldset.
- **Form**: shows every error on submit, moves the focus to the first, and takes errors from your server.
- **Checkbox**: on its own, or in a group that one checkbox can check all at once. It has an indeterminate state.
- **Radio Group**: options where only one can be chosen.
- **Switch**: an on/off control for settings that take effect at once.
- **Slider**: picks a value or a range, by dragging or with the arrow keys.
- **Select**: picks one option, or several, from a list that opens from a button.
- **Combobox**: a Select you can type in to filter the options.
- **Toggle**: a button that stays pressed until it is pressed again. `toggleVariants` gives one of your own the same look.
- **Toggle Group**: a row of toggles where one or several can be pressed.
- **Number Field**: a number input with minus and plus buttons, limits and formatting.

### Data display

- **Avatar**: a person's picture, or their initials, alone or in a group.
- **Badge**: a short label for a status, a count or a category.
- **Card**: a surface with a header, title, description, action, content and footer.
- **Table**: a semantic table with a caption, a footer and sort buttons for its columns.
- **Kbd**: a key or a shortcut, drawn as a small key.
- **Separator**: a thin line between sections, across or down.
- **Skeleton**: a placeholder in the shape of content that is still loading.
- **Progress**: shows how far a task has got, or that it is under way.
- **Spinner**: shows that something is loading, and tells screen readers so.

### Overlays and feedback

- **Alert**: a message that stands out from the page, with an optional status.
- **Toast**: short messages that go away on their own, or wait for an answer. Render `<Toaster />` once, then call `toast()` from anywhere.
- **Dialog**: a window over the page that keeps focus inside and returns it on closing.
- **Alert Dialog**: asks people to confirm before something happens.
- **Drawer**: a panel that slides in from an edge of the screen and can be swiped away.
- **Popover**: extra content or controls in a panel that opens from a button.
- **Tooltip**: a short label that appears when a control is hovered or focused.
- **Preview Card**: a preview of a link's destination that appears when the link is hovered or focused.
- **Menu**: a list of actions that opens from a button, with submenus, checkboxes and radio items.
- **Context Menu**: the same menu, opened by a right-click or a long press.

### Navigation and layout

- **Tabs**: panels shown one at a time, chosen from a row or a column of tabs.
- **Accordion**: a stack of sections that each open to show more.
- **Collapsible**: one section that opens and closes.
- **Breadcrumbs**: the trail of pages that leads to the current one.
- **Pagination**: links to the pages of a long list. `paginationRange` works out which pages to show.
- **Scroll Area**: a scrolling region with a slim scrollbar in the theme's colours.

### Charts

Drawn in SVG and HTML, with no charting library. Screen readers get the values of every chart but Sparkline, which sits beside a number.

- **Line Chart**: a trend, with up to five series. Any of them can fill the area below it.
- **Bar Chart**: columns or horizontal bars, with up to three series.
- **Donut Chart**: the parts of a whole. When there are many, the smallest are gathered under "Other".
- **Sparkline**: the shape of a trend, beside a number.

Their colours are five theme variables, `--chart-1` to `--chart-5`.

### Effects

- **Aurora**: a drifting light background.
- **Gradient Text**: text painted with a slowly moving gradient.

Both pause when they are off-screen or you set `paused`, and stay still for people who ask their system for less motion. The hooks `useReducedMotion`, `useInView` and `usePageVisible` help you do the same in your own effects.

### If you used it before 0.1.0

This is for you if you installed 0.0.0 from npm or copied components from the docs. Your copies keep working: the files are yours. To update one, copy all of yours again together, because they share files that have changed.

- `SelectLabel` and `SelectLabelProps` are now `SelectFieldLabel` and `SelectFieldLabelProps`.
- `size` on Input and ComboboxInput is now `"sm"`, `"md"` or `"lg"`, no longer a number of characters. Set the width with a class.
- Gradient Text takes `duration` instead of `speed`, still in seconds, and `paused` instead of `animate={false}`. In your own CSS, `data-glowyx-gradient` is now `data-glowyx-gradient-text`, and its variables start with `--glowyx-gradient-text-`.
- A Toggle with only an icon needs `size="icon"`, or `"icon-sm"` for `"sm"` and `"icon-lg"` for `"lg"`. Without it, it is now wider than it is high.
- `theme.css` no longer decides what your own `dark:` classes follow. If yours follow the class `dark`, add `@custom-variant dark (&:where(.dark, .dark *));` to your stylesheet.
- `styles.css` now reaches the components only. If your own elements used its classes, such as `flex`, write those yourself.
- Combobox now highlights the first match as you type, and Enter takes it. `autoHighlight={false}` stops that.
- `disabled`, `readOnly` and `required` go on Combobox, no longer on ComboboxInput. A `max-h-*` for a taller list goes on ComboboxContent, no longer on ComboboxList.
- Radio Group's values are no longer `any`, and Toggle Group's now have the type of its `value` or `defaultValue`. If TypeScript rejects your `onValueChange`, give its value a type, such as `(value: string) => setPlan(value)`, or `string[]` for Toggle Group.
- `CardPartProps` and `DialogPartProps` are now a type for each part, such as `CardHeaderProps`.
- In your own CSS, the `data-slot` called `dialog-overlay` is now `dialog-backdrop`, and `select-label` is `select-field-label`. Number Field's border has moved from `number-field-group` to `number-field`.
