# Component catalogue

Every component in Glowyx UI, and the names of [what 0.2.0 adds](#coming-in-020). The released ones link to the docs, where each has a live preview, its code, its props and accessibility notes.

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

## Coming in 0.2.0

These are built and in final testing, and not released yet. Each gets its page in the docs when 0.2.0 comes out. The [Roadmap](Roadmap) has the numbers, and what else comes with them.

- **Forms and inputs** (51): Autocomplete · Button Group · Character Count · Checkbox List · Choice Card · Choice Chips · Code Field · Color Picker · Color Swatch Picker · Conditional Fields · Copy Button · Copy Field · Country Select · Currency Input · Email Field · Error Summary · Expanding Button · Field Trigger · File Upload · Form Layout · Icon Button · Info Tip · Inline Edit · Input Group · Like Button · Listbox · Masked Input · Mention Text · Multi Select · Native Select · Number Pad · Number Scrub · Opinion Scale · OTP Field · Password Field · Phone Input · Preference Matrix · Question Flow · Range Filter · Ranking List · Rating · Resizable Textarea · Save Status · Search Field · Searchable Select · Segmented Control · Settings List · Slider Scale · Spam Trap · Split Button · Tags Input
- **Dates and times** (21): Calendar · Calendar Parts · Date Field · Date Picker · Date Presets · Date Range Field · Date Range Picker · Date Strip · Local Time · Month Picker · Opening Hours · Period Picker · Range Calendar · Relative Time · Time Field · Time Picker · Time Zone Select · Timer · Week Picker · Wheel Picker · Year Calendar
- **Data display** (28): Code Block · Command Snippet · Comment · Data Table Bulk Bar · Data Table Filters · Data Table Pagination · Data Table Toolbar · Data Table Views · Description List · File Item · File Type Icon · Icon Tile · Illustration · Indicator · Item List · Meter · Poll · Product Illustrations · QR Code · Reactions · Show More · Sortable List · Stat · Status · Success Illustrations · Tag · Timeline · Virtual List
- **Media** (24): Audio Player · Avatar Extras · Avatar Upload · Browser Frame · Call Grid · Camera Capture · Device Frame · Document Viewer · Figure · Image · Image Compare · Image Cropper · Image Magnifier · Image Markup · Image Placeholder · Lightbox · Media Player · Media Player Options · Photo Collage · Transcript · Video Embed · Video Player · Video Thumbnail · Waveform
- **Navigation** (23): App Shell · Back to Top · Bottom Nav · Breadcrumbs Menu · Command · Load More · Menubar · Mobile Nav · Nav Levels · Nav List · Nav Rail · Navbar · Page Dots · Page Header · Pager · Previous and Next · Sidebar · Site Footer · Skip Link · Stepper · Tab Nav · Table of Contents · Toolbar
- **Layout** (15): Aspect Ratio · Container · Grid · Labelled Separator · Layout Item · List and Detail · Overflow List · Resizable Panels · Scroll Fade · Scroll Row · Split Layout · Stack · Sticky Bar · Theme Provider · Theme Scope
- **Overlays** (11): Bottom Sheet · Confirm · Confirm Popover · Dialog Host · Dialog Layout · Drawer Layout · Hover Card · Popover: arrow, sizes and scrolling · Responsive Dialog · Speed Dial · Tooltip: arrow, shortcut and reasons
- **Feedback** (24): Alert Actions · Banner · Callout · Circular Progress · Connection Notice · Cookie Consent · Empty State · Error Boundary · Feedback Prompt · Floating Card · Inline Message · Load State · Loading Overlay · Permission Prompt · Presence · Process Steps · Result · Result Mark · Save Bar · Selection Bar · Setup Checklist · Skeleton Layouts · Toast Extras · Undo Toast
- **Charts** (52): Area Chart · Bar List · Bar Race Chart · Box Plot · Bump Chart · Calendar Heatmap · Candlestick Chart · Cause Diagram · Chart Annotations · Chart Axis · Chart Frame · Chart Group · Chart Legend · Chart Panel · Chart Player · Chart Selection Box · Chart Table · Chart Tooltip · Chart Zoom · Cohort Chart · Commit Graph · Control Chart · Density Chart · Difference Chart · Dot Map · Dumbbell Chart · Editable Chart · Funnel Chart · Heatmap · Horizon Chart · Journey Map · Linear Gauge · Liquid Gauge · Live Chart · Lollipop Chart · Mirror Bar Chart · Pareto Chart · Pie Chart · Progress Ring · Range Area Chart · Range Bar Chart · Ridgeline Chart · Sequence Diagram · Small Multiples · Stacked Bar Chart · Tile Map · Timeline Chart · Tornado Chart · Trace Chart · Violin Chart · Waffle Chart · Waterfall Chart
- **Text effects** (8): Blur Text · Count Up · Rotating Text · Scramble Text · Shimmer Text · Split Text · Text Highlight · Typewriter
- **Background effects** (5): Beams · Grid Pattern · Particles · Seeded Art · Waves
- **Interactive effects** (23): Animated List · Auto Height · Beam Connector · Border Beam · Click Burst · Dock · Expanding Card · Expanding Panels · Flip Card · Glow Border · Hover Fill · Hover Highlight · Hover Reveal · Hover Swap · Image Trail · Magnetic · Marquee · Orbit · Press Ripple · Pulse Ring · Scroll Scene · Spotlight Card · Tilt Card
- **Animated icons** (20): Animated Health Icons · Animated Icon · Animated Weather Icons · Chevron Toggle Icon · Copy Check Icon · Favourite Icons · Icon Swap · Layout Toggle Icons · Menu Close Icon · Open Close Icons · Play Pause Icon · Plus Toggle Icon · Repeat Mode Icon · Search Close Icon · Send Stop Icon · Slash Toggle Icons · Task Status Icon · Theme Icon · Transfer Progress Icon · Volume Icon
- **Chat and AI** (22): Agent Plan · Conversation List · Conversation Marker · Generated Image · Link Guard · Mask Painter · Message · Message Editor · Microphone Picker · Model Mark · Model Settings · Prompt Commands · Prompt Input · Prompt Queue · Prompt Template · Response Comparison · Tool Approval · Tool Picker · Voice Input · Voice Orb · Voice Picker · Workflow Node
- **Commerce** (32): Add to Cart Button · Add-on Picker · Address Display · App Store Button · Cart Button · Cart Line · Checkout Section · Coupon Field · Delivery Tracker · Free Shipping Meter · Gift Options · Order Card · Order Summary · Pay Button · Payment Card · Payment Field Frame · Payment Mark · Pickup Picker · Price · Price Tiers · Product Card · Quantity Stepper · Rating Summary · Returns Picker · Review Card · Seat Picker · Sticky Buy Bar · Stock Status · Subscription Options · Variant Matrix · Variant Picker · Wishlist Button
- **Typography** (11): Drop Cap · Fit Text · Inline List · Link · Link Overlay · List · Number Text · Pull Quote · Search Highlight · Sidenote · Truncate
- **Hooks** (99): useAddressState · useAnnounce · useAsyncAction · useAsyncOptions · useAudioLevel · useAutoAdvance · useBreakpoint · useClickOutside · useConfirmPress · useConnection · useControllableState · useCopy · useDataTable · useDateSegments · useDateSettings · useDeadline · useDebouncedCallback · useDebouncedValue · useDismissed · useDocumentOrder · useDocumentTitle · useDraft · useDragGesture · useDragOrder · useEdgeInset · useElapsed · useElementSize · useEnterExit · useEventListener · useFavicon · useFieldGroup · useFileDrop · useFitScale · useFocusTrap · useFocusWithin · useFormSubmit · useFullscreen · useGridCells · useHash · useHeldKey · useHotkey · useHydrated · useIdle · useImageColors · useImageStatus · useInputKind · useInterval · useIsCut · useIsomorphicLayoutEffect · useKeyboardInset · useLayoutMotion · useLeaveGuard · useLongPress · useMediaQuery · useMediaState · useMergedRefs · useMoney · useMotionScope · useNow · useObjectUrl · useOptimisticValue · useOverflowItems · usePanZoom · usePasskey · usePointerDrag · usePrevious · usePrint · useRecords · useRemembered · useResend · useResizeHandle · useResizeObserver · useRovingFocus · useScrollLock · useScrollProgress · useScrollRestore · useScrollSpy · useScrollState · useSmoothText · useSound · useStableCallback · useSteadyPending · useSteps · useStepUp · useStickToBottom · useTargetRect · useTextFit · useTextFormat · useThemeReveal · useThrottledCallback · useTimeout · useToggle · useTree · useUndo · useVirtualRows · useVoiceRecorder · useWakeLock · useWhyRender · useWindowSize

Missing something? [Request a component](https://github.com/chrisholloway5/glowyx-ui/issues/new?template=component_request.yml).
