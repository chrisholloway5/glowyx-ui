import { Clause, ClauseRef, Clauses } from "glowyx-ui";

export default function NumberedClausesArticles() {
  return (
    <Clauses scheme="articles" className="mx-auto max-w-2xl">
      <Clause title="Members" id="members">
        <Clause id="joining">Anybody who shares the aims of the club may join it.</Clause>
        <Clause>
          Membership ends
          <Clause id="leaving">with a letter to the board, at the end of the month;</Clause>
          <Clause id="unpaid">when the fee hasn't been paid for a year.</Clause>
        </Clause>
      </Clause>
      <Clause title="The board" id="board">
        <Clause>The board has five members. It is chosen every second year.</Clause>
        <Clause>
          It confirms each letter under <ClauseRef to="leaving" /> within two weeks, and writes to a
          member before <ClauseRef to="unpaid" /> applies.
        </Clause>
      </Clause>
    </Clauses>
  );
}
