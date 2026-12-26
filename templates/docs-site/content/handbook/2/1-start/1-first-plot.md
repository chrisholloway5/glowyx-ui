---
title: First plot
description: Install Nibfarer 2, tape down a sheet of paper, and have a pen draw a circle on it.
changed: 2026-03-04
---

You need a pen plotter with a USB cable, a pen that isn't dry, and a sheet of A4.

## Install

```bash tab="JavaScript"
npm install nibfarer@2
```

```bash tab="Python"
pip install "nibfarer<3"
```

JavaScript needs Node.js 18 or later, and Python 3.9 or later.

## Put the pen in

1. Move the arm to the upper left corner of the table by hand.
2. Tape the sheet down so that its own upper left corner lies under the pen.
3. Lift the pen with `nibfarer pen up`, and clamp it so that its tip is 4 mm above the paper.

## Draw a circle

```js tab="JavaScript" title="circle.js"
import { open, sheet } from "nibfarer";

const page = sheet("A4");
page.circle([105, 148.5], 40);

const plotter = await open();
await plotter.plot(page);
```

```python tab="Python" title="circle.py"
from nibfarer import open, sheet

page = sheet("A4")
page.circle((105, 148.5), 40)

plotter = open()
plotter.plot(page)
```

> [!WARNING] In Python this hides a name
> After the first line, `open` no longer opens files. Write `import nibfarer` and `nibfarer.open()` in a program that reads some.
