/*
 * Where the cards of an Org Chart stand, and the lines between them, as one text for a style element: the
 * lines are borders of the lists themselves, so a server draws the finished chart and nothing is measured.
 * Kept free of "use client" for any module, and of the signs that React 18 writes as entities.
 *
 * Everybody has two pieces of line, ::before and ::after. In a column these are the bend that leads to the
 * card and the rail that goes on to the next one. Side by side they are the two halves of the line above,
 * to the start and to the end of the middle of the card.
 */
const item = "[data-slot=org-chart-item]";
const list = "[data-slot=org-chart-list]";
const card = "[data-slot=org-chart-card]";
const line = "var(--glowyx-org-chart-line,1.5px)";
const corner = "var(--glowyx-org-chart-corner,.5rem)";
const ink = "var(--glowyx-org-chart-ink)";
const wayInk = "var(--glowyx-org-chart-way)";
/** So that a line has its middle in the middle. */
const half = `calc(50% - ${line}/2)`;
/** From the top of somebody in a column to where the bend meets the card. */
const bend = "(var(--glowyx-org-chart-gap) + var(--glowyx-org-chart-elbow))";

const column = [
  `${item}[data-in]:not([data-in=top]){--glowyx-org-chart-gap:.75rem;padding-block-start:var(--glowyx-org-chart-gap);padding-inline-start:2rem}`,
  // Clear of the button on the lower edge of the card above.
  `${item}[data-first]:not([data-in=top]){--glowyx-org-chart-gap:1.25rem}`,
  `${item}[data-closed]:not([data-in=top]){padding-block-end:.5rem}`,
  `${item}::before,${item}::after,${list}::before{border-color:${ink}}`,
  `${item}:not([data-in=top])::before{inset-block-start:0;inset-inline-start:1.25rem;inline-size:.75rem;block-size:calc${bend};border-inline-start-width:${line};border-block-end-width:${line};border-end-start-radius:${corner}}`,
  `${item}:not([data-in=top])::after{inset-block:0;inset-inline-start:1.25rem;border-inline-start-width:${line}}`,
  `${item}[data-last]::after{display:none}`,
  `${item}[data-way=on]::before,${item}[data-way=past]::after{border-color:${wayInk}}`,
].join("");

/** The same people side by side. `on` picks the parts it is for. */
function chart(on: string): string {
  const [i, l, c] = [item + on, list + on, card + on];
  const row = `${i}[data-in=row]`;
  const side = `${i}[data-in=side]`;
  return [
    `${c}{inline-size:var(--glowyx-org-chart-wide);max-inline-size:none}`,
    // In a column a card ends where the one above it does.
    `${c}[data-in=stack],${c}[data-in=side]{inline-size:calc(var(--glowyx-org-chart-wide) - 2rem);min-inline-size:0}`,
    `${l}[data-kind=top]{flex-direction:row;justify-content:center;gap:2rem;inline-size:max-content;min-inline-size:100%}`,
    `${i}[data-in=top],${row}{display:flex;flex-direction:column;align-items:center}`,
    `[data-slot=org-chart-toggle]${on}[data-kind=row]{inset-inline:0;margin-inline:auto}`,

    `${l}[data-kind=row]{display:grid;grid-auto-flow:column;grid-auto-columns:max-content;margin-block-start:1.5rem;position:relative}`,
    `${l}[data-kind=row]::before{inset-block-start:-1.5rem;block-size:1.5rem;inset-inline:0 ${half};border-inline-end-width:${line}}`,
    `${l}[data-kind=row][data-way]::before{border-color:${wayInk}}`,

    `${row}{grid-row:1 / -1;padding:1.5rem .75rem 0}`,
    `${row}::before{inset-inline:0 ${half};inline-size:auto;block-size:1.5rem;border-width:0;border-block-start-width:${line};border-inline-end-width:${line};border-radius:0;border-color:${ink}}`,
    `${row}::after{inset-block-end:auto;inset-inline:${half} 0;block-size:1.5rem;border-width:0;border-block-start-width:${line};border-color:${ink}}`,
    `${row}[data-first]:not([data-last])::before{display:none}`,
    `${row}[data-first]:not([data-last])::after{border-inline-start-width:${line};border-start-start-radius:${corner}}`,
    `${row}[data-last]:not([data-first])::before{border-start-end-radius:${corner}}`,
    `${row}[data-first][data-last]::before{border-block-start-width:0}`,
    `${row}[data-way=on]::before{border-inline-end-color:${wayInk}}`,
    `${row}[data-way=on]::after{border-inline-start-color:${wayInk}}`,

    `${side}{grid-column:1;padding-inline:2.75rem .75rem}`,
    `${side}[data-first]{--glowyx-org-chart-gap:1.5rem}`,
    `${side}::before,${side}::after{inset-inline-start:2rem}`,
    `${side}[data-end]::after{display:none}`,
    `${side}[data-first]::after{display:block;inset-inline-end:0;border-block-start-width:${line};border-block-start-color:${ink};border-start-start-radius:${corner}}`,
    `${side}[data-first]::before{inset-block-start:.75rem;block-size:calc(${bend} - .75rem)}`,
    // In the column of a list the way to a team passes them. Here it does so only on the way to one of them.
    `${side}[data-way=past]::after{border-color:${ink}}`,
    `${l}[data-way=side] ${side}[data-way=past]::after{border-inline-start-color:${wayInk}}`,

    // The line from the middle of the row to the one on the way: only an anchor knows where that is.
    `@supports (left:anchor(--a left)){${[
      `${i}[data-way=on]{anchor-name:var(--glowyx-org-chart-to)}`,
      `${l}[data-kind=row][data-way]:where(:not([data-way=only]))::after{inset-block-start:0;block-size:1.5rem;left:calc(min(50%, anchor(var(--glowyx-org-chart-to) center)) - ${line}/2);right:calc(min(50%, anchor(var(--glowyx-org-chart-to) center)) - ${line}/2);border-color:${wayInk};border-block-start-width:${line}}`,
      `${l}[data-way=first]::after{border-inline-start-width:${line};border-start-start-radius:${corner}}`,
      `${l}[data-way=last]::after{border-inline-end-width:${line};border-start-end-radius:${corner}}`,
      `${l}[data-kind=row][data-way=side]::after{left:auto;right:auto;inset-inline:calc(anchor(var(--glowyx-org-chart-to) start) + 2rem) ${half};border-inline-start-width:${line};border-start-start-radius:${corner}}`,
    ].join("")}}`,
  ].join("");
}

/** On paper nobody can scroll to what is wider than the page, so there everybody stands in the column. */
export const orgChartCss = `${column}@media not print{${chart("[data-layout=chart]")}@container (min-width:48rem){${chart("[data-layout=auto]")}}}`;
