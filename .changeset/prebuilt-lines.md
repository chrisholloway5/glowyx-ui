---
"glowyx-ui": patch
---

With `glowyx-ui/styles.css`, a `DescriptionList` with `lines` or `layout="table"` has its lines and its padding, the panel of enclosed `Tabs` its border and its padding, and `TimePicker` the lines between its columns, and a component of ours at the start of a `SiteFooterBar` keeps the rest at the end. The same goes for `divide-x` in a `className` of yours, such as a `Stack`'s, where our components stand in it. They were missing there, and an app with Tailwind had them.
