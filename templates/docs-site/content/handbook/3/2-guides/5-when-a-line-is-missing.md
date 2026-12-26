---
title: When a line is missing
description: The pen skips, the plot is shifted, or nothing moves at all. What to look at, in which order.
changed: 2026-12-08
---

Go from the top down: most troubles are the pen, some are the paper, and few are the code.

## Nothing moves

1. Run `nibfarer ports`. If your machine isn't in the list, read [When it doesn't answer](../1-start/3-which-machines-work.md#when-it-doesnt-answer).
2. Run `nibfarer pen up`, then `nibfarer pen down`. If the pen moves, the connection is fine.
3. Run `nibfarer preview` with your file. An empty preview means that all lines lie outside the margin.

## The pen skips

Lines begin late, or have gaps in the middle.

- **The tip hangs too high** over a part of the table. Tables are seldom flat. Lower the pen by 0.3 mm more with `penDown` in the [settings](../3-reference/4-settings.md#the-pen).
- **The ink is too slow.** Gel pens need about 30 mm/s, and fibre tips go up to 80. Set `speed`.
- **The pen has dried** while it waited. Draw a line in the margin first: `warmUp: true` does that.

![A pen in its holder, seen from the side. Lifted, its tip is 4 mm above the paper. Lowered, the holder goes 0.3 mm below the paper's height, so that the pen presses on it.](pen-height.svg "The holder goes a little deeper than the paper, and the pen gives way. That keeps the tip on a table that isn't flat.")

## Lines begin with a dot

The pen is down before the arm moves. Make `penDelay` shorter, a hundredth of a second at a time.

## Everything after some point is shifted

The motors have lost steps: something held the arm, or it was too fast for its weight. Clear the way of the cable, lower `airSpeed`, and send the arm to its corner before you begin again:

```bash
nibfarer home
```

> [!CAUTION] Keep your fingers out
> The arm doesn't feel what is in its way. Pull the plug of the motors before you reach under it.
