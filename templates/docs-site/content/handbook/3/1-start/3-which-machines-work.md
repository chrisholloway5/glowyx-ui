---
title: Which machines work
description: How to find out whether Nibfarer can drive your plotter, and what to do when it isn't found.
changed: 2026-10-27
---

Nibfarer speaks G-code over a USB cable. Most plotters that people build or buy today understand it, and so do many small milling machines with a pen in place of the cutter.

## Is yours found?

```bash
nibfarer ports
```

The command lists what is plugged in, and says which of it answers:

```text
PORT      ANSWERS   TABLE
COM3      yes       300 × 218 mm
COM5      no        -
```

With one machine there is nothing to choose: `connect()` takes the one that answers. With two, name the port:

```js tab="JavaScript"
const plotter = await connect({ port: "COM3" });
```

```python tab="Python"
plotter = connect(port="COM3")
```

## When it doesn't answer

- **On Linux,** your user needs the right to use serial ports. Add yourself to the group `dialout`, and sign in again.
- **Another program** may hold the port. Only one can have it, so close the one that came with the machine.
- **A cable for charging** has no wires for data. Try the one of a printer or a camera.
- **Another speed:** the default is 115200. Set the one from the machine's manual as `baud` in the [settings](../3-reference/4-settings.md#the-machine).

## How the pen is lifted

Machines differ most in what lifts the pen. Set `lift` to what yours has:

| `lift` | What the machine has | What is sent |
|---|---|---|
| `"servo"` | A small motor at the pen | `M3` with a height |
| `"axis"` | A third axis, as on a mill | `G1` with a `Z` |
| `"switch"` | A magnet that knows only up and down | `M3` and `M5` |
