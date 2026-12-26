---
"glowyx-ui": patch
---

Add a row to a long `Table`, or change one, without having every cell of it styled again. A striped table, one with a header that stays and one with pinned cells look as they did. One thing differs, with `glowyx-ui/styles.css`, a pinned column and a rule of your app for all elements: the line of a row that has no pinned cell, such as a group's name over all columns or a footer's row. With `*{border-color:#e5e7eb}` it takes that colour. With `*{border:0 solid}`, as Tailwind 3 resets borders, it is gone if the rule comes after our stylesheet, and has the colour of the text, or the one the reset names, if it comes before.
