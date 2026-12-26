---
title: Commands
description: What you can do from a terminal without a line of code, with all options of each command.
changed: 2026-12-08
---

The terminal has this list too: type `nibfarer help`.

## All commands

| Command | What it does |
|---|---|
| `nibfarer ports` | Lists what is plugged in, and what of it answers |
| `nibfarer preview <file>` | Shows a drawing on its paper, and names what is left out |
| `nibfarer estimate <file>` | Says how long it will take |
| `nibfarer draw <file>` | Plots it |
| `nibfarer pen up`, `pen down` | Lifts and lowers the pen |
| `nibfarer home` | Sends the arm to its corner |
| `nibfarer upgrade` | [Helps with the way from version 2 to 3](../2-guides/6-move-from-2-to-3.md) |

## Options for a drawing

`preview`, `estimate` and `draw` take the same ones:

| Option | Default | What it does |
|---|---|---|
| `--paper <size>` | `A4` | A name, or `120x120` |
| `--landscape` | off | Lays the paper on its side |
| `--margin <mm>` | `10` | What stays empty around the edge |
| `--fit <way>` | `inside` | `inside`, or `none` for the size in the file |
| `--detail <mm>` | `0.05` | How far a curve may be from the true one |
| `--fill <mm>` | off | Fills shapes, with this gap for black |
| `--angle <degrees>` | `45` | The direction of those lines |
| `--order <way>` | `nearest` | `nearest`, or `as-drawn` |
| `--pen-by <what>` | off | `color` makes each colour a pen, and `layer` each layer |
| `--crosses` | off | Each pen draws crosses in the corners first |
| `--settings <file>` | `nibfarer.json` | [What belongs to the machine](4-settings.md) |

## In a script

A command ends with `0` when all lines are drawn, `1` when something is wrong with the file, and `2` when it is the machine. With `--quiet` it says nothing but errors.

```bash title="night.sh"
for file in tonight/*.svg; do
  nibfarer draw "$file" --paper A5 --quiet || break
done
```

> [!NOTE]
> This loop needs a machine that changes its paper by itself. Without one, it draws all files on the same sheet.
