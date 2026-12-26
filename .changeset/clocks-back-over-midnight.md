---
"glowyx-ui": patch
---

Let `listOccurrences` find an event in the minutes before the clocks go back over midnight, as they did in St John's until 2011 at 0:01. When a window began or ended with a moment of the hour that comes twice, the event could be missing, though it lies in the window.
