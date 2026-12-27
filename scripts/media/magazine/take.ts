/**
 * Draws the pictures of the template Magazine into templates/magazine/public/pictures/:
 * `node scripts/media/magazine/take.ts`, or with the names of single ones, `hull ferry`. With SHEET=<file.png>
 * all of them go on one sheet too. By hand, not in CI. Look at each before you commit it.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { repo } from "../../items/load.ts";
import { kitchenAndGarden, tools } from "./garden.ts";
import { boatsAndHarbour } from "./harbour.ts";
import { type Drawn, HEIGHT, LEFT, moved, picture, WIDTH } from "./kit.ts";
import { workshopAndPeople } from "./workshop.ts";

const FOLDER = join(repo, "templates/magazine/public/pictures");
/** The most that one may weigh, in bytes, before it is packed. */
const MOST = 60_000;

/** Those that stand for a writer, on a square of this size. */
const SQUARE = 400;
const pictures: Record<string, Drawn> = {
  ...boatsAndHarbour,
  ...workshopAndPeople,
  ...kitchenAndGarden,
  ...tools,
};
/** Each of them once more in the middle of a wide one, twice as large, for the top of the writer's own page. */
for (const [name, tool] of Object.entries(tools)) {
  pictures[`${name}-wide`] = {
    ...tool,
    level: tool.level * 2,
    aside: 16,
    thing: (inks) => moved(WIDTH / 2 - SQUARE, 0, tool.thing(inks), 2),
  };
}

const only = process.argv.slice(2);
const names = Object.keys(pictures).filter((name) => only.length === 0 || only.includes(name));
if (names.length === 0) throw new Error(`name some of these: ${Object.keys(pictures).join(", ")}`);
mkdirSync(FOLDER, { recursive: true });
const drawn = names.map((name) => ({
  name,
  svg: picture(name, pictures[name] as Drawn, name in tools ? SQUARE : undefined),
}));
for (const { name, svg } of drawn) {
  if (svg.length > MOST) throw new Error(`${name}.svg would be ${svg.length} bytes`);
  writeFileSync(join(FOLDER, `${name}.svg`), svg);
}
console.log(
  `${drawn.length} pictures, ${drawn.reduce((sum, { svg }) => sum + svg.length, 0)} bytes`,
);

if (process.env.SHEET) {
  const columns = Math.min(4, Math.ceil(Math.sqrt(drawn.length)));
  const [w, h] = [600, Math.round((600 * HEIGHT) / WIDTH)];
  const input = await Promise.all(
    drawn.map(({ name, svg }) =>
      (name in tools
        ? sharp(Buffer.from(svg))
        : sharp(Buffer.from(svg)).extract({ left: -LEFT, top: 0, width: WIDTH, height: HEIGHT })
      )
        .resize({ width: w, height: h, fit: "contain", background: "#ffffff" })
        .png()
        .toBuffer(),
    ),
  );
  await sharp({
    create: {
      width: columns * (w + 12),
      height: Math.ceil(drawn.length / columns) * (h + 12),
      channels: 3,
      background: "#ffffff",
    },
  })
    .composite(
      input.map((each, i) => ({
        input: each,
        left: (i % columns) * (w + 12),
        top: Math.floor(i / columns) * (h + 12),
      })),
    )
    .png()
    .toFile(process.env.SHEET);
}
