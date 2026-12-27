import { Clause, ClauseRef, Clauses } from "glowyx-ui";

export default function NumberedClausesRemoved() {
  return (
    <Clauses size="sm" removedLabel="Removed on 1 March 2027" className="mx-auto max-w-xl">
      <Clause title="Deposit" id="deposit">
        We return your deposit within ten days of the last booking.
      </Clause>
      <Clause removed />
      <Clause title="Keys" id="keys">
        One key for each group. A lost key is paid from the deposit in{" "}
        <ClauseRef to="deposit">clause</ClauseRef>.
      </Clause>
      <Clause title="Noise" value={7} id="noise">
        Music ends at ten in the evening, on Fridays and Saturdays at midnight.
      </Clause>
      <Clause title="Neighbours" id="neighbours">
        Hang the plan for the evening beside the door two days before.
      </Clause>
    </Clauses>
  );
}
