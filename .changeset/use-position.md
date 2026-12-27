---
"glowyx-ui": minor
---

Add `usePosition`: it tells where the reader is on earth, how sure that is and why it isn't known. It never asks by itself: nothing goes to the browser until `ask` is called from a press, and the watch is cleared when the component goes.
