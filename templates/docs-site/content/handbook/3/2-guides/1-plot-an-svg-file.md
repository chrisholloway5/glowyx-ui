---
title: Plot an SVG file
description: Take a drawing from any program, fit it to the paper, and know what a pen can't draw.
changed: 2026-12-08
---

Most drawing programs save SVG, and Nibfarer reads the lines in it.

## Fit it to the paper

```js tab="JavaScript"
const page = sheet("A4", { margin: 15 });
page.svg("harbour.svg", { fit: "inside" });
```

```python tab="Python"
page = sheet("A4", margin=15)
page.svg("harbour.svg", fit="inside")
```

```bash tab="Terminal"
nibfarer draw harbour.svg --paper A4 --margin 15 --fit inside
```

With `inside` the drawing is as large as the margin allows, in the middle of the sheet. With `none` it keeps the size that the file says, and its corner is at `0, 0`. That is what you want for a drawing that has to have exact measures.

## What a pen can't draw

A pen has one colour and one width. So a few things in a file get another meaning, or none:

| In the file | On paper |
|---|---|
| A line, however thick | One stroke of the pen |
| A filled shape | Its outline. [Fill an area](3-fill-an-area.md) shows how to fill it |
| Text | Nothing. Turn it into paths in your drawing program |
| A photo, a shadow, a gradient | Nothing |

`nibfarer preview` names all that is left out, so you know it before the pen does.

## Curves

The machine only goes straight, so curves become many short lines. `detail` says how far those may be from the true curve:

![One circle drawn three times. With a detail of 3 mm it has visible corners, with 0.5 mm it is nearly round, and with 0.05 mm no corner can be seen.](drawing:detail "The same circle, 68 mm across, with three values for detail.")

The default is 0.05 mm, which is less than the width of the finest pen. A larger value makes small files for slow machines:

```bash
nibfarer draw harbour.svg --detail 0.2
```
