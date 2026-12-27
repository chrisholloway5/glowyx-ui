import { Clause, ClauseRef, Clauses } from "../../src/components/ui/numbered-clauses.js";

/** Four levels, a long number, and references both ways. */
export function Deep() {
  return (
    <Clauses>
      <Clause title="Scope" id="scope">
        <Clause>
          As in <ClauseRef to="deep">clause</ClauseRef>, which comes later.
        </Clause>
      </Clause>
      <Clause title="A part with a number of two figures" value={12} id="twelve">
        <Clause value={10} id="ten">
          We close an account
          <Clause>
            that is used
            <Clause>to send mail that nobody wants, or</Clause>
            <Clause id="deep">
              to do harm
              <Clause>to people, or</Clause>
              <Clause>to things.</Clause>
            </Clause>
          </Clause>
        </Clause>
      </Clause>
    </Clauses>
  );
}

export function RightToLeft() {
  return (
    <div dir="rtl" lang="ar">
      <Deep />
    </div>
  );
}

/** Long enough that a link has somewhere to go. */
export function Long() {
  return (
    <Clauses>
      {Array.from({ length: 30 }, (_, at) => at + 1).map((n) => (
        <Clause key={n} title={`Part ${n}`} id={`part-${n}`}>
          <Clause>What it says, in a line or two that everybody can read.</Clause>
          <Clause>
            And <ClauseRef to="part-20" /> says the rest.
          </Clause>
        </Clause>
      ))}
    </Clauses>
  );
}
