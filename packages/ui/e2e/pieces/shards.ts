/**
 * How many jobs CI splits the shared checks into, as outputs of a step: `shards=2` and `parts=[1,2]`.
 * A page takes about ten seconds of one browser, and a job runs four, so 150 pages take six minutes.
 */
import { loadPieces } from "./list.ts";

const pages = (await loadPieces()).flatMap(({ pages }) => pages).length;
const shards = Math.min(10, Math.max(2, Math.ceil(pages / 150)));
console.log(`shards=${shards}`);
console.log(`parts=${JSON.stringify(Array.from({ length: shards }, (_, at) => at + 1))}`);
