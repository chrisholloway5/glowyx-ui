---
"glowyx-ui": patch
---

Let a step of a trace have no more time of its own than it took. Until now `buildTrace`, and with it Trace Chart, added the wait for a child that began after its parent had ended: a step of 10 seconds could say that 40 were its own, and be named as the slowest one.
