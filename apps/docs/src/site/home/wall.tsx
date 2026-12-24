import { categoryWords } from "../../content/category-words.ts";
import type { DrawnItem } from "../../content/item.ts";
import { itemHref } from "../../content/kinds.ts";
import { Picture } from "../picture";
import { SiteLink } from "../site-link";
import { ByName } from "./by-name";
import { inDigits, type WallRow, wall } from "./facts";
import { AllOf } from "./links";
import { LivePiece } from "./live-piece";
import { WallNote } from "./wall-note";

/** These two are drawn on the page itself, in the visitor's colour, once they are near. */
const live = { "line-chart": "chart", aurora: "light" } as const;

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

function Piece({ item }: { item: DrawnItem }) {
  const runs = live[item.id as keyof typeof live];
  const picture = <Picture id={item.id} />;
  return (
    <li className="home-piece">
      <SiteLink href={itemHref(item)}>
        <div className="home-plate">
          {runs ? <LivePiece runs={runs}>{picture}</LivePiece> : picture}
        </div>
        <span>{item.title}</span>
      </SiteLink>
    </li>
  );
}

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
          {/* Safari drops a list's role with its bullets. */}
          {/* biome-ignore lint/a11y/noRedundantRoles: for Safari */}
          <ul role="list">
            {row.pieces.map((item) => (
              <Piece key={item.id} item={item} />
            ))}
          </ul>
        </section>
      ))}
    </section>
  );
}
