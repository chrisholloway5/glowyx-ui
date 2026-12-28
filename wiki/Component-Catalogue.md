# Component catalogue

This page lists the <!-- sync:components -->733 components<!-- /sync:components --> of Glowyx UI by what they are for, and its templates, themes, fonts and <!-- sync:hooks -->173 hooks<!-- /sync:hooks -->. Each name links to its page in the docs, with the code. The [Roadmap](Roadmap) says what comes next.

The <!-- sync:icons -->7,085 icons<!-- /sync:icons --> aren't here. [The docs](https://glowyx-ui.com/docs/icons/) let you find one by its name or by what it is for.

If a name isn't here, it may be under another. The search in the [docs](https://glowyx-ui.com/), Ctrl+K or ⌘K, knows what others call a thing: "modal" finds Dialog.

The npm package has all of this but the sections, the fonts and the templates. The page of each template has the command that copies it. Copy a section with the shadcn CLI, as in `npx shadcn@latest add https://glowyx-ui.com/r/analytics-dashboard.json`. The CLI brings our Card, Table and the rest with it, and asks before it replaces files of the same names from shadcn/ui: the dashboard needs ours.

<!-- sync:contents -->

[Forms and inputs](#forms-and-inputs) (101) ·
[Dates and times](#dates-and-times) (46) ·
[Data display](#data-display) (89) ·
[Media](#media) (36) ·
[Navigation](#navigation) (46) ·
[Layout](#layout) (23) ·
[Overlays](#overlays) (30) ·
[Feedback](#feedback) (52) ·
[Charts](#charts) (81) ·
[Text effects](#text-effects) (16) ·
[Background effects](#background-effects) (9) ·
[Interactive effects](#interactive-effects) (35) ·
[Animated icons](#animated-icons) (38) ·
[Chat and AI](#chat-and-ai) (45) ·
[Commerce](#commerce) (62) ·
[Templates](#templates) (10) ·
[Website sections](#website-sections) (87) ·
[App sections](#app-sections) (53) ·
[Shop sections](#shop-sections) (20) ·
[Themes and styles](#themes-and-styles) (53) ·
[Typography](#typography) (24) ·
[Fonts and pairings](#fonts-and-pairings) (586) ·
[Hooks](#hooks) (173)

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
| [Certificate Field](https://glowyx-ui.com/docs/components/certificate-field/) | Takes a certificate or key and says whose it is, until when it holds, and if both fit. |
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
| [Company Lookup](https://glowyx-ui.com/docs/components/company-lookup/) | Finds a firm in a register and fills in its legal name, address and state. |
| [Conditional Fields](https://glowyx-ui.com/docs/components/conditional-fields/) | Shows further questions when an answer asks for them, and forgets them otherwise. |
| [Contact Log](https://glowyx-ui.com/docs/components/contact-log/) | Writes down a call, visit or email in seconds: with whom, the outcome, what is next. |
| [Copy Button](https://glowyx-ui.com/docs/components/copy-button/) | Copies text to the clipboard and says that it did. |
| [Copy Field](https://glowyx-ui.com/docs/components/copy-field/) | Shows a link, a key or a command to take away, with a button that copies it. |
| [Country Select](https://glowyx-ui.com/docs/components/country-select/) | Picks a country by name in any language, by code or by an older name. |
| [Currency Input](https://glowyx-ui.com/docs/components/currency-input/) | An amount of money, typed as people write it and kept exact. |
| [Decision Box](https://glowyx-ui.com/docs/components/decision-box/) | Approves, refuses or sends back, with a reason where needed, or hands it over. |
| [Email Field](https://glowyx-ui.com/docs/components/email-field/) | An email input that notices a mistyped provider and offers the right one. |
| [Error Summary](https://glowyx-ui.com/docs/components/error-summary/) | Lists what is wrong with a form after a submit, with a link to each field. |
| [Expanding Button](https://glowyx-ui.com/docs/components/expanding-button/) | An icon button that opens to show its words when it matters. |
| [Field](https://glowyx-ui.com/docs/components/field/) | Wires a control to its label, description and error message, and groups controls in a fieldset. |
| [Field in Use](https://glowyx-ui.com/docs/components/field-in-use/) | Keeps a field for the person who types in it, and shows the others who that is. |
| [Field Trigger](https://glowyx-ui.com/docs/components/field-trigger/) | The closed look of a select for any popup: a table, a tree, a map or your own list. |
| [File Upload](https://glowyx-ui.com/docs/components/file-upload/) | Chooses files by button, drop or paste, checks them and shows how each upload goes. |
| [Filter Bar](https://glowyx-ui.com/docs/components/filter-bar/) | Conditions as chips above a list: add one, change its value, take it away. |
| [Floating Label](https://glowyx-ui.com/docs/components/floating-label/) | A field with its label inside the frame, that moves up and stays readable. |
| [Form](https://glowyx-ui.com/docs/components/form/) | A form that shows the error of every wrong field on submit and focuses the first. |
| [Form Layout](https://glowyx-ui.com/docs/components/form-layout/) | Sections, columns and action rows that keep long forms easy to read. |
| [Icon Button](https://glowyx-ui.com/docs/components/icon-button/) | A button with only an icon, that always has a name and shows it in a tooltip. |
| [Info Tip](https://glowyx-ui.com/docs/components/info-tip/) | A small button beside a label that explains a term, by mouse, finger and keys. |
| [Inherited Setting](https://glowyx-ui.com/docs/components/inherited-setting/) | A setting that comes from above, with an own value for those who want one. |
| [Inline Edit](https://glowyx-ui.com/docs/components/inline-edit/) | Text that turns into a field where it stands, and saves or takes back the change. |
| [Input](https://glowyx-ui.com/docs/components/input/) | A text field with a visible focus ring and an invalid state. |
| [Input Group](https://glowyx-ui.com/docs/components/input-group/) | One frame around an input with icons, text, buttons or a select at its sides. |
| [Institution Picker](https://glowyx-ui.com/docs/components/institution-picker/) | Finds a school, clinic or firm among thousands and goes on to its sign-in. |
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
| [People Picker](https://glowyx-ui.com/docs/components/people-picker/) | Finds colleagues by name, team or role, shows who is away, and adds you in one press. |
| [Phone Input](https://glowyx-ui.com/docs/components/phone-input/) | A phone number in any form people write it, stored as one international number. |
| [Preference Matrix](https://glowyx-ui.com/docs/components/preference-matrix/) | A table of switches or ticks: what against where, or who against what. |
| [Query Builder](https://glowyx-ui.com/docs/components/query-builder/) | Builds conditions with all, any and nested groups, for segments and rules. |
| [Question Flow](https://glowyx-ui.com/docs/components/question-flow/) | Asks one question at a time and chooses the next by the answer. |
| [Question Matrix](https://glowyx-ui.com/docs/components/question-matrix/) | Several statements answered on one scale, as a table, and as cards on a phone. |
| [Radio Group](https://glowyx-ui.com/docs/components/radio-group/) | A set of options where only one can be chosen. |
| [Range Filter](https://glowyx-ui.com/docs/components/range-filter/) | From and to: two fields, a slider and bars that show how many results lie where. |
| [Ranking List](https://glowyx-ui.com/docs/components/ranking-list/) | Puts options in order of importance by dragging, buttons or typed numbers. |
| [Rating](https://glowyx-ui.com/docs/components/rating/) | Gives or shows a rating with stars, or with any icon of your own. |
| [Recipients Field](https://glowyx-ui.com/docs/components/recipients-field/) | To, Copy and Hidden copy of an email, with addresses as chips and outsiders marked. |
| [Record Picker](https://glowyx-ui.com/docs/components/record-picker/) | Joins records from another list: search, choose, see them as chips or make one. |
| [Recovery Phrase Field](https://glowyx-ui.com/docs/components/recovery-phrase-field/) | Takes the twelve or twenty-four words that bring back a key, and checks the whole. |
| [Repeater](https://glowyx-ui.com/docs/components/repeater/) | A group of fields people can add, remove and put in order, as often as needed. |
| [Request Builder](https://glowyx-ui.com/docs/components/request-builder/) | Puts an API call together: method, address, parameters, headers and body, then sends it. |
| [Resizable Textarea](https://glowyx-ui.com/docs/components/resizable-textarea/) | A text area with a handle that also works by finger and by keys, and row limits. |
| [Rich Text Editor](https://glowyx-ui.com/docs/components/rich-text-editor/) | Formatted text with headings, lists and links, for comments, articles and mails. |
| [Rights Table](https://glowyx-ui.com/docs/components/rights-table/) | Who may do what: roles across, rights down, and what changed before it is saved. |
| [Save Status](https://glowyx-ui.com/docs/components/save-status/) | Says that a field or page saves itself: saving, saved, or not saved with a retry. |
| [Schema Form](https://glowyx-ui.com/docs/components/schema-form/) | Draws a whole form from a list of its fields, with your own controls where needed. |
| [Scope Picker](https://glowyx-ui.com/docs/components/scope-picker/) | Choose parts of an organisation, with or without what is below, and except some. |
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
| [Tags Input](https://glowyx-ui.com/docs/components/tags-input/) | Turns typed or pasted words into tags: labels, keywords, email addresses. |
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
| [Add to Calendar](https://glowyx-ui.com/docs/components/add-to-calendar/) | Puts an event into the reader's own calendar, as a file or by a link. |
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
| [Event Form](https://glowyx-ui.com/docs/components/event-form/) | Makes or changes a calendar event: title, times, all day, repeats and place. |
| [Event Tray](https://glowyx-ui.com/docs/components/event-tray/) | What has no time yet, beside a calendar, to drag onto its day or place by keyboard. |
| [Interval Timer](https://glowyx-ui.com/docs/components/interval-timer/) | Runs through rounds of work and rest, and shows and says what comes next. |
| [Live Time Window](https://glowyx-ui.com/docs/components/live-time-window/) | Sets the stretch of time a live page shows: moving on, held, typed or enlarged. |
| [Local Time](https://glowyx-ui.com/docs/components/local-time/) | A moment shown as date and time in the reader's own zone, or in several at once. |
| [Month Picker](https://glowyx-ui.com/docs/components/month-picker/) | A month, a quarter or a year, or a span of them, from one small grid. |
| [Opening Hours](https://glowyx-ui.com/docs/components/opening-hours/) | Whether a place is open now, when that changes, and its hours of the week. |
| [Period Picker](https://glowyx-ui.com/docs/components/period-picker/) | A report's period with its comparison: last 30 days against the 30 days before. |
| [Period Stepper](https://glowyx-ui.com/docs/components/period-stepper/) | Go to the previous or next day, week, month or year, with the period between. |
| [Range Calendar](https://glowyx-ui.com/docs/components/range-calendar/) | A calendar to pick a first and a last day, over as many months as it takes. |
| [Recurrence Editor](https://glowyx-ui.com/docs/components/recurrence-editor/) | Says how something repeats: every weekday, or monthly on the last Friday. |
| [Relative Time](https://glowyx-ui.com/docs/components/relative-time/) | How long ago or how soon, in the reader's language, kept up to date by itself. |
| [Resource Scheduler](https://glowyx-ui.com/docs/components/resource-scheduler/) | People or things in rows against a line of days or hours, with bars to plan by. |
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
| [Access Explainer](https://glowyx-ui.com/docs/components/access-explainer/) | Says why somebody can or can't open a thing, and what decides it. |
| [Access List](https://glowyx-ui.com/docs/components/access-list/) | Who may see or change something: people and groups, each with a right. |
| [Access List Add](https://glowyx-ui.com/docs/components/access-list-add/) | Adds people to who has access, with a right and a note. |
| [Access List Link](https://glowyx-ui.com/docs/components/access-list-link/) | Who gets in with a link, and the address to copy. |
| [Activity Feed](https://glowyx-ui.com/docs/components/activity-feed/) | Who did what and when: a history of people's actions, grouped by day. |
| [Approval Chain](https://glowyx-ui.com/docs/components/approval-chain/) | Who has to agree, in which order, who did, and whose turn it is. |
| [Article Parts](https://glowyx-ui.com/docs/components/article-parts/) | The card, the byline and the topics that every blog list and article shares. |
| [Audit Entry](https://glowyx-ui.com/docs/components/audit-entry/) | One line of a log in full: who, when, from where, and the values before and after. |
| [Avatar](https://glowyx-ui.com/docs/components/avatar/) | A person's picture, with their initials when there is no picture, alone or in a group. |
| [Avatar Group](https://glowyx-ui.com/docs/components/avatar-group/) | The first few avatars of a group, a number for the rest, and a list of everybody. |
| [Badge](https://glowyx-ui.com/docs/components/badge/) | A short label for a status, a count or a category. It stays on one line. |
| [Barcode](https://glowyx-ui.com/docs/components/barcode/) | Draws a barcode for a product, a parcel or a ticket, with its check digit. |
| [Buying Group](https://glowyx-ui.com/docs/components/buying-group/) | The people at a customer who decide together, for or against, and who is missing. |
| [Card](https://glowyx-ui.com/docs/components/card/) | A surface for grouping related content, with header, title, description, action, content and footer parts. |
| [Changed Since Last Visit](https://glowyx-ui.com/docs/components/changed-since-visit/) | Marks what is new on a page since you last saw it, and leads from change to change. |
| [Code Block](https://glowyx-ui.com/docs/components/code-block/) | Shows code with colours, line numbers, marked lines and a copy button. |
| [Command Snippet](https://glowyx-ui.com/docs/components/command-snippet/) | One command to copy, with tabs for the ways to run it. |
| [Comment](https://glowyx-ui.com/docs/components/comment/) | One comment or a thread of them, with replies, editing and a box to answer. |
| [Configuration Matrix](https://glowyx-ui.com/docs/components/config-matrix/) | The same settings in several places side by side, with what differs and what is missing. |
| [Contact Details](https://glowyx-ui.com/docs/components/contact-details/) | Phone, email, address and hours as facts people can press, copy and read. |
| [Customer Card](https://glowyx-ui.com/docs/components/customer-card/) | Who is writing or calling: plan, orders, open cases and notes, beside the chat. |
| [Data Diff](https://glowyx-ui.com/docs/components/object-diff/) | What changed between two records or settings, path by path, with old and new value. |
| [Data Grid](https://glowyx-ui.com/docs/components/data-grid/) | A sheet of cells to move through and fill in with the keyboard, as a spreadsheet. |
| [Data Grid Clipboard](https://glowyx-ui.com/docs/components/data-grid-clipboard/) | Copy, cut, paste and fill for a data grid, to and from spreadsheets. |
| [Data Grid Editing](https://glowyx-ui.com/docs/components/data-grid-editing/) | Editors for a data grid, a way back, and rows to add, copy and delete. |
| [Data Table](https://glowyx-ui.com/docs/components/data-table/) | A table that sorts, selects, pins and pages your rows, from a list of columns. |
| [Data Table Bulk Bar](https://glowyx-ui.com/docs/components/data-table-bulk-bar/) | Appears when table rows are ticked, says how many, and offers what to do with them. |
| [Data Table Cards](https://glowyx-ui.com/docs/components/data-table-cards/) | Draws the rows of a data table as cards, for phones or as a second view. |
| [Data Table Cells](https://glowyx-ui.com/docs/components/data-table-cells/) | Cells for what tables mostly hold: money, dates, people, states, tags, ids and small charts. |
| [Data Table Columns](https://glowyx-ui.com/docs/components/data-table-columns/) | A panel where people choose which columns a table shows, their order and pins. |
| [Data Table Export](https://glowyx-ui.com/docs/components/data-table-export/) | A menu to download or copy a table's rows, or to print them all. |
| [Data Table Filters](https://glowyx-ui.com/docs/components/data-table-filters/) | Filters for a table's columns: buttons with tick lists, ranges and what is active. |
| [Data Table Pagination](https://glowyx-ui.com/docs/components/data-table-pagination/) | The line below a table: rows selected, rows shown, rows per page and the page buttons. |
| [Data Table Toolbar](https://glowyx-ui.com/docs/components/data-table-toolbar/) | The bar above a table: search, filters, view options and actions, folding on phones. |
| [Data Table Views](https://glowyx-ui.com/docs/components/data-table-views/) | Named views of a table: a set of filters, sorting and columns to come back to. |
| [Description List](https://glowyx-ui.com/docs/components/description-list/) | Names and values of one thing, such as an order's number, date and address. |
| [Diff Viewer](https://glowyx-ui.com/docs/components/diff-viewer/) | Shows what changed between two texts, side by side or in one column. |
| [Domain Records](https://glowyx-ui.com/docs/components/domain-records/) | The entries to set at a domain's provider, each to copy, with whether it was found. |
| [Email Code](https://glowyx-ui.com/docs/components/email-code/) | A code in an email that is easy to read, and is copied without spaces. |
| [Empty Illustrations](https://glowyx-ui.com/docs/components/empty-illustrations/) | Pictures for lists, searches, inboxes and carts with nothing in them. |
| [Error Illustrations](https://glowyx-ui.com/docs/components/error-illustrations/) | Pictures for pages not found, broken, offline, closed or forbidden. |
| [Escalation Policy](https://glowyx-ui.com/docs/components/escalation-policy/) | Who is told after how many minutes when nobody answers, and where it stands now. |
| [Feed](https://glowyx-ui.com/docs/components/feed/) | A stream of posts or news that grows as people read, with a notice of new ones. |
| [Field History](https://glowyx-ui.com/docs/components/field-history/) | Every value one field has had, with who changed it, when and why. |
| [File Item](https://glowyx-ui.com/docs/components/file-item/) | A file with its kind, name, size and state, as a row, a tile or a chip. |
| [File Type Icon](https://glowyx-ui.com/docs/components/file-type-icon/) | A sheet that shows what kind of file something is. |
| [Icon Tile](https://glowyx-ui.com/docs/components/icon-tile/) | An icon on a tinted shape, for features, lists, cards and empty states. |
| [Illustration](https://glowyx-ui.com/docs/components/illustration/) | The frame for a picture beside a message: its size, colours and movement. |
| [Indicator](https://glowyx-ui.com/docs/components/indicator/) | A number or dot on the corner of an icon, a button or an avatar. |
| [Item List](https://glowyx-ui.com/docs/components/item-list/) | Rows with a picture or icon, a title, a line of detail and actions. |
| [JSON Viewer](https://glowyx-ui.com/docs/components/json-viewer/) | Browses JSON as a tree that folds, searches and copies values or their paths. |
| [Kanban](https://glowyx-ui.com/docs/components/kanban/) | A board of columns with cards that move from one to the next. |
| [Kbd](https://glowyx-ui.com/docs/components/kbd/) | A key or a shortcut, drawn as a small key. |
| [Link Preview](https://glowyx-ui.com/docs/components/link-preview/) | Shows what a web address leads to: site, title, a line of text and a picture. |
| [Live Value](https://glowyx-ui.com/docs/components/live-value/) | Marks a value for a moment when it rises or falls, and shows when it is old. |
| [Log Viewer](https://glowyx-ui.com/docs/components/log-viewer/) | Reads long and live logs: follows the end, filters by level and searches. |
| [Meter](https://glowyx-ui.com/docs/components/meter/) | A thin bar for a level within known limits: disk space, a quota, a score. |
| [On Duty](https://glowyx-ui.com/docs/components/on-duty/) | Who is on duty now, until when, who comes next, and how to reach them. |
| [Org Chart](https://glowyx-ui.com/docs/components/org-chart/) | People and their teams as a tree of cards that opens level by level. |
| [Parameter List](https://glowyx-ui.com/docs/components/parameter-list/) | Documents props, settings or an API's fields with type, default and meaning. |
| [Pending Value](https://glowyx-ui.com/docs/components/pending-value/) | The value in force beside the one that waits for a yes, and who changed it. |
| [Person Parts](https://glowyx-ui.com/docs/components/person-parts/) | A colleague's picture, name, role and links, for team pages of every shape. |
| [Poll](https://glowyx-ui.com/docs/components/poll/) | A question with a few answers to choose from and what others chose. |
| [Product Illustrations](https://glowyx-ui.com/docs/components/product-illustrations/) | Pictures that explain a feature: safety, teams, speed, reports and more. |
| [QR Code](https://glowyx-ui.com/docs/components/qr-code/) | A crisp QR code for a link, a ticket or a login, with room for a logo. |
| [Question List](https://glowyx-ui.com/docs/components/question-list/) | Questions that open to their answers, with an address for each one. |
| [Queue Status](https://glowyx-ui.com/docs/components/queue-status/) | How many wait in each queue, for how long, and who is free, the worst first. |
| [Quote Parts](https://glowyx-ui.com/docs/components/quote-parts/) | A customer's words with who said them, where and when, and a mark on sample text. |
| [Reactions](https://glowyx-ui.com/docs/components/reactions/) | Small reactions with counts below a message, a comment or a post. |
| [Record Panel](https://glowyx-ui.com/docs/components/record-panel/) | Opens one row of a table beside the list, with the next and the previous one a press away. |
| [Record Viewers](https://glowyx-ui.com/docs/components/record-viewers/) | Who has this record open now, in which part they are, and who is changing it. |
| [Refresh Control](https://glowyx-ui.com/docs/components/refresh-control/) | Says how old the figures are, fetches new ones and sets how often that happens. |
| [Selection Sums](https://glowyx-ui.com/docs/components/selection-sums/) | Sum, average, count and more of the marked cells of a sheet, each to copy. |
| [Show More](https://glowyx-ui.com/docs/components/show-more/) | Folds a long text or block after some lines and opens it with a button. |
| [Sortable List](https://glowyx-ui.com/docs/components/sortable-list/) | A list people put in order by dragging, by a menu or with the keyboard. |
| [Sortable Tree](https://glowyx-ui.com/docs/components/sortable-tree/) | A nested list people arrange by dragging, from a menu or with the keyboard. |
| [Stage Path](https://glowyx-ui.com/docs/components/stage-path/) | The stages of a sale or case in one row, with what is needed before the next. |
| [Stat](https://glowyx-ui.com/docs/components/stat/) | One figure with its name, its change and room for a small chart. |
| [Status](https://glowyx-ui.com/docs/components/status/) | A dot or icon with a word: online, delayed, failed, or any state of your own. |
| [Success Illustrations](https://glowyx-ui.com/docs/components/success-illustrations/) | Pictures for done, sent, paid, welcome and other good moments. |
| [Support Table](https://glowyx-ui.com/docs/components/support-table/) | Which features work where: in browsers, versions or plans, since when and with what limits. |
| [Swipe Actions](https://glowyx-ui.com/docs/components/swipe-actions/) | Actions behind a row that a swipe brings out, and the same ones in a menu. |
| [Table](https://glowyx-ui.com/docs/components/table/) | Rows and columns, with sorting, a header that stays and pinned columns. |
| [Tag](https://glowyx-ui.com/docs/components/tag/) | A small label for a topic or a person that can be a link or be removed. |
| [Timeline](https://glowyx-ui.com/docs/components/timeline/) | Events in order along a line: an order's journey, a history, a plan. |
| [Tree View](https://glowyx-ui.com/docs/components/tree-view/) | Things inside things: folders, categories, places, with choosing and ticking. |
| [Virtual List](https://glowyx-ui.com/docs/components/virtual-list/) | Shows thousands of rows smoothly by drawing only those near the view. |
| [Virtual Table](https://glowyx-ui.com/docs/components/virtual-table/) | Lets a Data Table hold a hundred thousand rows by drawing only those in view. |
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
| [Clip Feed](https://glowyx-ui.com/docs/components/clip-feed/) | Short upright videos one under the other; the one in view plays. |
| [Device Frame](https://glowyx-ui.com/docs/components/device-frame/) | Puts a screen of yours in a plain drawn phone, tablet, laptop, monitor or watch. |
| [Document Viewer](https://glowyx-ui.com/docs/components/document-viewer/) | Pages of a document to read, enlarge, turn and leaf through. |
| [Email Image](https://glowyx-ui.com/docs/components/email-image/) | A picture in an email that still says something while pictures are blocked. |
| [Figure](https://glowyx-ui.com/docs/components/figure/) | A picture, chart or video with its caption and the credit it needs. |
| [File Preview](https://glowyx-ui.com/docs/components/file-preview/) | Shows what is in a file: a picture, video, sound, PDF or text, or how to get it. |
| [Image](https://glowyx-ui.com/docs/components/image/) | A picture that keeps its place while it loads and fails without a broken icon. |
| [Image Compare](https://glowyx-ui.com/docs/components/image-compare/) | Two pictures of the same thing with a line to drag between before and after. |
| [Image Cover](https://glowyx-ui.com/docs/components/image-cover/) | Puts words on a picture so that they can be read whatever the picture shows. |
| [Image Cropper](https://glowyx-ui.com/docs/components/image-cropper/) | Lets people choose the part of a picture to keep, and gives back the file. |
| [Image Gallery](https://glowyx-ui.com/docs/components/image-gallery/) | One large picture with thumbnails to switch it, as on a product page. |
| [Image Magnifier](https://glowyx-ui.com/docs/components/image-magnifier/) | Shows the detail under the pointer larger, in a lens or in a panel beside it. |
| [Image Markup](https://glowyx-ui.com/docs/components/image-markup/) | Draws arrows, boxes, text and black bars on a screenshot before it is sent. |
| [Image Placeholder](https://glowyx-ui.com/docs/components/image-placeholder/) | A calm stand-in where a picture is missing, still to come or not allowed. |
| [Lightbox](https://glowyx-ui.com/docs/components/lightbox/) | Shows a page's pictures and videos large, one after the other. |
| [Locator Map](https://glowyx-ui.com/docs/components/locator-map/) | Shows where your offices or shops are, with a list, on a map that loads nothing. |
| [Logo](https://glowyx-ui.com/docs/components/logo/) | Shows your own logo: light or dark, whole or only its sign. |
| [Media Picker](https://glowyx-ui.com/docs/components/media-picker/) | Chooses pictures and other files from a library, with search, folders and uploads. |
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
| [Back Link](https://glowyx-ui.com/docs/components/back-link/) | A link to the page above that brings back the list as people left it. |
| [Back to Top](https://glowyx-ui.com/docs/components/back-to-top/) | A button that shows up on long pages and brings people back to the start. |
| [Bottom Nav](https://glowyx-ui.com/docs/components/bottom-nav/) | The three to five main places of an app, at the bottom of a phone's screen. |
| [Breadcrumbs](https://glowyx-ui.com/docs/components/breadcrumbs/) | The trail of pages that leads to the current one. |
| [Breadcrumbs Menu](https://glowyx-ui.com/docs/components/breadcrumbs-menu/) | A trail that folds its middle into a menu when there is no room, and fits a phone. |
| [Collapsible](https://glowyx-ui.com/docs/components/collapsible/) | One section that opens and closes from a trigger. |
| [Command](https://glowyx-ui.com/docs/components/command/) | A search field over a list of commands or pages, worked from the keyboard. |
| [Command Palette](https://glowyx-ui.com/docs/components/command-palette/) | Opens over an app at a key press to find a page or run a command. |
| [Course Outline](https://glowyx-ui.com/docs/components/course-outline/) | The chapters and lessons of a course, how long they take and what is left. |
| [Email Foot](https://glowyx-ui.com/docs/components/email-foot/) | The end of an email: who sent it and why, an address, and the way out of the list. |
| [Exam Navigator](https://glowyx-ui.com/docs/components/exam-navigator/) | All questions of a test as numbers: answered, open, or marked to look at again. |
| [Language Switcher](https://glowyx-ui.com/docs/components/language-switcher/) | Lets people read the same page in another language, each named in itself. |
| [Load More](https://glowyx-ui.com/docs/components/load-more/) | Brings the next entries of a long list, by a button or as people reach the end. |
| [Mega Menu](https://glowyx-ui.com/docs/components/mega-menu/) | Wide panels for a Navigation Menu: columns of links, a picture, a last row. |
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
| [Recent Records](https://glowyx-ui.com/docs/components/recent-records/) | The records one had open last, with the pinned ones on top and a search. |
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
| [Task List](https://glowyx-ui.com/docs/components/task-list/) | The parts of a long application, each a link with its state, done in any order. |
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
| [Email Columns](https://glowyx-ui.com/docs/components/email-columns/) | Two or three columns in an email that stand below each other on a phone. |
| [Email Frame](https://glowyx-ui.com/docs/components/email-frame/) | The outer page of an email, and the function that writes the HTML to send. |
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
| [Change Summary](https://glowyx-ui.com/docs/components/change-summary/) | Lists what will be different before one saves: each field with old and new value. |
| [Confirm](https://glowyx-ui.com/docs/components/confirm/) | Asks before something happens, in one line of code or as a ready dialog. |
| [Confirm Popover](https://glowyx-ui.com/docs/components/confirm-popover/) | A small question right beside the button that was pressed. |
| [Context Menu](https://glowyx-ui.com/docs/components/context-menu/) | A menu of actions that opens at the pointer on right-click or long press. |
| [Deletion Check](https://glowyx-ui.com/docs/components/deletion-check/) | Shows before deleting what hangs on a thing, what is in the way, and from when. |
| [Dialog](https://glowyx-ui.com/docs/components/dialog/) | A window over the page that traps focus and returns it when it closes. |
| [Dialog Host](https://glowyx-ui.com/docs/components/dialog-host/) | Opens any dialog from code and waits for its answer. |
| [Dialog Layout](https://glowyx-ui.com/docs/components/dialog-layout/) | Sizes for Dialog, and a body that scrolls between a fixed head and foot. |
| [Drawer](https://glowyx-ui.com/docs/components/drawer/) | A panel that slides in from an edge of the screen and can be swiped away. |
| [Drawer Layout](https://glowyx-ui.com/docs/components/drawer-layout/) | Fixed heads and feet, sizes, and drawers that leave the page in use. |
| [Floating Window](https://glowyx-ui.com/docs/components/floating-window/) | A window over the page that can be moved, resized and folded, while work goes on. |
| [Help Panel](https://glowyx-ui.com/docs/components/help-panel/) | Help beside the work: a panel that any label or heading can open at its own topic. |
| [Hover Card](https://glowyx-ui.com/docs/components/hover-card/) | Details of a person or thing, on hover, by keyboard and by touch. |
| [Menu](https://glowyx-ui.com/docs/components/menu/) | A list of actions that opens from a button. |
| [Mute Window](https://glowyx-ui.com/docs/components/mute-window/) | Keep alarms quiet for a set time, with a reason, and say so while it lasts. |
| [Popover](https://glowyx-ui.com/docs/components/popover/) | Extra content or controls in a panel that opens from a button. |
| [Popover Layout](https://glowyx-ui.com/docs/components/popover-layout/) | An arrow, five widths, and a body that scrolls between a fixed head and foot. |
| [Preview Card](https://glowyx-ui.com/docs/components/preview-card/) | A preview of a link's destination that appears on hover. |
| [Reason for Change](https://glowyx-ui.com/docs/components/change-reason/) | Asks why a value is changed before the change counts, from a list or in words. |
| [Responsive Dialog](https://glowyx-ui.com/docs/components/responsive-dialog/) | A dialog on wide screens that is a bottom sheet on phones. |
| [Responsive Popover](https://glowyx-ui.com/docs/components/responsive-popover/) | A popover on wide screens that is a bottom sheet on phones. |
| [Save Clash](https://glowyx-ui.com/docs/components/save-clash/) | Two people saved one record: take yours, theirs or the old value, field by field. |
| [Session Timeout](https://glowyx-ui.com/docs/components/session-timeout/) | Warns before somebody is signed out and lets them stay with one press. |
| [Speed Dial](https://glowyx-ui.com/docs/components/speed-dial/) | A floating button for the main action, or one that opens a few of them. |
| [Tooltip](https://glowyx-ui.com/docs/components/tooltip/) | A short visual label that appears when a control is hovered or focused. |
| [Tooltip Extras](https://glowyx-ui.com/docs/components/tooltip-extras/) | An arrow, a shortcut, a second line, and the reason why a button is disabled. |
| [Tour](https://glowyx-ui.com/docs/components/tour/) | Leads people through a screen, step by step, with a light on each part. |

## Feedback

| Name | What it is |
|---|---|
| [Access Gate](https://glowyx-ui.com/docs/components/access-gate/) | Shows, greys out or replaces a part by what somebody may do, and says why. |
| [Alarm Strip](https://glowyx-ui.com/docs/components/alarm-strip/) | The alarms that are on, the gravest unseen one first, until somebody has seen them. |
| [Alert](https://glowyx-ui.com/docs/components/alert/) | A message that stands out from the page, with an optional status. |
| [Alert Actions](https://glowyx-ui.com/docs/components/alert-actions/) | Buttons, a close button and three looks for Alert. |
| [Anchored Toast](https://glowyx-ui.com/docs/components/anchored-toast/) | A short word such as Copied, right at the button that was pressed. |
| [Banner](https://glowyx-ui.com/docs/components/banner/) | A message for the whole app or page, across its full width. |
| [Bars Loader](https://glowyx-ui.com/docs/components/bars-loader/) | Upright bars that rise and fall while something loads or plays. |
| [Bulk Result](https://glowyx-ui.com/docs/components/bulk-result/) | What came of an action on many records, with another try for those that failed. |
| [Callout](https://glowyx-ui.com/docs/components/callout/) | A note, tip or warning set apart from the text around it, part of the page. |
| [Circular Progress](https://glowyx-ui.com/docs/components/circular-progress/) | How far something has got, as a ring, with the number or an icon in it. |
| [Connection Notice](https://glowyx-ui.com/docs/components/connection-notice/) | Says that the connection is gone, when it tries again, and that it is back. |
| [Cookie Consent](https://glowyx-ui.com/docs/components/cookie-consent/) | Asks which cookies may be set, keeps the answer and lets people change it. |
| [Dots Loader](https://glowyx-ui.com/docs/components/dots-loader/) | Three dots that move while something is on its way. |
| [Double Entry Warning](https://glowyx-ui.com/docs/components/double-entry-warning/) | Shows entries that look like the one being typed, so nobody makes the same twice. |
| [Draft Notice](https://glowyx-ui.com/docs/components/draft-notice/) | Says that a record has an unfinished draft: go on, compare, or throw it away. |
| [Dry Run](https://glowyx-ui.com/docs/components/dry-run/) | What an action would add, change and remove, and a stop when that is too much. |
| [Edit Notice](https://glowyx-ui.com/docs/components/edit-notice/) | Says that someone else is editing, or has changed what you are working on. |
| [Empty State](https://glowyx-ui.com/docs/components/empty-state/) | What stands in a list, table or page with nothing in it yet, and what to do. |
| [Error Boundary](https://glowyx-ui.com/docs/components/error-boundary/) | Keeps a crash in one part of a page from taking the rest with it. |
| [Error Details](https://glowyx-ui.com/docs/components/error-details/) | The technical side of a fault, folded away, to copy for support with a number. |
| [Feedback Prompt](https://glowyx-ui.com/docs/components/feedback-prompt/) | Asks how something was: thumbs, faces or 0 to 10, and why, if one wants to say. |
| [Floating Card](https://glowyx-ui.com/docs/components/floating-card/) | A small card in a corner for news or a question, that leaves the page in use. |
| [Grid Loader](https://glowyx-ui.com/docs/components/grid-loader/) | Small squares that light up in a pattern while work goes on. |
| [Inline Message](https://glowyx-ui.com/docs/components/inline-message/) | One short line with a status icon, next to the thing it is about. |
| [Load State](https://glowyx-ui.com/docs/components/load-state/) | Switches a region between loading, content, empty and failed, and says so once. |
| [Loading Overlay](https://glowyx-ui.com/docs/components/loading-overlay/) | Covers one part of a page while it works, and keeps clicks and keys out. |
| [Locked Content](https://glowyx-ui.com/docs/components/locked-content/) | Shows that something is there but needs a sign-in, a plan or a right to be used. |
| [Notification Center](https://glowyx-ui.com/docs/components/notification-center/) | A bell with a count that opens the notifications, as a popover, a sheet on phones, or a drawer. |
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
| [Two Person Release](https://glowyx-ui.com/docs/components/two-person-release/) | A change by one person waits until a second one releases it, in plain sight. |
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
| [Bullet Chart](https://glowyx-ui.com/docs/components/bullet-chart/) | Figures against their targets and ranges, one compact row each. |
| [Bump Chart](https://glowyx-ui.com/docs/components/bump-chart/) | Follows how places in a ranking change over time, with lines or with ribbons. |
| [Calendar Heatmap](https://glowyx-ui.com/docs/components/calendar-heatmap/) | One shade for each day over weeks and months, for habits and activity. |
| [Candlestick Chart](https://glowyx-ui.com/docs/components/candlestick-chart/) | Shows the open, high, low and close of each period, with volume and averages. |
| [Cause Diagram](https://glowyx-ui.com/docs/components/cause-diagram/) | A problem and its causes by group, along one spine. |
| [Chart Annotations](https://glowyx-ui.com/docs/components/chart-annotations/) | Targets, limits, shaded periods, events and notes drawn over a chart. |
| [Chart Axis](https://glowyx-ui.com/docs/components/chart-axis/) | The axes, gridlines and cursor lines of every chart, with labels that never collide. |
| [Chart Brush](https://glowyx-ui.com/docs/components/chart-brush/) | A small overview under a chart whose window picks the stretch the chart shows. |
| [Chart Export](https://glowyx-ui.com/docs/components/chart-export/) | Saves a chart as PNG, SVG or CSV, copies it, or prints it, exactly as it looks. |
| [Chart Frame](https://glowyx-ui.com/docs/components/chart-frame/) | The base every x and y chart stands on, and the way to build one of your own. |
| [Chart Group](https://glowyx-ui.com/docs/components/chart-group/) | Ties several charts together: one cursor, one range, one legend, one scale. |
| [Chart Legend](https://glowyx-ui.com/docs/components/chart-legend/) | Names the series of a chart, and lets people hide them or single one out. |
| [Chart Options](https://glowyx-ui.com/docs/components/chart-options/) | The row above a chart: period, by day or week, compared with what, and drawn how. |
| [Chart Panel](https://glowyx-ui.com/docs/components/chart-panel/) | Title, figure, actions and loading, empty and error states around any chart. |
| [Chart Player](https://glowyx-ui.com/docs/components/chart-player/) | Plays a chart through time: a play button, a slider and the date, large. |
| [Chart Selection Box](https://glowyx-ui.com/docs/components/chart-selection-box/) | Draw a box over a chart to pick many points or bars at once, to filter the rest. |
| [Chart Table](https://glowyx-ui.com/docs/components/chart-table/) | The numbers behind a chart as a table that people can open, sort and copy. |
| [Chart Tooltip](https://glowyx-ui.com/docs/components/chart-tooltip/) | The values under the pointer or the keyboard cursor, in a card that never gets cut off. |
| [Chart Zoom](https://glowyx-ui.com/docs/components/chart-zoom/) | Zoom and pan inside a chart by wheel, pinch, drag, buttons or keys. |
| [Cohort Chart](https://glowyx-ui.com/docs/components/cohort-chart/) | How many of each month's new customers are still there later. |
| [Combined Chart](https://glowyx-ui.com/docs/components/combined-chart/) | Bars, lines, areas and points over the same rows, on one or two value axes. |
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
| [Error Budget](https://glowyx-ui.com/docs/components/error-budget/) | How much failure a month allows, how much is used, and when it will be gone. |
| [Event Strip](https://glowyx-ui.com/docs/components/event-strip/) | Every single event as a thin stroke on a time line, a row for each source. |
| [Funnel Chart](https://glowyx-ui.com/docs/components/funnel-chart/) | How many get through each step, and where the most are lost. |
| [Gauge](https://glowyx-ui.com/docs/components/gauge/) | One reading on an arc, with zones that say whether it is good. |
| [Heatmap](https://glowyx-ui.com/docs/components/heatmap/) | A table of numbers as shades, to find busy and quiet spots at a glance. |
| [Histogram](https://glowyx-ui.com/docs/components/histogram/) | How values are spread: a bar for each range, as high as what falls into it. |
| [Horizon Chart](https://glowyx-ui.com/docs/components/horizon-chart/) | Dozens of time series in thin rows, by folding high values into stronger layers. |
| [Journey Map](https://glowyx-ui.com/docs/components/journey-map/) | What someone does, thinks and feels on the way through your service, stage by stage. |
| [Line Chart](https://glowyx-ui.com/docs/components/line-chart/) | A trend over an ordered axis or over time, with up to five series, areas, steps, forecasts and names at the ends. |
| [Linear Gauge](https://glowyx-ui.com/docs/components/linear-gauge/) | One reading on a straight scale with ticks, zones and a pointer. |
| [Liquid Gauge](https://glowyx-ui.com/docs/components/liquid-gauge/) | A vessel filled to its level: a tank, a battery, a glass of water. |
| [Live Chart](https://glowyx-ui.com/docs/components/live-chart/) | A line that moves on by itself as new measurements arrive, and can be held. |
| [Lollipop Chart](https://glowyx-ui.com/docs/components/lollipop-chart/) | Dots on thin stems, or alone: a light ranking of many rows. |
| [Marimekko Chart](https://glowyx-ui.com/docs/components/marimekko-chart/) | Shares inside columns whose width shows how big each column is. |
| [Mirror Bar Chart](https://glowyx-ui.com/docs/components/mirror-bar-chart/) | Two sides growing out from a shared middle, such as age groups or money in and out. |
| [Missing Data Chart](https://glowyx-ui.com/docs/components/missing-data-chart/) | Where a table has holes: which columns, which rows, and which gaps come together. |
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
| [Series Picker](https://glowyx-ui.com/docs/components/series-picker/) | Picks the few lines to read out of many, and keeps the colour of each. |
| [Share Bar](https://glowyx-ui.com/docs/components/share-bar/) | Parts of a whole on one line: storage used, a budget, a vote. |
| [Slope Chart](https://glowyx-ui.com/docs/components/slope-chart/) | Compares before and after for many things at once with one straight line each. |
| [Small Multiples](https://glowyx-ui.com/docs/components/small-multiples/) | The same small chart once for each group, on shared axes, for honest comparison. |
| [Sparkline](https://glowyx-ui.com/docs/components/sparkline/) | The shape of a trend, small enough to sit beside a number. |
| [Stacked Bar Chart](https://glowyx-ui.com/docs/components/stacked-bar-chart/) | Bars built from parts: totals, shares, answers on a scale, stacks side by side. |
| [Sunburst Chart](https://glowyx-ui.com/docs/components/sunburst-chart/) | A tree as rings: the middle is the whole, and each ring outwards a level deeper. |
| [Tile Map](https://glowyx-ui.com/docs/components/tile-map/) | A country as equal tiles, so small states count as much as large ones. |
| [Timeline Chart](https://glowyx-ui.com/docs/components/timeline-chart/) | Shows what each machine, person or place was doing when, as spans in lanes. |
| [Tornado Chart](https://glowyx-ui.com/docs/components/tornado-chart/) | Which assumption matters most: bars for low and high around one base result. |
| [Trace Chart](https://glowyx-ui.com/docs/components/trace-chart/) | Nested steps of a request or a run on one time axis, to find where the time went. |
| [Uptime Bar](https://glowyx-ui.com/docs/components/uptime-bar/) | A thin strip of days or checks that shows when a service was up, slow or down. |
| [Usual Range Chart](https://glowyx-ui.com/docs/components/usual-range-chart/) | This year's line over the band of all years before, to see what is out of the ordinary. |
| [Venn Diagram](https://glowyx-ui.com/docs/components/venn-diagram/) | Two or three groups and what they have in common. |
| [Violin Chart](https://glowyx-ui.com/docs/components/violin-chart/) | Shows the full shape of each group's spread, with its median and middle half. |
| [Waffle Chart](https://glowyx-ui.com/docs/components/waffle-chart/) | A share as filled squares out of a hundred, easier to read than an angle. |
| [Waterfall Chart](https://glowyx-ui.com/docs/components/waterfall-chart/) | Explains how a starting value becomes an end value, step by step. |

## Text effects

| Name | What it is |
|---|---|
| [Animated Underline](https://glowyx-ui.com/docs/components/animated-underline/) | Link underlines that draw, slide or fill on hover and keyboard focus. |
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
| [Weight Text](https://glowyx-ui.com/docs/components/weight-text/) | Letters of a variable font that grow bolder and lighter without moving the line. |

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
| [Texture](https://glowyx-ui.com/docs/components/texture/) | Fine grain, paper or weave over a surface, so that flat colour feels like a material. |
| [Waves](https://glowyx-ui.com/docs/components/waves/) | Slow swells of light along the bottom of a section. |

## Interactive effects

| Name | What it is |
|---|---|
| [Animated List](https://glowyx-ui.com/docs/components/animated-list/) | A list whose items arrive one by one, each lit from behind. |
| [Auto Height](https://glowyx-ui.com/docs/components/auto-height/) | A box that grows and shrinks smoothly when what is in it changes. |
| [Beam Connector](https://glowyx-ui.com/docs/components/beam-connector/) | Lines between any elements, with light that runs along them. |
| [Border Beam](https://glowyx-ui.com/docs/components/border-beam/) | A light that travels around the edge of a card or button. |
| [Click Burst](https://glowyx-ui.com/docs/components/click-burst/) | A small burst of light from the point you click. |
| [Confetti](https://glowyx-ui.com/docs/components/confetti/) | Paper and streamers for a moment worth celebrating, once and gone. |
| [Curtain Reveal](https://glowyx-ui.com/docs/components/curtain-reveal/) | The page slides up off a footer that waited below it, or over a title. |
| [Dock](https://glowyx-ui.com/docs/components/dock/) | A bar of icon links or buttons that grow under the pointer, each over a small lamp. |
| [Enter and Exit](https://glowyx-ui.com/docs/components/enter-exit/) | Lets something come in softly, and leave softly before it is taken out of the page. |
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
| [Shine Sweep](https://glowyx-ui.com/docs/components/shine-sweep/) | One band of light that passes over a button, a badge, a card or a picture. |
| [Sideways Scroll](https://glowyx-ui.com/docs/components/sideways-scroll/) | A row of panels that goes sideways while the page scrolls down. |
| [Smooth List](https://glowyx-ui.com/docs/components/smooth-list/) | A list or grid whose items glide to their new places when it is sorted or filtered. |
| [Spotlight Card](https://glowyx-ui.com/docs/components/spotlight-card/) | A card with colour hidden in it, which the pointer lights up. |
| [Sticky Cards](https://glowyx-ui.com/docs/components/sticky-cards/) | Cards that are held at the top and pile up while people scroll. |
| [Tilt Card](https://glowyx-ui.com/docs/components/tilt-card/) | A card that turns towards the pointer while a blade of light slides through it. |
| [View Swap](https://glowyx-ui.com/docs/components/view-swap/) | Changes one view for another with a sense of forward and back. |

## Animated icons

| Name | What it is |
|---|---|
| [Animated Actions](https://glowyx-ui.com/docs/components/animated-actions/) | The verbs of every toolbar: add, edit, delete, save, search and more. |
| [Animated Alerts](https://glowyx-ui.com/docs/components/animated-alerts/) | Info, warning, success, error and other signs that something matters. |
| [Animated Arrows](https://glowyx-ui.com/docs/components/animated-arrows/) | Arrows and chevrons that lean the way they point. |
| [Animated Communication](https://glowyx-ui.com/docs/components/animated-communication/) | Bells, mail, messages, phones and mentions that call for attention. |
| [Animated Files](https://glowyx-ui.com/docs/components/animated-files/) | Files, folders, archives, clipboards and attachments. |
| [Animated Health Icons](https://glowyx-ui.com/docs/components/animated-health/) | Heartbeat, medicine, sport and food for clinics and fitness. |
| [Animated Icon](https://glowyx-ui.com/docs/components/animated-icon/) | The base of every animated icon, and a way to bring your own drawing to life. |
| [Animated Navigation](https://glowyx-ui.com/docs/components/animated-navigation/) | Home, calendar, map pin, globe, log in and out: icons for getting around. |
| [Animated People](https://glowyx-ui.com/docs/components/animated-people/) | People, faces, keys and shields for teams, profiles and safety. |
| [Animated Transfers](https://glowyx-ui.com/docs/components/animated-transfers/) | Download, upload, send, share, refresh, undo and the like. |
| [Animated Weather Icons](https://glowyx-ui.com/docs/components/animated-weather/) | Sun, moon, rain, snow, storm and wind, for forecasts and travel pages. |
| [Assistant State Icon](https://glowyx-ui.com/docs/components/assistant-state-icon/) | One sign for an assistant that rests, listens, thinks, speaks or needs you. |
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
| [Mood Face Icon](https://glowyx-ui.com/docs/components/mood-face-icon/) | A face whose mouth follows a value from unhappy to happy. |
| [Open Close Icons](https://glowyx-ui.com/docs/components/open-close-icons/) | Lock, folder, letter, box, book, link, plug and phone in both states. |
| [Parcel State Icon](https://glowyx-ui.com/docs/components/parcel-state-icon/) | A parcel from packed to on its way to handed over, or on its way back. |
| [Pie Progress Icon](https://glowyx-ui.com/docs/components/pie-progress-icon/) | A disc that fills like a cake with what is done, at the size of text. |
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
| [Answer Feedback](https://glowyx-ui.com/docs/components/answer-feedback/) | Asks what was wrong, or right, with an answer: a few reasons and a note. |
| [Artifact](https://glowyx-ui.com/docs/components/artifact/) | A panel beside the chat for what the assistant made: preview, source, versions. |
| [Ask Selection](https://glowyx-ui.com/docs/components/ask-selection/) | Offers to ask about, quote or explain the words somebody has just marked. |
| [Attachment](https://glowyx-ui.com/docs/components/attachment/) | A file in a prompt or a message, with its picture, its upload and a way out. |
| [Change Review](https://glowyx-ui.com/docs/components/change-review/) | Shows what is to change in a text, to accept or reject piece by piece. |
| [Chat Notice](https://glowyx-ui.com/docs/components/chat-notice/) | Says in the chat that an answer failed, stopped or hit a limit, and what to do next. |
| [Citation](https://glowyx-ui.com/docs/components/citation/) | A small number in a sentence that shows which source backs it. |
| [Conversation](https://glowyx-ui.com/docs/components/conversation/) | Holds the messages of a chat, and follows the answer as it grows. |
| [Conversation List](https://glowyx-ui.com/docs/components/conversation-list/) | The list of past chats: by day, with search, rename, pin and delete. |
| [Conversation Marker](https://glowyx-ui.com/docs/components/conversation-marker/) | A line between messages: a new day, unread, a change of model, or a point to return to. |
| [Generated Image](https://glowyx-ui.com/docs/components/generated-image/) | Keeps the place of a picture that a model is making, then shows it sharp. |
| [Generated Label](https://glowyx-ui.com/docs/components/generated-label/) | Marks what a machine wrote, explains how it came about, and can put it back. |
| [Inline Assist](https://glowyx-ui.com/docs/components/inline-assist/) | Has the assistant write or change a text where it stands, for you to keep or not. |
| [Link Guard](https://glowyx-ui.com/docs/components/link-guard/) | Shows where a link in an answer really leads, before people leave your site. |
| [Mask Painter](https://glowyx-ui.com/docs/components/mask-painter/) | Paint over the part of a picture that should be made anew, and get the mask. |
| [Message](https://glowyx-ui.com/docs/components/message/) | One turn of a chat: who said it, what they said, and what can be done with it. |
| [Message Actions](https://glowyx-ui.com/docs/components/message-actions/) | The small buttons under an answer: copy, try again, good, bad, and more. |
| [Message Editor](https://glowyx-ui.com/docs/components/message-editor/) | Edits a sent prompt in its place, and says what sending it again will do. |
| [Message Versions](https://glowyx-ui.com/docs/components/message-versions/) | Steps between the versions of an answer that was asked for again, or of a prompt. |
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
| [Sandbox Preview](https://glowyx-ui.com/docs/components/sandbox-preview/) | Runs a page the assistant wrote in a closed frame, with reload, widths and errors. |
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
| [Allergen Filter](https://glowyx-ui.com/docs/components/allergen-filter/) | Asks what somebody can't eat, and marks what is in each dish of a menu. |
| [App Store Button](https://glowyx-ui.com/docs/components/app-store-button/) | Leads to your app for a phone or a computer, in a neutral look of its own. |
| [Balance Card](https://glowyx-ui.com/docs/components/balance-card/) | An account with its balance and what can be spent, and a button that covers both. |
| [Bundle Picker](https://glowyx-ui.com/docs/components/bundle-picker/) | Offers things that go together, each to take or leave, with one price for all. |
| [Buy Box](https://glowyx-ui.com/docs/components/buy-box/) | Price, options, stock, quantity and the buy button of one product, in one state. |
| [Cart](https://glowyx-ui.com/docs/components/cart/) | The shopping cart: its lines, what was removed, its total and the way to pay. |
| [Cart Button](https://glowyx-ui.com/docs/components/cart-button/) | Opens the cart from anywhere and shows how much is in it. |
| [Cart Line](https://glowyx-ui.com/docs/components/cart-line/) | One thing in a cart or an order: picture, choices, quantity, price and remove. |
| [Checkout Parts](https://glowyx-ui.com/docs/components/checkout-parts/) | The page of a checkout: contact, address, delivery and payment, with the order beside them. |
| [Checkout Section](https://glowyx-ui.com/docs/components/checkout-section/) | One step of a checkout: open to fill in, then folded to what was entered. |
| [Coupon Field](https://glowyx-ui.com/docs/components/coupon-field/) | Takes a discount code, checks it, and lists the codes that count. |
| [Delivery Estimate](https://glowyx-ui.com/docs/components/delivery-estimate/) | Says on the product page when it would arrive, and until when to order for that. |
| [Delivery Tracker](https://glowyx-ui.com/docs/components/delivery-tracker/) | Shows how far an order or parcel has come, when it arrives and what went wrong. |
| [Email Button](https://glowyx-ui.com/docs/components/email-button/) | A button for an email that can be pressed anywhere on its face, without a picture. |
| [Email Lines](https://glowyx-ui.com/docs/components/email-lines/) | What was bought with picture, number and price, and the sums beneath, in an email. |
| [Free Shipping Meter](https://glowyx-ui.com/docs/components/free-shipping-meter/) | Shows how much is missing until free delivery, a gift or a lower price. |
| [Gift Options](https://glowyx-ui.com/docs/components/gift-options/) | Makes an order a gift: wrapping, a message on a card, no prices in the parcel. |
| [Goods Shelf](https://glowyx-ui.com/docs/components/goods-shelf/) | Goods on boards from edge to edge, each as large beside the others as it is in life. |
| [Invoice](https://glowyx-ui.com/docs/components/invoice/) | A bill people can read, print and check, with several tax rates and any currency. |
| [Journey Card](https://glowyx-ui.com/docs/components/journey-card/) | One connection by train, bus or plane, with its times, its changes and its price. |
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
| [Product Compare](https://glowyx-ui.com/docs/components/product-compare/) | Sets products or plans side by side, row by row, and shows what differs. |
| [Product Filters](https://glowyx-ui.com/docs/components/product-filters/) | Filters a list by brand, size, colour and more, with counts and what is applied. |
| [Product Grid](https://glowyx-ui.com/docs/components/product-grid/) | A list of products in columns that fit, with loading, none found and load more. |
| [Quantity Stepper](https://glowyx-ui.com/docs/components/quantity-stepper/) | Changes how many of something are wanted, down to none, with a bin at one. |
| [Rating Summary](https://glowyx-ui.com/docs/components/rating-summary/) | The average score, how the stars are spread, and a filter by stars. |
| [Region Picker](https://glowyx-ui.com/docs/components/region-picker/) | Sets the country to deliver to, the language and the currency in one place. |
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
| [Tax ID Field](https://glowyx-ui.com/docs/components/tax-id-field/) | A company's VAT or tax number in its country's shape, checked by your server. |
| [Transaction List](https://glowyx-ui.com/docs/components/transaction-list/) | Money in and out by day: from whom, how much, and whether it has gone through. |
| [Transfer Details](https://glowyx-ui.com/docs/components/transfer-details/) | What to type for a bank transfer, each part to copy, with a code for the bank's app. |
| [Variant Matrix](https://glowyx-ui.com/docs/components/variant-matrix/) | Orders many variants at once: sizes across, colours down, a number in each cell. |
| [Variant Picker](https://glowyx-ui.com/docs/components/variant-picker/) | Chooses colour, size and other options of a product, and shows what is left. |
| [Voucher](https://glowyx-ui.com/docs/components/voucher/) | A coupon or gift card as a thing: its worth, code, terms and until when it holds. |
| [Wishlist Button](https://glowyx-ui.com/docs/components/wishlist-button/) | Saves a product for later with one press, to one list or to a list of your choice. |

## Templates

| Name | What it is |
|---|---|
| [Accounts and Billing](https://glowyx-ui.com/docs/templates/account-area/) | Everything round an account: getting in, settings, a team, a plan and its bills. |
| [Admin Panel](https://glowyx-ui.com/docs/templates/admin-panel/) | The inside of a shop or a product: lists to work through, records and figures. |
| [Agency](https://glowyx-ui.com/docs/templates/agency-site/) | A website for a studio or an office that sells projects, and hires people for them. |
| [AI Chat](https://glowyx-ui.com/docs/templates/ai-chat-app/) | An app to talk with an assistant of your own, which keeps long talks easy to find. |
| [Documentation](https://glowyx-ui.com/docs/templates/docs-site/) | A handbook for a product: guides and reference from Markdown files, with a search. |
| [Magazine](https://glowyx-ui.com/docs/templates/magazine/) | A magazine for several writers, with articles as files, letters by email and a feed. |
| [Online Shop](https://glowyx-ui.com/docs/templates/shop/) | A shop for up to a few thousand articles, from the shelf to the thank-you page. |
| [Portfolio](https://glowyx-ui.com/docs/templates/portfolio/) | A website for one person who shows their work and wants to be asked for more. |
| [Restaurant](https://glowyx-ui.com/docs/templates/restaurant/) | A website for a restaurant, with a menu, tables to book and dishes to take home. |
| [Software Product](https://glowyx-ui.com/docs/templates/software-site/) | A website for a product that teams buy on the web, with prices and a page per feature. |

## Website sections

| Name | What it is |
|---|---|
| [Announcement Line](https://glowyx-ui.com/docs/blocks/announcement-line/) | One sentence and one link above the site's header, which can be closed for good. |
| [API Reference Page](https://glowyx-ui.com/docs/blocks/api-reference-page/) | Every call of an interface: what goes in, what comes back, and the code beside it. |
| [Article Opening](https://glowyx-ui.com/docs/blocks/article-header/) | Topic, title, summary, byline and picture: the top of an article in four layouts. |
| [Article: About the Author](https://glowyx-ui.com/docs/blocks/article-author/) | Who wrote this: a face, a few lines, their website and what else they wrote. |
| [Article: Ending](https://glowyx-ui.com/docs/blocks/article-end/) | Topics, sharing, a short "Was this useful?" and the way to the piece before and after. |
| [Article: Read Next](https://glowyx-ui.com/docs/blocks/article-related/) | What to read after an article, chosen by subject and series, with the reason beside it. |
| [Article: Whole Page](https://glowyx-ui.com/docs/blocks/article-page/) | A long read from its title to the next part, with contents, notes and corrections. |
| [Author: Page](https://glowyx-ui.com/docs/blocks/blog-author/) | One writer with a picture, a few words, what they are on, and everything they wrote. |
| [Bento: A Place at a Glance](https://glowyx-ui.com/docs/blocks/bento-local/) | Open or closed, the phone, the way, today's dish and pictures, in small cells. |
| [Bento: Picture Mosaic](https://glowyx-ui.com/docs/blocks/bento-gallery/) | Pictures of mixed sizes with short captions, for places, projects and events. |
| [Blog: By Year](https://glowyx-ui.com/docs/blocks/blog-archive/) | Every piece you ever published in one line each, by year and month, with a search. |
| [Blog: Front Page](https://glowyx-ui.com/docs/blocks/blog-magazine/) | A front page with sections: a lead story, briefs, an opinion column and topics. |
| [Blog: Titles and Dates](https://glowyx-ui.com/docs/blocks/blog-list/) | Articles as plain lines with date, title and a sentence, without any pictures. |
| [Blog: Topic Page](https://glowyx-ui.com/docs/blocks/blog-topic/) | Everything on one subject: what it is about, where to begin, its parts, then the rest. |
| [Call to Action in One Row](https://glowyx-ui.com/docs/blocks/cta-bar/) | A slim band with a sentence at one end and the button at the other. |
| [Call to Action: Over Light](https://glowyx-ui.com/docs/blocks/cta-light/) | A dark panel with moving light behind one large sentence, for the end of a showy page. |
| [Case Study](https://glowyx-ui.com/docs/blocks/case-study/) | A customer's story as a page: the facts, the problem, what was done, what came of it. |
| [Centred Call to Action](https://glowyx-ui.com/docs/blocks/cta-centered/) | One sentence and one button in a panel in the middle: the usual end of a page. |
| [Changelog](https://glowyx-ui.com/docs/blocks/changelog-page/) | What changed and when: releases by date, with a search and kinds to filter. |
| [Contact Form and Facts](https://glowyx-ui.com/docs/blocks/contact-split/) | The ways to reach you on one side, and a form on the other. |
| [Contact: About a Project](https://glowyx-ui.com/docs/blocks/contact-project/) | An enquiry with services, dates, budget and files, for those who sell their work. |
| [Contact: Book a Talk](https://glowyx-ui.com/docs/blocks/contact-booking/) | Books a first talk: a free time on the visitor's own clock, then a short form. |
| [Contact: Where We Are](https://glowyx-ui.com/docs/blocks/contact-map/) | A map with your place on it, today's hours, and how to get there. |
| [Customer Stories](https://glowyx-ui.com/docs/blocks/testimonials-cases/) | Stories of customers as cards: who, what was done, one result, and the way to read it. |
| [CV Page](https://glowyx-ui.com/docs/blocks/cv-page/) | One person's working life on a page that reads in a minute and prints on two sheets. |
| [Directory Footer](https://glowyx-ui.com/docs/blocks/site-footer-directory/) | A site map for a large site: many groups set like an index, and a field to find a page. |
| [Documentation Footer](https://glowyx-ui.com/docs/blocks/site-footer-docs/) | Where to read on, whether the page helped, who can mend it, and how old its text is. |
| [Documentation Header](https://glowyx-ui.com/docs/blocks/site-header-docs/) | Search first, the version people read and its parts, and a way out of a version that is old. |
| [Documentation Home Page](https://glowyx-ui.com/docs/blocks/docs-home-page/) | The front door of a documentation: a way in for people who are new, and one for all others. |
| [Documentation Page](https://glowyx-ui.com/docs/blocks/docs-page/) | The list of all pages, your text, and what is on the page, down to a phone and to paper. |
| [Feature Beside a Picture](https://glowyx-ui.com/docs/blocks/features-split/) | One benefit told in full: the words and a checklist beside a large picture. |
| [Features in a Grid](https://glowyx-ui.com/docs/blocks/features-grid/) | Three to nine short features with an icon each, in a calm grid. |
| [Features in Rows](https://glowyx-ui.com/docs/blocks/features-rows/) | Three or four features in turn, picture and text changing sides from row to row. |
| [Features in Tabs](https://glowyx-ui.com/docs/blocks/features-tabs/) | Switch between a few features; each shows its own picture and points. |
| [Features: Selected Work](https://glowyx-ui.com/docs/blocks/features-projects/) | Finished projects as large pictures with name, year and kind, to filter by kind. |
| [Features: Services List](https://glowyx-ui.com/docs/blocks/features-services/) | What a business offers, one wide row each with a price from and a link. |
| [Features: Strip of Promises](https://glowyx-ui.com/docs/blocks/features-strip/) | Three to five short promises in one line, such as delivery, returns and help. |
| [Floating Site Header](https://glowyx-ui.com/docs/blocks/site-header-floating/) | A pill above the page that draws together as people scroll, and unrolls on a phone. |
| [Footer with Email Address](https://glowyx-ui.com/docs/blocks/site-footer-email/) | The end of a page as one address, as large as it fits, to write to or to copy. |
| [Footer with Large Name](https://glowyx-ui.com/docs/blocks/site-footer-wordmark/) | The name as wide as the page at the very end, with a few links above it. |
| [Footer with Newsletter](https://glowyx-ui.com/docs/blocks/site-footer-newsletter/) | Links beside a field for the newsletter, with what people get, how often, and a letter to look at first. |
| [Footer with the Way and the Hours](https://glowyx-ui.com/docs/blocks/site-footer-contact/) | Hours, address, a small plan and a number to ring, for a business with a door. |
| [Full Picture Hero](https://glowyx-ui.com/docs/blocks/hero-picture-full/) | A picture over the whole width, with words at its foot that can be read on any. |
| [Full Screen Menu Header](https://glowyx-ui.com/docs/blocks/site-header-fullscreen/) | Only a logo and the word Menu; pressing it opens a stage with huge links. |
| [Hero with a Screen Below](https://glowyx-ui.com/docs/blocks/hero-screen-below/) | Centred words with a wide product screen beneath, the top of it above the fold. |
| [How It Works: Down the Page](https://glowyx-ui.com/docs/blocks/steps-timeline/) | The steps of something long, one below the other, each with its share of the whole time. |
| [Job Page](https://glowyx-ui.com/docs/blocks/job-page/) | One job: what one does, what it pays, how it goes on, and a short application. |
| [Legal Page](https://glowyx-ui.com/docs/blocks/legal-page/) | Terms or a privacy notice with numbered clauses, contents and dates of change. |
| [Logos in a Row](https://glowyx-ui.com/docs/blocks/logos-row/) | A quiet row of customer or partner marks under a short sentence. |
| [Logos: Moving Rows](https://glowyx-ui.com/docs/blocks/logos-marquee/) | Marks that glide past in one or two rows, with a button that stops them. |
| [Newsletter: Choose What Comes](https://glowyx-ui.com/docs/blocks/newsletter-topics/) | Several letters to choose from, the month that they make, and one address for all. |
| [Newsletter: One Line](https://glowyx-ui.com/docs/blocks/newsletter-inline/) | What comes, how often and on which day, with the email field beside it. |
| [Newsletter: See the Last One](https://glowyx-ui.com/docs/blocks/newsletter-preview/) | The email field beside the last letter itself, with earlier ones to read below. |
| [Numbers in a Row](https://glowyx-ui.com/docs/blocks/numbers-row/) | Two to five large figures side by side, each with what it counts. |
| [Numbers: With a Story](https://glowyx-ui.com/docs/blocks/numbers-split/) | A few figures with a sentence each, beside the words that say why these are counted. |
| [One-page Header](https://glowyx-ui.com/docs/blocks/site-header-one-page/) | Links to the parts of a single page, with the current one marked, and an action that joins when it is needed. |
| [Page Not Found](https://glowyx-ui.com/docs/blocks/not-found-page/) | Says the address leads nowhere, guesses what was meant and offers a search. |
| [Page Opening](https://glowyx-ui.com/docs/blocks/page-intro-plain/) | The top of an inside page: where people are, its title and one sentence. |
| [Page Opening with Facts](https://glowyx-ui.com/docs/blocks/page-intro-facts/) | Title at the start, a list of hard facts at the end: for projects, services and jobs. |
| [Portfolio Hero](https://glowyx-ui.com/docs/blocks/hero-portfolio/) | Somebody's own page: who, what, free from when, and the newest work in a row. |
| [Pricing Cards](https://glowyx-ui.com/docs/blocks/pricing-cards/) | Two to four plans side by side with a switch between monthly and yearly. |
| [Pricing Table](https://glowyx-ui.com/docs/blocks/pricing-table/) | Every feature of every plan in one table whose heads stay in view. |
| [Product Footer](https://glowyx-ui.com/docs/blocks/site-footer-app/) | A slim row under a web app: how the service is, what version is running, help, and light or dark. |
| [Publication Footer](https://glowyx-ui.com/docs/blocks/site-footer-publication/) | The newest pieces first, then the letter, the subjects and who answers for it all. |
| [Publication Header](https://glowyx-ui.com/docs/blocks/site-header-publication/) | The name large at first, then the sections, and a slim bar once the name has gone. |
| [Questions in One Column](https://glowyx-ui.com/docs/blocks/questions-accordion/) | Six to ten common questions in a centred column, each opening to its answer. |
| [Questions with a Person](https://glowyx-ui.com/docs/blocks/questions-split/) | Questions at one side, and at the other the title and somebody to ask, who stays in view. |
| [Shop Footer](https://glowyx-ui.com/docs/blocks/site-footer-shop/) | The end of a shop: delivery, returns, ways to pay and help, answered on the spot. |
| [Shop Header](https://glowyx-ui.com/docs/blocks/site-header-shop/) | A wide search, the account and the cart, with the departments in a row beneath. |
| [Simple Footer](https://glowyx-ui.com/docs/blocks/site-footer-simple/) | One line: whose site it is, the few links the law wants, and where else to look. |
| [Simple Site Header](https://glowyx-ui.com/docs/blocks/site-header-simple/) | Logo, a handful of links and two buttons in one row, with a sheet on a phone. |
| [Single Testimonial](https://glowyx-ui.com/docs/blocks/testimonial-single/) | One strong quote alone, large, with the person and their company. |
| [Site Footer with Columns](https://glowyx-ui.com/docs/blocks/site-footer-columns/) | Your pages in four named columns, with logo, a line of text and the legal row. |
| [Site Header for One Task](https://glowyx-ui.com/docs/blocks/site-header-focus/) | Only the logo, the step that people are at, somebody to ask and a way out: no other link. |
| [Site Header over a Picture](https://glowyx-ui.com/docs/blocks/site-header-over-hero/) | See-through on the opening picture, solid as soon as the picture has gone. |
| [Site Header with Menus](https://glowyx-ui.com/docs/blocks/site-header-menus/) | Links that open small panels of pages, each with an icon and a line of text. |
| [Site Search Results](https://glowyx-ui.com/docs/blocks/search-results-page/) | Results of a website's search with the words marked, kinds to filter and a way on. |
| [Statement Hero](https://glowyx-ui.com/docs/blocks/hero-statement/) | One sentence as large as the page, with small pictures between its words. |
| [Status Page](https://glowyx-ui.com/docs/blocks/status-page/) | Does it work right now? One line, then services, ninety days and incidents. |
| [Steps in a Row](https://glowyx-ui.com/docs/blocks/steps-row/) | Three to five numbered steps on one line, each with the time that it takes. |
| [Team Portraits](https://glowyx-ui.com/docs/blocks/team-grid/) | Everybody with a portrait, a name and what they do, in an even grid. |
| [Team: Few and Large](https://glowyx-ui.com/docs/blocks/team-leaders/) | Two to four people with tall pictures and a paragraph each, changing sides. |
| [Team: With Free Places](https://glowyx-ui.com/docs/blocks/team-hiring/) | The team's faces, and among them empty chairs that lead to the open jobs. |
| [Testimonial: Portrait and Results](https://glowyx-ui.com/docs/blocks/testimonial-split/) | One customer's words beside a tall picture, and below them what was measured. |
| [Testimonials in a Grid](https://glowyx-ui.com/docs/blocks/testimonials-grid/) | Three to nine customer quotes in cards of equal height, each with a name and a role. |
| [Testimonials: Slides](https://glowyx-ui.com/docs/blocks/testimonials-carousel/) | Quotes to go through one after another, with arrows, a count and swiping. |
| [What’s On](https://glowyx-ui.com/docs/blocks/events-page/) | All that is on in a place, day by day, with a calendar to jump and filters. |

## App sections

| Name | What it is |
|---|---|
| [Accept an Invitation](https://glowyx-ui.com/docs/blocks/invite-accept/) | Says who invites whom into what, with a way for the wrong account and a dead link. |
| [Account Settings](https://glowyx-ui.com/docs/blocks/settings-account/) | The address you sign in with, the ones that get you back in, a phone number, and the end. |
| [AI: ask your documents](https://glowyx-ui.com/docs/blocks/ai-documents/) | Questions about your own files, with answers that point to the exact passage. |
| [AI: chat](https://glowyx-ui.com/docs/blocks/ai-chat/) | A complete assistant: earlier chats, the conversation, sources and a box to ask in. |
| [AI: project space](https://glowyx-ui.com/docs/blocks/ai-projects/) | Chats, files and standing instructions for one piece of work, kept together. |
| [AI: start](https://glowyx-ui.com/docs/blocks/ai-start/) | The first screen of an assistant: a greeting, a box to ask in and ideas to begin. |
| [Alert Inbox](https://glowyx-ui.com/docs/blocks/alert-inbox/) | Alarms as they come in: gathered, taken over, put to sleep, closed with a cause. |
| [Analytics dashboard](https://glowyx-ui.com/docs/blocks/analytics-dashboard/) | A sales dashboard you install and make your own: key numbers, charts, a target and recent orders, built from Glowyx's charts and components. |
| [Appearance Settings](https://glowyx-ui.com/docs/blocks/settings-appearance/) | Light or dark, colour, text size, room, contrast and movement, shown as you choose. |
| [Approval Queue](https://glowyx-ui.com/docs/blocks/approval-queue/) | Things that wait for a decision, one after another: read, approve or send back. |
| [Assistant Settings](https://glowyx-ui.com/docs/blocks/settings-assistant/) | How the app's assistant behaves: its manner, what it remembers, what it may touch. |
| [Billing Settings](https://glowyx-ui.com/docs/blocks/settings-billing/) | The plan, the next payment to the cent, how it is paid and the last bills. |
| [Bulk Change](https://glowyx-ui.com/docs/blocks/bulk-change/) | Changes some fields of many records at once, with a look at the result before. |
| [Change Plan](https://glowyx-ui.com/docs/blocks/settings-plans/) | The plans from inside the app, with today's sum before anything changes. |
| [Check Your Inbox](https://glowyx-ui.com/docs/blocks/check-inbox/) | Says which email to look for, sends it again and lets people mend a wrong address. |
| [Confirm Address Email](https://glowyx-ui.com/docs/blocks/email-confirm/) | Asks to confirm an address by button or code, and says what to do if it wasn't you. |
| [Create Form](https://glowyx-ui.com/docs/blocks/form-create/) | A form page in sections, each with its explanation beside the fields, then Create. |
| [Dashboard filter bar](https://glowyx-ui.com/docs/blocks/dashboard-filter-bar/) | Period, comparison and filters for a whole page, with what is chosen in sight. |
| [Deals Board](https://glowyx-ui.com/docs/blocks/deals-board/) | Sales chances by stage with sums, what is expected and which have gone quiet. |
| [Devices and Sessions](https://glowyx-ui.com/docs/blocks/settings-sessions/) | Every device and program that is signed in, and one press to end any of it. |
| [Digest Email](https://glowyx-ui.com/docs/blocks/email-digest/) | What happened in a week, the most needed first, short enough to read in a minute. |
| [Export Dialog](https://glowyx-ui.com/docs/blocks/export-dialog/) | Which rows, which columns and in what form: a file that arrives as expected. |
| [Figures in a Row](https://glowyx-ui.com/docs/blocks/figures-row/) | Three to six key figures side by side, each with its change and a small line. |
| [Forgot Password](https://glowyx-ui.com/docs/blocks/forgot-password/) | Asks for the address and sends a link, without telling who has an account. |
| [Invite People](https://glowyx-ui.com/docs/blocks/invite-team/) | Many addresses at once with a role, or a link to share, on a page or in a dialog. |
| [Log Search](https://glowyx-ui.com/docs/blocks/log-search/) | Searches millions of entries by time and words, with bars over time and live view. |
| [Members](https://glowyx-ui.com/docs/blocks/settings-members/) | Who is in the workspace, with roles, open invitations and requests to join. |
| [Merge Duplicates](https://glowyx-ui.com/docs/blocks/merge-duplicates/) | Two records of the same person or thing side by side, to keep the best of both. |
| [Needs You Now](https://glowyx-ui.com/docs/blocks/panel-attention/) | What has to be dealt with today, worst first, each with its next step and an Undo. |
| [New Password](https://glowyx-ui.com/docs/blocks/new-password/) | Sets a new password from the link in the email, and says what happens to other devices. |
| [Notification Settings](https://glowyx-ui.com/docs/blocks/settings-notifications/) | What to be told about and where, with a pause, quiet hours and a daily summary. |
| [Panel Alert Rule](https://glowyx-ui.com/docs/blocks/panel-alert-rule/) | A limit on a figure and who hears about it, with how often it would have rung. |
| [Password Settings](https://glowyx-ui.com/docs/blocks/settings-password/) | Changes the password, or adds a first one for people who came in through a provider. |
| [Payment Failed](https://glowyx-ui.com/docs/blocks/payment-failed/) | Why a bill wasn't paid, until when all goes on, and the shortest way to pay it. |
| [People Directory](https://glowyx-ui.com/docs/blocks/people-directory/) | Everybody by name, team or place, with who is in today and how to reach them. |
| [Profile Settings](https://glowyx-ui.com/docs/blocks/settings-profile/) | Picture, name, short name and a few lines about yourself, beside the card that others see. |
| [Quick Create Drawer](https://glowyx-ui.com/docs/blocks/form-drawer/) | A short form that opens over the list, saves, and can begin the next one at once. |
| [Record Page](https://glowyx-ui.com/docs/blocks/record-page/) | One record on a page of its own: its state, tabs for what belongs to it, its facts at the side, and what can be done with it. |
| [Report Page](https://glowyx-ui.com/docs/blocks/report-page/) | The report on a quarter: key figures, charts, tables and the words between them, to read on the page, to print and to send on. |
| [Security Settings](https://glowyx-ui.com/docs/blocks/settings-security/) | What protects the account at a glance, the next thing to do, and what happened lately. |
| [Settings on One Page](https://glowyx-ui.com/docs/blocks/settings-page/) | Every setting of a small product on one page, with jump links and one Save bar. |
| [Settings Shell](https://glowyx-ui.com/docs/blocks/settings-shell/) | The frame of a settings area: grouped pages, a search, and a list of its own on phones. |
| [Sidebar Shell](https://glowyx-ui.com/docs/blocks/shell-sidebar/) | An app's frame with a sidebar: workspace, grouped pages, search, account and content. |
| [Sign-in Card](https://glowyx-ui.com/docs/blocks/sign-in-card/) | Address, password, passkey and two providers in one quiet card: what most apps need. |
| [Sign-up Card](https://glowyx-ui.com/docs/blocks/sign-up-card/) | Name, address and one password with honest advice: an account in under a minute. |
| [Start Page](https://glowyx-ui.com/docs/blocks/dashboard-start/) | The first page after signing in: who waits, what is next, and where one left off. |
| [Table Screen](https://glowyx-ui.com/docs/blocks/table-screen/) | A page for a long list from your server: search, filters, saved views, columns, and a change to many at once. |
| [Table with Detail Panel](https://glowyx-ui.com/docs/blocks/table-beside/) | A list whose chosen record opens beside it, to read and change one after another. On a phone it lies over the list. |
| [Trend with a Breakdown](https://glowyx-ui.com/docs/blocks/panel-trend/) | One figure over time, with its total and change, split by whatever explains it. |
| [Two-step Challenge](https://glowyx-ui.com/docs/blocks/two-step-challenge/) | Asks for the second step after a password, with every other way when that one is lost. |
| [Two-step Setup](https://glowyx-ui.com/docs/blocks/two-step-setup/) | Switches on the second step: an app, a passkey or messages, one try, and codes to save. |
| [Usage and Limits](https://glowyx-ui.com/docs/blocks/settings-usage/) | What a workspace has used of its plan, by whom, and what it will cost at this pace. |
| [Verify Code](https://glowyx-ui.com/docs/blocks/verify-code/) | Six digits from an email or a text message, filled in by the phone, a paste or by hand. |

## Shop sections

| Name | What it is |
|---|---|
| [Cart Drawer](https://glowyx-ui.com/docs/blocks/cart-drawer/) | The cart beside the page: what was just put in, the sum and the way to pay. |
| [Cart Page](https://glowyx-ui.com/docs/blocks/cart-page/) | The goods with their quantities, what they come to, and the way to pay. |
| [Category Tiles](https://glowyx-ui.com/docs/blocks/category-tiles/) | The departments of a shop as pictures with names, in a grid without a hole. |
| [Checkout in Steps](https://glowyx-ui.com/docs/blocks/checkout-steps/) | A checkout that asks one thing at a time and folds each answer into a line. |
| [Delivery and Returns](https://glowyx-ui.com/docs/blocks/delivery-returns/) | What sending costs and how long it takes, by country, and how to send something back. |
| [Dish Options](https://glowyx-ui.com/docs/blocks/food-item/) | One dish with its sizes, extras and wishes, priced as you choose. |
| [Food Checkout](https://glowyx-ui.com/docs/blocks/food-checkout/) | Where, when, a tip and how to pay, with a reason for every fee before ordering. |
| [Order Confirmation](https://glowyx-ui.com/docs/blocks/order-confirmation/) | Thank you, what happens next, when it comes, and everything that was ordered. |
| [Order List](https://glowyx-ui.com/docs/blocks/order-list/) | A customer's past orders with their state, what was in them and what can be done. |
| [Order on Its Way](https://glowyx-ui.com/docs/blocks/food-order-tracking/) | A meal being cooked and brought: when it comes, how far it is, and whom to ask. |
| [Parcel Tracking](https://glowyx-ui.com/docs/blocks/order-tracking/) | Where a parcel is, looked up without an account, and what to do when it is late. |
| [Product Details](https://glowyx-ui.com/docs/blocks/product-details/) | The story, facts, care and papers of a product, open enough to be found. |
| [Product List](https://glowyx-ui.com/docs/blocks/product-list/) | A department of a shop: filters with the number behind each, an order, and more. |
| [Product Page](https://glowyx-ui.com/docs/blocks/product-page/) | One product with its pictures, choices, delivery day and the way into the cart. |
| [Product Reviews](https://glowyx-ui.com/docs/blocks/product-reviews/) | What buyers say: the spread of stars, their pictures, filters and the reviews. |
| [Product Shelf](https://glowyx-ui.com/docs/blocks/product-shelf/) | A handful of products and why they stand there: seen last, new, goes well with. |
| [Restaurant Menu to Order](https://glowyx-ui.com/docs/blocks/food-menu/) | A kitchen's menu with sections that follow the scroll and the order beside it. |
| [Send Something Back](https://glowyx-ui.com/docs/blocks/return-request/) | Pick goods, give a reason, choose money or exchange and get the label. |
| [Shop Campaign](https://glowyx-ui.com/docs/blocks/shop-campaign/) | A season or a sale: a picture, a sentence, its terms, and goods that it is about. |
| [Table Booking](https://glowyx-ui.com/docs/blocks/table-booking/) | A table for some people, on a day, at a time: booked in three presses. |

## Themes and styles

| Name | What it is |
|---|---|
| [Arcade](https://glowyx-ui.com/docs/themes/theme-arcade/) | Violet floor, yellow coins and not one round corner. |
| [Blossom](https://glowyx-ui.com/docs/themes/theme-blossom/) | Pale petals on a brown branch, light as April. |
| [Blue](https://glowyx-ui.com/docs/themes/theme-blue/) | A clear, friendly blue on white that suits nearly any product. |
| [Brand colour presets](https://glowyx-ui.com/docs/themes/preset-brand/) | Eighteen colours for buttons, links and focus, over any theme and any grey. |
| [Citrus](https://glowyx-ui.com/docs/themes/theme-citrus/) | Lemon page, lime button, grapefruit on the side. |
| [Civic](https://glowyx-ui.com/docs/themes/theme-civic/) | For public services: square, plain and blue, with nothing to puzzle over. |
| [Clear signals mode](https://glowyx-ui.com/docs/themes/mode-signals/) | Status colours over any theme that people who confuse red and green can tell apart. |
| [Clinic](https://glowyx-ui.com/docs/themes/theme-clinic/) | White, aqua and round edges: clean, legible and unalarming. |
| [Corner presets](https://glowyx-ui.com/docs/themes/preset-radius/) | Seven corner styles, from square to pill, for a page or a part of it. |
| [Denim](https://glowyx-ui.com/docs/themes/theme-denim/) | Washed indigo with orange stitching. |
| [Density presets](https://glowyx-ui.com/docs/themes/preset-density/) | Four densities that change heights and gaps, never the reading size. |
| [Depth presets](https://glowyx-ui.com/docs/themes/preset-shadow/) | Six kinds of depth: flat, line, quiet, soft, deep and hard. |
| [Desert](https://glowyx-ui.com/docs/themes/theme-desert/) | Sand underfoot, baked earth and one cool shadow. |
| [Dusk](https://glowyx-ui.com/docs/themes/theme-dusk/) | The half hour after sunset: mauve by day, apricot by night. |
| [Emerald](https://glowyx-ui.com/docs/themes/theme-emerald/) | A deep, trustworthy green with a clean white page. |
| [Espresso](https://glowyx-ui.com/docs/themes/theme-espresso/) | Roasted browns under a line of crema. |
| [Field presets](https://glowyx-ui.com/docs/themes/preset-field/) | Four looks for everything people type and pick in: outline, filled, underline, plain. |
| [Flamingo](https://glowyx-ui.com/docs/themes/theme-flamingo/) | Hot pink, hard black and plenty of white: fashion, not sugar. |
| [Focus presets](https://glowyx-ui.com/docs/themes/preset-focus/) | Five focus styles that are all strong enough to find at a glance. |
| [Forest](https://glowyx-ui.com/docs/themes/theme-forest/) | Fir green, bark and a patch of low sun. |
| [Frosted surfaces](https://glowyx-ui.com/docs/themes/effect-glass/) | Twelve see-through surfaces as classes, on which words stay readable whatever is behind. |
| [Glacier](https://glowyx-ui.com/docs/themes/theme-glacier/) | Ice blue over petrol depths, with edges as sharp as cracks. |
| [Glowyx theme](https://glowyx-ui.com/docs/themes/theme/) | The default Glowyx UI colours and radius for light and dark mode, including the success, warning, info, glow and chart tokens. |
| [Gradients](https://glowyx-ui.com/docs/themes/effect-gradients/) | Seventy-two gradients as classes, each with the text colour that reads on it. |
| [Grey presets](https://glowyx-ui.com/docs/themes/preset-gray/) | Six casts for the greys of a page: neutral, cool, violet, green, sand or clay. |
| [Harbour](https://glowyx-ui.com/docs/themes/theme-harbor/) | Navy by day, sailcloth on navy by night. |
| [Ink](https://glowyx-ui.com/docs/themes/theme-ink/) | Black on white and nothing else; colour is left to the content. |
| [Lavender](https://glowyx-ui.com/docs/themes/theme-lavender/) | Greyed purple fields and sage; soft, dry and unhurried. |
| [Lines and edges](https://glowyx-ui.com/docs/themes/effect-lines/) | Fourteen edges for boxes and six dividers as classes. |
| [Manuscript](https://glowyx-ui.com/docs/themes/theme-manuscript/) | Cream paper, sepia ink and oxblood for long, slow reading. |
| [Matcha](https://glowyx-ui.com/docs/themes/theme-matcha/) | Powdered green tea, rice paper and a lot of calm. |
| [Midnight](https://glowyx-ui.com/docs/themes/theme-midnight/) | Indigo by day, and by night a moon-yellow button on a dark sky. |
| [Mint and Cocoa](https://glowyx-ui.com/docs/themes/theme-mint/) | Cool mint beside dark chocolate. |
| [More contrast mode](https://glowyx-ui.com/docs/themes/mode-contrast/) | Lifts any theme to 7:1 text and clear edges when somebody asks for it. |
| [Motion presets](https://glowyx-ui.com/docs/themes/preset-motion/) | Five temperaments, from no movement at all to springy. |
| [Neon](https://glowyx-ui.com/docs/themes/theme-neon/) | Magenta and cyan tubes, brightest on black. |
| [Newsprint](https://glowyx-ui.com/docs/themes/theme-newsprint/) | Paper, black ink and one red, set without a single round corner. |
| [Night presets](https://glowyx-ui.com/docs/themes/preset-night/) | Two other darks for any theme: dimmed for long hours, true black for OLED screens. |
| [Orange](https://glowyx-ui.com/docs/themes/theme-orange/) | Warm orange with near-black text: lively, never shouting. |
| [Polar Lights](https://glowyx-ui.com/docs/themes/theme-polar-lights/) | Violet by day, and by night green curtains over a blue-black sky. |
| [Porcelain](https://glowyx-ui.com/docs/themes/theme-porcelain/) | White glaze painted in a single cobalt. |
| [Poster](https://glowyx-ui.com/docs/themes/theme-poster/) | Flat primaries without a round corner: blue by day, yellow on black by night. |
| [Red](https://glowyx-ui.com/docs/themes/theme-red/) | A confident red with neutral greys around it. |
| [Rose](https://glowyx-ui.com/docs/themes/theme-rose/) | Rose on a faint blush, with a soft shadow and round corners. |
| [Shadows](https://glowyx-ui.com/docs/themes/effect-shadows/) | Forty-eight shadows as classes, in eight characters and six heights. |
| [Slate](https://glowyx-ui.com/docs/themes/theme-slate/) | Cool grey and steel blue for tools people keep open all day. |
| [Stone](https://glowyx-ui.com/docs/themes/theme-stone/) | Undyed greys with a warm cast; quiet company for photographs. |
| [Teal](https://glowyx-ui.com/docs/themes/theme-teal/) | Teal on frost: fresh, calm and a little technical. |
| [Terminal Green](https://glowyx-ui.com/docs/themes/theme-terminal/) | Phosphor green on black glass; by day, the green of old listing paper. |
| [Text size presets](https://glowyx-ui.com/docs/themes/preset-text/) | Four text sizes for a page or a part of it, on top of what the browser is set to. |
| [Two Inks](https://glowyx-ui.com/docs/themes/theme-riso/) | Pink and blue, as if a page were printed with two inks. |
| [Velvet](https://glowyx-ui.com/docs/themes/theme-velvet/) | Burgundy by day, and by night a thread of gold on it. |
| [Violet](https://glowyx-ui.com/docs/themes/theme-violet/) | Violet on a breath of lilac, with rose as its second light. |

## Typography

| Name | What it is |
|---|---|
| [Blockquote](https://glowyx-ui.com/docs/components/blockquote/) | A quotation with its source, from a short line to several paragraphs. |
| [Drop Cap](https://glowyx-ui.com/docs/components/drop-cap/) | A large first letter over several lines at the start of an article. |
| [Email Text](https://glowyx-ui.com/docs/components/email-text/) | Headings, paragraphs, links and lists for an email, and a line between two parts. |
| [Fit Text](https://glowyx-ui.com/docs/components/fit-text/) | Sizes a headline, name or number so that it just fills its width or box. |
| [Font Pairing Picker](https://glowyx-ui.com/docs/components/font-pairing-picker/) | Shows headings and text in matched fonts to choose from, as small page samples. |
| [Font Specimen](https://glowyx-ui.com/docs/components/font-specimen/) | A page about one font: its weights, sizes, letters and a line to type in. |
| [Footnotes](https://glowyx-ui.com/docs/components/footnotes/) | Numbered notes in a text, readable in place and listed at the end. |
| [Heading](https://glowyx-ui.com/docs/components/heading/) | A heading whose level for the page's outline and whose size are chosen apart. |
| [Heading Anchor](https://glowyx-ui.com/docs/components/heading-anchor/) | A heading with an address of its own and a button that copies the link to it. |
| [Heading Group](https://glowyx-ui.com/docs/components/heading-group/) | A section's opening: a small line above, the heading and an introduction below. |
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
| [ABeeZee](https://glowyx-ui.com/docs/fonts/font-abeezee/) | A sans for children who learn to read, with an italic that leads to handwriting. |
| [Abhaya Libre](https://glowyx-ui.com/docs/fonts/font-abhaya-libre/) | The open version of Sri Lanka's best-known Sinhala book face. |
| [Abril Fatface](https://glowyx-ui.com/docs/fonts/font-abril-fatface/) | A fat poster serif with fine hairlines, for magazine titles and big numbers. |
| [Abyssinica SIL](https://glowyx-ui.com/docs/fonts/font-abyssinica-sil/) | A calligraphic Ethiopic, after the broad pen of the scribes. |
| [Academic Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-academic/) | A science serif for titles and text, for papers, theses and teaching. |
| [ADLaM Display](https://glowyx-ui.com/docs/fonts/font-adlam-display/) | A heavy display face for Fulani headlines, with an Adlam and a Latin half. |
| [Albert Sans](https://glowyx-ui.com/docs/fonts/font-albert-sans/) | A geometric sans after Scandinavian architects of the early 20th century. |
| [Alef](https://glowyx-ui.com/docs/fonts/font-alef/) | A Hebrew sans drawn pixel by pixel for screens, to replace Arial there. |
| [Alegreya](https://glowyx-ui.com/docs/fonts/font-alegreya/) | A lively serif made for novels, with a calligrapher's rhythm. |
| [Alegreya Sans](https://glowyx-ui.com/docs/fonts/font-alegreya-sans/) | A calligraphic sans with a lively rhythm, made for long literary texts. |
| [Aleo](https://glowyx-ui.com/docs/fonts/font-aleo/) | Lato's slab-serif companion, with the same half-round corners. |
| [Alex Brush](https://glowyx-ui.com/docs/fonts/font-alex-brush/) | A flowing brush script with short stems, so its lines can stand close. |
| [Alexandria](https://glowyx-ui.com/docs/fonts/font-alexandria/) | Montserrat's Arabic companion, wide and geometric. |
| [Alfa Slab One](https://glowyx-ui.com/docs/fonts/font-alfa-slab-one/) | A single, very heavy slab weight, for badges and packaging. |
| [Allerta Stencil](https://glowyx-ui.com/docs/fonts/font-allerta-stencil/) | A sign sans with stencil cuts, drawn to be read from a distance. |
| [Allura](https://glowyx-ui.com/docs/fonts/font-allura/) | A clean formal script with plain capitals, legible for its kind. |
| [Almarai](https://glowyx-ui.com/docs/fonts/font-almarai/) | A clear Arabic sans, wide in its small shapes, for screens and packages. |
| [Alumni Sans](https://glowyx-ui.com/docs/fonts/font-alumni-sans/) | A narrow family that began as Impact and thinned out to a hairline. |
| [Amatic SC](https://glowyx-ui.com/docs/fonts/font-amatic-sc/) | Tall, thin, hand-drawn capitals, with Hebrew and Cyrillic too. |
| [Amharic Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-amharic/) | Gentium and Abyssinica, two book faces from SIL that keep the stroke of a pen. |
| [Amiri](https://glowyx-ui.com/docs/fonts/font-amiri/) | A classical Arabic book face with full vowel signs, for poems and scripture. |
| [Andada Pro](https://glowyx-ui.com/docs/fonts/font-andada-pro/) | A soft slab serif made for texts in Spanish and Guaraní. |
| [Andika](https://glowyx-ui.com/docs/fonts/font-andika/) | A sans for people who learn to read, whose b, d, p and q each have their own shape. |
| [Anonymous Pro](https://glowyx-ui.com/docs/fonts/font-anonymous-pro/) | A coder's font after a Macintosh bitmap of the 1990s, with a slashed zero. |
| [Anton](https://glowyx-ui.com/docs/fonts/font-anton/) | A single heavy, narrow weight after old adverts, for sale banners. |
| [Antonio](https://glowyx-ui.com/docs/fonts/font-antonio/) | Anton refined, with thin and regular weights as well as bold. |
| [Anybody](https://glowyx-ui.com/docs/fonts/font-anybody/) | A 1990s square sans that stretches from ultra-narrow to extra-wide. |
| [Arabic Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-arabic/) | Montserrat with Alexandria, the Arabic that was drawn as its companion. |
| [Arcade Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-arcade/) | Arcade capitals for a word or two, and squared, readable Exo 2 for the rest. |
| [Architects Daughter](https://glowyx-ui.com/docs/fonts/font-architects-daughter/) | The squared letters that architects write on their drawings. |
| [Archive Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-archive/) | Three PT sisters, drawn together for Latin and for all the Cyrillic of Russia. |
| [Archivo](https://glowyx-ui.com/docs/fonts/font-archivo/) | A grotesque from condensed to wide, for headlines and text in one family. |
| [Aref Ruqaa](https://glowyx-ui.com/docs/fonts/font-aref-ruqaa/) | The everyday ruqaa hand of Arabic, short and slanting, for titles. |
| [Arima](https://glowyx-ui.com/docs/fonts/font-arima/) | Soft-edged calligraphic letters for Tamil, Malayalam, Greek and Latin. |
| [Arimo](https://glowyx-ui.com/docs/fonts/font-arimo/) | A sans with the exact widths of Arial, for documents that must not reflow. |
| [Arsenal](https://glowyx-ui.com/docs/fonts/font-arsenal/) | A Ukrainian text sans with a little contrast, winner of a 2011 contest in Kyiv. |
| [Arvo](https://glowyx-ui.com/docs/fonts/font-arvo/) | A geometric slab with even strokes, in two weights and their italics. |
| [Asap](https://glowyx-ui.com/docs/fonts/font-asap/) | A sans with softened corners that keeps the same line length in every weight. |
| [Assistant](https://glowyx-ui.com/docs/fonts/font-assistant/) | A light, plain Hebrew sans beside the Latin of Source Sans. |
| [Atkinson Hyperlegible Mono](https://glowyx-ui.com/docs/fonts/font-atkinson-hyperlegible-mono/) | Fixed-width signs that are hard to mix up, for codes people read and type. |
| [Atkinson Hyperlegible Next](https://glowyx-ui.com/docs/fonts/font-atkinson-hyperlegible-next/) | Letters kept hard to mix up, drawn with the Braille Institute for low vision. |
| [Atma](https://glowyx-ui.com/docs/fonts/font-atma/) | An informal Bengali with the bounce of a comic, in several weights. |
| [Audiowide](https://glowyx-ui.com/docs/fonts/font-audiowide/) | Tube-like letters with soft corners, for audio gear and racing. |
| [Azeret Mono](https://glowyx-ui.com/docs/fonts/font-azeret-mono/) | A wide, even mono after the letters that scanners read, in nine weights. |
| [B612](https://glowyx-ui.com/docs/fonts/font-b612/) | Airbus's cockpit sans, drawn to be read at a glance on poor screens. |
| [B612 Mono](https://glowyx-ui.com/docs/fonts/font-b612-mono/) | The fixed-width cockpit face of Airbus, for figures that must not be misread. |
| [Bad Script](https://glowyx-ui.com/docs/fonts/font-bad-script/) | A light, neat everyday hand for Latin and Cyrillic, drawn on a tablet. |
| [Bai Jamjuree](https://glowyx-ui.com/docs/fonts/font-bai-jamjuree/) | A square-shouldered Thai sans near Eurostile, for headings and short texts. |
| [Ballet](https://glowyx-ui.com/docs/fonts/font-ballet/) | Spencerian handwriting with huge looping capitals, for initials and names. |
| [Baloo 2](https://glowyx-ui.com/docs/fonts/font-baloo-2/) | A soft, bouncing Devanagari display face with a round Latin beside it. |
| [Baloo Bhaina 2](https://glowyx-ui.com/docs/fonts/font-baloo-bhaina-2/) | The Odia Baloo: round, soft and best in large sizes. |
| [Baloo Da 2](https://glowyx-ui.com/docs/fonts/font-baloo-da-2/) | The Bengali Baloo: round, soft and best in large sizes. |
| [Baloo Tamma 2](https://glowyx-ui.com/docs/fonts/font-baloo-tamma-2/) | The Kannada Baloo: round, soft and best in large sizes. |
| [Balsamiq Sans](https://glowyx-ui.com/docs/fonts/font-balsamiq-sans/) | The lettering of a wireframe tool: rough enough to look unfinished. |
| [Bangers](https://glowyx-ui.com/docs/fonts/font-bangers/) | Slanted capitals from the covers of superhero comics, for a shout. |
| [Barlow](https://glowyx-ui.com/docs/fonts/font-barlow/) | A slightly rounded grotesque that takes after California's car plates and road signs. |
| [Baskervville](https://glowyx-ui.com/docs/fonts/font-baskervville/) | A French reading of Baskerville, sold in Strasbourg in the 19th century. |
| [Battambang](https://glowyx-ui.com/docs/fonts/font-battambang/) | An upright Khmer text face after a font that Cambodia used in the 1990s. |
| [Be Vietnam Pro](https://glowyx-ui.com/docs/fonts/font-be-vietnam-pro/) | A clean sans whose Vietnamese accents get as much care as its letters. |
| [Bebas Neue](https://glowyx-ui.com/docs/fonts/font-bebas-neue/) | Tall, narrow capitals with no small letters, for short and loud headlines. |
| [Bengali Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-bengali/) | Noto Serif in both scripts, with the same nine weights and two widths. |
| [Berkshire Swash](https://glowyx-ui.com/docs/fonts/font-berkshire-swash/) | Bold letters with curled capitals, between a serif and a script. |
| [Besley](https://glowyx-ui.com/docs/fonts/font-besley/) | A Clarendon in the manner of 1845, with soft corners and six weights. |
| [Bevan](https://glowyx-ui.com/docs/fonts/font-bevan/) | A heavy 1930s advertising slab, remade in one weight with an italic. |
| [Big Shoulders](https://glowyx-ui.com/docs/fonts/font-big-shoulders/) | Tall, condensed letters drawn for the city of Chicago, for events and large figures. |
| [BioRhyme](https://glowyx-ui.com/docs/fonts/font-biorhyme/) | A wide slab with a playful line, wider still along an axis. |
| [Bitter](https://glowyx-ui.com/docs/fonts/font-bitter/) | A slab serif made for comfortable reading, even on small screens. |
| [BIZ UDPGothic](https://glowyx-ui.com/docs/fonts/font-biz-udpgothic/) | A Japanese gothic designed for as many readers as possible, wide and open. |
| [BIZ UDPMincho](https://glowyx-ui.com/docs/fonts/font-biz-udpmincho/) | A sturdy Japanese mincho whose thin strokes stay visible on screens. |
| [Black Han Sans](https://glowyx-ui.com/docs/fonts/font-black-han-sans/) | A very heavy, compact Korean face for headlines and thumbnails. |
| [Black Ops One](https://glowyx-ui.com/docs/fonts/font-black-ops-one/) | A heavy military stencil in one weight, for games and warning signs. |
| [Bodoni Moda](https://glowyx-ui.com/docs/fonts/font-bodoni-moda/) | Hairlines against strong stems, for fashion titles at very large sizes. |
| [Bona Nova](https://glowyx-ui.com/docs/fonts/font-bona-nova/) | A cursive roman by the man who drew Poland's banknotes. |
| [Bookish Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-bookish/) | Soft Fraunces titles over plain Source Sans text, for blogs, food and crafts. |
| [Bree Serif](https://glowyx-ui.com/docs/fonts/font-bree-serif/) | An upright italic with slabs, friendly and round, in one weight. |
| [Bricolage Grotesque](https://glowyx-ui.com/docs/fonts/font-bricolage-grotesque/) | An expressive grotesque whose odd joints show at large sizes. |
| [Brygada 1918](https://glowyx-ui.com/docs/fonts/font-brygada-1918/) | A forgotten Polish typeface, rebuilt from metal matrices found in a museum. |
| [Bubblegum Sans](https://glowyx-ui.com/docs/fonts/font-bubblegum-sans/) | Bouncing brush letters with a 1930s swing, for bright short words. |
| [Bungee](https://glowyx-ui.com/docs/fonts/font-bungee/) | City-sign capitals that can also be stacked one above the other. |
| [Cabin](https://glowyx-ui.com/docs/fonts/font-cabin/) | A humanist sans in the English line of Edward Johnston and Eric Gill. |
| [Cabin Sketch](https://glowyx-ui.com/docs/fonts/font-cabin-sketch/) | Cabin's letters filled in with pencil strokes, for a hand-drawn heading. |
| [Cactus Classical Serif](https://glowyx-ui.com/docs/fonts/font-cactus-classical-serif/) | A Chinese serif that keeps the character shapes of old printed books. |
| [Cairo](https://glowyx-ui.com/docs/fonts/font-cairo/) | A modern Arabic sans for headings and brands, with Latin that fits beside it. |
| [Cal Sans](https://glowyx-ui.com/docs/fonts/font-cal-sans/) | A tight geometric headline sans, drawn for a scheduling app. |
| [Calistoga](https://glowyx-ui.com/docs/fonts/font-calistoga/) | A railway-poster face from the American West, dark, narrow and cheerful. |
| [Cantarell](https://glowyx-ui.com/docs/fonts/font-cantarell/) | A wide humanist sans that long served as the face of the GNOME desktop. |
| [Caprasimo](https://glowyx-ui.com/docs/fonts/font-caprasimo/) | A soft, fat serif that stands in for Cooper Black at the same widths. |
| [Cardo](https://glowyx-ui.com/docs/fonts/font-cardo/) | An old-style serif for classicists, with ancient Greek and Hebrew. |
| [Carlito](https://glowyx-ui.com/docs/fonts/font-carlito/) | Lato cut to the widths of Calibri, so that documents keep their lines. |
| [Cascadia Code](https://glowyx-ui.com/docs/fonts/font-cascadia-code/) | Microsoft's terminal font, with ligatures and letters for Arabic and Hebrew. |
| [Castoro](https://glowyx-ui.com/docs/fonts/font-castoro/) | A Dutch-flavoured serif with the accents that transcribing Sanskrit needs. |
| [Catamaran](https://glowyx-ui.com/docs/fonts/font-catamaran/) | A Tamil sans of even line with nine weights, for text and headings. |
| [Caveat](https://glowyx-ui.com/docs/fonts/font-caveat/) | Quick handwriting for notes, arrows and remarks beside a picture. |
| [Chakra Petch](https://glowyx-ui.com/docs/fonts/font-chakra-petch/) | A square Thai sans with cut corners that keeps the loops of its letters. |
| [Changa](https://glowyx-ui.com/docs/fonts/font-changa/) | A squared Arabic and Latin sans with short stems, for tight headings. |
| [Charm](https://glowyx-ui.com/docs/fonts/font-charm/) | Thai written with a flat pen, swinging above and below the line. |
| [Chewy](https://glowyx-ui.com/docs/fonts/font-chewy/) | Thick, soft letters like chewing gum, for toys and cartoons. |
| [Chilanka](https://glowyx-ui.com/docs/fonts/font-chilanka/) | The common handwriting of Kerala, thin and round. |
| [Chinese Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-chinese/) | Source Serif with the Chinese serif that was drawn around its Latin letters. |
| [Chiron Hei HK](https://glowyx-ui.com/docs/fonts/font-chiron-hei-hk/) | A Chinese sans for Hong Kong, with the shapes that people there expect. |
| [Chiron Sung HK](https://glowyx-ui.com/docs/fonts/font-chiron-sung-hk/) | A Chinese serif for Hong Kong, from extra light to black. |
| [Chivo](https://glowyx-ui.com/docs/fonts/font-chivo/) | A firm grotesque with short tails, elegant in text and hard-hitting in black. |
| [Chivo Mono](https://glowyx-ui.com/docs/fonts/font-chivo-mono/) | A solid grotesque on a fixed width, from hairline to black. |
| [Chonburi](https://glowyx-ui.com/docs/fonts/font-chonburi/) | A high-contrast Thai display serif with loops, in one weight. |
| [Cinzel](https://glowyx-ui.com/docs/fonts/font-cinzel/) | Roman stone capitals, large and small, for titles of a few words. |
| [Cinzel Decorative](https://glowyx-ui.com/docs/fonts/font-cinzel-decorative/) | Cinzel's Roman capitals with swashes, for the first letters of a title. |
| [Classic Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-classic/) | Garamond for titles and text, in the manner of a printed book. |
| [Classroom Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-classroom/) | A teacher's hand over Andika, whose letters beginners can tell apart. |
| [Clear Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-clear/) | The Atkinson Hyperlegible family throughout, for readers with low vision. |
| [Climate Crisis](https://glowyx-ui.com/docs/fonts/font-climate-crisis/) | A Finnish newspaper's heavy letters, made to melt with the Arctic ice. |
| [Cockpit Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-cockpit/) | One family drawn for aircraft screens, where no figure may be mistaken. |
| [Codystar](https://glowyx-ui.com/docs/fonts/font-codystar/) | Capitals made of small dots, like bulbs round a theatre sign. |
| [Comfortaa](https://glowyx-ui.com/docs/fonts/font-comfortaa/) | Round, thin-lined geometric letters, for logos and large friendly words. |
| [Comic Neue](https://glowyx-ui.com/docs/fonts/font-comic-neue/) | Comic Sans straightened out, with bold and slanted styles. |
| [Commissioner](https://glowyx-ui.com/docs/fonts/font-commissioner/) | A low-contrast sans whose straight strokes can flare out along an axis. |
| [Company Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-company/) | One design cut three ways: tight for titles, open for text, fixed for code. |
| [Contrast Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-contrast/) | Three DM faces: high contrast in titles, low in text, one width in code. |
| [Cookie](https://glowyx-ui.com/docs/fonts/font-cookie/) | A sweet, round brush script with the look of 1950s advertising. |
| [Cormorant Garamond](https://glowyx-ui.com/docs/fonts/font-cormorant-garamond/) | A delicate display serif with tiny small letters, for sizes from 24 px. |
| [Courgette](https://glowyx-ui.com/docs/fonts/font-courgette/) | A brushy italic with little contrast, readable even in small headings. |
| [Courier Prime](https://glowyx-ui.com/docs/fonts/font-courier-prime/) | A typewriter face in the measure of Courier, for screenplays and letters. |
| [Cousine](https://glowyx-ui.com/docs/fonts/font-cousine/) | A mono with the exact widths of Courier New, but with sturdier strokes. |
| [Covered By Your Grace](https://glowyx-ui.com/docs/fonts/font-covered-by-your-grace/) | A teacher's narrow marker hand, tall and a little hurried. |
| [Creepster](https://glowyx-ui.com/docs/fonts/font-creepster/) | Ragged horror-film capitals, for one night of the year. |
| [Crete Round](https://glowyx-ui.com/docs/fonts/font-crete-round/) | A warm slab with rounded serifs, in one weight and an italic. |
| [Crimson Pro](https://glowyx-ui.com/docs/fonts/font-crimson-pro/) | An old-style serif for books, small on the line and calm in long chapters. |
| [Cutive Mono](https://glowyx-ui.com/docs/fonts/font-cutive-mono/) | A thin electric-typewriter face with wide slabs, after IBM's Executive. |
| [Dancing Script](https://glowyx-ui.com/docs/fonts/font-dancing-script/) | A lively script with letters that bounce, for invitations and small shops. |
| [David Libre](https://glowyx-ui.com/docs/fonts/font-david-libre/) | The open David, a light and even Hebrew text face from the 1950s. |
| [Deco Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-deco/) | Hairline Art Deco titles over a sans that looks back to the 1920s as well. |
| [Dela Gothic One](https://glowyx-ui.com/docs/fonts/font-dela-gothic-one/) | A flat, extremely thick Japanese gothic for posters and packages. |
| [Didact Gothic](https://glowyx-ui.com/docs/fonts/font-didact-gothic/) | Letters in the shapes that primary schools teach, with a one-storey a. |
| [Diner Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-diner/) | A bold script for the sign and a warm sans for the menu, by the same designer. |
| [DM Mono](https://glowyx-ui.com/docs/fonts/font-dm-mono/) | The quiet fixed-width partner to DM Sans, in regular and medium. |
| [DM Sans](https://glowyx-ui.com/docs/fonts/font-dm-sans/) | A low-contrast geometric sans, drawn for small text as well as headings. |
| [DM Serif Display](https://glowyx-ui.com/docs/fonts/font-dm-serif-display/) | A confident, high-contrast serif in one weight, for headlines and menus. |
| [Do Hyeon](https://glowyx-ui.com/docs/fonts/font-do-hyeon/) | A square, cut-paper Korean headline face from a food-delivery company. |
| [Domine](https://glowyx-ui.com/docs/fonts/font-domine/) | A square-shouldered text serif, tuned for body text on ordinary screens. |
| [Dongle](https://glowyx-ui.com/docs/fonts/font-dongle/) | Small, round Korean letters that leave the usual square; set it large. |
| [Dosis](https://glowyx-ui.com/docs/fonts/font-dosis/) | A narrow, round-ended sans, slim in its light weights. |
| [DotGothic16](https://glowyx-ui.com/docs/fonts/font-dotgothic16/) | The 16-dot Japanese of old video games and mobile phones. |
| [Doto](https://glowyx-ui.com/docs/fonts/font-doto/) | Letters made of dots, like a departure board, for clocks and big figures. |
| [DynaPuff](https://glowyx-ui.com/docs/fonts/font-dynapuff/) | Puffy balloon letters that jump up and down by themselves. |
| [EB Garamond](https://glowyx-ui.com/docs/fonts/font-eb-garamond/) | A revival of Garamond's 16th-century book face, with rich small details. |
| [Eczar](https://glowyx-ui.com/docs/fonts/font-eczar/) | A dark, vigorous serif for Latin, Greek and Devanagari side by side. |
| [Editorial Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-editorial/) | Elegant Playfair titles with warm Lato text, for magazines and travel. |
| [El Messiri](https://glowyx-ui.com/docs/fonts/font-el-messiri/) | A soft, curved Arabic grown out of the Latin and Cyrillic of Philosopher. |
| [Elegant Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-elegant/) | Fine Cormorant titles over light Raleway, for hotels and weddings. |
| [Enterprise Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-enterprise/) | IBM Plex for text, code and Arabic, for large tools and reports. |
| [Epilogue](https://glowyx-ui.com/docs/fonts/font-epilogue/) | A sturdy grotesque that gets loud in its black weights. |
| [Essay Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-essay/) | Newsreader from title to footnote, for essays and newsletters. |
| [Estedad](https://glowyx-ui.com/docs/fonts/font-estedad/) | A Persian-made Arabic sans whose letters keep an even, open flow. |
| [Exo 2](https://glowyx-ui.com/docs/fonts/font-exo-2/) | A technical, slightly squared sans with an italic drawn for each weight. |
| [Familjen Grotesk](https://glowyx-ui.com/docs/fonts/font-familjen-grotesk/) | A Stockholm grotesque with notches that keep small text clear. |
| [Faustina](https://glowyx-ui.com/docs/fonts/font-faustina/) | A news serif with firm serifs and a tall x-height, for articles and books. |
| [Figtree](https://glowyx-ui.com/docs/fonts/font-figtree/) | A simple, cheerful sans in a small file, for apps and start pages. |
| [Fira Code](https://glowyx-ui.com/docs/fonts/font-fira-code/) | A code font that joins arrows and comparisons into single signs. |
| [Fira Mono](https://glowyx-ui.com/docs/fonts/font-fira-mono/) | The code font of Mozilla's Fira family, before ligatures were added to it. |
| [Fira Sans](https://glowyx-ui.com/docs/fonts/font-fira-sans/) | A humanist sans first drawn for Mozilla's phones, legible on weak screens. |
| [Fjalla One](https://glowyx-ui.com/docs/fonts/font-fjalla-one/) | A narrow gothic with a little contrast, adjusted for the grid of a screen. |
| [Flow Circular](https://glowyx-ui.com/docs/fonts/font-flow-circular/) | Every word becomes a rounded bar, for sketches of a page without its text. |
| [Forum](https://glowyx-ui.com/docs/fonts/font-forum/) | Roman capitals and light small letters, in the proportions of inscriptions. |
| [Frank Ruhl Libre](https://glowyx-ui.com/docs/fonts/font-frank-ruhl-libre/) | The classic face of Hebrew books and newspapers, now in many weights. |
| [Fraunces](https://glowyx-ui.com/docs/fonts/font-fraunces/) | A soft old-style serif whose quirks you can turn up or down. |
| [Fredoka](https://glowyx-ui.com/docs/fonts/font-fredoka/) | Big, round, cheerful letters for children's sites, with Hebrew too. |
| [Friendly Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-friendly/) | Rounded Nunito for titles and text, for learning, families and health. |
| [Funnel Display](https://glowyx-ui.com/docs/fonts/font-funnel-display/) | Funnel Sans with parts of its stems shifted aside, for restless headlines. |
| [Funnel Sans](https://glowyx-ui.com/docs/fonts/font-funnel-sans/) | A text sans whose corners alternate between square and round. |
| [Gabarito](https://glowyx-ui.com/docs/fonts/font-gabarito/) | A cheerful geometric sans made for a Brazilian exam-training site. |
| [Gaegu](https://glowyx-ui.com/docs/fonts/font-gaegu/) | A child-like Korean handwriting, loose and round, in regular and bold. |
| [Galada](https://glowyx-ui.com/docs/fonts/font-galada/) | The brush script Lobster, continued in Bengali letters. |
| [Gallery Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-gallery/) | Wide Syne titles with calm Work Sans text, for portfolios and culture. |
| [Gayathri](https://glowyx-ui.com/docs/fonts/font-gayathri/) | A gentle Malayalam display sans, wide and thin-lined. |
| [Geist](https://glowyx-ui.com/docs/fonts/font-geist/) | A crisp, even sans for developer sites, with a code font to match. |
| [Geist Mono](https://glowyx-ui.com/docs/fonts/font-geist-mono/) | A precise fixed-width partner to Geist, for code, figures and small labels. |
| [Gelasio](https://glowyx-ui.com/docs/fonts/font-gelasio/) | A French transitional serif with the exact widths of Georgia. |
| [Gentium Plus](https://glowyx-ui.com/docs/fonts/font-gentium-plus/) | A serif for nearly every language in Latin, Greek or Cyrillic letters. |
| [Geologica](https://glowyx-ui.com/docs/fonts/font-geologica/) | A wide, open sans whose terminals can be set sharper or slanted by axes. |
| [GFS Didot](https://glowyx-ui.com/docs/fonts/font-gfs-didot/) | Didot's Greek of 1805, still the usual look of a printed Greek book. |
| [Gloock](https://glowyx-ui.com/docs/fonts/font-gloock/) | A newspaper headline serif with heavy stems and thin joints. |
| [Gloria Hallelujah](https://glowyx-ui.com/docs/fonts/font-gloria-hallelujah/) | A wide, comic-like student hand that works well in capitals. |
| [Gluten](https://glowyx-ui.com/docs/fonts/font-gluten/) | Round dough-like letters that lean left or right along an axis. |
| [Gochi Hand](https://glowyx-ui.com/docs/fonts/font-gochi-hand/) | A teenager's thick, rounded felt-pen writing. |
| [Golos Text](https://glowyx-ui.com/docs/fonts/font-golos-text/) | A closed, even sans commissioned for Russian state and social services. |
| [Google Sans Code](https://glowyx-ui.com/docs/fonts/font-google-sans-code/) | Google's code font, round like its sans, with braces that stand clearly apart. |
| [Google Sans Flex](https://glowyx-ui.com/docs/fonts/font-google-sans-flex/) | Google's sans, with axes for width, slant, roundness and size. |
| [Gothic A1](https://glowyx-ui.com/docs/fonts/font-gothic-a1/) | A neutral Korean gothic in several weights, with an even Latin beside it. |
| [Gowun Batang](https://glowyx-ui.com/docs/fonts/font-gowun-batang/) | A Korean text serif after neat pencil writing, light on the page. |
| [Gowun Dodum](https://glowyx-ui.com/docs/fonts/font-gowun-dodum/) | A gentle Korean sans with a trace of the hand, in one weight. |
| [Great Vibes](https://glowyx-ui.com/docs/fonts/font-great-vibes/) | A flowing formal script with large capitals, for weddings and certificates. |
| [Grenze Gotisch](https://glowyx-ui.com/docs/fonts/font-grenze-gotisch/) | A blackletter crossed with a roman, readable and in nine weights. |
| [Gulzar](https://glowyx-ui.com/docs/fonts/font-gulzar/) | A nastaliq for Urdu made to be read on screens, with a Latin to match. |
| [Hachi Maru Pop](https://glowyx-ui.com/docs/fonts/font-hachi-maru-pop/) | The round, cute handwriting of Japanese schoolgirls around 1980. |
| [Hahmlet](https://glowyx-ui.com/docs/fonts/font-hahmlet/) | A sharp Korean serif after a 1940s film poster of Hamlet. |
| [Handbook Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-handbook/) | Merriweather titles over the sans that was drawn to go with them. |
| [Handjet](https://glowyx-ui.com/docs/fonts/font-handjet/) | Letters printed dot by dot, in any of 23 dot shapes and six alphabets. |
| [Handset Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-handset/) | Fira was made for the small screens of phones, and its code font keeps the look. |
| [Hanken Grotesk](https://glowyx-ui.com/docs/fonts/font-hanken-grotesk/) | A quiet sans in the classic manner, for agencies and portfolios. |
| [Hanuman](https://glowyx-ui.com/docs/fonts/font-hanuman/) | A Khmer text face made to stand beside a Latin serif, in nine weights. |
| [Hebrew Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-hebrew/) | Source Sans with Assistant, the Hebrew that was drawn around it. |
| [Heebo](https://glowyx-ui.com/docs/fonts/font-heebo/) | Roboto's Latin with Hebrew letters to match, for apps in both. |
| [Hepta Slab](https://glowyx-ui.com/docs/fonts/font-hepta-slab/) | A 19th-century antique slab, from hairline to very heavy. |
| [Hind](https://glowyx-ui.com/docs/fonts/font-hind/) | A clear Devanagari sans made for app controls, open and evenly dark. |
| [Hind Guntur](https://glowyx-ui.com/docs/fonts/font-hind-guntur/) | The Telugu member of the Hind family, for controls and short texts. |
| [Hind Madurai](https://glowyx-ui.com/docs/fonts/font-hind-madurai/) | The Tamil member of the Hind family, for controls and short texts. |
| [Hind Mysuru](https://glowyx-ui.com/docs/fonts/font-hind-mysuru/) | The Kannada member of the Hind family, for controls and short texts. |
| [Hind Siliguri](https://glowyx-ui.com/docs/fonts/font-hind-siliguri/) | The Bengali member of the Hind family, for controls and short texts. |
| [Hind Vadodara](https://glowyx-ui.com/docs/fonts/font-hind-vadodara/) | The Gujarati member of the Hind family, for controls and short texts. |
| [Hindi Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-hindi/) | Merriweather with Martel, a Devanagari with Merriweather for its Latin. |
| [Homemade Apple](https://glowyx-ui.com/docs/fonts/font-homemade-apple/) | An old-fashioned joined pen hand, slanting and slightly shaky. |
| [Hong Kong Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-hong-kong/) | Source Sans with Chiron Hei, a Hong Kong cut of the Chinese made to go with it. |
| [Honk](https://glowyx-ui.com/docs/fonts/font-honk/) | The painted letters of Indian trucks, with their colours in the font. |
| [Host Grotesk](https://glowyx-ui.com/docs/fonts/font-host-grotesk/) | A sans whose words keep their width when they turn bold. |
| [Huninn](https://glowyx-ui.com/docs/fonts/font-huninn/) | A round-ended Chinese sans cut for Taiwan, with its phonetic signs. |
| [Ibarra Real Nova](https://glowyx-ui.com/docs/fonts/font-ibarra-real-nova/) | A revival of the type of a famous Don Quixote, printed in Madrid in 1780. |
| [IBM Plex Mono](https://glowyx-ui.com/docs/fonts/font-ibm-plex-mono/) | A code font with typewriter details and an italic of its own. |
| [IBM Plex Sans](https://glowyx-ui.com/docs/fonts/font-ibm-plex-sans/) | An engineered sans with squared details, for enterprise tools and technical writing. |
| [IBM Plex Sans Arabic](https://glowyx-ui.com/docs/fonts/font-ibm-plex-sans-arabic/) | The Arabic companion to IBM Plex Sans, for tools in two languages. |
| [IBM Plex Sans Thai Looped](https://glowyx-ui.com/docs/fonts/font-ibm-plex-sans-thai-looped/) | Plex for Thai with full loops, the form that long texts are read in. |
| [IBM Plex Serif](https://glowyx-ui.com/docs/fonts/font-ibm-plex-serif/) | A serif with an engineer's squared details, for reports and long documentation. |
| [IM Fell English](https://glowyx-ui.com/docs/fonts/font-im-fell-english/) | A 17th-century Oxford type, with the ink spread of its printed pages kept. |
| [Imbue](https://glowyx-ui.com/docs/fonts/font-imbue/) | A tall, condensed didone whose hairlines thin out as it grows. |
| [Inclusive Sans](https://glowyx-ui.com/docs/fonts/font-inclusive-sans/) | A sans with a slashed zero and distinct letter pairs, for readable text. |
| [Inconsolata](https://glowyx-ui.com/docs/fonts/font-inconsolata/) | A slim, clear code font that sets from half to double its normal width. |
| [Indie Flower](https://glowyx-ui.com/docs/fonts/font-indie-flower/) | A round, carefree hand with bubbly edges, for diaries and craft shops. |
| [Inria Serif](https://glowyx-ui.com/docs/fonts/font-inria-serif/) | A French research institute's serif, geometric in its curves, sharp in its cuts. |
| [Instrument Sans](https://glowyx-ui.com/docs/fonts/font-instrument-sans/) | A sharp, slightly playful sans that can also be set narrow. |
| [Instrument Serif](https://glowyx-ui.com/docs/fonts/font-instrument-serif/) | A narrow display serif in one weight, for large headlines on launch pages. |
| [Intel One Mono](https://glowyx-ui.com/docs/fonts/font-intel-one-mono/) | A code font drawn with and for developers who see poorly. |
| [Inter](https://glowyx-ui.com/docs/fonts/font-inter/) | A neutral sans drawn for screens, clear in dense tables and small labels. |
| [Invitation Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-invitation/) | A slanting roundhand over Garamond, as on a printed wedding card. |
| [Italiana](https://glowyx-ui.com/docs/fonts/font-italiana/) | A thin, calligraphic roman with drawn-out joints, for magazine titles. |
| [Itim](https://glowyx-ui.com/docs/fonts/font-itim/) | A round, casual Thai pen hand with loops, in one weight. |
| [Jacquard 24](https://glowyx-ui.com/docs/fonts/font-jacquard-24/) | A pixel blackletter after a Berlin needlepoint alphabet of about 1880. |
| [Japanese Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-japanese/) | Garamond and a mincho after an old Tokyo foundry: metal type on both sides. |
| [Jersey 10](https://glowyx-ui.com/docs/fonts/font-jersey-10/) | A sporty pixel face that can be knitted, ten stitches to a capital. |
| [JetBrains Mono](https://glowyx-ui.com/docs/fonts/font-jetbrains-mono/) | A code font with tall small letters, so code stays legible at small sizes. |
| [Josefin Sans](https://glowyx-ui.com/docs/fonts/font-josefin-sans/) | A 1920s geometric sans with low small letters, for menus and invitations. |
| [Josefin Slab](https://glowyx-ui.com/docs/fonts/font-josefin-slab/) | The slab sister of Josefin Sans, after the geometric type of the 1930s. |
| [Jost](https://glowyx-ui.com/docs/fonts/font-jost/) | A geometric sans after the German ones of the 1920s, close to Futura. |
| [Jua](https://glowyx-ui.com/docs/fonts/font-jua/) | A thick, round Korean face like old painted shop signs. |
| [Julius Sans One](https://glowyx-ui.com/docs/fonts/font-julius-sans-one/) | Thin, wide capitals with flared ends and a sweeping Q. |
| [K2D](https://glowyx-ui.com/docs/fonts/font-k2d/) | A modern Thai with traditional loops, neat in apps and short articles. |
| [Kaisei Opti](https://glowyx-ui.com/docs/fonts/font-kaisei-opti/) | A breezy Japanese display mincho with soft, swelling strokes. |
| [Kalam](https://glowyx-ui.com/docs/fonts/font-kalam/) | A pen hand for notes and comics in English and Hindi. |
| [Kalnia](https://glowyx-ui.com/docs/fonts/font-kalnia/) | A wide Victorian serif with thin joints and ball-shaped endings. |
| [Kanit](https://glowyx-ui.com/docs/fonts/font-kanit/) | A square, modern Thai face without loops, for shops, sport and brands. |
| [Kantumruy Pro](https://glowyx-ui.com/docs/fonts/font-kantumruy-pro/) | A modern Khmer sans, seen on many Cambodian brands. |
| [Karantina](https://glowyx-ui.com/docs/fonts/font-karantina/) | A narrow, angular Hebrew poster face drawn during a lockdown. |
| [Karla](https://glowyx-ui.com/docs/fonts/font-karla/) | A grotesque with a few odd corners, plain in text and lively in headings. |
| [Karma](https://glowyx-ui.com/docs/fonts/font-karma/) | A sturdy slab-like serif for reading Hindi and English on a screen. |
| [Kaushan Script](https://glowyx-ui.com/docs/fonts/font-kaushan-script/) | An energetic brush script with rough edges left as they were. |
| [Kavivanar](https://glowyx-ui.com/docs/fonts/font-kavivanar/) | A slanting Tamil handwriting, a little bold, with a Latin to match. |
| [Klee One](https://glowyx-ui.com/docs/fonts/font-klee-one/) | A pencil-like Japanese textbook hand, calm enough for whole pages. |
| [Kode Mono](https://glowyx-ui.com/docs/fonts/font-kode-mono/) | An angular code font whose corners can be rounded along an axis. |
| [Korean Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-korean/) | Two neutral faces, Inter and Gothic A1, and code that keeps Hangul in columns. |
| [Kosugi Maru](https://glowyx-ui.com/docs/fonts/font-kosugi-maru/) | A round Japanese gothic first made for Android, with Latin of half width. |
| [Koulen](https://glowyx-ui.com/docs/fonts/font-koulen/) | Tall, bold Khmer headline letters, with Latin capitals to match. |
| [Kumbh Sans](https://glowyx-ui.com/docs/fonts/font-kumbh-sans/) | A geometric sans whose small letters stand two thirds as high as its capitals. |
| [Lalezar](https://glowyx-ui.com/docs/fonts/font-lalezar/) | The fat lettering of Iranian film posters of the 1960s and 1970s. |
| [Lateef](https://glowyx-ui.com/docs/fonts/font-lateef/) | A light, sloping Arabic for Sindhi and other languages of South Asia. |
| [Lato](https://glowyx-ui.com/docs/fonts/font-lato/) | A warm sans with half-round details that still looks serious in a report. |
| [Launch Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-launch/) | A narrow serif headline over its sister sans, for landing pages. |
| [League Gothic](https://glowyx-ui.com/docs/fonts/font-league-gothic/) | A revival of Alternate Gothic of 1903, narrow, dark and tightly set. |
| [League Spartan](https://glowyx-ui.com/docs/fonts/font-league-spartan/) | A bold, tightly set geometric sans after American type of the early 20th century. |
| [Letterpress Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-letterpress/) | Caslon in two cuts, as printers had it: a fine one for titles, a firm one for text. |
| [Lexend](https://glowyx-ui.com/docs/fonts/font-lexend/) | A widely spaced sans designed to make short texts easier to read. |
| [Libertinus Serif](https://glowyx-ui.com/docs/fonts/font-libertinus-serif/) | The heir of Linux Libertine, for papers that would else be set in Times. |
| [Libre Baskerville](https://glowyx-ui.com/docs/fonts/font-libre-baskerville/) | A wide Baskerville made for body text, for law, universities and letters. |
| [Libre Bodoni](https://glowyx-ui.com/docs/fonts/font-libre-bodoni/) | The American Bodoni of the early 1900s, sturdy enough for short texts. |
| [Libre Caslon Display](https://glowyx-ui.com/docs/fonts/font-libre-caslon-display/) | Caslon cut fine for headlines, too thin for text below 40 px. |
| [Libre Caslon Text](https://glowyx-ui.com/docs/fonts/font-libre-caslon-text/) | Caslon tuned for body text at 16 px, with a high x-height. |
| [Libre Franklin](https://glowyx-ui.com/docs/fonts/font-libre-franklin/) | A free reading of Franklin Gothic, the American news sans of 1912. |
| [Lilex](https://glowyx-ui.com/docs/fonts/font-lilex/) | IBM Plex Mono with ligatures, Greek and an axis for its weight. |
| [Lilita One](https://glowyx-ui.com/docs/fonts/font-lilita-one/) | A fat, slightly narrow face with soft edges, known from mobile games. |
| [Limelight](https://glowyx-ui.com/docs/fonts/font-limelight/) | Theatre-poster letters in the style of the 1920s, for cinemas and bars. |
| [LINE Seed JP](https://glowyx-ui.com/docs/fonts/font-line-seed-jp/) | The round, geometric sans of a Japanese messenger, for labels and titles. |
| [Literary Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-literary/) | Alegreya and its sans share one calligraphic rhythm, made for reading books. |
| [Literata](https://glowyx-ui.com/docs/fonts/font-literata/) | A book serif drawn for e-readers, with Greek and Cyrillic as well as Latin. |
| [Lobster](https://glowyx-ui.com/docs/fonts/font-lobster/) | A bold brush script whose letters change shape to join their neighbours. |
| [Long Cang](https://glowyx-ui.com/docs/fonts/font-long-cang/) | A quick, dry-brush Chinese hand by a living calligrapher. |
| [Lora](https://glowyx-ui.com/docs/fonts/font-lora/) | A serif with brushed curves and moderate contrast, for stories and blogs. |
| [Luckiest Guy](https://glowyx-ui.com/docs/fonts/font-luckiest-guy/) | Heavy, bouncing capitals after hand-lettered adverts of the 1950s. |
| [LXGW Marker Gothic](https://glowyx-ui.com/docs/fonts/font-lxgw-marker-gothic/) | A felt-pen Chinese after a Japanese original, square and cheerful. |
| [LXGW WenKai TC](https://glowyx-ui.com/docs/fonts/font-lxgw-wenkai-tc/) | A gentle, brush-like kai face for poems and learning in traditional Chinese. |
| [M PLUS 1 Code](https://glowyx-ui.com/docs/fonts/font-m-plus-1-code/) | A code font whose Japanese signs are exactly twice as wide as its Latin ones. |
| [M PLUS 1p](https://glowyx-ui.com/docs/fonts/font-m-plus-1p/) | A plain, modern Japanese gothic with an open Latin, in several weights. |
| [Ma Shan Zheng](https://glowyx-ui.com/docs/fonts/font-ma-shan-zheng/) | A heavy Chinese brush hand, as on the couplets beside a front door. |
| [Major Mono Display](https://glowyx-ui.com/docs/fonts/font-major-mono-display/) | Small letters as thin capitals, capitals as constructivist signs, all of one width. |
| [Mali](https://glowyx-ui.com/docs/fonts/font-mali/) | A schoolchild's Thai handwriting, round and carefree, in several weights. |
| [Mandali](https://glowyx-ui.com/docs/fonts/font-mandali/) | A round Telugu text face for news, rich in joined consonants. |
| [Manjari](https://glowyx-ui.com/docs/fonts/font-manjari/) | A Malayalam built of smooth curves with round ends, for text and titles. |
| [Manrope](https://glowyx-ui.com/docs/fonts/font-manrope/) | A sans between geometric and classic, with clear figures for finance and dashboards. |
| [Many Languages Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-many-languages/) | Noto for text and code, ready to grow by a font for each script. |
| [Marcellus](https://glowyx-ui.com/docs/fonts/font-marcellus/) | A flared roman after stone inscriptions, less formal than plain capitals. |
| [Marck Script](https://glowyx-ui.com/docs/fonts/font-marck-script/) | A felt-pen script with unjoined letters, in Latin and Cyrillic. |
| [Marhey](https://glowyx-ui.com/docs/fonts/font-marhey/) | A bouncy hand-lettered Arabic with thick and thin strokes. |
| [Markazi Text](https://glowyx-ui.com/docs/fonts/font-markazi-text/) | A compact Arabic text face for Persian and Arabic news in narrow columns. |
| [Martel](https://glowyx-ui.com/docs/fonts/font-martel/) | A Devanagari text serif with strong contrast, for books and long articles. |
| [Martian Mono](https://glowyx-ui.com/docs/fonts/font-martian-mono/) | A wide, sturdy code font that you can also set narrower. |
| [Maven Pro](https://glowyx-ui.com/docs/fonts/font-maven-pro/) | A sans with softly bent strokes and generous space between its letters. |
| [Menbere](https://glowyx-ui.com/docs/fonts/font-menbere/) | A lively Ethiopic sans by an Ethiopian designer, with a matching Latin. |
| [Merienda](https://glowyx-ui.com/docs/fonts/font-merienda/) | A soft, slightly narrow brush script in seven weights. |
| [Merriweather](https://glowyx-ui.com/docs/fonts/font-merriweather/) | A sturdy serif with open letters, for long articles on screens. |
| [Merriweather Sans](https://glowyx-ui.com/docs/fonts/font-merriweather-sans/) | The low-contrast partner of Merriweather, slightly narrow and strong in small text. |
| [Metal Mania](https://glowyx-ui.com/docs/fonts/font-metal-mania/) | The spiked capitals of heavy-metal record sleeves. |
| [Michroma](https://glowyx-ui.com/docs/fonts/font-michroma/) | The rounded square of 1960s science fiction, very wide and light. |
| [Micro 5](https://glowyx-ui.com/docs/fonts/font-micro-5/) | A five-stitch alphabet for knitters, about as small as letters can get. |
| [Miriam Libre](https://glowyx-ui.com/docs/fonts/font-miriam-libre/) | A Hebrew sans of even strokes, after the Miriam type of 1908. |
| [Mitr](https://glowyx-ui.com/docs/fonts/font-mitr/) | A broad, rounded Thai whose name means friend, dark even in regular. |
| [Modak](https://glowyx-ui.com/docs/fonts/font-modak/) | Devanagari as plump as the sweet it is named after, with thin gaps inside. |
| [Mogra](https://glowyx-ui.com/docs/fonts/font-mogra/) | Heavy marker letters for Gujarati, with a swinging stroke at the end. |
| [Mona Sans](https://glowyx-ui.com/docs/fonts/font-mona-sans/) | GitHub's sans, which stretches from narrow to wide for confident headlines. |
| [Monoton](https://glowyx-ui.com/docs/fonts/font-monoton/) | Three parallel lines for each stroke, like metal type of the 1930s. |
| [Montagu Slab](https://glowyx-ui.com/docs/fonts/font-montagu-slab/) | A 19th-century display slab whose contrast grows with its size. |
| [Montserrat](https://glowyx-ui.com/docs/fonts/font-montserrat/) | A wide sans modelled on old signs in Buenos Aires, for headings and navigation. |
| [Moul](https://glowyx-ui.com/docs/fonts/font-moul/) | The ornate Khmer style of temples, school signs and book covers. |
| [Mountains of Christmas](https://glowyx-ui.com/docs/fonts/font-mountains-of-christmas/) | Curly, hand-drawn serifs with a wobble, for the weeks before Christmas. |
| [Mozilla Text](https://glowyx-ui.com/docs/fonts/font-mozilla-text/) | Mozilla's text sans, whose letters take the same room in every weight. |
| [Mr Dafoe](https://glowyx-ui.com/docs/fonts/font-mr-dafoe/) | A fast, heavy brush signature that leans hard to the right. |
| [Mukta](https://glowyx-ui.com/docs/fonts/font-mukta/) | A friendly sans for Hindi, Marathi and Nepali, with open signs. |
| [Mukta Mahee](https://glowyx-ui.com/docs/fonts/font-mukta-mahee/) | Mukta for Gurmukhi: an even sans for Punjabi text and controls. |
| [Mulish](https://glowyx-ui.com/docs/fonts/font-mulish/) | A spare sans whose a has one storey and whose curves are nearly round. |
| [MuseoModerno](https://glowyx-ui.com/docs/fonts/font-museomoderno/) | The Buenos Aires museum of modern art's face, with looping G and J. |
| [Nabla](https://glowyx-ui.com/docs/fonts/font-nabla/) | Letters of golden blocks seen from a corner, with their colours in the font. |
| [Nanum Gothic](https://glowyx-ui.com/docs/fonts/font-nanum-gothic/) | A soft Korean gothic in wide use, for text and simple headings. |
| [Nanum Gothic Coding](https://glowyx-ui.com/docs/fonts/font-nanum-gothic-coding/) | A code font in which Hangul and Latin letters line up in columns. |
| [Nanum Myeongjo](https://glowyx-ui.com/docs/fonts/font-nanum-myeongjo/) | A Korean serif with brush-like endings, for articles and books. |
| [Nanum Pen Script](https://glowyx-ui.com/docs/fonts/font-nanum-pen-script/) | A quick Korean ballpoint hand, for notes and captions. |
| [National Park](https://glowyx-ui.com/docs/fonts/font-national-park/) | Letters after the routed wooden signs of America's national parks. |
| [Neucha](https://glowyx-ui.com/docs/fonts/font-neucha/) | A quick Cyrillic and Latin hand, narrow and easy to read. |
| [Newsreader](https://glowyx-ui.com/docs/fonts/font-newsreader/) | A text serif drawn for news, essays and newsletters read on screens. |
| [Newsroom Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-newsroom/) | Firm sans headlines over a reading serif, for news and long articles. |
| [Noticia Text](https://glowyx-ui.com/docs/fonts/font-noticia-text/) | A sturdy news serif with large letters, made for reading on phones. |
| [Noto Kufi Arabic](https://glowyx-ui.com/docs/fonts/font-noto-kufi-arabic/) | An angular kufi for headings, menus and buttons in Arabic. |
| [Noto Naskh Arabic](https://glowyx-ui.com/docs/fonts/font-noto-naskh-arabic/) | Arabic in the traditional naskh style, for articles and longer texts. |
| [Noto Nastaliq Urdu](https://glowyx-ui.com/docs/fonts/font-noto-nastaliq-urdu/) | Urdu in its hanging, sloping nastaliq hand; give its lines plenty of height. |
| [Noto Rashi Hebrew](https://glowyx-ui.com/docs/fonts/font-noto-rashi-hebrew/) | The half-cursive Hebrew in which commentaries are printed round a text. |
| [Noto Sans](https://glowyx-ui.com/docs/fonts/font-noto-sans/) | An even sans for sites in many languages, with a sister font for most scripts. |
| [Noto Sans Adlam](https://glowyx-ui.com/docs/fonts/font-noto-sans-adlam/) | Joined letters for Adlam, the young alphabet of the Fulani. |
| [Noto Sans Arabic](https://glowyx-ui.com/docs/fonts/font-noto-sans-arabic/) | A sans for interfaces in Arabic, Persian, Urdu, Pashto and Kurdish. |
| [Noto Sans Armenian](https://glowyx-ui.com/docs/fonts/font-noto-sans-armenian/) | A sans for Armenian, large and small letters, in nine weights. |
| [Noto Sans Bengali](https://glowyx-ui.com/docs/fonts/font-noto-sans-bengali/) | A sans that serves both Bengali and Assamese, for apps and forms. |
| [Noto Sans Canadian Aboriginal](https://glowyx-ui.com/docs/fonts/font-noto-sans-canadian-aboriginal/) | A sans for the syllabics of Canada's first languages, in nine weights. |
| [Noto Sans Cherokee](https://glowyx-ui.com/docs/fonts/font-noto-sans-cherokee/) | A sans for Sequoyah's Cherokee syllabary, large and small letters. |
| [Noto Sans Devanagari](https://glowyx-ui.com/docs/fonts/font-noto-sans-devanagari/) | A sans for interfaces in Hindi, Marathi, Nepali and Sanskrit. |
| [Noto Sans Ethiopic](https://glowyx-ui.com/docs/fonts/font-noto-sans-ethiopic/) | A sans for the Ethiopic script, as Amharic and Tigrinya use it. |
| [Noto Sans Georgian](https://glowyx-ui.com/docs/fonts/font-noto-sans-georgian/) | A sans for Georgian, from body text to heavy titles. |
| [Noto Sans Gujarati](https://glowyx-ui.com/docs/fonts/font-noto-sans-gujarati/) | An even sans for Gujarati, in apps, shops and forms. |
| [Noto Sans Gurmukhi](https://glowyx-ui.com/docs/fonts/font-noto-sans-gurmukhi/) | A sans for Punjabi as India writes it, in Gurmukhi letters. |
| [Noto Sans Hebrew](https://glowyx-ui.com/docs/fonts/font-noto-sans-hebrew/) | A plain Hebrew sans for apps, in every weight from thin to black. |
| [Noto Sans Javanese](https://glowyx-ui.com/docs/fonts/font-noto-sans-javanese/) | A plain cut of the Javanese script, whose letters stack above and below. |
| [Noto Sans JP](https://glowyx-ui.com/docs/fonts/font-noto-sans-jp/) | A plain Japanese gothic for interfaces, from thin to black. |
| [Noto Sans Kannada](https://glowyx-ui.com/docs/fonts/font-noto-sans-kannada/) | A sans for Kannada text and controls, normal or narrow. |
| [Noto Sans Khmer](https://glowyx-ui.com/docs/fonts/font-noto-sans-khmer/) | A sans for Khmer, the script of Cambodia, for controls and running text. |
| [Noto Sans KR](https://glowyx-ui.com/docs/fonts/font-noto-sans-kr/) | An even Korean gothic for apps, forms and labels. |
| [Noto Sans Lao](https://glowyx-ui.com/docs/fonts/font-noto-sans-lao/) | A sans for Lao interfaces that matches the Noto one for Thai. |
| [Noto Sans Malayalam](https://glowyx-ui.com/docs/fonts/font-noto-sans-malayalam/) | A sans for the rounded letters of Malayalam, for interfaces and labels. |
| [Noto Sans Meetei Mayek](https://glowyx-ui.com/docs/fonts/font-noto-sans-meetei-mayek/) | A sans for the script of Manipuri, revived in India's schools. |
| [Noto Sans Mono](https://glowyx-ui.com/docs/fonts/font-noto-sans-mono/) | A plain code font that also covers Greek, Cyrillic and Vietnamese. |
| [Noto Sans Myanmar](https://glowyx-ui.com/docs/fonts/font-noto-sans-myanmar/) | A Unicode sans for Burmese, for apps and sites in Myanmar. |
| [Noto Sans Oriya](https://glowyx-ui.com/docs/fonts/font-noto-sans-oriya/) | A sans for Odia, the script that Unicode calls Oriya. |
| [Noto Sans SC](https://glowyx-ui.com/docs/fonts/font-noto-sans-sc/) | A plain sans for interfaces in simplified Chinese. |
| [Noto Sans Sinhala](https://glowyx-ui.com/docs/fonts/font-noto-sans-sinhala/) | A sans for Sinhala, to stand beside Tamil and English in Sri Lanka. |
| [Noto Sans Syriac](https://glowyx-ui.com/docs/fonts/font-noto-sans-syriac/) | The old Estrangela form of Syriac, without contrast, in nine weights. |
| [Noto Sans Tamil](https://glowyx-ui.com/docs/fonts/font-noto-sans-tamil/) | An even sans for Tamil, for apps in India, Sri Lanka and Singapore. |
| [Noto Sans TC](https://glowyx-ui.com/docs/fonts/font-noto-sans-tc/) | A plain sans for interfaces in traditional Chinese, in the forms used in Taiwan. |
| [Noto Sans Telugu](https://glowyx-ui.com/docs/fonts/font-noto-sans-telugu/) | A sans for Telugu interfaces, from light labels to black headlines. |
| [Noto Sans Thaana](https://glowyx-ui.com/docs/fonts/font-noto-sans-thaana/) | A sans for Dhivehi, the language of the Maldives, written from the right. |
| [Noto Sans Thai](https://glowyx-ui.com/docs/fonts/font-noto-sans-thai/) | A Thai sans without loops, for menus, buttons and forms. |
| [Noto Sans Tifinagh](https://glowyx-ui.com/docs/fonts/font-noto-sans-tifinagh/) | A sans for Tifinagh, the letters of Amazigh in Morocco and the Sahara. |
| [Noto Serif](https://glowyx-ui.com/docs/fonts/font-noto-serif/) | The serif beside Noto Sans, for reading in Latin, Greek and Cyrillic. |
| [Noto Serif Armenian](https://glowyx-ui.com/docs/fonts/font-noto-serif-armenian/) | An Armenian serif for reading, in nine weights, normal or condensed. |
| [Noto Serif Bengali](https://glowyx-ui.com/docs/fonts/font-noto-serif-bengali/) | A Bengali text serif from thin to black, normal or condensed. |
| [Noto Serif Devanagari](https://glowyx-ui.com/docs/fonts/font-noto-serif-devanagari/) | A Devanagari serif in nine weights, normal or condensed. |
| [Noto Serif Display](https://glowyx-ui.com/docs/fonts/font-noto-serif-display/) | A high-contrast Noto for big titles in Latin, Greek and Cyrillic. |
| [Noto Serif Ethiopic](https://glowyx-ui.com/docs/fonts/font-noto-serif-ethiopic/) | An Ethiopic serif in nine weights, normal or condensed. |
| [Noto Serif Georgian](https://glowyx-ui.com/docs/fonts/font-noto-serif-georgian/) | A Georgian serif with contrast, in nine weights, normal or condensed. |
| [Noto Serif Gujarati](https://glowyx-ui.com/docs/fonts/font-noto-serif-gujarati/) | A Gujarati text serif in nine weights, for articles and headings. |
| [Noto Serif Gurmukhi](https://glowyx-ui.com/docs/fonts/font-noto-serif-gurmukhi/) | A Gurmukhi serif in nine weights, for Punjabi articles and titles. |
| [Noto Serif Hebrew](https://glowyx-ui.com/docs/fonts/font-noto-serif-hebrew/) | A Hebrew text serif in nine weights, normal or condensed. |
| [Noto Serif JP](https://glowyx-ui.com/docs/fonts/font-noto-serif-jp/) | A Japanese mincho for articles, books and quiet titles. |
| [Noto Serif Kannada](https://glowyx-ui.com/docs/fonts/font-noto-serif-kannada/) | A Kannada text serif in nine weights, for articles and headings. |
| [Noto Serif Khmer](https://glowyx-ui.com/docs/fonts/font-noto-serif-khmer/) | A Khmer serif with contrast, in nine weights, normal or condensed. |
| [Noto Serif KR](https://glowyx-ui.com/docs/fonts/font-noto-serif-kr/) | A Korean myeongjo for books, articles and quiet titles. |
| [Noto Serif Lao](https://glowyx-ui.com/docs/fonts/font-noto-serif-lao/) | A Lao serif in nine weights, normal or condensed. |
| [Noto Serif Malayalam](https://glowyx-ui.com/docs/fonts/font-noto-serif-malayalam/) | A Malayalam text serif in nine weights, for articles and headings. |
| [Noto Serif Oriya](https://glowyx-ui.com/docs/fonts/font-noto-serif-oriya/) | An Odia text serif from regular to bold, for articles and books. |
| [Noto Serif SC](https://glowyx-ui.com/docs/fonts/font-noto-serif-sc/) | A Songti serif for long reading in simplified Chinese. |
| [Noto Serif Sinhala](https://glowyx-ui.com/docs/fonts/font-noto-serif-sinhala/) | A Sinhala text serif in nine weights, normal or condensed. |
| [Noto Serif Tamil](https://glowyx-ui.com/docs/fonts/font-noto-serif-tamil/) | A Tamil text serif with a slanted style as well, in nine weights. |
| [Noto Serif TC](https://glowyx-ui.com/docs/fonts/font-noto-serif-tc/) | A Mingti serif for books and articles in traditional Chinese. |
| [Noto Serif Telugu](https://glowyx-ui.com/docs/fonts/font-noto-serif-telugu/) | A Telugu text serif in nine weights, for articles and headings. |
| [Noto Serif Thai](https://glowyx-ui.com/docs/fonts/font-noto-serif-thai/) | A Thai serif in nine weights, normal or condensed. |
| [Noto Serif Tibetan](https://glowyx-ui.com/docs/fonts/font-noto-serif-tibetan/) | The headed Tibetan of printed books, in nine weights. |
| [Nunito](https://glowyx-ui.com/docs/fonts/font-nunito/) | A soft sans with rounded ends, for learning, health and families. |
| [Nunito Sans](https://glowyx-ui.com/docs/fonts/font-nunito-sans/) | The plain-ended sister of Nunito, for longer texts under its rounded titles. |
| [Nuosu SIL](https://glowyx-ui.com/docs/fonts/font-nuosu-sil/) | The Yi syllabary of Sichuan, over a thousand signs of even line. |
| [Old Standard TT](https://glowyx-ui.com/docs/fonts/font-old-standard-tt/) | The modern serif of textbooks from around 1900, thin strokes and all. |
| [Oleo Script](https://glowyx-ui.com/docs/fonts/font-oleo-script/) | A bold unconnected script that stays readable on a package. |
| [Onest](https://glowyx-ui.com/docs/fonts/font-onest/) | A sans that treats Latin and Cyrillic as equals, for interfaces and texts. |
| [Open Sans](https://glowyx-ui.com/docs/fonts/font-open-sans/) | An open, friendly sans for body text, services and emails. |
| [Orbit Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-orbit/) | Wide Michroma over narrow Titillium: both round off a square, not a circle. |
| [Orbitron](https://glowyx-ui.com/docs/fonts/font-orbitron/) | Squared, futuristic letters for games, clocks and control rooms. |
| [Oswald](https://glowyx-ui.com/docs/fonts/font-oswald/) | A narrow gothic in several weights, for news headlines and tight columns. |
| [Outfit](https://glowyx-ui.com/docs/fonts/font-outfit/) | A geometric sans with a calm rhythm, for wordmarks and landing pages. |
| [Overpass](https://glowyx-ui.com/docs/fonts/font-overpass/) | A sans after the Highway Gothic of American road signs. |
| [Overpass Mono](https://glowyx-ui.com/docs/fonts/font-overpass-mono/) | The road-sign letters of Overpass on a fixed width, for code and codes. |
| [Oxanium](https://glowyx-ui.com/docs/fonts/font-oxanium/) | A square face with cut corners, for scoreboards and head-up displays. |
| [Oxygen](https://glowyx-ui.com/docs/fonts/font-oxygen/) | A light-stroked sans made for the KDE desktop and its small labels. |
| [Pacifico](https://glowyx-ui.com/docs/fonts/font-pacifico/) | A round brush script with a holiday mood, for names and short signs. |
| [Padauk](https://glowyx-ui.com/docs/fonts/font-padauk/) | A round Burmese that also writes Myanmar's minority languages. |
| [Parisienne](https://glowyx-ui.com/docs/fonts/font-parisienne/) | A bouncing connected script after an American advert of the 1960s. |
| [Parkinsans](https://glowyx-ui.com/docs/fonts/font-parkinsans/) | A geometric sans with quirks, drawn for a British charity. |
| [Patrick Hand](https://glowyx-ui.com/docs/fonts/font-patrick-hand/) | A designer's tidy handwriting, upright and easy to read in full sentences. |
| [Patua One](https://glowyx-ui.com/docs/fonts/font-patua-one/) | A dark slab with curved serifs, for headings that stay soft. |
| [Permanent Marker](https://glowyx-ui.com/docs/fonts/font-permanent-marker/) | Thick felt-pen letters, for a strong word on a sign or label. |
| [Persian Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-persian/) | Roboto with Vazirmatn, whose own Latin letters are Roboto's. |
| [Petrona](https://glowyx-ui.com/docs/fonts/font-petrona/) | A compact text serif with playful, brush-like endings. |
| [Philosopher](https://glowyx-ui.com/docs/fonts/font-philosopher/) | A half-serif between Rotis and calligraphy, for titles with a gentle voice. |
| [Piazzolla](https://glowyx-ui.com/docs/fonts/font-piazzolla/) | A tight, angular serif that saves space in newspapers. |
| [Pinyon Script](https://glowyx-ui.com/docs/fonts/font-pinyon-script/) | A formal English roundhand with showy swashes, for one elegant line. |
| [Pirata One](https://glowyx-ui.com/docs/fonts/font-pirata-one/) | A narrow gothic blackletter, simplified so that it stays clean on screens. |
| [Pixelify Sans](https://glowyx-ui.com/docs/fonts/font-pixelify-sans/) | Pixel letters that stay readable in the headings of games and retro pages. |
| [Platypi](https://glowyx-ui.com/docs/fonts/font-platypi/) | A text serif with sharp, heavy wedges, as odd a mix as the platypus. |
| [Playball](https://glowyx-ui.com/docs/fonts/font-playball/) | An athletic script with sweeping capitals, as on a baseball shirt. |
| [Playfair Display](https://glowyx-ui.com/docs/fonts/font-playfair-display/) | A high-contrast serif for elegant titles; too fine for small text. |
| [Playpen Sans](https://glowyx-ui.com/docs/fonts/font-playpen-sans/) | A school hand that shuffles seven shapes of each letter, as real writing does. |
| [Playwrite DE Grund](https://glowyx-ui.com/docs/fonts/font-playwrite-de-grund/) | The unjoined school hand that many German children learn first. |
| [Playwrite FR Trad](https://glowyx-ui.com/docs/fonts/font-playwrite-fr-trad/) | The upright joined hand of French primary schools, loops included. |
| [Playwrite GB S](https://glowyx-ui.com/docs/fonts/font-playwrite-gb-s/) | A slanted English school hand that joins only some of its letters. |
| [Playwrite US Modern](https://glowyx-ui.com/docs/fonts/font-playwrite-us-modern/) | A joined school hand as taught in the US, for writing exercises. |
| [Plus Jakarta Sans](https://glowyx-ui.com/docs/fonts/font-plus-jakarta-sans/) | A round, modern sans with lively shapes, for consumer apps and landing pages. |
| [Podkova](https://glowyx-ui.com/docs/fonts/font-podkova/) | A single-stroke slab with slanted ends; its name is Russian for horseshoe. |
| [Poiret One](https://glowyx-ui.com/docs/fonts/font-poiret-one/) | Hairline circles with a touch of Art Deco, for titles of 40 px and more. |
| [Poppins](https://glowyx-ui.com/docs/fonts/font-poppins/) | A geometric sans built on near-perfect circles, for short and bold words. |
| [Poster Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-poster/) | Tall capitals over plain Open Sans, for events, sport and film. |
| [Prata](https://glowyx-ui.com/docs/fonts/font-prata/) | A sharp didone with drop-shaped endings, for large elegant titles. |
| [Press Start 2P](https://glowyx-ui.com/docs/fonts/font-press-start-2p/) | The 8-pixel letters of 1980s arcade cabinets; sharp at multiples of 8 px. |
| [Pridi](https://glowyx-ui.com/docs/fonts/font-pridi/) | A soft Thai slab serif with small loops, for headings and text. |
| [Prompt](https://glowyx-ui.com/docs/fonts/font-prompt/) | A wide, loopless Thai with a geometric Latin, for brands and headings. |
| [PT Mono](https://glowyx-ui.com/docs/fonts/font-pt-mono/) | A fixed-width face for Russian forms, tables and worksheets. |
| [PT Sans](https://glowyx-ui.com/docs/fonts/font-pt-sans/) | A sans made for the languages of Russia, clear on signs, forms and screens. |
| [PT Serif](https://glowyx-ui.com/docs/fonts/font-pt-serif/) | The reading partner of PT Sans, with sturdy slabs for Cyrillic and Latin. |
| [Public Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-public/) | Slab titles over a neutral sans, for public services and reports. |
| [Public Sans](https://glowyx-ui.com/docs/fonts/font-public-sans/) | A strong, neutral sans made by the US government for its own websites. |
| [Quattrocento](https://glowyx-ui.com/docs/fonts/font-quattrocento/) | A sober, wide roman after Renaissance lettering, clear at small sizes. |
| [Quattrocento Sans](https://glowyx-ui.com/docs/fonts/font-quattrocento-sans/) | A light, classical sans with wide letters and delicate details. |
| [Questrial](https://glowyx-ui.com/docs/fonts/font-questrial/) | A light, circular sans in one weight, with a one-storey a. |
| [Quicksand](https://glowyx-ui.com/docs/fonts/font-quicksand/) | A light sans of circles and rounded ends, for short words from 16 px. |
| [Quiet Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-quiet/) | Inter for titles and text with JetBrains Mono: a neutral voice for any tool. |
| [Radio Canada](https://glowyx-ui.com/docs/fonts/font-radio-canada/) | A humanist sans of a public broadcaster, with signs for Indigenous languages. |
| [Rajdhani](https://glowyx-ui.com/docs/fonts/font-rajdhani/) | A squared, narrow sans for technical titles in Latin and Devanagari. |
| [Raleway](https://glowyx-ui.com/docs/fonts/font-raleway/) | A slender sans with a crossed w, at home in light headings and portfolios. |
| [Ramabhadra](https://glowyx-ui.com/docs/fonts/font-ramabhadra/) | Round, heavy Telugu letters with small temple-shaped tips, for headlines. |
| [Rasa](https://glowyx-ui.com/docs/fonts/font-rasa/) | A Gujarati text serif for long articles, grown together with Yrsa's Latin. |
| [Readex Pro](https://glowyx-ui.com/docs/fonts/font-readex-pro/) | Lexend carried over to Arabic, as wide and as widely spaced. |
| [Recursive](https://glowyx-ui.com/docs/fonts/font-recursive/) | One family that slides from strict to casual, and from natural to fixed widths. |
| [Red Hat Display](https://glowyx-ui.com/docs/fonts/font-red-hat-display/) | The headline cut of Red Hat's sans, wide and round with tight spacing. |
| [Red Hat Mono](https://glowyx-ui.com/docs/fonts/font-red-hat-mono/) | Red Hat's fixed-width face, whose round shapes match its brand sans. |
| [Red Hat Text](https://glowyx-ui.com/docs/fonts/font-red-hat-text/) | The text cut of Red Hat's brand sans, with open shapes for small sizes. |
| [Redacted](https://glowyx-ui.com/docs/fonts/font-redacted/) | Every word becomes a solid block, for the look of a censored file. |
| [Reddit Mono](https://glowyx-ui.com/docs/fonts/font-reddit-mono/) | A humanist mono from Reddit, for code between ordinary comments. |
| [Reddit Sans](https://glowyx-ui.com/docs/fonts/font-reddit-sans/) | A humanist sans for threads and comments, with open, sturdy letters. |
| [Reem Kufi](https://glowyx-ui.com/docs/fonts/font-reem-kufi/) | A display kufi after the masters of early Quran manuscripts. |
| [Reenie Beanie](https://glowyx-ui.com/docs/fonts/font-reenie-beanie/) | A loose ballpoint scribble, as on a sticky note. |
| [Righteous](https://glowyx-ui.com/docs/fonts/font-righteous/) | Rounded Art Deco letters after a Hungarian poster, with a full lower case. |
| [Roboto](https://glowyx-ui.com/docs/fonts/font-roboto/) | Android's sans, with enough weights and widths for a whole app. |
| [Roboto Condensed](https://glowyx-ui.com/docs/fonts/font-roboto-condensed/) | A narrow Roboto for dense tables, timetables and chart labels. |
| [Roboto Flex](https://glowyx-ui.com/docs/fonts/font-roboto-flex/) | Roboto with thirteen axes, down to the height of single parts of its letters. |
| [Roboto Mono](https://glowyx-ui.com/docs/fonts/font-roboto-mono/) | The fixed-width member of the Roboto family, for code and columns of figures. |
| [Roboto Serif](https://glowyx-ui.com/docs/fonts/font-roboto-serif/) | Roboto's reading face, with widths and optical sizes up to large headlines. |
| [Roboto Slab](https://glowyx-ui.com/docs/fonts/font-roboto-slab/) | A geometric slab serif with an open rhythm, for headings and technical blogs. |
| [Rock Salt](https://glowyx-ui.com/docs/fonts/font-rock-salt/) | Rough felt-tip capitals with a dry edge, wide and full of nerve. |
| [RocknRoll One](https://glowyx-ui.com/docs/fonts/font-rocknroll-one/) | A dancing Japanese pop face with round dots and changing strokes. |
| [Rokkitt](https://glowyx-ui.com/docs/fonts/font-rokkitt/) | A slab after the geometric Egyptians of the last century, small on the line. |
| [Round Japanese Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-round-japanese/) | Round ends in both alphabets: Nunito for Latin, Zen Maru Gothic for Japanese. |
| [Rozha One](https://glowyx-ui.com/docs/fonts/font-rozha-one/) | Very thick and very thin strokes in Hindi and English, for big titles. |
| [Rubik](https://glowyx-ui.com/docs/fonts/font-rubik/) | A sans with slightly rounded corners, for games and sites in Hebrew. |
| [Rubik Glitch](https://glowyx-ui.com/docs/fonts/font-rubik-glitch/) | Rubik torn sideways into strips, like a broken video signal. |
| [Rufina](https://glowyx-ui.com/docs/fonts/font-rufina/) | A serif with the thick and thin of a flexible pen, somewhere near Bodoni. |
| [Runway Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-runway/) | Bodoni's thick and thin against even, geometric Jost: each sharpens the other. |
| [Russo One](https://glowyx-ui.com/docs/fonts/font-russo-one/) | A wide, blunt sans for Latin and Cyrillic headlines and logos. |
| [Rye](https://glowyx-ui.com/docs/fonts/font-rye/) | Wood type of the American West, spurs and all, in one weight. |
| [Sacramento](https://glowyx-ui.com/docs/fonts/font-sacramento/) | A thin, even line that joins most letters, after 1950s brochures. |
| [Saira](https://glowyx-ui.com/docs/fonts/font-saira/) | A squared sans that sets from half its normal width to a quarter more. |
| [Saira Stencil](https://glowyx-ui.com/docs/fonts/font-saira-stencil/) | Saira with cuts in expected and odd places, from narrow to wide. |
| [Saloon Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-saloon/) | Wood type of the American West over an even slab: slabs from top to bottom. |
| [Sarabun](https://glowyx-ui.com/docs/fonts/font-sarabun/) | A Thai face in the manner of official documents, for forms and letters. |
| [Satisfy](https://glowyx-ui.com/docs/fonts/font-satisfy/) | A round brush script with loose joints, for names and short lines. |
| [Scheherazade New](https://glowyx-ui.com/docs/fonts/font-scheherazade-new/) | A traditional naskh with every Arabic letter, also for African languages. |
| [Schibsted Grotesk](https://glowyx-ui.com/docs/fonts/font-schibsted-grotesk/) | A Norwegian media group's sans, drawn for news apps and their controls. |
| [Scoreboard Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-scoreboard/) | Tall, square Teko for the score, and Barlow from the road signs for the rest. |
| [Secular One](https://glowyx-ui.com/docs/fonts/font-secular-one/) | A dark humanist Hebrew sans in one weight, for headings. |
| [Shadows Into Light](https://glowyx-ui.com/docs/fonts/font-shadows-into-light/) | A thin, neat, slightly slanting hand, for captions and thank-you notes. |
| [Shantell Sans](https://glowyx-ui.com/docs/fonts/font-shantell-sans/) | A marker hand whose bounce and looseness you can set. |
| [Share Tech Mono](https://glowyx-ui.com/docs/fonts/font-share-tech-mono/) | A squared, narrow technical face in one weight, for readouts and labels. |
| [Shippori Mincho](https://glowyx-ui.com/docs/fonts/font-shippori-mincho/) | A mincho for novels, after the type of an old Tokyo foundry. |
| [Siblings Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-siblings/) | Roboto three times on one skeleton: with slabs, without, and at a fixed width. |
| [Signika](https://glowyx-ui.com/docs/fonts/font-signika/) | A soft, rather narrow sans made for wayfinding and signs. |
| [Silkscreen](https://glowyx-ui.com/docs/fonts/font-silkscreen/) | Tiny pixel capitals from the early web, made for labels of 8 px. |
| [Six Caps](https://glowyx-ui.com/docs/fonts/font-six-caps/) | Extremely narrow capitals, many times taller than wide, for a few words. |
| [Sixtyfour](https://glowyx-ui.com/docs/fonts/font-sixtyfour/) | Home-computer letters of 1982 with the scan lines of a tube screen. |
| [Sniglet](https://glowyx-ui.com/docs/fonts/font-sniglet/) | A plump, round face for children's headings, in regular and extra bold. |
| [Sofia Sans](https://glowyx-ui.com/docs/fonts/font-sofia-sans/) | The city of Sofia's sans, with squared curves and three alphabets. |
| [Sometype Mono](https://glowyx-ui.com/docs/fonts/font-sometype-mono/) | A clear, wide mono from a Japanese studio, for code and columns. |
| [Sora](https://glowyx-ui.com/docs/fonts/font-sora/) | A wide sans with a high x-height, drawn for a Japanese technology project. |
| [Sorts Mill Goudy](https://glowyx-ui.com/docs/fonts/font-sorts-mill-goudy/) | A revival of Goudy Oldstyle, soft and slightly irregular, in one weight. |
| [Source Code Pro](https://glowyx-ui.com/docs/fonts/font-source-code-pro/) | A quiet code font that keeps signs such as 0 and O, or 1 and l, well apart. |
| [Source Sans 3](https://glowyx-ui.com/docs/fonts/font-source-sans-3/) | A plain working sans for forms, reports and long documentation. |
| [Source Serif 4](https://glowyx-ui.com/docs/fonts/font-source-serif-4/) | A sober reading serif with shapes for captions, text and headlines. |
| [Space Grotesk](https://glowyx-ui.com/docs/fonts/font-space-grotesk/) | A quirky, technical sans that grew out of Space Mono. |
| [Space Mono](https://glowyx-ui.com/docs/fonts/font-space-mono/) | A geometric fixed-width face with a retro streak, for labels and short titles. |
| [Space Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-space/) | Quirky Space Grotesk titles over neutral Inter, for technology and hardware. |
| [Special Elite](https://glowyx-ui.com/docs/fonts/font-special-elite/) | An inky old typewriter, with worn edges and uneven strikes. |
| [Special Gothic](https://glowyx-ui.com/docs/fonts/font-special-gothic/) | A raw American gothic that runs from condensed to expanded. |
| [Special Gothic Expanded One](https://glowyx-ui.com/docs/fonts/font-special-gothic-expanded-one/) | A very wide, very heavy gothic in one weight, for a single strong line. |
| [Spectral](https://glowyx-ui.com/docs/fonts/font-spectral/) | A light, elegant text serif for essays and quiet pages. |
| [Spline Sans](https://glowyx-ui.com/docs/fonts/font-spline-sans/) | A slightly narrow grotesque made for controls, checkouts and short paragraphs. |
| [Spline Sans Mono](https://glowyx-ui.com/docs/fonts/font-spline-sans-mono/) | A cool fixed-width grotesque for order numbers, receipts and code. |
| [Staatliches](https://glowyx-ui.com/docs/fonts/font-staatliches/) | Tight capitals after Herbert Bayer's lettering for the 1923 Bauhaus catalogue. |
| [Stardos Stencil](https://glowyx-ui.com/docs/fonts/font-stardos-stencil/) | A stencilled book serif, as on tea chests and old army boxes. |
| [Stick No Bills](https://glowyx-ui.com/docs/fonts/font-stick-no-bills/) | A narrow stencil for Sinhala and English, from a poster gallery in Galle. |
| [STIX Two Math](https://glowyx-ui.com/docs/fonts/font-stix-two-math/) | The signs of mathematics, for formulas written in MathML. |
| [STIX Two Text](https://glowyx-ui.com/docs/fonts/font-stix-two-text/) | A serif for science, with the signs and letters that papers need. |
| [Suez One](https://glowyx-ui.com/docs/fonts/font-suez-one/) | A heavy Hebrew display serif with the pull of a broad pen. |
| [Suranna](https://glowyx-ui.com/docs/fonts/font-suranna/) | A Telugu news face whose strokes grow heavier towards the foot. |
| [SUSE](https://glowyx-ui.com/docs/fonts/font-suse/) | A sans with a hint of code: its I, l and J carry small bars. |
| [Syncopate](https://glowyx-ui.com/docs/fonts/font-syncopate/) | Wide, thin letters in which small and capital share one height. |
| [Syne](https://glowyx-ui.com/docs/fonts/font-syne/) | An art-centre sans that turns very wide in its boldest weight. |
| [Tajawal](https://glowyx-ui.com/docs/fonts/font-tajawal/) | A low-contrast Arabic sans with open counters, matched to a plain Latin. |
| [Tamil Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-tamil/) | Noto Serif with its Tamil, which has a slanted style where Latin has an italic. |
| [Tangerine](https://glowyx-ui.com/docs/fonts/font-tangerine/) | A tiny chancery italic with tall stems; set it at 40 px and above. |
| [Tavern Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-tavern/) | A blackletter with open, roman-like letters, over an old-style book face. |
| [Taviraj](https://glowyx-ui.com/docs/fonts/font-taviraj/) | A wide, formal Thai serif with loops, thick and thin like its Latin. |
| [Technical Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-technical/) | Geist with its own code font, for developer tools and documentation. |
| [Teko](https://glowyx-ui.com/docs/fonts/font-teko/) | A low, square headline face for Hindi and English, tight on the line. |
| [Tektur](https://glowyx-ui.com/docs/fonts/font-tektur/) | An eight-cornered face with rectangular counters, in three alphabets. |
| [Telugu Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-telugu/) | Open Sans with Hind Guntur, two open and even faces, both with a true bold. |
| [Tenor Sans](https://glowyx-ui.com/docs/fonts/font-tenor-sans/) | A thin humanist sans with slightly flared strokes, for quiet elegant titles. |
| [Terminal Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-terminal/) | Letters of a 1980s terminal over Plex, which remembers the typewriter. |
| [Thai Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-thai/) | IBM Plex with its own Thai, whose loops help the eye in small text. |
| [TikTok Sans](https://glowyx-ui.com/docs/fonts/font-tiktok-sans/) | A lively sans drawn for captions over video, with axes for width and slant. |
| [Tilt Neon](https://glowyx-ui.com/docs/fonts/font-tilt-neon/) | Letters bent like the glass tubes of a neon sign, in one line weight. |
| [Tilt Warp](https://glowyx-ui.com/docs/fonts/font-tilt-warp/) | Fat shop-window letters with rounded ends, after a sign painter's geometry. |
| [Tiny5](https://glowyx-ui.com/docs/fonts/font-tiny5/) | Five-pixel letters whose pixels can turn round, bleed or go astray. |
| [Tiro Bangla](https://glowyx-ui.com/docs/fonts/font-tiro-bangla/) | A literary Bengali face with an italic for the Latin beside it. |
| [Tiro Devanagari Hindi](https://glowyx-ui.com/docs/fonts/font-tiro-devanagari-hindi/) | A literary Devanagari from an Indian classics series, with Hindi forms. |
| [Tiro Gurmukhi](https://glowyx-ui.com/docs/fonts/font-tiro-gurmukhi/) | A literary Gurmukhi in the tradition of printed Punjabi books. |
| [Tiro Kannada](https://glowyx-ui.com/docs/fonts/font-tiro-kannada/) | A literary Kannada with traditional letter shapes, for prose and verse. |
| [Titan One](https://glowyx-ui.com/docs/fonts/font-titan-one/) | Very fat, brush-like letters with a cheerful swing. |
| [Titillium Web](https://glowyx-ui.com/docs/fonts/font-titillium-web/) | A squared, technical sans that students in Urbino drew as a course project. |
| [Two Alphabets Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-two-alphabets/) | Unbounded and Onest, both at home in Latin and Cyrillic. |
| [Ubuntu Sans](https://glowyx-ui.com/docs/fonts/font-ubuntu-sans/) | The Ubuntu desktop's own sans, whose n, m and u have no spurs. |
| [Ubuntu Sans Mono](https://glowyx-ui.com/docs/fonts/font-ubuntu-sans-mono/) | The terminal font of Ubuntu, with the same spurless letters as its sans. |
| [Ultra](https://glowyx-ui.com/docs/fonts/font-ultra/) | A very black slab in the manner of wood type, for one or two words. |
| [Unbounded](https://glowyx-ui.com/docs/fonts/font-unbounded/) | Very wide, rounded letters for short titles in Latin and Cyrillic. |
| [Uncial Antiqua](https://glowyx-ui.com/docs/fonts/font-uncial-antiqua/) | The rounded hand of early medieval monks, for Celtic and fantasy titles. |
| [UnifrakturMaguntia](https://glowyx-ui.com/docs/fonts/font-unifrakturmaguntia/) | A German Fraktur of 1901, with the ligatures that old texts need. |
| [Urbanist](https://glowyx-ui.com/docs/fonts/font-urbanist/) | A geometric sans built from simple shapes, light and open at large sizes. |
| [Varela Round](https://glowyx-ui.com/docs/fonts/font-varela-round/) | A round-ended sans in one weight, for soft labels and friendly headings. |
| [Vazirmatn](https://glowyx-ui.com/docs/fonts/font-vazirmatn/) | A Persian and Arabic sans for screens, with Latin letters included. |
| [Victor Mono](https://glowyx-ui.com/docs/fonts/font-victor-mono/) | A slim code font whose italics join up like handwriting. |
| [Vollkorn](https://glowyx-ui.com/docs/fonts/font-vollkorn/) | A dark, hearty text serif whose name is German for wholemeal. |
| [VT323](https://glowyx-ui.com/docs/fonts/font-vt323/) | The glyphs of a DEC text terminal of the 1980s, for green-on-black screens. |
| [Wallpoet](https://glowyx-ui.com/docs/fonts/font-wallpoet/) | A squared stencil after messages sprayed on city walls. |
| [Wix Madefor Text](https://glowyx-ui.com/docs/fonts/font-wix-madefor-text/) | A sans drawn for the controls of a website builder, with cursive italics. |
| [Work Sans](https://glowyx-ui.com/docs/fonts/font-work-sans/) | A sans after early grotesques, tuned for body text from 14 to 48 px. |
| [Xanh Mono](https://glowyx-ui.com/docs/fonts/font-xanh-mono/) | A fixed-width face with the contrast of a book serif and a flowing italic. |
| [Yaldevi](https://glowyx-ui.com/docs/fonts/font-yaldevi/) | A narrow Sinhala sans that gets more words into a title. |
| [Yanone Kaffeesatz](https://glowyx-ui.com/docs/fonts/font-yanone-kaffeesatz/) | A narrow coffee-house sans, bold as the 1920s and thin as today. |
| [Yatra One](https://glowyx-ui.com/docs/fonts/font-yatra-one/) | The brush-painted signs of Mumbai's local trains, in one heavy weight. |
| [Yellowtail](https://glowyx-ui.com/docs/fonts/font-yellowtail/) | A flat-brush sign script of the 1930s, half joined and half not. |
| [Yeseva One](https://glowyx-ui.com/docs/fonts/font-yeseva-one/) | A dark, curvy display serif for Latin and Cyrillic titles. |
| [Young Pairing](https://glowyx-ui.com/docs/fonts/font-pairing-young/) | Plus Jakarta Sans throughout, with bold weights to carry the titles. |
| [Young Serif](https://glowyx-ui.com/docs/fonts/font-young-serif/) | A heavy old-style serif with soft, round b and f, in one weight. |
| [Yrsa](https://glowyx-ui.com/docs/fonts/font-yrsa/) | A small-bodied serif for long reading in Central European languages. |
| [Ysabeau](https://glowyx-ui.com/docs/fonts/font-ysabeau/) | Garamond without its serifs, light and wide, with old-style figures. |
| [Yusei Magic](https://glowyx-ui.com/docs/fonts/font-yusei-magic/) | Japanese in permanent marker, thick downwards and thin across. |
| [ZCOOL KuaiLe](https://glowyx-ui.com/docs/fonts/font-zcool-kuaile/) | A tilting, playful Chinese display face drawn by a class of apprentices. |
| [ZCOOL QingKe HuangYou](https://glowyx-ui.com/docs/fonts/font-zcool-qingke-huangyou/) | Narrow, tall Chinese letters with rounded corners, for tight headlines. |
| [ZCOOL XiaoWei](https://glowyx-ui.com/docs/fonts/font-zcool-xiaowei/) | A slender Chinese display serif, a designer's present to a daughter. |
| [Zen Kaku Gothic New](https://glowyx-ui.com/docs/fonts/font-zen-kaku-gothic-new/) | A calm Japanese gothic with a classic touch, for brands and portfolios. |
| [Zen Maru Gothic](https://glowyx-ui.com/docs/fonts/font-zen-maru-gothic/) | A round-cornered Japanese gothic that stays soft when it turns bold. |
| [Zen Old Mincho](https://glowyx-ui.com/docs/fonts/font-zen-old-mincho/) | A Japanese mincho with a classic skeleton, from regular to bold. |
| [Zilla Slab](https://glowyx-ui.com/docs/fonts/font-zilla-slab/) | A smooth slab serif with a technical air, for headings and reports. |

## Hooks

| Name | What it is |
|---|---|
| [useAbortSignal](https://glowyx-ui.com/docs/hooks/use-abort-signal/) | Ends a request when a newer one begins, takes too long or nobody waits any more. |
| [useAddressState](https://glowyx-ui.com/docs/hooks/use-address-state/) | Keeps filters, sorting, tab and page in the address, so Back and links work. |
| [useAnnounce](https://glowyx-ui.com/docs/hooks/use-announce/) | Says a short message to screen readers, politely and without repeating itself. |
| [useAppUpdate](https://glowyx-ui.com/docs/hooks/use-app-update/) | Tells when a new version of your app waits behind the one that is open. |
| [useAsyncAction](https://glowyx-ui.com/docs/hooks/use-async-action/) | Runs something that takes time: with its state, its error, and no double sending. |
| [useAsyncOptions](https://glowyx-ui.com/docs/hooks/use-async-options/) | Loads options while a person types: waits, cancels, caches and pages. |
| [useAudioLevel](https://glowyx-ui.com/docs/hooks/use-audio-level/) | Measures how loud a microphone or a player is, from 0 to 1, for drawing a voice. |
| [useAutoAdvance](https://glowyx-ui.com/docs/hooks/use-auto-advance/) | Moves through a few panels by itself, and stops the moment somebody takes over. |
| [useBackToClose](https://glowyx-ui.com/docs/hooks/use-back-to-close/) | Lets Back, and a phone's back gesture, close a dialog instead of leaving the page. |
| [useBoxSelect](https://glowyx-ui.com/docs/hooks/use-box-select/) | Chooses many things by drawing a box around them with the mouse. |
| [useBreakpoint](https://glowyx-ui.com/docs/hooks/use-breakpoint/) | Tells which of Tailwind's widths the window has reached, or picks a value by width. |
| [useCaretPlace](https://glowyx-ui.com/docs/hooks/use-caret-place/) | Tells where the caret stands on the screen, to open a list right there. |
| [useChangeEffect](https://glowyx-ui.com/docs/hooks/use-change-effect/) | Runs an effect when a value changes, and not when the component appears. |
| [useClickOutside](https://glowyx-ui.com/docs/hooks/use-click-outside/) | Calls you when somebody presses outside an element, but not when they scroll. |
| [useComposing](https://glowyx-ui.com/docs/hooks/use-composing/) | Tells while a Japanese, Chinese or Korean word is put together, so Enter waits. |
| [useConfirmPress](https://glowyx-ui.com/docs/hooks/use-confirm-press/) | One press arms, a second confirms: for buttons that must not act by accident. |
| [useConnection](https://glowyx-ui.com/docs/hooks/use-connection/) | Tells whether requests really get through, not only what the browser believes. |
| [useControllableState](https://glowyx-ui.com/docs/hooks/use-controllable-state/) | State that a component keeps itself, or leaves to its owner, with one line. |
| [useCopy](https://glowyx-ui.com/docs/hooks/use-copy/) | Copies text and tells for two seconds whether it worked. |
| [useCrossFilter](https://glowyx-ui.com/docs/hooks/use-cross-filter/) | One set of rows, many charts: a pick in one filters all the others. |
| [useDashboardState](https://glowyx-ui.com/docs/hooks/use-dashboard-state/) | A page's period, filters and chosen marks, kept in the address for shared links. |
| [useDataTable](https://glowyx-ui.com/docs/hooks/use-data-table/) | Holds a table's sort, filters, page, selection and columns, and gives its rows. |
| [useDateSegments](https://glowyx-ui.com/docs/hooks/use-date-segments/) | The engine behind date, time and duration fields: one small input for each part. |
| [useDateSettings](https://glowyx-ui.com/docs/hooks/use-date-settings/) | One place to set language, time zone, first weekday and clock for all date pieces. |
| [useDeadline](https://glowyx-ui.com/docs/hooks/use-deadline/) | Counts down to a moment in time, right even after the computer has slept. |
| [useDebouncedCallback](https://glowyx-ui.com/docs/hooks/use-debounced-callback/) | Waits for a pause before it calls your function, and cleans up after itself. |
| [useDebouncedValue](https://glowyx-ui.com/docs/hooks/use-debounced-value/) | A value that follows another once it has been quiet for a while. |
| [useDeviceTilt](https://glowyx-ui.com/docs/hooks/use-device-tilt/) | Tells how a phone is held and when it is shaken, once people have allowed it. |
| [useDismissed](https://glowyx-ui.com/docs/hooks/use-dismissed/) | Remembers that somebody closed a thing, and when it may come back. |
| [useDocumentOrder](https://glowyx-ui.com/docs/hooks/use-document-order/) | Numbers things that stand anywhere in a page by their order in it. |
| [useDocumentTitle](https://glowyx-ui.com/docs/hooks/use-document-title/) | Sets the tab's title, for a number that changes or a call that comes in. |
| [useDoublePress](https://glowyx-ui.com/docs/hooks/use-double-press/) | Tells one press from two, by mouse and by finger, and waits only if you ask it to. |
| [useDownload](https://glowyx-ui.com/docs/hooks/use-download/) | Fetches a large file with its progress, a stop and a proper name. |
| [useDraft](https://glowyx-ui.com/docs/hooks/use-draft/) | Keeps a half-filled form on the device and offers it back after a reload. |
| [useDragGesture](https://glowyx-ui.com/docs/hooks/use-drag-gesture/) | Follows a drag by mouse, pen or finger without stealing the page's scrolling. |
| [useDragOrder](https://glowyx-ui.com/docs/hooks/use-drag-order/) | Lets people put things in another order by pointer, by touch and from the keyboard. |
| [useDragScroll](https://glowyx-ui.com/docs/hooks/use-drag-scroll/) | Lets a mouse drag a row, a board or a wide table along, as a finger does. |
| [useEdgeInset](https://glowyx-ui.com/docs/hooks/use-edge-inset/) | Lets bars fixed to an edge make room for each other and for what has focus. |
| [useElapsed](https://glowyx-ui.com/docs/hooks/use-elapsed/) | Counts the time since a moment, once a second, and stops when the work does. |
| [useElementSize](https://glowyx-ui.com/docs/hooks/use-element-size/) | The width and height of an element, as they change. |
| [useEnterExit](https://glowyx-ui.com/docs/hooks/use-enter-exit/) | Keeps an element on the page until its way out has been drawn, then removes it. |
| [useEnterToNext](https://glowyx-ui.com/docs/hooks/use-enter-to-next/) | Lets Enter go to the next field, for people who enter numbers all day. |
| [useEventDrag](https://glowyx-ui.com/docs/hooks/use-event-drag/) | Moves, stretches and draws events by pointer, touch and keyboard, with a preview. |
| [useEventListener](https://glowyx-ui.com/docs/hooks/use-event-listener/) | Adds an event listener to the window, the document or an element, and removes it. |
| [useEyeDropper](https://glowyx-ui.com/docs/hooks/use-eye-dropper/) | Picks a colour from anywhere on the screen with the browser's own dropper. |
| [useFavicon](https://glowyx-ui.com/docs/hooks/use-favicon/) | Puts a dot, a number or progress on the icon in the browser's tab. |
| [useFieldGroup](https://glowyx-ui.com/docs/hooks/use-field-group/) | Lets a control made of several inputs act as one inside Field and Form. |
| [useFileDrop](https://glowyx-ui.com/docs/hooks/use-file-drop/) | Takes files that people drop on an element or paste, and nothing else. |
| [useFilePicker](https://glowyx-ui.com/docs/hooks/use-file-picker/) | Opens the system's file dialog from a button, without an input of your own. |
| [useFitScale](https://glowyx-ui.com/docs/hooks/use-fit-scale/) | Gives the factor that fits a screen of a fixed width into the room it has. |
| [useFocusTrap](https://glowyx-ui.com/docs/hooks/use-focus-trap/) | Keeps focus in a part of the page and gives it back afterwards. |
| [useFocusWithin](https://glowyx-ui.com/docs/hooks/use-focus-within/) | Tells whether focus is anywhere inside an element, and when it has truly left. |
| [useFormChanges](https://glowyx-ui.com/docs/hooks/use-form-changes/) | Tells which fields of a form differ from what is saved, without a form library. |
| [useFormSubmit](https://glowyx-ui.com/docs/hooks/use-form-submit/) | Sends a form once, keeps its state and sorts the reply into field and form errors. |
| [useFrameMessages](https://glowyx-ui.com/docs/hooks/use-frame-messages/) | Talks with the page in an iframe, and hears no other page. |
| [useFullscreen](https://glowyx-ui.com/docs/hooks/use-fullscreen/) | Shows one element over the whole screen, and says when that begins and ends. |
| [useGamepad](https://glowyx-ui.com/docs/hooks/use-gamepad/) | Reads game controllers: which are there, their buttons and their sticks. |
| [useGridCells](https://glowyx-ui.com/docs/hooks/use-grid-cells/) | Moves the focus between the cells of a grid and marks a range of them. |
| [useHash](https://glowyx-ui.com/docs/hooks/use-hash/) | The part of the address after #, to open a tab or an answer from a link. |
| [useHeldKey](https://glowyx-ui.com/docs/hooks/use-held-key/) | Tells whether a key such as Shift or Alt is held down, and never gets stuck. |
| [useHoldRepeat](https://glowyx-ui.com/docs/hooks/use-hold-repeat/) | Repeats an action while a button is held, slowly at first and then faster. |
| [useHotkey](https://glowyx-ui.com/docs/hooks/use-hotkey/) | Runs something on a shortcut such as mod+k, on every keyboard layout. |
| [useHover](https://glowyx-ui.com/docs/hooks/use-hover/) | Tells whether a pointer rests on an element, with a short wait if you like. |
| [useHydrated](https://glowyx-ui.com/docs/hooks/use-hydrated/) | Tells whether React has taken over the page, for what only a browser knows. |
| [useIdle](https://glowyx-ui.com/docs/hooks/use-idle/) | Tells when nobody has touched the page for a while, in any of its tabs. |
| [useImageColors](https://glowyx-ui.com/docs/hooks/use-image-colors/) | Finds a picture's main colours, and tones of them that text can be read on. |
| [useImageStatus](https://glowyx-ui.com/docs/hooks/use-image-status/) | Says whether a picture is loading, loaded or broken, on server-rendered pages too. |
| [useInputKind](https://glowyx-ui.com/docs/hooks/use-input-kind/) | Tells whether somebody is using the keyboard, a mouse, a pen or a finger just now. |
| [useInstallPrompt](https://glowyx-ui.com/docs/hooks/use-install-prompt/) | Offers to install a web app at a moment of your choice, not the browser's. |
| [useInterval](https://glowyx-ui.com/docs/hooks/use-interval/) | Repeats something at a steady pace, and rests when you want it to. |
| [useInView](https://glowyx-ui.com/docs/hooks/use-in-view/) | Whether an element is on screen. |
| [useIsCut](https://glowyx-ui.com/docs/hooks/use-is-cut/) | Tells whether a text is cut off by its box, and keeps telling as either changes. |
| [useIsomorphicLayoutEffect](https://glowyx-ui.com/docs/hooks/use-isomorphic-layout-effect/) | A layout effect that doesn't warn when a server renders it on React 18. |
| [useItemList](https://glowyx-ui.com/docs/hooks/use-item-list/) | A list or a set in state with add, move, change and remove, and keys that stay. |
| [useKeyboardInset](https://glowyx-ui.com/docs/hooks/use-keyboard-inset/) | How much of the page the phone's keyboard covers, so a bar can stay above it. |
| [useKeyframes](https://glowyx-ui.com/docs/hooks/use-keyframes/) | Plays a short movement when something happens, such as a shake or a flash. |
| [useLayoutMotion](https://glowyx-ui.com/docs/hooks/use-layout-motion/) | Lets elements glide from where they were to where a render puts them. |
| [useLeaveGuard](https://glowyx-ui.com/docs/hooks/use-leave-guard/) | Asks before unsaved work is lost by a link, the back button or a closed tab. |
| [useListKeys](https://glowyx-ui.com/docs/hooks/use-list-keys/) | Keys like a mail program's for a list: move, open, choose, and one letter to act. |
| [useLoad](https://glowyx-ui.com/docs/hooks/use-load/) | Loads something by a key: the old value meanwhile, a stop and another try. |
| [useLoadPages](https://glowyx-ui.com/docs/hooks/use-load-pages/) | Loads a long list page by page, without doubles, with an end and another try. |
| [useLongPress](https://glowyx-ui.com/docs/hooks/use-long-press/) | Notices when somebody holds an element down, without a stray click after it. |
| [useMediaQuery](https://glowyx-ui.com/docs/hooks/use-media-query/) | Tells whether a CSS media query matches, and follows it while it changes. |
| [useMediaRecorder](https://glowyx-ui.com/docs/hooks/use-media-recorder/) | Records a camera, a shared screen or a canvas of the page into a file. |
| [useMediaSession](https://glowyx-ui.com/docs/hooks/use-media-session/) | Shows what plays on the lock screen, and lets its buttons drive your player. |
| [useMediaState](https://glowyx-ui.com/docs/hooks/use-media-state/) | Follows a video or audio element: playing, time, length, volume, speed, errors. |
| [useMergedRefs](https://glowyx-ui.com/docs/hooks/use-merged-refs/) | Gives one element to several refs: the caller's, your own and a hook's. |
| [useMoney](https://glowyx-ui.com/docs/hooks/use-money/) | Sets currency, locale and tax wording once for every price below it. |
| [useMotionBudget](https://glowyx-ui.com/docs/hooks/use-motion-budget/) | Says how much may move on the page now: everything, less, or nothing. |
| [useMotionScope](https://glowyx-ui.com/docs/hooks/use-motion-scope/) | Whether the page, or a part of it, has been asked to stand still. |
| [useMutationObserver](https://glowyx-ui.com/docs/hooks/use-mutation-observer/) | Runs your function when other code changes an element's children, text or attributes. |
| [useNotification](https://glowyx-ui.com/docs/hooks/use-notification/) | Tells people with a message of the system when they are in another tab or program. |
| [useNow](https://glowyx-ui.com/docs/hooks/use-now/) | The current time and the current day, ticking only as often as needed, safe on a server. |
| [useObjectUrl](https://glowyx-ui.com/docs/hooks/use-object-url/) | Gives a chosen file an address to show it by, and frees it when it is done with. |
| [useOptimisticValue](https://glowyx-ui.com/docs/hooks/use-optimistic-value/) | Shows a change at once, sends the last one, and goes back when saving fails. |
| [useOverflowItems](https://glowyx-ui.com/docs/hooks/use-overflow-items/) | Finds out how many items of a row fit, so that the rest can go into a menu. |
| [usePageVisible](https://glowyx-ui.com/docs/hooks/use-page-visible/) | Whether the browser tab is visible. |
| [usePanZoom](https://glowyx-ui.com/docs/hooks/use-pan-zoom/) | Moves and enlarges what is in a frame by pointer, wheel, pinch and keys. |
| [usePasskey](https://glowyx-ui.com/docs/hooks/use-passkey/) | Signs in with a passkey or makes one, and turns failures into plain reasons. |
| [usePictureInPicture](https://glowyx-ui.com/docs/hooks/use-picture-in-picture/) | Shows a video in the small window that stays above all others. |
| [usePlatform](https://glowyx-ui.com/docs/hooks/use-platform/) | Tells which system the visitor uses, to put the right download first. |
| [usePlayInView](https://glowyx-ui.com/docs/hooks/use-play-in-view/) | Plays a silent video while it is in view, and lets people have the last word. |
| [usePointerDrag](https://glowyx-ui.com/docs/hooks/use-pointer-drag/) | Follows a finger, pen or mouse over an area, as fractions of its size. |
| [usePosition](https://glowyx-ui.com/docs/hooks/use-position/) | Says where the reader is, how sure that is, and why it isn't known, after a press. |
| [usePreload](https://glowyx-ui.com/docs/hooks/use-preload/) | Loads pictures, sounds and fonts ahead, says how far it is, and when all are there. |
| [usePrevious](https://glowyx-ui.com/docs/hooks/use-previous/) | The value a prop or state had before its last change. |
| [usePrint](https://glowyx-ui.com/docs/hooks/use-print/) | Prints one part of the page as it looks, without the rest. |
| [usePushMessages](https://glowyx-ui.com/docs/hooks/use-push-messages/) | Turns push messages on and off, those that come while your site is closed. |
| [useRecords](https://glowyx-ui.com/docs/hooks/use-records/) | Changes a list at once, sends each change, and puts it back when that fails. |
| [useReducedMotion](https://glowyx-ui.com/docs/hooks/use-reduced-motion/) | Whether the user has asked their system for reduced motion. |
| [useRemembered](https://glowyx-ui.com/docs/hooks/use-remembered/) | Remembers a small choice, such as a panel's width, over visits and tabs. |
| [useResend](https://glowyx-ui.com/docs/hooks/use-resend/) | Lets people ask for an email or code again, with a wait that survives a reload. |
| [useResizeHandle](https://glowyx-ui.com/docs/hooks/use-resize-handle/) | Makes a separator that people drag, or move with the keys, to change a size. |
| [useResizeObserver](https://glowyx-ui.com/docs/hooks/use-resize-observer/) | Runs a function when an element changes its size, without rendering. |
| [useRouterLinks](https://glowyx-ui.com/docs/hooks/use-router-links/) | Lets your router open the plain links of a page, whoever wrote them. |
| [useRovingFocus](https://glowyx-ui.com/docs/hooks/use-roving-focus/) | One tab stop for a group of controls, and arrow keys to move inside it. |
| [useScreenShare](https://glowyx-ui.com/docs/hooks/use-screen-share/) | Shares a screen, a window or a tab, and says when the browser's bar ends it. |
| [useScript](https://glowyx-ui.com/docs/hooks/use-script/) | Loads somebody else's script once, when it is allowed, and says when it is ready. |
| [useScrollLock](https://glowyx-ui.com/docs/hooks/use-scroll-lock/) | Keeps the page behind from scrolling, without a jump, until the last one lets go. |
| [useScrollProgress](https://glowyx-ui.com/docs/hooks/use-scroll-progress/) | Calls you with a number from 0 to 1 as an element travels through the view. |
| [useScrollRestore](https://glowyx-ui.com/docs/hooks/use-scroll-restore/) | Brings a scrolling area back to where it was when people return to a page. |
| [useScrollSpy](https://glowyx-ui.com/docs/hooks/use-scroll-spy/) | Tells which section of a page the reader is in. |
| [useScrollState](https://glowyx-ui.com/docs/hooks/use-scroll-state/) | Tells whether the page or an area is at its start, at its end, and which way it moves. |
| [useScrollSync](https://glowyx-ui.com/docs/hooks/use-scroll-sync/) | Keeps boxes that scroll in step, such as a text and its preview. |
| [useSearchList](https://glowyx-ui.com/docs/hooks/use-search-list/) | Finds items in a list while somebody types, also with a slip of the pen. |
| [useSelection](https://glowyx-ui.com/docs/hooks/use-selection/) | Which rows or cards are chosen: one, all, or a stretch with Shift. |
| [useSendOnLeave](https://glowyx-ui.com/docs/hooks/use-send-on-leave/) | Sends the last words when somebody closes the page or changes the app. |
| [useSharedState](https://glowyx-ui.com/docs/hooks/use-shared-state/) | State that several parts of an app share, without a provider or a package. |
| [useShrinkImages](https://glowyx-ui.com/docs/hooks/use-shrink-images/) | Makes photos smaller in the browser before they are uploaded, one after the other. |
| [useSmoothText](https://glowyx-ui.com/docs/hooks/use-smooth-text/) | Lets text that arrives in lumps appear at an even pace, without falling behind. |
| [useSmsCode](https://glowyx-ui.com/docs/hooks/use-sms-code/) | Takes the one-time code out of a text message, in Chrome with an Android phone. |
| [useSound](https://glowyx-ui.com/docs/hooks/use-sound/) | Plays a short sound for an event, once people have allowed it with a press. |
| [useSpatialFocus](https://glowyx-ui.com/docs/hooks/use-spatial-focus/) | Moves the focus with the four arrows to whatever stands next in that direction. |
| [useSpeech](https://glowyx-ui.com/docs/hooks/use-speech/) | Reads a text aloud with a voice of the device, and tells which word is spoken. |
| [useSpring](https://glowyx-ui.com/docs/hooks/use-spring/) | A number that goes to its target on a spring, and keeps its speed on the way. |
| [useStableCallback](https://glowyx-ui.com/docs/hooks/use-stable-callback/) | A function that keeps its identity and still sees the newest props and state. |
| [useStateMachine](https://glowyx-ui.com/docs/hooks/use-state-machine/) | Names the states something can be in and the events that lead from one to the next. |
| [useSteadyPending](https://glowyx-ui.com/docs/hooks/use-steady-pending/) | Turns a loading flag into one that never flickers: it waits, then stays a moment. |
| [useSteadyValue](https://glowyx-ui.com/docs/hooks/use-steady-value/) | Hands out the same object while its content is the same, so nothing runs again. |
| [useSteps](https://glowyx-ui.com/docs/hooks/use-steps/) | Keeps the place in a list of steps: where you are, what is done, where you may go. |
| [useStepUp](https://glowyx-ui.com/docs/hooks/use-step-up/) | Runs a sensitive action, asks who you are if the server wants it, then runs it again. |
| [useStickToBottom](https://glowyx-ui.com/docs/hooks/use-stick-to-bottom/) | Keeps a scrolling area at its end while it grows, until the reader scrolls away. |
| [useStuck](https://glowyx-ui.com/docs/hooks/use-stuck/) | Tells when a sticky header or column is stuck, such as to give it a shadow. |
| [useTargetRect](https://glowyx-ui.com/docs/hooks/use-target-rect/) | Follows where an element is on screen, also when it mounts late or moves. |
| [useTaskQueue](https://glowyx-ui.com/docs/hooks/use-task-queue/) | Works through many jobs, a few at a time, with pause, order and another try. |
| [useTextFinder](https://glowyx-ui.com/docs/hooks/use-text-finder/) | Finds words in a part of the page and marks them, as Ctrl+F does. |
| [useTextFit](https://glowyx-ui.com/docs/hooks/use-text-fit/) | Finds the largest font size at which a text still fits its box. |
| [useTextFormat](https://glowyx-ui.com/docs/hooks/use-text-format/) | Formats a text while people type it, keeps the caret in its place, and gives you the plain value. |
| [useTextSelection](https://glowyx-ui.com/docs/hooks/use-text-selection/) | The text somebody has selected inside an element, and where it stands. |
| [useTextStream](https://glowyx-ui.com/docs/hooks/use-text-stream/) | Reads an answer as it arrives from your server, and lets people stop it. |
| [useThemeReveal](https://glowyx-ui.com/docs/hooks/use-theme-reveal/) | Lets a new theme spread over the page from the button that chose it. |
| [useThrottledCallback](https://glowyx-ui.com/docs/hooks/use-throttled-callback/) | Calls your function at most once in a while, or once a frame, however often it fires. |
| [useTimeout](https://glowyx-ui.com/docs/hooks/use-timeout/) | Runs something once after a while, unless the component goes away first. |
| [useToggle](https://glowyx-ui.com/docs/hooks/use-toggle/) | On and off, or the next of a few values, with functions safe to hand to onClick. |
| [useTree](https://glowyx-ui.com/docs/hooks/use-tree/) | The state and the keys of a tree: what is open, chosen, ticked and in focus. |
| [useTurnGesture](https://glowyx-ui.com/docs/hooks/use-turn-gesture/) | Follows a finger or a mouse round a middle, for knobs, dials and wheels. |
| [useTween](https://glowyx-ui.com/docs/hooks/use-tween/) | Leads a number to its new value over time, for charts, meters and sums. |
| [useTwoFingers](https://glowyx-ui.com/docs/hooks/use-two-fingers/) | Follows two fingers on an element: how far apart, how far turned, and where. |
| [useUncaughtErrors](https://glowyx-ui.com/docs/hooks/use-uncaught-errors/) | Hears errors nobody caught, in a click or a promise, and tells them to your own service. |
| [useUndo](https://glowyx-ui.com/docs/hooks/use-undo/) | State with undo and redo, in steps that a person would call one step. |
| [useUpload](https://glowyx-ui.com/docs/hooks/use-upload/) | Sends large files in pieces, with pause, progress and going on after a cut. |
| [useVariant](https://glowyx-ui.com/docs/hooks/use-variant/) | Gives each visitor one of several versions, and the same one at the next visit. |
| [useVideoStills](https://glowyx-ui.com/docs/hooks/use-video-stills/) | Takes pictures out of a film in the browser, to choose a cover from. |
| [useViewTime](https://glowyx-ui.com/docs/hooks/use-view-time/) | How long somebody has really looked at an element, in seconds. |
| [useViewTransition](https://glowyx-ui.com/docs/hooks/use-view-transition/) | Moves the page to its new look, and lets one element grow out of another. |
| [useVirtualRows](https://glowyx-ui.com/docs/hooks/use-virtual-rows/) | Works out which rows of a long list are on screen, with rows of any height. |
| [useVoiceRecorder](https://glowyx-ui.com/docs/hooks/use-voice-recorder/) | Records the microphone and hands you the sound, with its permission and its errors. |
| [useWakeLock](https://glowyx-ui.com/docs/hooks/use-wake-lock/) | Keeps the screen from going dark while somebody cooks, presents or scans. |
| [useWebFont](https://glowyx-ui.com/docs/hooks/use-web-font/) | Loads a font when it is first needed and says when it is there. |
| [useWebSocket](https://glowyx-ui.com/docs/hooks/use-websocket/) | A WebSocket that comes back after a cut and tells how it is. |
| [useWhyRender](https://glowyx-ui.com/docs/hooks/use-why-render/) | Writes to the console which prop or state made a component render, in development. |
| [useWindowSize](https://glowyx-ui.com/docs/hooks/use-window-size/) | The width and height of the window, at most once a frame. |
| [useWorker](https://glowyx-ui.com/docs/hooks/use-worker/) | Does heavy work in a worker, so that typing and scrolling stay smooth. |

<!-- /sync:catalogue -->

Missing something? [Request a component](https://github.com/chrisholloway5/glowyx-ui/issues/new?template=component_request.yml).
