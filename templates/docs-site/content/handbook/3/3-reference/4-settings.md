---
title: Settings
description: The file nibfarer.json, which says how fast your machine is and how high it lifts the pen.
changed: 2026-11-19
---

Settings that belong to the machine, and not to a drawing, stand in `nibfarer.json` in your project's folder. Without the file, all have their defaults.

```json title="nibfarer.json"
{
  "speed": 60,
  "airSpeed": 120,
  "penUp": 4,
  "penDown": -0.3,
  "penDelay": 0.15,
  "lift": "servo"
}
```

## The pen

| Name | Default | What it is |
|---|--:|---|
| `speed` | `60` | How fast the pen draws, in mm/s |
| `airSpeed` | `120` | How fast it goes while it is up |
| `penUp` | `4` | Its height while it is up, in mm above the paper |
| `penDown` | `-0.3` | Its height while it draws. Below 0 it presses |
| `penDelay` | `0.15` | How long the arm waits for the pen, in seconds |

## The machine

| Name | Default | What it is |
|---|--:|---|
| `lift` | `"servo"` | [What lifts the pen](../1-start/3-which-machines-work.md#how-the-pen-is-lifted) |
| `baud` | `115200` | How fast it is spoken to |
| `table` | asked | Its size as `[width, height]`, if it doesn't tell |

## Two pens, two files

Pens differ more than machines do. Keep a file for each, and name it when you connect:

```js tab="JavaScript"
const plotter = await connect({ settings: "gel-pen.json" });
```

```python tab="Python"
plotter = connect(settings="gel-pen.json")
```

```bash tab="Terminal"
nibfarer draw harbour.svg --settings gel-pen.json
```
