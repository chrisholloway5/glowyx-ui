---
"glowyx-ui": patch
---

Keep an item in view that a key or the menu moves, in `useDragOrder` and so in Sortable List, also where the list scrolls. Until now it was looked for where it had been, and went out of view with the focus on it, unless the reader wants less motion.
