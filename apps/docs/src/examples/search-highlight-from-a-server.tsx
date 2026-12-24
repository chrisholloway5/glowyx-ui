import { SearchHighlight } from "glowyx-ui";

/** As a search engine answers: it knows that "running" belongs to "ran". */
const answer = {
  query: "running",
  text: "She ran the first shop alone, and runs three today.",
  highlights: [
    { start: 4, end: 7 },
    { start: 34, end: 38 },
  ],
};

export default function SearchHighlightFromAServer() {
  return (
    <p className="max-w-prose">
      <SearchHighlight ranges={answer.highlights}>{answer.text}</SearchHighlight>
    </p>
  );
}
