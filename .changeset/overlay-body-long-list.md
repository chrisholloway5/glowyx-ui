---
"glowyx-ui": patch
---

Open a Dialog, a Drawer or another window with a very long list in it sooner. To know whether the keyboard can scroll the list, `useOverlayBody` read through all of it, each time that something in it changed. Now it stops at the first button or link.
