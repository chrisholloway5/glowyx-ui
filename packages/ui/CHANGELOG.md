# glowyx-ui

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
