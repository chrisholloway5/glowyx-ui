---
"glowyx-ui": patch
---

In an app with Tailwind CSS, let a menu, a dialog or a message open without the browser working out the styles of the whole page again. On a test page with a table of 100 rows it was 522 elements each time, and now it is 22, as with `glowyx-ui/styles.css`. It came from the lines between the columns of TimePicker, which look as before. Tailwind's own `space-x-*`, `space-y-*`, `divide-x` and `divide-y` do the same to a page, so a page that has one of them in its own code keeps that work.
