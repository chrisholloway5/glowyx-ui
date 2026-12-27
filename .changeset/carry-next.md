---
"glowyx-ui": patch
---

`withReturnPath`, and `carry` of `useReturnPath`, add no `next` to a link that leads to that page itself. When your server answered a sign-in with the page somebody wanted, its address ended in `?next=` and the same address once more.
