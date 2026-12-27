---
"glowyx-ui": patch
---

Search Field: what somebody types into a page that a server sent, before its scripts have come, stays there. It used to be wiped out as the page woke up. `onValueChange` now runs with it once, and `onSearch` after the usual pause if `delay` is set.
