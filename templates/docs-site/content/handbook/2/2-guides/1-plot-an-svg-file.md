---
title: Plot an SVG file
description: Take a drawing from any program and fit it to the paper with version 2 of Nibfarer.
changed: 2026-05-12
---

Most drawing programs save SVG, and Nibfarer reads the lines in it.

## Fit it to the paper

```js tab="JavaScript"
const page = sheet("A4", { margin: 15 });
page.svg("harbour.svg", { fit: "inside" });
```

```python tab="Python"
page = sheet("A4", margin=15)
page.svg("harbour.svg", fit="inside")
```

```bash tab="Terminal"
nibfarer draw harbour.svg --paper A4 --margin 15
```

## Sort the lines

Version 2 plots lines in the order of the file. Ask for a better one, or the pen spends most of its time in the air:

```js tab="JavaScript"
await plotter.plot(page, { optimise: true });
```

```python tab="Python"
plotter.plot(page, optimise=True)
```

```bash tab="Terminal"
nibfarer draw harbour.svg --optimise
```

## Filled shapes

Only their outline is drawn. Filling them came with version 3.
