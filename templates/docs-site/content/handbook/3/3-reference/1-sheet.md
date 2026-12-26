---
title: Sheet
description: Every call that puts lines on a sheet of paper, with what it takes and what it gives back.
changed: 2026-12-08
---

A sheet holds lines and knows nothing of a machine. You can make one, save it and test it without a plotter.

## sheet

```js tab="JavaScript"
sheet(paper, { margin, landscape });
```

```python tab="Python"
sheet(paper, margin=10, landscape=False)
```

| Name | Type | Default | What it is |
|---|---|---|---|
| `paper` | name or `[width, height]` | needed | [One of the sizes](../1-start/2-paper-and-coordinates.md#sizes), or two numbers in mm |
| `margin` | number | `10` | What stays empty around the edge, in mm |
| `landscape` | boolean | `false` | Whether a named size lies on its side |

## path

Draws a line through points. It gives back the shape, for `fill`.

```js tab="JavaScript"
page.path([[20, 20], [80, 20], [50, 70]], { closed: true });
```

```python tab="Python"
page.path([(20, 20), (80, 20), (50, 70)], closed=True)
```

| Name | Type | Default | What it is |
|---|---|---|---|
| `points` | list of `[x, y]` | needed | Two or more, in mm |
| `closed` | boolean | `false` | Whether the pen returns to the first point |

## circle

```js tab="JavaScript"
page.circle([105, 148.5], 40);
```

```python tab="Python"
page.circle((105, 148.5), 40)
```

Takes the middle and the radius, and gives back the shape.

## fill

Draws parallel lines inside a closed shape. [Fill an area](../2-guides/3-fill-an-area.md) shows how they look.

| Name | Type | Default | What it is |
|---|---|---|---|
| `shape` | shape | needed | What `path` or `circle` gave back |
| `gap` | number | `2` | From line to line, in mm |
| `angle` | number | `45` | In degrees, where 0 is level |
| `outline` | boolean | `true` | Whether the edge is drawn too |

## text

Writes with letters of single strokes, as an engraver does. They have no thickness to fill.

```js tab="JavaScript"
page.text("Harbour, 1 of 12", [20, 280], { size: 5 });
```

```python tab="Python"
page.text("Harbour, 1 of 12", (20, 280), size=5)
```

| Name | Type | Default | What it is |
|---|---|---|---|
| `words` | text | needed | Latin letters with accents, numbers and common signs |
| `at` | `[x, y]` | needed | Where the first letter stands on its line |
| `size` | number | `5` | The height of a capital, in mm |

## svg

Puts the lines of a file on the sheet. `fit` is `"inside"` or `"none"`, as in [Plot an SVG file](../2-guides/1-plot-an-svg-file.md#fit-it-to-the-paper).

## pen

Names the pen for all that follows. See [More than one pen](../2-guides/4-more-than-one-pen.md).

## save

Writes the sheet to a file: `.svg` to look at it, `.gcode` for a machine that reads from a card.
