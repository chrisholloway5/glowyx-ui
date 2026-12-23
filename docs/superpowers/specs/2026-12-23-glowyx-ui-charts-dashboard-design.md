# Glowyx UI: charts and dashboard (milestone 5), design

Date: 2026-12-23. Status: approved on 2026-12-23 on the owner's behalf, as they delegated (spec §8, §10), after a builder check whose answers are folded in below (§10 lists them). It binds to the spec, the visual-direction doc and milestone 4's Global Constraints, which carry over unless this document says otherwise.

**(mine)** marks a choice the drafter made alone, with its reason. Unmarked statements come from the spec, the visual direction or the code as it stands today.

## 1. Intent

On 2026-12-23 the owner asked for an analytics dashboard they could install, in the style of one they had seen, and chose to have it as an installable block after milestone 4. That became milestone 5 (spec §6, §8). It ships:

- **Glowyx's own chart components,** through both routes like every component.
- **One dashboard block** (`registry:block`) built from those charts and the core components. It is added with `npx shadcn add` and shown in the docs.

The design is original (spec §4): it doesn't name or follow the design the owner saw, and no product's or designer's dashboard was looked at. The milestone ships charts and not only a block because a block alone would hard-code its charts, and people who install it will want the same charts on their other pages.

## 2. Goals, non-goals, anti-goals

Goals:

1. **Four charts,** in the package, the copy registry and the docs, and accessible by default: Line Chart, Bar Chart (columns or horizontal bars), Donut Chart and Sparkline.
2. **Five chart colour tokens,** `chart-1`…`chart-5`, in light and dark. Each is at least 3:1 against every surface a chart sits on.
3. **One block,** `analytics-dashboard`, that lays itself out for phone, tablet and desktop by the width it is given.
4. **Docs:** a page per chart in the existing template, and a block page with a live preview at three widths and a full-page view.

Non-goals for v1 (any of them can come later):

- **Chart types:** stacked bars or areas, pie, scatter, radar, heatmap, funnel, gauge, map and candlestick charts.
- **Axes and scales:** dual axes, time scales (x is ordered and evenly spaced), log scales, and y ranges that leave out zero (Sparkline aside).
- **Interaction:** zoom, brush and pan; clicking or selecting points; legend toggles; and synced cursors.
- **Data and output:** streaming, canvas rendering, and export to an image or CSV.
- **Other:** entrance animations, and more blocks.

Anti-goals (spec §4):

- **Pretty but inaccessible.** Every chart has a name and a text alternative holding every value. Every value shown on hover can be reached from the keyboard and on touch. Series never differ by colour alone. The one exception is Sparkline, which shows only the shape of a trend beside a number the page states in text (§6.4). Without `label` it is decorative and hidden. With `label` it is an image whose name says the trend in words, because 30 numbers read aloud would not say what its shape shows.
- **Heavy for everyone.** No new runtime dependency. Importing Button bundles no chart code. Each chart tree-shakes alone, within a size budget (§9.5).
- **Copying.** No product's or designer's dashboard or chart style is re-created, and shadcn's chart (a Recharts wrapper) is not followed. Generic names such as Line Chart are fine.
- **Breaking server rendering.** Charts draw in the server's HTML, and nothing touches `window` or `document` at import time.

## 3. Constraints

- **React `^18.2 || ^19`:** use `forwardRef` and `useId`, and nothing only React 19 has. Charts have no keyframes, so they need no `<style>` element.
- **Base UI 1.10** has no chart primitive. Chart roots are plain elements built with `usePart` (`hooks/use-part.ts`), as Card's are. The block uses the Base UI-backed ToggleGroup, Progress, Avatar and Scroll Area.
- **Tailwind 4:** utilities live inside the components, with `cn` merging the caller's `className` last. No class is built from pieces, so series colours and positions travel as inline styles and CSS custom properties, and per-series styles are literal `Record`s.
- **Tokens** use shadcn's names. Extras reach copy users through each item's `cssVars`, and every `var()` has a fallback.
- **Style attributes:** charts set sizes, positions and colours in style attributes, as Base UI's positioned parts already do. The docs' CSP note covers this.
- **One source, both routes:** chart files live in `packages/ui/src`, and registry items are generated from them. `registry:check` installs every item into a fresh Vite + Tailwind 4 + shadcn app and builds it.
- **`"use client"`** opens every file in `src/components/**` and `src/hooks/**`, and no file in `src/lib/**`. check-dist enforces it.
- **Prebuilt route:** `styles.css` holds every utility the components use. Its e2e checks run with no base styles and under an unlayered reset, and must hold in any font, because Linux CI's fallback serif is wider than the fixture's Georgia.
- **Server rendering:** nothing touches `window` or `document` at module scope, and ResizeObserver runs only in effects. Server and browser HTML are identical: the docs' static export renders every example in Node, and a hydration mismatch is an error.
- **WCAG 2.2 AA,** especially 1.1.1, 1.3.1, 1.4.1, 1.4.3, 1.4.10 (reflow at 320 CSS px), 1.4.11 (3:1 for marks the reader needs), 1.4.13, 2.1.1, 2.4.7, 2.4.11 and 4.1.2.
- **Motion and browsers:** every 150 ms transition carries `motion-reduce:transition-none`. Safari 16.4+, Chrome 111+ and Firefox 128+, so container queries, `:has()` and `color-mix()` are available.

## 4. Approaches

| | A. Our own SVG + HTML, no dependency | B. d3-scale + d3-shape for the maths | C. A chart library, such as Recharts |
|---|---|---|---|
| **Install weight** | Nothing added | d3-scale and d3-shape, plus d3-array, -format, -interpolate, -color, -time, -time-format, -path and internmap, for every package user | A large tree for every package user. As a copy-route-only peer, package users get no charts |
| **Bundle** | Our code only. Budget: 15 kB gzipped for all four (§9.5) | Our code plus the d3 functions used. Tree-shakes well | Much more code on any page with a chart |
| **Accessibility** | Entirely ours (§5.6) | Same as A: d3 only does the maths | The library's keyboard layer and SVG roles, hard to bend to ours |
| **API** | Our parts style | Our parts style | The library's components and config, wrapped |
| **Server rendering** | The finished chart is in the server's HTML, with no measuring (§5.9) | Same as A | Responsive containers measure in the browser, so the server's HTML usually has no chart |
| **Copy route** | Two small internal items | Every chart item adds the d3 packages to the user's app | Needs a package glowyx-ui doesn't depend on, which `collectDependencies` refuses today |
| **Upkeep** | About 300 lines of known maths (nice ticks, a monotone curve, arcs, rounding), unit-tested | Less maths, more dependency updates | Upstream breaking releases |
| **Originality** | Ours | Ours | Converges on shadcn's chart |

**Recommendation: A.** It adds nothing to anyone's install, keeps accessibility in our hands, draws finished charts in the server's HTML, keeps the API style, and ships through the copy route with no extra packages. Four chart types don't justify ten d3 packages, and C breaks two anti-goals.

## 5. What every chart shares

### 5.1 Files and registry items

| File | Holds | Registry item |
|---|---|---|
| `src/lib/chart-utils.ts` | Pure, no directive: scales, nice ticks, line and area paths, arcs, shares, label strides, Intl formatters, per-series style Records, the default colour list and the chart types | `chart-utils` (registry:lib). The barrel exports its types, not its functions |
| `src/components/charts/chart-parts.tsx` | `"use client"`. Internal: `useChartCursor`, the legend, tooltip, axes and hidden data table | `chart-parts`: item type registry:component, file type registry:ui. Not in the barrel, and no docs page |
| `src/components/charts/{line-chart,bar-chart,donut-chart,sparkline}.tsx` | The four charts, each with a `.test.tsx` beside it | One registry:ui item each, exported from the barrel |
| `src/styles/tokens.css`, `theme.css`, `tokens.test.ts` | `chart-1…5` (§5.4) | Shipped in `cssVars` |
| `apps/docs/src/blocks/analytics-dashboard/` | The block (§7) | `analytics-dashboard` (registry:block) |

- **The `charts/` folder** sits beside `ui/` and `effects/`, because charts are their own category in §6. The registry already maps everything under `components/` to the user's `ui` folder, and the prebuilt stylesheet already scans `../components` and `../lib`.
- **chart-parts is a `registry:component` (mine).** The docs test "documents every registry item that is a component" counts `registry:ui` items, and these parts aren't for direct use. Its file stays `registry:ui`, so it lands beside the charts that import it.
- **Registry order:** the four charts and then `chart-parts` go after `aurora`; milestone 6's effects go in before them, as in §6. `chart-utils` goes with the libs, and `analytics-dashboard` comes last.

### 5.2 API rules

- **One props-driven component per chart,** as Progress is: you pass data and options, and the chart draws its own legend, axes, tooltip and table. **(mine)** A chart assembled from parts could leave out its name or its table. Props keep every chart accessible by construction, and v1's API small.
- **Parts:** roots come from `usePart`: a `figure` for Line, Bar and Donut, and a `span` for Sparkline. Each takes `render`, merges `className` last, forwards `ref` (`HTMLElement`) and spreads the rest. Charts take no children.
- **Slots:** `data-slot` is on every part, with the root as `<component>` and each part as `<component>-<part>` (lists in §6). Series marks also carry `data-series="<key>"`, so `[&_[data-series=revenue]]:` can style one series.
- **Built-in text** is props with English defaults: `emptyLabel` and `noValueLabel` ("No data"); `indexLabel` (the index key, as written); and Donut's `otherLabel`, `totalLabel` and `shareLabel` ("Other", "Total", "Share"). `label`, the accessible name, is required, because no default could be right.
- **No function props (mine).** Every prop is serialisable, so a server component can render a chart from data it fetched.
- **Formatting:** `locale?: Intl.LocalesArgument`. Without it, a chart formats in `"en-US"` on the server and while it hydrates, then in the visitor's locale. That is what Base UI's Progress, Meter and Slider do (`utils/useFormatLocale.js`), so server and browser HTML always match. chart-parts holds its own small hook for this, because Base UI's is internal. Passing `locale` fixes the language everywhere. `format?: Intl.NumberFormatOptions` formats values everywhere. `axisFormat?` formats ticks, and defaults to `format` plus `notation: "compact"` and at most one fraction digit ("$12.5K").
- **Types:** charts are generic over the row type, so keys autocomplete and typos fail to compile. The type parameter is `<T extends object>`, which accepts an `interface Sale` that a `Record` constraint would refuse. `forwardRef` drops generics, so each chart is cast to a generic call signature. **(mine)** That is the one exception to the plans' `Part<P, E>` notation.

### 5.3 Data shape

```ts
type NumericKey<T> = { [K in keyof T]-?: T[K] extends number | null | undefined ? K : never }[keyof T] & string;
interface ChartSeries<K extends string = string> {
  key: K;          // the field holding this series' numbers
  label: string;   // its name in the legend, tooltip, data cursor and table
  color?: string;  // any CSS colour; default var(--chart-<n>, <light value>)
}
// Line Chart and Bar Chart take:
data: readonly T[];                       // one row per x position or category, in the caller's order
index: keyof T & string;                  // the field naming each row (a string or number, shown as written)
series: readonly ChartSeries<NumericKey<T>>[];
```

- **Values:** a finite number is drawn; `null`, `undefined`, a missing field and `NaN` count as missing. Charts never sort.
- **Dates:** the caller formats them, because there is no time scale.
- **Size:** charts are built for dashboard-sized data, up to a few hundred points per series. The docs suggest aggregating anything larger.

### 5.4 Colour tokens

`--chart-1`…`--chart-5` take shadcn's own names, so a copied chart picks up a user's existing shadcn chart colours. **(mine)** The first three are the brand's three glows (cobalt, coral and sun), each deepened in light mode until it reaches 3:1 on white. Teal and plum make five. Contrast is culori's `wcagContrast`, as tokens.test.ts computes it.

| Token | Light | ≈ hex | vs card / background / popover | Dark | ≈ hex | vs card / background / popover |
|---|---|---|---|---|---|---|
| `chart-1` cobalt (= `primary`) | `oklch(0.5 0.22 265)` | #2351de | 6.38 / 6.20 / 6.38 | `oklch(0.7 0.16 265)` | #6d9aff | 6.78 / 7.23 / 6.51 |
| `chart-2` coral | `oklch(0.59 0.17 38)` | #cd4f24 | 4.43 / 4.31 / 4.43 | `oklch(0.72 0.15 38)` | #f27f5c | 7.03 / 7.49 / 6.75 |
| `chart-3` sun | `oklch(0.65 0.13 82)` | #b68611 | 3.28 / 3.19 / 3.28 | `oklch(0.87 0.14 90)` | #f8d05c | 12.44 / 13.25 / 11.93 |
| `chart-4` teal | `oklch(0.6 0.09 195)` | #2b9191 | 3.78 / 3.68 / 3.78 | `oklch(0.8 0.1 190)` | #67d2cc | 10.30 / 10.97 / 9.88 |
| `chart-5` plum | `oklch(0.42 0.14 330)` | #752870 | 9.14 / 8.88 / 9.14 | `oklch(0.6 0.15 330)` | #b05baa | 4.33 / 4.61 / 4.16 |

- **Gamut:** all are inside sRGB except dark `chart-1`, which is `primary`'s existing dark value. **(mine)** It is kept so the main series and the primary buttons are the same blue.
- **Telling them apart** (CIEDE2000, under culori's protan, deutan and tritan simulations). Cobalt and coral, the two most used, stay at least 44 apart in every simulation. The closest pair is coral and sun in light mode (9.4 under tritan, 13.2 under deutan), and cobalt and plum in dark mode (14.5). Colour is never the only cue anyway (§5.5).
- **Meaning:** coral sits 10 from `destructive`, but series colours only tell series apart. They never mean good or bad; status colours and words do that. Chart colours are for marks, never text, which stays `foreground` or `muted-foreground`.
- **Surfaces:** light `chart-3` is 2.88:1 on `muted`, so no chart draws a mark on `muted`. Tooltips sit on `popover`. The band behind the active category is `foreground` at 3%, which keeps light `chart-3` at 3.09:1.
- **Other chart colours:** gridlines are `border` (decorative), the zero line is `foreground` at 30%, Donut's "Other" is `muted-foreground`, and the focus ring is `ring`.
- **Wiring:** `tokens.css` gains both blocks, and `theme.css` maps `--color-chart-1…5`. `tokens.test.ts` adds the five to `colourTokens`, and each against background, card and popover to `nonTextPairs`. `cssVarsFor` ships all five with any item whose source mentions `--chart-[1-5]`, as the glow rule does; chart-utils holds the default colour list, and §9.4 checks that the tokens arrive.
- **Reading them:** components use `var(--chart-1, oklch(0.5 0.22 265))` and so on, never `bg-chart-1`, so a chart still draws in an app whose `@theme` lacks the mapping.
- **Users' own tokens:** the shadcn CLI keeps tokens a user already has, so their own `chart-1…5` win. The docs say to check those at 3:1 against their card.

### 5.5 Telling series apart without colour

- **Line Chart:** all lines are 2px, styled by series index: (1) solid, (2) dashed `6 4`, (3) dotted `2 3` with round caps, (4) long dash `12 4`, (5) dash-dot `8 3 2 3`.
- **Bar Chart:** (1) solid; (2) outlined, the colour at 30% inside a 1.5px border of the full colour; (3) hatched, 135° stripes inside the same border. Bars in a group always run in legend order.
- **Swatches** in the legend and tooltip draw the same line sample or fill.
- **Donut Chart** segments run clockwise from 12 o'clock in legend order. Its legend is a table of label, value and share.
- **Every data table** names each series in words.
- **Limits:** Line Chart takes up to five series, and Bar Chart up to three. Past that, colours and styles repeat, and the docs say the chart gets hard to read. **(mine)** There is no runtime warning, because the library has no development-only warning path.

### 5.6 Accessibility (Line Chart and vertical Bar Chart)

- **Name:** the root `figure` has `aria-label={label}`; a caller's `aria-labelledby` (such as a CardTitle's id) wins. `description` renders a visually hidden paragraph that the figure and the data cursor reference with `aria-describedby`. The drawing (SVG, axes, legend, tooltip, guide and dots) is `aria-hidden`.
- **The data cursor** is the chart's one tab stop: a visually hidden native `<input type="range">` in the plot, with `aria-label={label}`, `min=0`, `max=n−1`, `step=1` and the active index as its value. It has `dir="ltr"`, because plots don't mirror (§5.8), and no `name`, so it is never submitted. Its `aria-valuetext` reads "Tue 9 Dec: This period $1,840, Previous period $1,610"; a missing value reads `noValueLabel`.
- **Why a range input (mine):** points as tab stops would make a dashboard tedious to tab through. Every screen reader announces a range input as a slider and reads its value text as it changes, and touch screen readers can adjust it (VoiceOver swipes up and down).
- **Why not Base UI's Slider:** it renders a hidden range input inside its thumb for the same reasons, but its value moves only while a visible thumb is pressed and dragged. A chart's cursor must follow hover, and leave the page free to scroll on touch.
- **Keys and focus:** arrows, Home and End are the browser's own. The chart handles Page Up and Page Down itself (a tenth of the points, at least one), so every browser agrees. Escape hides the tooltip until the next key or pointer move, and Tab leaves. Focus selects the latest point, and the plot draws the full-strength ring: `rounded-md has-[input:focus-visible]:ring-[3px] has-[input:focus-visible]:ring-ring`.
- **The data table:** a `<table class="sr-only">` follows the plot. It has `<caption>{label}</caption>`, column headers for `indexLabel` and each series' label, and a `th scope="row"` per row before the formatted values; gaps read `noValueLabel`. **(mine)** It stays hidden rather than toggled into view: a visible table belongs to the page (the block's Chart and Table switch shows how), and the chart keeps a fixed height.
- **Pointer and touch:** hover selects the nearest point, and leaving hides the tooltip unless the cursor has focus. On touch, a tap or a sideways slide selects a point; the plot is `touch-action: pan-y`, so vertical scrolling still works; a press outside, or Escape, hides the tooltip. The input's value follows the pointer, so pointer and screen reader never disagree.
- **No data:** there is no cursor and no table, and the plot shows `emptyLabel` as text.

### 5.7 Tooltip

- **When:** on hover, keyboard focus and touch. It never holds anything the table lacks.
- **Look:** the popover surface (`rounded-lg border border-border bg-popover text-popover-foreground`, `popupClasses.shadow`, `text-xs`, `pointer-events-none`, `max-w-[min(16rem,100%)]`). A `font-medium` header holds the row's label, then a row per series holds its swatch, label and value (`tabular-nums`, end-aligned). **(mine)** It holds more than the dark Tooltip label suits, and the chart colours are pinned against `popover`, not `foreground`.
- **Placement, with nothing measured:** on a plot at least 28rem wide, it sits beside the active point, on the roomier side. On a narrower plot, it runs along the top at `left: x%` with `translate: -x%`, so it slides with the point and never leaves the plot.
- **WCAG 1.4.13:** it is dismissible (Escape), hoverable (it sits inside the hover area and lets the pointer through) and persistent (it stays until the pointer or focus leaves, or Escape is pressed).
- **Not Base UI's Tooltip,** which anchors to a trigger and opens in a portal. Here the anchor is a point that moves under the pointer.

### 5.8 Axes, labels and size

- **Size:** Line Chart and vertical Bar Chart roots are `h-64` by default, and `className` resizes them (`h-80`, `@4xl:h-72`). The plot fills what the legend and x labels leave.
- **Containers:** Line, Bar and Donut roots are `@container` (inline-size), so their parts respond to the chart's own width, and a chart in a narrow card behaves as on a phone. Inline-size containers don't size from their content, so in a flex row a chart needs `flex-1` or a width; the docs say so.
- **y axis:** three to six "nice" ticks (1, 2, 2.5 or 5 × 10ⁿ), for about four intervals. The domain always includes 0, and all-zero data gets 0–1. Gridlines are `border`, with a stronger zero line when there are negatives.
- **y labels:** right-aligned in a left gutter, in `text-xs text-muted-foreground tabular-nums`. Each is centred on its gridline, and the plot has top padding for the top one. The gutter is the longest label's length in `ch` plus 1ch, so it needs no measuring. **(mine)** Tabular digits are 1ch wide, and the extra ch covers "$" and "K".
- **x labels:** `text-xs text-muted-foreground`, each placed at its x with `translate: -x%`, so the first and last hug the plot's edges. Line Chart points span the plot edge to edge, and Bar Chart labels sit under each category's centre.
- **Thinning:** the server shows at most six labels, every s-th one counted back from the latest point, so the latest is always labelled. After mount, a ResizeObserver measures them and picks the smallest stride that leaves 8px between neighbours, and picks again on resize. Without ResizeObserver, or at zero width (a hidden tab panel), the server's labels stay.
- **No overlap:** labels never overlap or leave the axis. Before measuring, each is cut with an ellipsis to its slot; after, the stride is chosen so none needs cutting. The full text is always in the tooltip, cursor and table. **(mine)** Measuring holds in any font, which container queries alone can't promise, and the server's HTML is readable already.
- **Right to left (mine):** plots (Line, vertical bars, the ring and Sparkline) don't mirror, so their marks, axes and arrow keys follow the screen. Text parts (the legend, tooltip, tables and horizontal bar rows) follow the page's direction, with `text-start`. Mirroring time axes is a design job of its own, and the docs say plots don't mirror in v1.

### 5.9 Server rendering

- **Geometry** is computed during render from props alone, so the server's and browser's HTML match.
- **The SVG** holds only lines, areas and gridlines. It uses `viewBox="0 0 100 100"`, `preserveAspectRatio="none"` and `vector-effect: non-scaling-stroke`, so it stretches to any box with true line widths and dashes.
- **HTML** holds everything that must stay round or readable: dots, bars, labels, the tooltip and the guide. It is placed in percentages, so nothing is measured before the first paint. Gradient ids come from `useId`.
- **Locale:** without `locale`, numbers are formatted in `"en-US"` until hydration ends, then in the visitor's locale (§5.2), so there is never a hydration mismatch. The docs suggest passing `locale` so the numbers are in one language from the first paint. Every docs example and the block pass `"en-US"`.
- **After hydration,** Line Chart and vertical Bar Chart gain the cursor, the tooltip and label thinning. Horizontal Bar Chart, Donut Chart and Sparkline are complete in the server's HTML; only Donut's hover emphasis needs JavaScript.

### 5.10 Motion

- **No entrance animation, and nothing that loops (mine).** A dashboard is looked at daily, so motion on every visit gets in the way, and an honest chart shows its data at once.
- **When data changes** (as with the block's period switch), bars and donut segments move over 150 ms.
- **Lines and areas swap at once.** A path morphs only between shapes with the same number of points, and not in every target browser.
- **The tooltip, guide and dots** follow the pointer instantly.
- **Reduced motion:** every transition carries `motion-reduce:transition-none`.

### 5.11 Edge cases

| Case | Line Chart | Bar Chart | Donut Chart | Sparkline |
|---|---|---|---|---|
| **Empty, or all missing** | `emptyLabel`, centred; no cursor, legend or table | Same as Line Chart | `emptyLabel` in place of the ring and legend | Draws nothing, but keeps its size |
| **One row** | A centred dot; the cursor has one stop | One centred group, bars at most 3rem wide | A full ring | A centred dot |
| **Missing values** | Gaps in the line and area; a point alone between gaps is a dot; the tooltip and table show `noValueLabel` | No bar, and `noValueLabel` | Not drawn; listed with `noValueLabel` and no share | A gap |
| **Negative values** | The domain spans them, areas fill to zero, and the zero line is stronger | Bars hang below zero, rounded at the bottom; horizontal bars grow toward the start | Not drawn, because a share can't be negative; listed with the value and no share | Only the shape matters (minimum to maximum) |
| **All equal** | A flat line at that value | Equal bars | Equal shares | A flat line at mid-height |
| **Long labels** | x labels cut to their slot, with the full text in the tooltip, cursor and table; the legend and tooltip wrap | Vertical: as Line Chart. Horizontal: `line-clamp-2`, with the full text in the DOM | The legend wraps | No labels |
| **320px wide** | A gutter of about 5ch, thinned labels, and the tooltip along the top | Up to 12 groups of 3, each bar at least 2px | The legend moves below the ring | Sized by `className` |
| **Too many series** | Colours and styles repeat past 5 | Fills repeat past 3 | The smallest merge into "Other" past `maxSegments` | One series only |
| **Reduced motion** | Nothing moves | Changes are instant | Changes are instant | Never moves |
| **Forced colours (mine)** | Lines, the guide and dots draw in `CanvasText` via `forced-colors:` | Every bar keeps a 1px border, so it stays visible | Segments draw in `CanvasText`, and the gaps keep them apart | The line draws in `CanvasText` |

The forced-colours rules exist because HTML bars drawn as backgrounds would otherwise vanish.

## 6. The charts

### 6.1 Line Chart (`line-chart`)

A trend over an ordered x axis: one to five series, any of which can fill the area beneath it.

```ts
interface LineChartSeries<K extends string = string> extends ChartSeries<K> { area?: boolean }
interface LineChartOwnProps<T extends object> {
  data: readonly T[]; index: keyof T & string; series: readonly LineChartSeries<NumericKey<T>>[];
  label: string;                  // the name of the chart, its cursor and its table
  description?: string;           // what it shows, read after the name
  curve?: "smooth" | "linear";    // default "smooth"
  legend?: boolean;               // default: series.length > 1
  format?: Intl.NumberFormatOptions; axisFormat?: Intl.NumberFormatOptions; locale?: Intl.LocalesArgument;
  indexLabel?: string; noValueLabel?: string; emptyLabel?: string;
}
type LineChartProps<T extends object> = LineChartOwnProps<T> & Omit<PartProps<"figure">, "children">;
```

- **Parts, in DOM order:** `line-chart` holds `line-chart-legend` (when shown), `line-chart-plot`, `line-chart-x-axis` (with `line-chart-x-label` ×n), `line-chart-description` (when given) and `line-chart-table`. The plot holds `line-chart-y-axis` (with `line-chart-tick` ×n), `line-chart-svg`, `line-chart-cursor`, `line-chart-guide`, a `line-chart-dot` per series and `line-chart-tooltip`. The SVG holds `line-chart-grid` ×n, then `line-chart-area` per area series, then `line-chart-line` per series.
- **Curve:** `"smooth"` is a monotone cubic (Steffen or Fritsch–Carlson). It passes through every point and never overshoots, so it adds no false peaks. **(mine)** It reads softer, and stays exact at every point.
- **Area:** the series colour runs from 24% at the top of the area to 0 at its base. **(mine)** It is the one gradient: the theme's glow, used once.
- **Active point:** each series gets a 10px dot, with a 2px `card` ring and a 6px halo of the series colour at 20%, and a 1px vertical guide in `foreground` at 20% marks the point. **(mine)** The glow goes where the reader looks.

### 6.2 Bar Chart (`bar-chart`)

`orientation` is `"vertical"` (the default: columns over categories or time) or `"horizontal"` (ranked rows, for long names).

```ts
interface BarChartOwnProps<T extends object> {
  data: readonly T[]; index: keyof T & string; series: readonly ChartSeries<NumericKey<T>>[];  // one to three
  label: string; description?: string;
  orientation?: "vertical" | "horizontal";   // default "vertical"
  legend?: boolean;                          // default: series.length > 1
  format?: Intl.NumberFormatOptions; axisFormat?: Intl.NumberFormatOptions /* vertical only */; locale?: Intl.LocalesArgument;
  indexLabel?: string; noValueLabel?: string; emptyLabel?: string;
}
type BarChartProps<T extends object> = BarChartOwnProps<T> & Omit<PartProps<"figure">, "children">;
```

- **Vertical behaviour:** accessibility, the cursor and the tooltip follow §5.6–5.7, stepping category by category. The root is `h-64`.
- **Vertical bars:** each category gets an equal band, and its bars fill 80% of it, 2px apart, never wider than 3rem. The active category gets a band behind it in `foreground` at 3% (never `muted`, §5.4).
- **Corners:** the value end is rounded with `rounded-t-[calc(var(--radius)/4)]` (4px at the default radius), or `rounded-b-…` below zero, and the base stays square. **(mine)** The corners are friendly but small enough that the edge still reads as the value; the theme's `rounded-sm` is 12px, too round for a 5px bar. Chart bars aren't Progress bars, which stay `rounded-full`.
- **Vertical parts:** `bar-chart` holds `bar-chart-legend`, `bar-chart-plot`, `bar-chart-x-axis` (with `bar-chart-x-label`), `bar-chart-description` and `bar-chart-table`. The plot holds `bar-chart-y-axis` (with `bar-chart-tick`), `bar-chart-grid`, `bar-chart-group` (with `bar-chart-bar`), `bar-chart-cursor` and `bar-chart-tooltip`.
- **Horizontal is a list, not a plot:** a `ul` holds an `li` per row: its label, then per series a decorative bar (`aria-hidden`) and the value as text. With more than one series, each value is preceded by its series name, visually hidden. Every value is visible, so there is no cursor, tooltip or hidden table. **(mine)** Nothing waits behind hover.
- **Horizontal layout:** at 28rem or wider, labels sit in a 6–12rem column beside the bars; narrower, above them. Labels wrap to two lines. Values have their own end-aligned column, so bars never cover them. Bars round their end with `rounded-e-[calc(var(--radius)/4)]`, and the root grows with its rows.
- **Horizontal parts:** `bar-chart` holds `bar-chart-legend` and `bar-chart-list`. The list holds `bar-chart-row` ×n, each with `bar-chart-row-label`, `bar-chart-bar` and `bar-chart-value`.

### 6.3 Donut Chart (`donut-chart`)

Parts of a whole: up to five segments, plus "Other".

```ts
interface DonutChartOwnProps<T extends object> {
  data: readonly T[]; index: keyof T & string;               // the segment's name
  series: Omit<ChartSeries<NumericKey<T>>, "color">;           // the one number, and its column header
  label: string; description?: string;
  colors?: readonly string[];                                  // per segment; default chart-1…chart-5
  maxSegments?: number;                                        // default 5; the smallest of the rest merge into Other
  otherLabel?: string; totalLabel?: string; shareLabel?: string;  // "Other", "Total", "Share"
  format?: Intl.NumberFormatOptions; locale?: Intl.LocalesArgument;
  indexLabel?: string; noValueLabel?: string; emptyLabel?: string;
}
type DonutChartProps<T extends object> = DonutChartOwnProps<T> & Omit<PartProps<"figure">, "children">;
```

- **The ring:** a square SVG (`meet`, so circles stay round), at most 12rem across. Each segment is a `circle` stroked 18% of the diameter thick; its `stroke-dasharray` is in user units (2πr), so transitions work everywhere. Segments are 2px apart and run clockwise from 12 o'clock, in data order after merging. "Other" is `muted-foreground`.
- **The centre** shows the total in `text-2xl font-semibold tabular-nums`, above `totalLabel` in `text-xs text-muted-foreground`. Hovering a segment or a legend row dims the others to 35% and shows that row's label and share in the centre. The hover is pointer only and `aria-hidden`, because the legend holds it all.
- **The legend is a real `<table>` (mine):** one element is both legend and text alternative, so nothing is duplicated or drifts. A visually hidden header row holds `indexLabel`, `series.label` and `shareLabel`. Each row holds a `th scope="row"` (swatch and label), then the value and the share, and a visually hidden footer row holds the total. The legend sits beside the ring when the chart is at least 24rem wide, and below it when narrower.
- **Shares** use largest-remainder rounding, so they add up to 100%. **(mine)** A legend that sums to 99% reads as a mistake.
- **Accessibility:** the figure is named by `label`, and has no tab stop: every value is in the legend.
- **Parts:** `donut-chart` holds `donut-chart-ring`, `donut-chart-legend` and `donut-chart-description`. The ring holds `donut-chart-svg` (with `donut-chart-segment` ×n) and `donut-chart-center`. The legend holds `donut-chart-row` ×n, each with a `donut-chart-swatch`.

### 6.4 Sparkline (`sparkline`)

The shape of a trend, beside a number, with no axes, tooltip or tab stop.

```ts
interface SparklineOwnProps {
  data: readonly (number | null)[];
  label?: string;   // given: role="img", named by it; omitted: aria-hidden, decorative
  area?: boolean;   // default false
  color?: string;   // default var(--chart-1, …)
}
type SparklineProps = SparklineOwnProps & Omit<PartProps<"span">, "children">;
```

- **Root and drawing:** the root is a `span`, `inline-block h-8 w-24 align-middle` by default and resized by `className`; it isn't a container, because its size is fixed. It draws a 1.5px line that keeps its width as the SVG stretches, an optional area glow, and a 6px dot with a `card` ring on the latest value.
- **y range:** from the data's minimum to its maximum. **(mine)** It is the one chart that leaves out zero, because from zero most sparklines are flat lines.
- **Without `label` it is decorative (mine).** The number and change printed beside it carry the meaning, as in the block.
- **Parts:** `sparkline` holds `sparkline-svg` (with `sparkline-area` and `sparkline-line`) and `sparkline-dot`.

**Why these four:** they answer what an analytics dashboard asks: how it's trending (Line Chart), how categories or periods compare (vertical Bar Chart), what ranks highest (horizontal Bar Chart), what it's made of (Donut Chart), and the trend beside a number (Sparkline). Everything in the non-goals is rarer in dashboards, or much larger to do well.

## 7. The dashboard block (`analytics-dashboard`)

**Subject (mine): sales analytics for a small online shop that sells homeware,** with no brand name. Money and orders are understood by everyone, and the numbers exercise currency, counts, averages and rates. The docs' Table example, from milestone 4, shows "Recent orders" with payment statuses, so the block and the component pages feel like one product.

**Name:** the item is `analytics-dashboard`, in the owner's words, and the component is `AnalyticsDashboard`, which takes only `className` and the root's props. **(mine)** Registry URLs get saved, so the name shouldn't change later.

### 7.1 Regions, top to bottom

1. **Head:** an `h1`, "Overview", in the display style (`font-extrabold font-stretch-expanded tracking-tight`). The subtitle "Sales for the last 30 days, against the 30 days before" is in `aria-live="polite"`, so a period change is announced **(mine)**. A ToggleGroup with `aria-label="Period"` offers "7 days", "30 days" (selected at the start) and "12 months"; it ignores a change to no value, so it is never empty.
2. **Key numbers:** a `dl` of four Card tiles: Revenue, Orders, Average order and Refund rate. **(mine)** A `dl` reads each tile as "Revenue: $48,920, up 12.4%" without four extra headings. Each Card's direct children are a `dt` label and two `dd`s, because CardHeader or CardContent wrappers would break axe's `definition-list` rule. The first `dd` is a wrapping flex row of the value (`text-2xl font-semibold tabular-nums`) and a decorative `area` Sparkline, which sits beside the number when there's room and below it when not. The second `dd` holds the delta Badge.
3. **Revenue:** a Card with an `h2` title, a description, and a ToggleGroup in CardAction for "Chart" or "Table" (`aria-label="Revenue view"`). The chart is a LineChart of This period (`area`, `chart-1`) and Previous period (`color: "var(--muted-foreground)"`, dashed as series 2). **(mine)** A neutral comparison never reads as good or bad. The table is a Table in a Scroll Area of the same height.
4. **Sales by channel:** a DonutChart of Online store, Marketplace, In person and Social.
5. **New and returning customers:** a vertical BarChart of New (solid `chart-1`) and Returning (outlined `chart-2`).
6. **Top products:** a horizontal BarChart of five products with long names.
7. **Target:** a Progress with a ProgressLabel ("Monthly target", or "Weekly" or "Yearly" for the other periods) and a ProgressValue, plus a line such as "$48,920 of $60,000".
8. **Recent orders:** a Table with a visually hidden caption and the columns Order, Customer (Avatar initials and name), Status and Amount (end-aligned). Paid is a `success` badge, Pending `warning`, Refunded `secondary` and Failed `error`.

**Delta badges follow meaning, not sign (mine):** `success` when the change is good and `error` when it's bad, so a lower refund rate is good; `secondary` "No change" under 0.5% (0.05 pts for rates). Rates change in percentage points ("−0.4 pts"), because a percentage of a percentage exaggerates **(mine)**. The arrow icon is `aria-hidden`, and a visually hidden "vs the previous 30 days" follows the number.

### 7.2 Layout by the block's own width

**Container queries, not viewport breakpoints (mine):** the block adapts to the space it gets, whether beside an app's sidebar or in the docs' preview frame. The root is the `@container` and holds no padding. An inner wrapper takes `p-4 gap-4 @2xl:p-6 @2xl:gap-6` and the grid, because an element can't respond to its own container query.

| Block width | Layout |
|---|---|
| **Under 42rem** (phone) | One column, in the order above. Key numbers stack, and charts are `h-56`. |
| **42–56rem** (tablet, `@2xl`) | Two columns: key numbers 2 × 2; Revenue across both; Channels beside Customers; Top products beside Target; Recent orders across both. |
| **56rem and up** (desktop, `@4xl`) | Three columns: key numbers four across; Revenue across two, beside Channels; Customers, Top products and Target; Recent orders across all three. Charts are `h-72`. |

On a 320px phone, the orders table scrolls inside its own container, which joins the Tab order only then (milestone 4's Table).

### 7.3 The look, in Glowyx's terms

- **Surfaces:** near-white paper with white card sheets, each edged by a hairline border and the quiet card shadow, in 20px corners.
- **Controls:** the period and view switches are pills, and so are the badges.
- **Series:** the main series is crisp cobalt ink with its soft cobalt glow beneath, the page's one gradient. The comparison is a quiet grey dash. Coral and sun are the second and third colours, in the donut and the customer bars.
- **Numbers** are tabular, and colour appears only where it encodes data or status.
- **Dark mode** is the same layout on the dark tokens. Nothing names a colour outside the tokens.

### 7.4 Data and honesty

- **The data file,** `analytics-dashboard-data.ts`, has no directive. For each period it holds revenue rows `{ label, revenue, previousRevenue, orders, previousOrders, refunds, previousRefunds }` (daily for 7 and 30 days, monthly for 12 months); customer buckets `{ label, new, returning }` (per day, per five days such as "1–5 Dec", or per month); channels `{ channel, sales }`; products `{ name, revenue }`; and the target. It also holds five recent orders.
- **Everything else is computed from those rows (mine):** key numbers, changes, sparklines, channel totals, target progress, and each chart's `description` ("Revenue was $48,920 in the last 30 days, up 12.4% on the 30 days before"). So the page can't disagree with itself, and a unit test pins channel sales to the revenue total.
- **Fixed values (mine):** labels are fixed strings, with no `new Date()`, so the server and browser match. Money is USD with `locale="en-US"`, set once at the top of the file.
- **No fetching, loading or error states (mine).** The data file is where real data goes. The docs' "Make it yours" section shows Skeletons while loading, and each chart's `emptyLabel` for an empty period.

### 7.5 Accessibility

- **Headings:** one `h1`, an `h2` per card (`CardTitle render={<h2 />}`), and key numbers as a `dl`, not headings.
- **Landmarks:** the root is a `div`, so it adds no landmark beside the app's own.
- **Tab order** follows reading order: the period switch, the revenue view switch, the revenue chart, the customers chart, and the orders table (only while it scrolls).
- **Charts:** each chart's `label` is its card's title, with a computed `description`. Words state every status and change.

### 7.6 Source, registry item and install

- **Source (mine):** `apps/docs/src/blocks/analytics-dashboard/`, importing from `"glowyx-ui"` as the docs examples do. It isn't package source, since the block never ships in npm. The docs render it with the one library copy they use everywhere, and its two files are exactly what a package user copies.
- **A new registry build step,** with tests, splits each `glowyx-ui` import into one import per source file using the barrel `packages/ui/src/index.ts`, and adds those items to `registryDependencies`: `import { Card, LineChart } from "glowyx-ui"` becomes `@/registry/glowyx/ui/card` and `@/registry/glowyx/ui/line-chart`. Type-only imports stay type-only; a name the barrel doesn't export fails the build; the block's relative import of its data file stays relative; and files outside `packages/ui/src` are accepted only from `apps/docs/src/blocks/`.
- **The item** is a `registry:block` whose files are `registry:component`, emitted at `registry/glowyx/components/analytics-dashboard/<file>`. So the CLI keeps them together in the user's components folder (`src/components/analytics-dashboard/` in the fixture, which `registry:check` asserts); if shadcn 4.24.1 resolves the path otherwise, set `target`.
- **Dependencies:** `registryDependencies` follow the imports (card, toggle-group, badge, sparkline, line-chart, table, scroll-area, donut-chart, bar-chart, progress and avatar), and `dependencies` is `lucide-react`. Install it with `npx shadcn add @glowyx/analytics-dashboard`, or the full URL.
- **It needs Tailwind (mine),** because the block's layout is Tailwind utilities. Copy users have Tailwind, and package users take the Tailwind route (`glowyx-ui/theme.css`). `styles.css` doesn't take the block's classes, so it stays "every utility the components use"; the components inside still work without Tailwind.

## 8. Docs

- **Navigation:** a new category, `charts`, "Charts and dashboard", after the interactive effects (spec §6's order). It holds Line Chart, Bar Chart, Donut Chart and Sparkline, then an "Analytics dashboard" entry from a new `content/blocks.ts`.
- **Chart pages** use the existing template, and `PartElement` gains `"figure"` for `renderNote`. Every example passes `locale="en-US"` (table below).
- **Props:** own props come from `PropDocs<…OwnProps<object>>`, then a series table (`key`, `label`, `color`, and `area` for Line Chart). Built-in text rows read as before, for example `emptyLabel`: "Text shown, and read, when there is no data."
- **Elsewhere:**
  - The docs have no theming section yet; milestone 7 writes the full one, as spec §7 plans. Until then, a short "Chart colours" note covers `chart-1…5`, their 3:1 rule and how a user's own shadcn chart tokens win. It goes on Getting started, beside the paragraph on copied components keeping the user's theme, and on each chart page.
  - On approval, the visual-direction doc gains a "Chart colours" table (§5.4), and spec §6 gains a line naming the four charts and the block.

| Page | Examples |
|---|---|
| Line Chart | `line-chart-basic` (visitors per day); `line-chart-comparison` (an area against a dashed previous period, in currency); `line-chart-gaps` (gaps and negative values) |
| Bar Chart | `bar-chart-basic` (orders by weekday); `bar-chart-grouped` (new and returning by month); `bar-chart-horizontal` (top pages, long names); `bar-chart-negative` (profit by month, with losses) |
| Donut Chart | `donut-chart-basic` (traffic sources); `donut-chart-other` (eight categories merged into Other) |
| Sparkline | `sparkline-basic` (beside a number); `sparkline-area` (with `area` and `label`) |

The keyboard table, for Line Chart and vertical Bar Chart:

| Keys | Action |
|---|---|
| Tab | Moves to the plot, at the latest point. |
| Arrow Right or Arrow Up | Moves to the next point. |
| Arrow Left or Arrow Down | Moves to the previous point. |
| Page Up or Page Down | Jumps a tenth of the points. |
| Home or End | Moves to the first or last point. |
| Escape | Hides the tooltip. |

Accessibility notes, near-final:

- **Line Chart:** "The chart is a figure named by label. Its plot is one stop in the Tab order: the arrow keys move from point to point, and screen readers read each point's label and values as they would a slider. Pointer users hover. Touch users tap or slide sideways, and the page still scrolls. A table of every value follows the plot for screen readers. Use description to say what the chart shows. Series differ in colour, line style and legend order, never in colour alone. Without locale, numbers are in US English until the page hydrates, then in the visitor's language."
- **Bar Chart:** the same, with "bar" for "point". Then: "Horizontal bars show every label and value as text, so nothing waits behind hover, and they add no tab stop."
- **Donut Chart:** "The legend is a table of each segment's label, value and share, so the ring is never the only way in. Segments follow the legend's order, clockwise from the top. Hovering shows a segment in the centre, but nothing depends on it."
- **Sparkline:** "Without label it is decorative and hidden from assistive tech, so say the number and its trend in text beside it. With label it is an image with that name, so let the label say the trend, such as "Revenue, rising over 30 days"."
- **Motion notes:** Line Chart, "Nothing animates in. The tooltip follows the pointer at once." Bar Chart and Donut Chart, "Bars or segments change over 150 ms when the data changes, and at once with reduced motion." Sparkline, "It doesn't move."

**The block page** is `/docs/blocks/analytics-dashboard/`, from `app/docs/blocks/[slug]/page.tsx`. Its content is a `BlockDoc` in `content/blocks.ts`: slug, title, description, registryName, files, builtWith, keyboard, accessibility and motion. In order, the page shows:

1. **Header:** "A sales dashboard you install and make your own: key numbers, charts, a target and recent orders, built from Glowyx's charts and components."
2. **Live preview,** across the main column's full width, in a frame with no inner padding (the block brings its own, so "Full" reaches three columns). A ToggleGroup sets the frame to "Full", "Tablet 768" or "Phone 360", and `resize-x` lets pointer users drag it; the block's container queries respond inside the frame, with no iframe. A Code tab shows both files as they are. "Open full page" links to `/blocks/analytics-dashboard/`, a route outside the docs layout that renders the block alone at the visitor's width.
3. **Installation:** Package (the Tailwind-route note, `npm install glowyx-ui`, then copy the two files); CLI (the command, and where the files land); Manual (the two files with shadcn's default aliases, plus "install these first" linking each component). **(mine)** Manual doesn't inline twenty-odd dependency files.
4. **Built with:** each region and the components it uses, linked.
5. **Make it yours:** where the data goes, that every total is computed from it, where locale and currency are set, Skeletons while loading, and an empty period.
6. **Keyboard and accessibility,** as in §7.5.
7. **Motion:** "Charts change over 150 ms when the period changes, and at once with reduced motion."

The block's own `h1` sits inside the page's `main`, so on this page the smoke test uses `main h1` with `.first()`. **(mine)** In an app the block is the page, so an `h1` is right for the people who install it.

## 9. Testing

### 9.1 Unit tests (Vitest, Testing Library and axe; the `ui` project, jsdom)

- **`chart-utils.test.ts`:** nice ticks over ordinary, negative, single-value, all-zero, very large and very small domains; the curve passes through every point and never overshoots (a property check over generated monotone runs); gaps split runs, and arcs plus gaps close the circle; largest-remainder shares add up to 100; the label stride keeps the latest point; compact tick formatting respects `locale`.
- **Every chart, the shared four:** "merges className last and forwards ref"; "puts data-slot on every part" (the exact, ordered list); "server-renders without touching window"; and "has no axe violations" (with data, with none, and with one value).
- **Every chart with numbers, hydration:** "hydrates without a mismatch in another locale". The test renders the chart to a string with no `locale`, then hydrates it with the runtime's locale stubbed to `"de-DE"`. It expects no hydration warning, and German numbers once hydration ends.
- **Line Chart and vertical Bar Chart, names and keys:** the figure, the cursor and the table caption are named by `label`, and the table's headers and rows match the data. `aria-valuetext` reads the latest point on focus, and the cursor moves on input change. Page Up and Page Down jump a tenth; jsdom has no native range keys, so arrows, Home and End are tested in the browser (§9.3). Escape hides the tooltip, and the next key restores it.
- **Line Chart and vertical Bar Chart, pointer and data:** the tooltip follows a pointer (with a stubbed `getBoundingClientRect`), and the plot is `touch-action: pan-y`. Gaps draw and read `noValueLabel`, and an isolated point becomes a dot. Negatives fill and hang from zero. Empty data shows `emptyLabel`, with no cursor or table. Built-in text can be renamed, colours are `var(--chart-n, oklch(…))`, and without ResizeObserver the server's labels stay.
- **Horizontal Bar Chart:** values are text, and there is no cursor or tooltip. With more than one series, series names are visually hidden.
- **Donut Chart:** "Other" merges past `maxSegments`, and shares add up to 100. Non-positive values aren't drawn, but are listed. The legend has table semantics with row headers, and the centre shows the total.
- **Sparkline:** it is `aria-hidden` without a label, and `role="img"` with its name when it has one. It also handles one value and no data.
- **Tokens and registry:** `tokens.test.ts` gains the five tokens and their 3:1 rows. `scripts/registry/lib.test.ts` covers chart sources bringing `chart-1…5`, the `glowyx-ui` import split (type-only imports, an unknown name, the relative import) and block paths under `components/<block>/`.
- **Docs project:** blocks content tests check that every `registry:block` has a page and every page names a real item, and the nav includes the block. The block (`// @vitest-environment jsdom`) renders and passes axe; the period switch changes the subtitle and key numbers; the view switch shows the Table; `renderToString` succeeds; and channel sales equal the revenue total.

### 9.2 Prebuilt-styles e2e (`packages/ui/e2e`)

- **Host conditions:** each check runs under both of §3's (no base styles, and an unlayered reset), and is seen failing once by breaking the class it pins.
- **Escape first:** a check that clicks or tabs presses Escape first, to close the fixture's dialog.
- **The fixture** gives each chart a container with an inline width. Its content would overlap without thinning, in any font: 30 points labelled like "Week 12", and long product names.

| Check | What it asserts | Seen failing by |
|---|---|---|
| a line chart stretches to its container without distorting its lines | The SVG matches the container's width, the stroke is still 2px, and every label is inside the axis | dropping `vector-effect` |
| chart labels never overlap or leave the chart, at 320 and 1280px, in any font | Visible x labels don't intersect; y labels fit the gutter (`scrollWidth ≤ clientWidth`) | dropping the label max-width |
| the data cursor takes one tab stop, rings the plot, and its tooltip stays inside the plot from the first point to the last | At 320px, Tab reaches the cursor and `ringAlpha` is 1. After Home, Arrow Right and End, the tooltip's box is inside the plot (± 0.5px), and Escape hides it | dropping the translate clamp |
| bars rise from the zero line, and a negative bar hangs below it | Bar edges meet the baseline | dropping the bottom offset |
| horizontal bar labels wrap on a 320px phone, and every value stays visible | Labels stay inside their rows, and values end inside the container | dropping the wrap |
| a donut's ring stays round, with its legend beside it when wide and below it when narrow | The SVG's width equals its height, and the legend moves below when narrow | dropping the aspect rule |
| marks stay visible in forced-colours mode | With `forcedColors: "active"`, bars have a visible border, and the line a stroke unlike the background | dropping the `forced-colors:` border |
| charts change at once under reduced motion | The bars' computed transition duration is `0s` | dropping `motion-reduce:transition-none` |

**Visual checks at 320px are geometry, not pixel screenshots (mine).** Screenshot baselines differ by OS and font, but boxes that don't overlap or overflow hold everywhere.

### 9.3 Docs e2e

- **The smoke loop** already covers the chart pages. The block page and the full-page route join its path list.
- **"the line chart example reads each point with the arrow keys":** after Tab, Arrow Left, Home and End, `aria-valuetext` changes and the tooltip is visible.
- **"the dashboard fits 320, 768 and 1280px, in one, two and three columns",** on the full-page route: the page doesn't overflow; the column count (from the cards' distinct left edges) is right; each key number fits its tile; no x labels overlap; and at 320px the orders table scrolls inside its container.
- **"the period switch updates the numbers and the charts":** the subtitle and a key number change, and on "7 days" the revenue cursor's `max` becomes 6.
- **"the block page previews the dashboard at phone width":** the frame is 360px wide, and the block shows one column.

### 9.4 Registry install check

`registry:check` also asserts:

- **Block files:** `src/components/analytics-dashboard/*.tsx` exist and import `@/ui/card` and `@/ui/line-chart`, with no `glowyx-ui` or `@/registry/` left.
- **Charts:** `src/ui/line-chart.tsx` imports `@/ui/chart-parts` and `@/lib/chart-utils`, and `src/lib/chart-utils.ts` has no `"use client"`.
- **Tokens:** before the theme item goes in, `src/index.css` declares `--chart-1` in `:root` and `.dark`, and `--color-chart-1` in `@theme inline`.
- **The fixture's `main.tsx`** imports the charts and `chart-parts` (under its rule that every `src/ui` file is imported), and renders the block, so `vite build` compiles it.

### 9.5 Size and tree-shaking check

**(mine)** A new step in check-dist, or a script beside it, turns the "heavy for everyone" anti-goal into a test.

- **The Button build:** a Vite build of `import { Button } from "glowyx-ui"` contains no `line-chart`.
- **The chart build:** a build of all four charts, with react, react-dom, @base-ui/react, cn and lucide-react external, is at most 15 kB gzipped.
- **check-dist's `api`** adds LineChart, LineChartOwnProps, LineChartProps and LineChartSeries; BarChart, BarChartOwnProps and BarChartProps; DonutChart, DonutChartOwnProps and DonutChartProps; Sparkline, SparklineOwnProps and SparklineProps; and ChartSeries and NumericKey.
- **No `dist/blocks`:** the build produces none.

## 10. Left to the builder, and open questions

**Left to the builder,** within the rules above: exact class strings; the insides of `chart-parts.tsx` and `chart-utils.ts`, and which monotone method to use; how labels are measured; the import transform's parser; the width switcher's insides; sample numbers, product names and example data; and the exact ordered data-slot lists, written in each test. Thresholds may move by up to 4rem if a check needs it: 24rem and 28rem inside charts, and 42rem and 56rem in the block.

**Suggested order of work:** (1) tokens, `chart-utils` and the `cssVars` rule; (2) `chart-parts`; (3) Line Chart, then Bar Chart, Donut Chart and Sparkline; (4) the registry import transform and the block; (5) the block page, full-page route and nav; (6) the size check and wrap-up, with the README count going from 41 to 45, plus the wiki and roadmap.

**Decided on approval, on the owner's behalf** (the owner can still change either; neither changes the plan's shape):

1. **Teal and plum as `chart-4` and `chart-5`:** adopted. They extend the palette the owner chose (cobalt, coral and sun), and only appear in charts with four or more series.
2. **The block's subject:** a small homeware shop's sales, adopted. A product-usage subject would change only the data file and its labels.

**The builder check's answers, folded in above:**

1. **Locale:** Base UI's Progress formats in `"en-US"` until hydration and then switches to the visitor's locale, so the charts do the same (§5.2, §5.9, §8, §9.1). The earlier draft had claimed Base UI used the runtime's locale.
2. **Sparkline:** it is the stated exception to the "every value" anti-goal (§2).
3. **Theming section:** there is none yet, so a short chart-colours note stands in until milestone 7 (§8).
4. **Milestone 4 components:** Avatar, Table, Progress and Skeleton, which the block uses, arrive with milestone 4. The plan is written after milestone 4 merges, and its first task rechecks their signatures.
