# Component catalogue

Every component in Glowyx UI, and every effect planned for the next release. The names link to the docs, where each component has a live preview, its code, its props and accessibility notes.

## Released

### Forms and inputs

| Component | What it is |
|---|---|
| [Button](https://glowyx-ui.com/docs/components/button/) | A button with variants, sizes and a loading state that keeps focus and its name. |
| [Input](https://glowyx-ui.com/docs/components/input/) | A text field with a visible focus ring and an invalid state. |
| [Textarea](https://glowyx-ui.com/docs/components/textarea/) | A multi-line text field that can grow with its content. |
| [Label](https://glowyx-ui.com/docs/components/label/) | A form label that dims when its control is disabled. |
| [Field](https://glowyx-ui.com/docs/components/field/) | Wires a control to its label, description and error message, and groups controls in a fieldset. |
| [Form](https://glowyx-ui.com/docs/components/form/) | Checks its fields on submit, moves focus to the first wrong one and shows errors from a server. |
| [Checkbox](https://glowyx-ui.com/docs/components/checkbox/) | A checkbox with an indeterminate state, and a group a parent checkbox can check all at once. |
| [Radio Group](https://glowyx-ui.com/docs/components/radio-group/) | A set of options where only one can be chosen. |
| [Switch](https://glowyx-ui.com/docs/components/switch/) | An on/off control for settings that take effect at once. |
| [Slider](https://glowyx-ui.com/docs/components/slider/) | Pick a value or a range by dragging or with the arrow keys. |
| [Select](https://glowyx-ui.com/docs/components/select/) | Pick one option, or several, from a list that opens from a button. |
| [Combobox](https://glowyx-ui.com/docs/components/combobox/) | A select you can type in to filter the options. |
| [Toggle](https://glowyx-ui.com/docs/components/toggle/) | A button that stays pressed until it is pressed again. |
| [Toggle Group](https://glowyx-ui.com/docs/components/toggle-group/) | A row of toggles where one or several can be pressed. |
| [Number Field](https://glowyx-ui.com/docs/components/number-field/) | A number input with minus and plus buttons, limits and formatting. |

### Data display

| Component | What it is |
|---|---|
| [Avatar](https://glowyx-ui.com/docs/components/avatar/) | A person's picture, with their initials when there is no picture, alone or in a group. |
| [Badge](https://glowyx-ui.com/docs/components/badge/) | A short label for a status, a count or a category. |
| [Card](https://glowyx-ui.com/docs/components/card/) | A surface for grouping related content, with header, title, description, action, content and footer parts. |
| [Table](https://glowyx-ui.com/docs/components/table/) | A semantic table with a caption, header, body, footer and sortable columns. |
| [Kbd](https://glowyx-ui.com/docs/components/kbd/) | A key or a shortcut, drawn as a small key. |
| [Separator](https://glowyx-ui.com/docs/components/separator/) | A thin line between sections, across or down. |
| [Skeleton](https://glowyx-ui.com/docs/components/skeleton/) | A placeholder in the shape of content that is still loading. |
| [Progress](https://glowyx-ui.com/docs/components/progress/) | A bar that shows how far a task has got, or that it is under way. |
| [Spinner](https://glowyx-ui.com/docs/components/spinner/) | A spinning mark that says something is loading. |

### Overlays and feedback

| Component | What it is |
|---|---|
| [Alert](https://glowyx-ui.com/docs/components/alert/) | A message that stands out from the page, with an optional status. |
| [Toast](https://glowyx-ui.com/docs/components/toast/) | Short messages at the edge of the screen that go away on their own, or wait for an answer. |
| [Dialog](https://glowyx-ui.com/docs/components/dialog/) | A window over the page that traps focus and returns it when it closes. |
| [Alert Dialog](https://glowyx-ui.com/docs/components/alert-dialog/) | Asks the user to confirm before an action happens. |
| [Drawer](https://glowyx-ui.com/docs/components/drawer/) | A panel that slides in from an edge of the screen and can be swiped away. |
| [Popover](https://glowyx-ui.com/docs/components/popover/) | Extra content or controls in a panel that opens from a button. |
| [Tooltip](https://glowyx-ui.com/docs/components/tooltip/) | A short visual label that appears when a control is hovered or focused. |
| [Preview Card](https://glowyx-ui.com/docs/components/preview-card/) | A preview of a link's destination that appears on hover. |
| [Menu](https://glowyx-ui.com/docs/components/menu/) | A list of actions that opens from a button. |
| [Context Menu](https://glowyx-ui.com/docs/components/context-menu/) | A menu of actions that opens at the pointer on right-click or long press. |

### Navigation and layout

| Component | What it is |
|---|---|
| [Tabs](https://glowyx-ui.com/docs/components/tabs/) | Panels of content shown one at a time, chosen from a row of tabs. |
| [Accordion](https://glowyx-ui.com/docs/components/accordion/) | A stack of sections that each open to show more. |
| [Collapsible](https://glowyx-ui.com/docs/components/collapsible/) | One section that opens and closes from a trigger. |
| [Breadcrumbs](https://glowyx-ui.com/docs/components/breadcrumbs/) | The trail of pages that leads to the current one. |
| [Pagination](https://glowyx-ui.com/docs/components/pagination/) | Links to the pages of a long list, with the current page marked. |
| [Scroll Area](https://glowyx-ui.com/docs/components/scroll-area/) | A scrolling region with a slim scrollbar drawn in the theme. |

### Charts

| Component | What it is |
|---|---|
| [Line Chart](https://glowyx-ui.com/docs/components/line-chart/) | A trend over an ordered axis, with up to five series, any of which can fill the area beneath it. |
| [Bar Chart](https://glowyx-ui.com/docs/components/bar-chart/) | Bars that compare categories or periods, as columns or as ranked rows. |
| [Donut Chart](https://glowyx-ui.com/docs/components/donut-chart/) | Parts of a whole as a ring, with a legend that lists each value and its share. |
| [Sparkline](https://glowyx-ui.com/docs/components/sparkline/) | The shape of a trend, small enough to sit beside a number. |

### Effects

| Component | What it is |
|---|---|
| [Gradient Text](https://glowyx-ui.com/docs/components/gradient-text/) | Text painted with a slowly moving gradient. The words stay real, selectable text. |
| [Aurora](https://glowyx-ui.com/docs/components/aurora/) | Soft, drifting light behind your content. |

## Dashboard block

The [Analytics dashboard](https://glowyx-ui.com/docs/blocks/analytics-dashboard/) is a whole page built from these components. It isn't in the npm package: copy it with `npx shadcn@latest add https://glowyx-ui.com/r/analytics-dashboard.json`.

## Planned for 0.2.0

### Text effects

| Effect | What it does |
|---|---|
| Split Text | Letters or words reveal in sequence |
| Blur Text | Text sharpens into focus |
| Typewriter | Types and deletes text |
| Count Up | Numbers count to a value |
| Scramble Text | Characters resolve out of noise |
| Shimmer Text | A light sweep across text |
| Rotating Text | Cycles through words |

### Backgrounds

| Effect | What it does |
|---|---|
| Particles | Particle field with optional cursor interaction |
| Grid Pattern | Dots or lines with animated highlights |
| Waves | Layered animated waves |
| Beams | Light beams and spotlights |

### Interactive effects

| Effect | What it does |
|---|---|
| Magnetic | Pulls an element toward the cursor |
| Tilt Card | 3D tilt with glare |
| Spotlight Card | A glow that follows the cursor |
| Border Beam | Light travelling around a border |
| Marquee | Infinite scrolling row, pauses on hover |
| Dock | Icon bar that magnifies on hover |
| Click Burst | Particle burst on click |
| Animated List | Items enter one by one |

Missing something? [Request a component](https://github.com/chrisholloway5/glowyx-ui/issues/new?template=component_request.yml).
