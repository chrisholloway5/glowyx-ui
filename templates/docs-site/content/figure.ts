import type { Point } from "@/lib/geometry";

/** The drawing on the first page. The numbers stand here once: for the line, for the code beside it and for its length. */
const figure = {
  width: 210,
  height: 148,
  wide: 92,
  high: 60,
  across: 2.01,
  down: 3,
  lean: 1.2,
  fade: 90,
};

/** How fast the pen goes, in millimetres a second, unless somebody says otherwise. */
export const speed = 60;

const turns = 150;
const step = 0.03;

export const line: Point[] = Array.from({ length: turns / step }, (_, i) => {
  const t = i * step;
  const fade = Math.exp(-t / figure.fade);
  return [
    figure.width / 2 + figure.wide * fade * Math.sin(figure.across * t),
    figure.height / 2 + figure.high * fade * Math.sin(figure.down * t + figure.lean),
  ];
});

export const paper = { width: figure.width, height: figure.height, name: "A5" };

/** What draws it. */
export const code = {
  JavaScript: `import { connect, sheet } from "nibfarer";

const page = sheet("${paper.name}", { landscape: true });
const line = [];
for (let t = 0; t < ${turns}; t += ${step}) {
  const fade = Math.exp(-t / ${figure.fade});
  line.push([
    ${figure.width / 2} + ${figure.wide} * fade * Math.sin(${figure.across} * t),
    ${figure.height / 2} + ${figure.high} * fade * Math.sin(${figure.down} * t + ${figure.lean}),
  ]);
}
page.path(line);

const plotter = await connect();
await plotter.plot(page);`,
  Python: `from math import exp, sin
from nibfarer import connect, sheet

page = sheet("${paper.name}", landscape=True)
line = []
for i in range(${turns / step}):
    t = i * ${step}
    fade = exp(-t / ${figure.fade})
    line.append((
        ${figure.width / 2} + ${figure.wide} * fade * sin(${figure.across} * t),
        ${figure.height / 2} + ${figure.high} * fade * sin(${figure.down} * t + ${figure.lean}),
    ))
page.path(line)

plotter = connect()
plotter.plot(page)`,
};
