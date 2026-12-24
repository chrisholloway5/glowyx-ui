# Roadmap

What each release holds, and what comes next. There are no fixed dates. The [changelog](https://github.com/chrisholloway5/glowyx-ui/blob/main/packages/ui/CHANGELOG.md) has the details of every release.

## 0.1.0: the first release

46 components, on npm and as source you copy with the shadcn CLI:

- **40 core components:** forms and inputs, data display, overlays and feedback, navigation and layout. The [Component Catalogue](Component-Catalogue) lists them all.
- **4 charts:** Line Chart, Bar Chart, Donut Chart and Sparkline.
- **2 animated effects:** Aurora and Gradient Text.

With them come a theme in CSS variables, for light and dark mode, and [docs](https://glowyx-ui.com/) with a live preview, the props and accessibility notes for every component.

The copy registry also has the [Analytics dashboard](https://glowyx-ui.com/docs/blocks/analytics-dashboard/), a whole page built from the components.

## 0.2.0: from 46 components to 416

**Not released yet.** All of this is built and in final testing, in [pull request #14](https://github.com/chrisholloway5/glowyx-ui/pull/14). Until it is out, `npm install glowyx-ui` gives you 0.1.0.

| In 0.2.0 | How many | What they are |
|:---|---:|:---|
| Components, charts, effects and animated icons | 416 | 370 new ones, beside the 46 that are out |
| The same in every variant, size and state | 20,184 | Every combination that you can ask for with props |
| Icons | 6,225 | 1,245 drawings, each in 5 styles: outline, thin, bold, solid and duotone |
| Hooks | 102 | 99 new ones, such as `useDataTable`, `useHotkey` and `useUndo`, beside the 3 that are out |
| Fonts | 150 | 130 typefaces, and 20 pairings of them |
| Ready-made styles | 152 | 48 shadows, 72 gradients, 12 frosted surfaces, 14 edges and 6 dividers |
| CSS variables to set | 626 | Colours, sizes, corners, shadows and motion, for the whole theme or for one component |

The 416 by group:

| Group | In all | New | Some of the new ones |
|:---|---:|---:|:---|
| Forms and inputs | 66 | 51 | Autocomplete, Color Picker, File Upload, OTP Field, Phone Input, Rating |
| Dates and times | 21 | 21 | Calendar, Date Picker, Date Range Picker, Time Picker, Time Zone Select |
| Data display | 33 | 28 | Code Block, Data Table Filters, QR Code, Sortable List, Timeline, Virtual List |
| Media | 24 | 24 | Audio Player, Camera Capture, Image Cropper, Lightbox, Video Player |
| Navigation | 28 | 23 | App Shell, Command, Navbar, Sidebar, Stepper, Table of Contents |
| Layout | 17 | 15 | Container, Grid, Resizable Panels, Scroll Row, Stack |
| Overlays | 19 | 11 | Bottom Sheet, Confirm, Hover Card, Responsive Dialog, Speed Dial |
| Feedback | 29 | 24 | Banner, Circular Progress, Cookie Consent, Empty State, Undo Toast |
| Charts | 56 | 52 | Area Chart, Candlestick Chart, Funnel Chart, Heatmap, Pie Chart, Waterfall Chart |
| Text effects | 9 | 8 | Blur Text, Count Up, Scramble Text, Split Text, Typewriter |
| Background effects | 6 | 5 | Beams, Grid Pattern, Particles, Waves |
| Interactive effects | 23 | 23 | Dock, Flip Card, Magnetic, Marquee, Spotlight Card, Tilt Card |
| Animated icons | 20 | 20 | Menu Close Icon, Play Pause Icon, Theme Icon, Volume Icon |
| Chat and AI | 22 | 22 | Agent Plan, Message, Prompt Input, Response Comparison, Voice Input |
| Commerce | 32 | 32 | Cart Line, Order Summary, Price, Product Card, Seat Picker, Variant Picker |
| Typography | 11 | 11 | Drop Cap, Fit Text, Number Text, Sidenote, Truncate |

The [Component Catalogue](Component-Catalogue#coming-in-020) names every new component and hook.

## New docs, together with 0.2.0

The [docs](https://glowyx-ui.com/) are built anew. The new ones are in final testing too, and come out with 0.2.0:

- **Playgrounds:** the page of every component that has something to set opens on a live panel. Change its props and copy the code.
- **A theme maker:** one colour makes a whole theme, for light and dark mode, with its contrast checked. Copy it as CSS.
- **Search:** over components, hooks, icons, fonts, themes, templates and guides.
- **Guides:** to Next.js, Vite, theming, dark mode, motion, accessibility, right to left and more.
- **Galleries:** all icons and all fonts, to search, try and copy.

## After 0.2.0

What is planned so far:

- **Page templates to copy:** sections for websites, such as heroes and pricing; screens for apps, such as sign-in, settings and dashboards; and pages for shops, such as product, cart and checkout. So far there is one template, the [Analytics dashboard](https://glowyx-ui.com/docs/blocks/analytics-dashboard/).
- **More themes** to choose from, beside the default one.
- **More components and charts,** among them an event calendar, a rich text editor, a carousel, a tree view, a data grid with cells to edit, a radar chart and a scatter chart.
- **A listing in the shadcn registry directory,** so that the shadcn CLI finds the components without their full address.

## Not planned yet

- A Figma kit

Want it, or something else that isn't on this page? [Open a component request](https://github.com/chrisholloway5/glowyx-ui/issues/new?template=component_request.yml), or 👍 it if somebody already has.
