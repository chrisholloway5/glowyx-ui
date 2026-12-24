# Component catalogue

Everything in Glowyx UI, by what it is for. The names link to the docs, where each component has a live preview, its code, its props and accessibility notes. The [Roadmap](Roadmap) says what comes next.

Templates aren't in the npm package. Copy one with the shadcn CLI, as in `npx shadcn@latest add https://chrisholloway5.github.io/glowyx-ui/r/analytics-dashboard.json`.

<!-- sync:catalogue -->

## Forms and inputs

| Name | What it is |
|---|---|
| [Button](https://chrisholloway5.github.io/glowyx-ui/docs/components/button/) | A button in six variants, three heights and four icon sizes, with a loading state that keeps focus and its name. |
| [Checkbox](https://chrisholloway5.github.io/glowyx-ui/docs/components/checkbox/) | A checkbox with an indeterminate state, and a group a parent checkbox can check all at once. |
| [Combobox](https://chrisholloway5.github.io/glowyx-ui/docs/components/combobox/) | A select you can type in to filter the options. |
| [Field](https://chrisholloway5.github.io/glowyx-ui/docs/components/field/) | Wires a control to its label, description and error message, and groups controls in a fieldset. |
| [Form](https://chrisholloway5.github.io/glowyx-ui/docs/components/form/) | A form that shows the error of every wrong field on submit and focuses the first. |
| [Input](https://chrisholloway5.github.io/glowyx-ui/docs/components/input/) | A text field with a visible focus ring and an invalid state. |
| [Label](https://chrisholloway5.github.io/glowyx-ui/docs/components/label/) | A form label that dims when its control is disabled. |
| [Number Field](https://chrisholloway5.github.io/glowyx-ui/docs/components/number-field/) | A number input with minus and plus buttons, limits and formatting. |
| [Radio Group](https://chrisholloway5.github.io/glowyx-ui/docs/components/radio-group/) | A set of options where only one can be chosen. |
| [Select](https://chrisholloway5.github.io/glowyx-ui/docs/components/select/) | Pick one option, or several, from a list that opens from a button. |
| [Slider](https://chrisholloway5.github.io/glowyx-ui/docs/components/slider/) | Pick a value or a range by dragging or with the arrow keys. |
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
| [Kbd](https://chrisholloway5.github.io/glowyx-ui/docs/components/kbd/) | A key or a shortcut, drawn as a small key. |
| [Table](https://chrisholloway5.github.io/glowyx-ui/docs/components/table/) | A semantic table with a caption, header, body, footer and sortable columns. |

## Navigation

| Name | What it is |
|---|---|
| [Accordion](https://chrisholloway5.github.io/glowyx-ui/docs/components/accordion/) | A stack of sections that each open to show more. |
| [Breadcrumbs](https://chrisholloway5.github.io/glowyx-ui/docs/components/breadcrumbs/) | The trail of pages that leads to the current one. |
| [Collapsible](https://chrisholloway5.github.io/glowyx-ui/docs/components/collapsible/) | One section that opens and closes from a trigger. |
| [Pagination](https://chrisholloway5.github.io/glowyx-ui/docs/components/pagination/) | Links to the pages of a long list, with the current page marked. |
| [Tabs](https://chrisholloway5.github.io/glowyx-ui/docs/components/tabs/) | Panels of content shown one at a time, chosen from a row of tabs. |

## Layout

| Name | What it is |
|---|---|
| [Scroll Area](https://chrisholloway5.github.io/glowyx-ui/docs/components/scroll-area/) | A scrolling region with a slim scrollbar drawn in the theme. |
| [Separator](https://chrisholloway5.github.io/glowyx-ui/docs/components/separator/) | A thin line between sections, across or down. |

## Overlays

| Name | What it is |
|---|---|
| [Alert Dialog](https://chrisholloway5.github.io/glowyx-ui/docs/components/alert-dialog/) | Asks the user to confirm before an action happens. |
| [Context Menu](https://chrisholloway5.github.io/glowyx-ui/docs/components/context-menu/) | A menu of actions that opens at the pointer on right-click or long press. |
| [Dialog](https://chrisholloway5.github.io/glowyx-ui/docs/components/dialog/) | A window over the page that traps focus and returns it when it closes. |
| [Drawer](https://chrisholloway5.github.io/glowyx-ui/docs/components/drawer/) | A panel that slides in from an edge of the screen and can be swiped away. |
| [Menu](https://chrisholloway5.github.io/glowyx-ui/docs/components/menu/) | A list of actions that opens from a button. |
| [Popover](https://chrisholloway5.github.io/glowyx-ui/docs/components/popover/) | Extra content or controls in a panel that opens from a button. |
| [Preview Card](https://chrisholloway5.github.io/glowyx-ui/docs/components/preview-card/) | A preview of a link's destination that appears on hover. |
| [Tooltip](https://chrisholloway5.github.io/glowyx-ui/docs/components/tooltip/) | A short visual label that appears when a control is hovered or focused. |

## Feedback

| Name | What it is |
|---|---|
| [Alert](https://chrisholloway5.github.io/glowyx-ui/docs/components/alert/) | A message that stands out from the page, with an optional status. |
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

## App templates

| Name | What it is |
|---|---|
| [Analytics dashboard](https://chrisholloway5.github.io/glowyx-ui/docs/blocks/analytics-dashboard/) | A sales dashboard you install and make your own: key numbers, charts, a target and recent orders, built from Glowyx's charts and components. |

## Themes

| Name | What it is |
|---|---|
| [Glowyx theme](https://chrisholloway5.github.io/glowyx-ui/docs/themes/theme/) | The default Glowyx UI colours and radius for light and dark mode, including the success, warning, info, glow and chart tokens. |

## Hooks

| Name | What it is |
|---|---|
| [useInView](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-in-view/) | Whether an element is on screen. |
| [usePageVisible](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-page-visible/) | Whether the browser tab is visible. |
| [useReducedMotion](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-reduced-motion/) | Whether the user has asked their system for reduced motion. |

<!-- /sync:catalogue -->

Missing something? [Request a component](https://github.com/chrisholloway5/glowyx-ui/issues/new?template=component_request.yml).
