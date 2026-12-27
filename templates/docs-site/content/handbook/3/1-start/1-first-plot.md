---
title: First plot
description: Install Nibfarer, tape down a sheet of paper, and have a pen draw a circle on it.
changed: 2026-12-08
---

You need a pen plotter with a USB cable, a pen that isn't dry, and a sheet of A4. After this page there is a circle on it.

## Install

```bash tab="JavaScript"
npm install nibfarer
```

```bash tab="Python"
pip install nibfarer
```

```bash tab="Terminal"
npm install --global nibfarer
```

JavaScript needs Node.js 20 or later, and Python 3.10 or later. Both bring the command `nibfarer`, which the next steps use. In a project of JavaScript it is `npx nibfarer`.

## Put the pen in

1. Move the arm to the upper left corner of the table by hand. That is where every plot begins.
2. Tape the sheet down so that its own upper left corner lies under the pen.
3. Lift the pen with `nibfarer pen up`, and clamp it so that its tip is 4 mm above the paper.
4. Lower it with `nibfarer pen down`. The tip should touch the paper and give a little.

> [!TIP] A coin is a good gauge
> Two coins on top of each other are about 4 mm high. Lay them under the tip while you tighten the clamp.

## Draw a circle

Everything is in millimetres. This draws a circle in the middle of the sheet, 80 mm across:

```js tab="JavaScript" title="circle.js" mark="4"
import { connect, sheet } from "nibfarer";

const page = sheet("A4");
page.circle([105, 148.5], 40);

const plotter = await connect();
await plotter.plot(page);
```

```python tab="Python" title="circle.py" mark="4"
from nibfarer import connect, sheet

page = sheet("A4")
page.circle((105, 148.5), 40)

plotter = connect()
plotter.plot(page)
```

```bash tab="Terminal" mark="3"
cat > circle.svg << end
<svg width="210mm" height="297mm" viewBox="0 0 210 297">
  <circle cx="105" cy="148.5" r="40" />
</svg>
end
nibfarer draw circle.svg --paper A4 --fit none
```

Run it. The pen goes to the edge of the circle, comes down, draws, lifts, and returns to the corner.

## Look before you plot

Paper is patient, but not endless. Save the sheet as a picture first, and see where the lines fall:

```js tab="JavaScript"
page.save("circle.svg");
```

```python tab="Python"
page.save("circle.svg")
```

```bash tab="Terminal"
nibfarer preview circle.svg --paper A4 --fit none
```

## What next

- The numbers in the example are explained in [Paper and coordinates](2-paper-and-coordinates.md).
- To plot a drawing that you have already, read [Plot an SVG file](../2-guides/1-plot-an-svg-file.md).
- Nothing moved? [When a line is missing](../2-guides/5-when-a-line-is-missing.md) begins with that.
