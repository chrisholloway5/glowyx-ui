# Component catalogue

Everything in Glowyx UI, by what it is for. The names link to the docs, where each component has a live preview, its code, its props and accessibility notes. The [Roadmap](Roadmap) says what comes next.

Templates aren't in the npm package. Copy one with the shadcn CLI, as in `npx shadcn@latest add https://chrisholloway5.github.io/glowyx-ui/r/analytics-dashboard.json`.

<!-- sync:catalogue -->

## Forms and inputs

| Name | What it is |
|---|---|
| [Button](https://chrisholloway5.github.io/glowyx-ui/docs/components/button/) | A button in six variants, three heights and four icon sizes, with a loading state that keeps focus and its name. |
| [Button Group](https://chrisholloway5.github.io/glowyx-ui/docs/components/button-group/) | Joins buttons, inputs and selects that act together into one shape. |
| [Checkbox](https://chrisholloway5.github.io/glowyx-ui/docs/components/checkbox/) | A checkbox with an indeterminate state, and a group a parent checkbox can check all at once. |
| [Combobox](https://chrisholloway5.github.io/glowyx-ui/docs/components/combobox/) | A select you can type in to filter the options. |
| [Error Summary](https://chrisholloway5.github.io/glowyx-ui/docs/components/error-summary/) | Lists what is wrong with a form after a submit, with a link to each field. |
| [Field](https://chrisholloway5.github.io/glowyx-ui/docs/components/field/) | Wires a control to its label, description and error message, and groups controls in a fieldset. |
| [Form](https://chrisholloway5.github.io/glowyx-ui/docs/components/form/) | A form that shows the error of every wrong field on submit and focuses the first. |
| [Form Layout](https://chrisholloway5.github.io/glowyx-ui/docs/components/form-layout/) | Sections, columns and action rows that keep long forms easy to read. |
| [Input](https://chrisholloway5.github.io/glowyx-ui/docs/components/input/) | A text field with a visible focus ring and an invalid state. |
| [Label](https://chrisholloway5.github.io/glowyx-ui/docs/components/label/) | A form label that dims when its control is disabled. |
| [Number Field](https://chrisholloway5.github.io/glowyx-ui/docs/components/number-field/) | A number input with minus and plus buttons, limits and formatting. |
| [OTP Field](https://chrisholloway5.github.io/glowyx-ui/docs/components/otp-field/) | Boxes for a one-time code that fills from a text message, a paste or typing. |
| [Radio Group](https://chrisholloway5.github.io/glowyx-ui/docs/components/radio-group/) | A set of options where only one can be chosen. |
| [Rating](https://chrisholloway5.github.io/glowyx-ui/docs/components/rating/) | Gives or shows a rating with stars, or with any icon of your own. |
| [Segmented Control](https://chrisholloway5.github.io/glowyx-ui/docs/components/segmented-control/) | One choice out of a few, all visible, that takes effect at once. |
| [Select](https://chrisholloway5.github.io/glowyx-ui/docs/components/select/) | Pick one option, or several, from a list that opens from a button. |
| [Settings List](https://chrisholloway5.github.io/glowyx-ui/docs/components/settings-list/) | Rows of settings, each with its label at one side and its control at the other, for preferences and account pages. |
| [Slider](https://chrisholloway5.github.io/glowyx-ui/docs/components/slider/) | Pick a value or a range by dragging or with the arrow keys. |
| [Spam Trap](https://chrisholloway5.github.io/glowyx-ui/docs/components/spam-trap/) | Keeps simple robots out of a form without a puzzle for people. |
| [Switch](https://chrisholloway5.github.io/glowyx-ui/docs/components/switch/) | An on/off control for settings that take effect at once. |
| [Textarea](https://chrisholloway5.github.io/glowyx-ui/docs/components/textarea/) | A multi-line text field that can grow with its content. |
| [Toggle](https://chrisholloway5.github.io/glowyx-ui/docs/components/toggle/) | A button that stays pressed until it is pressed again. |
| [Toggle Group](https://chrisholloway5.github.io/glowyx-ui/docs/components/toggle-group/) | A row of toggles where one or several can be pressed. |

## Data display

| Name | What it is |
|---|---|
| [Avatar](https://chrisholloway5.github.io/glowyx-ui/docs/components/avatar/) | A person's picture, with their initials when there is no picture, alone or in a group. |
| [Badge](https://chrisholloway5.github.io/glowyx-ui/docs/components/badge/) | A short label for a status, a count or a category. It stays on one line. |
| [Card](https://chrisholloway5.github.io/glowyx-ui/docs/components/card/) | A surface for grouping related content, with header, title, description, action, content and footer parts. |
| [Illustration](https://chrisholloway5.github.io/glowyx-ui/docs/components/illustration/) | The frame for a picture beside a message: its size, colours and movement. |
| [Kbd](https://chrisholloway5.github.io/glowyx-ui/docs/components/kbd/) | A key or a shortcut, drawn as a small key. |
| [Table](https://chrisholloway5.github.io/glowyx-ui/docs/components/table/) | A semantic table with a caption, header, body, footer and sortable columns. |

## Media

| Name | What it is |
|---|---|
| [Avatar Extras](https://chrisholloway5.github.io/glowyx-ui/docs/components/avatar-extras/) | Avatars in more sizes and shapes, with a corner mark or a name beside them. |

## Navigation

| Name | What it is |
|---|---|
| [Accordion](https://chrisholloway5.github.io/glowyx-ui/docs/components/accordion/) | A stack of sections that each open to show more. |
| [Breadcrumbs](https://chrisholloway5.github.io/glowyx-ui/docs/components/breadcrumbs/) | The trail of pages that leads to the current one. |
| [Collapsible](https://chrisholloway5.github.io/glowyx-ui/docs/components/collapsible/) | One section that opens and closes from a trigger. |
| [Nav List](https://chrisholloway5.github.io/glowyx-ui/docs/components/nav-list/) | A vertical list of links with groups, icons, counts and nested levels. |
| [Pagination](https://chrisholloway5.github.io/glowyx-ui/docs/components/pagination/) | Links to the pages of a long list, with the current page marked. |
| [Skip Link](https://chrisholloway5.github.io/glowyx-ui/docs/components/skip-link/) | Lets keyboard users jump past the navigation, straight to the page's content. |
| [Tabs](https://chrisholloway5.github.io/glowyx-ui/docs/components/tabs/) | Panels of content shown one at a time, chosen from a row of tabs. |

## Layout

| Name | What it is |
|---|---|
| [Labelled Separator](https://chrisholloway5.github.io/glowyx-ui/docs/components/labelled-separator/) | A line with a word in it: "or" between two ways to sign in, or a date in a chat. |
| [Layout Item](https://chrisholloway5.github.io/glowyx-ui/docs/components/layout-item/) | A child of Stack or Grid that hugs its content, fills the space or keeps a size. |
| [Scroll Area](https://chrisholloway5.github.io/glowyx-ui/docs/components/scroll-area/) | A scrolling region with a slim scrollbar drawn in the theme. |
| [Separator](https://chrisholloway5.github.io/glowyx-ui/docs/components/separator/) | A thin line between sections, across or down. |
| [Stack](https://chrisholloway5.github.io/glowyx-ui/docs/components/stack/) | Lines things up in a row or a column, with a gap, padding, alignment and wrapping. |

## Overlays

| Name | What it is |
|---|---|
| [Alert Dialog](https://chrisholloway5.github.io/glowyx-ui/docs/components/alert-dialog/) | Asks the user to confirm before an action happens. |
| [Context Menu](https://chrisholloway5.github.io/glowyx-ui/docs/components/context-menu/) | A menu of actions that opens at the pointer on right-click or long press. |
| [Dialog](https://chrisholloway5.github.io/glowyx-ui/docs/components/dialog/) | A window over the page that traps focus and returns it when it closes. |
| [Dialog Host](https://chrisholloway5.github.io/glowyx-ui/docs/components/dialog-host/) | Opens any dialog from code and waits for its answer. |
| [Drawer](https://chrisholloway5.github.io/glowyx-ui/docs/components/drawer/) | A panel that slides in from an edge of the screen and can be swiped away. |
| [Hover Card](https://chrisholloway5.github.io/glowyx-ui/docs/components/hover-card/) | Details of a person or thing, on hover, by keyboard and by touch. |
| [Menu](https://chrisholloway5.github.io/glowyx-ui/docs/components/menu/) | A list of actions that opens from a button. |
| [Popover](https://chrisholloway5.github.io/glowyx-ui/docs/components/popover/) | Extra content or controls in a panel that opens from a button. |
| [Preview Card](https://chrisholloway5.github.io/glowyx-ui/docs/components/preview-card/) | A preview of a link's destination that appears on hover. |
| [Tooltip](https://chrisholloway5.github.io/glowyx-ui/docs/components/tooltip/) | A short visual label that appears when a control is hovered or focused. |
| [Tooltip: arrow, shortcut and reasons](https://chrisholloway5.github.io/glowyx-ui/docs/components/tooltip-extras/) | An arrow, a shortcut, a second line, and the reason why a button is disabled. |

## Feedback

| Name | What it is |
|---|---|
| [Alert](https://chrisholloway5.github.io/glowyx-ui/docs/components/alert/) | A message that stands out from the page, with an optional status. |
| [Alert Actions](https://chrisholloway5.github.io/glowyx-ui/docs/components/alert-actions/) | Buttons, a close button and three looks for Alert. |
| [Callout](https://chrisholloway5.github.io/glowyx-ui/docs/components/callout/) | A note, tip or warning set apart from the text around it, part of the page. |
| [Inline Message](https://chrisholloway5.github.io/glowyx-ui/docs/components/inline-message/) | One short line with a status icon, next to the thing it is about. |
| [Progress](https://chrisholloway5.github.io/glowyx-ui/docs/components/progress/) | A bar that shows how far a task has got, or that it is under way. |
| [Skeleton](https://chrisholloway5.github.io/glowyx-ui/docs/components/skeleton/) | A placeholder in the shape of content that is still loading. |
| [Spinner](https://chrisholloway5.github.io/glowyx-ui/docs/components/spinner/) | A spinning mark that says something is loading. |
| [Toast](https://chrisholloway5.github.io/glowyx-ui/docs/components/toast/) | Short messages at the edge of the screen that go away on their own, or wait for an answer. |

## Charts

| Name | What it is |
|---|---|
| [Bar Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/bar-chart/) | Bars that compare categories or periods, as columns or as ranked rows. |
| [Donut Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/donut-chart/) | Parts of a whole as a ring, with a legend that lists each value and its share. |
| [Line Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/line-chart/) | A trend over an ordered axis, with up to five series, any of which can fill the area beneath it. |
| [Sparkline](https://chrisholloway5.github.io/glowyx-ui/docs/components/sparkline/) | The shape of a trend, small enough to sit beside a number. |

## Text effects

| Name | What it is |
|---|---|
| [Gradient Text](https://chrisholloway5.github.io/glowyx-ui/docs/components/gradient-text/) | Text painted with a slowly moving gradient. The words stay real, selectable text. |

## Background effects

| Name | What it is |
|---|---|
| [Aurora](https://chrisholloway5.github.io/glowyx-ui/docs/components/aurora/) | Soft, drifting light behind your content. |

## Animated icons

| Name | What it is |
|---|---|
| [Chevron Toggle Icon](https://chrisholloway5.github.io/glowyx-ui/docs/components/chevron-toggle-icon/) | A chevron that shows whether something is open or closed. |
| [Copy Check Icon](https://chrisholloway5.github.io/glowyx-ui/docs/components/copy-check-icon/) | A copy symbol that turns into a tick once something is copied. |
| [Favourite Icons](https://chrisholloway5.github.io/glowyx-ui/docs/components/favorite-icons/) | Heart, star, bookmark, thumb and pin that fill when they are chosen. |
| [Icon Swap](https://chrisholloway5.github.io/glowyx-ui/docs/components/icon-swap/) | Changes one icon for another with a short movement, whatever the icons are. |
| [Menu Close Icon](https://chrisholloway5.github.io/glowyx-ui/docs/components/menu-close-icon/) | Menu lines that turn into a cross when the menu opens. |
| [Plus Toggle Icon](https://chrisholloway5.github.io/glowyx-ui/docs/components/plus-toggle-icon/) | A plus that turns into a minus, a cross or a tick. |
| [Send Stop Icon](https://chrisholloway5.github.io/glowyx-ui/docs/components/send-stop-icon/) | A send arrow that turns into a stop square while an answer is written. |
| [Slash Toggle Icons](https://chrisholloway5.github.io/glowyx-ui/docs/components/slash-toggle-icons/) | Eye, microphone, camera, bell and others that are struck through when off. |
| [Task Status Icon](https://chrisholloway5.github.io/glowyx-ui/docs/components/task-status-icon/) | One icon from waiting to working to done or failed. |

## App templates

| Name | What it is |
|---|---|
| [Analytics dashboard](https://chrisholloway5.github.io/glowyx-ui/docs/blocks/analytics-dashboard/) | A sales dashboard you install and make your own: key numbers, charts, a target and recent orders, built from Glowyx's charts and components. |

## Themes

| Name | What it is |
|---|---|
| [Glowyx theme](https://chrisholloway5.github.io/glowyx-ui/docs/themes/theme/) | The default Glowyx UI colours and radius for light and dark mode, including the success, warning, info, glow and chart tokens. |

## Typography

| Name | What it is |
|---|---|
| [Link](https://chrisholloway5.github.io/glowyx-ui/docs/components/link/) | A text link with clear looks for reading, menus and pages outside. |
| [Number Text](https://chrisholloway5.github.io/glowyx-ui/docs/components/number-text/) | Writes numbers, percentages, units and file sizes as the reader's language does. |

## Hooks

| Name | What it is |
|---|---|
| [useAddressState](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-address-state/) | Keeps filters, sorting, tab and page in the address, so Back and links work. |
| [useAudioLevel](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-audio-level/) | Measures how loud a microphone or a player is, from 0 to 1, for drawing a voice. |
| [useDateSettings](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-date-settings/) | One place to set language, time zone, first weekday and clock for all date pieces. |
| [useDeadline](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-deadline/) | Counts down to a moment in time, right even after the computer has slept. |
| [useDismissed](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-dismissed/) | Remembers that somebody closed a thing, and when it may come back. |
| [useDraft](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-draft/) | Keeps a half-filled form on the device and offers it back after a reload. |
| [useEdgeInset](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-edge-inset/) | Lets bars fixed to an edge make room for each other and for what has focus. |
| [useFieldGroup](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-field-group/) | Lets a control made of several inputs act as one inside Field and Form. |
| [useHydrated](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-hydrated/) | Tells whether React has taken over the page, for what only a browser knows. |
| [useInView](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-in-view/) | Whether an element is on screen. |
| [useIsCut](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-is-cut/) | Tells whether a text is cut off by its box, and keeps telling as either changes. |
| [useIsomorphicLayoutEffect](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-isomorphic-layout-effect/) | A layout effect that doesn't warn when a server renders it on React 18. |
| [useMoney](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-money/) | Sets currency, locale and tax wording once for every price below it. |
| [useMotionScope](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-motion-scope/) | Whether the page, or a part of it, has been asked to stand still. |
| [useNow](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-now/) | The current time and the current day, ticking only as often as needed, safe on a server. |
| [useObjectUrl](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-object-url/) | Gives a chosen file an address to show it by, and frees it when it is done with. |
| [useOptimisticValue](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-optimistic-value/) | Shows a change at once, sends the last one, and goes back when saving fails. |
| [useOverflowItems](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-overflow-items/) | Finds out how many items of a row fit, so that the rest can go into a menu. |
| [usePageVisible](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-page-visible/) | Whether the browser tab is visible. |
| [useRecords](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-records/) | Changes a list at once, sends each change, and puts it back when that fails. |
| [useReducedMotion](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-reduced-motion/) | Whether the user has asked their system for reduced motion. |
| [useRemembered](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-remembered/) | Remembers a small choice, such as a panel's width, over visits and tabs. |
| [useResizeHandle](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-resize-handle/) | Makes a separator that people drag, or move with the keys, to change a size. |
| [useScrollProgress](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-scroll-progress/) | Calls you with a number from 0 to 1 as an element travels through the view. |
| [useScrollRestore](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-scroll-restore/) | Brings a scrolling area back to where it was when people return to a page. |
| [useScrollSpy](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-scroll-spy/) | Tells which section of a page the reader is in. |
| [useScrollState](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-scroll-state/) | Tells whether the page or an area is at its start, at its end, and which way it moves. |
| [useStableCallback](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-stable-callback/) | A function that keeps its identity and still sees the newest props and state. |
| [useSteadyPending](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-steady-pending/) | Turns a loading flag into one that never flickers: it waits, then stays a moment. |
| [useSteps](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-steps/) | Keeps the place in a list of steps: where you are, what is done, where you may go. |
| [useTargetRect](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-target-rect/) | Follows where an element is on screen, also when it mounts late or moves. |
| [useVirtualRows](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-virtual-rows/) | Works out which rows of a long list are on screen, with rows of any height. |

<!-- /sync:catalogue -->

Missing something? [Request a component](https://github.com/chrisholloway5/glowyx-ui/issues/new?template=component_request.yml).
