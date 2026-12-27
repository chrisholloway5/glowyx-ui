"use client";

import { useState } from "react";
import { propsOf, WORDS, type WordFile, type Words, wordsIn } from "../content/words";
import { withBasePath } from "../site/base-path";
import { Fold } from "../site/fold";
import { LoadFailed } from "../site/load-failed";

let asked: Promise<WordFile> | undefined;

/** Fetches the words once a visit. After a failure the next call tries again. */
function loadWords(): Promise<WordFile> {
  asked ??= fetch(withBasePath(WORDS)).then((response) => {
    if (!response.ok) throw new Error(`${WORDS} answered ${response.status}`);
    return response.json() as Promise<WordFile>;
  });
  asked.catch(() => {
    asked = undefined;
  });
  return asked;
}

/** What each prop or word says in English. A function that has no example is shown as its code. */
function Rows({ rows }: { rows: readonly (readonly [name: string, says: string])[] }) {
  return (
    <dl>
      {rows.map(([name, says]) => (
        <div key={name}>
          <dt dir="ltr">{name}</dt>
          <dd>{/=>/.test(says) ? <code dir="ltr">{says}</code> : <bdi>{says}</bdi>}</dd>
        </div>
      ))}
    </dl>
  );
}

function SetOf({ prop, words }: { prop: string; words: Words }) {
  const rows = wordsIn(words);
  return (
    <details>
      <summary>
        <code dir="ltr">{prop}</code>
        <span>{rows.length === 1 ? "1 word" : `${rows.length} words`}</span>
      </summary>
      <Rows rows={rows} />
    </details>
  );
}

/** The pieces of a category that write words, with their props and what these say in English. */
export function WordGroup({ id, title, count }: { id: string; title: string; count: number }) {
  const [file, setFile] = useState<WordFile | "failed">();
  const heading = `words-in-${id}`;
  const load = () => {
    setFile((now) => (now === "failed" ? undefined : now));
    loadWords().then(setFile, () => setFile("failed"));
  };
  const retry = () => {
    // The button goes with its press, so the focus moves to the line that opened the group.
    document.getElementById(heading)?.closest("summary")?.focus();
    load();
  };
  const link = (
    <a href={withBasePath(WORDS)} className="prose-link">
      words.json
    </a>
  );
  return (
    <Fold
      id={heading}
      title={title}
      note={count === 1 ? "1 piece" : `${count} pieces`}
      onOpen={load}
    >
      <div aria-busy={!file} className="py-2">
        {file === "failed" ? (
          <LoadFailed what="list" retry={retry} />
        ) : file ? (
          <ul className="word-list">
            {Object.entries(file)
              .filter(([, { category }]) => category === id)
              .map(([piece, { title, page = "", words }]) => {
                const props = propsOf(words);
                const single = props.filter(
                  (each): each is [string, string] => typeof each[1] === "string",
                );
                return (
                  <li key={piece}>
                    <a href={withBasePath(page)}>{title}</a>
                    {single.length > 0 ? <Rows rows={single} /> : null}
                    {props.map(([prop, says]) =>
                      typeof says === "string" ? null : (
                        <SetOf key={prop} prop={prop} words={says} />
                      ),
                    )}
                  </li>
                );
              })}
          </ul>
        ) : (
          <p className="text-muted-foreground text-sm">The list comes from {link}.</p>
        )}
      </div>
    </Fold>
  );
}
