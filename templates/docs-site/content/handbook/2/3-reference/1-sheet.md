---
title: Sheet
description: Every call of version 2 that puts lines on a sheet of paper, and what each of them takes.
changed: 2026-05-12
---

A sheet holds lines and knows nothing of a machine.

## All calls

| Call | What it does |
|---|---|
| `sheet(paper, { margin, landscape })` | Makes a sheet |
| `page.path(points, { closed })` | Draws a line through points |
| `page.circle(middle, radius)` | Draws a circle |
| `page.text(words, at, { size })` | Writes with letters of single strokes |
| `page.svg(file, { fit })` | Puts the lines of a file on it |
| `page.layer(name)` | Names the layer for all that follows |
| `page.save(file)` | Writes it to a file, `.svg` or `.gcode` |

## Units

All numbers are millimetres, and angles are degrees.
