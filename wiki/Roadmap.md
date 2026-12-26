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

| In 0.2.0 | In all | New | What they are |
|:---|---:|---:|:---|
| [Components, charts, effects and animated icons](https://glowyx-ui.com/docs/components/) | 416 | 370 | Each with a live preview, its code, its props and accessibility notes |
| The same in every variant, size and state | 20,184 |  | Every combination that you can ask for with props |
| [Icons](https://glowyx-ui.com/docs/icons/) | 1,245 | 1,245 | Each in 5 styles: outline, thin, bold, solid and duotone |
| [Hooks](https://glowyx-ui.com/docs/hooks/) | 102 | 99 | Among the new ones: [useCopy](https://glowyx-ui.com/docs/hooks/use-copy/), [useHotkey](https://glowyx-ui.com/docs/hooks/use-hotkey/), [useMediaQuery](https://glowyx-ui.com/docs/hooks/use-media-query/), [useUndo](https://glowyx-ui.com/docs/hooks/use-undo/) |
| [Theme presets](https://glowyx-ui.com/docs/themes/#presets) | 10 | 10 | One trait at a time, over any theme: [Brand colour presets](https://glowyx-ui.com/docs/themes/preset-brand/), [Corner presets](https://glowyx-ui.com/docs/themes/preset-radius/), [Density presets](https://glowyx-ui.com/docs/themes/preset-density/), [Depth presets](https://glowyx-ui.com/docs/themes/preset-shadow/), [Field presets](https://glowyx-ui.com/docs/themes/preset-field/), [Focus presets](https://glowyx-ui.com/docs/themes/preset-focus/), [Grey presets](https://glowyx-ui.com/docs/themes/preset-gray/), [Motion presets](https://glowyx-ui.com/docs/themes/preset-motion/), [Night presets](https://glowyx-ui.com/docs/themes/preset-night/), [Text size presets](https://glowyx-ui.com/docs/themes/preset-text/) |
| [Theme modes](https://glowyx-ui.com/docs/themes/#modes) | 2 | 2 | Each a class that goes over any theme: [Clear signals mode](https://glowyx-ui.com/docs/themes/mode-signals/), [More contrast mode](https://glowyx-ui.com/docs/themes/mode-contrast/) |
| [Fonts](https://glowyx-ui.com/docs/fonts/) | 150 | 150 | 130 typefaces, and 20 pairings of them |
| [Ready-made styles](https://glowyx-ui.com/docs/themes/) | 152 | 152 | 48 [shadows](https://glowyx-ui.com/docs/themes/effect-shadows/), 72 [gradients](https://glowyx-ui.com/docs/themes/effect-gradients/), 12 [frosted surfaces](https://glowyx-ui.com/docs/themes/effect-glass/), 14 [edges](https://glowyx-ui.com/docs/themes/effect-lines/) and 6 [dividers](https://glowyx-ui.com/docs/themes/effect-lines/) |
| [CSS variables to set](https://glowyx-ui.com/docs/variables/) | 636 |  | Colours, sizes, corners, shadows and motion, for the whole theme or for one component |

The 416 by group:

| Group | In all | New | Among the new ones |
|:---|---:|---:|:---|
| [Forms and inputs](https://glowyx-ui.com/docs/categories/forms/) | 66 | 51 | [Multi Select](https://glowyx-ui.com/docs/components/multi-select/), [File Upload](https://glowyx-ui.com/docs/components/file-upload/), [Color Picker](https://glowyx-ui.com/docs/components/color-picker/), [Rating](https://glowyx-ui.com/docs/components/rating/), [Listbox](https://glowyx-ui.com/docs/components/listbox/), [Copy Button](https://glowyx-ui.com/docs/components/copy-button/) |
| [Dates and times](https://glowyx-ui.com/docs/categories/dates/) | 21 | 21 | [Calendar](https://glowyx-ui.com/docs/components/calendar/), [Date Picker](https://glowyx-ui.com/docs/components/date-picker/), [Date Range Picker](https://glowyx-ui.com/docs/components/date-range-picker/), [Date Field](https://glowyx-ui.com/docs/components/date-field/), [Time Picker](https://glowyx-ui.com/docs/components/time-picker/), [Year Calendar](https://glowyx-ui.com/docs/components/year-calendar/) |
| [Data display](https://glowyx-ui.com/docs/categories/data-display/) | 33 | 28 | [Virtual List](https://glowyx-ui.com/docs/components/virtual-list/), [Sortable List](https://glowyx-ui.com/docs/components/sortable-list/), [Timeline](https://glowyx-ui.com/docs/components/timeline/), [Code Block](https://glowyx-ui.com/docs/components/code-block/), [Tag](https://glowyx-ui.com/docs/components/tag/), [Stat](https://glowyx-ui.com/docs/components/stat/) |
| [Media](https://glowyx-ui.com/docs/categories/media/) | 24 | 24 | [Image](https://glowyx-ui.com/docs/components/image/), [Lightbox](https://glowyx-ui.com/docs/components/lightbox/), [Image Cropper](https://glowyx-ui.com/docs/components/image-cropper/), [Image Compare](https://glowyx-ui.com/docs/components/image-compare/), [Video Player](https://glowyx-ui.com/docs/components/video-player/), [Audio Player](https://glowyx-ui.com/docs/components/audio-player/) |
| [Navigation](https://glowyx-ui.com/docs/categories/navigation/) | 28 | 23 | [Navbar](https://glowyx-ui.com/docs/components/navbar/), [Sidebar](https://glowyx-ui.com/docs/components/sidebar/), [Stepper](https://glowyx-ui.com/docs/components/stepper/), [Command](https://glowyx-ui.com/docs/components/command/), [Toolbar](https://glowyx-ui.com/docs/components/toolbar/), [Nav List](https://glowyx-ui.com/docs/components/nav-list/) |
| [Layout](https://glowyx-ui.com/docs/categories/layout/) | 17 | 15 | [Stack](https://glowyx-ui.com/docs/components/stack/), [Grid](https://glowyx-ui.com/docs/components/grid/), [Container](https://glowyx-ui.com/docs/components/container/), [Resizable Panels](https://glowyx-ui.com/docs/components/resizable-panels/), [List and Detail](https://glowyx-ui.com/docs/components/list-detail/), [Overflow List](https://glowyx-ui.com/docs/components/overflow-list/) |
| [Overlays](https://glowyx-ui.com/docs/categories/overlays/) | 19 | 11 | [Hover Card](https://glowyx-ui.com/docs/components/hover-card/), [Drawer Layout](https://glowyx-ui.com/docs/components/drawer-layout/), [Confirm](https://glowyx-ui.com/docs/components/confirm/), [Speed Dial](https://glowyx-ui.com/docs/components/speed-dial/), [Bottom Sheet](https://glowyx-ui.com/docs/components/bottom-sheet/), [Dialog Layout](https://glowyx-ui.com/docs/components/dialog-layout/) |
| [Feedback](https://glowyx-ui.com/docs/categories/feedback/) | 29 | 24 | [Banner](https://glowyx-ui.com/docs/components/banner/), [Empty State](https://glowyx-ui.com/docs/components/empty-state/), [Cookie Consent](https://glowyx-ui.com/docs/components/cookie-consent/), [Callout](https://glowyx-ui.com/docs/components/callout/), [Skeleton Layouts](https://glowyx-ui.com/docs/components/skeleton-layouts/), [Circular Progress](https://glowyx-ui.com/docs/components/circular-progress/) |
| [Charts](https://glowyx-ui.com/docs/categories/charts/) | 56 | 52 | [Area Chart](https://glowyx-ui.com/docs/components/area-chart/), [Heatmap](https://glowyx-ui.com/docs/components/heatmap/), [Candlestick Chart](https://glowyx-ui.com/docs/components/candlestick-chart/), [Funnel Chart](https://glowyx-ui.com/docs/components/funnel-chart/), [Chart Frame](https://glowyx-ui.com/docs/components/chart-frame/), [Chart Group](https://glowyx-ui.com/docs/components/chart-group/) |
| [Text effects](https://glowyx-ui.com/docs/categories/text-effects/) | 9 | 8 | [Text Highlight](https://glowyx-ui.com/docs/components/text-highlight/), [Count Up](https://glowyx-ui.com/docs/components/count-up/), [Blur Text](https://glowyx-ui.com/docs/components/blur-text/), [Split Text](https://glowyx-ui.com/docs/components/split-text/), [Typewriter](https://glowyx-ui.com/docs/components/typewriter/), [Shimmer Text](https://glowyx-ui.com/docs/components/shimmer-text/) |
| [Background effects](https://glowyx-ui.com/docs/categories/background-effects/) | 6 | 5 | [Seeded Art](https://glowyx-ui.com/docs/components/seeded-art/), [Beams](https://glowyx-ui.com/docs/components/beams/), [Waves](https://glowyx-ui.com/docs/components/waves/), [Particles](https://glowyx-ui.com/docs/components/particles/), [Grid Pattern](https://glowyx-ui.com/docs/components/grid-pattern/) |
| [Interactive effects](https://glowyx-ui.com/docs/categories/interactive-effects/) | 23 | 23 | [Spotlight Card](https://glowyx-ui.com/docs/components/spotlight-card/), [Tilt Card](https://glowyx-ui.com/docs/components/tilt-card/), [Border Beam](https://glowyx-ui.com/docs/components/border-beam/), [Marquee](https://glowyx-ui.com/docs/components/marquee/), [Dock](https://glowyx-ui.com/docs/components/dock/), [Magnetic](https://glowyx-ui.com/docs/components/magnetic/) |
| [Animated icons](https://glowyx-ui.com/docs/categories/icons/) | 20 | 20 | [Menu Close Icon](https://glowyx-ui.com/docs/components/menu-close-icon/), [Copy Check Icon](https://glowyx-ui.com/docs/components/copy-check-icon/), [Theme Icon](https://glowyx-ui.com/docs/components/theme-icon/), [Play Pause Icon](https://glowyx-ui.com/docs/components/play-pause-icon/), [Favourite Icons](https://glowyx-ui.com/docs/components/favorite-icons/), [Chevron Toggle Icon](https://glowyx-ui.com/docs/components/chevron-toggle-icon/) |
| [Chat and AI](https://glowyx-ui.com/docs/categories/ai/) | 22 | 22 | [Message](https://glowyx-ui.com/docs/components/message/), [Prompt Input](https://glowyx-ui.com/docs/components/prompt-input/), [Prompt Commands](https://glowyx-ui.com/docs/components/prompt-commands/), [Conversation List](https://glowyx-ui.com/docs/components/conversation-list/), [Agent Plan](https://glowyx-ui.com/docs/components/agent-plan/), [Tool Approval](https://glowyx-ui.com/docs/components/tool-approval/) |
| [Commerce](https://glowyx-ui.com/docs/categories/commerce/) | 32 | 32 | [Product Card](https://glowyx-ui.com/docs/components/product-card/), [Price](https://glowyx-ui.com/docs/components/price/), [Variant Picker](https://glowyx-ui.com/docs/components/variant-picker/), [Cart Line](https://glowyx-ui.com/docs/components/cart-line/), [Order Summary](https://glowyx-ui.com/docs/components/order-summary/), [Delivery Tracker](https://glowyx-ui.com/docs/components/delivery-tracker/) |
| [Typography](https://glowyx-ui.com/docs/categories/typography/) | 11 | 11 | [Link](https://glowyx-ui.com/docs/components/link/), [List](https://glowyx-ui.com/docs/components/list/), [Truncate](https://glowyx-ui.com/docs/components/truncate/), [Fit Text](https://glowyx-ui.com/docs/components/fit-text/), [Drop Cap](https://glowyx-ui.com/docs/components/drop-cap/), [Pull Quote](https://glowyx-ui.com/docs/components/pull-quote/) |

The [Component Catalogue](Component-Catalogue) names them all.

### New docs

The [docs](https://glowyx-ui.com/) are built anew:

- **Playgrounds:** the page of every component that has something to set opens on a live panel. Change its props and copy the code.
- **A theme maker:** [one colour makes a whole theme](https://glowyx-ui.com/theme/), for light and dark mode, with its contrast checked. Copy it as CSS.
- **Search:** over components, hooks, icons, fonts, themes, templates and guides.
- **Guides:** to [Next.js](https://glowyx-ui.com/docs/nextjs/), [Vite](https://glowyx-ui.com/docs/vite/), [theming](https://glowyx-ui.com/docs/theming/), [dark mode](https://glowyx-ui.com/docs/dark-mode/), [motion](https://glowyx-ui.com/docs/motion/), [accessibility](https://glowyx-ui.com/docs/accessibility/), [right to left](https://glowyx-ui.com/docs/right-to-left/) and more.
- **Galleries:** all [icons](https://glowyx-ui.com/docs/icons/) and all [fonts](https://glowyx-ui.com/docs/fonts/), to search, try and copy.

## 0.2.1: fixes

No new components, and an app that uses 0.2.0 doesn't have to change.

- **[Live Chart](https://glowyx-ui.com/docs/components/live-chart/):** the tooltip stays on the row under the pointer when new rows come, and when you come back from another tab.
- **[Chart Zoom](https://glowyx-ui.com/docs/components/chart-zoom/):** the tooltip and the marked row or line stay under the mouse while the chart zooms. The keys `+`, `-` and `0` zoom round the row under the mouse.
- **[Bump Chart](https://glowyx-ui.com/docs/components/bump-chart/):** the right line comes forward when the mouse goes quickly between the plot and the legend, or follows the arrow keys.
- **Charts whose rows change:** a step with an arrow key, and a click that pins the tooltip, hold when new rows come in the same moment.
- **[Floating Card](https://glowyx-ui.com/docs/components/floating-card/):** Escape closes only the card, not the dialog it stands in.
- **[Expanding Panels](https://glowyx-ui.com/docs/components/expanding-panels/), [Flip Card](https://glowyx-ui.com/docs/components/flip-card/) and [Sidebar](https://glowyx-ui.com/docs/components/sidebar/):** they follow the mouse also when it comes or goes just as they change.
- **[Checkbox](https://glowyx-ui.com/docs/components/checkbox/) and [Radio Group](https://glowyx-ui.com/docs/components/radio-group/):** in a line of text, a box or a button stays where it is when it is chosen.
- **[Wheel Picker](https://glowyx-ui.com/docs/components/wheel-picker/), with its Date Wheel and Time Wheel:** the wheel rolls on when the next key comes just as it arrives, and goes back to its row when the other arrow key follows at once.
- **[Checkout Section](https://glowyx-ui.com/docs/components/checkout-section/):** the first step of a checkout is open from the start, also when the steps are components of your own.
- **[List Detail](https://glowyx-ui.com/docs/components/list-detail/) and `ScrollBox`:** they find the place where you were also when they close right after a scroll.
- **[Animated List](https://glowyx-ui.com/docs/components/animated-list/):** what you read stays where it is when a row comes or goes above it while others still move.
- **[Magnetic](https://glowyx-ui.com/docs/components/magnetic/):** its light stays off the words around it while the button springs into place.

<!-- sync:next -->

## 0.3.0: from 416 components to 549

**Not released yet.** Until it is, `npm install glowyx-ui` gives you 0.2.1.

| In 0.3.0 | In all | New | What they are |
|:---|---:|---:|:---|
| [Components, charts, effects and animated icons](https://glowyx-ui.com/docs/components/) | 549 | 133 | Each with a live preview, its code, its props and accessibility notes |
| The same in every variant, size and state | 26,208 | 6,024 | Every combination that you can ask for with props |
| [Icons](https://glowyx-ui.com/docs/icons/) | 1,245 | 0 | Each in 5 styles: outline, thin, bold, solid and duotone |
| [Hooks](https://glowyx-ui.com/docs/hooks/) | 104 | 2 | Among the new ones: [useEventDrag](https://glowyx-ui.com/docs/hooks/use-event-drag/), [useRouterLinks](https://glowyx-ui.com/docs/hooks/use-router-links/) |
| [Templates](https://glowyx-ui.com/docs/blocks/) | 18 | 17 | Sections and whole pages to copy |
| [Theme presets](https://glowyx-ui.com/docs/themes/#presets) | 10 | 0 | One trait at a time, over any theme: [Brand colour presets](https://glowyx-ui.com/docs/themes/preset-brand/), [Corner presets](https://glowyx-ui.com/docs/themes/preset-radius/), [Density presets](https://glowyx-ui.com/docs/themes/preset-density/), [Depth presets](https://glowyx-ui.com/docs/themes/preset-shadow/), [Field presets](https://glowyx-ui.com/docs/themes/preset-field/), [Focus presets](https://glowyx-ui.com/docs/themes/preset-focus/), [Grey presets](https://glowyx-ui.com/docs/themes/preset-gray/), [Motion presets](https://glowyx-ui.com/docs/themes/preset-motion/), [Night presets](https://glowyx-ui.com/docs/themes/preset-night/), [Text size presets](https://glowyx-ui.com/docs/themes/preset-text/) |
| [Theme modes](https://glowyx-ui.com/docs/themes/#modes) | 2 | 0 | Each a class that goes over any theme: [Clear signals mode](https://glowyx-ui.com/docs/themes/mode-signals/), [More contrast mode](https://glowyx-ui.com/docs/themes/mode-contrast/) |
| [Fonts](https://glowyx-ui.com/docs/fonts/) | 150 | 0 | 130 typefaces, and 20 pairings of them |
| [Ready-made styles](https://glowyx-ui.com/docs/themes/) | 152 | 0 | 48 [shadows](https://glowyx-ui.com/docs/themes/effect-shadows/), 72 [gradients](https://glowyx-ui.com/docs/themes/effect-gradients/), 12 [frosted surfaces](https://glowyx-ui.com/docs/themes/effect-glass/), 14 [edges](https://glowyx-ui.com/docs/themes/effect-lines/) and 6 [dividers](https://glowyx-ui.com/docs/themes/effect-lines/) |
| [CSS variables to set](https://glowyx-ui.com/docs/variables/) | 644 | 8 | Colours, sizes, corners, shadows and motion, for the whole theme or for one component |

The 549 by group:

| Group | In all | New | Among the new ones |
|:---|---:|---:|:---|
| [Forms and inputs](https://glowyx-ui.com/docs/categories/forms/) | 80 | 14 | [Message Form](https://glowyx-ui.com/docs/components/message-form/), [Repeater](https://glowyx-ui.com/docs/components/repeater/), [Unit Input](https://glowyx-ui.com/docs/components/unit-input/), [Schema Form](https://glowyx-ui.com/docs/components/schema-form/), [Signup Form](https://glowyx-ui.com/docs/components/signup-form/), [Checkbox Tree](https://glowyx-ui.com/docs/components/checkbox-tree/) |
| [Dates and times](https://glowyx-ui.com/docs/categories/dates/) | 35 | 14 | [Countdown](https://glowyx-ui.com/docs/components/countdown/), [Event Calendar](https://glowyx-ui.com/docs/components/event-calendar/), [Date Text Input](https://glowyx-ui.com/docs/components/date-text-input/), [Date Time Picker](https://glowyx-ui.com/docs/components/date-time-picker/), [Event Calendar Week](https://glowyx-ui.com/docs/components/event-calendar-week/), [Time Grid](https://glowyx-ui.com/docs/components/time-grid/) |
| [Data display](https://glowyx-ui.com/docs/categories/data-display/) | 45 | 12 | [Quote Parts](https://glowyx-ui.com/docs/components/quote-parts/), [Person Parts](https://glowyx-ui.com/docs/components/person-parts/), [Diff Viewer](https://glowyx-ui.com/docs/components/diff-viewer/), [Activity Feed](https://glowyx-ui.com/docs/components/activity-feed/), [Article Parts](https://glowyx-ui.com/docs/components/article-parts/), [Question List](https://glowyx-ui.com/docs/components/question-list/) |
| [Media](https://glowyx-ui.com/docs/categories/media/) | 28 | 4 | [Logo](https://glowyx-ui.com/docs/components/logo/), [Image Cover](https://glowyx-ui.com/docs/components/image-cover/), [File Preview](https://glowyx-ui.com/docs/components/file-preview/), [Audio Recorder](https://glowyx-ui.com/docs/components/audio-recorder/) |
| [Navigation](https://glowyx-ui.com/docs/categories/navigation/) | 36 | 8 | [Navigation Menu](https://glowyx-ui.com/docs/components/navigation-menu/), [Pull to Refresh](https://glowyx-ui.com/docs/components/pull-to-refresh/), [Workspace Switcher](https://glowyx-ui.com/docs/components/workspace-switcher/), [Wizard](https://glowyx-ui.com/docs/components/wizard/), [Command Palette](https://glowyx-ui.com/docs/components/command-palette/), [Shortcuts Help](https://glowyx-ui.com/docs/components/shortcuts-help/) |
| [Layout](https://glowyx-ui.com/docs/categories/layout/) | 19 | 2 | [Backdrop](https://glowyx-ui.com/docs/components/backdrop/), [Section Parts](https://glowyx-ui.com/docs/components/section-parts/) |
| [Overlays](https://glowyx-ui.com/docs/categories/overlays/) | 23 | 4 | [Help Panel](https://glowyx-ui.com/docs/components/help-panel/), [Action Sheet](https://glowyx-ui.com/docs/components/action-sheet/), [Session Timeout](https://glowyx-ui.com/docs/components/session-timeout/), [Responsive Popover](https://glowyx-ui.com/docs/components/responsive-popover/) |
| [Feedback](https://glowyx-ui.com/docs/categories/feedback/) | 42 | 13 | [Watermark](https://glowyx-ui.com/docs/components/watermark/), [Password Strength](https://glowyx-ui.com/docs/components/password-strength/), [Task Tray](https://glowyx-ui.com/docs/components/task-tray/), [Quick Exit](https://glowyx-ui.com/docs/components/quick-exit/), [Edit Notice](https://glowyx-ui.com/docs/components/edit-notice/), [Status Button](https://glowyx-ui.com/docs/components/status-button/) |
| [Charts](https://glowyx-ui.com/docs/categories/charts/) | 68 | 12 | [Share Bar](https://glowyx-ui.com/docs/components/share-bar/), [Slope Chart](https://glowyx-ui.com/docs/components/slope-chart/), [Chart Export](https://glowyx-ui.com/docs/components/chart-export/), [Drill-Down Bar Chart](https://glowyx-ui.com/docs/components/drill-bar-chart/), [Radar Chart](https://glowyx-ui.com/docs/components/radar-chart/), [Venn Diagram](https://glowyx-ui.com/docs/components/venn-diagram/) |
| [Text effects](https://glowyx-ui.com/docs/categories/text-effects/) | 12 | 3 | [Outline Text](https://glowyx-ui.com/docs/components/outline-text/), [Text Ring](https://glowyx-ui.com/docs/components/text-ring/), [Media Text](https://glowyx-ui.com/docs/components/media-text/) |
| [Background effects](https://glowyx-ui.com/docs/categories/background-effects/) | 7 | 1 | [Pause Motion](https://glowyx-ui.com/docs/components/pause-motion/) |
| [Interactive effects](https://glowyx-ui.com/docs/categories/interactive-effects/) | 26 | 3 | [Preview List](https://glowyx-ui.com/docs/components/preview-list/), [Scroll Stage](https://glowyx-ui.com/docs/components/scroll-stage/), [Floating Reactions](https://glowyx-ui.com/docs/components/floating-reactions/) |
| [Animated icons](https://glowyx-ui.com/docs/categories/icons/) | 33 | 13 | [Level Icons](https://glowyx-ui.com/docs/components/level-icons/), [Cart Fill Icon](https://glowyx-ui.com/docs/components/cart-fill-icon/), [Animated Alerts](https://glowyx-ui.com/docs/components/animated-alerts/), [Animated Arrows](https://glowyx-ui.com/docs/components/animated-arrows/), [Animated Actions](https://glowyx-ui.com/docs/components/animated-actions/), [Cloud State Icon](https://glowyx-ui.com/docs/components/cloud-state-icon/) |
| [Chat and AI](https://glowyx-ui.com/docs/categories/ai/) | 34 | 12 | [Tool Call](https://glowyx-ui.com/docs/components/tool-call/), [Agent Question](https://glowyx-ui.com/docs/components/agent-question/), [Reasoning](https://glowyx-ui.com/docs/components/reasoning/), [Chat Notice](https://glowyx-ui.com/docs/components/chat-notice/), [Agent Screen](https://glowyx-ui.com/docs/components/agent-screen/), [Conversation](https://glowyx-ui.com/docs/components/conversation/) |
| [Commerce](https://glowyx-ui.com/docs/categories/commerce/) | 45 | 13 | [Cart](https://glowyx-ui.com/docs/components/cart/), [Voucher](https://glowyx-ui.com/docs/components/voucher/), [Product Grid](https://glowyx-ui.com/docs/components/product-grid/), [Review Form](https://glowyx-ui.com/docs/components/review-form/), [Address Form](https://glowyx-ui.com/docs/components/address-form/), [Store Credit](https://glowyx-ui.com/docs/components/store-credit/) |
| [Typography](https://glowyx-ui.com/docs/categories/typography/) | 16 | 5 | [Blockquote](https://glowyx-ui.com/docs/components/blockquote/), [Text](https://glowyx-ui.com/docs/components/text/), [Heading](https://glowyx-ui.com/docs/components/heading/), [Icon Text](https://glowyx-ui.com/docs/components/icon-text/), [Inline Code](https://glowyx-ui.com/docs/components/inline-code/) |

The [Component Catalogue](Component-Catalogue) names them all.

<!-- /sync:next -->

## What is planned

The library is going to grow a lot. It comes in steps, a version at a time, from 0.3.0 on:

| | In 0.2.0 | The goal |
|:---|---:|---:|
| React components, with ready-made sections and pages to copy | 416 | 2,000 or more |
| Whole templates, such as a shop, a dashboard and a website for a product | 1 | 10 or more |
| Icons, each in five styles | 1,245 | 10,000 or more |
| Fonts | 130 | 500 or more |
| CSS variables to set | 636 | 2,000 or more |
| Hooks | 102 | 200 or more |
| Themes to choose from | 1 | 60 or more |
| A Figma kit | none | with 0.3.0 |

Only what somebody can use counts: a component in another size or colour isn't a new one.

First come:

- **Page templates to copy:** sections for websites, such as heroes and pricing; screens for apps, such as sign-in, settings and dashboards; and pages for shops, such as product, cart and checkout. The first one is there: the [Analytics dashboard](https://glowyx-ui.com/docs/blocks/analytics-dashboard/).
- **A Figma kit,** made from the components themselves: the colours, sizes and corners as variables for light and dark, the text and shadow styles, the icons, and components with their variants. It comes with 0.3.0.
- **More themes** to choose from, beside the default one.
- **More components and charts,** among them a rich text editor, a carousel, a tree view, a data grid with cells to edit and a scatter chart.
- **A listing in the shadcn registry directory,** so that the shadcn CLI finds the components without their full address.

## Something missing?

Is there something that isn't on this page? [Open a component request](https://github.com/chrisholloway5/glowyx-ui/issues/new?template=component_request.yml), or 👍 it if somebody already has.
