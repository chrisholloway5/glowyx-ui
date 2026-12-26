---
title: More than one pen
description: Plot one drawing in several colours, stop for each new pen, and keep the colours in register.
changed: 2026-12-08
---

A machine holds one pen. So a drawing in two colours is two drawings on the same sheet, with a break to change the pen.

## Name the pens

What follows `pen` is drawn with that one, until the next name:

```js tab="JavaScript" mark="2,5"
const page = sheet("A5", { landscape: true });
page.pen("green");
const hull = page.path([[60, 90], [150, 90], [134, 106], [76, 106]], { closed: true });
page.fill(hull, { gap: 3, angle: 0 });
page.pen("grey");
page.path([[102, 36], [102, 82], [66, 82]], { closed: true });
```

```python tab="Python" mark="2,5"
page = sheet("A5", landscape=True)
page.pen("green")
hull = page.path([(60, 90), (150, 90), (134, 106), (76, 106)], closed=True)
page.fill(hull, gap=3, angle=0)
page.pen("grey")
page.path([(102, 36), (102, 82), (66, 82)], closed=True)
```

A name is only a name: it is what the plotter asks for, and the preview shows it in that colour if it is one.

## Stop for the next pen

Between two pens the arm goes to the corner and lifts. Then it waits for you:

```js tab="JavaScript"
await plotter.plot(page, {
  onPenChange: (name) => askSomebody(`Put in the ${name} pen, then press Enter.`),
});
```

```python tab="Python"
plotter.plot(page, on_pen_change=lambda name: input(f"Put in the {name} pen, then press Enter."))
```

In a terminal, `nibfarer draw` asks by itself. With `--pen-by color` each colour of an SVG file is a pen.

## Keep the colours together

If the paper moves between two pens, the colours no longer meet. Small crosses in the corners show it before the drawing does: each pen draws them first, one on the other.

![The same boat twice, in two colours with crosses in the corners. On the left the sails stand on the hull and each cross is one. On the right the second colour is 5 mm off and each cross is double.](drawing:pens "Left, as it should be. Right, the paper has moved between the two pens.")

```js tab="JavaScript"
await plotter.plot(page, { crosses: true });
```

```python tab="Python"
plotter.plot(page, crosses=True)
```

> [!TIP]
> Change the pen without leaning on the table, and clamp it at the same height as the one before. A tip that hangs lower also stands a little further to the side.
