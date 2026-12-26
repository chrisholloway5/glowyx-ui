# Drawing icons

One JSON file per drawing, `packages/ui/icons/<id>.json`, on a grid of 24 × 24 units. It says what the thing looks like; the five styles (outline, thin, bold, solid, duotone) are computed from it.

## The look
Calm and exact, with soft corners and light between the parts.

1. **Made for 16 px.** The outline pen is 1.5 units, one pixel at 16 px. Upright and level lines have their middle at **2.25, 3.75, 5.25, 6.75, 8.25, 9.75, 11.25, 12.75, 14.25, 15.75, 17.25, 18.75, 20.25, 21.75**; there they are sharp. Only what is centred may sit at 12. Everything else is on quarter units.
2. **The gap.** Two shapes touch, or leave 1.5 of light (their middle lines are 3 apart). Details float inside the frame: a header line runs from 7.5 to 16.5 in a frame from 3.75 to 20.25. Only a line that divides the thing (a card's stripe) runs from edge to edge. What stands in front pushes back what is behind it: `"clear": 1.5`.
3. **Soft corners, round ends.** Radius 3.75 for frames, 3 for upright sheets, 2.25 for parts 6 to 10 wide, 1.5 for small ones, 0.75 inside a drawing.
4. **Keylines,** as ink and as the middle of the line: circle 21 (radius 9.75 at 12,12); square 18 (3.75 to 20.25); upright 15 to 18 × 21 (x 5.25 to 18.75 or 3.75 to 20.25, y 2.25 to 21.75); lying 21 × 15 to 18 (y 5.25 to 18.75 or 3.75 to 20.25). Ink stays inside 1.5 to 22.5, the larger side is at least 18, and the drawing sits in the middle.
5. **Angles** of 45° and 90° first. Things that lean do so at 45°; light comes from the top left.
6. **One idea.** Mostly two to six shapes, never more than twelve (a badge isn't counted). If it isn't known at 16 px, leave something out. Openings are 2.25 or wider, so that bold keeps them open.

## The file
```json
{
  "id": "calendar-check",
  "title": "Calendar with tick",
  "category": "time",
  "tags": ["booked", "confirmed", "appointment", "event done"],
  "shapes": [
    { "part": "calendar" },
    { "role": "cut", "points": [[8.75, 15.25], [11, 17.5], [15.25, 13]] }
  ]
}
```
`id`: the thing before the action, `file-plus`. `tags`: four to ten words people search for, without the id's own, the most usual first: the finder ranks by their place. What a thing is called in its family's table belongs there too, so that the plain thing comes before the ones with a badge. `"mirror": true` when it points in reading direction (arrows left and right, a car, a cart). Not when it has a letter, a digit, a $, a % or a note in it: they would read backwards. The categories are in `scripts/icons/drawing.ts`: a thing stands in the one of its family's table, and a category needs nine drawings before it gets a page.

**Roles.** Shapes lie over one another, the first at the back.

| Role | Outline, thin, bold | Solid | Duotone |
| --- | --- | --- | --- |
| `body`, closed | line | filled | pale, with its line |
| `hole`, closed, on a body | line | taken out | not pale |
| `cut`, on a body | line | taken out | line |
| `line`, beside a body | line | heavier line | line |
| `dot`, closed, small | filled | taken out of a body, filled beside it | filled |

Most drawings have a body. One made of lines alone (an arrow, a tick) gets a heavy pen in solid and a pale halo in duotone; if some of its lines matter less, give those `"soft": true` and they turn pale instead (`align-left`, `wifi`).

**Geometry**, one per shape: `circle [cx, cy, r]`, `ellipse [cx, cy, rx, ry]`, `rect [x, y, width, height, r]`, `line [x1, y1, x2, y2]`, `arc [cx, cy, r, from, to]` (degrees clockwise, 0 right, 270 top), `points [[x, y], [x, y, r], …]` with `r` for the other corners and `"close": true`, `polygon [cx, cy, radius, sides]`, `star [cx, cy, outer, inner, points]`, `cog [cx, cy, outer, inner, teeth]`, each with `r`, and `path` for free curves. Prefer `points`: it makes true corners. End a line on the middle of the line it meets.

**Words.** `"letters": ["PDF", 12, 14.25]` writes capitals, digits and `+ - . : /` as a `line`, or as a `cut` on a body: the word, its middle, and where its topmost line is. The signs are 6 high, 3 × 5 pixels at 16 px, which is the least that can be read. One or two signs may be 7.5 high in a frame: `["A", 12, 8.25, 7.5]`. Their pen stays fine in the bold and solid styles, so that they stay open. A word keeps to whole pixels by itself, so it may stand 0.75 beside the middle you give: three signs sit best in a frame from 5.25 to 20.25, with 12.75 as their middle. Three signs have no room in a circle unless one of them is an I or a 1. Two drawings with different words are never doubles.

**Placing**: `flip` (`"x"` swaps left and right), then `turn` (degrees, or `[degrees, cx, cy]`), then `move [dx, dy]`; `repeat [count, cx, cy]` for rays and petals. `clear` is a gap, or a shape to keep free. `inside` lays a badge on a body, in the middle of a circle for instance: `{ "part": "badge-heart", "inside": true, "move": [-6.75, -6.75] }` has no gap, and its lines are cut out. `"scale": 1.25` makes a badge larger where there is room, a circle for one, with the pens as they are and its lines still on whole pixels. `only` (`"lines"` or `"solid"`) is for a solid style that needs a solution of its own: `home` has a door line in the line styles and an open door in solid.

## Parts and families
The same thing is always the same shape, so take it from `packages/ui/icons/parts/`: `{ "part": "file" }`.

- **Things** have the name of the drawing that shows them: `file`, `cart`, `washing-machine`. One that ends in `-beside` has moved or got smaller to make room for a badge (`user-beside`, `key-beside`), one that ends in `-blank` leaves its middle empty for a mark (`pill-bottle-blank`).
- **Frames for a mark:** disc, square, hexagon, seal, rosette, warning-sign, board, field, page, chip, lens, record, bubble-word, and the heads of a file, a window and a month, file-top, window-top and calendar-top, which leave the lower half for a word.
- **Inside a frame,** around 12,12, moved to where there is room: mark-alert, mark-check, mark-cross, mark-info, mark-minus, mark-plus, mark-question, arrow-mini, cursor-mini, user-mini. A badge can be one too, see `inside` above.
- **Badges,** `badge-…`, bottom right with their own gap, always the last shape and never moved, or `inside` a thing. A badge is 7.5 wide, from 15 to 22.5. badge-dot is at the top right. What stands in a badge is mostly a `dot`: a `line` gets heavier in the solid style, and at 5 pixels its openings close. The place it keeps free, `clear: { "rect": [13.5, 13.5, 12, 12, 5.25] }`, has corners that follow the badge, so that the gap is 1.5 all round: 5.25 is for a disc, 3 to 4.5 for a badge with a corner at the top left. In the line styles a dot that a badge touches goes whole, so keep dots above 12.75 or left of it. Beside a thing that is made of lines alone, a badge is drawn a little lighter in solid, to match it.
- **slash,** the last shape, for "off".

```json
"shapes": [{ "part": "user-beside", "move": [6, 0] }, { "part": "user-beside", "clear": 1.5 }]
```
is `users`: one person, and the same person in front of them. Turn a part instead of drawing it again: `arrow-up` is `{ "part": "arrow", "turn": 270 }`.

A **family** is a thing with one badge after the other. Its table, `scripts/icons/families/<thing>.json`, says what the thing is, what people call it (`names`, the most usual first: the tags are made of them) and which `badges` make sense for it; `families/badges.json` says what each badge means. `node scripts/icons/family.ts <thing>` writes the drawings. Leave out what no app has a use for, and what the set shows already. Where the badges go:

| In the table | The badge |
| --- | --- |
| nothing | bottom right. Most things need a `-beside` part for it, moved up and to the left |
| `"corner": "top"` | top right, for low and wide things |
| `"inside": [12, 12, 1.25]` | in the thing, around that point, and that many times as large |
| `"at": [12, 14.25]` | where the thing has nothing, without a gap of its own: between two ear cups |

`own` changes single members: `"own": { "check": { "title": "Delivered" } }` takes any key of a drawing, `tags`, `shapes` and `allow` too. The files are drawings like all others: change one by hand where it needs a solution of its own, and the script leaves it alone from then on.

If three drawings of yours share a thing that has no part, add one, `parts/<thing>.json` with a `title` and `shapes`. All that comes from one part counts as one thing, and a thing keeps no gap in itself: shapes that keep a distance from each other with `clear` stay in the drawing's file, as in `users`. Don't change a part that is there: every family uses it.

## Original
Draw from the thing itself and these rules. Don't open, copy or trace another icon set, and don't rebuild its particular solution. No brands, logos or flags; people stay neutral. `check.ts` compares every drawing with lucide's: "mend" means draw it again.

## The work
1. Say the thing in one sentence, choose its keyline, and look at the nearest drawings that exist.
2. Write the file, then look at it on the grid, and in every style and size:
   ```sh
   node scripts/icons/sheet.ts <id> <file.png> --large
   node scripts/icons/sheet.ts <id> <file.png>
   ```
   Several ids work, such as `cup key`, and so does a category. Fourteen drawings fit on a page; more go on to `<file>-2.png`.
3. `node scripts/icons/check.ts <ids or a category>` says what to do, and compares yours with all others. **mend** has to be put right; **look** wants a second look and may stay. If a complaint doesn't hold, say why in the file: `"allow": { "opening": "the small triangle may close" }`.
4. Look again at 16 px: is it known at a glance, as heavy as `file`, `user` and `settings`, and does the solid style say the same thing?
5. `npx biome format --write <your files>`.
6. `npm run icons:check` checks the whole set. It looks only at what has changed since the last time, which takes a few seconds, and compares every drawing with all others: no two may look the same or have the same title. `node scripts/icons/check.ts --all` looks at everything again and lists every remark, as CI does.
7. Look for it in the docs as somebody would who doesn't know its name. `apps/docs/src/site/icons/queries.ts` has what people type and which icon must be among the first three; a test asks for each.
8. Add a note for the changelog: `npx changeset`, `minor` for a new icon.

`npm run build` writes the icons into `packages/ui/dist/icons`, and people import one as `import { CupIcon, CupSolidIcon } from "glowyx-ui/icons/cup"`. Icons whose ids begin alike share a file there: `scripts/icons/files.ts` says why, and a test says when a file needs to be cut in two. The build ends with `scripts/package/check-icons.ts`: how many files the icons may be, how large, and how much TypeScript may have to read for them. One icon in an app may weigh 800 bytes, whatever the set grows to (`scripts/package/size-budgets.ts`). `node scripts/icons/build.ts --svg <folder>` writes plain SVG files too.

Good ones to learn from: `cup` (body and lines), `calendar` (floating details), `home` (its own solid), `users` and `car` (the gap), `settings` (hole), `bell-off` (slash), `package` (points), `leaf` (free curves), `sun` (repeat), `wifi` (soft lines).
