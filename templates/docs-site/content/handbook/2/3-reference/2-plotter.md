---
title: Plotter
description: Every call of version 2 that moves the machine, and the file in which its settings stand.
changed: 2026-05-12
---

In JavaScript every call that moves the arm returns a promise. In Python the same calls wait.

## All calls

| Call | What it does |
|---|---|
| `open({ port })` | Takes the machine that answers, or the one at a port |
| `plotter.plot(page, { optimise, onLayer })` | Draws a sheet |
| `plotter.home()` | Sends the arm to its corner |
| `plotter.release()` | Switches the motors off |

## Settings

They stand in `.nibfarerrc`, a name and a value on each line:

```text title=".nibfarerrc"
speed 60
air-speed 120
pen-up 4
pen-down -0.3
```
