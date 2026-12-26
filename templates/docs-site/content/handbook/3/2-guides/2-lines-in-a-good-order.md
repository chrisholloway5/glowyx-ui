---
title: Lines in a good order
description: Why the pen spends its time in the air, how the order of lines shortens that, and when to keep yours.
changed: 2026-11-19
---

A drawing program saves lines in the order in which you drew them. For a plotter that is rarely a good one: it lifts the pen, crosses the sheet, draws a little, and crosses it again.

## The shortest way is the default

Before it plots, Nibfarer sorts the lines so that the next one begins near the end of the last. It also turns lines round when their other end is nearer.

![Two sheets with the same 36 short lines. On the left, dashed ways of the pen cross the whole sheet. On the right, they are short steps from line to line.](drawing:order "Left, the order of the file. Right, the order in which it is plotted. The dashed lines are the pen in the air.")

The drawing stays the same. Only the time changes, and `estimate` says by how much:

```js tab="JavaScript"
const { seconds, air, ink } = plotter.estimate(page);
console.log(`${Math.round(seconds / 60)} minutes, ${air} mm in the air`);
```

```python tab="Python"
plan = plotter.estimate(page)
print(f"{plan.seconds / 60:.0f} minutes, {plan.air} mm in the air")
```

```bash tab="Terminal"
nibfarer estimate harbour.svg --paper A4
```

## When to keep your own order

Sometimes the order is part of the drawing:

- **Wet ink.** Lines that cross should be dry by then. Draw all of one direction first.
- **A film.** Somebody watches the plotter, and the picture should grow in a way that makes sense.

```js tab="JavaScript"
await plotter.plot(page, { order: "as-drawn" });
```

```python tab="Python"
plotter.plot(page, order="as-drawn")
```

```bash tab="Terminal"
nibfarer draw harbour.svg --order as-drawn
```

## Join lines that touch

Two lines that meet are often two paths in a file. The pen would lift between them and leave a dot. Lines whose ends are less than 0.1 mm apart are joined to one. Change that with `join`, or switch it off with `0`:

```js tab="JavaScript"
await plotter.plot(page, { join: 0.3 });
```

```python tab="Python"
plotter.plot(page, join=0.3)
```
