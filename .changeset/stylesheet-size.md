---
"glowyx-ui": minor
---

`styles.css` and `theme.css` hold the classes of every component, so they have grown with the library: `styles.css` weighs about 160 kB gzipped, where it was 16. With Tailwind CSS v4, `theme-only.css` keeps out what you don't use. Where no bundler leaves out the rest, as in most tests, import from a path such as `glowyx-ui/button`: `glowyx-ui` itself loads every component.

`theme.css` now needs Tailwind CSS 4.1 or later. An earlier one stops with "`@source` paths must be quoted".

With `styles.css`, more class names now work on our components, such as `hidden` and `max-w-sm`. If you have a class of your own called `outline` or `shadow`, a component with it gets ours as well. Beside Tailwind CSS v3, your app's `rounded-lg` or `h-9` no longer changes the corners and heights of our components.
