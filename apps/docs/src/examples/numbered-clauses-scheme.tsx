"use client";

import { Clause, ClauseRef, Clauses } from "glowyx-ui";

/** § 1, (2), 1. beside the clauses, and "§ 1 Abs. 2 Nr. 1" in a reference: the way a German contract counts. */
function german(path: readonly number[], inFull: boolean) {
  const signs = path.map((n, depth) =>
    inFull ? ["§", "Abs.", "Nr."][depth] + ` ${n}` : [`§ ${n}`, `(${n})`, `${n}.`][depth],
  );
  return (inFull ? signs.join(" ") : signs.at(-1)) ?? "";
}

export default function NumberedClausesScheme() {
  return (
    <Clauses lang="de" scheme={german} className="mx-auto max-w-2xl">
      <Clause title="Mietsache" id="mietsache">
        <Clause>Vermietet wird der Saal im Erdgeschoss mit Küche und Hof.</Clause>
        <Clause>
          Zum Saal gehören
          <Clause id="moebel">achtzig Stühle und zwölf Tische,</Clause>
          <Clause>eine Bühne mit Licht.</Clause>
        </Clause>
      </Clause>
      <Clause title="Rückgabe" id="rueckgabe">
        <Clause>
          Die Möbel nach <ClauseRef to="moebel" /> stehen am nächsten Morgen um neun wieder an ihrem
          Platz.
        </Clause>
      </Clause>
    </Clauses>
  );
}
