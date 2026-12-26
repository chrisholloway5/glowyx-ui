---
"glowyx-ui": patch
---

Give the stand-in of a font a size of its own for each weight whose letters are much wider or narrower than its regular or its bold, in Font Fallbacks and in the stylesheets under `fonts/`. A line in Syne at 600 was 9% too long until the font arrived, and one at 800 was 30% too short. Metrics of your own can name such weights in `widths`.
