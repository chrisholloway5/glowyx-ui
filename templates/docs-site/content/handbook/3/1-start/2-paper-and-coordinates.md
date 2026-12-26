---
title: Paper and coordinates
description: Where 0, 0 is, which way x and y go, and how the margin keeps the pen on the paper.
changed: 2026-11-19
---

A sheet knows its size, so a drawing for A4 can't run over the edge of the table by accident.

## The corner is 0, 0

`x` goes to the right and `y` goes down, both in millimetres, as in an SVG file. The upper left corner of the paper is `0, 0`, whichever way the paper lies.

![Two sheets of A4 beside each other, one upright and one lying. On both, the arrows for x and y begin at the upper left corner. A dashed line shows the margin.](drawing:paper "The dashed line is the margin. The pen never crosses it.")

## Sizes

Give a name, or a width and a height:

```js tab="JavaScript"
sheet("A3");
sheet("A4", { landscape: true });
sheet([120, 120]);
```

```python tab="Python"
sheet("A3")
sheet("A4", landscape=True)
sheet((120, 120))
```

| Name | Upright, in mm |
|---|--:|
| `A3` | 297 × 420 |
| `A4` | 210 × 297 |
| `A5` | 148 × 210 |
| `letter` | 215.9 × 279.4 |

## The margin

Tape and clips need room, so 10 mm around the edge stay empty. Set another margin with `margin`:

```js tab="JavaScript"
sheet("A4", { margin: 15 });
```

```python tab="Python"
sheet("A4", margin=15)
```

What would cross the margin is cut there, and `plot` tells you how many lines that were. With `margin: 0` the pen may go to the very edge, and a worn pen then draws on the table.

> [!WARNING] The margin doesn't move the drawing
> `0, 0` stays the corner of the paper. A point at `5, 5` lies in the margin, and isn't drawn.
