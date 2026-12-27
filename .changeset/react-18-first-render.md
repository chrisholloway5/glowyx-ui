---
"glowyx-ui": patch
---

On React 18, a server's page is taken over as it is also by pieces that set a state while they first render. Live Chart was drawn anew for a reader who wants less motion, and `useNow`, `useToday`, `useHydrated`, `useMediaQuery` and the like gave such a component of yours the browser's answer too early.
