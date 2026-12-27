---
"glowyx-ui": patch
---

`useEdgeInset`, and all bars that use it: when your code moves the focus from something else to a field in the bar, the page stays where it is in Chrome too. While nothing has the focus, call `focus({ preventScroll: true })`.
