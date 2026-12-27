---
"glowyx-ui": patch
---

Returns Picker gives each of its ticks an id of its own. All of them had the same one, so a label or a script that asks for an id found only the first.
