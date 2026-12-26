import type { Row } from "./export-dialog-data";

const ids = "number day left customer place goods volume weight lorry driver slip status remark";

/** Six deliveries of an invented timber yard. The sample repeats them until there are enough. */
// biome-ignore format: a row for each delivery
const some: readonly Row[] = [
  ["L-2100", "2026-11-18", "2026-11-18T06:40:00Z", "Boat Works Åsen", "Åsen", "Larch planks, 40 mm", 3.25, 1950, "Lorry 2", "Ines Roth", "003404341610940215", "On the way", "=Ring at the gate"],
  ["L-2099", "2026-11-18", "2026-11-18T07:15:00Z", "Hansen & Daughters", "Lund", "Oak beams", 1.8, 1340, "Lorry 1", "Piet Vos", "003404341610940214", "Delivered", null],
  ["L-2098", "2026-11-17", "2026-11-17T12:05:00Z", "School at the Mill", "Mölle", "Spruce boards; planed", 0.75, 340, "Van", "Ines Roth", "003404341610940213", "Delivered", "Back door"],
  ["L-2097", "2026-11-17", null, "Garden Centre North", "Lund", "Fence posts, 200", 4.5, 2600, "Lorry 2", "Olga Brandt", "003404341610940212", "Waiting", "Two people"],
  ["L-2096", "2026-11-16", "2026-11-16T06:30:00Z", "Joinery Falk", "Ystad", "Ash, rough sawn", 2.1, 1480, "Lorry 1", "Piet Vos", "003404341610940211", "Delivered", null],
  ["L-2095", "2026-11-16", "2026-11-16T09:50:00Z", "Theatre by the Lake", "Mölle", "Plywood, 18 mm", 1.44, 900, "Van", "Olga Brandt", "003404341610940210", "Returned", 'Wrong size, "again"'],
].map((values) => Object.fromEntries(ids.split(" ").map((id, at) => [id, values[at] ?? null])));

/*
 * Stands in for your server while the dialog has no `getRows`, no `onRemember` or no `onAsk`. Delete this
 * file once yours are there.
 */
export async function sampleRows(
  _scope: string,
  options: { limit: number; signal: AbortSignal; onProgress?: (done: number) => void },
): Promise<Row[]> {
  const { limit, signal, onProgress } = options;
  // The first lines are there at once, and a whole file takes a moment.
  for (let part = 1; limit > 5 && part <= 10; part++) {
    await new Promise((done) => setTimeout(done, 120));
    signal.throwIfAborted();
    onProgress?.(Math.round((limit * part) / 10));
  }
  return Array.from({ length: limit }, (_, at) => ({
    ...some[at % some.length],
    number: `L-${2100 - at}`,
  }));
}

export const sampleNote = "This is a sample: the rows are invented. Pass getRows.";
export const sampleForm = "This is a sample: it is kept until you leave the page. Pass onRemember.";
