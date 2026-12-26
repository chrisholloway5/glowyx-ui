---
title: Paper and coordinates
description: Where 0, 0 is in version 2, which way x and y go, and what the margin does to a drawing.
changed: 2026-03-04
---

A sheet knows its size, so a drawing for A4 can't run over the edge of the table by accident.

## The corner is 0, 0

`x` goes to the right and `y` goes down, both in millimetres. The upper left corner of the paper is `0, 0`, whichever way the paper lies.

![Two sheets of A4 beside each other, one upright and one lying. On both, the arrows for x and y begin at the upper left corner. A dashed line shows the margin.](drawing:paper "The dashed line is the margin.")

## Sizes

`"A3"`, `"A4"`, `"A5"` and `"letter"` are known by name. For all others give a width and a height, such as `sheet([120, 120])`.

## The margin

The default is 10 mm. In version 2 a line that crosses the margin is left out whole, and not cut there.
