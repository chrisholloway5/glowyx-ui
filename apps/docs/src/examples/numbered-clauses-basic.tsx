import { Clause, ClauseRef, Clauses } from "glowyx-ui";

export default function NumberedClausesBasic() {
  return (
    <Clauses className="mx-auto max-w-2xl">
      <Clause title="Borrowing" id="borrowing">
        <Clause>Members may take home up to three tools at a time, for a week each.</Clause>
        <Clause id="late">
          A tool that comes back late costs a fee, unless
          <Clause>nobody has asked for it, or</Clause>
          <Clause>we were closed on the day it was due.</Clause>
        </Clause>
      </Clause>
      <Clause title="Fees" id="fees">
        <Clause>
          The fee in <ClauseRef to="late">clause</ClauseRef> is one euro a day, and never more than
          the tool is worth.
        </Clause>
        <Clause>
          Repairs are free if you tell us what happened. What we count as damage is in{" "}
          <ClauseRef to="care">clause</ClauseRef>.
        </Clause>
      </Clause>
      <Clause title="Care" id="care">
        Clean it before you bring it back. Wear is no damage, and rust is.
      </Clause>
    </Clauses>
  );
}
