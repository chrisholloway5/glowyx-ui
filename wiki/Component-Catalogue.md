# Component catalogue

This page lists the <!-- sync:components -->594 components<!-- /sync:components --> of Glowyx UI by what they are for, and its templates, themes, fonts and <!-- sync:hooks -->104 hooks<!-- /sync:hooks -->. Each name links to its page in the docs, with the code. The [Roadmap](Roadmap) says what comes next.

The <!-- sync:icons -->1,245 icons<!-- /sync:icons --> aren't here. [The docs](https://glowyx-ui.com/docs/icons/) let you find one by its name or by what it is for.

If a name isn't here, it may be under another. The search in the [docs](https://glowyx-ui.com/), Ctrl+K or ⌘K, knows what others call a thing: "modal" finds Dialog.

The npm package has all of this but the fonts and the templates. Copy a template with the shadcn CLI, as in `npx shadcn@latest add https://glowyx-ui.com/r/analytics-dashboard.json`. The CLI brings our Card, Table and the rest with it, and asks before it replaces files of the same names from shadcn/ui: the dashboard needs ours.

<!-- sync:contents -->

[Forms and inputs](#forms-and-inputs) (85) ·
[Dates and times](#dates-and-times) (39) ·
[Data display](#data-display) (50) ·
[Media](#media) (31) ·
[Navigation](#navigation) (39) ·
[Layout](#layout) (21) ·
[Overlays](#overlays) (24) ·
[Feedback](#feedback) (43) ·
[Charts](#charts) (68) ·
[Text effects](#text-effects) (14) ·
[Background effects](#background-effects) (8) ·
[Interactive effects](#interactive-effects) (30) ·
[Animated icons](#animated-icons) (33) ·
[Chat and AI](#chat-and-ai) (39) ·
[Commerce](#commerce) (50) ·
[Templates](#templates) (1) ·
[Website sections](#website-sections) (19) ·
[App sections](#app-sections) (1) ·
[Themes and styles](#themes-and-styles) (17) ·
[Typography](#typography) (20) ·
[Fonts and pairings](#fonts-and-pairings) (150) ·
[Hooks](#hooks) (104)

<!-- /sync:contents -->

<!-- sync:catalogue -->

## Forms and inputs

| Name | What it is |
|---|---|
| [Angle Slider](https://glowyx-ui.com/docs/components/angle-slider/) | Turns a dial to choose an angle, or a value on a knob. |
| [Async Combobox](https://glowyx-ui.com/docs/components/async-combobox/) | Finds one or several options on a server, page by page, with all states shown. |
| [Autocomplete](https://glowyx-ui.com/docs/components/autocomplete/) | A text input that suggests as you type, but accepts anything you write. |
| [Button](https://glowyx-ui.com/docs/components/button/) | A button in six variants, three heights and four icon sizes, with a loading state that keeps focus and its name. |
| [Button Group](https://glowyx-ui.com/docs/components/button-group/) | Joins buttons, inputs and selects that act together into one shape. |
| [Character Count](https://glowyx-ui.com/docs/components/character-count/) | Says how many characters or words are left in a field, and when it is too many. |
| [Checkbox](https://glowyx-ui.com/docs/components/checkbox/) | A checkbox with an indeterminate state, and a group a parent checkbox can check all at once. |
| [Checkbox List](https://glowyx-ui.com/docs/components/checkbox-list/) | Checkboxes with select all, none of these, a limit and more on demand. |
| [Checkbox Tree](https://glowyx-ui.com/docs/components/checkbox-tree/) | Nested checkboxes on the page, for rights and scopes, where parents tick children. |
| [Choice Card](https://glowyx-ui.com/docs/components/choice-card/) | Radio buttons, checkboxes and switches as whole cards, with a title and a picture. |
| [Choice Chips](https://glowyx-ui.com/docs/components/choice-chips/) | Short options as chips to pick one or several, with counts and icons. |
| [Code Field](https://glowyx-ui.com/docs/components/code-field/) | A field for JSON, CSS or a formula with line numbers, checks and tidy indents. |
| [Color Picker](https://glowyx-ui.com/docs/components/color-picker/) | Chooses any colour by area, sliders, number, swatch or from the screen. |
| [Color Swatch Picker](https://glowyx-ui.com/docs/components/color-swatch-picker/) | Picks one colour, or several, from a set of swatches with names. |
| [Combobox](https://glowyx-ui.com/docs/components/combobox/) | A select you can type in to filter the options. |
| [Conditional Fields](https://glowyx-ui.com/docs/components/conditional-fields/) | Shows further questions when an answer asks for them, and forgets them otherwise. |
| [Copy Button](https://glowyx-ui.com/docs/components/copy-button/) | Copies text to the clipboard and says that it did. |
| [Copy Field](https://glowyx-ui.com/docs/components/copy-field/) | Shows a link, a key or a command to take away, with a button that copies it. |
| [Country Select](https://glowyx-ui.com/docs/components/country-select/) | Picks a country by name in any language, by code or by an older name. |
| [Currency Input](https://glowyx-ui.com/docs/components/currency-input/) | An amount of money, typed as people write it and kept exact. |
| [Email Field](https://glowyx-ui.com/docs/components/email-field/) | An e-mail input that notices a mistyped provider and offers the right one. |
| [Error Summary](https://glowyx-ui.com/docs/components/error-summary/) | Lists what is wrong with a form after a submit, with a link to each field. |
| [Expanding Button](https://glowyx-ui.com/docs/components/expanding-button/) | An icon button that opens to show its words when it matters. |
| [Field](https://glowyx-ui.com/docs/components/field/) | Wires a control to its label, description and error message, and groups controls in a fieldset. |
| [Field Trigger](https://glowyx-ui.com/docs/components/field-trigger/) | The closed look of a select for any popup: a table, a tree, a map or your own list. |
| [File Upload](https://glowyx-ui.com/docs/components/file-upload/) | Chooses files by button, drop or paste, checks them and shows how each upload goes. |
| [Filter Bar](https://glowyx-ui.com/docs/components/filter-bar/) | Conditions as chips above a list: add one, change its value, take it away. |
| [Floating Label](https://glowyx-ui.com/docs/components/floating-label/) | A field with its label inside the frame, that moves up and stays readable. |
| [Form](https://glowyx-ui.com/docs/components/form/) | A form that shows the error of every wrong field on submit and focuses the first. |
| [Form Layout](https://glowyx-ui.com/docs/components/form-layout/) | Sections, columns and action rows that keep long forms easy to read. |
| [Icon Button](https://glowyx-ui.com/docs/components/icon-button/) | A button with only an icon, that always has a name and shows it in a tooltip. |
| [Info Tip](https://glowyx-ui.com/docs/components/info-tip/) | A small button beside a label that explains a term, by mouse, finger and keys. |
| [Inline Edit](https://glowyx-ui.com/docs/components/inline-edit/) | Text that turns into a field where it stands, and saves or takes back the change. |
| [Input](https://glowyx-ui.com/docs/components/input/) | A text field with a visible focus ring and an invalid state. |
| [Input Group](https://glowyx-ui.com/docs/components/input-group/) | One frame around an input with icons, text, buttons or a select at its sides. |
| [Key Value Editor](https://glowyx-ui.com/docs/components/key-value-editor/) | Pairs of a name and a value, for variables, headers and labels, pasted as a whole. |
| [Label](https://glowyx-ui.com/docs/components/label/) | A form label that dims when its control is disabled. |
| [Like Button](https://glowyx-ui.com/docs/components/like-button/) | A like with its count, that answers at once and can be taken back. |
| [Listbox](https://glowyx-ui.com/docs/components/listbox/) | A list that is always open, to choose one or many with mouse or keys. |
| [Masked Input](https://glowyx-ui.com/docs/components/masked-input/) | Shapes a number with a fixed pattern while it is typed: IBAN, tax or licence number. |
| [Mention Text](https://glowyx-ui.com/docs/components/mention-text/) | Shows a stored text with its mentions as names or links, on a server too. |
| [Mentions Input](https://glowyx-ui.com/docs/components/mentions-input/) | A text area that suggests people, topics or commands after @, # or /. |
| [Message Form](https://glowyx-ui.com/docs/components/message-form/) | A contact form with its errors, its sending and its answer already thought through. |
| [Multi Select](https://glowyx-ui.com/docs/components/multi-select/) | Chooses several options from a list and shows them as chips in the field. |
| [Native Select](https://glowyx-ui.com/docs/components/native-select/) | The browser's own select in our look: light, and at its best on phones. |
| [Number Field](https://glowyx-ui.com/docs/components/number-field/) | A number input with minus and plus buttons, limits and formatting. |
| [Number Pad](https://glowyx-ui.com/docs/components/number-pad/) | Large number keys for an amount or a code, at a till, on a tablet or a phone. |
| [Number Scrub](https://glowyx-ui.com/docs/components/number-scrub/) | Changes a number by dragging its label sideways, as design tools do. |
| [Opinion Scale](https://glowyx-ui.com/docs/components/opinion-scale/) | Asks for an opinion from 0 to 10, or in words from never to always. |
| [OTP Field](https://glowyx-ui.com/docs/components/otp-field/) | Boxes for a one-time code that fills from a text message, a paste or typing. |
| [Password Field](https://glowyx-ui.com/docs/components/password-field/) | A password input with a button that shows or hides what was typed. |
| [Phone Input](https://glowyx-ui.com/docs/components/phone-input/) | A phone number in any form people write it, stored as one international number. |
| [Preference Matrix](https://glowyx-ui.com/docs/components/preference-matrix/) | A table of switches or ticks: what against where, or who against what. |
| [Question Flow](https://glowyx-ui.com/docs/components/question-flow/) | Asks one question at a time and chooses the next by the answer. |
| [Question Matrix](https://glowyx-ui.com/docs/components/question-matrix/) | Several statements answered on one scale, as a table, and as cards on a phone. |
| [Radio Group](https://glowyx-ui.com/docs/components/radio-group/) | A set of options where only one can be chosen. |
| [Range Filter](https://glowyx-ui.com/docs/components/range-filter/) | From and to: two fields, a slider and bars that show how many results lie where. |
| [Ranking List](https://glowyx-ui.com/docs/components/ranking-list/) | Puts options in order of importance by dragging, buttons or typed numbers. |
| [Rating](https://glowyx-ui.com/docs/components/rating/) | Gives or shows a rating with stars, or with any icon of your own. |
| [Repeater](https://glowyx-ui.com/docs/components/repeater/) | A group of fields people can add, remove and put in order, as often as needed. |
| [Resizable Textarea](https://glowyx-ui.com/docs/components/resizable-textarea/) | A text area with a handle that also works by finger and by keys, and row limits. |
| [Save Status](https://glowyx-ui.com/docs/components/save-status/) | Says that a field or page saves itself: saving, saved, or not saved with a retry. |
| [Schema Form](https://glowyx-ui.com/docs/components/schema-form/) | Draws a whole form from a list of its fields, with your own controls where needed. |
| [Search Field](https://glowyx-ui.com/docs/components/search-field/) | A search input with a clear button, a loading state and a shortcut to reach it. |
| [Searchable Select](https://glowyx-ui.com/docs/components/searchable-select/) | A select whose popup has a search field: looks like a button, finds like a combobox. |
| [Segmented Control](https://glowyx-ui.com/docs/components/segmented-control/) | One choice out of a few, all visible, that takes effect at once. |
| [Select](https://glowyx-ui.com/docs/components/select/) | Pick one option, or several, from a list that opens from a button. |
| [Settings List](https://glowyx-ui.com/docs/components/settings-list/) | Rows of settings, each with its label at one side and its control at the other, for preferences and account pages. |
| [Share Actions](https://glowyx-ui.com/docs/components/share-actions/) | Passes a page on: a copy of its address, the device's own share sheet, email or print. |
| [Signature Pad](https://glowyx-ui.com/docs/components/signature-pad/) | Signs by finger, pen or mouse, or by typing a name, and gives a clean picture. |
| [Signup Form](https://glowyx-ui.com/docs/components/signup-form/) | One email field and one button for newsletters, with an answer that helps. |
| [Slider](https://glowyx-ui.com/docs/components/slider/) | Pick a value or a range by dragging or with the arrow keys. |
| [Slider Scale](https://glowyx-ui.com/docs/components/slider-scale/) | Adds marks, labels, a value bubble and a number field to a slider. |
| [Spam Trap](https://glowyx-ui.com/docs/components/spam-trap/) | Keeps simple robots out of a form without a puzzle for people. |
| [Split Button](https://glowyx-ui.com/docs/components/split-button/) | A main action with a second button that opens the other ways to do it. |
| [Split Input](https://glowyx-ui.com/docs/components/split-input/) | Shares 100 percent, or any total, between several lines, and says what is left. |
| [Switch](https://glowyx-ui.com/docs/components/switch/) | An on/off control for settings that take effect at once. |
| [Tags Input](https://glowyx-ui.com/docs/components/tags-input/) | Turns typed or pasted words into tags: labels, keywords, e-mail addresses. |
| [Textarea](https://glowyx-ui.com/docs/components/textarea/) | A multi-line text field that can grow with its content. |
| [Theme Toggle](https://glowyx-ui.com/docs/components/theme-toggle/) | Switches between light, dark and the system's theme. |
| [Toggle](https://glowyx-ui.com/docs/components/toggle/) | A button that stays pressed until it is pressed again. |
| [Toggle Group](https://glowyx-ui.com/docs/components/toggle-group/) | A row of toggles where one or several can be pressed. |
| [Transfer List](https://glowyx-ui.com/docs/components/transfer-list/) | Moves entries between two lists: what is there and what is chosen. |
| [Tree Select](https://glowyx-ui.com/docs/components/tree-select/) | Chooses one or several entries of a tree in a dropdown, with search. |
| [Unit Input](https://glowyx-ui.com/docs/components/unit-input/) | A number with its unit: weight, length, storage or time, converted when asked. |

## Dates and times

| Name | What it is |
|---|---|
| [Appointment Picker](https://glowyx-ui.com/docs/components/appointment-picker/) | Pick a day, then a free time, in one's own time zone: booking in one piece. |
| [Calendar](https://glowyx-ui.com/docs/components/calendar/) | A month to pick a day from, or several days, with keys, limits and marks. |
| [Calendar Parts](https://glowyx-ui.com/docs/components/calendar-parts/) | The month, its header, its keys and its days: what all calendars here are made of. |
| [Countdown](https://glowyx-ui.com/docs/components/countdown/) | The time left until a moment in days, hours, minutes and seconds. |
| [Date Field](https://glowyx-ui.com/docs/components/date-field/) | A date typed part by part, in the order the reader's language writes it. |
| [Date Filter](https://glowyx-ui.com/docs/components/date-filter/) | A table's date condition: is, before, after, between, in the last or empty. |
| [Date Picker](https://glowyx-ui.com/docs/components/date-picker/) | A date to type or to pick from a calendar that opens below the field. |
| [Date Presets](https://glowyx-ui.com/docs/components/date-presets/) | Ready periods such as the last 7 days, as a list or chips beside a calendar. |
| [Date Range Field](https://glowyx-ui.com/docs/components/date-range-field/) | A start and an end typed into one frame, checked as one range. |
| [Date Range Picker](https://glowyx-ui.com/docs/components/date-range-picker/) | A first and a last day in one field, with two months and ready periods. |
| [Date Strip](https://glowyx-ui.com/docs/components/date-strip/) | One row of days to pick from, a week at a time, for phones and narrow places. |
| [Date Text Input](https://glowyx-ui.com/docs/components/date-text-input/) | One text field that understands dates as people write them, and says what it read. |
| [Date Tile](https://glowyx-ui.com/docs/components/date-tile/) | A day as a small tile with month and number, for lists of events and tickets. |
| [Date Time Picker](https://glowyx-ui.com/docs/components/date-time-picker/) | A day and a time in one field, with the time zone when it matters. |
| [Day Heading](https://glowyx-ui.com/docs/components/day-heading/) | Today, Yesterday or the date, over a chat, a feed or a list grouped by day. |
| [Due Date](https://glowyx-ui.com/docs/components/due-date/) | Due tomorrow, 3 days overdue, done: a deadline that says how close it is. |
| [Duration Field](https://glowyx-ui.com/docs/components/duration-field/) | A length of time as hours and minutes, typed in parts or as 1h 30m. |
| [Event Calendar](https://glowyx-ui.com/docs/components/event-calendar/) | The frame of a full calendar: its events, its views, its heading and its days. |
| [Event Calendar Agenda](https://glowyx-ui.com/docs/components/event-calendar-agenda/) | Events as a list under the day they are on: the view that works on every phone. |
| [Event Calendar Month](https://glowyx-ui.com/docs/components/event-calendar-month/) | A month of events, with long ones running over its days and the rest behind a count. |
| [Event Calendar Week](https://glowyx-ui.com/docs/components/event-calendar-week/) | A week, some days or one day of events against the hours, with an all-day row. |
| [Local Time](https://glowyx-ui.com/docs/components/local-time/) | A moment shown as date and time in the reader's own zone, or in several at once. |
| [Month Picker](https://glowyx-ui.com/docs/components/month-picker/) | A month, a quarter or a year, or a span of them, from one small grid. |
| [Opening Hours](https://glowyx-ui.com/docs/components/opening-hours/) | Whether a place is open now, when that changes, and its hours of the week. |
| [Period Picker](https://glowyx-ui.com/docs/components/period-picker/) | A report's period with its comparison: last 30 days against the 30 days before. |
| [Period Stepper](https://glowyx-ui.com/docs/components/period-stepper/) | Go to the previous or next day, week, month or year, with the period between. |
| [Range Calendar](https://glowyx-ui.com/docs/components/range-calendar/) | A calendar to pick a first and a last day, over as many months as it takes. |
| [Relative Time](https://glowyx-ui.com/docs/components/relative-time/) | How long ago or how soon, in the reader's language, kept up to date by itself. |
| [Time Field](https://glowyx-ui.com/docs/components/time-field/) | A time of day typed part by part, on a 12 or a 24 hour clock. |
| [Time Grid](https://glowyx-ui.com/docs/components/time-grid/) | Columns of days or people against the hours: the ground for week views and planners. |
| [Time Picker](https://glowyx-ui.com/docs/components/time-picker/) | A time to type or to pick, from a list of steps or from columns. |
| [Time Range Field](https://glowyx-ui.com/docs/components/time-range-field/) | From and to in one field, with the length in between and nights that end next day. |
| [Time Slots](https://glowyx-ui.com/docs/components/time-slots/) | Free times of one day as buttons, in groups for morning, afternoon and evening. |
| [Time Zone Select](https://glowyx-ui.com/docs/components/time-zone-select/) | Find a time zone by city, country, short name or offset, with its time right now. |
| [Timer](https://glowyx-ui.com/docs/components/timer/) | A stopwatch or a set time that runs down, with start, pause and laps. |
| [Week Picker](https://glowyx-ui.com/docs/components/week-picker/) | Pick a whole week by any of its days, by ISO number or by the reader's own weeks. |
| [Weekday Picker](https://glowyx-ui.com/docs/components/weekday-picker/) | Seven small buttons to choose days of the week, for alarms, shifts and repeats. |
| [Wheel Picker](https://glowyx-ui.com/docs/components/wheel-picker/) | Columns that roll and snap to a value, for dates and times on a phone. |
| [Year Calendar](https://glowyx-ui.com/docs/components/year-calendar/) | Twelve small months at once, with days marked by kind, for holidays and leave. |

## Data display

| Name | What it is |
|---|---|
| [Activity Feed](https://glowyx-ui.com/docs/components/activity-feed/) | Who did what and when: a history of people's actions, grouped by day. |
| [Article Parts](https://glowyx-ui.com/docs/components/article-parts/) | The card, the byline and the topics that every blog list and article shares. |
| [Avatar](https://glowyx-ui.com/docs/components/avatar/) | A person's picture, with their initials when there is no picture, alone or in a group. |
| [Avatar Group](https://glowyx-ui.com/docs/components/avatar-group/) | The first few avatars of a group, a number for the rest, and a list of everybody. |
| [Badge](https://glowyx-ui.com/docs/components/badge/) | A short label for a status, a count or a category. It stays on one line. |
| [Barcode](https://glowyx-ui.com/docs/components/barcode/) | Draws a barcode for a product, a parcel or a ticket, with its check digit. |
| [Card](https://glowyx-ui.com/docs/components/card/) | A surface for grouping related content, with header, title, description, action, content and footer parts. |
| [Code Block](https://glowyx-ui.com/docs/components/code-block/) | Shows code with colours, line numbers, marked lines and a copy button. |
| [Command Snippet](https://glowyx-ui.com/docs/components/command-snippet/) | One command to copy, with tabs for the ways to run it. |
| [Comment](https://glowyx-ui.com/docs/components/comment/) | One comment or a thread of them, with replies, editing and a box to answer. |
| [Contact Details](https://glowyx-ui.com/docs/components/contact-details/) | Phone, email, address and hours as facts people can press, copy and read. |
| [Data Table Bulk Bar](https://glowyx-ui.com/docs/components/data-table-bulk-bar/) | Appears when table rows are ticked, says how many, and offers what to do with them. |
| [Data Table Export](https://glowyx-ui.com/docs/components/data-table-export/) | A menu to download or copy a table's rows, or to print them all. |
| [Data Table Filters](https://glowyx-ui.com/docs/components/data-table-filters/) | Filters for a table's columns: buttons with tick lists, ranges and what is active. |
| [Data Table Pagination](https://glowyx-ui.com/docs/components/data-table-pagination/) | The line below a table: rows selected, rows shown, rows per page and the page buttons. |
| [Data Table Toolbar](https://glowyx-ui.com/docs/components/data-table-toolbar/) | The bar above a table: search, filters, view options and actions, folding on phones. |
| [Data Table Views](https://glowyx-ui.com/docs/components/data-table-views/) | Named views of a table: a set of filters, sorting and columns to come back to. |
| [Description List](https://glowyx-ui.com/docs/components/description-list/) | Names and values of one thing, such as an order's number, date and address. |
| [Diff Viewer](https://glowyx-ui.com/docs/components/diff-viewer/) | Shows what changed between two texts, side by side or in one column. |
| [Empty Illustrations](https://glowyx-ui.com/docs/components/empty-illustrations/) | Pictures for lists, searches, inboxes and carts with nothing in them. |
| [Error Illustrations](https://glowyx-ui.com/docs/components/error-illustrations/) | Pictures for pages not found, broken, offline, closed or forbidden. |
| [Feed](https://glowyx-ui.com/docs/components/feed/) | A stream of posts or news that grows as people read, with a notice of new ones. |
| [File Item](https://glowyx-ui.com/docs/components/file-item/) | A file with its kind, name, size and state, as a row, a tile or a chip. |
| [File Type Icon](https://glowyx-ui.com/docs/components/file-type-icon/) | A sheet that shows what kind of file something is. |
| [Icon Tile](https://glowyx-ui.com/docs/components/icon-tile/) | An icon on a tinted shape, for features, lists, cards and empty states. |
| [Illustration](https://glowyx-ui.com/docs/components/illustration/) | The frame for a picture beside a message: its size, colours and movement. |
| [Indicator](https://glowyx-ui.com/docs/components/indicator/) | A number or dot on the corner of an icon, a button or an avatar. |
| [Item List](https://glowyx-ui.com/docs/components/item-list/) | Rows with a picture or icon, a title, a line of detail and actions. |
| [Kanban](https://glowyx-ui.com/docs/components/kanban/) | A board of columns with cards that move from one to the next. |
| [Kbd](https://glowyx-ui.com/docs/components/kbd/) | A key or a shortcut, drawn as a small key. |
| [Meter](https://glowyx-ui.com/docs/components/meter/) | A thin bar for a level within known limits: disk space, a quota, a score. |
| [Person Parts](https://glowyx-ui.com/docs/components/person-parts/) | A colleague's picture, name, role and links, for team pages of every shape. |
| [Poll](https://glowyx-ui.com/docs/components/poll/) | A question with a few answers to choose from and what others chose. |
| [Product Illustrations](https://glowyx-ui.com/docs/components/product-illustrations/) | Pictures that explain a feature: safety, teams, speed, reports and more. |
| [QR Code](https://glowyx-ui.com/docs/components/qr-code/) | A crisp QR code for a link, a ticket or a login, with room for a logo. |
| [Question List](https://glowyx-ui.com/docs/components/question-list/) | Questions that open to their answers, with an address for each one. |
| [Quote Parts](https://glowyx-ui.com/docs/components/quote-parts/) | A customer's words with who said them, where and when, and a mark on sample text. |
| [Reactions](https://glowyx-ui.com/docs/components/reactions/) | Small reactions with counts below a message, a comment or a post. |
| [Show More](https://glowyx-ui.com/docs/components/show-more/) | Folds a long text or block after some lines and opens it with a button. |
| [Sortable List](https://glowyx-ui.com/docs/components/sortable-list/) | A list people put in order by dragging, by a menu or with the keyboard. |
| [Sortable Tree](https://glowyx-ui.com/docs/components/sortable-tree/) | A nested list people arrange by dragging, from a menu or with the keyboard. |
| [Stat](https://glowyx-ui.com/docs/components/stat/) | One figure with its name, its change and room for a small chart. |
| [Status](https://glowyx-ui.com/docs/components/status/) | A dot or icon with a word: online, delayed, failed, or any state of your own. |
| [Success Illustrations](https://glowyx-ui.com/docs/components/success-illustrations/) | Pictures for done, sent, paid, welcome and other good moments. |
| [Swipe Actions](https://glowyx-ui.com/docs/components/swipe-actions/) | Actions behind a row that a swipe brings out, and the same ones in a menu. |
| [Table](https://glowyx-ui.com/docs/components/table/) | Rows and columns, with sorting, a header that stays and pinned columns. |
| [Tag](https://glowyx-ui.com/docs/components/tag/) | A small label for a topic or a person that can be a link or be removed. |
| [Timeline](https://glowyx-ui.com/docs/components/timeline/) | Events in order along a line: an order's journey, a history, a plan. |
| [Virtual List](https://glowyx-ui.com/docs/components/virtual-list/) | Shows thousands of rows smoothly by drawing only those near the view. |
| [Vote](https://glowyx-ui.com/docs/components/vote/) | Votes up, or up and down, with their sum, for ideas, answers and comments. |

## Media

| Name | What it is |
|---|---|
| [Audio Player](https://glowyx-ui.com/docs/components/audio-player/) | Plays a song, an episode or a voice note, from one small row to a full card. |
| [Audio Recorder](https://glowyx-ui.com/docs/components/audio-recorder/) | Records a voice note, plays it back and hands over the file. |
| [Avatar Extras](https://glowyx-ui.com/docs/components/avatar-extras/) | Avatars in more sizes and shapes, with a corner mark or a name beside them. |
| [Avatar Upload](https://glowyx-ui.com/docs/components/avatar-upload/) | Shows a profile picture and lets its owner choose, crop, replace or remove it. |
| [Browser Frame](https://glowyx-ui.com/docs/components/browser-frame/) | Puts a page of yours in a plain browser or app window, live or as a picture. |
| [Call Grid](https://glowyx-ui.com/docs/components/call-grid/) | Tiles for the people in a video call: who speaks, who is muted, whose camera is off. |
| [Camera Capture](https://glowyx-ui.com/docs/components/camera-capture/) | Takes a photo with the device's camera, with a guide and a second try. |
| [Carousel](https://glowyx-ui.com/docs/components/carousel/) | A row of slides to swipe, press or key through, one or several at a time. |
| [Device Frame](https://glowyx-ui.com/docs/components/device-frame/) | Puts a screen of yours in a plain drawn phone, tablet, laptop, monitor or watch. |
| [Document Viewer](https://glowyx-ui.com/docs/components/document-viewer/) | Pages of a document to read, enlarge, turn and leaf through. |
| [Figure](https://glowyx-ui.com/docs/components/figure/) | A picture, chart or video with its caption and the credit it needs. |
| [File Preview](https://glowyx-ui.com/docs/components/file-preview/) | Shows what is in a file: a picture, video, sound, PDF or text, or how to get it. |
| [Image](https://glowyx-ui.com/docs/components/image/) | A picture that keeps its place while it loads and fails without a broken icon. |
| [Image Compare](https://glowyx-ui.com/docs/components/image-compare/) | Two pictures of the same thing with a line to drag between before and after. |
| [Image Cover](https://glowyx-ui.com/docs/components/image-cover/) | Puts words on a picture so that they can be read whatever the picture shows. |
| [Image Cropper](https://glowyx-ui.com/docs/components/image-cropper/) | Lets people choose the part of a picture to keep, and gives back the file. |
| [Image Magnifier](https://glowyx-ui.com/docs/components/image-magnifier/) | Shows the detail under the pointer larger, in a lens or in a panel beside it. |
| [Image Markup](https://glowyx-ui.com/docs/components/image-markup/) | Draws arrows, boxes, text and black bars on a screenshot before it is sent. |
| [Image Placeholder](https://glowyx-ui.com/docs/components/image-placeholder/) | A calm stand-in where a picture is missing, still to come or not allowed. |
| [Lightbox](https://glowyx-ui.com/docs/components/lightbox/) | Shows a page's pictures and videos large, one after the other. |
| [Logo](https://glowyx-ui.com/docs/components/logo/) | Shows your own logo: light or dark, whole or only its sign. |
| [Media Player](https://glowyx-ui.com/docs/components/media-player/) | The parts of a video or audio player, to put together in your own order. |
| [Media Player Options](https://glowyx-ui.com/docs/components/media-player-options/) | Captions, settings, chapters, live, casting and picture in picture for a player. |
| [Pan Zoom](https://glowyx-ui.com/docs/components/pan-zoom/) | A frame in which a plan, a diagram or a large picture can be moved and enlarged. |
| [Photo Collage](https://glowyx-ui.com/docs/components/photo-collage/) | The photos of a post or a message as one tidy block, however many there are. |
| [Photo Grid](https://glowyx-ui.com/docs/components/photo-grid/) | Many photos in even rows or squares, laid out before any of them loads. |
| [Transcript](https://glowyx-ui.com/docs/components/transcript/) | The words of a video or recording, marked as they are said and pressed to jump. |
| [Video Embed](https://glowyx-ui.com/docs/components/video-embed/) | Another site's video that loads only when somebody presses play. |
| [Video Player](https://glowyx-ui.com/docs/components/video-player/) | A video with captions, chapters, speed, picture in picture and fullscreen. |
| [Video Thumbnail](https://glowyx-ui.com/docs/components/video-thumbnail/) | The still of a video with its length, how much was watched, and a short preview. |
| [Waveform](https://glowyx-ui.com/docs/components/waveform/) | Draws a recording's loudness to seek in, or a voice while somebody speaks. |

## Navigation

| Name | What it is |
|---|---|
| [Accordion](https://glowyx-ui.com/docs/components/accordion/) | A stack of sections that each open to show more. |
| [App Shell](https://glowyx-ui.com/docs/components/app-shell/) | The frame of an app: header, sidebar, page, details and footer in their places. |
| [Back to Top](https://glowyx-ui.com/docs/components/back-to-top/) | A button that shows up on long pages and brings people back to the start. |
| [Bottom Nav](https://glowyx-ui.com/docs/components/bottom-nav/) | The three to five main places of an app, at the bottom of a phone's screen. |
| [Breadcrumbs](https://glowyx-ui.com/docs/components/breadcrumbs/) | The trail of pages that leads to the current one. |
| [Breadcrumbs Menu](https://glowyx-ui.com/docs/components/breadcrumbs-menu/) | A trail that folds its middle into a menu when there is no room, and fits a phone. |
| [Collapsible](https://glowyx-ui.com/docs/components/collapsible/) | One section that opens and closes from a trigger. |
| [Command](https://glowyx-ui.com/docs/components/command/) | A search field over a list of commands or pages, worked from the keyboard. |
| [Command Palette](https://glowyx-ui.com/docs/components/command-palette/) | Opens over an app at a key press to find a page or run a command. |
| [Language Switcher](https://glowyx-ui.com/docs/components/language-switcher/) | Lets people read the same page in another language, each named in itself. |
| [Load More](https://glowyx-ui.com/docs/components/load-more/) | Brings the next entries of a long list, by a button or as people reach the end. |
| [Menubar](https://glowyx-ui.com/docs/components/menubar/) | File, Edit, View: a row of menus for apps that work like a desktop program. |
| [Mobile Nav](https://glowyx-ui.com/docs/components/mobile-nav/) | A website's navigation on a phone: a menu button and a panel with every link. |
| [Nav Levels](https://glowyx-ui.com/docs/components/nav-levels/) | Goes through a deep navigation one level at a time, with a way back. |
| [Nav List](https://glowyx-ui.com/docs/components/nav-list/) | A vertical list of links with groups, icons, counts and nested levels. |
| [Nav Rail](https://glowyx-ui.com/docs/components/nav-rail/) | A slim column of icons with short names, with a second column for the chosen area. |
| [Navbar](https://glowyx-ui.com/docs/components/navbar/) | The bar on top of a website or app: brand, links, search and actions. |
| [Navigation Menu](https://glowyx-ui.com/docs/components/navigation-menu/) | A row of links for a website, some of which open a panel with more links. |
| [Page Dots](https://glowyx-ui.com/docs/components/page-dots/) | Small dots that show which of a few slides or steps one is on. |
| [Page Header](https://glowyx-ui.com/docs/components/page-header/) | The top of a page: where you are, its title, a line about it, actions and tabs. |
| [Pager](https://glowyx-ui.com/docs/components/pager/) | Pages through a list from numbers alone: buttons, range, page size, phone form. |
| [Pagination](https://glowyx-ui.com/docs/components/pagination/) | Links to the pages of a long list, with the current page marked. |
| [Previous and Next](https://glowyx-ui.com/docs/components/previous-next/) | Links at the end of an article to the one before and the one after. |
| [Pull to Refresh](https://glowyx-ui.com/docs/components/pull-to-refresh/) | Pull a list down to fetch what is new, with a button that does the same. |
| [Route Announcer](https://glowyx-ui.com/docs/components/route-announcer/) | Tells screen readers that the page has changed, and moves the focus there. |
| [Scroll Progress](https://glowyx-ui.com/docs/components/scroll-progress/) | A thin line or ring that shows how far one has read. |
| [Shortcuts Help](https://glowyx-ui.com/docs/components/shortcuts-help/) | A dialog that lists an app's keyboard shortcuts, opened with the question mark. |
| [Sidebar](https://glowyx-ui.com/docs/components/sidebar/) | The side of an app: opens, folds to icons, can be resized, and is a drawer on phones. |
| [Site Footer](https://glowyx-ui.com/docs/components/site-footer/) | The end of a website: groups of links, brand, small print and settings. |
| [Skip Link](https://glowyx-ui.com/docs/components/skip-link/) | Lets keyboard users jump past the navigation, straight to the page's content. |
| [Stepper](https://glowyx-ui.com/docs/components/stepper/) | Shows the steps of a task: what is done, where you are and what comes. |
| [Synced Tabs](https://glowyx-ui.com/docs/components/tabs-sync/) | Tabs that change together all over a site and remember the choice. |
| [Tab Nav](https://glowyx-ui.com/docs/components/tab-nav/) | Links that look like tabs, for the pages of one thing: overview, activity, settings. |
| [Table of Contents](https://glowyx-ui.com/docs/components/table-of-contents/) | Lists a page's headings beside the text and marks the one being read. |
| [Tabs](https://glowyx-ui.com/docs/components/tabs/) | Panels of content shown one at a time, chosen from a row of tabs. |
| [Toolbar](https://glowyx-ui.com/docs/components/toolbar/) | A row of tools with one Tab stop, for editors, tables and canvases. |
| [User Menu](https://glowyx-ui.com/docs/components/user-menu/) | The signed-in person's picture and name, with account, theme and sign out. |
| [Wizard](https://glowyx-ui.com/docs/components/wizard/) | Leads through a long form one step at a time and checks each before the next. |
| [Workspace Switcher](https://glowyx-ui.com/docs/components/workspace-switcher/) | Shows the team or project one is in and switches to another, with a search. |

## Layout

| Name | What it is |
|---|---|
| [Aspect Ratio](https://glowyx-ui.com/docs/components/aspect-ratio/) | Holds a fixed shape for a picture, video or map, so that the page doesn't jump. |
| [Backdrop](https://glowyx-ui.com/docs/components/backdrop/) | A part of a page with an effect or a picture behind its content. |
| [Bento Grid](https://glowyx-ui.com/docs/components/bento-grid/) | Tiles of different sizes that always close to a full rectangle. |
| [Container](https://glowyx-ui.com/docs/components/container/) | Keeps a page's content at a readable width, with a margin at the sides. |
| [Grid](https://glowyx-ui.com/docs/components/grid/) | Puts things in equal columns, or in as many as fit, with one gap for all. |
| [Labelled Separator](https://glowyx-ui.com/docs/components/labelled-separator/) | A line with a word in it: "or" between two ways to sign in, or a date in a chat. |
| [Layout Item](https://glowyx-ui.com/docs/components/layout-item/) | A child of Stack or Grid that hugs its content, fills the space or keeps a size. |
| [List and Detail](https://glowyx-ui.com/docs/components/list-detail/) | A list beside the chosen entry; on a phone one at a time, with a way back. |
| [Masonry](https://glowyx-ui.com/docs/components/masonry/) | Packs cards of different heights into columns without holes between them. |
| [Overflow List](https://glowyx-ui.com/docs/components/overflow-list/) | A row that shows what fits and gathers the rest under a "more" button. |
| [Resizable Panels](https://glowyx-ui.com/docs/components/resizable-panels/) | Panes beside or above each other whose borders can be dragged or moved by keys. |
| [Scroll Area](https://glowyx-ui.com/docs/components/scroll-area/) | A scrolling region with a slim scrollbar drawn in the theme. |
| [Scroll Fade](https://glowyx-ui.com/docs/components/scroll-fade/) | Fades the edge of a scrolling area where there is more to see. |
| [Scroll Row](https://glowyx-ui.com/docs/components/scroll-row/) | A row that scrolls sideways, with arrows and snapping: cards, filters, pictures. |
| [Section Parts](https://glowyx-ui.com/docs/components/section-parts/) | The width, space, ground and heading that every section of a website shares. |
| [Separator](https://glowyx-ui.com/docs/components/separator/) | A thin line between sections, across or down. |
| [Split Layout](https://glowyx-ui.com/docs/components/split-layout/) | A main part with a narrower one beside it, which goes below when space runs out. |
| [Stack](https://glowyx-ui.com/docs/components/stack/) | Lines things up in a row or a column, with a gap, padding, alignment and wrapping. |
| [Sticky Bar](https://glowyx-ui.com/docs/components/sticky-bar/) | Keeps a bar in sight while people scroll, and lets it look different once it sticks. |
| [Theme Provider](https://glowyx-ui.com/docs/components/theme-provider/) | Remembers a person's mode, theme and settings, and sets them before the first paint. |
| [Theme Scope](https://glowyx-ui.com/docs/components/theme-scope/) | Gives one part of a page its own theme, mode or density, popups included. |

## Overlays

| Name | What it is |
|---|---|
| [Action Sheet](https://glowyx-ui.com/docs/components/action-sheet/) | A menu on wide screens that is a sheet of large buttons on phones. |
| [Alert Dialog](https://glowyx-ui.com/docs/components/alert-dialog/) | Asks the user to confirm before an action happens. |
| [Bottom Sheet](https://glowyx-ui.com/docs/components/bottom-sheet/) | A panel from the bottom that rests at several heights and follows the finger. |
| [Confirm](https://glowyx-ui.com/docs/components/confirm/) | Asks before something happens, in one line of code or as a ready dialog. |
| [Confirm Popover](https://glowyx-ui.com/docs/components/confirm-popover/) | A small question right beside the button that was pressed. |
| [Context Menu](https://glowyx-ui.com/docs/components/context-menu/) | A menu of actions that opens at the pointer on right-click or long press. |
| [Dialog](https://glowyx-ui.com/docs/components/dialog/) | A window over the page that traps focus and returns it when it closes. |
| [Dialog Host](https://glowyx-ui.com/docs/components/dialog-host/) | Opens any dialog from code and waits for its answer. |
| [Dialog Layout](https://glowyx-ui.com/docs/components/dialog-layout/) | Sizes for Dialog, and a body that scrolls between a fixed head and foot. |
| [Drawer](https://glowyx-ui.com/docs/components/drawer/) | A panel that slides in from an edge of the screen and can be swiped away. |
| [Drawer Layout](https://glowyx-ui.com/docs/components/drawer-layout/) | Fixed heads and feet, sizes, and drawers that leave the page in use. |
| [Help Panel](https://glowyx-ui.com/docs/components/help-panel/) | Help beside the work: a panel that any label or heading can open at its own topic. |
| [Hover Card](https://glowyx-ui.com/docs/components/hover-card/) | Details of a person or thing, on hover, by keyboard and by touch. |
| [Menu](https://glowyx-ui.com/docs/components/menu/) | A list of actions that opens from a button. |
| [Popover](https://glowyx-ui.com/docs/components/popover/) | Extra content or controls in a panel that opens from a button. |
| [Popover Layout](https://glowyx-ui.com/docs/components/popover-layout/) | An arrow, five widths, and a body that scrolls between a fixed head and foot. |
| [Preview Card](https://glowyx-ui.com/docs/components/preview-card/) | A preview of a link's destination that appears on hover. |
| [Responsive Dialog](https://glowyx-ui.com/docs/components/responsive-dialog/) | A dialog on wide screens that is a bottom sheet on phones. |
| [Responsive Popover](https://glowyx-ui.com/docs/components/responsive-popover/) | A popover on wide screens that is a bottom sheet on phones. |
| [Session Timeout](https://glowyx-ui.com/docs/components/session-timeout/) | Warns before somebody is signed out and lets them stay with one press. |
| [Speed Dial](https://glowyx-ui.com/docs/components/speed-dial/) | A floating button for the main action, or one that opens a few of them. |
| [Tooltip](https://glowyx-ui.com/docs/components/tooltip/) | A short visual label that appears when a control is hovered or focused. |
| [Tooltip Extras](https://glowyx-ui.com/docs/components/tooltip-extras/) | An arrow, a shortcut, a second line, and the reason why a button is disabled. |
| [Tour](https://glowyx-ui.com/docs/components/tour/) | Leads people through a screen, step by step, with a light on each part. |

## Feedback

| Name | What it is |
|---|---|
| [Alert](https://glowyx-ui.com/docs/components/alert/) | A message that stands out from the page, with an optional status. |
| [Alert Actions](https://glowyx-ui.com/docs/components/alert-actions/) | Buttons, a close button and three looks for Alert. |
| [Anchored Toast](https://glowyx-ui.com/docs/components/anchored-toast/) | A short word such as Copied, right at the button that was pressed. |
| [Banner](https://glowyx-ui.com/docs/components/banner/) | A message for the whole app or page, across its full width. |
| [Bars Loader](https://glowyx-ui.com/docs/components/bars-loader/) | Upright bars that rise and fall while something loads or plays. |
| [Callout](https://glowyx-ui.com/docs/components/callout/) | A note, tip or warning set apart from the text around it, part of the page. |
| [Circular Progress](https://glowyx-ui.com/docs/components/circular-progress/) | How far something has got, as a ring, with the number or an icon in it. |
| [Connection Notice](https://glowyx-ui.com/docs/components/connection-notice/) | Says that the connection is gone, when it tries again, and that it is back. |
| [Cookie Consent](https://glowyx-ui.com/docs/components/cookie-consent/) | Asks which cookies may be set, keeps the answer and lets people change it. |
| [Dots Loader](https://glowyx-ui.com/docs/components/dots-loader/) | Three dots that move while something is on its way. |
| [Edit Notice](https://glowyx-ui.com/docs/components/edit-notice/) | Says that someone else is editing, or has changed what you are working on. |
| [Empty State](https://glowyx-ui.com/docs/components/empty-state/) | What stands in a list, table or page with nothing in it yet, and what to do. |
| [Error Boundary](https://glowyx-ui.com/docs/components/error-boundary/) | Keeps a crash in one part of a page from taking the rest with it. |
| [Feedback Prompt](https://glowyx-ui.com/docs/components/feedback-prompt/) | Asks how something was: thumbs, faces or 0 to 10, and why, if one wants to say. |
| [Floating Card](https://glowyx-ui.com/docs/components/floating-card/) | A small card in a corner for news or a question, that leaves the page in use. |
| [Grid Loader](https://glowyx-ui.com/docs/components/grid-loader/) | Small squares that light up in a pattern while work goes on. |
| [Inline Message](https://glowyx-ui.com/docs/components/inline-message/) | One short line with a status icon, next to the thing it is about. |
| [Load State](https://glowyx-ui.com/docs/components/load-state/) | Switches a region between loading, content, empty and failed, and says so once. |
| [Loading Overlay](https://glowyx-ui.com/docs/components/loading-overlay/) | Covers one part of a page while it works, and keeps clicks and keys out. |
| [Locked Content](https://glowyx-ui.com/docs/components/locked-content/) | Shows that something is there but needs a sign-in, a plan or a right to be used. |
| [Notification List](https://glowyx-ui.com/docs/components/notification-list/) | Rows of what happened: who, what, when, read or not, and what to do about it. |
| [Password Strength](https://glowyx-ui.com/docs/components/password-strength/) | Shows how good a new password is and what would make it better. |
| [Permission Prompt](https://glowyx-ui.com/docs/components/permission-prompt/) | Explains why before the browser asks for camera, place or notifications. |
| [Presence](https://glowyx-ui.com/docs/components/presence/) | Whether somebody is there: online, away, busy or gone, on an avatar or in text. |
| [Process Steps](https://glowyx-ui.com/docs/components/process-steps/) | Follows a job that runs in steps: what is done, what runs, what failed. |
| [Progress](https://glowyx-ui.com/docs/components/progress/) | A bar that shows how far a task has got, or that it is under way. |
| [Progress Sections](https://glowyx-ui.com/docs/components/progress-sections/) | One whole in its parts: storage by kind, votes, or a sum with a goal. |
| [Pulse Loader](https://glowyx-ui.com/docs/components/pulse-loader/) | Rings of light that spread from a point while something is found or connected. |
| [Quick Exit](https://glowyx-ui.com/docs/components/quick-exit/) | Leaves a sensitive page at once, for people who must not be seen reading it. |
| [Result](https://glowyx-ui.com/docs/components/result/) | Says how something ended: paid, sent, failed, not found, no access. |
| [Result Mark](https://glowyx-ui.com/docs/components/result-mark/) | A large tick, cross or sign that draws itself for the end of a task. |
| [Save Bar](https://glowyx-ui.com/docs/components/save-bar/) | A bar that appears while a form has changes, with Save and Discard. |
| [Selection Bar](https://glowyx-ui.com/docs/components/selection-bar/) | Appears when things are selected, says how many and offers what to do with them. |
| [Setup Checklist](https://glowyx-ui.com/docs/components/setup-checklist/) | The first things to do in a new account, with how far one has got. |
| [Skeleton](https://glowyx-ui.com/docs/components/skeleton/) | A placeholder in the shape of content that is still loading. |
| [Skeleton Layouts](https://glowyx-ui.com/docs/components/skeleton-layouts/) | Loading shapes for text, rows and cards, or for any content you already have. |
| [Spinner](https://glowyx-ui.com/docs/components/spinner/) | A spinning mark that says something is loading. |
| [Status Button](https://glowyx-ui.com/docs/components/status-button/) | A button that shows its action running, done or failed, in its own place. |
| [Task Tray](https://glowyx-ui.com/docs/components/task-tray/) | Uploads, exports and other work that goes on in a corner while people move about. |
| [Toast](https://glowyx-ui.com/docs/components/toast/) | Short messages at the edge of the screen that go away on their own, or wait for an answer. |
| [Toast Extras](https://glowyx-ui.com/docs/components/toast-extras/) | Progress, pictures, two buttons and time left for toasts. |
| [Undo Toast](https://glowyx-ui.com/docs/components/undo-toast/) | Does the thing at once and gives a few seconds to take it back. |
| [Watermark](https://glowyx-ui.com/docs/components/watermark/) | Repeats a word such as Draft or Confidential faintly over what it covers. |

## Charts

| Name | What it is |
|---|---|
| [Adjacency Matrix](https://glowyx-ui.com/docs/components/adjacency-matrix/) | A dense network as a table: a filled cell where row and column are connected. |
| [Arc Diagram](https://glowyx-ui.com/docs/components/arc-diagram/) | A row of names with arcs between those that belong together. |
| [Area Chart](https://glowyx-ui.com/docs/components/area-chart/) | Shows how a total and its parts change over time, stacked, in shares or overlaid. |
| [Bar Chart](https://glowyx-ui.com/docs/components/bar-chart/) | Bars that compare categories or periods, as columns or as ranked rows. |
| [Bar List](https://glowyx-ui.com/docs/components/bar-list/) | A ranked list with a bar behind each name, for top pages, sources or countries. |
| [Bar Race Chart](https://glowyx-ui.com/docs/components/bar-race-chart/) | A ranking that plays through time, with bars growing and changing places. |
| [Box Plot](https://glowyx-ui.com/docs/components/box-plot/) | Compares how groups are spread: middle, middle half, whiskers and outliers. |
| [Bump Chart](https://glowyx-ui.com/docs/components/bump-chart/) | Follows how places in a ranking change over time, with lines or with ribbons. |
| [Calendar Heatmap](https://glowyx-ui.com/docs/components/calendar-heatmap/) | One shade for each day over weeks and months, for habits and activity. |
| [Candlestick Chart](https://glowyx-ui.com/docs/components/candlestick-chart/) | Shows the open, high, low and close of each period, with volume and averages. |
| [Cause Diagram](https://glowyx-ui.com/docs/components/cause-diagram/) | A problem and its causes by group, along one spine. |
| [Chart Annotations](https://glowyx-ui.com/docs/components/chart-annotations/) | Targets, limits, shaded periods, events and notes drawn over a chart. |
| [Chart Axis](https://glowyx-ui.com/docs/components/chart-axis/) | The axes, gridlines and cursor lines of every chart, with labels that never collide. |
| [Chart Export](https://glowyx-ui.com/docs/components/chart-export/) | Saves a chart as PNG, SVG or CSV, copies it, or prints it, exactly as it looks. |
| [Chart Frame](https://glowyx-ui.com/docs/components/chart-frame/) | The base every x and y chart stands on, and the way to build one of your own. |
| [Chart Group](https://glowyx-ui.com/docs/components/chart-group/) | Ties several charts together: one cursor, one range, one legend, one scale. |
| [Chart Legend](https://glowyx-ui.com/docs/components/chart-legend/) | Names the series of a chart, and lets people hide them or single one out. |
| [Chart Panel](https://glowyx-ui.com/docs/components/chart-panel/) | Title, figure, actions and loading, empty and error states around any chart. |
| [Chart Player](https://glowyx-ui.com/docs/components/chart-player/) | Plays a chart through time: a play button, a slider and the date, large. |
| [Chart Selection Box](https://glowyx-ui.com/docs/components/chart-selection-box/) | Draw a box over a chart to pick many points or bars at once, to filter the rest. |
| [Chart Table](https://glowyx-ui.com/docs/components/chart-table/) | The numbers behind a chart as a table that people can open, sort and copy. |
| [Chart Tooltip](https://glowyx-ui.com/docs/components/chart-tooltip/) | The values under the pointer or the keyboard cursor, in a card that never gets cut off. |
| [Chart Zoom](https://glowyx-ui.com/docs/components/chart-zoom/) | Zoom and pan inside a chart by wheel, pinch, drag, buttons or keys. |
| [Cohort Chart](https://glowyx-ui.com/docs/components/cohort-chart/) | How many of each month's new customers are still there later. |
| [Commit Graph](https://glowyx-ui.com/docs/components/commit-graph/) | The history of a project as a list of changes, with its branches as lines beside it. |
| [Control Chart](https://glowyx-ui.com/docs/components/control-chart/) | Watches a process against its usual limits and marks what is out of the ordinary. |
| [Correlation Matrix](https://glowyx-ui.com/docs/components/correlation-matrix/) | How strongly each pair of measures moves together, from -1 to 1. |
| [Density Chart](https://glowyx-ui.com/docs/components/density-chart/) | Smooth curves of how values are spread, or of the share at or below each value. |
| [Difference Chart](https://glowyx-ui.com/docs/components/difference-chart/) | Two lines with the space between them coloured by which one is ahead. |
| [Donut Chart](https://glowyx-ui.com/docs/components/donut-chart/) | Parts of a whole as a ring, with a legend that lists each value and its share. |
| [Dot Map](https://glowyx-ui.com/docs/components/dot-map/) | A light world of dots with places marked on it, and no map service behind it. |
| [Drill-Down Bar Chart](https://glowyx-ui.com/docs/components/drill-bar-chart/) | Bars that open into the parts they are made of, with a way back to the top. |
| [Dumbbell Chart](https://glowyx-ui.com/docs/components/dumbbell-chart/) | Two or more dots joined in each row, to show a gap or a change between them. |
| [Editable Chart](https://glowyx-ui.com/docs/components/editable-chart/) | A line or bars whose values people set by dragging, with the keys or by typing. |
| [Funnel Chart](https://glowyx-ui.com/docs/components/funnel-chart/) | How many get through each step, and where the most are lost. |
| [Heatmap](https://glowyx-ui.com/docs/components/heatmap/) | A table of numbers as shades, to find busy and quiet spots at a glance. |
| [Horizon Chart](https://glowyx-ui.com/docs/components/horizon-chart/) | Dozens of time series in thin rows, by folding high values into stronger layers. |
| [Journey Map](https://glowyx-ui.com/docs/components/journey-map/) | What someone does, thinks and feels on the way through your service, stage by stage. |
| [Line Chart](https://glowyx-ui.com/docs/components/line-chart/) | A trend over an ordered axis or over time, with up to five series, areas, steps, forecasts and names at the ends. |
| [Linear Gauge](https://glowyx-ui.com/docs/components/linear-gauge/) | One reading on a straight scale with ticks, zones and a pointer. |
| [Liquid Gauge](https://glowyx-ui.com/docs/components/liquid-gauge/) | A vessel filled to its level: a tank, a battery, a glass of water. |
| [Live Chart](https://glowyx-ui.com/docs/components/live-chart/) | A line that moves on by itself as new measurements arrive, and can be held. |
| [Lollipop Chart](https://glowyx-ui.com/docs/components/lollipop-chart/) | Dots on thin stems, or alone: a light ranking of many rows. |
| [Marimekko Chart](https://glowyx-ui.com/docs/components/marimekko-chart/) | Shares inside columns whose width shows how big each column is. |
| [Mirror Bar Chart](https://glowyx-ui.com/docs/components/mirror-bar-chart/) | Two sides growing out from a shared middle, such as age groups or money in and out. |
| [Pareto Chart](https://glowyx-ui.com/docs/components/pareto-chart/) | Sorted bars with a rising line of their share, to find the few causes that matter. |
| [Pie Chart](https://glowyx-ui.com/docs/components/pie-chart/) | Two to six parts of a whole as slices, each with its name beside it. |
| [Progress Ring](https://glowyx-ui.com/docs/components/progress-ring/) | One to four goals as rings that close, and go on past 100%. |
| [Pyramid Diagram](https://glowyx-ui.com/docs/components/pyramid-diagram/) | Layers that build on each other, from a broad base to a narrow top. |
| [Radar Chart](https://glowyx-ui.com/docs/components/radar-chart/) | Compares one to three profiles over the same five to eight qualities. |
| [Radial Bar Chart](https://glowyx-ui.com/docs/components/radial-bar-chart/) | A few values as concentric arcs, each on its own track. |
| [Range Area Chart](https://glowyx-ui.com/docs/components/range-area-chart/) | Shows a low and a high for each moment, such as temperatures or a forecast fan. |
| [Range Bar Chart](https://glowyx-ui.com/docs/components/range-bar-chart/) | Bars that float between a start and an end, such as pay bands, shifts or the coldest and warmest of a month. |
| [Ridgeline Chart](https://glowyx-ui.com/docs/components/ridgeline-chart/) | Many overlapping curves on one axis, one row for each group or month. |
| [Sequence Diagram](https://glowyx-ui.com/docs/components/sequence-diagram/) | Who sends what to whom, in order: a sign-in, a payment, an API call. |
| [Share Bar](https://glowyx-ui.com/docs/components/share-bar/) | Parts of a whole on one line: storage used, a budget, a vote. |
| [Slope Chart](https://glowyx-ui.com/docs/components/slope-chart/) | Compares before and after for many things at once with one straight line each. |
| [Small Multiples](https://glowyx-ui.com/docs/components/small-multiples/) | The same small chart once for each group, on shared axes, for honest comparison. |
| [Sparkline](https://glowyx-ui.com/docs/components/sparkline/) | The shape of a trend, small enough to sit beside a number. |
| [Stacked Bar Chart](https://glowyx-ui.com/docs/components/stacked-bar-chart/) | Bars built from parts: totals, shares, answers on a scale, stacks side by side. |
| [Tile Map](https://glowyx-ui.com/docs/components/tile-map/) | A country as equal tiles, so small states count as much as large ones. |
| [Timeline Chart](https://glowyx-ui.com/docs/components/timeline-chart/) | Shows what each machine, person or place was doing when, as spans in lanes. |
| [Tornado Chart](https://glowyx-ui.com/docs/components/tornado-chart/) | Which assumption matters most: bars for low and high around one base result. |
| [Trace Chart](https://glowyx-ui.com/docs/components/trace-chart/) | Nested steps of a request or a run on one time axis, to find where the time went. |
| [Venn Diagram](https://glowyx-ui.com/docs/components/venn-diagram/) | Two or three groups and what they have in common. |
| [Violin Chart](https://glowyx-ui.com/docs/components/violin-chart/) | Shows the full shape of each group's spread, with its median and middle half. |
| [Waffle Chart](https://glowyx-ui.com/docs/components/waffle-chart/) | A share as filled squares out of a hundred, easier to read than an angle. |
| [Waterfall Chart](https://glowyx-ui.com/docs/components/waterfall-chart/) | Explains how a starting value becomes an end value, step by step. |

## Text effects

| Name | What it is |
|---|---|
| [Blur Text](https://glowyx-ui.com/docs/components/blur-text/) | Text that comes into focus word by word, as its colours of light draw together. |
| [Count Up](https://glowyx-ui.com/docs/components/count-up/) | A number that counts up in light, each digit cooling to the text colour as it settles. |
| [Gradient Text](https://glowyx-ui.com/docs/components/gradient-text/) | Text painted with a slowly moving gradient. The words stay real, selectable text. |
| [Media Text](https://glowyx-ui.com/docs/components/media-text/) | Large letters that show a picture, a video or moving light. |
| [Outline Text](https://glowyx-ui.com/docs/components/outline-text/) | Outlined letters that fill with ink on view, hover or scroll, or near the pointer. |
| [Rotating Text](https://glowyx-ui.com/docs/components/rotating-text/) | One word at a time in the same place, for the end of a headline. |
| [Scramble Text](https://glowyx-ui.com/docs/components/scramble-text/) | Text that comes through as static and resolves into words. |
| [Shimmer Text](https://glowyx-ui.com/docs/components/shimmer-text/) | Muted text with a light that crosses it, rests, and crosses again. |
| [Split Text](https://glowyx-ui.com/docs/components/split-text/) | Text that arrives as light, letter by letter, and cools into its own colour. |
| [Spoiler Text](https://glowyx-ui.com/docs/components/spoiler-text/) | Covers a few words until the reader asks to see them. |
| [Text Highlight](https://glowyx-ui.com/docs/components/text-highlight/) | Runs a marker over key words when the reader reaches them. |
| [Text Ring](https://glowyx-ui.com/docs/components/text-ring/) | A round seal of slowly turning text, with an icon or a button in its middle. |
| [Typewriter](https://glowyx-ui.com/docs/components/typewriter/) | Text that types itself, each letter still lit as it lands. |
| [Wave Text](https://glowyx-ui.com/docs/components/wave-text/) | A soft wave that runs through the letters, for waiting or for play. |

## Background effects

| Name | What it is |
|---|---|
| [Aurora](https://glowyx-ui.com/docs/components/aurora/) | Soft, drifting light behind your content. |
| [Beams](https://glowyx-ui.com/docs/components/beams/) | Three beams of light that hang above a section and swing slowly across it. |
| [Grid Pattern](https://glowyx-ui.com/docs/components/grid-pattern/) | A sheet of dots or lines, lit from behind by a passing light. |
| [Media Backdrop](https://glowyx-ui.com/docs/components/media-backdrop/) | A picture or a silent film that fills a section, with words readable on top. |
| [Particles](https://glowyx-ui.com/docs/components/particles/) | Dust in a beam of light: specks glow as the light passes over them, then cool. |
| [Pause Motion](https://glowyx-ui.com/docs/components/pause-motion/) | One button that stops everything moving on the page, and remembers it. |
| [Seeded Art](https://glowyx-ui.com/docs/components/seeded-art/) | A small picture made from a name, for covers and avatars that have none. |
| [Waves](https://glowyx-ui.com/docs/components/waves/) | Slow swells of light along the bottom of a section. |

## Interactive effects

| Name | What it is |
|---|---|
| [Animated List](https://glowyx-ui.com/docs/components/animated-list/) | A list whose items arrive one by one, each lit from behind. |
| [Auto Height](https://glowyx-ui.com/docs/components/auto-height/) | A box that grows and shrinks smoothly when what is in it changes. |
| [Beam Connector](https://glowyx-ui.com/docs/components/beam-connector/) | Lines between any elements, with light that runs along them. |
| [Border Beam](https://glowyx-ui.com/docs/components/border-beam/) | A light that travels around the edge of a card or button. |
| [Click Burst](https://glowyx-ui.com/docs/components/click-burst/) | A small burst of light from the point you click. |
| [Curtain Reveal](https://glowyx-ui.com/docs/components/curtain-reveal/) | The page slides up off a footer that waited below it, or over a title. |
| [Dock](https://glowyx-ui.com/docs/components/dock/) | A bar of icon links or buttons that grow under the pointer, each over a small lamp. |
| [Expanding Card](https://glowyx-ui.com/docs/components/expanding-card/) | A card that grows into a full view of itself and back. |
| [Expanding Panels](https://glowyx-ui.com/docs/components/expanding-panels/) | A row of panels in which the chosen one grows and the others make room. |
| [Flip Card](https://glowyx-ui.com/docs/components/flip-card/) | A card with two sides that turns over when it is asked to. |
| [Floating Reactions](https://glowyx-ui.com/docs/components/floating-reactions/) | Reactions that rise and drift away over a stream or a call. |
| [Glow Border](https://glowyx-ui.com/docs/components/glow-border/) | A line of coloured light round any element: still, breathing or turning. |
| [Hover Fill](https://glowyx-ui.com/docs/components/hover-fill/) | Colour that fills a button or row from the side the pointer comes in. |
| [Hover Highlight](https://glowyx-ui.com/docs/components/hover-highlight/) | A soft pane that glides to the item under the pointer or the focus. |
| [Hover Reveal](https://glowyx-ui.com/docs/components/hover-reveal/) | A picture or card that uncovers more when pointed at, focused or tapped. |
| [Hover Swap](https://glowyx-ui.com/docs/components/hover-swap/) | Button words that roll over to a second line on hover or focus. |
| [Image Trail](https://glowyx-ui.com/docs/components/image-trail/) | Pictures that appear along the pointer's way and fade behind it. |
| [Magnetic](https://glowyx-ui.com/docs/components/magnetic/) | Makes a button lean towards the pointer, with a little light on that side. |
| [Marquee](https://glowyx-ui.com/docs/components/marquee/) | A row or a column of logos, quotes or links that scrolls without end. |
| [Orbit](https://glowyx-ui.com/docs/components/orbit/) | Icons or pictures that circle round something in the middle. |
| [Press Ripple](https://glowyx-ui.com/docs/components/press-ripple/) | A soft wave of light from the point where something is pressed. |
| [Preview List](https://glowyx-ui.com/docs/components/preview-list/) | A list of links that shows a picture of each one as you go through it. |
| [Pulse Ring](https://glowyx-ui.com/docs/components/pulse-ring/) | Rings that spread from a small thing people should notice. |
| [Scroll Scene](https://glowyx-ui.com/docs/components/scroll-scene/) | Holds a stage on the screen while scrolling moves what is on it. |
| [Scroll Stage](https://glowyx-ui.com/docs/components/scroll-stage/) | A screen or video that rises, straightens or grows to full width on scroll. |
| [Scroll Story](https://glowyx-ui.com/docs/components/scroll-story/) | Steps of text scroll past a picture that stays and follows along. |
| [Sideways Scroll](https://glowyx-ui.com/docs/components/sideways-scroll/) | A row of panels that goes sideways while the page scrolls down. |
| [Spotlight Card](https://glowyx-ui.com/docs/components/spotlight-card/) | A card with colour hidden in it, which the pointer lights up. |
| [Sticky Cards](https://glowyx-ui.com/docs/components/sticky-cards/) | Cards that are held at the top and pile up while people scroll. |
| [Tilt Card](https://glowyx-ui.com/docs/components/tilt-card/) | A card that turns towards the pointer while a blade of light slides through it. |

## Animated icons

| Name | What it is |
|---|---|
| [Animated Actions](https://glowyx-ui.com/docs/components/animated-actions/) | The verbs of every toolbar: add, edit, delete, save, search and more. |
| [Animated Alerts](https://glowyx-ui.com/docs/components/animated-alerts/) | Info, warning, success, error and other signs that something matters. |
| [Animated Arrows](https://glowyx-ui.com/docs/components/animated-arrows/) | Arrows and chevrons that lean the way they point. |
| [Animated Communication](https://glowyx-ui.com/docs/components/animated-communication/) | Bells, mail, messages, phones and mentions that call for attention. |
| [Animated Health Icons](https://glowyx-ui.com/docs/components/animated-health/) | Heartbeat, medicine, sport and food for clinics and fitness. |
| [Animated Icon](https://glowyx-ui.com/docs/components/animated-icon/) | The base of every animated icon, and a way to bring your own drawing to life. |
| [Animated Navigation](https://glowyx-ui.com/docs/components/animated-navigation/) | Home, calendar, map pin, globe, log in and out: icons for getting around. |
| [Animated Transfers](https://glowyx-ui.com/docs/components/animated-transfers/) | Download, upload, send, share, refresh, undo and the like. |
| [Animated Weather Icons](https://glowyx-ui.com/docs/components/animated-weather/) | Sun, moon, rain, snow, storm and wind, for forecasts and travel pages. |
| [Cart Fill Icon](https://glowyx-ui.com/docs/components/cart-fill-icon/) | A cart that fills as things are put in and shakes when one is refused. |
| [Chevron Toggle Icon](https://glowyx-ui.com/docs/components/chevron-toggle-icon/) | A chevron that shows whether something is open or closed. |
| [Cloud State Icon](https://glowyx-ui.com/docs/components/cloud-state-icon/) | A cloud that shows saved, saving, offline or a clash. |
| [Copy Check Icon](https://glowyx-ui.com/docs/components/copy-check-icon/) | A copy symbol that turns into a tick once something is copied. |
| [Document State Icon](https://glowyx-ui.com/docs/components/document-state-icon/) | A page that is a draft, in review, signed, published or put away. |
| [Favourite Icons](https://glowyx-ui.com/docs/components/favorite-icons/) | Heart, star, bookmark, thumb and pin that fill when they are chosen. |
| [Icon Swap](https://glowyx-ui.com/docs/components/icon-swap/) | Changes one icon for another with a short movement, whatever the icons are. |
| [Layout Toggle Icons](https://glowyx-ui.com/docs/components/layout-toggle-icons/) | Sidebar, full screen, view and density symbols that show both states. |
| [Level Icons](https://glowyx-ui.com/docs/components/level-icons/) | Battery, wireless and mobile signal that show how much there is. |
| [Menu Close Icon](https://glowyx-ui.com/docs/components/menu-close-icon/) | Menu lines that turn into a cross when the menu opens. |
| [Message State Icon](https://glowyx-ui.com/docs/components/message-state-icon/) | Ticks that tell whether a message was sent, delivered or read. |
| [Open Close Icons](https://glowyx-ui.com/docs/components/open-close-icons/) | Lock, folder, letter, box, book, link, plug and phone in both states. |
| [Parcel State Icon](https://glowyx-ui.com/docs/components/parcel-state-icon/) | A parcel from packed to on its way to handed over, or on its way back. |
| [Play Pause Icon](https://glowyx-ui.com/docs/components/play-pause-icon/) | A play triangle that turns into two pause bars. |
| [Plus Toggle Icon](https://glowyx-ui.com/docs/components/plus-toggle-icon/) | A plus that turns into a minus, a cross or a tick. |
| [Repeat Mode Icon](https://glowyx-ui.com/docs/components/repeat-mode-icon/) | Shows whether a player repeats nothing, the whole list or one song. |
| [Search Close Icon](https://glowyx-ui.com/docs/components/search-close-icon/) | A magnifier that turns into a cross or an arrow while searching. |
| [Send Stop Icon](https://glowyx-ui.com/docs/components/send-stop-icon/) | A send arrow that turns into a stop square while an answer is written. |
| [Slash Toggle Icons](https://glowyx-ui.com/docs/components/slash-toggle-icons/) | Eye, microphone, camera, bell and others that are struck through when off. |
| [Sort Icon](https://glowyx-ui.com/docs/components/sort-icon/) | Shows in a table's heading which way a column is sorted. |
| [Task Status Icon](https://glowyx-ui.com/docs/components/task-status-icon/) | One icon from waiting to working to done or failed. |
| [Theme Icon](https://glowyx-ui.com/docs/components/theme-icon/) | A sun that turns into a moon with the theme, without a flash on loading. |
| [Transfer Progress Icon](https://glowyx-ui.com/docs/components/transfer-progress-icon/) | A download or upload arrow that fills a ring and ends in a tick. |
| [Volume Icon](https://glowyx-ui.com/docs/components/volume-icon/) | A speaker whose waves follow the volume. |

## Chat and AI

| Name | What it is |
|---|---|
| [Agent Plan](https://glowyx-ui.com/docs/components/agent-plan/) | The tasks an agent means to do, ticked off as it goes, for people to check or change. |
| [Agent Question](https://glowyx-ui.com/docs/components/agent-question/) | Lets the assistant ask back: a few choices or your own words, then a line with the answer. |
| [Agent Run List](https://glowyx-ui.com/docs/components/agent-run-list/) | Agents at work side by side: what each does, how far it is, and who waits for you. |
| [Agent Screen](https://glowyx-ui.com/docs/components/agent-screen/) | Watches an agent use a browser or a computer, and lets people take over. |
| [Ask Selection](https://glowyx-ui.com/docs/components/ask-selection/) | Offers to ask about, quote or explain the words somebody has just marked. |
| [Attachment](https://glowyx-ui.com/docs/components/attachment/) | A file in a prompt or a message, with its picture, its upload and a way out. |
| [Change Review](https://glowyx-ui.com/docs/components/change-review/) | Shows what is to change in a text, to accept or reject piece by piece. |
| [Chat Notice](https://glowyx-ui.com/docs/components/chat-notice/) | Says in the chat that an answer failed, stopped or hit a limit, and what to do next. |
| [Conversation](https://glowyx-ui.com/docs/components/conversation/) | Holds the messages of a chat, and follows the answer as it grows. |
| [Conversation List](https://glowyx-ui.com/docs/components/conversation-list/) | The list of past chats: by day, with search, rename, pin and delete. |
| [Conversation Marker](https://glowyx-ui.com/docs/components/conversation-marker/) | A line between messages: a new day, unread, a change of model, or a point to return to. |
| [Generated Image](https://glowyx-ui.com/docs/components/generated-image/) | Keeps the place of a picture that a model is making, then shows it sharp. |
| [Generated Label](https://glowyx-ui.com/docs/components/generated-label/) | Marks what a machine wrote, explains how it came about, and can put it back. |
| [Link Guard](https://glowyx-ui.com/docs/components/link-guard/) | Shows where a link in an answer really leads, before people leave your site. |
| [Mask Painter](https://glowyx-ui.com/docs/components/mask-painter/) | Paint over the part of a picture that should be made anew, and get the mask. |
| [Message](https://glowyx-ui.com/docs/components/message/) | One turn of a chat: who said it, what they said, and what can be done with it. |
| [Message Actions](https://glowyx-ui.com/docs/components/message-actions/) | The small buttons under an answer: copy, try again, good, bad, and more. |
| [Message Editor](https://glowyx-ui.com/docs/components/message-editor/) | Edits a sent prompt in its place, and says what sending it again will do. |
| [Microphone Picker](https://glowyx-ui.com/docs/components/microphone-picker/) | Lets people choose a microphone or a speaker by name, and test it. |
| [Model Mark](https://glowyx-ui.com/docs/components/model-mark/) | A neutral mark for a model or its maker, drawn from its name: no logos needed. |
| [Model Picker](https://glowyx-ui.com/docs/components/model-picker/) | Chooses the model that answers, with what each is good at and how hard it should think. |
| [Model Settings](https://glowyx-ui.com/docs/components/model-settings/) | Sets how a model answers, such as its randomness and length, and shows what is untouched. |
| [Prompt Commands](https://glowyx-ui.com/docs/components/prompt-commands/) | A list that opens as you type / or @ in a prompt, for commands, people and files. |
| [Prompt Input](https://glowyx-ui.com/docs/components/prompt-input/) | The box people write to an assistant in, with room for files, tools and Send. |
| [Prompt Queue](https://glowyx-ui.com/docs/components/prompt-queue/) | Prompts written while the assistant is busy, to reorder, edit or send now. |
| [Prompt Suggestions](https://glowyx-ui.com/docs/components/prompt-suggestions/) | Questions people can ask with one press, before the first message or after an answer. |
| [Prompt Template](https://glowyx-ui.com/docs/components/prompt-template/) | A ready-made prompt with gaps to fill in, so people needn't start from an empty box. |
| [Reasoning](https://glowyx-ui.com/docs/components/reasoning/) | The assistant's thinking, folded away under one line that says how long it took. |
| [Response Comparison](https://glowyx-ui.com/docs/components/response-comparison/) | Two or more answers to one prompt side by side, to read together and choose the better. |
| [Sources](https://glowyx-ui.com/docs/components/sources/) | The pages and documents an answer stands on, as a short list that opens. |
| [Streaming Text](https://glowyx-ui.com/docs/components/streaming-text/) | Shows an answer while it arrives, with the Markdown engine of your choice or none. |
| [Thinking Indicator](https://glowyx-ui.com/docs/components/thinking-indicator/) | Says what the assistant is doing right now, and for how long, until the answer comes. |
| [Tool Approval](https://glowyx-ui.com/docs/components/tool-approval/) | Asks a person before the assistant does something, and shows exactly what it will do. |
| [Tool Call](https://glowyx-ui.com/docs/components/tool-call/) | Shows a tool the assistant used: its state, what went in and what came out. |
| [Tool Picker](https://glowyx-ui.com/docs/components/tool-picker/) | Switches on what the assistant may use in this chat: search, files, connected apps. |
| [Voice Input](https://glowyx-ui.com/docs/components/voice-input/) | A microphone button for a prompt: speak, see that you are heard, and get text or sound. |
| [Voice Orb](https://glowyx-ui.com/docs/components/voice-orb/) | Shows whether a voice assistant listens, thinks or speaks, and moves with the sound. |
| [Voice Picker](https://glowyx-ui.com/docs/components/voice-picker/) | Lets people hear voices and choose one, in a popup or as cards on the page. |
| [Workflow Node](https://glowyx-ui.com/docs/components/workflow-node/) | One step of a workflow, with its name, its state and the points where others join on. |

## Commerce

| Name | What it is |
|---|---|
| [Add to Cart Button](https://glowyx-ui.com/docs/components/add-to-cart-button/) | Puts something in the cart and shows that it is on its way, in, or sold out. |
| [Add-on Picker](https://glowyx-ui.com/docs/components/add-on-picker/) | Adds extras to a dish or a product within limits, each with its price. |
| [Address Check](https://glowyx-ui.com/docs/components/address-check/) | Shows a typed address beside the one the post knows, and lets the customer decide. |
| [Address Display](https://glowyx-ui.com/docs/components/address-display/) | Writes a postal address the way its country does, as text or a card to choose. |
| [Address Form](https://glowyx-ui.com/docs/components/address-form/) | Address fields that follow the chosen country: their order, names and what is needed. |
| [App Store Button](https://glowyx-ui.com/docs/components/app-store-button/) | Leads to your app for a phone or a computer, in a neutral look of its own. |
| [Bundle Picker](https://glowyx-ui.com/docs/components/bundle-picker/) | Offers things that go together, each to take or leave, with one price for all. |
| [Cart](https://glowyx-ui.com/docs/components/cart/) | The shopping cart: its lines, what was removed, its total and the way to pay. |
| [Cart Button](https://glowyx-ui.com/docs/components/cart-button/) | Opens the cart from anywhere and shows how much is in it. |
| [Cart Line](https://glowyx-ui.com/docs/components/cart-line/) | One thing in a cart or an order: picture, choices, quantity, price and remove. |
| [Checkout Section](https://glowyx-ui.com/docs/components/checkout-section/) | One step of a checkout: open to fill in, then folded to what was entered. |
| [Coupon Field](https://glowyx-ui.com/docs/components/coupon-field/) | Takes a discount code, checks it, and lists the codes that count. |
| [Delivery Estimate](https://glowyx-ui.com/docs/components/delivery-estimate/) | Says on the product page when it would arrive, and until when to order for that. |
| [Delivery Tracker](https://glowyx-ui.com/docs/components/delivery-tracker/) | Shows how far an order or parcel has come, when it arrives and what went wrong. |
| [Free Shipping Meter](https://glowyx-ui.com/docs/components/free-shipping-meter/) | Shows how much is missing until free delivery, a gift or a lower price. |
| [Gift Options](https://glowyx-ui.com/docs/components/gift-options/) | Makes an order a gift: wrapping, a message on a card, no prices in the parcel. |
| [Invoice](https://glowyx-ui.com/docs/components/invoice/) | A bill people can read, print and check, with several tax rates and any currency. |
| [Nutrition Table](https://glowyx-ui.com/docs/components/nutrition-table/) | What is in a food by 100 g and by portion, with its ingredients and allergens. |
| [Order Card](https://glowyx-ui.com/docs/components/order-card/) | One past order in a list: its state, day, goods, total and what can be done. |
| [Order Summary](https://glowyx-ui.com/docs/components/order-summary/) | What an order costs, row by row: goods, discount, delivery, tax and the total. |
| [Pay Button](https://glowyx-ui.com/docs/components/pay-button/) | The last button of a checkout: says the sum, pays once, and never leaves it unclear. |
| [Payment Card](https://glowyx-ui.com/docs/components/payment-card/) | Draws a saved bank card: name, last four digits and date. It takes no data. |
| [Payment Field Frame](https://glowyx-ui.com/docs/components/payment-field-frame/) | Makes a payment provider's own card fields look and behave like your other fields. |
| [Payment Mark](https://glowyx-ui.com/docs/components/payment-mark/) | A small neutral mark for a way to pay: card, bank, wallet, invoice or cash. |
| [Payment Method Picker](https://glowyx-ui.com/docs/components/payment-method-picker/) | Chooses how to pay: a saved card, a new one, a bank, a wallet or later. |
| [Payment Schedule](https://glowyx-ui.com/docs/components/payment-schedule/) | Shows what is due when: instalments, a deposit and the rest, or coming renewals. |
| [Pickup Picker](https://glowyx-ui.com/docs/components/pickup-picker/) | Finds a shop or a parcel station near by, with its hours, distance and stock. |
| [Plan Picker](https://glowyx-ui.com/docs/components/plan-picker/) | Chooses or changes a subscription inside an app, and shows what the change costs. |
| [Price](https://glowyx-ui.com/docs/components/price/) | A price in any currency: on sale, from, a range, per month or per kilogram. |
| [Price Tiers](https://glowyx-ui.com/docs/components/price-tiers/) | Shows how the price falls with the number, and which step you are on. |
| [Product Card](https://glowyx-ui.com/docs/components/product-card/) | One product in a list: picture, name, price, stars, colours and a quick add. |
| [Product Filters](https://glowyx-ui.com/docs/components/product-filters/) | Filters a list by brand, size, colour and more, with counts and what is applied. |
| [Product Grid](https://glowyx-ui.com/docs/components/product-grid/) | A list of products in columns that fit, with loading, none found and load more. |
| [Quantity Stepper](https://glowyx-ui.com/docs/components/quantity-stepper/) | Changes how many of something are wanted, down to none, with a bin at one. |
| [Rating Summary](https://glowyx-ui.com/docs/components/rating-summary/) | The average score, how the stars are spread, and a filter by stars. |
| [Returns Picker](https://glowyx-ui.com/docs/components/returns-picker/) | Picks what to send back from an order: which, how many, why, and what comes back. |
| [Review Card](https://glowyx-ui.com/docs/components/review-card/) | One customer's review: stars, words, pictures, what they bought and a reply. |
| [Review Form](https://glowyx-ui.com/docs/components/review-form/) | Lets a customer give stars, words and pictures, and saves what was begun. |
| [Seat Picker](https://glowyx-ui.com/docs/components/seat-picker/) | Chooses seats on a plan of a hall, a bus or a plane, by hand or the best ones free. |
| [Shipping Options](https://glowyx-ui.com/docs/components/shipping-options/) | Chooses how and when an order arrives, by the day it comes and what it costs. |
| [Size Guide](https://glowyx-ui.com/docs/components/size-guide/) | A table of sizes in centimetres and inches that finds the size for your measures. |
| [Sticky Buy Bar](https://glowyx-ui.com/docs/components/sticky-buy-bar/) | Keeps the buy button at hand once the main one has scrolled out of sight. |
| [Stock Status](https://glowyx-ui.com/docs/components/stock-status/) | Says whether something can be bought: in stock, a few left, to order or gone. |
| [Store Credit](https://glowyx-ui.com/docs/components/store-credit/) | Pays a part with a gift card, credit or points, and says what is left to pay. |
| [Subscription Options](https://glowyx-ui.com/docs/components/subscription-options/) | Chooses between buying once and getting it regularly, with how often and what it saves. |
| [Transfer Details](https://glowyx-ui.com/docs/components/transfer-details/) | What to type for a bank transfer, each part to copy, with a code for the bank's app. |
| [Variant Matrix](https://glowyx-ui.com/docs/components/variant-matrix/) | Orders many variants at once: sizes across, colours down, a number in each cell. |
| [Variant Picker](https://glowyx-ui.com/docs/components/variant-picker/) | Chooses colour, size and other options of a product, and shows what is left. |
| [Voucher](https://glowyx-ui.com/docs/components/voucher/) | A coupon or gift card as a thing: its worth, code, terms and until when it holds. |
| [Wishlist Button](https://glowyx-ui.com/docs/components/wishlist-button/) | Saves a product for later with one press, to one list or to a list of your choice. |

## Templates

| Name | What it is |
|---|---|
| [Software Product](https://glowyx-ui.com/docs/templates/software-site/) | A website for a product that teams buy on the web, with prices and a page per feature. |

## Website sections

| Name | What it is |
|---|---|
| [Call to Action in One Row](https://glowyx-ui.com/docs/blocks/cta-bar/) | A slim band with a sentence at one end and the button at the other. |
| [Centred Call to Action](https://glowyx-ui.com/docs/blocks/cta-centered/) | One sentence and one button in a panel in the middle: the usual end of a page. |
| [Changelog](https://glowyx-ui.com/docs/blocks/changelog-page/) | What changed and when: releases by date, with a search and kinds to filter. |
| [Contact Form and Facts](https://glowyx-ui.com/docs/blocks/contact-split/) | The ways to reach you on one side, and a form on the other. |
| [Feature Beside a Picture](https://glowyx-ui.com/docs/blocks/features-split/) | One benefit told in full: the words and a checklist beside a large picture. |
| [Features in a Grid](https://glowyx-ui.com/docs/blocks/features-grid/) | Three to nine short features with an icon each, in a calm grid. |
| [Features in Rows](https://glowyx-ui.com/docs/blocks/features-rows/) | Three or four features in turn, picture and text changing sides from row to row. |
| [Features in Tabs](https://glowyx-ui.com/docs/blocks/features-tabs/) | Switch between a few features; each shows its own picture and points. |
| [Hero with a Screen Below](https://glowyx-ui.com/docs/blocks/hero-screen-below/) | Centred words with a wide product screen beneath, the top of it above the fold. |
| [Legal Page](https://glowyx-ui.com/docs/blocks/legal-page/) | Terms or a privacy notice with numbered clauses, contents and dates of change. |
| [Logos in a Row](https://glowyx-ui.com/docs/blocks/logos-row/) | A quiet row of customer or partner marks under a short sentence. |
| [Page Not Found](https://glowyx-ui.com/docs/blocks/not-found-page/) | Says the address leads nowhere, guesses what was meant and offers a search. |
| [Page Opening](https://glowyx-ui.com/docs/blocks/page-intro-plain/) | The top of an inside page: where people are, its title and one sentence. |
| [Pricing Cards](https://glowyx-ui.com/docs/blocks/pricing-cards/) | Two to four plans side by side with a switch between monthly and yearly. |
| [Pricing Table](https://glowyx-ui.com/docs/blocks/pricing-table/) | Every feature of every plan in one table whose heads stay in view. |
| [Questions in One Column](https://glowyx-ui.com/docs/blocks/questions-accordion/) | Six to ten common questions in a centred column, each opening to its answer. |
| [Site Footer with Columns](https://glowyx-ui.com/docs/blocks/site-footer-columns/) | Your pages in four named columns, with logo, a line of text and the legal row. |
| [Site Header with Menus](https://glowyx-ui.com/docs/blocks/site-header-menus/) | Links that open small panels of pages, each with an icon and a line of text. |
| [Testimonials in a Grid](https://glowyx-ui.com/docs/blocks/testimonials-grid/) | Three to nine customer quotes in cards of equal height, each with a name and a role. |

## App sections

| Name | What it is |
|---|---|
| [Analytics dashboard](https://glowyx-ui.com/docs/blocks/analytics-dashboard/) | A sales dashboard you install and make your own: key numbers, charts, a target and recent orders, built from Glowyx's charts and components. |

## Themes and styles

| Name | What it is |
|---|---|
| [Brand colour presets](https://glowyx-ui.com/docs/themes/preset-brand/) | Eighteen colours for buttons, links and focus, over any theme and any grey. |
| [Clear signals mode](https://glowyx-ui.com/docs/themes/mode-signals/) | Status colours over any theme that people who confuse red and green can tell apart. |
| [Corner presets](https://glowyx-ui.com/docs/themes/preset-radius/) | Seven corner styles, from square to pill, for a page or a part of it. |
| [Density presets](https://glowyx-ui.com/docs/themes/preset-density/) | Four densities that change heights and gaps, never the reading size. |
| [Depth presets](https://glowyx-ui.com/docs/themes/preset-shadow/) | Six kinds of depth: flat, line, quiet, soft, deep and hard. |
| [Field presets](https://glowyx-ui.com/docs/themes/preset-field/) | Four looks for everything people type and pick in: outline, filled, underline, plain. |
| [Focus presets](https://glowyx-ui.com/docs/themes/preset-focus/) | Five focus styles that are all strong enough to find at a glance. |
| [Frosted surfaces](https://glowyx-ui.com/docs/themes/effect-glass/) | Twelve see-through surfaces as classes, on which words stay readable whatever is behind. |
| [Glowyx theme](https://glowyx-ui.com/docs/themes/theme/) | The default Glowyx UI colours and radius for light and dark mode, including the success, warning, info, glow and chart tokens. |
| [Gradients](https://glowyx-ui.com/docs/themes/effect-gradients/) | Seventy-two gradients as classes, each with the text colour that reads on it. |
| [Grey presets](https://glowyx-ui.com/docs/themes/preset-gray/) | Six casts for the greys of a page: neutral, cool, violet, green, sand or clay. |
| [Lines and edges](https://glowyx-ui.com/docs/themes/effect-lines/) | Fourteen edges for boxes and six dividers as classes. |
| [More contrast mode](https://glowyx-ui.com/docs/themes/mode-contrast/) | Lifts any theme to 7:1 text and clear edges when somebody asks for it. |
| [Motion presets](https://glowyx-ui.com/docs/themes/preset-motion/) | Five temperaments, from no movement at all to springy. |
| [Night presets](https://glowyx-ui.com/docs/themes/preset-night/) | Two other darks for any theme: dimmed for long hours, true black for OLED screens. |
| [Shadows](https://glowyx-ui.com/docs/themes/effect-shadows/) | Forty-eight shadows as classes, in eight characters and six heights. |
| [Text size presets](https://glowyx-ui.com/docs/themes/preset-text/) | Four text sizes for a page or a part of it, on top of what the browser is set to. |

## Typography

| Name | What it is |
|---|---|
| [Blockquote](https://glowyx-ui.com/docs/components/blockquote/) | A quotation with its source, from a short line to several paragraphs. |
| [Drop Cap](https://glowyx-ui.com/docs/components/drop-cap/) | A large first letter over several lines at the start of an article. |
| [Fit Text](https://glowyx-ui.com/docs/components/fit-text/) | Sizes a headline, name or number so that it just fills its width or box. |
| [Footnotes](https://glowyx-ui.com/docs/components/footnotes/) | Numbered notes in a text, readable in place and listed at the end. |
| [Heading](https://glowyx-ui.com/docs/components/heading/) | A heading whose level for the page's outline and whose size are chosen apart. |
| [Heading Anchor](https://glowyx-ui.com/docs/components/heading-anchor/) | A heading with an address of its own and a button that copies the link to it. |
| [Icon Text](https://glowyx-ui.com/docs/components/icon-text/) | Puts an icon beside words so that it sits right at any size and on any lines. |
| [Inline Code](https://glowyx-ui.com/docs/components/inline-code/) | A name, value or command from code inside a sentence. |
| [Inline List](https://glowyx-ui.com/docs/components/inline-list/) | Names or facts in one line, joined as the language does: Ana, Ben and 3 more. |
| [Link](https://glowyx-ui.com/docs/components/link/) | A text link with clear looks for reading, menus and pages outside. |
| [Link Overlay](https://glowyx-ui.com/docs/components/link-overlay/) | Makes a whole card or row open one link, with other links in it still working. |
| [List](https://glowyx-ui.com/docs/components/list/) | Bulleted, numbered and icon lists for text, with marks that line up at any length. |
| [Number Text](https://glowyx-ui.com/docs/components/number-text/) | Writes numbers, percentages, units and file sizes as the reader's language does. |
| [Numbered Clauses](https://glowyx-ui.com/docs/components/numbered-clauses/) | Terms and contracts with numbers like 2.1(a), and references that keep up. |
| [Prose](https://glowyx-ui.com/docs/components/prose/) | Styles a whole text from Markdown or a CMS, and leaves components inside it alone. |
| [Pull Quote](https://glowyx-ui.com/docs/components/pull-quote/) | Lifts a sentence out of an article and shows it large beside the text. |
| [Search Highlight](https://glowyx-ui.com/docs/components/search-highlight/) | Marks the words somebody searched for inside a result's text. |
| [Sidenote](https://glowyx-ui.com/docs/components/sidenote/) | Notes, pictures and asides in the margin beside the line they belong to. |
| [Text](https://glowyx-ui.com/docs/components/text/) | A paragraph, line or word in one of the theme's text styles and tones. |
| [Truncate](https://glowyx-ui.com/docs/components/truncate/) | Shortens a name, path or code to one line and shows all of it on demand. |

## Fonts and pairings

| Name | What it is |
|---|---|
| [Abril Fatface](https://glowyx-ui.com/docs/fonts/font-abril-fatface/) | A fat poster serif with fine hairlines, for magazine titles and big numbers. |
| [Academic Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-academic/) | A science serif for titles and text, for papers, theses and teaching. |
| [Alfa Slab One](https://glowyx-ui.com/docs/fonts/font-alfa-slab-one/) | A single, very heavy slab weight, for badges and packaging. |
| [Amiri](https://glowyx-ui.com/docs/fonts/font-amiri/) | A classical Arabic book face with full vowel signs, for poems and scripture. |
| [Anton](https://glowyx-ui.com/docs/fonts/font-anton/) | A single heavy, narrow weight after old adverts, for sale banners. |
| [Archivo](https://glowyx-ui.com/docs/fonts/font-archivo/) | A grotesque from condensed to wide, for headlines and text in one family. |
| [Atkinson Hyperlegible Mono](https://glowyx-ui.com/docs/fonts/font-atkinson-hyperlegible-mono/) | Fixed-width signs that are hard to mix up, for codes people read and type. |
| [Atkinson Hyperlegible Next](https://glowyx-ui.com/docs/fonts/font-atkinson-hyperlegible-next/) | Letters kept hard to mix up, drawn with the Braille Institute for low vision. |
| [Be Vietnam Pro](https://glowyx-ui.com/docs/fonts/font-be-vietnam-pro/) | A clean sans whose Vietnamese accents get as much care as its letters. |
| [Bebas Neue](https://glowyx-ui.com/docs/fonts/font-bebas-neue/) | Tall, narrow capitals with no small letters, for short and loud headlines. |
| [Big Shoulders](https://glowyx-ui.com/docs/fonts/font-big-shoulders/) | Tall, condensed letters drawn for the city of Chicago, for events and large figures. |
| [Bitter](https://glowyx-ui.com/docs/fonts/font-bitter/) | A slab serif made for comfortable reading, even on small screens. |
| [Bodoni Moda](https://glowyx-ui.com/docs/fonts/font-bodoni-moda/) | Hairlines against strong stems, for fashion titles at very large sizes. |
| [Bookish Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-bookish/) | Soft Fraunces titles over plain Source Sans text, for blogs, food and crafts. |
| [Bricolage Grotesque](https://glowyx-ui.com/docs/fonts/font-bricolage-grotesque/) | An expressive grotesque whose odd joints show at large sizes. |
| [Cairo](https://glowyx-ui.com/docs/fonts/font-cairo/) | A modern Arabic sans for headings and brands, with Latin that fits beside it. |
| [Cascadia Code](https://glowyx-ui.com/docs/fonts/font-cascadia-code/) | Microsoft's terminal font, with ligatures and letters for Arabic and Hebrew. |
| [Caveat](https://glowyx-ui.com/docs/fonts/font-caveat/) | Quick handwriting for notes, arrows and remarks beside a picture. |
| [Cinzel](https://glowyx-ui.com/docs/fonts/font-cinzel/) | Roman stone capitals, large and small, for titles of a few words. |
| [Classic Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-classic/) | Garamond for titles and text, in the manner of a printed book. |
| [Clear Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-clear/) | The Atkinson Hyperlegible family throughout, for readers with low vision. |
| [Cormorant Garamond](https://glowyx-ui.com/docs/fonts/font-cormorant-garamond/) | A delicate display serif with tiny small letters, for sizes from 24 px. |
| [Courier Prime](https://glowyx-ui.com/docs/fonts/font-courier-prime/) | A typewriter face in the measure of Courier, for screenplays and letters. |
| [Dancing Script](https://glowyx-ui.com/docs/fonts/font-dancing-script/) | A lively script with letters that bounce, for invitations and small shops. |
| [DM Sans](https://glowyx-ui.com/docs/fonts/font-dm-sans/) | A low-contrast geometric sans, drawn for small text as well as headings. |
| [DM Serif Display](https://glowyx-ui.com/docs/fonts/font-dm-serif-display/) | A confident, high-contrast serif in one weight, for headlines and menus. |
| [Doto](https://glowyx-ui.com/docs/fonts/font-doto/) | Letters made of dots, like a departure board, for clocks and big figures. |
| [EB Garamond](https://glowyx-ui.com/docs/fonts/font-eb-garamond/) | A revival of Garamond's 16th-century book face, with rich small details. |
| [Editorial Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-editorial/) | Elegant Playfair titles with warm Lato text, for magazines and travel. |
| [Elegant Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-elegant/) | Fine Cormorant titles over light Raleway, for hotels and weddings. |
| [Enterprise Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-enterprise/) | IBM Plex for text, code and Arabic, for large tools and reports. |
| [Essay Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-essay/) | Newsreader from title to footnote, for essays and newsletters. |
| [Figtree](https://glowyx-ui.com/docs/fonts/font-figtree/) | A simple, cheerful sans in a small file, for apps and start pages. |
| [Fira Code](https://glowyx-ui.com/docs/fonts/font-fira-code/) | A code font that joins arrows and comparisons into single signs. |
| [Frank Ruhl Libre](https://glowyx-ui.com/docs/fonts/font-frank-ruhl-libre/) | The classic face of Hebrew books and newspapers, now in many weights. |
| [Fraunces](https://glowyx-ui.com/docs/fonts/font-fraunces/) | A soft old-style serif whose quirks you can turn up or down. |
| [Fredoka](https://glowyx-ui.com/docs/fonts/font-fredoka/) | Big, round, cheerful letters for children's sites, with Hebrew too. |
| [Friendly Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-friendly/) | Rounded Nunito for titles and text, for learning, families and health. |
| [Gallery Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-gallery/) | Wide Syne titles with calm Work Sans text, for portfolios and culture. |
| [Geist](https://glowyx-ui.com/docs/fonts/font-geist/) | A crisp, even sans for developer sites, with a code font to match. |
| [Geist Mono](https://glowyx-ui.com/docs/fonts/font-geist-mono/) | A precise fixed-width partner to Geist, for code, figures and small labels. |
| [Google Sans Flex](https://glowyx-ui.com/docs/fonts/font-google-sans-flex/) | Google's sans, with axes for width, slant, roundness and size. |
| [Great Vibes](https://glowyx-ui.com/docs/fonts/font-great-vibes/) | A flowing formal script with large capitals, for weddings and certificates. |
| [Hanken Grotesk](https://glowyx-ui.com/docs/fonts/font-hanken-grotesk/) | A quiet sans in the classic manner, for agencies and portfolios. |
| [Heebo](https://glowyx-ui.com/docs/fonts/font-heebo/) | Roboto's Latin with Hebrew letters to match, for apps in both. |
| [IBM Plex Mono](https://glowyx-ui.com/docs/fonts/font-ibm-plex-mono/) | A code font with typewriter details and an italic of its own. |
| [IBM Plex Sans](https://glowyx-ui.com/docs/fonts/font-ibm-plex-sans/) | An engineered sans with squared details, for enterprise tools and technical writing. |
| [IBM Plex Sans Arabic](https://glowyx-ui.com/docs/fonts/font-ibm-plex-sans-arabic/) | The Arabic companion to IBM Plex Sans, for tools in two languages. |
| [Instrument Sans](https://glowyx-ui.com/docs/fonts/font-instrument-sans/) | A sharp, slightly playful sans that can also be set narrow. |
| [Instrument Serif](https://glowyx-ui.com/docs/fonts/font-instrument-serif/) | A narrow display serif in one weight, for large headlines on launch pages. |
| [Inter](https://glowyx-ui.com/docs/fonts/font-inter/) | A neutral sans drawn for screens, clear in dense tables and small labels. |
| [JetBrains Mono](https://glowyx-ui.com/docs/fonts/font-jetbrains-mono/) | A code font with tall small letters, so code stays legible at small sizes. |
| [Josefin Sans](https://glowyx-ui.com/docs/fonts/font-josefin-sans/) | A 1920s geometric sans with low small letters, for menus and invitations. |
| [Kalam](https://glowyx-ui.com/docs/fonts/font-kalam/) | A pen hand for notes and comics in English and Hindi. |
| [Kanit](https://glowyx-ui.com/docs/fonts/font-kanit/) | A square, modern Thai face without loops, for shops, sport and brands. |
| [Lato](https://glowyx-ui.com/docs/fonts/font-lato/) | A warm sans with half-round details that still looks serious in a report. |
| [Launch Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-launch/) | A narrow serif headline over its sister sans, for landing pages. |
| [Lexend](https://glowyx-ui.com/docs/fonts/font-lexend/) | A widely spaced sans designed to make short texts easier to read. |
| [Libre Baskerville](https://glowyx-ui.com/docs/fonts/font-libre-baskerville/) | A wide Baskerville made for body text, for law, universities and letters. |
| [Limelight](https://glowyx-ui.com/docs/fonts/font-limelight/) | Theatre-poster letters in the style of the 1920s, for cinemas and bars. |
| [Literata](https://glowyx-ui.com/docs/fonts/font-literata/) | A book serif drawn for e-readers, with Greek and Cyrillic as well as Latin. |
| [Lora](https://glowyx-ui.com/docs/fonts/font-lora/) | A serif with brushed curves and moderate contrast, for stories and blogs. |
| [LXGW WenKai TC](https://glowyx-ui.com/docs/fonts/font-lxgw-wenkai-tc/) | A gentle, brush-like kai face for poems and learning in traditional Chinese. |
| [Manrope](https://glowyx-ui.com/docs/fonts/font-manrope/) | A sans between geometric and classic, with clear figures for finance and dashboards. |
| [Many Languages Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-many-languages/) | Noto for text and code, ready to grow by a font for each script. |
| [Martian Mono](https://glowyx-ui.com/docs/fonts/font-martian-mono/) | A wide, sturdy code font that you can also set narrower. |
| [Merriweather](https://glowyx-ui.com/docs/fonts/font-merriweather/) | A sturdy serif with open letters, for long articles on screens. |
| [Mona Sans](https://glowyx-ui.com/docs/fonts/font-mona-sans/) | GitHub's sans, which stretches from narrow to wide for confident headlines. |
| [Montserrat](https://glowyx-ui.com/docs/fonts/font-montserrat/) | A wide sans modelled on old signs in Buenos Aires, for headings and navigation. |
| [Mukta](https://glowyx-ui.com/docs/fonts/font-mukta/) | A friendly sans for Hindi, Marathi and Nepali, with open signs. |
| [Newsreader](https://glowyx-ui.com/docs/fonts/font-newsreader/) | A text serif drawn for news, essays and newsletters read on screens. |
| [Newsroom Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-newsroom/) | Firm sans headlines over a reading serif, for news and long articles. |
| [Noto Naskh Arabic](https://glowyx-ui.com/docs/fonts/font-noto-naskh-arabic/) | Arabic in the traditional naskh style, for articles and longer texts. |
| [Noto Nastaliq Urdu](https://glowyx-ui.com/docs/fonts/font-noto-nastaliq-urdu/) | Urdu in its hanging, sloping nastaliq hand; give its lines plenty of height. |
| [Noto Sans](https://glowyx-ui.com/docs/fonts/font-noto-sans/) | An even sans for sites in many languages, with a sister font for most scripts. |
| [Noto Sans Arabic](https://glowyx-ui.com/docs/fonts/font-noto-sans-arabic/) | A sans for interfaces in Arabic, Persian, Urdu, Pashto and Kurdish. |
| [Noto Sans Armenian](https://glowyx-ui.com/docs/fonts/font-noto-sans-armenian/) | A sans for Armenian, large and small letters, in nine weights. |
| [Noto Sans Bengali](https://glowyx-ui.com/docs/fonts/font-noto-sans-bengali/) | A sans that serves both Bengali and Assamese, for apps and forms. |
| [Noto Sans Devanagari](https://glowyx-ui.com/docs/fonts/font-noto-sans-devanagari/) | A sans for interfaces in Hindi, Marathi, Nepali and Sanskrit. |
| [Noto Sans Ethiopic](https://glowyx-ui.com/docs/fonts/font-noto-sans-ethiopic/) | A sans for the Ethiopic script, as Amharic and Tigrinya use it. |
| [Noto Sans Georgian](https://glowyx-ui.com/docs/fonts/font-noto-sans-georgian/) | A sans for Georgian, from body text to heavy titles. |
| [Noto Sans Gujarati](https://glowyx-ui.com/docs/fonts/font-noto-sans-gujarati/) | An even sans for Gujarati, in apps, shops and forms. |
| [Noto Sans Gurmukhi](https://glowyx-ui.com/docs/fonts/font-noto-sans-gurmukhi/) | A sans for Punjabi as India writes it, in Gurmukhi letters. |
| [Noto Sans Hebrew](https://glowyx-ui.com/docs/fonts/font-noto-sans-hebrew/) | A plain Hebrew sans for apps, in every weight from thin to black. |
| [Noto Sans JP](https://glowyx-ui.com/docs/fonts/font-noto-sans-jp/) | A plain Japanese gothic for interfaces, from thin to black. |
| [Noto Sans Kannada](https://glowyx-ui.com/docs/fonts/font-noto-sans-kannada/) | A sans for Kannada text and controls, normal or narrow. |
| [Noto Sans Khmer](https://glowyx-ui.com/docs/fonts/font-noto-sans-khmer/) | A sans for Khmer, the script of Cambodia, for controls and running text. |
| [Noto Sans KR](https://glowyx-ui.com/docs/fonts/font-noto-sans-kr/) | An even Korean gothic for apps, forms and labels. |
| [Noto Sans Lao](https://glowyx-ui.com/docs/fonts/font-noto-sans-lao/) | A sans for Lao interfaces that matches the Noto one for Thai. |
| [Noto Sans Malayalam](https://glowyx-ui.com/docs/fonts/font-noto-sans-malayalam/) | A sans for the rounded letters of Malayalam, for interfaces and labels. |
| [Noto Sans Mono](https://glowyx-ui.com/docs/fonts/font-noto-sans-mono/) | A plain code font that also covers Greek, Cyrillic and Vietnamese. |
| [Noto Sans Myanmar](https://glowyx-ui.com/docs/fonts/font-noto-sans-myanmar/) | A Unicode sans for Burmese, for apps and sites in Myanmar. |
| [Noto Sans Oriya](https://glowyx-ui.com/docs/fonts/font-noto-sans-oriya/) | A sans for Odia, the script that Unicode calls Oriya. |
| [Noto Sans SC](https://glowyx-ui.com/docs/fonts/font-noto-sans-sc/) | A plain sans for interfaces in simplified Chinese. |
| [Noto Sans Sinhala](https://glowyx-ui.com/docs/fonts/font-noto-sans-sinhala/) | A sans for Sinhala, to stand beside Tamil and English in Sri Lanka. |
| [Noto Sans Tamil](https://glowyx-ui.com/docs/fonts/font-noto-sans-tamil/) | An even sans for Tamil, for apps in India, Sri Lanka and Singapore. |
| [Noto Sans TC](https://glowyx-ui.com/docs/fonts/font-noto-sans-tc/) | A plain sans for interfaces in traditional Chinese, in the forms used in Taiwan. |
| [Noto Sans Telugu](https://glowyx-ui.com/docs/fonts/font-noto-sans-telugu/) | A sans for Telugu interfaces, from light labels to black headlines. |
| [Noto Sans Thai](https://glowyx-ui.com/docs/fonts/font-noto-sans-thai/) | A Thai sans without loops, for menus, buttons and forms. |
| [Noto Serif](https://glowyx-ui.com/docs/fonts/font-noto-serif/) | The serif beside Noto Sans, for reading in Latin, Greek and Cyrillic. |
| [Noto Serif JP](https://glowyx-ui.com/docs/fonts/font-noto-serif-jp/) | A Japanese mincho for articles, books and quiet titles. |
| [Noto Serif KR](https://glowyx-ui.com/docs/fonts/font-noto-serif-kr/) | A Korean myeongjo for books, articles and quiet titles. |
| [Noto Serif SC](https://glowyx-ui.com/docs/fonts/font-noto-serif-sc/) | A Songti serif for long reading in simplified Chinese. |
| [Noto Serif TC](https://glowyx-ui.com/docs/fonts/font-noto-serif-tc/) | A Mingti serif for books and articles in traditional Chinese. |
| [Nunito](https://glowyx-ui.com/docs/fonts/font-nunito/) | A soft sans with rounded ends, for learning, health and families. |
| [Onest](https://glowyx-ui.com/docs/fonts/font-onest/) | A sans that treats Latin and Cyrillic as equals, for interfaces and texts. |
| [Open Sans](https://glowyx-ui.com/docs/fonts/font-open-sans/) | An open, friendly sans for body text, services and emails. |
| [Orbitron](https://glowyx-ui.com/docs/fonts/font-orbitron/) | Squared, futuristic letters for games, clocks and control rooms. |
| [Oswald](https://glowyx-ui.com/docs/fonts/font-oswald/) | A narrow gothic in several weights, for news headlines and tight columns. |
| [Outfit](https://glowyx-ui.com/docs/fonts/font-outfit/) | A geometric sans with a calm rhythm, for wordmarks and landing pages. |
| [Pacifico](https://glowyx-ui.com/docs/fonts/font-pacifico/) | A round brush script with a holiday mood, for names and short signs. |
| [Permanent Marker](https://glowyx-ui.com/docs/fonts/font-permanent-marker/) | Thick felt-pen letters, for a strong word on a sign or label. |
| [Pixelify Sans](https://glowyx-ui.com/docs/fonts/font-pixelify-sans/) | Pixel letters that stay readable in the headings of games and retro pages. |
| [Playfair Display](https://glowyx-ui.com/docs/fonts/font-playfair-display/) | A high-contrast serif for elegant titles; too fine for small text. |
| [Playwrite US Modern](https://glowyx-ui.com/docs/fonts/font-playwrite-us-modern/) | A joined school hand as taught in the US, for writing exercises. |
| [Plus Jakarta Sans](https://glowyx-ui.com/docs/fonts/font-plus-jakarta-sans/) | A round, modern sans with lively shapes, for consumer apps and landing pages. |
| [Poppins](https://glowyx-ui.com/docs/fonts/font-poppins/) | A geometric sans built on near-perfect circles, for short and bold words. |
| [Poster Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-poster/) | Tall capitals over plain Open Sans, for events, sport and film. |
| [Public Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-public/) | Slab titles over a neutral sans, for public services and reports. |
| [Public Sans](https://glowyx-ui.com/docs/fonts/font-public-sans/) | A strong, neutral sans made by the US government for its own websites. |
| [Quicksand](https://glowyx-ui.com/docs/fonts/font-quicksand/) | A light sans of circles and rounded ends, for short words from 16 px. |
| [Quiet Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-quiet/) | Inter for titles and text with JetBrains Mono: a neutral voice for any tool. |
| [Raleway](https://glowyx-ui.com/docs/fonts/font-raleway/) | A slender sans with a crossed w, at home in light headings and portfolios. |
| [Recursive](https://glowyx-ui.com/docs/fonts/font-recursive/) | One family that slides from strict to casual, and from natural to fixed widths. |
| [Roboto](https://glowyx-ui.com/docs/fonts/font-roboto/) | Android's sans, with enough weights and widths for a whole app. |
| [Roboto Condensed](https://glowyx-ui.com/docs/fonts/font-roboto-condensed/) | A narrow Roboto for dense tables, timetables and chart labels. |
| [Roboto Mono](https://glowyx-ui.com/docs/fonts/font-roboto-mono/) | The fixed-width member of the Roboto family, for code and columns of figures. |
| [Roboto Slab](https://glowyx-ui.com/docs/fonts/font-roboto-slab/) | A geometric slab serif with an open rhythm, for headings and technical blogs. |
| [Rubik](https://glowyx-ui.com/docs/fonts/font-rubik/) | A sans with slightly rounded corners, for games and sites in Hebrew. |
| [Sarabun](https://glowyx-ui.com/docs/fonts/font-sarabun/) | A Thai face in the manner of official documents, for forms and letters. |
| [Shantell Sans](https://glowyx-ui.com/docs/fonts/font-shantell-sans/) | A marker hand whose bounce and looseness you can set. |
| [Source Code Pro](https://glowyx-ui.com/docs/fonts/font-source-code-pro/) | A quiet code font that keeps signs such as 0 and O, or 1 and l, well apart. |
| [Source Sans 3](https://glowyx-ui.com/docs/fonts/font-source-sans-3/) | A plain working sans for forms, reports and long documentation. |
| [Source Serif 4](https://glowyx-ui.com/docs/fonts/font-source-serif-4/) | A sober reading serif with shapes for captions, text and headlines. |
| [Space Grotesk](https://glowyx-ui.com/docs/fonts/font-space-grotesk/) | A quirky, technical sans that grew out of Space Mono. |
| [Space Mono](https://glowyx-ui.com/docs/fonts/font-space-mono/) | A geometric fixed-width face with a retro streak, for labels and short titles. |
| [Space Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-space/) | Quirky Space Grotesk titles over neutral Inter, for technology and hardware. |
| [Spectral](https://glowyx-ui.com/docs/fonts/font-spectral/) | A light, elegant text serif for essays and quiet pages. |
| [STIX Two Math](https://glowyx-ui.com/docs/fonts/font-stix-two-math/) | The signs of mathematics, for formulas written in MathML. |
| [STIX Two Text](https://glowyx-ui.com/docs/fonts/font-stix-two-text/) | A serif for science, with the signs and letters that papers need. |
| [Syne](https://glowyx-ui.com/docs/fonts/font-syne/) | An art-centre sans that turns very wide in its boldest weight. |
| [Technical Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-technical/) | Geist with its own code font, for developer tools and documentation. |
| [Two Alphabets Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-two-alphabets/) | Unbounded and Onest, both at home in Latin and Cyrillic. |
| [Unbounded](https://glowyx-ui.com/docs/fonts/font-unbounded/) | Very wide, rounded letters for short titles in Latin and Cyrillic. |
| [Vazirmatn](https://glowyx-ui.com/docs/fonts/font-vazirmatn/) | A Persian and Arabic sans for screens, with Latin letters included. |
| [Victor Mono](https://glowyx-ui.com/docs/fonts/font-victor-mono/) | A slim code font whose italics join up like handwriting. |
| [Work Sans](https://glowyx-ui.com/docs/fonts/font-work-sans/) | A sans after early grotesques, tuned for body text from 14 to 48 px. |
| [Young Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-young/) | Plus Jakarta Sans throughout, with bold weights to carry the titles. |
| [Zen Kaku Gothic New](https://glowyx-ui.com/docs/fonts/font-zen-kaku-gothic-new/) | A calm Japanese gothic with a classic touch, for brands and portfolios. |
| [Zilla Slab](https://glowyx-ui.com/docs/fonts/font-zilla-slab/) | A smooth slab serif with a technical air, for headings and reports. |

## Hooks

| Name | What it is |
|---|---|
| [useAddressState](https://glowyx-ui.com/docs/hooks/use-address-state/) | Keeps filters, sorting, tab and page in the address, so Back and links work. |
| [useAnnounce](https://glowyx-ui.com/docs/hooks/use-announce/) | Says a short message to screen readers, politely and without repeating itself. |
| [useAsyncAction](https://glowyx-ui.com/docs/hooks/use-async-action/) | Runs something that takes time: with its state, its error, and no double sending. |
| [useAsyncOptions](https://glowyx-ui.com/docs/hooks/use-async-options/) | Loads options while a person types: waits, cancels, caches and pages. |
| [useAudioLevel](https://glowyx-ui.com/docs/hooks/use-audio-level/) | Measures how loud a microphone or a player is, from 0 to 1, for drawing a voice. |
| [useAutoAdvance](https://glowyx-ui.com/docs/hooks/use-auto-advance/) | Moves through a few panels by itself, and stops the moment somebody takes over. |
| [useBreakpoint](https://glowyx-ui.com/docs/hooks/use-breakpoint/) | Tells which of Tailwind's widths the window has reached, or picks a value by width. |
| [useClickOutside](https://glowyx-ui.com/docs/hooks/use-click-outside/) | Calls you when somebody presses outside an element, but not when they scroll. |
| [useConfirmPress](https://glowyx-ui.com/docs/hooks/use-confirm-press/) | One press arms, a second confirms: for buttons that must not act by accident. |
| [useConnection](https://glowyx-ui.com/docs/hooks/use-connection/) | Tells whether requests really get through, not only what the browser believes. |
| [useControllableState](https://glowyx-ui.com/docs/hooks/use-controllable-state/) | State that a component keeps itself, or leaves to its owner, with one line. |
| [useCopy](https://glowyx-ui.com/docs/hooks/use-copy/) | Copies text and tells for two seconds whether it worked. |
| [useDataTable](https://glowyx-ui.com/docs/hooks/use-data-table/) | Holds a table's sort, filters, page, selection and columns, and gives its rows. |
| [useDateSegments](https://glowyx-ui.com/docs/hooks/use-date-segments/) | The engine behind date, time and duration fields: one small input for each part. |
| [useDateSettings](https://glowyx-ui.com/docs/hooks/use-date-settings/) | One place to set language, time zone, first weekday and clock for all date pieces. |
| [useDeadline](https://glowyx-ui.com/docs/hooks/use-deadline/) | Counts down to a moment in time, right even after the computer has slept. |
| [useDebouncedCallback](https://glowyx-ui.com/docs/hooks/use-debounced-callback/) | Waits for a pause before it calls your function, and cleans up after itself. |
| [useDebouncedValue](https://glowyx-ui.com/docs/hooks/use-debounced-value/) | A value that follows another once it has been quiet for a while. |
| [useDismissed](https://glowyx-ui.com/docs/hooks/use-dismissed/) | Remembers that somebody closed a thing, and when it may come back. |
| [useDocumentOrder](https://glowyx-ui.com/docs/hooks/use-document-order/) | Numbers things that stand anywhere in a page by their order in it. |
| [useDocumentTitle](https://glowyx-ui.com/docs/hooks/use-document-title/) | Sets the tab's title, for a number that changes or a call that comes in. |
| [useDraft](https://glowyx-ui.com/docs/hooks/use-draft/) | Keeps a half-filled form on the device and offers it back after a reload. |
| [useDragGesture](https://glowyx-ui.com/docs/hooks/use-drag-gesture/) | Follows a drag by mouse, pen or finger without stealing the page's scrolling. |
| [useDragOrder](https://glowyx-ui.com/docs/hooks/use-drag-order/) | Lets people put things in another order by pointer, by touch and from the keyboard. |
| [useEdgeInset](https://glowyx-ui.com/docs/hooks/use-edge-inset/) | Lets bars fixed to an edge make room for each other and for what has focus. |
| [useElapsed](https://glowyx-ui.com/docs/hooks/use-elapsed/) | Counts the time since a moment, once a second, and stops when the work does. |
| [useElementSize](https://glowyx-ui.com/docs/hooks/use-element-size/) | The width and height of an element, as they change. |
| [useEnterExit](https://glowyx-ui.com/docs/hooks/use-enter-exit/) | Keeps an element on the page until its way out has been drawn, then removes it. |
| [useEventDrag](https://glowyx-ui.com/docs/hooks/use-event-drag/) | Moves, stretches and draws events by pointer, touch and keyboard, with a preview. |
| [useEventListener](https://glowyx-ui.com/docs/hooks/use-event-listener/) | Adds an event listener to the window, the document or an element, and removes it. |
| [useFavicon](https://glowyx-ui.com/docs/hooks/use-favicon/) | Puts a dot, a number or progress on the icon in the browser's tab. |
| [useFieldGroup](https://glowyx-ui.com/docs/hooks/use-field-group/) | Lets a control made of several inputs act as one inside Field and Form. |
| [useFileDrop](https://glowyx-ui.com/docs/hooks/use-file-drop/) | Takes files that people drop on an element or paste, and nothing else. |
| [useFitScale](https://glowyx-ui.com/docs/hooks/use-fit-scale/) | Gives the factor that fits a screen of a fixed width into the room it has. |
| [useFocusTrap](https://glowyx-ui.com/docs/hooks/use-focus-trap/) | Keeps focus in a part of the page and gives it back afterwards. |
| [useFocusWithin](https://glowyx-ui.com/docs/hooks/use-focus-within/) | Tells whether focus is anywhere inside an element, and when it has truly left. |
| [useFormSubmit](https://glowyx-ui.com/docs/hooks/use-form-submit/) | Sends a form once, keeps its state and sorts the reply into field and form errors. |
| [useFullscreen](https://glowyx-ui.com/docs/hooks/use-fullscreen/) | Shows one element over the whole screen, and says when that begins and ends. |
| [useGridCells](https://glowyx-ui.com/docs/hooks/use-grid-cells/) | Moves the focus between the cells of a grid and marks a range of them. |
| [useHash](https://glowyx-ui.com/docs/hooks/use-hash/) | The part of the address after #, to open a tab or an answer from a link. |
| [useHeldKey](https://glowyx-ui.com/docs/hooks/use-held-key/) | Tells whether a key such as Shift or Alt is held down, and never gets stuck. |
| [useHotkey](https://glowyx-ui.com/docs/hooks/use-hotkey/) | Runs something on a shortcut such as mod+k, on every keyboard layout. |
| [useHydrated](https://glowyx-ui.com/docs/hooks/use-hydrated/) | Tells whether React has taken over the page, for what only a browser knows. |
| [useIdle](https://glowyx-ui.com/docs/hooks/use-idle/) | Tells when nobody has touched the page for a while, in any of its tabs. |
| [useImageColors](https://glowyx-ui.com/docs/hooks/use-image-colors/) | Finds a picture's main colours, and tones of them that text can be read on. |
| [useImageStatus](https://glowyx-ui.com/docs/hooks/use-image-status/) | Says whether a picture is loading, loaded or broken, on server-rendered pages too. |
| [useInputKind](https://glowyx-ui.com/docs/hooks/use-input-kind/) | Tells whether somebody is using the keyboard, a mouse, a pen or a finger just now. |
| [useInterval](https://glowyx-ui.com/docs/hooks/use-interval/) | Repeats something at a steady pace, and rests when you want it to. |
| [useInView](https://glowyx-ui.com/docs/hooks/use-in-view/) | Whether an element is on screen. |
| [useIsCut](https://glowyx-ui.com/docs/hooks/use-is-cut/) | Tells whether a text is cut off by its box, and keeps telling as either changes. |
| [useIsomorphicLayoutEffect](https://glowyx-ui.com/docs/hooks/use-isomorphic-layout-effect/) | A layout effect that doesn't warn when a server renders it on React 18. |
| [useKeyboardInset](https://glowyx-ui.com/docs/hooks/use-keyboard-inset/) | How much of the page the phone's keyboard covers, so a bar can stay above it. |
| [useLayoutMotion](https://glowyx-ui.com/docs/hooks/use-layout-motion/) | Lets elements glide from where they were to where a render puts them. |
| [useLeaveGuard](https://glowyx-ui.com/docs/hooks/use-leave-guard/) | Asks before unsaved work is lost by a link, the back button or a closed tab. |
| [useLongPress](https://glowyx-ui.com/docs/hooks/use-long-press/) | Notices when somebody holds an element down, without a stray click after it. |
| [useMediaQuery](https://glowyx-ui.com/docs/hooks/use-media-query/) | Tells whether a CSS media query matches, and follows it while it changes. |
| [useMediaState](https://glowyx-ui.com/docs/hooks/use-media-state/) | Follows a video or audio element: playing, time, length, volume, speed, errors. |
| [useMergedRefs](https://glowyx-ui.com/docs/hooks/use-merged-refs/) | Gives one element to several refs: the caller's, your own and a hook's. |
| [useMoney](https://glowyx-ui.com/docs/hooks/use-money/) | Sets currency, locale and tax wording once for every price below it. |
| [useMotionScope](https://glowyx-ui.com/docs/hooks/use-motion-scope/) | Whether the page, or a part of it, has been asked to stand still. |
| [useNow](https://glowyx-ui.com/docs/hooks/use-now/) | The current time and the current day, ticking only as often as needed, safe on a server. |
| [useObjectUrl](https://glowyx-ui.com/docs/hooks/use-object-url/) | Gives a chosen file an address to show it by, and frees it when it is done with. |
| [useOptimisticValue](https://glowyx-ui.com/docs/hooks/use-optimistic-value/) | Shows a change at once, sends the last one, and goes back when saving fails. |
| [useOverflowItems](https://glowyx-ui.com/docs/hooks/use-overflow-items/) | Finds out how many items of a row fit, so that the rest can go into a menu. |
| [usePageVisible](https://glowyx-ui.com/docs/hooks/use-page-visible/) | Whether the browser tab is visible. |
| [usePanZoom](https://glowyx-ui.com/docs/hooks/use-pan-zoom/) | Moves and enlarges what is in a frame by pointer, wheel, pinch and keys. |
| [usePasskey](https://glowyx-ui.com/docs/hooks/use-passkey/) | Signs in with a passkey or makes one, and turns failures into plain reasons. |
| [usePointerDrag](https://glowyx-ui.com/docs/hooks/use-pointer-drag/) | Follows a finger, pen or mouse over an area, as fractions of its size. |
| [usePrevious](https://glowyx-ui.com/docs/hooks/use-previous/) | The value a prop or state had before its last change. |
| [usePrint](https://glowyx-ui.com/docs/hooks/use-print/) | Prints one part of the page as it looks, without the rest. |
| [useRecords](https://glowyx-ui.com/docs/hooks/use-records/) | Changes a list at once, sends each change, and puts it back when that fails. |
| [useReducedMotion](https://glowyx-ui.com/docs/hooks/use-reduced-motion/) | Whether the user has asked their system for reduced motion. |
| [useRemembered](https://glowyx-ui.com/docs/hooks/use-remembered/) | Remembers a small choice, such as a panel's width, over visits and tabs. |
| [useResend](https://glowyx-ui.com/docs/hooks/use-resend/) | Lets people ask for a mail or code again, with a wait that survives a reload. |
| [useResizeHandle](https://glowyx-ui.com/docs/hooks/use-resize-handle/) | Makes a separator that people drag, or move with the keys, to change a size. |
| [useResizeObserver](https://glowyx-ui.com/docs/hooks/use-resize-observer/) | Runs a function when an element changes its size, without rendering. |
| [useRouterLinks](https://glowyx-ui.com/docs/hooks/use-router-links/) | Lets your router open the plain links of a page, whoever wrote them. |
| [useRovingFocus](https://glowyx-ui.com/docs/hooks/use-roving-focus/) | One tab stop for a group of controls, and arrow keys to move inside it. |
| [useScrollLock](https://glowyx-ui.com/docs/hooks/use-scroll-lock/) | Keeps the page behind from scrolling, without a jump, until the last one lets go. |
| [useScrollProgress](https://glowyx-ui.com/docs/hooks/use-scroll-progress/) | Calls you with a number from 0 to 1 as an element travels through the view. |
| [useScrollRestore](https://glowyx-ui.com/docs/hooks/use-scroll-restore/) | Brings a scrolling area back to where it was when people return to a page. |
| [useScrollSpy](https://glowyx-ui.com/docs/hooks/use-scroll-spy/) | Tells which section of a page the reader is in. |
| [useScrollState](https://glowyx-ui.com/docs/hooks/use-scroll-state/) | Tells whether the page or an area is at its start, at its end, and which way it moves. |
| [useSmoothText](https://glowyx-ui.com/docs/hooks/use-smooth-text/) | Lets text that arrives in lumps appear at an even pace, without falling behind. |
| [useSound](https://glowyx-ui.com/docs/hooks/use-sound/) | Plays a short sound for an event, once people have allowed it with a press. |
| [useStableCallback](https://glowyx-ui.com/docs/hooks/use-stable-callback/) | A function that keeps its identity and still sees the newest props and state. |
| [useSteadyPending](https://glowyx-ui.com/docs/hooks/use-steady-pending/) | Turns a loading flag into one that never flickers: it waits, then stays a moment. |
| [useSteps](https://glowyx-ui.com/docs/hooks/use-steps/) | Keeps the place in a list of steps: where you are, what is done, where you may go. |
| [useStepUp](https://glowyx-ui.com/docs/hooks/use-step-up/) | Runs a sensitive action, asks who you are if the server wants it, then runs it again. |
| [useStickToBottom](https://glowyx-ui.com/docs/hooks/use-stick-to-bottom/) | Keeps a scrolling area at its end while it grows, until the reader scrolls away. |
| [useTargetRect](https://glowyx-ui.com/docs/hooks/use-target-rect/) | Follows where an element is on screen, also when it mounts late or moves. |
| [useTextFit](https://glowyx-ui.com/docs/hooks/use-text-fit/) | Finds the largest font size at which a text still fits its box. |
| [useTextFormat](https://glowyx-ui.com/docs/hooks/use-text-format/) | Formats a text while people type it, keeps the caret in its place, and gives you the plain value. |
| [useThemeReveal](https://glowyx-ui.com/docs/hooks/use-theme-reveal/) | Lets a new theme spread over the page from the button that chose it. |
| [useThrottledCallback](https://glowyx-ui.com/docs/hooks/use-throttled-callback/) | Calls your function at most once in a while, or once a frame, however often it fires. |
| [useTimeout](https://glowyx-ui.com/docs/hooks/use-timeout/) | Runs something once after a while, unless the component goes away first. |
| [useToggle](https://glowyx-ui.com/docs/hooks/use-toggle/) | On and off, or the next of a few values, with functions safe to hand to onClick. |
| [useTree](https://glowyx-ui.com/docs/hooks/use-tree/) | The state and the keys of a tree: what is open, chosen, ticked and in focus. |
| [useUndo](https://glowyx-ui.com/docs/hooks/use-undo/) | State with undo and redo, in steps that a person would call one step. |
| [useVirtualRows](https://glowyx-ui.com/docs/hooks/use-virtual-rows/) | Works out which rows of a long list are on screen, with rows of any height. |
| [useVoiceRecorder](https://glowyx-ui.com/docs/hooks/use-voice-recorder/) | Records the microphone and hands you the sound, with its permission and its errors. |
| [useWakeLock](https://glowyx-ui.com/docs/hooks/use-wake-lock/) | Keeps the screen from going dark while somebody cooks, presents or scans. |
| [useWhyRender](https://glowyx-ui.com/docs/hooks/use-why-render/) | Writes to the console which prop or state made a component render, in development. |
| [useWindowSize](https://glowyx-ui.com/docs/hooks/use-window-size/) | The width and height of the window, at most once a frame. |

<!-- /sync:catalogue -->

Missing something? [Request a component](https://github.com/chrisholloway5/glowyx-ui/issues/new?template=component_request.yml).
