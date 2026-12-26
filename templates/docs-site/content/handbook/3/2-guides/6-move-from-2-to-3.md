---
title: Move from 2 to 3
description: Four names have changed, and lines are sorted by default. A list to go through, about ten minutes.
changed: 2026-10-27
---

Version 3 reads all drawings of version 2. The code around them needs these changes.

## What to change

1. `open()` is `connect()`, since `open` hid a name that every language has.
2. `page.layer()` is `page.pen()`, and `onLayer` is `onPenChange`. A layer has always been a pen.
3. The settings are in `nibfarer.json`, and no longer in `.nibfarerrc`.
4. JavaScript needs Node.js 20.

```diff title="circle.js"
-import { open, sheet } from "nibfarer";
+import { connect, sheet } from "nibfarer";

 const page = sheet("A4");
-page.layer("green");
+page.pen("green");
 page.circle([105, 148.5], 40);

-const plotter = await open();
+const plotter = await connect();
 await plotter.plot(page);
```

## What happens by itself now

- **Lines are sorted.** In version 2 you asked for it with `optimise: true`. If the order matters, write `order: "as-drawn"`. More on that in [Lines in a good order](2-lines-in-a-good-order.md).
- **Ends that touch are joined,** if they are less than 0.1 mm apart.

## Let the command do it

```bash
nibfarer upgrade
```

It turns `.nibfarerrc` into `nibfarer.json`, keeps the old file, and lists the lines in your code that still have old names. It changes no code.

## Stay on 2 for now

Version 2.8 gets mends until June 2027, and its handbook stays here: choose it at the top of any page. Install it by its number:

```bash tab="JavaScript"
npm install nibfarer@2
```

```bash tab="Python"
pip install "nibfarer<3"
```
