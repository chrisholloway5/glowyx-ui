---
"glowyx-ui": patch
---

**Mobile Nav** brings some 40 kB less script to each page, gzipped: its drawer is fetched once the page stands, or with the first press. When it can't be fetched, `onOpenChange` gets the reason `load-error`, and the next press tries again. If your tests open the menu, let them wait for the dialog.
