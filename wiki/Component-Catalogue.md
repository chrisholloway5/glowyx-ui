# Component catalogue

Everything in Glowyx UI, by what it is for. The names link to the docs, where each component has a live preview, its code, its props and accessibility notes. The [Roadmap](Roadmap) says what comes next.

Templates aren't in the npm package. Copy one with the shadcn CLI, as in `npx shadcn@latest add https://chrisholloway5.github.io/glowyx-ui/r/analytics-dashboard.json`.

<!-- sync:catalogue -->

## Forms and inputs

| Name | What it is |
|---|---|
| [Autocomplete](https://chrisholloway5.github.io/glowyx-ui/docs/components/autocomplete/) | A text input that suggests as you type, but accepts anything you write. |
| [Button](https://chrisholloway5.github.io/glowyx-ui/docs/components/button/) | A button in six variants, three heights and four icon sizes, with a loading state that keeps focus and its name. |
| [Button Group](https://chrisholloway5.github.io/glowyx-ui/docs/components/button-group/) | Joins buttons, inputs and selects that act together into one shape. |
| [Character Count](https://chrisholloway5.github.io/glowyx-ui/docs/components/character-count/) | Says how many characters or words are left in a field, and when it is too many. |
| [Checkbox](https://chrisholloway5.github.io/glowyx-ui/docs/components/checkbox/) | A checkbox with an indeterminate state, and a group a parent checkbox can check all at once. |
| [Checkbox List](https://chrisholloway5.github.io/glowyx-ui/docs/components/checkbox-list/) | Checkboxes with select all, none of these, a limit and more on demand. |
| [Choice Card](https://chrisholloway5.github.io/glowyx-ui/docs/components/choice-card/) | Radio buttons, checkboxes and switches as whole cards, with a title and a picture. |
| [Choice Chips](https://chrisholloway5.github.io/glowyx-ui/docs/components/choice-chips/) | Short options as chips to pick one or several, with counts and icons. |
| [Code Field](https://chrisholloway5.github.io/glowyx-ui/docs/components/code-field/) | A field for JSON, CSS or a formula with line numbers, checks and tidy indents. |
| [Color Picker](https://chrisholloway5.github.io/glowyx-ui/docs/components/color-picker/) | Chooses any colour by area, sliders, number, swatch or from the screen. |
| [Color Swatch Picker](https://chrisholloway5.github.io/glowyx-ui/docs/components/color-swatch-picker/) | Picks one colour, or several, from a set of swatches with names. |
| [Combobox](https://chrisholloway5.github.io/glowyx-ui/docs/components/combobox/) | A select you can type in to filter the options. |
| [Conditional Fields](https://chrisholloway5.github.io/glowyx-ui/docs/components/conditional-fields/) | Shows further questions when an answer asks for them, and forgets them otherwise. |
| [Copy Button](https://chrisholloway5.github.io/glowyx-ui/docs/components/copy-button/) | Copies text to the clipboard and says that it did. |
| [Copy Field](https://chrisholloway5.github.io/glowyx-ui/docs/components/copy-field/) | Shows a link, a key or a command to take away, with a button that copies it. |
| [Country Select](https://chrisholloway5.github.io/glowyx-ui/docs/components/country-select/) | Picks a country by name in any language, by code or by an older name. |
| [Currency Input](https://chrisholloway5.github.io/glowyx-ui/docs/components/currency-input/) | An amount of money, typed as people write it and kept exact. |
| [Email Field](https://chrisholloway5.github.io/glowyx-ui/docs/components/email-field/) | An e-mail input that notices a mistyped provider and offers the right one. |
| [Error Summary](https://chrisholloway5.github.io/glowyx-ui/docs/components/error-summary/) | Lists what is wrong with a form after a submit, with a link to each field. |
| [Expanding Button](https://chrisholloway5.github.io/glowyx-ui/docs/components/expanding-button/) | An icon button that opens to show its words when it matters. |
| [Field](https://chrisholloway5.github.io/glowyx-ui/docs/components/field/) | Wires a control to its label, description and error message, and groups controls in a fieldset. |
| [Field Trigger](https://chrisholloway5.github.io/glowyx-ui/docs/components/field-trigger/) | The closed look of a select for any popup: a table, a tree, a map or your own list. |
| [File Upload](https://chrisholloway5.github.io/glowyx-ui/docs/components/file-upload/) | Chooses files by button, drop or paste, checks them and shows how each upload goes. |
| [Form](https://chrisholloway5.github.io/glowyx-ui/docs/components/form/) | A form that shows the error of every wrong field on submit and focuses the first. |
| [Form Layout](https://chrisholloway5.github.io/glowyx-ui/docs/components/form-layout/) | Sections, columns and action rows that keep long forms easy to read. |
| [Icon Button](https://chrisholloway5.github.io/glowyx-ui/docs/components/icon-button/) | A button with only an icon, that always has a name and shows it in a tooltip. |
| [Info Tip](https://chrisholloway5.github.io/glowyx-ui/docs/components/info-tip/) | A small button beside a label that explains a term, by mouse, finger and keys. |
| [Inline Edit](https://chrisholloway5.github.io/glowyx-ui/docs/components/inline-edit/) | Text that turns into a field where it stands, and saves or takes back the change. |
| [Input](https://chrisholloway5.github.io/glowyx-ui/docs/components/input/) | A text field with a visible focus ring and an invalid state. |
| [Input Group](https://chrisholloway5.github.io/glowyx-ui/docs/components/input-group/) | One frame around an input with icons, text, buttons or a select at its sides. |
| [Label](https://chrisholloway5.github.io/glowyx-ui/docs/components/label/) | A form label that dims when its control is disabled. |
| [Like Button](https://chrisholloway5.github.io/glowyx-ui/docs/components/like-button/) | A like with its count, that answers at once and can be taken back. |
| [Listbox](https://chrisholloway5.github.io/glowyx-ui/docs/components/listbox/) | A list that is always open, to choose one or many with mouse or keys. |
| [Masked Input](https://chrisholloway5.github.io/glowyx-ui/docs/components/masked-input/) | Shapes a number with a fixed pattern while it is typed: IBAN, tax or licence number. |
| [Mention Text](https://chrisholloway5.github.io/glowyx-ui/docs/components/mention-text/) | Shows a stored text with its mentions as names or links, on a server too. |
| [Multi Select](https://chrisholloway5.github.io/glowyx-ui/docs/components/multi-select/) | Chooses several options from a list and shows them as chips in the field. |
| [Native Select](https://chrisholloway5.github.io/glowyx-ui/docs/components/native-select/) | The browser's own select in our look: light, and at its best on phones. |
| [Number Field](https://chrisholloway5.github.io/glowyx-ui/docs/components/number-field/) | A number input with minus and plus buttons, limits and formatting. |
| [Number Pad](https://chrisholloway5.github.io/glowyx-ui/docs/components/number-pad/) | Large number keys for an amount or a code, at a till, on a tablet or a phone. |
| [Number Scrub](https://chrisholloway5.github.io/glowyx-ui/docs/components/number-scrub/) | Changes a number by dragging its label sideways, as design tools do. |
| [Opinion Scale](https://chrisholloway5.github.io/glowyx-ui/docs/components/opinion-scale/) | Asks for an opinion from 0 to 10, or in words from never to always. |
| [OTP Field](https://chrisholloway5.github.io/glowyx-ui/docs/components/otp-field/) | Boxes for a one-time code that fills from a text message, a paste or typing. |
| [Password Field](https://chrisholloway5.github.io/glowyx-ui/docs/components/password-field/) | A password input with a button that shows or hides what was typed. |
| [Phone Input](https://chrisholloway5.github.io/glowyx-ui/docs/components/phone-input/) | A phone number in any form people write it, stored as one international number. |
| [Preference Matrix](https://chrisholloway5.github.io/glowyx-ui/docs/components/preference-matrix/) | A table of switches or ticks: what against where, or who against what. |
| [Question Flow](https://chrisholloway5.github.io/glowyx-ui/docs/components/question-flow/) | Asks one question at a time and chooses the next by the answer. |
| [Radio Group](https://chrisholloway5.github.io/glowyx-ui/docs/components/radio-group/) | A set of options where only one can be chosen. |
| [Range Filter](https://chrisholloway5.github.io/glowyx-ui/docs/components/range-filter/) | From and to: two fields, a slider and bars that show how many results lie where. |
| [Ranking List](https://chrisholloway5.github.io/glowyx-ui/docs/components/ranking-list/) | Puts options in order of importance by dragging, buttons or typed numbers. |
| [Rating](https://chrisholloway5.github.io/glowyx-ui/docs/components/rating/) | Gives or shows a rating with stars, or with any icon of your own. |
| [Resizable Textarea](https://chrisholloway5.github.io/glowyx-ui/docs/components/resizable-textarea/) | A text area with a handle that also works by finger and by keys, and row limits. |
| [Save Status](https://chrisholloway5.github.io/glowyx-ui/docs/components/save-status/) | Says that a field or page saves itself: saving, saved, or not saved with a retry. |
| [Search Field](https://chrisholloway5.github.io/glowyx-ui/docs/components/search-field/) | A search input with a clear button, a loading state and a shortcut to reach it. |
| [Searchable Select](https://chrisholloway5.github.io/glowyx-ui/docs/components/searchable-select/) | A select whose popup has a search field: looks like a button, finds like a combobox. |
| [Segmented Control](https://chrisholloway5.github.io/glowyx-ui/docs/components/segmented-control/) | One choice out of a few, all visible, that takes effect at once. |
| [Select](https://chrisholloway5.github.io/glowyx-ui/docs/components/select/) | Pick one option, or several, from a list that opens from a button. |
| [Settings List](https://chrisholloway5.github.io/glowyx-ui/docs/components/settings-list/) | Rows of settings, each with its label at one side and its control at the other, for preferences and account pages. |
| [Slider](https://chrisholloway5.github.io/glowyx-ui/docs/components/slider/) | Pick a value or a range by dragging or with the arrow keys. |
| [Slider Scale](https://chrisholloway5.github.io/glowyx-ui/docs/components/slider-scale/) | Adds marks, labels, a value bubble and a number field to a slider. |
| [Spam Trap](https://chrisholloway5.github.io/glowyx-ui/docs/components/spam-trap/) | Keeps simple robots out of a form without a puzzle for people. |
| [Split Button](https://chrisholloway5.github.io/glowyx-ui/docs/components/split-button/) | A main action with a second button that opens the other ways to do it. |
| [Switch](https://chrisholloway5.github.io/glowyx-ui/docs/components/switch/) | An on/off control for settings that take effect at once. |
| [Tags Input](https://chrisholloway5.github.io/glowyx-ui/docs/components/tags-input/) | Turns typed or pasted words into tags: labels, keywords, e-mail addresses. |
| [Textarea](https://chrisholloway5.github.io/glowyx-ui/docs/components/textarea/) | A multi-line text field that can grow with its content. |
| [Toggle](https://chrisholloway5.github.io/glowyx-ui/docs/components/toggle/) | A button that stays pressed until it is pressed again. |
| [Toggle Group](https://chrisholloway5.github.io/glowyx-ui/docs/components/toggle-group/) | A row of toggles where one or several can be pressed. |

## Dates and times

| Name | What it is |
|---|---|
| [Calendar](https://chrisholloway5.github.io/glowyx-ui/docs/components/calendar/) | A month to pick a day from, or several days, with keys, limits and marks. |
| [Calendar Parts](https://chrisholloway5.github.io/glowyx-ui/docs/components/calendar-parts/) | The month, its header, its keys and its days: what all calendars here are made of. |
| [Date Field](https://chrisholloway5.github.io/glowyx-ui/docs/components/date-field/) | A date typed part by part, in the order the reader's language writes it. |
| [Date Picker](https://chrisholloway5.github.io/glowyx-ui/docs/components/date-picker/) | A date to type or to pick from a calendar that opens below the field. |
| [Date Presets](https://chrisholloway5.github.io/glowyx-ui/docs/components/date-presets/) | Ready periods such as the last 7 days, as a list or chips beside a calendar. |
| [Date Range Field](https://chrisholloway5.github.io/glowyx-ui/docs/components/date-range-field/) | A start and an end typed into one frame, checked as one range. |
| [Date Range Picker](https://chrisholloway5.github.io/glowyx-ui/docs/components/date-range-picker/) | A first and a last day in one field, with two months and ready periods. |
| [Date Strip](https://chrisholloway5.github.io/glowyx-ui/docs/components/date-strip/) | One row of days to pick from, a week at a time, for phones and narrow places. |
| [Local Time](https://chrisholloway5.github.io/glowyx-ui/docs/components/local-time/) | A moment shown as date and time in the reader's own zone, or in several at once. |
| [Month Picker](https://chrisholloway5.github.io/glowyx-ui/docs/components/month-picker/) | A month, a quarter or a year, or a span of them, from one small grid. |
| [Opening Hours](https://chrisholloway5.github.io/glowyx-ui/docs/components/opening-hours/) | Whether a place is open now, when that changes, and its hours of the week. |
| [Period Picker](https://chrisholloway5.github.io/glowyx-ui/docs/components/period-picker/) | A report's period with its comparison: last 30 days against the 30 days before. |
| [Range Calendar](https://chrisholloway5.github.io/glowyx-ui/docs/components/range-calendar/) | A calendar to pick a first and a last day, over as many months as it takes. |
| [Relative Time](https://chrisholloway5.github.io/glowyx-ui/docs/components/relative-time/) | How long ago or how soon, in the reader's language, kept up to date by itself. |
| [Time Field](https://chrisholloway5.github.io/glowyx-ui/docs/components/time-field/) | A time of day typed part by part, on a 12 or a 24 hour clock. |
| [Time Picker](https://chrisholloway5.github.io/glowyx-ui/docs/components/time-picker/) | A time to type or to pick, from a list of steps or from columns. |
| [Time Zone Select](https://chrisholloway5.github.io/glowyx-ui/docs/components/time-zone-select/) | Find a time zone by city, country, short name or offset, with its time right now. |
| [Timer](https://chrisholloway5.github.io/glowyx-ui/docs/components/timer/) | A stopwatch or a set time that runs down, with start, pause and laps. |
| [Week Picker](https://chrisholloway5.github.io/glowyx-ui/docs/components/week-picker/) | Pick a whole week by any of its days, by ISO number or by the reader's own weeks. |
| [Wheel Picker](https://chrisholloway5.github.io/glowyx-ui/docs/components/wheel-picker/) | Columns that roll and snap to a value, for dates and times on a phone. |
| [Year Calendar](https://chrisholloway5.github.io/glowyx-ui/docs/components/year-calendar/) | Twelve small months at once, with days marked by kind, for holidays and leave. |

## Data display

| Name | What it is |
|---|---|
| [Avatar](https://chrisholloway5.github.io/glowyx-ui/docs/components/avatar/) | A person's picture, with their initials when there is no picture, alone or in a group. |
| [Badge](https://chrisholloway5.github.io/glowyx-ui/docs/components/badge/) | A short label for a status, a count or a category. It stays on one line. |
| [Card](https://chrisholloway5.github.io/glowyx-ui/docs/components/card/) | A surface for grouping related content, with header, title, description, action, content and footer parts. |
| [Code Block](https://chrisholloway5.github.io/glowyx-ui/docs/components/code-block/) | Shows code with colours, line numbers, marked lines and a copy button. |
| [Command Snippet](https://chrisholloway5.github.io/glowyx-ui/docs/components/command-snippet/) | One command to copy, with tabs for the ways to run it. |
| [Comment](https://chrisholloway5.github.io/glowyx-ui/docs/components/comment/) | One comment or a thread of them, with replies, editing and a box to answer. |
| [Data Table Bulk Bar](https://chrisholloway5.github.io/glowyx-ui/docs/components/data-table-bulk-bar/) | Appears when table rows are ticked, says how many, and offers what to do with them. |
| [Data Table Filters](https://chrisholloway5.github.io/glowyx-ui/docs/components/data-table-filters/) | Filters for a table's columns: buttons with tick lists, ranges and what is active. |
| [Data Table Pagination](https://chrisholloway5.github.io/glowyx-ui/docs/components/data-table-pagination/) | The line below a table: rows selected, rows shown, rows per page and the page buttons. |
| [Data Table Toolbar](https://chrisholloway5.github.io/glowyx-ui/docs/components/data-table-toolbar/) | The bar above a table: search, filters, view options and actions, folding on phones. |
| [Data Table Views](https://chrisholloway5.github.io/glowyx-ui/docs/components/data-table-views/) | Named views of a table: a set of filters, sorting and columns to come back to. |
| [Description List](https://chrisholloway5.github.io/glowyx-ui/docs/components/description-list/) | Names and values of one thing, such as an order's number, date and address. |
| [File Item](https://chrisholloway5.github.io/glowyx-ui/docs/components/file-item/) | A file with its kind, name, size and state, as a row, a tile or a chip. |
| [File Type Icon](https://chrisholloway5.github.io/glowyx-ui/docs/components/file-type-icon/) | A sheet that shows what kind of file something is. |
| [Icon Tile](https://chrisholloway5.github.io/glowyx-ui/docs/components/icon-tile/) | An icon on a tinted shape, for features, lists, cards and empty states. |
| [Illustration](https://chrisholloway5.github.io/glowyx-ui/docs/components/illustration/) | The frame for a picture beside a message: its size, colours and movement. |
| [Indicator](https://chrisholloway5.github.io/glowyx-ui/docs/components/indicator/) | A number or dot on the corner of an icon, a button or an avatar. |
| [Item List](https://chrisholloway5.github.io/glowyx-ui/docs/components/item-list/) | Rows with a picture or icon, a title, a line of detail and actions. |
| [Kbd](https://chrisholloway5.github.io/glowyx-ui/docs/components/kbd/) | A key or a shortcut, drawn as a small key. |
| [Meter](https://chrisholloway5.github.io/glowyx-ui/docs/components/meter/) | A thin bar for a level within known limits: disk space, a quota, a score. |
| [Poll](https://chrisholloway5.github.io/glowyx-ui/docs/components/poll/) | A question with a few answers to choose from and what others chose. |
| [Product Illustrations](https://chrisholloway5.github.io/glowyx-ui/docs/components/product-illustrations/) | Pictures that explain a feature: safety, teams, speed, reports and more. |
| [QR Code](https://chrisholloway5.github.io/glowyx-ui/docs/components/qr-code/) | A crisp QR code for a link, a ticket or a login, with room for a logo. |
| [Reactions](https://chrisholloway5.github.io/glowyx-ui/docs/components/reactions/) | Small reactions with counts below a message, a comment or a post. |
| [Show More](https://chrisholloway5.github.io/glowyx-ui/docs/components/show-more/) | Folds a long text or block after some lines and opens it with a button. |
| [Sortable List](https://chrisholloway5.github.io/glowyx-ui/docs/components/sortable-list/) | A list people put in order by dragging, by a menu or with the keyboard. |
| [Stat](https://chrisholloway5.github.io/glowyx-ui/docs/components/stat/) | One figure with its name, its change and room for a small chart. |
| [Status](https://chrisholloway5.github.io/glowyx-ui/docs/components/status/) | A dot or icon with a word: online, delayed, failed, or any state of your own. |
| [Success Illustrations](https://chrisholloway5.github.io/glowyx-ui/docs/components/success-illustrations/) | Pictures for done, sent, paid, welcome and other good moments. |
| [Table](https://chrisholloway5.github.io/glowyx-ui/docs/components/table/) | Rows and columns, with sorting, a header that stays and pinned columns. |
| [Tag](https://chrisholloway5.github.io/glowyx-ui/docs/components/tag/) | A small label for a topic or a person that can be a link or be removed. |
| [Timeline](https://chrisholloway5.github.io/glowyx-ui/docs/components/timeline/) | Events in order along a line: an order's journey, a history, a plan. |
| [Virtual List](https://chrisholloway5.github.io/glowyx-ui/docs/components/virtual-list/) | Shows thousands of rows smoothly by drawing only those near the view. |

## Media

| Name | What it is |
|---|---|
| [Audio Player](https://chrisholloway5.github.io/glowyx-ui/docs/components/audio-player/) | Plays a song, an episode or a voice note, from one small row to a full card. |
| [Avatar Extras](https://chrisholloway5.github.io/glowyx-ui/docs/components/avatar-extras/) | Avatars in more sizes and shapes, with a corner mark or a name beside them. |
| [Avatar Upload](https://chrisholloway5.github.io/glowyx-ui/docs/components/avatar-upload/) | Shows a profile picture and lets its owner choose, crop, replace or remove it. |
| [Browser Frame](https://chrisholloway5.github.io/glowyx-ui/docs/components/browser-frame/) | Puts a page of yours in a plain browser or app window, live or as a picture. |
| [Call Grid](https://chrisholloway5.github.io/glowyx-ui/docs/components/call-grid/) | Tiles for the people in a video call: who speaks, who is muted, whose camera is off. |
| [Camera Capture](https://chrisholloway5.github.io/glowyx-ui/docs/components/camera-capture/) | Takes a photo with the device's camera, with a guide and a second try. |
| [Device Frame](https://chrisholloway5.github.io/glowyx-ui/docs/components/device-frame/) | Puts a screen of yours in a plain drawn phone, tablet, laptop, monitor or watch. |
| [Document Viewer](https://chrisholloway5.github.io/glowyx-ui/docs/components/document-viewer/) | Pages of a document to read, enlarge, turn and leaf through. |
| [Figure](https://chrisholloway5.github.io/glowyx-ui/docs/components/figure/) | A picture, chart or video with its caption and the credit it needs. |
| [Image](https://chrisholloway5.github.io/glowyx-ui/docs/components/image/) | A picture that keeps its place while it loads and fails without a broken icon. |
| [Image Compare](https://chrisholloway5.github.io/glowyx-ui/docs/components/image-compare/) | Two pictures of the same thing with a line to drag between before and after. |
| [Image Cropper](https://chrisholloway5.github.io/glowyx-ui/docs/components/image-cropper/) | Lets people choose the part of a picture to keep, and gives back the file. |
| [Image Magnifier](https://chrisholloway5.github.io/glowyx-ui/docs/components/image-magnifier/) | Shows the detail under the pointer larger, in a lens or in a panel beside it. |
| [Image Markup](https://chrisholloway5.github.io/glowyx-ui/docs/components/image-markup/) | Draws arrows, boxes, text and black bars on a screenshot before it is sent. |
| [Image Placeholder](https://chrisholloway5.github.io/glowyx-ui/docs/components/image-placeholder/) | A calm stand-in where a picture is missing, still to come or not allowed. |
| [Lightbox](https://chrisholloway5.github.io/glowyx-ui/docs/components/lightbox/) | Shows a page's pictures and videos large, one after the other. |
| [Media Player](https://chrisholloway5.github.io/glowyx-ui/docs/components/media-player/) | The parts of a video or audio player, to put together in your own order. |
| [Media Player Options](https://chrisholloway5.github.io/glowyx-ui/docs/components/media-player-options/) | Captions, settings, chapters, live, casting and picture in picture for a player. |
| [Photo Collage](https://chrisholloway5.github.io/glowyx-ui/docs/components/photo-collage/) | The photos of a post or a message as one tidy block, however many there are. |
| [Transcript](https://chrisholloway5.github.io/glowyx-ui/docs/components/transcript/) | The words of a video or recording, marked as they are said and pressed to jump. |
| [Video Embed](https://chrisholloway5.github.io/glowyx-ui/docs/components/video-embed/) | Another site's video that loads only when somebody presses play. |
| [Video Player](https://chrisholloway5.github.io/glowyx-ui/docs/components/video-player/) | A video with captions, chapters, speed, picture in picture and fullscreen. |
| [Video Thumbnail](https://chrisholloway5.github.io/glowyx-ui/docs/components/video-thumbnail/) | The still of a video with its length, how much was watched, and a short preview. |
| [Waveform](https://chrisholloway5.github.io/glowyx-ui/docs/components/waveform/) | Draws a recording's loudness to seek in, or a voice while somebody speaks. |

## Navigation

| Name | What it is |
|---|---|
| [Accordion](https://chrisholloway5.github.io/glowyx-ui/docs/components/accordion/) | A stack of sections that each open to show more. |
| [App Shell](https://chrisholloway5.github.io/glowyx-ui/docs/components/app-shell/) | The frame of an app: header, sidebar, page, details and footer in their places. |
| [Back to Top](https://chrisholloway5.github.io/glowyx-ui/docs/components/back-to-top/) | A button that shows up on long pages and brings people back to the start. |
| [Bottom Nav](https://chrisholloway5.github.io/glowyx-ui/docs/components/bottom-nav/) | The three to five main places of an app, at the bottom of a phone's screen. |
| [Breadcrumbs](https://chrisholloway5.github.io/glowyx-ui/docs/components/breadcrumbs/) | The trail of pages that leads to the current one. |
| [Breadcrumbs Menu](https://chrisholloway5.github.io/glowyx-ui/docs/components/breadcrumbs-menu/) | A trail that folds its middle into a menu when there is no room, and fits a phone. |
| [Collapsible](https://chrisholloway5.github.io/glowyx-ui/docs/components/collapsible/) | One section that opens and closes from a trigger. |
| [Command](https://chrisholloway5.github.io/glowyx-ui/docs/components/command/) | A search field over a list of commands or pages, worked from the keyboard. |
| [Load More](https://chrisholloway5.github.io/glowyx-ui/docs/components/load-more/) | Brings the next entries of a long list, by a button or as people reach the end. |
| [Menubar](https://chrisholloway5.github.io/glowyx-ui/docs/components/menubar/) | File, Edit, View: a row of menus for apps that work like a desktop program. |
| [Mobile Nav](https://chrisholloway5.github.io/glowyx-ui/docs/components/mobile-nav/) | A website's navigation on a phone: a menu button and a panel with every link. |
| [Nav Levels](https://chrisholloway5.github.io/glowyx-ui/docs/components/nav-levels/) | Goes through a deep navigation one level at a time, with a way back. |
| [Nav List](https://chrisholloway5.github.io/glowyx-ui/docs/components/nav-list/) | A vertical list of links with groups, icons, counts and nested levels. |
| [Nav Rail](https://chrisholloway5.github.io/glowyx-ui/docs/components/nav-rail/) | A slim column of icons with short names, with a second column for the chosen area. |
| [Navbar](https://chrisholloway5.github.io/glowyx-ui/docs/components/navbar/) | The bar on top of a website or app: brand, links, search and actions. |
| [Page Dots](https://chrisholloway5.github.io/glowyx-ui/docs/components/page-dots/) | Small dots that show which of a few slides or steps one is on. |
| [Page Header](https://chrisholloway5.github.io/glowyx-ui/docs/components/page-header/) | The top of a page: where you are, its title, a line about it, actions and tabs. |
| [Pager](https://chrisholloway5.github.io/glowyx-ui/docs/components/pager/) | Pages through a list from numbers alone: buttons, range, page size, phone form. |
| [Pagination](https://chrisholloway5.github.io/glowyx-ui/docs/components/pagination/) | Links to the pages of a long list, with the current page marked. |
| [Previous and Next](https://chrisholloway5.github.io/glowyx-ui/docs/components/previous-next/) | Links at the end of an article to the one before and the one after. |
| [Sidebar](https://chrisholloway5.github.io/glowyx-ui/docs/components/sidebar/) | The side of an app: opens, folds to icons, can be resized, and is a drawer on phones. |
| [Site Footer](https://chrisholloway5.github.io/glowyx-ui/docs/components/site-footer/) | The end of a website: groups of links, brand, small print and settings. |
| [Skip Link](https://chrisholloway5.github.io/glowyx-ui/docs/components/skip-link/) | Lets keyboard users jump past the navigation, straight to the page's content. |
| [Stepper](https://chrisholloway5.github.io/glowyx-ui/docs/components/stepper/) | Shows the steps of a task: what is done, where you are and what comes. |
| [Tab Nav](https://chrisholloway5.github.io/glowyx-ui/docs/components/tab-nav/) | Links that look like tabs, for the pages of one thing: overview, activity, settings. |
| [Table of Contents](https://chrisholloway5.github.io/glowyx-ui/docs/components/table-of-contents/) | Lists a page's headings beside the text and marks the one being read. |
| [Tabs](https://chrisholloway5.github.io/glowyx-ui/docs/components/tabs/) | Panels of content shown one at a time, chosen from a row of tabs. |
| [Toolbar](https://chrisholloway5.github.io/glowyx-ui/docs/components/toolbar/) | A row of tools with one Tab stop, for editors, tables and canvases. |

## Layout

| Name | What it is |
|---|---|
| [Aspect Ratio](https://chrisholloway5.github.io/glowyx-ui/docs/components/aspect-ratio/) | Holds a fixed shape for a picture, video or map, so that the page doesn't jump. |
| [Container](https://chrisholloway5.github.io/glowyx-ui/docs/components/container/) | Keeps a page's content at a readable width, with a margin at the sides. |
| [Grid](https://chrisholloway5.github.io/glowyx-ui/docs/components/grid/) | Puts things in equal columns, or in as many as fit, with one gap for all. |
| [Labelled Separator](https://chrisholloway5.github.io/glowyx-ui/docs/components/labelled-separator/) | A line with a word in it: "or" between two ways to sign in, or a date in a chat. |
| [Layout Item](https://chrisholloway5.github.io/glowyx-ui/docs/components/layout-item/) | A child of Stack or Grid that hugs its content, fills the space or keeps a size. |
| [List and Detail](https://chrisholloway5.github.io/glowyx-ui/docs/components/list-detail/) | A list beside the chosen entry; on a phone one at a time, with a way back. |
| [Overflow List](https://chrisholloway5.github.io/glowyx-ui/docs/components/overflow-list/) | A row that shows what fits and gathers the rest under a "more" button. |
| [Resizable Panels](https://chrisholloway5.github.io/glowyx-ui/docs/components/resizable-panels/) | Panes beside or above each other whose borders can be dragged or moved by keys. |
| [Scroll Area](https://chrisholloway5.github.io/glowyx-ui/docs/components/scroll-area/) | A scrolling region with a slim scrollbar drawn in the theme. |
| [Scroll Fade](https://chrisholloway5.github.io/glowyx-ui/docs/components/scroll-fade/) | Fades the edge of a scrolling area where there is more to see. |
| [Scroll Row](https://chrisholloway5.github.io/glowyx-ui/docs/components/scroll-row/) | A row that scrolls sideways, with arrows and snapping: cards, filters, pictures. |
| [Separator](https://chrisholloway5.github.io/glowyx-ui/docs/components/separator/) | A thin line between sections, across or down. |
| [Split Layout](https://chrisholloway5.github.io/glowyx-ui/docs/components/split-layout/) | A main part with a narrower one beside it, which goes below when space runs out. |
| [Stack](https://chrisholloway5.github.io/glowyx-ui/docs/components/stack/) | Lines things up in a row or a column, with a gap, padding, alignment and wrapping. |
| [Sticky Bar](https://chrisholloway5.github.io/glowyx-ui/docs/components/sticky-bar/) | Keeps a bar in sight while people scroll, and lets it look different once it sticks. |
| [Theme Provider](https://chrisholloway5.github.io/glowyx-ui/docs/components/theme-provider/) | Remembers a person's mode, theme and settings, and sets them before the first paint. |
| [Theme Scope](https://chrisholloway5.github.io/glowyx-ui/docs/components/theme-scope/) | Gives one part of a page its own theme, mode or density, popups included. |

## Overlays

| Name | What it is |
|---|---|
| [Alert Dialog](https://chrisholloway5.github.io/glowyx-ui/docs/components/alert-dialog/) | Asks the user to confirm before an action happens. |
| [Bottom Sheet](https://chrisholloway5.github.io/glowyx-ui/docs/components/bottom-sheet/) | A panel from the bottom that rests at several heights and follows the finger. |
| [Confirm](https://chrisholloway5.github.io/glowyx-ui/docs/components/confirm/) | Asks before something happens, in one line of code or as a ready dialog. |
| [Confirm Popover](https://chrisholloway5.github.io/glowyx-ui/docs/components/confirm-popover/) | A small question right beside the button that was pressed. |
| [Context Menu](https://chrisholloway5.github.io/glowyx-ui/docs/components/context-menu/) | A menu of actions that opens at the pointer on right-click or long press. |
| [Dialog](https://chrisholloway5.github.io/glowyx-ui/docs/components/dialog/) | A window over the page that traps focus and returns it when it closes. |
| [Dialog Host](https://chrisholloway5.github.io/glowyx-ui/docs/components/dialog-host/) | Opens any dialog from code and waits for its answer. |
| [Dialog Layout](https://chrisholloway5.github.io/glowyx-ui/docs/components/dialog-layout/) | Sizes for Dialog, and a body that scrolls between a fixed head and foot. |
| [Drawer](https://chrisholloway5.github.io/glowyx-ui/docs/components/drawer/) | A panel that slides in from an edge of the screen and can be swiped away. |
| [Drawer Layout](https://chrisholloway5.github.io/glowyx-ui/docs/components/drawer-layout/) | Fixed heads and feet, sizes, and drawers that leave the page in use. |
| [Hover Card](https://chrisholloway5.github.io/glowyx-ui/docs/components/hover-card/) | Details of a person or thing, on hover, by keyboard and by touch. |
| [Menu](https://chrisholloway5.github.io/glowyx-ui/docs/components/menu/) | A list of actions that opens from a button. |
| [Popover](https://chrisholloway5.github.io/glowyx-ui/docs/components/popover/) | Extra content or controls in a panel that opens from a button. |
| [Popover: arrow, sizes and scrolling](https://chrisholloway5.github.io/glowyx-ui/docs/components/popover-layout/) | An arrow, five widths, and a body that scrolls between a fixed head and foot. |
| [Preview Card](https://chrisholloway5.github.io/glowyx-ui/docs/components/preview-card/) | A preview of a link's destination that appears on hover. |
| [Responsive Dialog](https://chrisholloway5.github.io/glowyx-ui/docs/components/responsive-dialog/) | A dialog on wide screens that is a bottom sheet on phones. |
| [Speed Dial](https://chrisholloway5.github.io/glowyx-ui/docs/components/speed-dial/) | A floating button for the main action, or one that opens a few of them. |
| [Tooltip](https://chrisholloway5.github.io/glowyx-ui/docs/components/tooltip/) | A short visual label that appears when a control is hovered or focused. |
| [Tooltip: arrow, shortcut and reasons](https://chrisholloway5.github.io/glowyx-ui/docs/components/tooltip-extras/) | An arrow, a shortcut, a second line, and the reason why a button is disabled. |

## Feedback

| Name | What it is |
|---|---|
| [Alert](https://chrisholloway5.github.io/glowyx-ui/docs/components/alert/) | A message that stands out from the page, with an optional status. |
| [Alert Actions](https://chrisholloway5.github.io/glowyx-ui/docs/components/alert-actions/) | Buttons, a close button and three looks for Alert. |
| [Banner](https://chrisholloway5.github.io/glowyx-ui/docs/components/banner/) | A message for the whole app or page, across its full width. |
| [Callout](https://chrisholloway5.github.io/glowyx-ui/docs/components/callout/) | A note, tip or warning set apart from the text around it, part of the page. |
| [Circular Progress](https://chrisholloway5.github.io/glowyx-ui/docs/components/circular-progress/) | How far something has got, as a ring, with the number or an icon in it. |
| [Connection Notice](https://chrisholloway5.github.io/glowyx-ui/docs/components/connection-notice/) | Says that the connection is gone, when it tries again, and that it is back. |
| [Cookie Consent](https://chrisholloway5.github.io/glowyx-ui/docs/components/cookie-consent/) | Asks which cookies may be set, keeps the answer and lets people change it. |
| [Empty State](https://chrisholloway5.github.io/glowyx-ui/docs/components/empty-state/) | What stands in a list, table or page with nothing in it yet, and what to do. |
| [Error Boundary](https://chrisholloway5.github.io/glowyx-ui/docs/components/error-boundary/) | Keeps a crash in one part of a page from taking the rest with it. |
| [Feedback Prompt](https://chrisholloway5.github.io/glowyx-ui/docs/components/feedback-prompt/) | Asks how something was: thumbs, faces or 0 to 10, and why, if one wants to say. |
| [Floating Card](https://chrisholloway5.github.io/glowyx-ui/docs/components/floating-card/) | A small card in a corner for news or a question, that leaves the page in use. |
| [Inline Message](https://chrisholloway5.github.io/glowyx-ui/docs/components/inline-message/) | One short line with a status icon, next to the thing it is about. |
| [Load State](https://chrisholloway5.github.io/glowyx-ui/docs/components/load-state/) | Switches a region between loading, content, empty and failed, and says so once. |
| [Loading Overlay](https://chrisholloway5.github.io/glowyx-ui/docs/components/loading-overlay/) | Covers one part of a page while it works, and keeps clicks and keys out. |
| [Permission Prompt](https://chrisholloway5.github.io/glowyx-ui/docs/components/permission-prompt/) | Explains why before the browser asks for camera, place or notifications. |
| [Presence](https://chrisholloway5.github.io/glowyx-ui/docs/components/presence/) | Whether somebody is there: online, away, busy or gone, on an avatar or in text. |
| [Process Steps](https://chrisholloway5.github.io/glowyx-ui/docs/components/process-steps/) | Follows a job that runs in steps: what is done, what runs, what failed. |
| [Progress](https://chrisholloway5.github.io/glowyx-ui/docs/components/progress/) | A bar that shows how far a task has got, or that it is under way. |
| [Result](https://chrisholloway5.github.io/glowyx-ui/docs/components/result/) | Says how something ended: paid, sent, failed, not found, no access. |
| [Result Mark](https://chrisholloway5.github.io/glowyx-ui/docs/components/result-mark/) | A large tick, cross or sign that draws itself for the end of a task. |
| [Save Bar](https://chrisholloway5.github.io/glowyx-ui/docs/components/save-bar/) | A bar that appears while a form has changes, with Save and Discard. |
| [Selection Bar](https://chrisholloway5.github.io/glowyx-ui/docs/components/selection-bar/) | Appears when things are selected, says how many and offers what to do with them. |
| [Setup Checklist](https://chrisholloway5.github.io/glowyx-ui/docs/components/setup-checklist/) | The first things to do in a new account, with how far one has got. |
| [Skeleton](https://chrisholloway5.github.io/glowyx-ui/docs/components/skeleton/) | A placeholder in the shape of content that is still loading. |
| [Skeleton Layouts](https://chrisholloway5.github.io/glowyx-ui/docs/components/skeleton-layouts/) | Loading shapes for text, rows and cards, or for any content you already have. |
| [Spinner](https://chrisholloway5.github.io/glowyx-ui/docs/components/spinner/) | A spinning mark that says something is loading. |
| [Toast](https://chrisholloway5.github.io/glowyx-ui/docs/components/toast/) | Short messages at the edge of the screen that go away on their own, or wait for an answer. |
| [Toast Extras](https://chrisholloway5.github.io/glowyx-ui/docs/components/toast-extras/) | Progress, pictures, two buttons and time left for toasts. |
| [Undo Toast](https://chrisholloway5.github.io/glowyx-ui/docs/components/undo-toast/) | Does the thing at once and gives a few seconds to take it back. |

## Charts

| Name | What it is |
|---|---|
| [Area Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/area-chart/) | Shows how a total and its parts change over time, stacked, in shares or overlaid. |
| [Bar Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/bar-chart/) | Bars that compare categories or periods, as columns or as ranked rows. |
| [Bar List](https://chrisholloway5.github.io/glowyx-ui/docs/components/bar-list/) | A ranked list with a bar behind each name, for top pages, sources or countries. |
| [Bar Race Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/bar-race-chart/) | A ranking that plays through time, with bars growing and changing places. |
| [Box Plot](https://chrisholloway5.github.io/glowyx-ui/docs/components/box-plot/) | Compares how groups are spread: middle, middle half, whiskers and outliers. |
| [Bump Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/bump-chart/) | Follows how places in a ranking change over time, with lines or with ribbons. |
| [Calendar Heatmap](https://chrisholloway5.github.io/glowyx-ui/docs/components/calendar-heatmap/) | One shade for each day over weeks and months, for habits and activity. |
| [Candlestick Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/candlestick-chart/) | Shows the open, high, low and close of each period, with volume and averages. |
| [Cause Diagram](https://chrisholloway5.github.io/glowyx-ui/docs/components/cause-diagram/) | A problem and its causes by group, along one spine. |
| [Chart Annotations](https://chrisholloway5.github.io/glowyx-ui/docs/components/chart-annotations/) | Targets, limits, shaded periods, events and notes drawn over a chart. |
| [Chart Axis](https://chrisholloway5.github.io/glowyx-ui/docs/components/chart-axis/) | The axes, gridlines and cursor lines of every chart, with labels that never collide. |
| [Chart Frame](https://chrisholloway5.github.io/glowyx-ui/docs/components/chart-frame/) | The base every x and y chart stands on, and the way to build one of your own. |
| [Chart Group](https://chrisholloway5.github.io/glowyx-ui/docs/components/chart-group/) | Ties several charts together: one cursor, one range, one legend, one scale. |
| [Chart Legend](https://chrisholloway5.github.io/glowyx-ui/docs/components/chart-legend/) | Names the series of a chart, and lets people hide them or single one out. |
| [Chart Panel](https://chrisholloway5.github.io/glowyx-ui/docs/components/chart-panel/) | Title, figure, actions and loading, empty and error states around any chart. |
| [Chart Player](https://chrisholloway5.github.io/glowyx-ui/docs/components/chart-player/) | Plays a chart through time: a play button, a slider and the date, large. |
| [Chart Selection Box](https://chrisholloway5.github.io/glowyx-ui/docs/components/chart-selection-box/) | Draw a box over a chart to pick many points or bars at once, to filter the rest. |
| [Chart Table](https://chrisholloway5.github.io/glowyx-ui/docs/components/chart-table/) | The numbers behind a chart as a table that people can open, sort and copy. |
| [Chart Tooltip](https://chrisholloway5.github.io/glowyx-ui/docs/components/chart-tooltip/) | The values under the pointer or the keyboard cursor, in a card that never gets cut off. |
| [Chart Zoom](https://chrisholloway5.github.io/glowyx-ui/docs/components/chart-zoom/) | Zoom and pan inside a chart by wheel, pinch, drag, buttons or keys. |
| [Cohort Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/cohort-chart/) | How many of each month's new customers are still there later. |
| [Commit Graph](https://chrisholloway5.github.io/glowyx-ui/docs/components/commit-graph/) | The history of a project as a list of changes, with its branches as lines beside it. |
| [Control Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/control-chart/) | Watches a process against its usual limits and marks what is out of the ordinary. |
| [Density Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/density-chart/) | Smooth curves of how values are spread, or of the share at or below each value. |
| [Difference Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/difference-chart/) | Two lines with the space between them coloured by which one is ahead. |
| [Donut Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/donut-chart/) | Parts of a whole as a ring, with a legend that lists each value and its share. |
| [Dot Map](https://chrisholloway5.github.io/glowyx-ui/docs/components/dot-map/) | A light world of dots with places marked on it, and no map service behind it. |
| [Dumbbell Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/dumbbell-chart/) | Two or more dots joined in each row, to show a gap or a change between them. |
| [Editable Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/editable-chart/) | A line or bars whose values people set by dragging, with the keys or by typing. |
| [Funnel Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/funnel-chart/) | How many get through each step, and where the most are lost. |
| [Heatmap](https://chrisholloway5.github.io/glowyx-ui/docs/components/heatmap/) | A table of numbers as shades, to find busy and quiet spots at a glance. |
| [Horizon Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/horizon-chart/) | Dozens of time series in thin rows, by folding high values into stronger layers. |
| [Journey Map](https://chrisholloway5.github.io/glowyx-ui/docs/components/journey-map/) | What someone does, thinks and feels on the way through your service, stage by stage. |
| [Line Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/line-chart/) | A trend over an ordered axis or over time, with up to five series, areas, steps, forecasts and names at the ends. |
| [Linear Gauge](https://chrisholloway5.github.io/glowyx-ui/docs/components/linear-gauge/) | One reading on a straight scale with ticks, zones and a pointer. |
| [Liquid Gauge](https://chrisholloway5.github.io/glowyx-ui/docs/components/liquid-gauge/) | A vessel filled to its level: a tank, a battery, a glass of water. |
| [Live Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/live-chart/) | A line that moves on by itself as new measurements arrive, and can be held. |
| [Lollipop Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/lollipop-chart/) | Dots on thin stems, or alone: a light ranking of many rows. |
| [Mirror Bar Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/mirror-bar-chart/) | Two sides growing out from a shared middle, such as age groups or money in and out. |
| [Pareto Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/pareto-chart/) | Sorted bars with a rising line of their share, to find the few causes that matter. |
| [Pie Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/pie-chart/) | Two to six parts of a whole as slices, each with its name beside it. |
| [Progress Ring](https://chrisholloway5.github.io/glowyx-ui/docs/components/progress-ring/) | One to four goals as rings that close, and go on past 100%. |
| [Range Area Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/range-area-chart/) | Shows a low and a high for each moment, such as temperatures or a forecast fan. |
| [Range Bar Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/range-bar-chart/) | Bars that float between a start and an end, such as pay bands, shifts or the coldest and warmest of a month. |
| [Ridgeline Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/ridgeline-chart/) | Many overlapping curves on one axis, one row for each group or month. |
| [Sequence Diagram](https://chrisholloway5.github.io/glowyx-ui/docs/components/sequence-diagram/) | Who sends what to whom, in order: a sign-in, a payment, an API call. |
| [Small Multiples](https://chrisholloway5.github.io/glowyx-ui/docs/components/small-multiples/) | The same small chart once for each group, on shared axes, for honest comparison. |
| [Sparkline](https://chrisholloway5.github.io/glowyx-ui/docs/components/sparkline/) | The shape of a trend, small enough to sit beside a number. |
| [Stacked Bar Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/stacked-bar-chart/) | Bars built from parts: totals, shares, answers on a scale, stacks side by side. |
| [Tile Map](https://chrisholloway5.github.io/glowyx-ui/docs/components/tile-map/) | A country as equal tiles, so small states count as much as large ones. |
| [Timeline Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/timeline-chart/) | Shows what each machine, person or place was doing when, as spans in lanes. |
| [Tornado Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/tornado-chart/) | Which assumption matters most: bars for low and high around one base result. |
| [Trace Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/trace-chart/) | Nested steps of a request or a run on one time axis, to find where the time went. |
| [Violin Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/violin-chart/) | Shows the full shape of each group's spread, with its median and middle half. |
| [Waffle Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/waffle-chart/) | A share as filled squares out of a hundred, easier to read than an angle. |
| [Waterfall Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/waterfall-chart/) | Explains how a starting value becomes an end value, step by step. |

## Text effects

| Name | What it is |
|---|---|
| [Blur Text](https://chrisholloway5.github.io/glowyx-ui/docs/components/blur-text/) | Text that comes into focus word by word, as its colours of light draw together. |
| [Count Up](https://chrisholloway5.github.io/glowyx-ui/docs/components/count-up/) | A number that counts up in light, each digit cooling to the text colour as it settles. |
| [Gradient Text](https://chrisholloway5.github.io/glowyx-ui/docs/components/gradient-text/) | Text painted with a slowly moving gradient. The words stay real, selectable text. |
| [Rotating Text](https://chrisholloway5.github.io/glowyx-ui/docs/components/rotating-text/) | One word at a time in the same place, for the end of a headline. |
| [Scramble Text](https://chrisholloway5.github.io/glowyx-ui/docs/components/scramble-text/) | Text that comes through as static and resolves into words. |
| [Shimmer Text](https://chrisholloway5.github.io/glowyx-ui/docs/components/shimmer-text/) | Muted text with a light that crosses it, rests, and crosses again. |
| [Split Text](https://chrisholloway5.github.io/glowyx-ui/docs/components/split-text/) | Text that arrives as light, letter by letter, and cools into its own colour. |
| [Text Highlight](https://chrisholloway5.github.io/glowyx-ui/docs/components/text-highlight/) | Runs a marker over key words when the reader reaches them. |
| [Typewriter](https://chrisholloway5.github.io/glowyx-ui/docs/components/typewriter/) | Text that types itself, each letter still lit as it lands. |

## Background effects

| Name | What it is |
|---|---|
| [Aurora](https://chrisholloway5.github.io/glowyx-ui/docs/components/aurora/) | Soft, drifting light behind your content. |
| [Beams](https://chrisholloway5.github.io/glowyx-ui/docs/components/beams/) | Three beams of light that hang above a section and swing slowly across it. |
| [Grid Pattern](https://chrisholloway5.github.io/glowyx-ui/docs/components/grid-pattern/) | A sheet of dots or lines, lit from behind by a passing light. |
| [Particles](https://chrisholloway5.github.io/glowyx-ui/docs/components/particles/) | Dust in a beam of light: specks glow as the light passes over them, then cool. |
| [Seeded Art](https://chrisholloway5.github.io/glowyx-ui/docs/components/seeded-art/) | A small picture made from a name, for covers and avatars that have none. |
| [Waves](https://chrisholloway5.github.io/glowyx-ui/docs/components/waves/) | Slow swells of light along the bottom of a section. |

## Interactive effects

| Name | What it is |
|---|---|
| [Animated List](https://chrisholloway5.github.io/glowyx-ui/docs/components/animated-list/) | A list whose items arrive one by one, each lit from behind. |
| [Auto Height](https://chrisholloway5.github.io/glowyx-ui/docs/components/auto-height/) | A box that grows and shrinks smoothly when what is in it changes. |
| [Beam Connector](https://chrisholloway5.github.io/glowyx-ui/docs/components/beam-connector/) | Lines between any elements, with light that runs along them. |
| [Border Beam](https://chrisholloway5.github.io/glowyx-ui/docs/components/border-beam/) | A light that travels around the edge of a card or button. |
| [Click Burst](https://chrisholloway5.github.io/glowyx-ui/docs/components/click-burst/) | A small burst of light from the point you click. |
| [Dock](https://chrisholloway5.github.io/glowyx-ui/docs/components/dock/) | A bar of icon links or buttons that grow under the pointer, each over a small lamp. |
| [Expanding Card](https://chrisholloway5.github.io/glowyx-ui/docs/components/expanding-card/) | A card that grows into a full view of itself and back. |
| [Expanding Panels](https://chrisholloway5.github.io/glowyx-ui/docs/components/expanding-panels/) | A row of panels in which the chosen one grows and the others make room. |
| [Flip Card](https://chrisholloway5.github.io/glowyx-ui/docs/components/flip-card/) | A card with two sides that turns over when it is asked to. |
| [Glow Border](https://chrisholloway5.github.io/glowyx-ui/docs/components/glow-border/) | A line of coloured light round any element: still, breathing or turning. |
| [Hover Fill](https://chrisholloway5.github.io/glowyx-ui/docs/components/hover-fill/) | Colour that fills a button or row from the side the pointer comes in. |
| [Hover Highlight](https://chrisholloway5.github.io/glowyx-ui/docs/components/hover-highlight/) | A soft pane that glides to the item under the pointer or the focus. |
| [Hover Reveal](https://chrisholloway5.github.io/glowyx-ui/docs/components/hover-reveal/) | A picture or card that uncovers more when pointed at, focused or tapped. |
| [Hover Swap](https://chrisholloway5.github.io/glowyx-ui/docs/components/hover-swap/) | Button words that roll over to a second line on hover or focus. |
| [Image Trail](https://chrisholloway5.github.io/glowyx-ui/docs/components/image-trail/) | Pictures that appear along the pointer's way and fade behind it. |
| [Magnetic](https://chrisholloway5.github.io/glowyx-ui/docs/components/magnetic/) | Makes a button lean towards the pointer, with a little light on that side. |
| [Marquee](https://chrisholloway5.github.io/glowyx-ui/docs/components/marquee/) | A row or a column of logos, quotes or links that scrolls without end. |
| [Orbit](https://chrisholloway5.github.io/glowyx-ui/docs/components/orbit/) | Icons or pictures that circle round something in the middle. |
| [Press Ripple](https://chrisholloway5.github.io/glowyx-ui/docs/components/press-ripple/) | A soft wave of light from the point where something is pressed. |
| [Pulse Ring](https://chrisholloway5.github.io/glowyx-ui/docs/components/pulse-ring/) | Rings that spread from a small thing people should notice. |
| [Scroll Scene](https://chrisholloway5.github.io/glowyx-ui/docs/components/scroll-scene/) | Holds a stage on the screen while scrolling moves what is on it. |
| [Spotlight Card](https://chrisholloway5.github.io/glowyx-ui/docs/components/spotlight-card/) | A card with colour hidden in it, which the pointer lights up. |
| [Tilt Card](https://chrisholloway5.github.io/glowyx-ui/docs/components/tilt-card/) | A card that turns towards the pointer while a blade of light slides through it. |

## Animated icons

| Name | What it is |
|---|---|
| [Animated Health Icons](https://chrisholloway5.github.io/glowyx-ui/docs/components/animated-health/) | Heartbeat, medicine, sport and food for clinics and fitness. |
| [Animated Icon](https://chrisholloway5.github.io/glowyx-ui/docs/components/animated-icon/) | The base of every animated icon, and a way to bring your own drawing to life. |
| [Animated Weather Icons](https://chrisholloway5.github.io/glowyx-ui/docs/components/animated-weather/) | Sun, moon, rain, snow, storm and wind, for forecasts and travel pages. |
| [Chevron Toggle Icon](https://chrisholloway5.github.io/glowyx-ui/docs/components/chevron-toggle-icon/) | A chevron that shows whether something is open or closed. |
| [Copy Check Icon](https://chrisholloway5.github.io/glowyx-ui/docs/components/copy-check-icon/) | A copy symbol that turns into a tick once something is copied. |
| [Favourite Icons](https://chrisholloway5.github.io/glowyx-ui/docs/components/favorite-icons/) | Heart, star, bookmark, thumb and pin that fill when they are chosen. |
| [Icon Swap](https://chrisholloway5.github.io/glowyx-ui/docs/components/icon-swap/) | Changes one icon for another with a short movement, whatever the icons are. |
| [Layout Toggle Icons](https://chrisholloway5.github.io/glowyx-ui/docs/components/layout-toggle-icons/) | Sidebar, full screen, view and density symbols that show both states. |
| [Menu Close Icon](https://chrisholloway5.github.io/glowyx-ui/docs/components/menu-close-icon/) | Menu lines that turn into a cross when the menu opens. |
| [Open Close Icons](https://chrisholloway5.github.io/glowyx-ui/docs/components/open-close-icons/) | Lock, folder, letter, box, book, link, plug and phone in both states. |
| [Play Pause Icon](https://chrisholloway5.github.io/glowyx-ui/docs/components/play-pause-icon/) | A play triangle that turns into two pause bars. |
| [Plus Toggle Icon](https://chrisholloway5.github.io/glowyx-ui/docs/components/plus-toggle-icon/) | A plus that turns into a minus, a cross or a tick. |
| [Repeat Mode Icon](https://chrisholloway5.github.io/glowyx-ui/docs/components/repeat-mode-icon/) | Shows whether a player repeats nothing, the whole list or one song. |
| [Search Close Icon](https://chrisholloway5.github.io/glowyx-ui/docs/components/search-close-icon/) | A magnifier that turns into a cross or an arrow while searching. |
| [Send Stop Icon](https://chrisholloway5.github.io/glowyx-ui/docs/components/send-stop-icon/) | A send arrow that turns into a stop square while an answer is written. |
| [Slash Toggle Icons](https://chrisholloway5.github.io/glowyx-ui/docs/components/slash-toggle-icons/) | Eye, microphone, camera, bell and others that are struck through when off. |
| [Task Status Icon](https://chrisholloway5.github.io/glowyx-ui/docs/components/task-status-icon/) | One icon from waiting to working to done or failed. |
| [Theme Icon](https://chrisholloway5.github.io/glowyx-ui/docs/components/theme-icon/) | A sun that turns into a moon with the theme, without a flash on loading. |
| [Transfer Progress Icon](https://chrisholloway5.github.io/glowyx-ui/docs/components/transfer-progress-icon/) | A download or upload arrow that fills a ring and ends in a tick. |
| [Volume Icon](https://chrisholloway5.github.io/glowyx-ui/docs/components/volume-icon/) | A speaker whose waves follow the volume. |

## Chat and AI

| Name | What it is |
|---|---|
| [Agent Plan](https://chrisholloway5.github.io/glowyx-ui/docs/components/agent-plan/) | The tasks an agent means to do, ticked off as it goes, for people to check or change. |
| [Conversation List](https://chrisholloway5.github.io/glowyx-ui/docs/components/conversation-list/) | The list of past chats: by day, with search, rename, pin and delete. |
| [Conversation Marker](https://chrisholloway5.github.io/glowyx-ui/docs/components/conversation-marker/) | A line between messages: a new day, unread, a change of model, or a point to return to. |
| [Generated Image](https://chrisholloway5.github.io/glowyx-ui/docs/components/generated-image/) | Keeps the place of a picture that a model is making, then shows it sharp. |
| [Link Guard](https://chrisholloway5.github.io/glowyx-ui/docs/components/link-guard/) | Shows where a link in an answer really leads, before people leave your site. |
| [Mask Painter](https://chrisholloway5.github.io/glowyx-ui/docs/components/mask-painter/) | Paint over the part of a picture that should be made anew, and get the mask. |
| [Message](https://chrisholloway5.github.io/glowyx-ui/docs/components/message/) | One turn of a chat: who said it, what they said, and what can be done with it. |
| [Message Editor](https://chrisholloway5.github.io/glowyx-ui/docs/components/message-editor/) | Edits a sent prompt in its place, and says what sending it again will do. |
| [Microphone Picker](https://chrisholloway5.github.io/glowyx-ui/docs/components/microphone-picker/) | Lets people choose a microphone or a speaker by name, and test it. |
| [Model Mark](https://chrisholloway5.github.io/glowyx-ui/docs/components/model-mark/) | A neutral mark for a model or its maker, drawn from its name: no logos needed. |
| [Model Settings](https://chrisholloway5.github.io/glowyx-ui/docs/components/model-settings/) | Sets how a model answers, such as its randomness and length, and shows what is untouched. |
| [Prompt Commands](https://chrisholloway5.github.io/glowyx-ui/docs/components/prompt-commands/) | A list that opens as you type / or @ in a prompt, for commands, people and files. |
| [Prompt Input](https://chrisholloway5.github.io/glowyx-ui/docs/components/prompt-input/) | The box people write to an assistant in, with room for files, tools and Send. |
| [Prompt Queue](https://chrisholloway5.github.io/glowyx-ui/docs/components/prompt-queue/) | Prompts written while the assistant is busy, to reorder, edit or send now. |
| [Prompt Template](https://chrisholloway5.github.io/glowyx-ui/docs/components/prompt-template/) | A ready-made prompt with gaps to fill in, so people needn't start from an empty box. |
| [Response Comparison](https://chrisholloway5.github.io/glowyx-ui/docs/components/response-comparison/) | Two or more answers to one prompt side by side, to read together and choose the better. |
| [Tool Approval](https://chrisholloway5.github.io/glowyx-ui/docs/components/tool-approval/) | Asks a person before the assistant does something, and shows exactly what it will do. |
| [Tool Picker](https://chrisholloway5.github.io/glowyx-ui/docs/components/tool-picker/) | Switches on what the assistant may use in this chat: search, files, connected apps. |
| [Voice Input](https://chrisholloway5.github.io/glowyx-ui/docs/components/voice-input/) | A microphone button for a prompt: speak, see that you are heard, and get text or sound. |
| [Voice Orb](https://chrisholloway5.github.io/glowyx-ui/docs/components/voice-orb/) | Shows whether a voice assistant listens, thinks or speaks, and moves with the sound. |
| [Voice Picker](https://chrisholloway5.github.io/glowyx-ui/docs/components/voice-picker/) | Lets people hear voices and choose one, in a popup or as cards on the page. |
| [Workflow Node](https://chrisholloway5.github.io/glowyx-ui/docs/components/workflow-node/) | One step of a workflow, with its name, its state and the points where others join on. |

## Commerce

| Name | What it is |
|---|---|
| [Add to Cart Button](https://chrisholloway5.github.io/glowyx-ui/docs/components/add-to-cart-button/) | Puts something in the cart and shows that it is on its way, in, or sold out. |
| [Add-on Picker](https://chrisholloway5.github.io/glowyx-ui/docs/components/add-on-picker/) | Adds extras to a dish or a product within limits, each with its price. |
| [Address Display](https://chrisholloway5.github.io/glowyx-ui/docs/components/address-display/) | Writes a postal address the way its country does, as text or a card to choose. |
| [App Store Button](https://chrisholloway5.github.io/glowyx-ui/docs/components/app-store-button/) | Leads to your app for a phone or a computer, in a neutral look of its own. |
| [Cart Button](https://chrisholloway5.github.io/glowyx-ui/docs/components/cart-button/) | Opens the cart from anywhere and shows how much is in it. |
| [Cart Line](https://chrisholloway5.github.io/glowyx-ui/docs/components/cart-line/) | One thing in a cart or an order: picture, choices, quantity, price and remove. |
| [Checkout Section](https://chrisholloway5.github.io/glowyx-ui/docs/components/checkout-section/) | One step of a checkout: open to fill in, then folded to what was entered. |
| [Coupon Field](https://chrisholloway5.github.io/glowyx-ui/docs/components/coupon-field/) | Takes a discount code, checks it, and lists the codes that count. |
| [Delivery Tracker](https://chrisholloway5.github.io/glowyx-ui/docs/components/delivery-tracker/) | Shows how far an order or parcel has come, when it arrives and what went wrong. |
| [Free Shipping Meter](https://chrisholloway5.github.io/glowyx-ui/docs/components/free-shipping-meter/) | Shows how much is missing until free delivery, a gift or a lower price. |
| [Gift Options](https://chrisholloway5.github.io/glowyx-ui/docs/components/gift-options/) | Makes an order a gift: wrapping, a message on a card, no prices in the parcel. |
| [Order Card](https://chrisholloway5.github.io/glowyx-ui/docs/components/order-card/) | One past order in a list: its state, day, goods, total and what can be done. |
| [Order Summary](https://chrisholloway5.github.io/glowyx-ui/docs/components/order-summary/) | What an order costs, row by row: goods, discount, delivery, tax and the total. |
| [Pay Button](https://chrisholloway5.github.io/glowyx-ui/docs/components/pay-button/) | The last button of a checkout: says the sum, pays once, and never leaves it unclear. |
| [Payment Card](https://chrisholloway5.github.io/glowyx-ui/docs/components/payment-card/) | Draws a saved bank card: name, last four digits and date. It takes no data. |
| [Payment Field Frame](https://chrisholloway5.github.io/glowyx-ui/docs/components/payment-field-frame/) | Makes a payment provider's own card fields look and behave like your other fields. |
| [Payment Mark](https://chrisholloway5.github.io/glowyx-ui/docs/components/payment-mark/) | A small neutral mark for a way to pay: card, bank, wallet, invoice or cash. |
| [Pickup Picker](https://chrisholloway5.github.io/glowyx-ui/docs/components/pickup-picker/) | Finds a shop or a parcel station near by, with its hours, distance and stock. |
| [Price](https://chrisholloway5.github.io/glowyx-ui/docs/components/price/) | A price in any currency: on sale, from, a range, per month or per kilogram. |
| [Price Tiers](https://chrisholloway5.github.io/glowyx-ui/docs/components/price-tiers/) | Shows how the price falls with the number, and which step you are on. |
| [Product Card](https://chrisholloway5.github.io/glowyx-ui/docs/components/product-card/) | One product in a list: picture, name, price, stars, colours and a quick add. |
| [Quantity Stepper](https://chrisholloway5.github.io/glowyx-ui/docs/components/quantity-stepper/) | Changes how many of something are wanted, down to none, with a bin at one. |
| [Rating Summary](https://chrisholloway5.github.io/glowyx-ui/docs/components/rating-summary/) | The average score, how the stars are spread, and a filter by stars. |
| [Returns Picker](https://chrisholloway5.github.io/glowyx-ui/docs/components/returns-picker/) | Picks what to send back from an order: which, how many, why, and what comes back. |
| [Review Card](https://chrisholloway5.github.io/glowyx-ui/docs/components/review-card/) | One customer's review: stars, words, pictures, what they bought and a reply. |
| [Seat Picker](https://chrisholloway5.github.io/glowyx-ui/docs/components/seat-picker/) | Chooses seats on a plan of a hall, a bus or a plane, by hand or the best ones free. |
| [Sticky Buy Bar](https://chrisholloway5.github.io/glowyx-ui/docs/components/sticky-buy-bar/) | Keeps the buy button at hand once the main one has scrolled out of sight. |
| [Stock Status](https://chrisholloway5.github.io/glowyx-ui/docs/components/stock-status/) | Says whether something can be bought: in stock, a few left, to order or gone. |
| [Subscription Options](https://chrisholloway5.github.io/glowyx-ui/docs/components/subscription-options/) | Chooses between buying once and getting it regularly, with how often and what it saves. |
| [Variant Matrix](https://chrisholloway5.github.io/glowyx-ui/docs/components/variant-matrix/) | Orders many variants at once: sizes across, colours down, a number in each cell. |
| [Variant Picker](https://chrisholloway5.github.io/glowyx-ui/docs/components/variant-picker/) | Chooses colour, size and other options of a product, and shows what is left. |
| [Wishlist Button](https://chrisholloway5.github.io/glowyx-ui/docs/components/wishlist-button/) | Saves a product for later with one press, to one list or to a list of your choice. |

## App templates

| Name | What it is |
|---|---|
| [Analytics dashboard](https://chrisholloway5.github.io/glowyx-ui/docs/blocks/analytics-dashboard/) | A sales dashboard you install and make your own: key numbers, charts, a target and recent orders, built from Glowyx's charts and components. |

## Themes

| Name | What it is |
|---|---|
| [Frosted surfaces](https://chrisholloway5.github.io/glowyx-ui/docs/themes/effect-glass/) | Twelve see-through surfaces as classes, on which words stay readable whatever is behind. |
| [Glowyx theme](https://chrisholloway5.github.io/glowyx-ui/docs/themes/theme/) | The default Glowyx UI colours and radius for light and dark mode, including the success, warning, info, glow and chart tokens. |
| [Gradients](https://chrisholloway5.github.io/glowyx-ui/docs/themes/effect-gradients/) | Seventy-two gradients as classes, each with the text colour that reads on it. |
| [Lines and edges](https://chrisholloway5.github.io/glowyx-ui/docs/themes/effect-lines/) | Fourteen edges for boxes and six dividers as classes. |
| [Shadows](https://chrisholloway5.github.io/glowyx-ui/docs/themes/effect-shadows/) | Forty-eight shadows as classes, in eight characters and six heights. |

## Typography

| Name | What it is |
|---|---|
| [Abril Fatface](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-abril-fatface/) | A fat poster serif with fine hairlines, for magazine titles and big numbers. |
| [Academic Pairing](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-pairing-academic/) | A science serif for titles and text, for papers, theses and teaching. |
| [Alfa Slab One](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-alfa-slab-one/) | A single, very heavy slab weight, for badges and packaging. |
| [Amiri](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-amiri/) | A classical Arabic book face with full vowel signs, for poems and scripture. |
| [Anton](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-anton/) | A single heavy, narrow weight after old adverts, for sale banners. |
| [Archivo](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-archivo/) | A grotesque from condensed to wide, for headlines and text in one family. |
| [Atkinson Hyperlegible Mono](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-atkinson-hyperlegible-mono/) | Fixed-width signs that are hard to mix up, for codes people read and type. |
| [Atkinson Hyperlegible Next](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-atkinson-hyperlegible-next/) | Letters kept hard to mix up, drawn with the Braille Institute for low vision. |
| [Be Vietnam Pro](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-be-vietnam-pro/) | A clean sans whose Vietnamese accents get as much care as its letters. |
| [Bebas Neue](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-bebas-neue/) | Tall, narrow capitals with no small letters, for short and loud headlines. |
| [Big Shoulders](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-big-shoulders/) | Tall, condensed letters drawn for the city of Chicago, for events and large figures. |
| [Bitter](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-bitter/) | A slab serif made for comfortable reading, even on small screens. |
| [Bodoni Moda](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-bodoni-moda/) | Hairlines against strong stems, for fashion titles at very large sizes. |
| [Bookish Pairing](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-pairing-bookish/) | Soft Fraunces titles over plain Source Sans text, for blogs, food and crafts. |
| [Bricolage Grotesque](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-bricolage-grotesque/) | An expressive grotesque whose odd joints show at large sizes. |
| [Cairo](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-cairo/) | A modern Arabic sans for headings and brands, with Latin that fits beside it. |
| [Cascadia Code](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-cascadia-code/) | Microsoft's terminal font, with ligatures and letters for Arabic and Hebrew. |
| [Caveat](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-caveat/) | Quick handwriting for notes, arrows and remarks beside a picture. |
| [Cinzel](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-cinzel/) | Roman stone capitals, large and small, for titles of a few words. |
| [Classic Pairing](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-pairing-classic/) | Garamond for titles and text, in the manner of a printed book. |
| [Clear Pairing](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-pairing-clear/) | The Atkinson Hyperlegible family throughout, for readers with low vision. |
| [Cormorant Garamond](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-cormorant-garamond/) | A delicate display serif with tiny small letters, for sizes from 24 px. |
| [Courier Prime](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-courier-prime/) | A typewriter face in the measure of Courier, for screenplays and letters. |
| [Dancing Script](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-dancing-script/) | A lively script with letters that bounce, for invitations and small shops. |
| [DM Sans](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-dm-sans/) | A low-contrast geometric sans, drawn for small text as well as headings. |
| [DM Serif Display](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-dm-serif-display/) | A confident, high-contrast serif in one weight, for headlines and menus. |
| [Doto](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-doto/) | Letters made of dots, like a departure board, for clocks and big figures. |
| [Drop Cap](https://chrisholloway5.github.io/glowyx-ui/docs/components/drop-cap/) | A large first letter over several lines at the start of an article. |
| [EB Garamond](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-eb-garamond/) | A revival of Garamond's 16th-century book face, with rich small details. |
| [Editorial Pairing](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-pairing-editorial/) | Elegant Playfair titles with warm Lato text, for magazines and travel. |
| [Elegant Pairing](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-pairing-elegant/) | Fine Cormorant titles over light Raleway, for hotels and weddings. |
| [Enterprise Pairing](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-pairing-enterprise/) | IBM Plex for text, code and Arabic, for large tools and reports. |
| [Essay Pairing](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-pairing-essay/) | Newsreader from title to footnote, for essays and newsletters. |
| [Figtree](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-figtree/) | A simple, cheerful sans in a small file, for apps and start pages. |
| [Fira Code](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-fira-code/) | A code font that joins arrows and comparisons into single signs. |
| [Fit Text](https://chrisholloway5.github.io/glowyx-ui/docs/components/fit-text/) | Sizes a headline, name or number so that it just fills its width or box. |
| [Frank Ruhl Libre](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-frank-ruhl-libre/) | The classic face of Hebrew books and newspapers, now in many weights. |
| [Fraunces](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-fraunces/) | A soft old-style serif whose quirks you can turn up or down. |
| [Fredoka](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-fredoka/) | Big, round, cheerful letters for children's sites, with Hebrew too. |
| [Friendly Pairing](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-pairing-friendly/) | Rounded Nunito for titles and text, for learning, families and health. |
| [Gallery Pairing](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-pairing-gallery/) | Wide Syne titles with calm Work Sans text, for portfolios and culture. |
| [Geist](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-geist/) | A crisp, even sans for developer sites, with a code font to match. |
| [Geist Mono](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-geist-mono/) | A precise fixed-width partner to Geist, for code, figures and small labels. |
| [Google Sans Flex](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-google-sans-flex/) | Google's sans, with axes for width, slant, roundness and size. |
| [Great Vibes](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-great-vibes/) | A flowing formal script with large capitals, for weddings and certificates. |
| [Hanken Grotesk](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-hanken-grotesk/) | A quiet sans in the classic manner, for agencies and portfolios. |
| [Heebo](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-heebo/) | Roboto's Latin with Hebrew letters to match, for apps in both. |
| [IBM Plex Mono](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-ibm-plex-mono/) | A code font with typewriter details and an italic of its own. |
| [IBM Plex Sans](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-ibm-plex-sans/) | An engineered sans with squared details, for enterprise tools and technical writing. |
| [IBM Plex Sans Arabic](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-ibm-plex-sans-arabic/) | The Arabic companion to IBM Plex Sans, for tools in two languages. |
| [Inline List](https://chrisholloway5.github.io/glowyx-ui/docs/components/inline-list/) | Names or facts in one line, joined as the language does: Ana, Ben and 3 more. |
| [Instrument Sans](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-instrument-sans/) | A sharp, slightly playful sans that can also be set narrow. |
| [Instrument Serif](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-instrument-serif/) | A narrow display serif in one weight, for large headlines on launch pages. |
| [Inter](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-inter/) | A neutral sans drawn for screens, clear in dense tables and small labels. |
| [JetBrains Mono](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-jetbrains-mono/) | A code font with tall small letters, so code stays legible at small sizes. |
| [Josefin Sans](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-josefin-sans/) | A 1920s geometric sans with low small letters, for menus and invitations. |
| [Kalam](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-kalam/) | A pen hand for notes and comics in English and Hindi. |
| [Kanit](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-kanit/) | A square, modern Thai face without loops, for shops, sport and brands. |
| [Lato](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-lato/) | A warm sans with half-round details that still looks serious in a report. |
| [Launch Pairing](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-pairing-launch/) | A narrow serif headline over its sister sans, for landing pages. |
| [Lexend](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-lexend/) | A widely spaced sans designed to make short texts easier to read. |
| [Libre Baskerville](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-libre-baskerville/) | A wide Baskerville made for body text, for law, universities and letters. |
| [Limelight](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-limelight/) | Theatre-poster letters in the style of the 1920s, for cinemas and bars. |
| [Link](https://chrisholloway5.github.io/glowyx-ui/docs/components/link/) | A text link with clear looks for reading, menus and pages outside. |
| [Link Overlay](https://chrisholloway5.github.io/glowyx-ui/docs/components/link-overlay/) | Makes a whole card or row open one link, with other links in it still working. |
| [List](https://chrisholloway5.github.io/glowyx-ui/docs/components/list/) | Bulleted, numbered and icon lists for text, with marks that line up at any length. |
| [Literata](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-literata/) | A book serif drawn for e-readers, with Greek and Cyrillic as well as Latin. |
| [Lora](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-lora/) | A serif with brushed curves and moderate contrast, for stories and blogs. |
| [LXGW WenKai TC](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-lxgw-wenkai-tc/) | A gentle, brush-like kai face for poems and learning in traditional Chinese. |
| [Manrope](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-manrope/) | A sans between geometric and classic, with clear figures for finance and dashboards. |
| [Many Languages Pairing](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-pairing-many-languages/) | Noto for text and code, ready to grow by a font for each script. |
| [Martian Mono](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-martian-mono/) | A wide, sturdy code font that you can also set narrower. |
| [Merriweather](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-merriweather/) | A sturdy serif with open letters, for long articles on screens. |
| [Mona Sans](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-mona-sans/) | GitHub's sans, which stretches from narrow to wide for confident headlines. |
| [Montserrat](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-montserrat/) | A wide sans modelled on old signs in Buenos Aires, for headings and navigation. |
| [Mukta](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-mukta/) | A friendly sans for Hindi, Marathi and Nepali, with open signs. |
| [Newsreader](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-newsreader/) | A text serif drawn for news, essays and newsletters read on screens. |
| [Newsroom Pairing](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-pairing-newsroom/) | Firm sans headlines over a reading serif, for news and long articles. |
| [Noto Naskh Arabic](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-naskh-arabic/) | Arabic in the traditional naskh style, for articles and longer texts. |
| [Noto Nastaliq Urdu](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-nastaliq-urdu/) | Urdu in its hanging, sloping nastaliq hand; give its lines plenty of height. |
| [Noto Sans](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-sans/) | An even sans for sites in many languages, with a sister font for most scripts. |
| [Noto Sans Arabic](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-sans-arabic/) | A sans for interfaces in Arabic, Persian, Urdu, Pashto and Kurdish. |
| [Noto Sans Armenian](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-sans-armenian/) | A sans for Armenian, large and small letters, in nine weights. |
| [Noto Sans Bengali](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-sans-bengali/) | A sans that serves both Bengali and Assamese, for apps and forms. |
| [Noto Sans Devanagari](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-sans-devanagari/) | A sans for interfaces in Hindi, Marathi, Nepali and Sanskrit. |
| [Noto Sans Ethiopic](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-sans-ethiopic/) | A sans for the Ethiopic script, as Amharic and Tigrinya use it. |
| [Noto Sans Georgian](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-sans-georgian/) | A sans for Georgian, from body text to heavy titles. |
| [Noto Sans Gujarati](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-sans-gujarati/) | An even sans for Gujarati, in apps, shops and forms. |
| [Noto Sans Gurmukhi](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-sans-gurmukhi/) | A sans for Punjabi as India writes it, in Gurmukhi letters. |
| [Noto Sans Hebrew](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-sans-hebrew/) | A plain Hebrew sans for apps, in every weight from thin to black. |
| [Noto Sans JP](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-sans-jp/) | A plain Japanese gothic for interfaces, from thin to black. |
| [Noto Sans Kannada](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-sans-kannada/) | A sans for Kannada text and controls, normal or narrow. |
| [Noto Sans Khmer](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-sans-khmer/) | A sans for Khmer, the script of Cambodia, for controls and running text. |
| [Noto Sans KR](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-sans-kr/) | An even Korean gothic for apps, forms and labels. |
| [Noto Sans Lao](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-sans-lao/) | A sans for Lao interfaces that matches the Noto one for Thai. |
| [Noto Sans Malayalam](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-sans-malayalam/) | A sans for the rounded letters of Malayalam, for interfaces and labels. |
| [Noto Sans Mono](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-sans-mono/) | A plain code font that also covers Greek, Cyrillic and Vietnamese. |
| [Noto Sans Myanmar](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-sans-myanmar/) | A Unicode sans for Burmese, for apps and sites in Myanmar. |
| [Noto Sans Oriya](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-sans-oriya/) | A sans for Odia, the script that Unicode calls Oriya. |
| [Noto Sans SC](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-sans-sc/) | A plain sans for interfaces in simplified Chinese. |
| [Noto Sans Sinhala](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-sans-sinhala/) | A sans for Sinhala, to stand beside Tamil and English in Sri Lanka. |
| [Noto Sans Tamil](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-sans-tamil/) | An even sans for Tamil, for apps in India, Sri Lanka and Singapore. |
| [Noto Sans TC](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-sans-tc/) | A plain sans for interfaces in traditional Chinese, in the forms used in Taiwan. |
| [Noto Sans Telugu](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-sans-telugu/) | A sans for Telugu interfaces, from light labels to black headlines. |
| [Noto Sans Thai](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-sans-thai/) | A Thai sans without loops, for menus, buttons and forms. |
| [Noto Serif](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-serif/) | The serif beside Noto Sans, for reading in Latin, Greek and Cyrillic. |
| [Noto Serif JP](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-serif-jp/) | A Japanese mincho for articles, books and quiet titles. |
| [Noto Serif KR](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-serif-kr/) | A Korean myeongjo for books, articles and quiet titles. |
| [Noto Serif SC](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-serif-sc/) | A Songti serif for long reading in simplified Chinese. |
| [Noto Serif TC](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-noto-serif-tc/) | A Mingti serif for books and articles in traditional Chinese. |
| [Number Text](https://chrisholloway5.github.io/glowyx-ui/docs/components/number-text/) | Writes numbers, percentages, units and file sizes as the reader's language does. |
| [Nunito](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-nunito/) | A soft sans with rounded ends, for learning, health and families. |
| [Onest](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-onest/) | A sans that treats Latin and Cyrillic as equals, for interfaces and texts. |
| [Open Sans](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-open-sans/) | An open, friendly sans for body text, services and emails. |
| [Orbitron](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-orbitron/) | Squared, futuristic letters for games, clocks and control rooms. |
| [Oswald](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-oswald/) | A narrow gothic in several weights, for news headlines and tight columns. |
| [Outfit](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-outfit/) | A geometric sans with a calm rhythm, for wordmarks and landing pages. |
| [Pacifico](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-pacifico/) | A round brush script with a holiday mood, for names and short signs. |
| [Permanent Marker](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-permanent-marker/) | Thick felt-pen letters, for a strong word on a sign or label. |
| [Pixelify Sans](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-pixelify-sans/) | Pixel letters that stay readable in the headings of games and retro pages. |
| [Playfair Display](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-playfair-display/) | A high-contrast serif for elegant titles; too fine for small text. |
| [Playwrite US Modern](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-playwrite-us-modern/) | A joined school hand as taught in the US, for writing exercises. |
| [Plus Jakarta Sans](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-plus-jakarta-sans/) | A round, modern sans with lively shapes, for consumer apps and landing pages. |
| [Poppins](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-poppins/) | A geometric sans built on near-perfect circles, for short and bold words. |
| [Poster Pairing](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-pairing-poster/) | Tall capitals over plain Open Sans, for events, sport and film. |
| [Public Pairing](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-pairing-public/) | Slab titles over a neutral sans, for public services and reports. |
| [Public Sans](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-public-sans/) | A strong, neutral sans made by the US government for its own websites. |
| [Pull Quote](https://chrisholloway5.github.io/glowyx-ui/docs/components/pull-quote/) | Lifts a sentence out of an article and shows it large beside the text. |
| [Quicksand](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-quicksand/) | A light sans of circles and rounded ends, for short words from 16 px. |
| [Quiet Pairing](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-pairing-quiet/) | Inter for titles and text with JetBrains Mono: a neutral voice for any tool. |
| [Raleway](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-raleway/) | A slender sans with a crossed w, at home in light headings and portfolios. |
| [Recursive](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-recursive/) | One family that slides from strict to casual, and from natural to fixed widths. |
| [Roboto](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-roboto/) | Android's sans, with enough weights and widths for a whole app. |
| [Roboto Condensed](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-roboto-condensed/) | A narrow Roboto for dense tables, timetables and chart labels. |
| [Roboto Mono](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-roboto-mono/) | The fixed-width member of the Roboto family, for code and columns of figures. |
| [Roboto Slab](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-roboto-slab/) | A geometric slab serif with an open rhythm, for headings and technical blogs. |
| [Rubik](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-rubik/) | A sans with slightly rounded corners, for games and sites in Hebrew. |
| [Sarabun](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-sarabun/) | A Thai face in the manner of official documents, for forms and letters. |
| [Search Highlight](https://chrisholloway5.github.io/glowyx-ui/docs/components/search-highlight/) | Marks the words somebody searched for inside a result's text. |
| [Shantell Sans](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-shantell-sans/) | A marker hand whose bounce and looseness you can set. |
| [Sidenote](https://chrisholloway5.github.io/glowyx-ui/docs/components/sidenote/) | Notes, pictures and asides in the margin beside the line they belong to. |
| [Source Code Pro](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-source-code-pro/) | A quiet code font that keeps signs such as 0 and O, or 1 and l, well apart. |
| [Source Sans 3](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-source-sans-3/) | A plain working sans for forms, reports and long documentation. |
| [Source Serif 4](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-source-serif-4/) | A sober reading serif with shapes for captions, text and headlines. |
| [Space Grotesk](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-space-grotesk/) | A quirky, technical sans that grew out of Space Mono. |
| [Space Mono](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-space-mono/) | A geometric fixed-width face with a retro streak, for labels and short titles. |
| [Space Pairing](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-pairing-space/) | Quirky Space Grotesk titles over neutral Inter, for technology and hardware. |
| [Spectral](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-spectral/) | A light, elegant text serif for essays and quiet pages. |
| [STIX Two Math](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-stix-two-math/) | The signs of mathematics, for formulas written in MathML. |
| [STIX Two Text](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-stix-two-text/) | A serif for science, with the signs and letters that papers need. |
| [Syne](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-syne/) | An art-centre sans that turns very wide in its boldest weight. |
| [Technical Pairing](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-pairing-technical/) | Geist with its own code font, for developer tools and documentation. |
| [Truncate](https://chrisholloway5.github.io/glowyx-ui/docs/components/truncate/) | Shortens a name, path or code to one line and shows all of it on demand. |
| [Two Alphabets Pairing](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-pairing-two-alphabets/) | Unbounded and Onest, both at home in Latin and Cyrillic. |
| [Unbounded](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-unbounded/) | Very wide, rounded letters for short titles in Latin and Cyrillic. |
| [Vazirmatn](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-vazirmatn/) | A Persian and Arabic sans for screens, with Latin letters included. |
| [Victor Mono](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-victor-mono/) | A slim code font whose italics join up like handwriting. |
| [Work Sans](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-work-sans/) | A sans after early grotesques, tuned for body text from 14 to 48 px. |
| [Young Pairing](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-pairing-young/) | Plus Jakarta Sans throughout, with bold weights to carry the titles. |
| [Zen Kaku Gothic New](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-zen-kaku-gothic-new/) | A calm Japanese gothic with a classic touch, for brands and portfolios. |
| [Zilla Slab](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-zilla-slab/) | A smooth slab serif with a technical air, for headings and reports. |

## Hooks

| Name | What it is |
|---|---|
| [useAddressState](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-address-state/) | Keeps filters, sorting, tab and page in the address, so Back and links work. |
| [useAnnounce](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-announce/) | Says a short message to screen readers, politely and without repeating itself. |
| [useAsyncAction](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-async-action/) | Runs something that takes time: with its state, its error, and no double sending. |
| [useAsyncOptions](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-async-options/) | Loads options while a person types: waits, cancels, caches and pages. |
| [useAudioLevel](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-audio-level/) | Measures how loud a microphone or a player is, from 0 to 1, for drawing a voice. |
| [useAutoAdvance](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-auto-advance/) | Moves through a few panels by itself, and stops the moment somebody takes over. |
| [useBreakpoint](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-breakpoint/) | Tells which of Tailwind's widths the window has reached, or picks a value by width. |
| [useClickOutside](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-click-outside/) | Calls you when somebody presses outside an element, but not when they scroll. |
| [useConfirmPress](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-confirm-press/) | One press arms, a second confirms: for buttons that must not act by accident. |
| [useConnection](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-connection/) | Tells whether requests really get through, not only what the browser believes. |
| [useControllableState](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-controllable-state/) | State that a component keeps itself, or leaves to its owner, with one line. |
| [useCopy](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-copy/) | Copies text and tells for two seconds whether it worked. |
| [useDataTable](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-data-table/) | Holds a table's sort, filters, page, selection and columns, and gives its rows. |
| [useDateSegments](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-date-segments/) | The engine behind date, time and duration fields: one small input for each part. |
| [useDateSettings](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-date-settings/) | One place to set language, time zone, first weekday and clock for all date pieces. |
| [useDeadline](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-deadline/) | Counts down to a moment in time, right even after the computer has slept. |
| [useDebouncedCallback](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-debounced-callback/) | Waits for a pause before it calls your function, and cleans up after itself. |
| [useDebouncedValue](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-debounced-value/) | A value that follows another once it has been quiet for a while. |
| [useDismissed](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-dismissed/) | Remembers that somebody closed a thing, and when it may come back. |
| [useDocumentOrder](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-document-order/) | Numbers things that stand anywhere in a page by their order in it. |
| [useDocumentTitle](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-document-title/) | Sets the tab's title, for a number that changes or a call that comes in. |
| [useDraft](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-draft/) | Keeps a half-filled form on the device and offers it back after a reload. |
| [useDragGesture](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-drag-gesture/) | Follows a drag by mouse, pen or finger without stealing the page's scrolling. |
| [useDragOrder](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-drag-order/) | Lets people put things in another order by pointer, by touch and from the keyboard. |
| [useEdgeInset](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-edge-inset/) | Lets bars fixed to an edge make room for each other and for what has focus. |
| [useElapsed](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-elapsed/) | Counts the time since a moment, once a second, and stops when the work does. |
| [useElementSize](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-element-size/) | The width and height of an element, as they change. |
| [useEnterExit](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-enter-exit/) | Keeps an element on the page until its way out has been drawn, then removes it. |
| [useEventListener](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-event-listener/) | Adds an event listener to the window, the document or an element, and removes it. |
| [useFavicon](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-favicon/) | Puts a dot, a number or progress on the icon in the browser's tab. |
| [useFieldGroup](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-field-group/) | Lets a control made of several inputs act as one inside Field and Form. |
| [useFileDrop](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-file-drop/) | Takes files that people drop on an element or paste, and nothing else. |
| [useFitScale](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-fit-scale/) | Gives the factor that fits a screen of a fixed width into the room it has. |
| [useFocusTrap](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-focus-trap/) | Keeps focus in a part of the page and gives it back afterwards. |
| [useFocusWithin](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-focus-within/) | Tells whether focus is anywhere inside an element, and when it has truly left. |
| [useFormSubmit](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-form-submit/) | Sends a form once, keeps its state and sorts the reply into field and form errors. |
| [useFullscreen](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-fullscreen/) | Shows one element over the whole screen, and says when that begins and ends. |
| [useGridCells](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-grid-cells/) | Moves the focus between the cells of a grid and marks a range of them. |
| [useHash](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-hash/) | The part of the address after #, to open a tab or an answer from a link. |
| [useHeldKey](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-held-key/) | Tells whether a key such as Shift or Alt is held down, and never gets stuck. |
| [useHotkey](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-hotkey/) | Runs something on a shortcut such as mod+k, on every keyboard layout. |
| [useHydrated](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-hydrated/) | Tells whether React has taken over the page, for what only a browser knows. |
| [useIdle](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-idle/) | Tells when nobody has touched the page for a while, in any of its tabs. |
| [useImageColors](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-image-colors/) | Finds a picture's main colours, and tones of them that text can be read on. |
| [useImageStatus](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-image-status/) | Says whether a picture is loading, loaded or broken, on server-rendered pages too. |
| [useInputKind](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-input-kind/) | Tells whether somebody is using the keyboard, a mouse, a pen or a finger just now. |
| [useInterval](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-interval/) | Repeats something at a steady pace, and rests when you want it to. |
| [useInView](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-in-view/) | Whether an element is on screen. |
| [useIsCut](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-is-cut/) | Tells whether a text is cut off by its box, and keeps telling as either changes. |
| [useIsomorphicLayoutEffect](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-isomorphic-layout-effect/) | A layout effect that doesn't warn when a server renders it on React 18. |
| [useKeyboardInset](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-keyboard-inset/) | How much of the page the phone's keyboard covers, so a bar can stay above it. |
| [useLayoutMotion](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-layout-motion/) | Lets elements glide from where they were to where a render puts them. |
| [useLeaveGuard](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-leave-guard/) | Asks before unsaved work is lost by a link, the back button or a closed tab. |
| [useLongPress](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-long-press/) | Notices when somebody holds an element down, without a stray click after it. |
| [useMediaQuery](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-media-query/) | Tells whether a CSS media query matches, and follows it while it changes. |
| [useMediaState](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-media-state/) | Follows a video or audio element: playing, time, length, volume, speed, errors. |
| [useMergedRefs](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-merged-refs/) | Gives one element to several refs: the caller's, your own and a hook's. |
| [useMoney](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-money/) | Sets currency, locale and tax wording once for every price below it. |
| [useMotionScope](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-motion-scope/) | Whether the page, or a part of it, has been asked to stand still. |
| [useNow](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-now/) | The current time and the current day, ticking only as often as needed, safe on a server. |
| [useObjectUrl](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-object-url/) | Gives a chosen file an address to show it by, and frees it when it is done with. |
| [useOptimisticValue](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-optimistic-value/) | Shows a change at once, sends the last one, and goes back when saving fails. |
| [useOverflowItems](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-overflow-items/) | Finds out how many items of a row fit, so that the rest can go into a menu. |
| [usePageVisible](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-page-visible/) | Whether the browser tab is visible. |
| [usePanZoom](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-pan-zoom/) | Moves and enlarges what is in a frame by pointer, wheel, pinch and keys. |
| [usePasskey](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-passkey/) | Signs in with a passkey or makes one, and turns failures into plain reasons. |
| [usePointerDrag](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-pointer-drag/) | Follows a finger, pen or mouse over an area, as fractions of its size. |
| [usePrevious](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-previous/) | The value a prop or state had before its last change. |
| [usePrint](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-print/) | Prints one part of the page as it looks, without the rest. |
| [useRecords](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-records/) | Changes a list at once, sends each change, and puts it back when that fails. |
| [useReducedMotion](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-reduced-motion/) | Whether the user has asked their system for reduced motion. |
| [useRemembered](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-remembered/) | Remembers a small choice, such as a panel's width, over visits and tabs. |
| [useResend](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-resend/) | Lets people ask for a mail or code again, with a wait that survives a reload. |
| [useResizeHandle](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-resize-handle/) | Makes a separator that people drag, or move with the keys, to change a size. |
| [useResizeObserver](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-resize-observer/) | Runs a function when an element changes its size, without rendering. |
| [useRovingFocus](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-roving-focus/) | One tab stop for a group of controls, and arrow keys to move inside it. |
| [useScrollLock](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-scroll-lock/) | Keeps the page behind from scrolling, without a jump, until the last one lets go. |
| [useScrollProgress](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-scroll-progress/) | Calls you with a number from 0 to 1 as an element travels through the view. |
| [useScrollRestore](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-scroll-restore/) | Brings a scrolling area back to where it was when people return to a page. |
| [useScrollSpy](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-scroll-spy/) | Tells which section of a page the reader is in. |
| [useScrollState](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-scroll-state/) | Tells whether the page or an area is at its start, at its end, and which way it moves. |
| [useSmoothText](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-smooth-text/) | Lets text that arrives in lumps appear at an even pace, without falling behind. |
| [useSound](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-sound/) | Plays a short sound for an event, once people have allowed it with a press. |
| [useStableCallback](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-stable-callback/) | A function that keeps its identity and still sees the newest props and state. |
| [useSteadyPending](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-steady-pending/) | Turns a loading flag into one that never flickers: it waits, then stays a moment. |
| [useSteps](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-steps/) | Keeps the place in a list of steps: where you are, what is done, where you may go. |
| [useStepUp](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-step-up/) | Runs a sensitive action, asks who you are if the server wants it, then runs it again. |
| [useStickToBottom](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-stick-to-bottom/) | Keeps a scrolling area at its end while it grows, until the reader scrolls away. |
| [useTargetRect](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-target-rect/) | Follows where an element is on screen, also when it mounts late or moves. |
| [useTextFit](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-text-fit/) | Finds the largest font size at which a text still fits its box. |
| [useTextFormat](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-text-format/) | Formats a text while people type it, keeps the caret in its place, and gives you the plain value. |
| [useThemeReveal](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-theme-reveal/) | Lets a new theme spread over the page from the button that chose it. |
| [useThrottledCallback](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-throttled-callback/) | Calls your function at most once in a while, or once a frame, however often it fires. |
| [useTimeout](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-timeout/) | Runs something once after a while, unless the component goes away first. |
| [useToggle](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-toggle/) | On and off, or the next of a few values, with functions safe to hand to onClick. |
| [useTree](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-tree/) | The state and the keys of a tree: what is open, chosen, ticked and in focus. |
| [useUndo](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-undo/) | State with undo and redo, in steps that a person would call one step. |
| [useVirtualRows](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-virtual-rows/) | Works out which rows of a long list are on screen, with rows of any height. |
| [useVoiceRecorder](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-voice-recorder/) | Records the microphone and hands you the sound, with its permission and its errors. |
| [useWakeLock](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-wake-lock/) | Keeps the screen from going dark while somebody cooks, presents or scans. |
| [useWhyRender](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-why-render/) | Writes to the console which prop or state made a component render, in development. |
| [useWindowSize](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-window-size/) | The width and height of the window, at most once a frame. |

<!-- /sync:catalogue -->

Missing something? [Request a component](https://github.com/chrisholloway5/glowyx-ui/issues/new?template=component_request.yml).
