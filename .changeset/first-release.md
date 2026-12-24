---
"glowyx-ui": minor
---

The first release: 46 free, MIT-licensed React components. (0.0.0 was a placeholder.)

- **Two ways to use them.** Install the package, or copy a component's source into your project with the shadcn CLI. Both come from the same code.
- **With or without Tailwind CSS.** Import `glowyx-ui/theme.css` into a Tailwind CSS v4 app, or the ready-made `glowyx-ui/styles.css` into an app without Tailwind.
- **Yours to theme.** Colours and corners are CSS variables, for light and dark mode. They keep shadcn/ui's names, so a shadcn/ui theme works as it is.
- **Accessible.** The interactive parts are built on [Base UI](https://base-ui.com). The components and charts are tested with axe, and most controls with a keyboard too.
- **Ready for server rendering.** Works in the Next.js App Router. If you build with webpack, one setting keeps the components you don't use out of the page: Getting started has it.

It needs React 18.2 or later, and it ships as ES modules with TypeScript types. Every component has a live preview and its props in the [docs](https://chrisholloway5.github.io/glowyx-ui/).

Until 1.0, a minor version such as 0.2.0 may change how a component is used. This changelog will mark each such change "Breaking:" and say what to do. A patch version such as 0.1.1 only fixes things.

### Forms and inputs

- **Button**: six variants, three heights, icon sizes and a loading state that keeps focus. `buttonVariants` gives a link the same look.
- **Input**: a text field with clear focus and invalid states.
- **Textarea**: a multi-line text field that can grow with its content.
- **Label**: a form label that dims when its control is disabled.
- **Field**: ties a control to its label, description and error message, and groups controls in a fieldset.
- **Form**: checks its fields on submit, moves the focus to the first wrong one and shows errors from a server.
- **Checkbox**: with an indeterminate state, and a group that one checkbox can check all at once.
- **Radio Group**: options where only one can be chosen.
- **Switch**: an on/off control for settings that take effect at once.
- **Slider**: picks a value or a range, by dragging or with the arrow keys.
- **Select**: picks one option, or several, from a list that opens from a button.
- **Combobox**: a select you can type in to filter the options.
- **Toggle**: a button that stays pressed until it is pressed again.
- **Toggle Group**: a row of toggles where one or several can be pressed.
- **Number Field**: a number input with minus and plus buttons, limits and formatting.

### Data display

- **Avatar**: a person's picture, or their initials, alone or in a group.
- **Badge**: a short label for a status, a count or a category.
- **Card**: a surface for related content, with a header, title, description, action, content and footer.
- **Table**: a semantic table with a caption, a footer and sort buttons for its columns.
- **Kbd**: a key or a shortcut.
- **Separator**: a thin line between sections, across or down.
- **Skeleton**: a placeholder in the shape of content that is still loading.
- **Progress**: shows how far a task has got, or that it is under way.
- **Spinner**: says that something is loading.

### Overlays and feedback

- **Alert**: a message that stands out from the page, with an optional status.
- **Toast**: short messages that go away on their own, or wait for an answer. Call `toast()` from anywhere.
- **Dialog**: a window over the page that keeps focus inside and returns it on closing.
- **Alert Dialog**: asks people to confirm before something happens.
- **Drawer**: a panel that slides in from an edge of the screen and can be swiped away.
- **Popover**: extra content or controls in a panel that opens from a button.
- **Tooltip**: a short label that appears when a control is hovered or focused.
- **Preview Card**: a preview of a link's destination that appears on hover.
- **Menu**: a list of actions that opens from a button, with submenus, checkboxes and radio items.
- **Context Menu**: the same menu, opened by a right-click or a long press.

### Navigation and layout

- **Tabs**: panels shown one at a time, chosen from a row of tabs.
- **Accordion**: a stack of sections that each open to show more.
- **Collapsible**: one section that opens and closes.
- **Breadcrumbs**: the trail of pages that leads to the current one.
- **Pagination**: links to the pages of a long list. `paginationRange` works out which pages to show.
- **Scroll Area**: a scrolling region with a slim scrollbar in the theme's colours.

### Charts

Drawn in SVG and HTML, with no charting library. Every chart but Sparkline, which sits beside a number, also gives its values as text to screen readers.

- **Line Chart**: a trend, with up to five series. Any of them can fill the area below it.
- **Bar Chart**: columns or horizontal bars, with up to three series.
- **Donut Chart**: the parts of a whole. The smallest are gathered under "Other".
- **Sparkline**: the shape of a trend, beside a number.

Their colours are five new theme variables, `--chart-1` to `--chart-5`, for light and dark mode.

The copy registry also has `analytics-dashboard`, a whole dashboard built from these components. It isn't in the package.

### Effects

- **Aurora**: a drifting light background.
- **Gradient Text**: text painted with a slowly moving gradient.

Both pause when they are off-screen, and stay still for people who ask their system for reduced motion. The hooks `useReducedMotion`, `useInView` and `usePageVisible` help you do the same in your own effects.
