import { Clause, Clauses } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type numberedClauses from "../content/items/numbered-clauses.ts";

export default function NumberedClausesVariant(props: CombinationOf<typeof numberedClauses>) {
  return (
    <Clauses {...props} className="w-72 max-w-full">
      <Clause title="Opening hours">
        <Clause>The hall is open from nine to six.</Clause>
        <Clause>
          It stays open longer
          <Clause>on Fridays, and</Clause>
          <Clause>when a group has asked.</Clause>
        </Clause>
      </Clause>
      <Clause title="Keys">Ask at the desk.</Clause>
    </Clauses>
  );
}
