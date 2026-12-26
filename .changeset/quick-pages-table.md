---
"glowyx-ui": patch
---

Add a row to a long `Table`, or change one, without having every cell of it styled again. A striped table, one with a header that stays and one with pinned cells look as they did. One thing differs, with `glowyx-ui/styles.css` in an app that has a rule such as `*{border-color:#e5e7eb}`: beside pinned cells, the line below a row without one, such as a group's name, has that colour.
