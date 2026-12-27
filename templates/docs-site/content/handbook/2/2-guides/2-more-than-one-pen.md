---
title: More than one pen
description: Plot one drawing in several colours with the layers of version 2, one pen after the other.
changed: 2026-03-04
---

A machine holds one pen. So a drawing in two colours is two drawings on the same sheet, with a break to change the pen.

## A layer for each pen

```js tab="JavaScript"
page.layer("green");
page.circle([74, 60], 32);
page.layer("grey");
page.path([[20, 110], [128, 110]]);
```

```python tab="Python"
page.layer("green")
page.circle((74, 60), 32)
page.layer("grey")
page.path([(20, 110), (128, 110)])
```

## Stop for the next pen

`onLayer` is called with the name of the next layer. The arm waits until your function is done:

```js tab="JavaScript"
await plotter.plot(page, {
  onLayer: (name) => askSomebody(`Put in the ${name} pen, then press Enter.`),
});
```

```python tab="Python"
plotter.plot(page, on_layer=lambda name: input(f"Put in the {name} pen, then press Enter."))
```
