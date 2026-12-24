<div align="center">

<img src=".github/assets/social-preview.png" alt="Glowyx UI: accessible React components, charts and animated effects, with a text field, a switch and two buttons from the library over a soft glow" width="640">

# Glowyx UI

**Accessible React components, charts and animated effects. Install the package or copy the source.**

[![npm](https://img.shields.io/npm/v/glowyx-ui)](https://www.npmjs.com/package/glowyx-ui)
[![CI](https://github.com/chrisholloway5/glowyx-ui/actions/workflows/ci.yml/badge.svg)](https://github.com/chrisholloway5/glowyx-ui/actions/workflows/ci.yml)
[![CodeQL](https://github.com/chrisholloway5/glowyx-ui/actions/workflows/codeql.yml/badge.svg)](https://github.com/chrisholloway5/glowyx-ui/actions/workflows/codeql.yml)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/chrisholloway5/glowyx-ui/badge)](https://scorecard.dev/viewer/?uri=github.com/chrisholloway5/glowyx-ui)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

[Get started](#get-started) ·
[Components](#whats-in-it) ·
[Docs](https://chrisholloway5.github.io/glowyx-ui/) ·
[Roadmap](https://github.com/chrisholloway5/glowyx-ui/wiki/Roadmap) ·
[Discussions](https://github.com/chrisholloway5/glowyx-ui/discussions)

</div>

Glowyx UI is a free React library of <!-- sync:components -->405 components<!-- /sync:components -->: buttons, form controls, dialogs, menus, tables, charts and animated effects, built on [Base UI](https://base-ui.com). Install it as a package, like MUI, or copy a component's source into your project, like shadcn/ui. Both come from the same files, and the package works with or without Tailwind CSS.

```bash
npm install glowyx-ui
```

[Get started](#get-started) has the styles and a first example. To own the code instead, [copy the source](#or-copy-the-source) with the shadcn CLI.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/components-dark.png">
  <img src=".github/assets/components-light.png" width="960" alt="A pottery studio's page for a kiln, built with Glowyx UI: the temperature over a soft glow, a line chart of the firing against its plan, and a table of the next firings with progress bars and status badges. A popover is open in front, with toggles, a slider, a number field, a switch and two buttons.">
</picture>

## What's in it

Counted in every variant, size and state you can ask for with props, that makes <!-- sync:looks -->19,606 components and variants<!-- /sync:looks -->.

<!-- sync:groups -->

| Group | What is in it |
|:---|:---|
| Forms and inputs&nbsp;(66) | [Autocomplete](https://chrisholloway5.github.io/glowyx-ui/docs/components/autocomplete/), [Button](https://chrisholloway5.github.io/glowyx-ui/docs/components/button/), [Button Group](https://chrisholloway5.github.io/glowyx-ui/docs/components/button-group/), [Character Count](https://chrisholloway5.github.io/glowyx-ui/docs/components/character-count/), [Checkbox](https://chrisholloway5.github.io/glowyx-ui/docs/components/checkbox/), [Checkbox List](https://chrisholloway5.github.io/glowyx-ui/docs/components/checkbox-list/), [Choice Card](https://chrisholloway5.github.io/glowyx-ui/docs/components/choice-card/), [Choice Chips](https://chrisholloway5.github.io/glowyx-ui/docs/components/choice-chips/), [Code Field](https://chrisholloway5.github.io/glowyx-ui/docs/components/code-field/), [Color Picker](https://chrisholloway5.github.io/glowyx-ui/docs/components/color-picker/), [Color Swatch Picker](https://chrisholloway5.github.io/glowyx-ui/docs/components/color-swatch-picker/), [Combobox](https://chrisholloway5.github.io/glowyx-ui/docs/components/combobox/) [and 54 more](https://chrisholloway5.github.io/glowyx-ui/docs/components/#forms) |
| Dates and times&nbsp;(21) | [Calendar](https://chrisholloway5.github.io/glowyx-ui/docs/components/calendar/), [Calendar Parts](https://chrisholloway5.github.io/glowyx-ui/docs/components/calendar-parts/), [Date Field](https://chrisholloway5.github.io/glowyx-ui/docs/components/date-field/), [Date Picker](https://chrisholloway5.github.io/glowyx-ui/docs/components/date-picker/), [Date Presets](https://chrisholloway5.github.io/glowyx-ui/docs/components/date-presets/), [Date Range Field](https://chrisholloway5.github.io/glowyx-ui/docs/components/date-range-field/), [Date Range Picker](https://chrisholloway5.github.io/glowyx-ui/docs/components/date-range-picker/), [Date Strip](https://chrisholloway5.github.io/glowyx-ui/docs/components/date-strip/), [Local Time](https://chrisholloway5.github.io/glowyx-ui/docs/components/local-time/), [Month Picker](https://chrisholloway5.github.io/glowyx-ui/docs/components/month-picker/), [Opening Hours](https://chrisholloway5.github.io/glowyx-ui/docs/components/opening-hours/), [Period Picker](https://chrisholloway5.github.io/glowyx-ui/docs/components/period-picker/) [and 9 more](https://chrisholloway5.github.io/glowyx-ui/docs/components/#dates) |
| Data display&nbsp;(33) | [Avatar](https://chrisholloway5.github.io/glowyx-ui/docs/components/avatar/), [Badge](https://chrisholloway5.github.io/glowyx-ui/docs/components/badge/), [Card](https://chrisholloway5.github.io/glowyx-ui/docs/components/card/), [Code Block](https://chrisholloway5.github.io/glowyx-ui/docs/components/code-block/), [Command Snippet](https://chrisholloway5.github.io/glowyx-ui/docs/components/command-snippet/), [Comment](https://chrisholloway5.github.io/glowyx-ui/docs/components/comment/), [Data Table Bulk Bar](https://chrisholloway5.github.io/glowyx-ui/docs/components/data-table-bulk-bar/), [Data Table Filters](https://chrisholloway5.github.io/glowyx-ui/docs/components/data-table-filters/), [Data Table Pagination](https://chrisholloway5.github.io/glowyx-ui/docs/components/data-table-pagination/), [Data Table Toolbar](https://chrisholloway5.github.io/glowyx-ui/docs/components/data-table-toolbar/), [Data Table Views](https://chrisholloway5.github.io/glowyx-ui/docs/components/data-table-views/), [Description List](https://chrisholloway5.github.io/glowyx-ui/docs/components/description-list/) [and 21 more](https://chrisholloway5.github.io/glowyx-ui/docs/components/#data-display) |
| Media&nbsp;(21) | [Audio Player](https://chrisholloway5.github.io/glowyx-ui/docs/components/audio-player/), [Avatar Extras](https://chrisholloway5.github.io/glowyx-ui/docs/components/avatar-extras/), [Browser Frame](https://chrisholloway5.github.io/glowyx-ui/docs/components/browser-frame/), [Call Grid](https://chrisholloway5.github.io/glowyx-ui/docs/components/call-grid/), [Camera Capture](https://chrisholloway5.github.io/glowyx-ui/docs/components/camera-capture/), [Device Frame](https://chrisholloway5.github.io/glowyx-ui/docs/components/device-frame/), [Document Viewer](https://chrisholloway5.github.io/glowyx-ui/docs/components/document-viewer/), [Figure](https://chrisholloway5.github.io/glowyx-ui/docs/components/figure/), [Image](https://chrisholloway5.github.io/glowyx-ui/docs/components/image/), [Image Cropper](https://chrisholloway5.github.io/glowyx-ui/docs/components/image-cropper/), [Image Markup](https://chrisholloway5.github.io/glowyx-ui/docs/components/image-markup/), [Image Placeholder](https://chrisholloway5.github.io/glowyx-ui/docs/components/image-placeholder/) [and 9 more](https://chrisholloway5.github.io/glowyx-ui/docs/components/#media) |
| Navigation&nbsp;(24) | [Accordion](https://chrisholloway5.github.io/glowyx-ui/docs/components/accordion/), [App Shell](https://chrisholloway5.github.io/glowyx-ui/docs/components/app-shell/), [Back to Top](https://chrisholloway5.github.io/glowyx-ui/docs/components/back-to-top/), [Bottom Nav](https://chrisholloway5.github.io/glowyx-ui/docs/components/bottom-nav/), [Breadcrumbs](https://chrisholloway5.github.io/glowyx-ui/docs/components/breadcrumbs/), [Breadcrumbs Menu](https://chrisholloway5.github.io/glowyx-ui/docs/components/breadcrumbs-menu/), [Collapsible](https://chrisholloway5.github.io/glowyx-ui/docs/components/collapsible/), [Command](https://chrisholloway5.github.io/glowyx-ui/docs/components/command/), [Load More](https://chrisholloway5.github.io/glowyx-ui/docs/components/load-more/), [Menubar](https://chrisholloway5.github.io/glowyx-ui/docs/components/menubar/), [Mobile Nav](https://chrisholloway5.github.io/glowyx-ui/docs/components/mobile-nav/), [Nav Levels](https://chrisholloway5.github.io/glowyx-ui/docs/components/nav-levels/) [and 12 more](https://chrisholloway5.github.io/glowyx-ui/docs/components/#navigation) |
| Layout&nbsp;(17) | [Aspect Ratio](https://chrisholloway5.github.io/glowyx-ui/docs/components/aspect-ratio/), [Container](https://chrisholloway5.github.io/glowyx-ui/docs/components/container/), [Grid](https://chrisholloway5.github.io/glowyx-ui/docs/components/grid/), [Labelled Separator](https://chrisholloway5.github.io/glowyx-ui/docs/components/labelled-separator/), [Layout Item](https://chrisholloway5.github.io/glowyx-ui/docs/components/layout-item/), [List and Detail](https://chrisholloway5.github.io/glowyx-ui/docs/components/list-detail/), [Overflow List](https://chrisholloway5.github.io/glowyx-ui/docs/components/overflow-list/), [Resizable Panels](https://chrisholloway5.github.io/glowyx-ui/docs/components/resizable-panels/), [Scroll Area](https://chrisholloway5.github.io/glowyx-ui/docs/components/scroll-area/), [Scroll Fade](https://chrisholloway5.github.io/glowyx-ui/docs/components/scroll-fade/), [Scroll Row](https://chrisholloway5.github.io/glowyx-ui/docs/components/scroll-row/), [Separator](https://chrisholloway5.github.io/glowyx-ui/docs/components/separator/) [and 5 more](https://chrisholloway5.github.io/glowyx-ui/docs/components/#layout) |
| Overlays&nbsp;(19) | [Alert Dialog](https://chrisholloway5.github.io/glowyx-ui/docs/components/alert-dialog/), [Bottom Sheet](https://chrisholloway5.github.io/glowyx-ui/docs/components/bottom-sheet/), [Confirm](https://chrisholloway5.github.io/glowyx-ui/docs/components/confirm/), [Confirm Popover](https://chrisholloway5.github.io/glowyx-ui/docs/components/confirm-popover/), [Context Menu](https://chrisholloway5.github.io/glowyx-ui/docs/components/context-menu/), [Dialog](https://chrisholloway5.github.io/glowyx-ui/docs/components/dialog/), [Dialog Host](https://chrisholloway5.github.io/glowyx-ui/docs/components/dialog-host/), [Dialog Layout](https://chrisholloway5.github.io/glowyx-ui/docs/components/dialog-layout/), [Drawer](https://chrisholloway5.github.io/glowyx-ui/docs/components/drawer/), [Drawer Layout](https://chrisholloway5.github.io/glowyx-ui/docs/components/drawer-layout/), [Hover Card](https://chrisholloway5.github.io/glowyx-ui/docs/components/hover-card/), [Menu](https://chrisholloway5.github.io/glowyx-ui/docs/components/menu/) [and 7 more](https://chrisholloway5.github.io/glowyx-ui/docs/components/#overlays) |
| Feedback&nbsp;(29) | [Alert](https://chrisholloway5.github.io/glowyx-ui/docs/components/alert/), [Alert Actions](https://chrisholloway5.github.io/glowyx-ui/docs/components/alert-actions/), [Banner](https://chrisholloway5.github.io/glowyx-ui/docs/components/banner/), [Callout](https://chrisholloway5.github.io/glowyx-ui/docs/components/callout/), [Circular Progress](https://chrisholloway5.github.io/glowyx-ui/docs/components/circular-progress/), [Connection Notice](https://chrisholloway5.github.io/glowyx-ui/docs/components/connection-notice/), [Cookie Consent](https://chrisholloway5.github.io/glowyx-ui/docs/components/cookie-consent/), [Empty State](https://chrisholloway5.github.io/glowyx-ui/docs/components/empty-state/), [Error Boundary](https://chrisholloway5.github.io/glowyx-ui/docs/components/error-boundary/), [Feedback Prompt](https://chrisholloway5.github.io/glowyx-ui/docs/components/feedback-prompt/), [Floating Card](https://chrisholloway5.github.io/glowyx-ui/docs/components/floating-card/), [Inline Message](https://chrisholloway5.github.io/glowyx-ui/docs/components/inline-message/) [and 17 more](https://chrisholloway5.github.io/glowyx-ui/docs/components/#feedback) |
| Charts&nbsp;(55) | [Area Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/area-chart/), [Bar Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/bar-chart/), [Bar List](https://chrisholloway5.github.io/glowyx-ui/docs/components/bar-list/), [Bar Race Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/bar-race-chart/), [Box Plot](https://chrisholloway5.github.io/glowyx-ui/docs/components/box-plot/), [Bump Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/bump-chart/), [Calendar Heatmap](https://chrisholloway5.github.io/glowyx-ui/docs/components/calendar-heatmap/), [Candlestick Chart](https://chrisholloway5.github.io/glowyx-ui/docs/components/candlestick-chart/), [Cause Diagram](https://chrisholloway5.github.io/glowyx-ui/docs/components/cause-diagram/), [Chart Annotations](https://chrisholloway5.github.io/glowyx-ui/docs/components/chart-annotations/), [Chart Axis](https://chrisholloway5.github.io/glowyx-ui/docs/components/chart-axis/), [Chart Frame](https://chrisholloway5.github.io/glowyx-ui/docs/components/chart-frame/) [and 43 more](https://chrisholloway5.github.io/glowyx-ui/docs/components/#charts) |
| Text effects&nbsp;(9) | [Blur Text](https://chrisholloway5.github.io/glowyx-ui/docs/components/blur-text/), [Count Up](https://chrisholloway5.github.io/glowyx-ui/docs/components/count-up/), [Gradient Text](https://chrisholloway5.github.io/glowyx-ui/docs/components/gradient-text/), [Rotating Text](https://chrisholloway5.github.io/glowyx-ui/docs/components/rotating-text/), [Scramble Text](https://chrisholloway5.github.io/glowyx-ui/docs/components/scramble-text/), [Shimmer Text](https://chrisholloway5.github.io/glowyx-ui/docs/components/shimmer-text/), [Split Text](https://chrisholloway5.github.io/glowyx-ui/docs/components/split-text/), [Text Highlight](https://chrisholloway5.github.io/glowyx-ui/docs/components/text-highlight/), [Typewriter](https://chrisholloway5.github.io/glowyx-ui/docs/components/typewriter/) |
| Background effects&nbsp;(6) | [Aurora](https://chrisholloway5.github.io/glowyx-ui/docs/components/aurora/), [Beams](https://chrisholloway5.github.io/glowyx-ui/docs/components/beams/), [Grid Pattern](https://chrisholloway5.github.io/glowyx-ui/docs/components/grid-pattern/), [Particles](https://chrisholloway5.github.io/glowyx-ui/docs/components/particles/), [Seeded Art](https://chrisholloway5.github.io/glowyx-ui/docs/components/seeded-art/), [Waves](https://chrisholloway5.github.io/glowyx-ui/docs/components/waves/) |
| Interactive effects&nbsp;(23) | [Animated List](https://chrisholloway5.github.io/glowyx-ui/docs/components/animated-list/), [Auto Height](https://chrisholloway5.github.io/glowyx-ui/docs/components/auto-height/), [Beam Connector](https://chrisholloway5.github.io/glowyx-ui/docs/components/beam-connector/), [Border Beam](https://chrisholloway5.github.io/glowyx-ui/docs/components/border-beam/), [Click Burst](https://chrisholloway5.github.io/glowyx-ui/docs/components/click-burst/), [Dock](https://chrisholloway5.github.io/glowyx-ui/docs/components/dock/), [Expanding Card](https://chrisholloway5.github.io/glowyx-ui/docs/components/expanding-card/), [Expanding Panels](https://chrisholloway5.github.io/glowyx-ui/docs/components/expanding-panels/), [Flip Card](https://chrisholloway5.github.io/glowyx-ui/docs/components/flip-card/), [Glow Border](https://chrisholloway5.github.io/glowyx-ui/docs/components/glow-border/), [Hover Fill](https://chrisholloway5.github.io/glowyx-ui/docs/components/hover-fill/), [Hover Highlight](https://chrisholloway5.github.io/glowyx-ui/docs/components/hover-highlight/) [and 11 more](https://chrisholloway5.github.io/glowyx-ui/docs/components/#interactive-effects) |
| Animated icons&nbsp;(20) | [Animated Health Icons](https://chrisholloway5.github.io/glowyx-ui/docs/components/animated-health/), [Animated Icon](https://chrisholloway5.github.io/glowyx-ui/docs/components/animated-icon/), [Animated Weather Icons](https://chrisholloway5.github.io/glowyx-ui/docs/components/animated-weather/), [Chevron Toggle Icon](https://chrisholloway5.github.io/glowyx-ui/docs/components/chevron-toggle-icon/), [Copy Check Icon](https://chrisholloway5.github.io/glowyx-ui/docs/components/copy-check-icon/), [Favourite Icons](https://chrisholloway5.github.io/glowyx-ui/docs/components/favorite-icons/), [Icon Swap](https://chrisholloway5.github.io/glowyx-ui/docs/components/icon-swap/), [Layout Toggle Icons](https://chrisholloway5.github.io/glowyx-ui/docs/components/layout-toggle-icons/), [Menu Close Icon](https://chrisholloway5.github.io/glowyx-ui/docs/components/menu-close-icon/), [Open Close Icons](https://chrisholloway5.github.io/glowyx-ui/docs/components/open-close-icons/), [Play Pause Icon](https://chrisholloway5.github.io/glowyx-ui/docs/components/play-pause-icon/), [Plus Toggle Icon](https://chrisholloway5.github.io/glowyx-ui/docs/components/plus-toggle-icon/) [and 8 more](https://chrisholloway5.github.io/glowyx-ui/docs/components/#icons) |
| Chat and AI&nbsp;(22) | [Agent Plan](https://chrisholloway5.github.io/glowyx-ui/docs/components/agent-plan/), [Conversation List](https://chrisholloway5.github.io/glowyx-ui/docs/components/conversation-list/), [Conversation Marker](https://chrisholloway5.github.io/glowyx-ui/docs/components/conversation-marker/), [Generated Image](https://chrisholloway5.github.io/glowyx-ui/docs/components/generated-image/), [Link Guard](https://chrisholloway5.github.io/glowyx-ui/docs/components/link-guard/), [Mask Painter](https://chrisholloway5.github.io/glowyx-ui/docs/components/mask-painter/), [Message](https://chrisholloway5.github.io/glowyx-ui/docs/components/message/), [Message Editor](https://chrisholloway5.github.io/glowyx-ui/docs/components/message-editor/), [Microphone Picker](https://chrisholloway5.github.io/glowyx-ui/docs/components/microphone-picker/), [Model Mark](https://chrisholloway5.github.io/glowyx-ui/docs/components/model-mark/), [Model Settings](https://chrisholloway5.github.io/glowyx-ui/docs/components/model-settings/), [Prompt Commands](https://chrisholloway5.github.io/glowyx-ui/docs/components/prompt-commands/) [and 10 more](https://chrisholloway5.github.io/glowyx-ui/docs/components/#ai) |
| Commerce&nbsp;(29) | [Add to Cart Button](https://chrisholloway5.github.io/glowyx-ui/docs/components/add-to-cart-button/), [Add-on Picker](https://chrisholloway5.github.io/glowyx-ui/docs/components/add-on-picker/), [Address Display](https://chrisholloway5.github.io/glowyx-ui/docs/components/address-display/), [App Store Button](https://chrisholloway5.github.io/glowyx-ui/docs/components/app-store-button/), [Cart Button](https://chrisholloway5.github.io/glowyx-ui/docs/components/cart-button/), [Cart Line](https://chrisholloway5.github.io/glowyx-ui/docs/components/cart-line/), [Checkout Section](https://chrisholloway5.github.io/glowyx-ui/docs/components/checkout-section/), [Coupon Field](https://chrisholloway5.github.io/glowyx-ui/docs/components/coupon-field/), [Delivery Tracker](https://chrisholloway5.github.io/glowyx-ui/docs/components/delivery-tracker/), [Free Shipping Meter](https://chrisholloway5.github.io/glowyx-ui/docs/components/free-shipping-meter/), [Gift Options](https://chrisholloway5.github.io/glowyx-ui/docs/components/gift-options/), [Order Card](https://chrisholloway5.github.io/glowyx-ui/docs/components/order-card/) [and 17 more](https://chrisholloway5.github.io/glowyx-ui/docs/components/#commerce) |
| App templates&nbsp;(1) | [Analytics dashboard](https://chrisholloway5.github.io/glowyx-ui/docs/blocks/analytics-dashboard/) |
| Themes&nbsp;(5) | [Frosted surfaces](https://chrisholloway5.github.io/glowyx-ui/docs/themes/effect-glass/), [Glowyx theme](https://chrisholloway5.github.io/glowyx-ui/docs/themes/theme/), [Gradients](https://chrisholloway5.github.io/glowyx-ui/docs/themes/effect-gradients/), [Lines and edges](https://chrisholloway5.github.io/glowyx-ui/docs/themes/effect-lines/), [Shadows](https://chrisholloway5.github.io/glowyx-ui/docs/themes/effect-shadows/) |
| Typography&nbsp;(161) | [Abril Fatface](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-abril-fatface/), [Academic Pairing](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-pairing-academic/), [Alfa Slab One](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-alfa-slab-one/), [Amiri](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-amiri/), [Anton](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-anton/), [Archivo](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-archivo/), [Atkinson Hyperlegible Mono](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-atkinson-hyperlegible-mono/), [Atkinson Hyperlegible Next](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-atkinson-hyperlegible-next/), [Be Vietnam Pro](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-be-vietnam-pro/), [Bebas Neue](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-bebas-neue/), [Big Shoulders](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-big-shoulders/), [Bitter](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/font-bitter/), and more: 138 under [Fonts](https://chrisholloway5.github.io/glowyx-ui/docs/fonts/#typography), 11 under [Components](https://chrisholloway5.github.io/glowyx-ui/docs/components/#typography) |
| Hooks&nbsp;(102) | [useAddressState](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-address-state/), [useAnnounce](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-announce/), [useAsyncAction](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-async-action/), [useAsyncOptions](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-async-options/), [useAudioLevel](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-audio-level/), [useAutoAdvance](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-auto-advance/), [useBreakpoint](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-breakpoint/), [useClickOutside](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-click-outside/), [useConfirmPress](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-confirm-press/), [useConnection](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-connection/), [useControllableState](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-controllable-state/), [useCopy](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/use-copy/) [and 90 more](https://chrisholloway5.github.io/glowyx-ui/docs/hooks/#hooks) |

<!-- /sync:groups -->

Each name links to its page in the docs. A component's page has a live preview, the code, the props and accessibility notes.

Templates are whole pages and sections built from these components, such as the [Analytics dashboard](https://chrisholloway5.github.io/glowyx-ui/docs/blocks/analytics-dashboard/). They aren't in the package: copy one with the shadcn CLI, as in `npx shadcn@latest add https://chrisholloway5.github.io/glowyx-ui/r/analytics-dashboard.json`.

## What makes it different

- **Accessibility is tested.** WCAG 2.2 AA is what we test for. [Base UI](https://base-ui.com) gives the interactive components their keyboard, focus and screen reader behaviour. Every core component and chart is checked with axe, and tests hold the theme's text to 4.5:1 contrast in light and dark mode.
- **One source, two routes.** The package and the copied files are the same components. CI copies every one into a new app with the shadcn CLI, then type-checks and builds it.
- **It uses shadcn/ui's theme names.** Colours and corners are CSS variables such as `--primary` and `--radius`, so copied components match the project they land in. [Set your own](https://chrisholloway5.github.io/glowyx-ui/docs/getting-started/#change-the-theme) in your stylesheet.
- **Charts without a chart library.** They are plain SVG and HTML. In a line or bar chart, the arrow keys move from point to point and screen readers get every value.
- **Effects respect reduced motion.** They hold still when the system asks for less motion, and pause when they are off-screen.
- **Server rendering works.** Interactive components carry `"use client"`, so a Next.js server component can import them directly. The ones that are only markup, such as Card and Badge, render on the server.
- **You ship what you import.** A page with only a Button gets no JavaScript for dialogs, charts or effects. (Next.js with webpack needs [one setting](https://chrisholloway5.github.io/glowyx-ui/docs/getting-started/#nextjs-with-webpack) for that.)

## Get started

### Install the package

Glowyx UI needs React 18.2 or later. Its TypeScript types are included. The oldest browsers it supports are Chrome and Edge 111, Safari 16.4 and Firefox 128, the same as Tailwind CSS v4.

```bash
npm install glowyx-ui
```

In an app you already have, keep your stylesheet. In a new app, replace the one it came with (`src/index.css` in Vite, `app/globals.css` in Next.js), because its colours would mix with the library's:

```css
body {
  background: var(--background);
  color: var(--foreground);
  font-family: system-ui, sans-serif;
}
```

**If the app uses Tailwind CSS v4**, its stylesheet has to start with these lines, above any rules:

```css
@import "tailwindcss";
@import "glowyx-ui/theme.css";

/* Your dark: classes follow .dark,
   as the components do. Leave this
   out if yours follow the system. */
@custom-variant dark {
  &:where(.dark, .dark *) {
    @slot;
  }
}
```

**Without Tailwind CSS**, import the ready-made styles once, in `src/main.tsx` (Vite) or `app/layout.tsx` (Next.js). Put them above your own stylesheet: then the classes you pass with `className` win over ours.

```tsx
import "glowyx-ui/styles.css";
import "./index.css"; // "./globals.css" in Next.js
```

Then make this your `src/App.tsx` (Vite) or `app/page.tsx` (Next.js):

```tsx
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "glowyx-ui";

export default function App() {
  return (
    <main style={{ padding: 32 }}>
      <Dialog>
        <DialogTrigger render={<Button />}>Open the dialog</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>It works</DialogTitle>
            <DialogDescription>
              Press Tab and focus stays in here. Press Escape and it goes back to the button.
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </main>
  );
}
```

With shadcn/ui, a Tailwind prefix, Tailwind CSS v3 or Next.js with webpack, some steps differ: see [Getting started](https://chrisholloway5.github.io/glowyx-ui/docs/getting-started/#install-the-package).

### Or copy the source

This route needs Tailwind CSS v4 and a `components.json`. If you don't have one, run this first. It can also start a new app that has both:

```bash
npx shadcn@latest init
```

Then copy the components:

```bash
npx shadcn@latest add https://chrisholloway5.github.io/glowyx-ui/r/dialog.json
npx shadcn@latest add https://chrisholloway5.github.io/glowyx-ui/r/button.json
```

The CLI copies Dialog, Button and their helper files into your project, and installs the packages they need. From then on the files are yours. If your project already has a `button.tsx` (`init` writes shadcn/ui's), the CLI asks before it replaces it. Dialog works with either.

To run the example above on the copied files, change its imports to these:

```tsx
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
```

Copied components take the colours your project already has. For the Glowyx colours, add `https://chrisholloway5.github.io/glowyx-ui/r/theme.json` the same way. The CLI warns that it overwrites variables and components. Answer `y`: only your stylesheet changes.

### Dark mode

Add the class `dark` to `<html>`, and every component switches to its dark colours. So does the page, if its background and text use `--background` and `--foreground` as above. With the Glowyx theme, the scrollbars, date icons and other parts that the browser draws turn dark too. The docs show [how to follow the system setting](https://chrisholloway5.github.io/glowyx-ui/docs/getting-started/#dark-mode).

## What comes next

- **0.2.0:** more effects, among them text reveals, particle and grid backgrounds, tilt and spotlight cards, a marquee and a dock.
- **After that:** prop playgrounds, a theme customiser and search in the docs.

The [Roadmap](https://github.com/chrisholloway5/glowyx-ui/wiki/Roadmap) has the full list. If something is missing from it, [request a component](https://github.com/chrisholloway5/glowyx-ui/issues/new?template=component_request.yml).

## Versions

Until 1.0, names and props may change in a minor version, such as 0.2.0. The [changelog](https://github.com/chrisholloway5/glowyx-ui/blob/main/packages/ui/CHANGELOG.md) lists every change and what to do about it. Patch versions, such as 0.1.1, never break anything, and `npm update` takes only those.

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) explains the set-up and how a change gets in. Please follow the [Code of Conduct](CODE_OF_CONDUCT.md).

- [Report a bug](https://github.com/chrisholloway5/glowyx-ui/issues/new?template=bug_report.yml)
- [Request a component or effect](https://github.com/chrisholloway5/glowyx-ui/issues/new?template=component_request.yml)
- [Ask a question](https://github.com/chrisholloway5/glowyx-ui/discussions)
- [Report a security issue privately](SECURITY.md)

If Glowyx UI is useful to you, a star helps other developers find it.

## Licence

[MIT](LICENSE). Free for personal and commercial use.
