---
"glowyx-ui": patch
---

useScrollLock: in Safari the page no longer grows by the width of its scrollbar while it is locked, neither before 18.2 nor with a scrollbar that you draw with `::-webkit-scrollbar`. What is `fixed` to the right edge still moves there.
