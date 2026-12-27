---
"glowyx-ui": minor
---

Add `useScript`: it loads somebody else's script once, when it is allowed, and says when it is ready. Two widgets that need the same script share one tag, and one that mounts later hears that it is ready though the load event has long passed.
