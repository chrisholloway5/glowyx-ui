import { categoryWords } from "../../content/category-words.ts";
import type { DrawnItem } from "../../content/item.ts";
import { pictures } from "../../generated/pictures";
import { ByName } from "./by-name";
import { inDigits, type WallRow, wall } from "./facts";
import { AllOf } from "./links";
import { WallNote } from "./wall-note";
import { type Tile, WallPieces } from "./wall-pieces";

/** "All 95 charts", of which a phone shows "All 95": the name of the category stands beside it. */
function All({ id, count }: WallRow) {
  const { one, several } = categoryWords[id];
  return (
    <>
      {count === 1 ? "The one" : count === 2 ? "Both" : `All ${inDigits(count)}`}
      <span className="home-noun"> {count === 1 ? one : several}</span>
    </>
  );
}

const tileOf = ({ id, title }: DrawnItem): Tile =>
  pictures[id]?.includes(null) ? [id, title] : [id, title, true];

/** One row for each category: what one can't name, one finds by eye. */
export function Wall() {
  return (
    <section aria-labelledby="by-eye" className="home-wall">
      <div className="home-wall-head">
        <h2 id="by-eye">Find it by eye</h2>
        <ByName />
        <WallNote />
      </div>
      {wall.map((row) => (
        <section key={row.id} aria-labelledby={`wall-${row.id}`} className="home-row">
          <div>
            <h3 id={`wall-${row.id}`}>{row.title}</h3>
            <p>
              <AllOf href={row.href}>
                <All {...row} />
              </AllOf>
            </p>
          </div>
          <WallPieces tiles={row.pieces.map(tileOf)} />
        </section>
      ))}
    </section>
  );
}
