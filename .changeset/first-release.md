---
"glowyx-ui": minor
---

Glowyx UI is a free React component library under the MIT licence. This first release has 46 components, from buttons, form controls and dialogs to charts and animated effects.

```bash
npm install glowyx-ui
```

[Getting started](https://chrisholloway5.github.io/glowyx-ui/docs/getting-started/) says which stylesheet to import. [Components](https://chrisholloway5.github.io/glowyx-ui/docs/components/) has a page for each one, with a live preview, its code and its props.

- **Two ways to use them.** Install the package, or copy a component's source into a Tailwind CSS v4 project with the shadcn CLI. Both come from the same code.
- **With or without Tailwind CSS.** Import `glowyx-ui/theme.css` into a Tailwind CSS v4 app, or the ready-made `glowyx-ui/styles.css` into an app without Tailwind. The ready-made one leaves your own styles alone.
- **Yours to theme.** Colours and corners are CSS variables, for light and dark mode. They have shadcn/ui's names, so in a shadcn/ui project the components take the colours you have. Some parts have [other names than shadcn/ui's](https://chrisholloway5.github.io/glowyx-ui/docs/getting-started/#coming-from-shadcn-ui).
- **Accessible.** The interactive parts are built on [Base UI](https://base-ui.com), which handles keys, focus and screen readers. All components but the two effects are tested with axe, and the theme's text has a contrast of at least 4.5:1.
- **Ready for server rendering.** They work in the Next.js App Router, and those that are only markup, such as Card and Badge, stay server components. With webpack, [one setting](https://chrisholloway5.github.io/glowyx-ui/docs/getting-started/#nextjs-with-webpack) keeps components you don't use out of your pages.
- **Right to left.** The components follow the page's writing direction. Wrap your app in `DirectionProvider` so that the arrow keys do too.
- **A dashboard to copy.** The [Analytics dashboard](https://chrisholloway5.github.io/glowyx-ui/docs/blocks/analytics-dashboard/) is a whole page built from these components. It isn't in the package.

You need React 18.2 or later. The oldest browsers Glowyx UI supports are Chrome and Edge 111, Safari 16.4 and Firefox 128, the same as Tailwind CSS v4. The package holds ES modules with TypeScript types. Every component can also be imported from a path of its own, such as `glowyx-ui/button`.

Until 1.0, a minor version such as 0.2.0 may change how a component is used. This changelog will mark each such change "Breaking:" and say what to do. A patch version such as 0.1.1 only fixes things.

### Forms and inputs

- **Button**: six variants, three heights, four icon sizes and a loading state that keeps focus. `buttonVariants` gives a link the same look.
- **Input**: a text field in three heights.
- **Textarea**: a multi-line text field that can grow with its content, where the browser supports `field-sizing`.
- **Label**: a form label that dims when its control is disabled.
- **Field**: ties a control to its label, description and error message, and groups controls in a fieldset.
- **Form**: shows every error on submit, moves the focus to the first, and takes errors from your server.
- **Checkbox**: on its own, or in a group that one checkbox can check all at once. It has an indeterminate state.
- **Radio Group**: options where only one can be chosen.
- **Switch**: an on/off control for settings that take effect at once.
- **Slider**: picks a value or a range, by dragging or with the arrow keys.
- **Select**: picks one option, or several, from a list that opens from a button.
- **Combobox**: a Select you can type in to filter the options.
- **Toggle**: a button that stays pressed until it is pressed again. `toggleVariants` gives one of your own the same look.
- **Toggle Group**: a row of toggles where one or several can be pressed.
- **Number Field**: a number input with minus and plus buttons, limits and formatting.

### Data display

- **Avatar**: a person's picture, or their initials, alone or in a group.
- **Badge**: a short label for a status, a count or a category.
- **Card**: a surface with a header, title, description, action, content and footer.
- **Table**: a semantic table with a caption, a footer and sort buttons for its columns.
- **Kbd**: a key or a shortcut, drawn as a small key.
- **Separator**: a thin line between sections, across or down.
- **Skeleton**: a placeholder in the shape of content that is still loading.
- **Progress**: shows how far a task has got, or that it is under way.
- **Spinner**: shows that something is loading, and tells screen readers so.

### Overlays and feedback

- **Alert**: a message that stands out from the page, with an optional status.
- **Toast**: short messages that go away on their own, or wait for an answer. Render `<Toaster />` once, then call `toast()` from anywhere.
- **Dialog**: a window over the page that keeps focus inside and returns it on closing.
- **Alert Dialog**: asks people to confirm before something happens.
- **Drawer**: a panel that slides in from an edge of the screen and can be swiped away.
- **Popover**: extra content or controls in a panel that opens from a button.
- **Tooltip**: a short label that appears when a control is hovered or focused.
- **Preview Card**: a preview of a link's destination that appears when the link is hovered or focused.
- **Menu**: a list of actions that opens from a button, with submenus, checkboxes and radio items.
- **Context Menu**: the same menu, opened by a right-click or a long press.

### Navigation and layout

- **Tabs**: panels shown one at a time, chosen from a row or a column of tabs.
- **Accordion**: a stack of sections that each open to show more.
- **Collapsible**: one section that opens and closes.
- **Breadcrumbs**: the trail of pages that leads to the current one.
- **Pagination**: links to the pages of a long list. `paginationRange` works out which pages to show.
- **Scroll Area**: a scrolling region with a slim scrollbar in the theme's colours.

### Charts

Drawn in SVG and HTML, with no charting library. Screen readers get the values of every chart but Sparkline, which sits beside a number.

- **Line Chart**: a trend, with up to five series. Any of them can fill the area below it.
- **Bar Chart**: columns or horizontal bars, with up to three series.
- **Donut Chart**: the parts of a whole. When there are many, the smallest are gathered under "Other".
- **Sparkline**: the shape of a trend, beside a number.

Their colours are five theme variables, `--chart-1` to `--chart-5`.

### Effects

- **Aurora**: a drifting light background.
- **Gradient Text**: text painted with a slowly moving gradient.

Both pause when they are off-screen or you set `paused`, and stay still for people who ask their system for less motion. The hooks `useReducedMotion`, `useInView` and `usePageVisible` help you do the same in your own effects.

### If you used it before 0.1.0

This is for you if you installed 0.0.0 from npm or copied components from the docs. Your copies keep working: the files are yours. To update one, copy all of yours again together, because they share files that have changed.

- `SelectLabel` and `SelectLabelProps` are now `SelectFieldLabel` and `SelectFieldLabelProps`.
- `size` on Input and ComboboxInput is now `"sm"`, `"md"` or `"lg"`, no longer a number of characters. Set the width with a class.
- Gradient Text takes `duration` instead of `speed`, still in seconds, and `paused` instead of `animate={false}`. In your own CSS, `data-glowyx-gradient` is now `data-glowyx-gradient-text`, and its variables start with `--glowyx-gradient-text-`.
- A Toggle with only an icon needs `size="icon"`, or `"icon-sm"` for `"sm"` and `"icon-lg"` for `"lg"`. Without it, it is now wider than it is high.
- `theme.css` no longer decides what your own `dark:` classes follow. If yours follow the class `dark`, add `@custom-variant dark (&:where(.dark, .dark *));` to your stylesheet.
- `styles.css` now reaches the components only. If your own elements used its classes, such as `flex`, write those yourself.
- Combobox now highlights the first match as you type, and Enter takes it. `autoHighlight={false}` stops that.
- `disabled`, `readOnly` and `required` go on Combobox, no longer on ComboboxInput. A `max-h-*` for a taller list goes on ComboboxContent, no longer on ComboboxList.
- Radio Group's values are no longer `any`, and Toggle Group's now have the type of its `value` or `defaultValue`. If TypeScript rejects your `onValueChange`, give its value a type, such as `(value: string) => setPlan(value)`, or `string[]` for Toggle Group.
- `CardPartProps` and `DialogPartProps` are now a type for each part, such as `CardHeaderProps`.
- In your own CSS, the `data-slot` called `dialog-overlay` is now `dialog-backdrop`, and `select-label` is `select-field-label`. Number Field's border has moved from `number-field-group` to `number-field`.
