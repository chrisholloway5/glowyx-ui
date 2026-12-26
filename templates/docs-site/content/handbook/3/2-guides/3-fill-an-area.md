---
title: Fill an area
description: Turn a filled shape into parallel lines, and choose a gap and an angle for the tone you want.
changed: 2026-12-08
---

A pen can't fill. It can draw lines side by side, which from two steps away look like a tone. Printers and engravers call that hatching.

## Hatch a shape

`fill` takes any closed shape and draws lines inside it:

```js tab="JavaScript" mark="3"
const page = sheet("A5");
const sun = page.circle([74, 60], 32);
page.fill(sun, { gap: 2, angle: 45 });
```

```python tab="Python" mark="3"
page = sheet("A5")
sun = page.circle((74, 60), 32)
page.fill(sun, gap=2, angle=45)
```

## Choose the gap

The gap makes the tone. Begin with four times the width of your pen, and halve it for a darker one. Two directions over each other take as much ink as one with half the gap, and look more even.

![Four circles filled with lines: 4 mm apart at 45 degrees, 2 mm apart at 45 degrees, 4 mm apart and level, and 4 mm apart in two directions that cross.](drawing:hatching "The gap, then the angle. The last circle is filled twice.")

> [!CAUTION] A gap below the width of the pen
> The lines then run into each other, the paper gets wet, and it tears where the pen turns. For a solid black, take a gap of the width of the pen and a heavier paper.

## Keep the outline or leave it

A shape is drawn with its outline. Without one, the ends of the lines make a softer edge:

```js tab="JavaScript"
page.fill(sun, { gap: 2, outline: false });
```

```python tab="Python"
page.fill(sun, gap=2, outline=False)
```

## Fill what an SVG file fills

```bash
nibfarer draw harbour.svg --fill 2 --angle 45
```

Darker colours in the file get a smaller gap: `--fill` is the gap for black, and white stays empty.
