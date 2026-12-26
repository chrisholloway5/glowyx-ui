---
title: Plotter
description: Every call that moves the machine, what each of them waits for, and the errors that they raise.
changed: 2026-12-08
---

In JavaScript every call that moves the arm returns a promise, which is fulfilled when the arm stands still. In Python the same calls wait.

## connect

```js tab="JavaScript"
const plotter = await connect({ port, settings });
```

```python tab="Python"
plotter = connect(port=None, settings="nibfarer.json")
```

| Name | Type | Default | What it is |
|---|---|---|---|
| `port` | text | the one that answers | What `nibfarer ports` calls it |
| `settings` | path | `nibfarer.json` | [The file with the settings](4-settings.md) |

## plot

```js tab="JavaScript"
await plotter.plot(page, { order: "nearest", crosses: false });
```

```python tab="Python"
plotter.plot(page, order="nearest", crosses=False)
```

| Name | Type | Default | What it is |
|---|---|---|---|
| `order` | `"nearest"` or `"as-drawn"` | `"nearest"` | [In which order lines are drawn](../2-guides/2-lines-in-a-good-order.md) |
| `join` | number | `0.1` | Ends nearer than this become one line, in mm |
| `crosses` | boolean | `false` | Whether each pen draws crosses in the corners |
| `warmUp` | boolean | `false` | Whether each pen first draws a line in the margin |
| `onPenChange` | function | none | Called with the name of the next pen |
| `from` | number | `0` | The line to go on from, after [a plot that was cut off](#errors) |

Python writes `warm_up` and `on_pen_change`: all names there have an underscore between two words. `from` is a word of its own in Python, so there it is `from_line`.

## estimate

Says what a plot will take, and moves nothing. The time counts the way in the air, the lifting of the pen, and how long the arm takes to get up to speed.

```js tab="JavaScript"
plotter.estimate(page); // { seconds: 205, ink: 11980, air: 140 }
```

```python tab="Python"
plotter.estimate(page)  # Plan(seconds=205, ink=11980, air=140)
```

## home and release

`home` sends the arm to its corner. `release` switches the motors off, so that you can move it by hand. After `release` the machine doesn't know where the pen is, so call `home` before the next plot.

## Errors

| Name | What has happened |
|---|---|
| `NoPlotterError` | No port answers |
| `OutOfReachError` | The sheet is larger than the table |
| `LostError` | The machine stopped answering in the middle of a plot |

After a `LostError`, `error.done` is the number of lines that are finished. Give it to `plot` as `from`, and the rest is drawn:

```js tab="JavaScript"
await plotter.plot(page, { from: error.done });
```

```python tab="Python"
plotter.plot(page, from_line=error.done)
```
